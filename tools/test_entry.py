"""כניסה, התקנה, חזרה לחשבון וניהול חברים, מול פונקציית השרת האמיתית במסד מקומי. שימוש: python3 tools/test_entry.py תיקיית_צילומים"""
import sys,subprocess,os,json,tempfile,glob,shutil;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/entry';os.makedirs(out,exist_ok=True)
B=sorted(glob.glob('/usr/lib/postgresql/*/bin'))[-1];D=tempfile.mkdtemp();os.chmod(D,0o777);P='5597';CODE='TESTCODE1234';PW='גלים 2027'
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
IPAD='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';MAC=IPAD+' '
from urllib.parse import quote
def su(c):return subprocess.run(['su','postgres','-s','/bin/bash','-c',c],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def sql(q,**v):
    r=subprocess.run([B+'/psql','-h',D,'-p',P,'-U','postgres','-qtA','-v','ON_ERROR_STOP=1']+[x for k,w in v.items() for x in('-v',f'{k}={w}')],input=q,capture_output=True,text=True)
    if r.returncode:raise Exception(r.stderr)
    return r.stdout.strip()
su(f"{B}/initdb -D {D}/db -U postgres -A trust && {B}/pg_ctl -D {D}/db -o '-p {P} -k {D}' -l {D}/log -w start");bad=[];n=[0];H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};lose=set()
def ok(x,m):
    print('✓' if x else '✗',m)
    if not x:bad.append(m)
try:
    sql("create role anon nologin;create role authenticated nologin;create role service_role nologin;grant usage on schema public to anon;");sql(open('supabase/group.sql').read());sql(open('supabase/spotify.sql').read());sql(open('supabase/push.sql').read());sql(f"insert into havuyacht.groups(code_hash) values(encode(sha256('{CODE}'),'hex'))")
    sv,u=C.serve('.')
    def rpc(r):
        q=r.request
        if '_backup' in q.url and q.method!='OPTIONS':return r.fulfill(status=404,headers={'Access-Control-Allow-Origin':'*'},body='{}')   # הגיבוי נבדק ב־test_safe.py
        if q.method=='OPTIONS':return r.fulfill(status=204,headers=H)
        b=json.loads(q.post_data);res=sql("set role anon;select public.havuyacht_call(:'a',nullif(:'t',''),:'b'::jsonb);",a=b['a'],b=json.dumps(b['b']),t=b.get('t') or '')
        if b['a'] in lose:lose.discard(b['a']);return r.abort()   # השרת ביצע, והתשובה אבדה בדרך
        r.fulfill(content_type='application/json',headers=H,body=res)
    with sync_playwright() as p:
        b=C.launch(p);er=[]
        def phone(url,icon=True,ua=UA):
            c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=ua,service_workers='block',locale='he-IL',timezone_id='Asia/Jerusalem',permissions=['clipboard-read','clipboard-write'],reduced_motion='reduce')
            c.add_init_script("try{localStorage.setItem('havuyacht-live.later','9999999999999')}catch(e){}")   # בקשת ההתראות נבדקת ב־test_notes.py
            c.add_init_script("Object.defineProperty(navigator,'maxTouchPoints',{value:%d})"%(0 if ua.endswith(' ') else 5))
            if icon:c.add_init_script("Object.defineProperty(navigator,'standalone',{value:true})")
            c.route('**/rest/v1/rpc/**',rpc);c.route('**/functions/v1/**',lambda r:r.fulfill(content_type='application/json',headers=H,body='{}'));c.route('**/wa.me/**',lambda r:r.fulfill(body='wa'))
            g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.goto(url);g.wait_for_timeout(900);return g
        def s(g,x):n[0]+=1;g.wait_for_timeout(300);g.screenshot(path=f'{out}/{n[0]:02d}_{x}.png');[er.append(f'{x}: {m}') for v,m in g.evaluate(C.JS) if v=='חמור' or 'ניגודיות' in m or 'חתוך' in m]
        v=lambda g:g.evaluate("(document.querySelector('.gcard')||{dataset:{}}).dataset.v||(document.querySelector('.tabs')?'home':'')")
        def tap(g,t):g.get_by_role('button',name=t).first.click();g.wait_for_timeout(900)
        def reg(g,name,pw=PW):
            g.fill('[name=name]',name);g.fill('[name=pass]',pw);g.click('.gcard .btn.pri');g.wait_for_timeout(1300)
        def board(g):
            g.click('#sv');g.wait_for_timeout(1800)
            if g.get_by_text('דילוג').count():g.get_by_text('דילוג').click();g.wait_for_timeout(500)
            if g.locator('.pushy').count():g.click('.pushy [data-n]');g.wait_for_timeout(600)
        def sync(g):g.evaluate("document.dispatchEvent(new Event('visibilitychange'))");g.wait_for_timeout(1300)
        members=lambda w='':int(sql('select count(*) from havuyacht.members '+w))
        L=u+'?live#i='+CODE
        # מנהל
        a=phone(L);ok(v(a)=='join' and not a.locator('[name=code]').count(),'מהסמל: ההזמנה כבר בפנים, רק שם');s(a,'join');reg(a,'עידן');board(a);ok(v(a)=='home','המנהל בפנים')
        # התקנה מספארי
        w=phone(L,False);ok(v(w)=='symbol' and CODE in w.url and not w.locator('[name=name]').count(),'בספארי: קודם סמל, וההזמנה נשארת בכתובת');s(w,'install')
        z=phone(L,False,UA.replace(' Safari/604.1',''));ok('פותחים בספארי' in z.inner_text('.gcard'),'דפדפן פנימי: מפנה לספארי');s(z,'inside')
        # הסמל נשמר בלי ההזמנה
        d=phone(u+'?live');d.evaluate("t=>navigator.clipboard.writeText(t)",f'עולים לסיפון!\n\n{L}\n\n1. פותחים');s(d,'nocode');tap(d,'הדבקה');ok('ההזמנה התקבלה' in d.inner_text('.gcard'),'הדבקת כל ההודעה מוואטסאפ מזוהה')
        reg(d,'עי דן','לא שלי 99');ok(v(d)=='join' and 'כבר יש כאן עידן' in d.inner_text('.gcard') and members()==1,'שם כמעט זהה עם סיסמה אחרת: לא נפתח חשבון, ולא נכנסים');s(d,'taken');reg(d,'דני','123456');ok('קלה מדי' in d.inner_text('.gcard') and members()==1,'סיסמה קלה נדחית');lose.add('join');reg(d,'דני');ok('אין חיבור' in d.inner_text('.gcard'),'הקליטה נפלה בזמן ההרשמה');ok(d.input_value('[name=pass]')==PW,'והסיסמה לא נמחקה מהשדה');s(d,'offline');d.reload();d.wait_for_timeout(900);reg(d,'דני');ok('כבר כאן' not in d.inner_text('body') and d.locator('#sv').count()==1 and members()==2,'ניסיון נוסף: אותו חשבון, בלי "שם תפוס"');board(d)
        # נרשם בספארי ואז התקין
        ok(w.get_by_text('להמשיך בדפדפן').count()==0,'בספארי אי אפשר להירשם, רק להתקין');w1=phone(L);reg(w1,'נועה');board(w1);st=w1.evaluate('JSON.stringify(localStorage)');w2=phone(L,False);w2.evaluate('t=>{const o=JSON.parse(t);for(const k in o)localStorage.setItem(k,o[k])}',st);w2.goto(u+'?live');w2.wait_for_timeout(1200);ok(v(w2)=='symbol' and '#m=' in w2.url,'מי שרשום בספארי מקבל מעבר לסמל');s(w2,'move')
        i2=phone(w2.url);i2.wait_for_timeout(2500);ok(v(i2)=='home' and members()==3 and '#m' not in i2.url,'הסמל נפתח מחובר לאותו חשבון');s(i2,'moved')
        # שם תפוס, וחזרה מטלפון חדש
        # אייפד: בלי סמל, אותו שם ואותה סיסמה, גם אם לחצו בטעות על הרשמה
        ip=phone(L,False,IPAD);ok(v(ip)=='join','באייפד נכנסים ישר, בלי סמל');reg(ip,'דני');ip.wait_for_timeout(1800);ok(v(ip)=='home' and members()==3,'אותו שם ואותה סיסמה: אותו משתמש, בלי חשבון שני');sync(d);ok(v(d)=='home','והטלפון נשאר מחובר')
        pc=phone(L+'&u='+quote('דני'),False,MAC);ok(v(pc)=='login' and pc.input_value('[name=name]')=='דני','קישור ממכשיר אחר: ישר לכניסה, והשם כתוב');s(pc,'login');pc.fill('[name=pass]','טעות 123');pc.click('.gcard .btn.pri');pc.wait_for_timeout(1200);ok('לא נכונה' in pc.inner_text('.gcard'),'סיסמה שגויה');pc.click('[data-eye]');ok(pc.get_attribute('[name=pass]','type')=='text','הצגת סיסמה');pc.fill('[name=pass]',PW);pc.click('.gcard .btn.pri');pc.wait_for_timeout(2800);ok(v(pc)=='home' and members()==3,'מחשב: אותו משתמש')
        def devs(g):g.click('.tabs [data-k=home]');g.wait_for_timeout(500);g.click('#gear');g.wait_for_timeout(600);g.click('[data-a=devs]');g.wait_for_timeout(1300)
        devs(d);x=d.inner_text('.panel');ok('אייפד' in x and 'מק' in x and 'המכשיר הזה' in x,'רשימת המכשירים');s(d,'devs');tap(d,'לשלוח לעצמי');d.locator('.panel .it',has_text='מק').locator('[data-off]').click();d.wait_for_timeout(700);d.locator('.panel [data-yes]').click();d.wait_for_timeout(1800);d.keyboard.press('Escape');d.wait_for_timeout(500);sync(pc);ok(v(pc)=='login' and 'נותק' in pc.inner_text('.gcard') and v(d)=='home','ניתוק מכשיר אחד: רק הוא יוצא');sync(ip);ok(v(ip)=='home','והאייפד נשאר');s(pc,'cut')
        # שכחתי סיסמה, מטלפון חדש
        t=phone(L);reg(t,'דני','שכחתי 555');ok('הסיסמה לא מתאימה' in t.inner_text('.gcard') and members()==3,'סיסמה שגויה לא פותחת חשבון נוסף');tap(t,'כבר יש לי משתמש');tap(t,'שכחתי סיסמה');s(t,'forgot');tap(t,'דני');ok(v(t)=='wait','מחכים לאישור');pin=t.inner_text('.pnum').strip();s(t,'wait');t.reload();t.wait_for_timeout(900);ok(v(t)=='wait' and t.inner_text('.pnum').strip()==pin,'סגירה ופתיחה: אותה בקשה')
        sync(a);ok('דני: בקשה לחזור' in a.inner_text('#now'),'המנהל רואה את זה בבית');s(a,'home');a.click('.tabs [data-k=home]');a.click('#gear');a.wait_for_timeout(500);s(a,'sys');a.click('[data-k=crew]');a.wait_for_timeout(500);ok(pin in a.inner_text('#main'),'אותו מספר אצל המנהל');s(a,'crew')
        tap(a,'לאשר');t.wait_for_timeout(7500);ok(v(t)=='home' and members()==3 and 'בוחרים סיסמה' in t.inner_text('.panel'),'אחרי אישור נפתח לבד, אותו חשבון, ובוחרים סיסמה חדשה');s(t,'newpass');t.fill('.panel [name=pass]','מפרש 88');t.click('.panel .pri');t.wait_for_timeout(1500);ok(not t.locator('.panel').count() and sql("select count(*) from havuyacht.members where name='דני' and pass is not null")=='1','הסיסמה נשמרה');sync(d);ok(v(d)=='home','והטלפון השני לא נותק')
        # החלפת סיסמה מנתקת את כל השאר
        devs(t);t.click('.panel [data-do=pass]');t.wait_for_timeout(900);s(t,'change');t.fill('.panel [name=old]','לא נכון');t.fill('.panel [name=pass]',PW);t.click('.panel .pri');t.wait_for_timeout(900);ok('הנוכחית לא נכונה' in t.inner_text('.panel'),'בלי הסיסמה הנוכחית אין החלפה');t.fill('.panel [name=old]','מפרש 88');t.click('.panel .pri');t.wait_for_timeout(1500);sync(d);d.wait_for_timeout(600);sync(ip);ok(v(d)=='login' and v(ip)=='login' and v(t)=='home' and d.input_value('[name=name]')=='דני','החלפת סיסמה: רק המכשיר הזה נשאר, והאחרים זוכרים את השם');ok(d.evaluate("(async()=>{const x=await import('/js/db.js');return (await x.allDocs()).length})()")==0,'והנתונים נמחקו מהם');s(d,'dropped')
        ok(all(PW not in g.evaluate("JSON.stringify(localStorage)+JSON.stringify(sessionStorage)") and PW not in g.content() for g in (a,d,t,ip)),'הסיסמה לא נשמרת באף מכשיר')
        d.reload();d.wait_for_timeout(900);tap(d,'שכחתי סיסמה');ok(v(d)=='who' and 'עידן' in d.inner_text('.nms'),'רשימת כל השמות');s(d,'who');tap(d,'נועה');sync(a);a.click('.tabs [data-k=home]');a.click('#gear');a.wait_for_timeout(400);a.click('[data-k=crew]');a.wait_for_timeout(500);tap(a,'לא לאשר');d.wait_for_timeout(5500);ok('לא אושרה' in d.inner_text('.gcard'),'דחייה חוזרת למסך הכניסה')
        # יציאה ממכשיר משותף
        reg(ip,'דני');ip.wait_for_timeout(1500);devs(ip);ip.click('.panel [data-do=out]');ip.wait_for_timeout(800);ip.locator('.panel [data-yes]').click();ip.wait_for_timeout(2000);ok(v(ip)=='login' and v(t)=='home','יציאה מהאייפד לא נוגעת בטלפון')
        # כסף: מי שעזב
        a.evaluate("k=>{}",0);ids=dict(x.split('|') for x in sql("select name||'|'||id from havuyacht.members").split('\n'))
        a.click('.tabs [data-k=money]');a.click('.dock .btn');a.wait_for_timeout(500);a.fill('[name=s]','300');a.fill('[name=t]','דלק');a.click('[data-n=cur] [data-v=ILS]');a.click('[data-cta]');a.wait_for_timeout(1200)
        i2.click('.tabs [data-k=lists]');i2.wait_for_timeout(500);i2.click('.dock .btn');i2.wait_for_timeout(500);i2.fill('[name=t]','רמקול');i2.click('[data-cta]');i2.wait_for_timeout(1000);i2.get_by_role('button',name='עליי').last.click();i2.wait_for_timeout(2200);sync(a)
        a.click('.tabs [data-k=money]');a.wait_for_timeout(400);ok('200' in a.inner_text('#bal'),'שלושה: מגיע למנהל 200')
        def crew():a.click('.tabs [data-k=home]');a.click('#gear');a.wait_for_timeout(400);a.click('[data-k=crew]');a.wait_for_timeout(500)
        crew();tap(a,'נועה');s(a,'one');tap(a,'להסיר מהחבורה');s(a,'leave');a.click('[data-w="1"]');a.wait_for_timeout(1500);s(a,'left');a.click('.tabs [data-k=money]');a.wait_for_timeout(400);ok('200' in a.inner_text('#bal'),'עזבה ונשארה בחישוב: 200');a.click('.tabs [data-k=lists]');a.wait_for_timeout(400);ok(a.get_by_role('button',name='עליי').count()>0,'מה שלקחה חזר להיות פנוי')
        sync(i2);ok(v(i2)=='login','אין לה גישה')
        crew();tap(a,'נועה');tap(a,'להחזיר לחבורה');tap(a,'נועה');tap(a,'להסיר מהחבורה');a.click('[data-w="0"]');a.wait_for_timeout(1500);a.click('.tabs [data-k=money]');a.wait_for_timeout(400);ok('150' in a.inner_text('#bal'),'לא באה לטיול: מתחלק בין שניים, 150');ok(sql("select count(*) from havuyacht.docs where deleted_at is null and body->>'type'='gear'")=='1','שום רישום לא נמחק')
        a.click('.tabs [data-k=home]');a.wait_for_timeout(500);ok(a.locator('.hero .prs').count()==2,'על הסיפון נשארו שניים')
        crew();tap(a,'דני');tap(a,'לתקן את השם');a.fill('[name=n]','דניאל');a.click('.panel .pri');a.wait_for_timeout(1300);ok('דניאל' in a.inner_text('#main'),'תיקון שם');sync(t);ok(v(t)=='home','ומי שתוקן נשאר בפנים')
        gl=lambda:a.evaluate("navigator.clipboard.readText()");cd=lambda t:t.split('#i=')[1][:12]
        tap(a,'להזמין לחבורה');ok(not a.locator('.panel input').count(),'הזמנה: אין מה להקליד');s(a,'invite');a.click('[data-cp]');a.wait_for_timeout(500);m=gl();c1=cd(m);ok('?live#i=' in m and 'שיתוף' in m and c1!=CODE,'הודעת ההזמנה הועתקה, עם קוד מהשרת');tap(a,'להחליף את הקישור');s(a,'invite_new');a.locator('.panel .btn',has_text='להחליף').first.click();a.wait_for_timeout(1500);a.click('[data-cp]');a.wait_for_timeout(500);c2=cd(gl());ok(c2!=c1,'קישור חדש')
        w=phone(u+'?live#i='+c1);w.fill('[name=name]','ישן');w.fill('[name=pass]',PW);w.click('.gcard .btn.pri');w.wait_for_timeout(1200);ok('לא נכון' in w.inner_text('.gcard'),'הקישור הקודם מת');ok(v(t)=='home','ומי שבפנים לא מושפע');CODE=c2;L=u+'?live#i='+c2
        a.keyboard.press('Escape');a.wait_for_timeout(500)
        old=a.evaluate("localStorage.getItem('havuyacht-live.member')");lose.add('rotate');tap(a,'עידן');tap(a,'לנתק את שאר');tap(a,'לנתק');a.wait_for_timeout(500);sync(a);sync(a);ok(v(a)=='home' and a.evaluate("localStorage.getItem('havuyacht-live.member')")!=old,'החלפת מפתח שהתשובה עליה אבדה: המנהל נשאר בפנים')
        crew();tap(a,'דניאל');tap(a,'מכשיר אבד');a.locator('.panel [data-yes]').click();a.wait_for_timeout(900);sync(t);ok(v(t)=='login','ניתוק טלפון שאבד')
        # חשבון כפול: נתפס, מאוחד, והכסף מתוקן
        t.fill('[name=pass]',PW);t.click('.gcard .btn.pri');t.wait_for_timeout(2800);ok(v(t)=='home' and 'דניאל' in t.evaluate("localStorage.getItem('havuyacht-live.member')"),'חוזרים עם הסיסמה, גם אחרי שהמנהל שינה את השם')
        dp=phone(L);reg(dp,'דניאל הכפול');board(dp);dp.click('.tabs [data-k=money]');dp.click('.dock .btn');dp.wait_for_timeout(500);dp.fill('[name=s]','90');dp.fill('[name=t]','קפה');dp.click('[data-n=cur] [data-v=ILS]');dp.click('[data-cta]');dp.wait_for_timeout(1200);sync(a)
        a.click('.tabs [data-k=home]');a.wait_for_timeout(500);ok('הצטרפות חדשה: דניאל הכפול' in a.inner_text('#now') and True,'המנהל רואה מיד כל חשבון חדש');a.click('.tabs [data-k=money]');a.wait_for_timeout(400);b0=a.inner_text('#bal')
        crew();ok('השם דומה ל־דניאל' in a.inner_text('#main'),'והאפליקציה מצביעה על הכפילות');s(a,'newbie');a.locator('[data-a=crewSame]').last.click();a.wait_for_timeout(700);s(a,'merge');a.click('.panel [data-w] >> text="דניאל"');a.wait_for_timeout(600);s(a,'merge2');tap(a,'לאחד');a.wait_for_timeout(1500);ok(members("where left_at is null")==2,'אחרי איחוד: שניים בלבד')
        a.click('.tabs [data-k=money]');a.wait_for_timeout(400);b1=a.inner_text('#bal');ok('170' in b0 and '105' in b1,f'המאזן חושב מחדש בין שניים ({b0!r} ואז {b1!r})')
        sync(dp);dp.wait_for_timeout(700);ok(v(dp)=='home' and 'דניאל' in dp.evaluate("localStorage.getItem('havuyacht-live.member')") and 'הכפול' not in dp.evaluate("localStorage.getItem('havuyacht-live.member')"),'הטלפון של הכפול ממשיך על החשבון הנכון, בלי לעשות כלום');dp.reload();dp.wait_for_timeout(2500);dp.click('.tabs [data-k=money]');dp.wait_for_timeout(400);ok('105' in dp.inner_text('#bal'),'ואותו מאזן אצלו')
        dp.evaluate("for(const k of ['havuyacht-live.member'])localStorage.removeItem(k)");dp.reload();dp.wait_for_timeout(2500);ok(v(dp)=='home','האחסון הראשי נמחק: חוזר לבד לאותו חשבון')
        crew();a.click('[data-a=crewClose]');a.wait_for_timeout(1000);s(a,'closed');z2=phone(L);z2.fill('[name=name]','מישהו');z2.fill('[name=pass]',PW);z2.click('.gcard .btn.pri');z2.wait_for_timeout(1300);ok(v(z2)=='login' and 'סגורה' in z2.inner_text('.gcard') and members("where left_at is null")==2,'הרשמה סגורה: אין חשבון חדש, רק חזרה');s(z2,'shut');a.click('[data-a=crewClose]');a.wait_for_timeout(900)
        # שינוי שם עצמי
        did="JSON.parse(localStorage.getItem('havuyacht-live.member')).id";i0=dp.evaluate(did);dp.click('.tabs [data-k=home]');dp.click('#gear');dp.wait_for_timeout(500);dp.click('.mecard');dp.wait_for_timeout(700);s(dp,'myname');box="(()=>{const r=document.querySelector('#nm').getBoundingClientRect();return [r.top,r.bottom]})()";b0=dp.evaluate(box);dp.focus('#nm');dp.evaluate("document.documentElement.style.setProperty('--kb','336px')");dp.wait_for_timeout(300);b1=dp.evaluate(box);s(dp,'myname_kb');ok(b0==b1 and b1[0]>0 and b1[1]<844-336,f'עם מקלדת: שדה השם לא זז ונשאר גלוי {b1}');ok(dp.evaluate("parseFloat(getComputedStyle(document.querySelector('#nm')).fontSize)")>=16,'אין הגדלה אוטומטית של המסך');dp.evaluate("document.documentElement.style.setProperty('--kb','0px')");dp.fill('#nm','עידן');dp.click('#sv');dp.wait_for_timeout(900);ok('תפוס' in dp.inner_text('body') and dp.locator('#nm').count()==1,'שם תפוס: נשארים בחלון');dp.fill('#nm','דנוש');dp.click('#sv');dp.wait_for_timeout(2600);ok(dp.evaluate(did)==i0 and 'דנוש' in dp.evaluate("localStorage.getItem('havuyacht-live.last')"),'השם הוחלף, אותו חשבון, והטלפון זוכר אותו')
        dp.click('.tabs [data-k=money]');dp.wait_for_timeout(400);ok('105' in dp.inner_text('#bal'),'הכסף לא זז');sync(a);crew();ok('דנוש' in a.inner_text('#main') and 'קודם: ' in a.inner_text('#main'),'המנהל רואה את השם החדש ואת הקודם');s(a,'renamed')
        nw=phone(L);tap(nw,'כבר יש לי משתמש');tap(nw,'שכחתי סיסמה');ok('קודם: ' in nw.inner_text('.nms'),'בחזרה לחשבון מופיע גם השם הקודם');s(nw,'back_old');nw.get_by_role('button',name='דנוש').click();nw.wait_for_timeout(900);sync(a);tap(a,'לאשר');nw.wait_for_timeout(7500);nw.locator('.panel [data-later]').click();nw.wait_for_timeout(600);ok(nw.evaluate(did)==i0,'וחוזרים לאותו חשבון גם אחרי שינוי שם')
        # שער מהשרת: הוצאה חדשה מקבלת אותו, וקודמת לא זזה
        sql("insert into havuyacht.rates(day,v) values(current_date,35820)");sync(nw);nw.click('.tabs [data-k=money]');nw.click('.dock .btn');nw.wait_for_timeout(500);nw.click('[data-n=cur] [data-v=EUR]');nw.wait_for_timeout(200);ok(nw.input_value('[name=r]')=='3.582' and 'לפי השער' in nw.inner_text('#rt'),'שער אירו מהשרת, עם תאריך');nw.screenshot(path=out+'/rate.png');nw.keyboard.press('Escape');nw.wait_for_timeout(500);ok('105' in nw.inner_text('#bal'),'והמאזן לא זז')
        # הרשאות של חבר רגיל
        x=phone(L);reg(x,'גל');board(x);x.click('#gear');x.wait_for_timeout(500);ok(x.locator('[data-k=crew]').count()==0,'חבר רגיל לא רואה ניהול');
        # קישור ישן בסמל לא מנתק חיבור שעובד
        x.goto(u+'?live#m='+x.evaluate("btoa(JSON.stringify(['x','bad']))"));x.reload();x.wait_for_timeout(1500);ok(v(x)=='home','קישור ישן בכתובת הסמל לא מנתק')
        # הדגם
        q=phone(u);ok(q.input_value('[name=code]')=='DEMO','הדגם נשאר כמו שהיה');q.fill('[name=code]',f'הזמנה {L} שלום');q.wait_for_timeout(1500);ok('live' in q.url and 'ההזמנה התקבלה' in q.inner_text('.gcard'),'הדבקת הזמנה בדגם מעבירה לאמיתי')
        # לילה ומסך קטן
        for nm,vp in(('small',{'width':320,'height':568}),('night',{'width':390,'height':844})):
            w.set_viewport_size(vp);w.evaluate("l=>Look.set(l)",'night' if nm=='night' else 'day');s(w,'install_'+nm)
        e0=members();e1=phone(L,True,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36');e1.fill('[name=name]','חבר ראשון');e1.fill('[name=pass]',PW);s(e1,'desk');e1.click('.gcard .btn.pri');e1.wait_for_timeout(1500);ok(e1.locator('#sv').count()==1 and members()==e0+1,'שם אחד ולחיצה אחת: ישר לעיצוב הדמות');s(e1,'desk_in')
        ok(not er,'בלי שגיאות '+'\n'.join(dict.fromkeys(er)));b.close()
finally:
    su(f"{B}/pg_ctl -D {D}/db -m immediate stop");shutil.rmtree(D,ignore_errors=True)
print('נכשל:' if bad else 'עבר',bad or '');sys.exit(1 if bad else 0)
