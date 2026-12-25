"""התראות בצד האפליקציה: הפעלה, מתגים, הצגה, לחיצה שפותחת את הפריט, חסימה, וניתוק. מול מסד מקומי. שימוש: python3 tools/test_notes.py תיקייה"""
import sys,subprocess,os,json,tempfile,glob,shutil;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/notes';os.makedirs(out,exist_ok=True)
B=sorted(glob.glob('/usr/lib/postgresql/*/bin'))[-1];D=tempfile.mkdtemp();os.chmod(D,0o777);P='5595';CODE='TESTCODE1234';H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};bad=[]
def su(c):subprocess.run(['su','postgres','-s','/bin/bash','-c',c],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def sql(q,**v):
    r=subprocess.run([B+'/psql','-h',D,'-p',P,'-U','postgres','-qtA','-v','ON_ERROR_STOP=1']+[x for k,w in v.items() for x in('-v',f'{k}={w}')],input=q,capture_output=True,text=True)
    if r.returncode:raise Exception(r.stderr)
    return r.stdout.strip()
def ok(x,m):
    print('✓' if x else '✗',m)
    if not x:bad.append(m)
# תחליף לשירות ההתראות של אפל: שאר הקוד, כולל קובץ השירות, אמיתי
FAKE="""(()=>{if(location.protocol==="about:")return;let s=null,p=localStorage.getItem('T.perm')||'default';Object.defineProperty(navigator,'standalone',{value:true});Object.defineProperty(Notification,'permission',{get:()=>p});Notification.requestPermission=async()=>{p=window.__deny?'denied':'granted';localStorage.setItem('T.perm',p);return p};
const mk=()=>({endpoint:'https://web.push.apple.com/'+localStorage.getItem('T.id'),toJSON(){return{endpoint:this.endpoint,keys:{p256dh:'B'.repeat(87),auth:'A'.repeat(22)}}},unsubscribe:async()=>{s=null;localStorage.removeItem('T.on');return true}});if(!localStorage.getItem('T.id'))localStorage.setItem('T.id',Math.random().toString(36).slice(2));if(localStorage.getItem('T.on'))s=mk();
PushManager.prototype.getSubscription=async()=>s;PushManager.prototype.subscribe=async()=>{localStorage.setItem('T.on','1');return s=mk()}})()"""
su(f"{B}/initdb -D {D}/db -U postgres -A trust && {B}/pg_ctl -D {D}/db -o '-p {P} -k {D}' -l {D}/log -w start")
try:
    sql("create role anon nologin;create role authenticated nologin;create role service_role nologin;grant usage on schema public to anon;");[sql(open(f'supabase/{f}.sql').read()) for f in('group','spotify','push')];sql(f"insert into havuyacht.groups(code_hash) values(encode(sha256('{CODE}'),'hex'))");sv,u=C.serve('.')
    def rpc(r):
        q=r.request
        if '_backup' in q.url and q.method!='OPTIONS':return r.fulfill(status=404,headers={'Access-Control-Allow-Origin':'*'},body='{}')   # הגיבוי נבדק ב־test_safe.py
        if q.method=='OPTIONS':return r.fulfill(status=204,headers=H)
        b=json.loads(q.post_data);r.fulfill(content_type='application/json',headers=H,body=sql("set role anon;select public.havuyacht_call(:'a',nullif(:'t',''),:'b'::jsonb);",a=b['a'],b=json.dumps(b['b']),t=b.get('t') or ''))
    with sync_playwright() as p:
        b=C.launch(p);er=[]
        def phone(name,n):
            c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Version/26.0 Mobile/15E148 Safari/604.1',permissions=['notifications'],reduced_motion='reduce');c.add_init_script(FAKE);c.route('**/rest/v1/rpc/**',rpc);c.route('**/functions/v1/**',lambda r:r.fulfill(content_type='application/json',headers=H,body=json.dumps({'pub':'B'*86+'A'})))
            g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.goto(u+'?live#i='+CODE);g.wait_for_timeout(1500);g.fill('[name=name]',name);g.fill('[name=pass]','גלים 2027');g.click('.gcard .btn.pri');g.wait_for_timeout(1300)
            g.click('#sv');g.wait_for_timeout(1500)
            if g.get_by_text('דילוג').count():g.get_by_text('דילוג').click();g.wait_for_timeout(900)
            return g
        tab=lambda g,k:(g.click(f'.tabs [data-k={k}]'),g.wait_for_timeout(400));push_=lambda g:json.loads(sql("select public.havuyacht_push('take')"))
        a=phone('עידן',0);a.click('.pushy [data-n]');a.wait_for_timeout(600);c=phone('דני',1)
        # מיד אחרי הסיור, חזרה פעם ביום, ותזכורת קבועה במסך הבית
        pn=lambda g:g.locator('.pushy').count();ok(pn(c)==1 and 'נשאר דבר אחד' in c.inner_text('.pushy'),'הבקשה מופיעה מיד אחרי הסיור');c.screenshot(path=out+'/2_ask.png')
        c.click('.pushy [data-n]');c.wait_for_timeout(700);ok(not pn(c) and 'ההתראות כבויות' in c.inner_text('#now li'),'"אחר כך": נשארת תזכורת ראשונה בבית');c.screenshot(path=out+'/1_home.png')
        c.reload();c.wait_for_timeout(3000);ok(pn(c)==1 and 'עוד כבויות' in c.inner_text('.pushy'),'בכל כניסה קופץ שוב, עד שמפעילים')
        c.context.unroute('**/functions/v1/**');c.route('**/functions/v1/*-push',lambda r:r.abort());c.click('.pushy [data-y]');c.wait_for_timeout(1200);ok('אפשר לנסות שוב' in c.inner_text('.pushy') and c.locator('.pushy [data-y]:enabled').count()==1,'אין רשת: הודעה וניסיון חוזר');c.screenshot(path=out+'/2_err.png');c.unroute('**/functions/v1/*-push')
        c.context.route('**/functions/v1/**',lambda r:r.fulfill(content_type='application/json',headers=H,body=json.dumps({'pub':'B'*86+'A'})));c.click('.pushy [data-y]');c.wait_for_timeout(1800);ok('ההתראות פועלות' in c.inner_text('.pushy'),'מסך הצלחה');c.screenshot(path=out+'/2_ok.png');c.click('.pushy [data-n]');c.wait_for_timeout(700)
        ok(sql("select count(*) from havuyacht.push_subs")=='1','הטלפון נרשם');ok([x['title'] for x in push_(c)]==['ההתראות פועלות'],'התראת ניסיון יוצאת מיד');ok('ההתראות כבויות' not in c.inner_text('#now'),'והתזכורת ירדה')
        c.click('#gear');c.wait_for_timeout(400);c.locator('[data-a=note]').first.scroll_into_view_if_needed();c.screenshot(path=out+'/3_sys.png');c.click('[data-a=note][data-k=new]');c.click('[data-a=note][data-k=quiet]');c.wait_for_timeout(900);ok(json.loads(sql("select notes from havuyacht.members where name='דני'"))=={'new':False,'quiet':False},'המתגים נשמרים בשרת')
        c.reload();c.wait_for_timeout(2500);c.click('#gear');c.wait_for_timeout(500);ok(c.get_attribute('[data-a=note][data-k=new]','aria-pressed')=='false','ונשארים אחרי פתיחה מחדש')
        tab(a,'money');a.click('.dock .btn');a.wait_for_timeout(500);a.fill('[name=s]','300');a.fill('[name=t]','דלק');a.click('[data-n=cur] [data-v=ILS]');a.click('[data-cta]');a.wait_for_timeout(1300);n=push_(c);ok(len(n)==1 and n[0]['title']=='הוצאה חדשה: דלק' and '300 ₪, שולם על ידי עידן'==n[0]['body'],'הוצאה מהאפליקציה מגיעה: '+json.dumps([x['title']+' / '+x['body'] for x in n],ensure_ascii=False));k=n[0]['url']
        tab(a,'music');a.wait_for_timeout(300);ok(not push_(c),'סוג שכיביתי לא נשלח')
        # קובץ השירות האמיתי: הצגה ולחיצה
        w=c.context.service_workers[0] if c.context.service_workers else c.context.wait_for_event('serviceworker')
        w.evaluate("d=>{self.dispatchEvent(new PushEvent('push',{data:JSON.stringify(d)}))}",n[0]);c.wait_for_timeout(600);z=w.evaluate("async()=>(await self.registration.getNotifications()).map(x=>[x.title,x.body,x.data.url])");ok(z==[['הוצאה חדשה: דלק','300 ₪, שולם על ידי עידן',k]],'ההתראה מוצגת בטלפון')
        w.evaluate("async()=>{const n=(await self.registration.getNotifications())[0];self.dispatchEvent(new NotificationEvent('notificationclick',{notification:n}))}");c.wait_for_timeout(1500);ok(c.locator('.panel').count()==1 and 'דלק' in c.inner_text('.panel'),'לחיצה כשהאפליקציה פתוחה: נפתחת ההוצאה');c.screenshot(path=out+'/4_open.png')
        c.goto('about:blank');c.goto(u+'?live#o='+k);c.wait_for_timeout(3000);ok(c.locator('.panel').count()==1 and 'דלק' in c.inner_text('.panel'),'לחיצה כשהיא סגורה: נפתחת על אותה הוצאה');c.keyboard.press('Escape');c.wait_for_timeout(500)
        c.goto('about:blank');c.goto(u+'?live#o=00000000-0000-4000-8000-000000000000');c.wait_for_timeout(3000);ok(c.locator('.tabs').count()==1 and not c.locator('.panel').count(),'פריט שנמחק: נפתח הבית, בלי תקלה')
        m=sql("select id from havuyacht.members where name='דני'");tok=a.evaluate("JSON.parse(localStorage.getItem('havuyacht-live.member')).token");sql("select public.havuyacht_call('cut',:'t',jsonb_build_object('id',:'i'))",t=tok,i=m);c.evaluate("document.dispatchEvent(new Event('visibilitychange'))");c.wait_for_timeout(1500);ok(sql("select count(*) from havuyacht.push_subs")=='0' and c.evaluate("localStorage.getItem('T.on')")is None,'טלפון שנותק מפסיק לקבל, גם בשרת וגם במכשיר')
        tab(a,'home');a.evaluate("window.__deny=1");a.click('#now [data-a=pushAsk]');a.wait_for_timeout(600);a.click('.pushy [data-y]');a.wait_for_timeout(700);ok('חסומות באייפון' in a.inner_text('.pushy') and a.locator('.stepsl li').count()==4,'סירוב: צעדים לפתיחה');a.screenshot(path=out+'/6_steps.png');a.evaluate("localStorage.setItem('T.perm','granted')");a.click('.pushy [data-n]');a.wait_for_timeout(600);a.click('#gear');a.wait_for_timeout(400);ok('חסומות באייפון' in a.inner_text('#main'),'חסום: הסבר איך פותחים');a.screenshot(path=out+'/5_denied.png')
        a.reload();a.wait_for_timeout(3500);ok(sql("select count(*) from havuyacht.push_subs")=='1' and not a.locator('.pushy').count() and 'ההתראות כבויות' not in a.inner_text('#now'),'אושר בהגדרות האייפון: נרשם לבד, בלי לשאול שוב')
        # הפעילו פעם אחת וכיבו: לא קופץ יותר, רק הכפתור הצהוב בבית
        now=lambda g:g.inner_text('#now');e=phone('רוני',2);ok(pn(e)==1,'חדש: קופץ')
        e.click('.pushy [data-n]');e.wait_for_timeout(600);HI="h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'))}"
        e.evaluate("()=>{const d=Date.now.bind(Date);window.__j=0;Date.now=()=>d()+window.__j}");e.evaluate(HI,True);e.evaluate("window.__j=20000");e.evaluate(HI,False);e.wait_for_timeout(1500);ok(not pn(e),'יצאו ל־20 שניות: לא קופץ')
        e.evaluate(HI,True);e.evaluate("window.__j=420000");e.evaluate(HI,False);e.wait_for_timeout(1800);ok(pn(e)==1,'חזרו אחרי כמה דקות: קופץ');e.wait_for_timeout(1500);e.screenshot(path=out+'/8_pop.png')
        e.click('.pushy [data-y]');e.wait_for_timeout(1800);e.click('.pushy [data-n]');e.wait_for_timeout(700);ok('כבויות' not in now(e),'הפעילו: אין תזכורת')
        e.click('#gear');e.wait_for_timeout(500);e.click('[data-a=note][data-k=new]');e.wait_for_timeout(500);e.click('[data-a=note][data-k=money]');e.wait_for_timeout(700);tab(e,'home');e.reload();e.wait_for_timeout(3500);ok(not pn(e) and 'חלק מההתראות כבויות' in now(e) and 'כסף, דברים חדשים' in now(e),'כיבו חלק: לא קופץ, ומופיע בבית מה כבוי');e.screenshot(path=out+'/9_part.png')
        e.click('#now [data-a=noteAll]');e.wait_for_timeout(1200);ok('כבויות' not in now(e) and json.loads(sql("select notes from havuyacht.members where name='רוני'"))=={'new':True,'money':True},'נגיעה אחת מדליקה הכל')
        e.click('#gear');e.wait_for_timeout(500);e.click('[data-a=pushOff]');e.wait_for_timeout(600);e.locator('#sheet button',has_text='לכבות').last.click();e.wait_for_timeout(1200);tab(e,'home');e.reload();e.wait_for_timeout(3500);ok(not pn(e) and 'ההתראות כבויות' in e.inner_text('#now li') and e.locator('#now .btn.sun').count()==1,'כיבו הכל: לא קופץ, והכפתור הצהוב ראשון בבית');e.wait_for_timeout(2500);e.screenshot(path=out+'/10_off.png')
        e.click('#now .btn.sun');e.wait_for_timeout(1800);ok('כבויות' not in now(e) and not pn(e),'נגיעה אחת מפעילה בחזרה')
        e.evaluate("localStorage.setItem('T.perm','denied')");e.reload();e.wait_for_timeout(3500);ok(not pn(e) and 'חסומות' in now(e),'הפעילו ואז חסמו בהגדרות האייפון: לא קופץ, מופיע בבית')
        ok(not er,'בלי שגיאות '+str(er));b.close()
finally:
    su(f"{B}/pg_ctl -D {D}/db -m immediate stop");shutil.rmtree(D,ignore_errors=True)
print('נכשל:' if bad else 'עבר',bad or '');sys.exit(1 if bad else 0)
