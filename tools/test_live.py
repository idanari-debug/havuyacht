"""שני טלפונים מול מסד נתונים מקומי שמריץ את פונקציית השרת האמיתית. שימוש: python3 tools/test_live.py תיקיית_צילומים"""
import sys,subprocess,os,json,tempfile,glob,shutil;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/live';os.makedirs(out,exist_ok=True)
B=sorted(glob.glob('/usr/lib/postgresql/*/bin'))[-1];D=tempfile.mkdtemp();os.chmod(D,0o777);P='5598'
def su(c):return subprocess.run(['su','postgres','-s','/bin/bash','-c',c],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def sql(q,**v):
    r=subprocess.run([B+'/psql','-h',D,'-p',P,'-U','postgres','-qtA','-v','ON_ERROR_STOP=1']+[x for k,w in v.items() for x in('-v',f'{k}={w}')],input=q,capture_output=True,text=True)
    if r.returncode:raise Exception(r.stderr)
    return r.stdout.strip()
su(f"{B}/initdb -D {D}/db -U postgres -A trust && {B}/pg_ctl -D {D}/db -o '-p {P} -k {D}' -l {D}/log -w start")
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','lavfi','-i','sine=f=440:d=20','-c:a','libopus','/tmp/snd.ogg'],check=True)
def ok(x,m):print('✓' if x else '✗',m);assert x,m
try:
    sql("create role anon nologin;create role authenticated nologin;grant usage on schema public to anon;");sql(open('supabase/group.sql').read());sql("insert into havuyacht.groups(code_hash) values(encode(sha256('TESTCODE1234'),'hex'))")
    sv,u=C.serve('.')
    def rpc(r):
        q=r.request
        if '_backup' in q.url and q.method!='OPTIONS':return r.fulfill(status=404,headers={'Access-Control-Allow-Origin':'*'},body='{}')   # הגיבוי נבדק ב־test_safe.py
        if q.method=='OPTIONS':return r.fulfill(status=204,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'})
        b=json.loads(q.post_data);t=b.get('t');v=dict(a=b['a'],b=json.dumps(b['b']),t=t or '')
        r.fulfill(content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=sql("set role anon;select public.havuyacht_call(:'a',nullif(:'t',''),:'b'::jsonb);",**v))
    SONG={'songs':[{'id':'5','title':'שיר בדיקה','artist':'זמר','art':'https://is1-ssl.mzstatic.com/x.jpg','preview':'https://audio-ssl.itunes.apple.com/x.m4a','apple':'https://music.apple.com/x'}]}
    def fn(r):
        if r.request.method=='OPTIONS':return r.fulfill(status=204,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'})
        r.fulfill(content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps(SONG))
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None);er=[]
        def phone(name,code='TESTCODE1234'):
            c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block');c.route('**/rest/v1/rpc/**',rpc);c.route('**/functions/v1/**',fn);c.route('**/*mzstatic.com/**',lambda r:r.fulfill(content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg"/>'));c.route('**/*itunes.apple.com/**',lambda r:r.fulfill(content_type='audio/ogg',body=open('/tmp/snd.ogg','rb').read()))
            g=c.new_page();g.on('pageerror',lambda e:er.append(name+': '+str(e)) if "'update'" not in str(e) else None);g.goto(u+'?live');g.wait_for_selector('[name=code]');g.fill('[name=code]',code);g.fill('[name=name]',name);g.keyboard.press('Enter');g.wait_for_timeout(1500);nw=g.locator('.gcard [data-k^="new|"]');nw.count() and nw.click();g.wait_for_selector('.gate [role=alert], #sv',timeout=30000);g.wait_for_timeout(600);return g
        def intro(g):
            g.get_by_text('לעלות לסיפון').click();g.wait_for_timeout(2600)
            if g.get_by_text('דילוג').count():g.get_by_text('דילוג').click();g.wait_for_timeout(500)
            if g.locator('.pushy').count():g.click('.pushy [data-n]');g.wait_for_timeout(600)
        def tab(g,k):g.click(f'.tabs [data-k={k}]');g.wait_for_timeout(500)
        def sync(g):g.evaluate("document.dispatchEvent(new Event('visibilitychange'))");g.wait_for_timeout(1500)
        z=phone('זר','WRONGCODE123');ok(z.get_by_text('קוד ההזמנה לא נכון').count()>0,'קוד שגוי נדחה')
        a=phone('אלון');intro(a);a.screenshot(path=out+'/1_home.png');ok(a.get_by_role('button',name='אלון').count()>0,'ראשון על הסיפון')
        for k in('money','lists','music','feed','home'):tab(a,k);a.screenshot(path=f'{out}/2_{k}.png')
        for k in('polls','album','docs','sys'):
            tab(a,'home');x=a.locator(f'[data-a=tab][data-k={k}]')
            if x.count():x.first.click();a.wait_for_timeout(500);a.screenshot(path=f'{out}/3_{k}.png')
        tab(a,'music');a.click('[data-a=edit][data-k=song]');a.wait_for_timeout(500);a.fill('[name=t]','שיר');a.wait_for_timeout(1000);a.screenshot(path=out+'/4_search.png');a.evaluate("()=>{window.PA=[];const o=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!PA.includes(this))PA.push(this);return o.call(this)}}");on=lambda:a.evaluate("PA.some(x=>!x.paused)")
        a.click('[data-cta]');a.wait_for_timeout(400);ok(a.get_by_text('צריך לבחור שיר מהרשימה').count()>0,'שמירה בלי לבחור שיר: הסבר ולא שיר ריק')
        a.click('.pv');a.wait_for_timeout(700);ok(on() and a.input_value('[name=a]')=='זמר' and a.locator('.fd.on').count()==1,'ניגון מההצעות מתנגן וגם בוחר את השיר');a.screenshot(path=out+'/5_picked.png')
        a.click('[data-cta]');a.wait_for_timeout(1500);ok(not on(),'אחרי שמירה הניגון נעצר')
        ok(sql("select body->>'preview' from havuyacht.docs where body->>'type'='song'").startswith('https://audio'),'השיר נשמר בשרת עם קטע להאזנה');a.screenshot(path=out+'/6_song.png');a.click('.lp');a.wait_for_timeout(700);ok(on() and a.locator('.lp[aria-pressed=true]').count()==1,'ניגון מהרשימה עובד');a.click('.lp');a.wait_for_timeout(300);ok(not on(),'לחיצה נוספת עוצרת')
        a.click('[data-a=edit][data-k=song]');a.wait_for_timeout(500);a.fill('[name=t]','שיר');a.wait_for_timeout(1000);a.click('.pv');a.wait_for_timeout(600);a.evaluate("document.querySelector('.scrim').click()");a.wait_for_timeout(1500);ok(not on(),'סגירת החלון בלי לשמור עוצרת')
        a.click('[data-a=plist][data-k=apple]');a.wait_for_timeout(500);a.fill('[name=u]','https://example.com/x');a.click('form .btn.pri');a.wait_for_timeout(400);ok(a.get_by_text('זה לא קישור של').count()>0,'קישור זר נדחה');a.screenshot(path=out+'/6b_link.png');a.fill('[name=u]','https://music.apple.com/il/playlist/x/pl.u-1');a.click('form .btn.pri');a.wait_for_timeout(1500)
        a.click('[data-a=plist][data-k=apple]');a.wait_for_timeout(500);a.screenshot(path=out+'/6c_plist.png');ok(a.locator('#pm [data-in]').count()==1,'השיר מחכה לפלייליסט');a.click('#pm [data-in]');a.wait_for_timeout(900);ok(a.get_by_text('כל השירים כבר בפלייליסט').count()>0,'סומן כנוסף');a.evaluate("document.querySelector('.scrim').click()");a.wait_for_timeout(900)
        c=phone('בר');intro(c);tab(c,'music');ok(c.get_by_text('שיר בדיקה').count()>0,'חבר שני רואה את השיר')
        tab(c,'home');ok(c.locator('.quad button').count()==2 and not c.locator('.quad [data-k=docs]').count(),'בלי מסלול, ואיסוף פרטים לא מוצג לפני שיש הצפנה');sql("insert into havuyacht.docs(id,grp,member,body) select gen_random_uuid(),grp,id,'{\"type\":\"day\",\"n\":2,\"title\":\"ישן\"}'::jsonb from havuyacht.members limit 1")
        sync(a);tab(a,'home');ok(a.locator('#boat').count()==1,'יום ישן במסלול לא מפריע')
        tab(c,'music')
        c.click('.cards [data-a=react]');c.wait_for_timeout(1200);sync(a);ok(sql("select count(*) from havuyacht.docs where body->>'type'='react'")=='1','תגובה של השני נשמרה');a.screenshot(path=out+'/7_react.png')
        tab(a,'home');ok(a.get_by_role('button',name='בר',exact=True).count()>0,'שניים על הסיפון אצל הראשון');a.screenshot(path=out+'/8_two.png')
        mv=a.evaluate("async()=>(await import('/js/api-group.js')).moveLink()");h=b.new_context(viewport={'width':390,'height':844},service_workers='block');h.route('**/rest/v1/rpc/**',rpc);k=h.new_page();k.goto(u);k.wait_for_selector('[name=code]');ok(k.input_value('[name=code]')=='DEMO','סמל ישן נפתח על הדגם');k.fill('[name=code]','DEMO'+mv);k.wait_for_selector('.tabs',timeout=20000);k.wait_for_timeout(4500);k.keyboard.press('Escape');k.wait_for_timeout(900);tab(k,'music');ok(k.get_by_text('שיר בדיקה').count()>0 and sql("select count(*) from havuyacht.members")=='2','הדבקה בסמל הישן: אותו משתמש, באפליקציה האמיתית');k.goto(u);k.wait_for_selector('.tabs',timeout=20000);k.wait_for_timeout(4500);tab(k,'music');ok(k.get_by_text('שיר בדיקה').count()>0,'ובפתיחה הבאה מהסמל נשארים בפנים')
        y=b.new_context(viewport={'width':390,'height':844},service_workers='block');y.route('**/rest/v1/rpc/**',rpc);w=y.new_page();w.goto(u);w.wait_for_selector('[name=code]');w.fill('[name=code]','TESTCODE1234');w.fill('[name=name]','גל');w.keyboard.press('Enter');w.wait_for_timeout(3000);ok('live' in w.url and 'ההזמנה התקבלה' in w.inner_text('.gcard'),'קוד אמיתי במסך הדגם מעביר לאמיתי')
        a.reload();a.wait_for_timeout(2000);ok(a.locator('.tabs').count()==1,'נשארים מחוברים אחרי סגירה');a.goto(u+'?demo');a.wait_for_timeout(1500);ok(a.input_value('[name=code]')=='DEMO','חזרה לדגם, בלי לערבב נתונים')
        ok(not er,'בלי שגיאות '+str(er));b.close()
finally:
    su(f"{B}/pg_ctl -D {D}/db -m immediate stop");shutil.rmtree(D,ignore_errors=True)
