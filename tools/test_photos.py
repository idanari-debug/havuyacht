"""ניסיון התמונות מקצה לקצה: הדף, פונקציית השרת האמיתית ומסד מקומי. רק גוגל מדומה, כולל חסימות דפדפן וניתוקים. שימוש: python3 tools/test_photos.py תיקיית_צילומים"""
import sys,subprocess,os,json,tempfile,glob,shutil,ssl,urllib.request,hashlib
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/photos';os.makedirs(out,exist_ok=True)
B=sorted(glob.glob('/usr/lib/postgresql/*/bin'))[-1];D=tempfile.mkdtemp();os.chmod(D,0o777);P='5595';F='5594';T=tempfile.mkdtemp();BASE='https://idanari-debug.github.io/havuyacht/';FN='https://nxhxxujhcvvbbrydjopl.supabase.co/functions/v1/havuyacht-photos'
def su(c):return subprocess.run(['su','postgres','-s','/bin/bash','-c',c],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def sh(*c,**k):return subprocess.run(c,check=True,capture_output=True,text=True,**k).stdout
def sql(q):
    r=subprocess.run([B+'/psql','-h',D,'-p',P,'-U','postgres','-qtA','-v','ON_ERROR_STOP=1'],input=q,capture_output=True,text=True)
    if r.returncode:raise Exception(r.stderr)
    return r.stdout.strip()
def ok(x,m):print('✓' if x else '✗',m,flush=True);assert x,m
cx=ssl._create_unverified_context()
def st(**k):return json.loads(urllib.request.build_opener(urllib.request.ProxyHandler({}),urllib.request.HTTPSHandler(context=cx)).open(urllib.request.Request(f'https://127.0.0.1:{F}/__state',data=json.dumps(k).encode() if k else None,headers={'Host':'x'})).read())
sh('openssl','req','-x509','-newkey','rsa:2048','-nodes','-keyout',T+'/k.pem','-out',T+'/c.pem','-days','2','-subj','/CN=x');sh('openssl','genpkey','-algorithm','RSA','-pkeyopt','rsa_keygen_bits:2048','-out',T+'/reader.key');sh('openssl','pkey','-in',T+'/reader.key','-pubout','-out',T+'/reader.pub')
json.dump({'web':{'client_id':'123-abc.apps.googleusercontent.com','client_secret':'GOCSPX-testtest'}},open(T+'/client.json','w'));json.dump({'type':'service_account','client_email':'viewer@trip.iam.gserviceaccount.com','private_key':open(T+'/reader.key').read()},open(T+'/reader.json','w'))
sh('ffmpeg','-y','-loglevel','error','-f','lavfi','-i','testsrc2=s=1280x720:d=12:r=30','-f','lavfi','-i','sine=f=440:d=12','-c:v','libx264','-b:v','9M','-minrate','9M','-maxrate','9M','-bufsize','9M','-x264-params','nal-hrd=cbr','-pix_fmt','yuv420p','-c:a','aac',T+'/IMG_1.mp4');shutil.copy('icons/icon-512.png',T+'/צילום.png')
md=lambda p:hashlib.md5(open(p,'rb').read()).hexdigest();VID=T+'/IMG_1.mp4';PIC=T+'/צילום.png';nd=None
su(f"{B}/initdb -D {D}/db -U postgres -A trust && {B}/pg_ctl -D {D}/db -o '-p {P} -k {D}' -l {D}/log -w start")
try:
    sql("create role anon nologin;create role authenticated nologin;create role service_role nologin;grant usage on schema public to anon,service_role;")
    for f in('group','photos'):sql(open(f'supabase/{f}.sql').read())
    sql("insert into havuyacht.groups(code_hash) values(encode(sha256('TESTCODE1234'),'hex'))")
    tk=[json.loads(sql(f"set role anon;select public.havuyacht_call('join',null,'{{\"sure\":true,\"code\":\"TESTCODE1234\",\"name\":\"{n}\"}}')")) for n in('אלון','בר')]
    nd=subprocess.Popen(['node','--no-warnings','--experimental-strip-types','tools/photos_mock.mjs',F,B+'/psql',D,P,T],stdout=subprocess.PIPE,text=True);nd.stdout.readline()
    import base64;link=lambda j:BASE+'?live#m='+base64.b64encode(json.dumps([j['id'],j['token']]).encode()).decode()
    with sync_playwright() as p:
        hosts=','.join(f'MAP {h} 127.0.0.1:{F}' for h in('www.googleapis.com','lh3.googleusercontent.com','idanari-debug.github.io','nxhxxujhcvvbbrydjopl.supabase.co'))
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,args=['--host-resolver-rules='+hosts,'--ignore-certificate-errors','--no-proxy-server']);er=[]
        def phone(j):
            c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,ignore_https_errors=True);g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if 'Content Security' in m.text else None);g.on('dialog',lambda d:d.accept());g.goto(BASE+'photos-lab/lab.html');g.wait_for_selector('#s-in:not([hidden])');return g
        def enter(g,j):g.fill('#link',link(j));g.click('#b-in');g.wait_for_timeout(1200)
        def till(g,x,ms=40000):
            for _ in range(ms//200):
                if g.evaluate(x):return
                g.wait_for_timeout(200)
            g.screenshot(path=out+'/stuck.png',full_page=True);raise Exception('לא קרה: '+x+' '+g.inner_text('body')[:600]+' '+str(st()['log'][-12:])+str(st()['bad']))
        def empty(g,ms=40000):till(g,"document.getElementById('s-q').hidden",ms);g.wait_for_timeout(500)
        def put(g,*f):g.set_input_files('#f-up',list(f));g.wait_for_selector('#s-q:not([hidden])',timeout=5000)
        ticks=lambda g:g.inner_text('#res');names=lambda:sorted(x['name'] for x in st()['files'].values() if x.get('data') and not x.get('trashed'))
        w=b.new_context(ignore_https_errors=True).new_page();w.goto(BASE);w.wait_for_timeout(4000);w.goto(BASE+'photos-lab/lab.html');w.wait_for_timeout(2500);ok(w.evaluate("async()=>{for(const k of await caches.keys()){const r=await(await caches.open(k)).match('/havuyacht/');if(r&&(await r.text()).includes('photos-lab')||r&&(await(await(await caches.open(k)).match('/havuyacht/')).text()).includes('ניסיון תמונות'))return false}return (await caches.keys()).length>0}"),'דף הניסיון לא נכנס במקום דף הבית בפתיחה בלי קליטה');w.close()
        a=phone(tk[0]);a.screenshot(path=out+'/1_in.png');a.fill('#link','שלום');a.click('#b-in');ok('לא קישור אישי' in a.inner_text('#err'),'קישור שגוי מוסבר');enter(a,tk[0]);ok(a.is_visible('#s-keys'),'המנהל מתבקש לחבר');a.screenshot(path=out+'/2_keys.png')
        c=phone(tk[1]);enter(c,tk[1]);ok(c.is_visible('#s-wait') and not c.is_visible('#s-keys'),'חבר רגיל לא רואה חיבור')
        a.set_input_files('#f-keys',[T+'/client.json']);a.wait_for_timeout(500);ok('חסר הקובץ של חשבון הצפייה' in a.inner_text('#err'),'קובץ אחד בלבד מוסבר')
        a.set_input_files('#f-keys',[T+'/reader.json',T+'/client.json']);a.wait_for_selector('#s-link:not([hidden])');a.screenshot(path=out+'/3_link.png')
        said=[]
        def approve(cancel=False):
            url=[];a.route('https://accounts.google.com/**',lambda r:(url.append(r.request.url),r.abort()));a.click('#b-link');a.wait_for_timeout(1500);a.unroute('https://accounts.google.com/**');q={k:v[0] for k,v in parse_qs(urlparse(url[0]).query).items()};a.goto(FN+f"?state={q['state']}"+('&error=access_denied' if cancel else '&code=C'));a.wait_for_timeout(700);said.append(a.inner_text('body'));a.goto(BASE+'photos-lab/lab.html?live');a.wait_for_timeout(1500);return q
        q=approve(True);ok('לא אישרת' in said[-1],'ביטול בגוגל מוסבר');st(scope='openid');approve();ok('חסר סימון' in said[-1],'הרשאה שלא סומנה מוסברת');st(scope='https://www.googleapis.com/auth/drive.file')
        q=approve();ok(a.is_visible('#s-up') and q['scope']=='https://www.googleapis.com/auth/drive.file' and q['access_type']=='offline' and q['redirect_uri']==FN,'חובר, ורק עם הרשאה לקבצים של האפליקציה');s=st();ok(s['perm']=={'type':'user','role':'reader','emailAddress':'viewer@trip.iam.gserviceaccount.com'} and s['last']['client_secret'] and len([1 for f in s['files'].values() if f['name']=='Havuyacht'])==1,'נוצרה תיקייה אחת, וחשבון הצפייה רק צופה')
        put(a,PIC,VID);empty(a);s=st();fs={f['name']:f for f in s['files'].values() if f.get('data')};ok(fs['צילום.png']['data']==md(PIC) and fs['IMG_1.mp4']['data']==md(VID),'תמונה וסרטון הגיעו זהים בית מול בית');ok('ישר מהטלפון לגוגל' in ticks(a),'ההעלאה עברה ישר, לא דרך השרת');root=[k for k,f in s['files'].items() if f['name']=='Havuyacht'][0];days=[f for f in s['files'].values() if f.get('parents')==[root]];ok(len(days)==1 and days[0]['name'][:2]=='20','תיקייה אחת ליום');a.screenshot(path=out+'/4_done.png',full_page=True)
        c.reload();c.wait_for_timeout(1500);ok(c.locator('#all .it').count()==2 and c.locator('#all button',has_text='מחיקה').count()==0,'חבר אחר רואה הכל ולא יכול למחוק');vd=c.locator('#all .it',has_text='IMG_1');pc=c.locator('#all .it',has_text='צילום')
        st(log=[]);vd.get_by_text('ניגון תוך כדי').click();till(c,"[...document.querySelectorAll('#res li')].some(l=>l.textContent.includes('תוך כדי')&&l.textContent.startsWith('✓'))",35000);lg=st()['log'];ok(any('media bytes=' in x for x in lg) and not any('upload' in x for x in lg),'סרטון מתנגן ישר מגוגל, בחלקים');c.screenshot(path=out+'/5_play.png',full_page=True)
        ok('VIEW' not in c.evaluate("performance.getEntriesByType('resource').map(x=>x.name).join()") ,'האישור לא מופיע בשום כתובת');cl=st()['claim'];ok(cl['scope'].endswith('drive.readonly') and cl['exp']-cl['iat']==3600,'אישור הצפייה לקריאה בלבד ולשעה')
        c.evaluate("()=>{const v=document.querySelector('video');v.currentTime=9}");till(c,"document.querySelector('video').currentTime>9.3&&!document.querySelector('video').error",15000);ok(True,'קפיצה לאמצע הסרטון עובדת')
        vd.get_by_text('ניגון אחרי הורדה').click();c.wait_for_timeout(3000);pc.get_by_text('ממוזערת').click();c.wait_for_timeout(800);pc.get_by_text('מקור').click();c.wait_for_timeout(1200);pc.get_by_text('להכין לשמירה').click();c.wait_for_timeout(800);ok(pc.get_by_text('לשמור לטלפון').count()==1,'קובץ מוכן לשמירה');x=ticks(c);ok(all(('✓\n'+k in x) or ('✓ '+k in x) or ('✓'+k in x.replace('\n','')) for k in('תמונה ממוזערת','תמונה מקורית','סרטון מתנגן אחרי')),'ממוזערת, מקור וניגון אחרי הורדה')
        r=c.evaluate("async id=>{const {token}=await import('../js/api-group.js');const r=await fetch('%s',{method:'POST',headers:{apikey:'x','content-type':'application/json'},body:JSON.stringify({a:'del',t:token(),id})});return r.status}"%FN,[k for k,f in st()['files'].items() if f['name']=='IMG_1.mp4'][0]);ok(r==403,'מחיקת קובץ של אחר נחסמת גם בשרת')
        v2=T+'/IMG_2.mp4';shutil.copy(VID,v2);st(cut=2);put(a,v2);empty(a);f=[f for f in st()['files'].values() if f['name']=='IMG_2.mp4'];ok(len(f)==1 and f[0]['data']==md(v2),'ניתוק פעמיים באמצע: ממשיך מאותו מקום, קובץ אחד ושלם')
        v3=T+'/IMG_3.mp4';shutil.copy(VID,v3);st(sleep=2500,bad=[]);put(a,v3);a.wait_for_timeout(1500);part=list(st()['sess'].values())[-1];a.close();a2=a.context.new_page();a=a2;a.on('dialog',lambda d:d.accept());a.on('pageerror',lambda e:er.append(str(e)));st(sleep=0);n0=len(st()['sess']);a.goto(BASE+'photos-lab/lab.html?live');a.wait_for_timeout(800);empty(a);s=st();f=[f for f in s['files'].values() if f['name']=='IMG_3.mp4'];ok(0<part<os.path.getsize(v3) and len(f)==1 and f[0]['data']==md(v3) and len(s['sess'])==n0 and 'המשיכה מ' in ticks(a),'סגירה באמצע ופתיחה מחדש: ההעלאה המשיכה לבד')
        v4=T+'/IMG_4.mp4';shutil.copy(VID,v4);st(mode='expired');put(a,v4);empty(a);ok(names().count('IMG_4.mp4')==1,'כתובת העלאה שפגה מוחלפת לבד')
        v5=T+'/IMG_5.mp4';shutil.copy(VID,v5);st(mode='nosrv');put(a,v5);a.wait_for_timeout(1500);ok('שמורים בטלפון' in a.inner_text('#net'),'בלי קליטה: נאמר בבירור ונשמר');a.screenshot(path=out+'/6_wait.png',full_page=True);st(mode='ok');empty(a);ok(names().count('IMG_5.mp4')==1,'הקליטה חזרה והקובץ עלה לבד')
        v6=T+'/IMG_6.mp4';shutil.copy(VID,v6);st(mode='nocors');put(a,v6);empty(a,90000);st(mode='ok');f=[f for f in st()['files'].values() if f['name']=='IMG_6.mp4'];ok(len(f)==1 and f[0]['data']==md(v6) and 'דרך השרת' in ticks(a),'אם הדרך הישירה נחסמת, עובר לבד דרך השרת')
        v7=T+'/IMG_7.mp4';shutil.copy(VID,v7);st(mode='full');put(a,v7);a.wait_for_timeout(2500);ok('נגמר המקום' in a.inner_text('#q') and a.locator('#q .it').count()==1,'נגמר המקום בגוגל: מוסבר, והקובץ לא נעלם');a.screenshot(path=out+'/7_full.png',full_page=True);st(mode='ok');a.get_by_text('לנסות שוב').click();empty(a);ok(names().count('IMG_7.mp4')==1,'ניסיון חוזר מצליח')
        a.locator('#all .it',has_text='IMG_7').get_by_text('מחיקה').click();a.wait_for_timeout(1500);ok('IMG_7.mp4' not in names() and a.locator('#all .it',has_text='IMG_7').count()==0,'מחיקה מורידה גם מהתיקייה')
        ok(a.evaluate("async()=>{const d=await new Promise(r=>{const o=indexedDB.open('havuyacht-photos');o.onsuccess=()=>r(o.result)});const n=await new Promise(r=>{const q=d.transaction('p').objectStore('p').count();q.onsuccess=()=>r(q.result)});const h=d.objectStoreNames.contains('q');d.close();return n===0&&!h}"),'אחרי העלאה לא נשאר כלום בטלפון')
        st(sleep=4000);vb=T+'/IMG_B.mp4';shutil.copy(VID,vb);put(a,vb);a.wait_for_timeout(2500);ok(a.evaluate("async()=>{const d=await new Promise(r=>{const o=indexedDB.open('havuyacht-photos');o.onsuccess=()=>r(o.result)});const g=n=>new Promise(r=>{const q=d.transaction(n).objectStore(n).getAll();q.onsuccess=()=>r(q.result)});const m=await g('m'),p=await g('p');d.close();return p.length>1&&p.every(x=>x instanceof ArrayBuffer)&&m.every(x=>!Object.values(x).some(v=>v instanceof Blob))}"),'בטלפון נשמר התוכן עצמו, ולא הפניה לקובץ');st(sleep=0);empty(a)
        a.goto(BASE+'icons/icon.svg');a.evaluate("async()=>{await new Promise(r=>{const q=indexedDB.deleteDatabase('havuyacht-photos');q.onsuccess=q.onblocked=r});await new Promise(r=>{const o=indexedDB.open('havuyacht-photos',1);o.onupgradeneeded=()=>{o.result.createObjectStore('kv');o.result.createObjectStore('q',{keyPath:'cid'}).put({cid:crypto.randomUUID(),n:1,name:'IMG_OLD.mp4',mime:'video/mp4',size:9,day:'2026-12-22',blob:new Blob(['x']),started:1})};o.onsuccess=()=>{o.result.close();r()}})}")
        a.goto(BASE+'photos-lab/lab.html?live');a.wait_for_timeout(2000);ok('לבחור אותו שוב' in a.inner_text('#q') and a.get_by_text('לבחור שוב',exact=True).count()==1,'קובץ שנתקע בגרסה הקודמת: מוסבר, עם כפתור');a.screenshot(path=out+'/9_again.png')
        vo=T+'/IMG_OLD.mp4';shutil.copy(VID,vo);put(a,vo);empty(a);ok(names().count('IMG_OLD.mp4')==1 and 'הגיע לתיקייה' in a.inner_text('#net'),'בחירה מחדש מחליפה אותו ועולה, ונאמר שהגיע')
        v9=T+'/IMG_9.mp4';shutil.copy(VID,v9);import time;a.reload();a.wait_for_timeout(1500);st(sleep=60000);t0=time.time();put(a,v9);a.wait_for_timeout(3000);st(sleep=0)
        while time.time()-t0<50 and 'IMG_9.mp4' not in names():a.wait_for_timeout(1000)
        empty(a);f=[f for f in st()['files'].values() if f['name']=='IMG_9.mp4'];ok(len(f)==1 and f[0]['data']==md(v9) and 20<time.time()-t0<50,'שליחה שנתקעה בלי תשובה: ניסיון חוזר לבד אחרי 25 שניות')
        sql("update havuyacht.photos set access_until=now()");st(mode='dead');v8=T+'/IMG_8.mp4';shutil.copy(VID,v8);put(a,v8);a.wait_for_timeout(2000);ok('החיבור לגוגל פג' in a.inner_text('#q'),'חיבור שפג מוסבר והקובץ נשמר');st(mode='ok');a.reload();a.wait_for_timeout(1500);ok(a.is_visible('#s-link'),'והמנהל מתבקש לחבר שוב');approve();ok(len([1 for f in st()['files'].values() if f['name']=='Havuyacht'])==1,'חיבור מחדש נשאר באותה תיקייה');a.get_by_text('לנסות שוב').click();empty(a);ok('IMG_8.mp4' in names(),'והקובץ שחיכה עלה')
        sql(f"update havuyacht.members set left_at=now() where id='{tk[1]['id']}'");c.reload();c.wait_for_timeout(1500);ok(c.is_visible('#s-in') and not c.is_visible('#s-all'),'מי שהוסר לא רואה כלום')
        from PIL import Image
        many=[]
        for i in range(60):f=f'{T}/M{i:02d}.jpg';Image.frombytes('RGB',(500,400),os.urandom(600000)).save(f,quality=90);many.append(f)
        many.insert(5,T+'/IMG_M.mp4');shutil.copy(VID,many[5]);st(sleep=150);put(a,*many);a.wait_for_timeout(2500);a.screenshot(path=out+'/8_many.png');ok('מתוך 61' in a.inner_text('#q-n'),'61 קבצים בבחירה אחת, עם מונה: '+a.inner_text('#q-n'));empty(a,120000);st(sleep=0);s=st();got={f['name']:f['data'] for f in s['files'].values() if f.get('data')};ok(all(got.get(os.path.basename(f))==md(f) for f in many) and len([1 for f in s['files'].values() if f['name']=='M07.jpg'])==1,'כל ה־61 הגיעו שלמים, בלי כפילויות')
        a.evaluate("async()=>{const o=indexedDB.open('havuyacht-photos');await new Promise(r=>o.onsuccess=r);const t=o.result.transaction('kv','readwrite');t.objectStore('kv').put({view:'ישן',until:1},'view');await new Promise(r=>t.oncomplete=r)}")
        code=a.evaluate("async()=>{const {token}=await import('../js/api-group.js');const l=await(await fetch('%s',{method:'POST',headers:{apikey:'x','content-type':'application/json'},body:JSON.stringify({a:'list',t:token()})})).json();const x=l.files.find(f=>f.name=='IMG_M.mp4');const r=await fetch('media/'+x.id+'?s='+x.size+'&m=video/mp4',{headers:{Range:'bytes=100-199'}});return [r.status,(await r.arrayBuffer()).byteLength]}"%FN);ok(code==[206,100],'האישור נגמר באמצע צפייה: התחדש לבד, בלי הודעה '+str(code))
        ok(st()['bad']==[],'כל החלקים לפי הכללים של גוגל '+str(st()['bad']));ok(not er,'בלי שגיאות '+str(er));b.close()
finally:
    if nd:nd.kill()
    su(f"{B}/pg_ctl -D {D}/db -m immediate stop");shutil.rmtree(D,ignore_errors=True);shutil.rmtree(T,ignore_errors=True)
