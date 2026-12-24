"""חיבור ספוטיפיי מקצה לקצה: אפליקציה, פונקציית השרת האמיתית ומסד מקומי. רק ספוטיפיי עצמה מדומה. שימוש: python3 tools/test_spotify.py תיקיית_צילומים"""
import sys,subprocess,os,json,tempfile,glob,shutil,urllib.request;sys.path.insert(0,'tools');import check_app as C
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/spot';os.makedirs(out,exist_ok=True)
B=sorted(glob.glob('/usr/lib/postgresql/*/bin'))[-1];D=tempfile.mkdtemp();os.chmod(D,0o777);P='5597';F='5596'
def su(c):return subprocess.run(['su','postgres','-s','/bin/bash','-c',c],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def sql(q,**v):
    r=subprocess.run([B+'/psql','-h',D,'-p',P,'-U','postgres','-qtA','-v','ON_ERROR_STOP=1']+[x for k,w in v.items() for x in('-v',f'{k}={w}')],input=q,capture_output=True,text=True)
    if r.returncode:raise Exception(r.stderr)
    return r.stdout.strip()
def ok(x,m):print('✓' if x else '✗',m);assert x,m
def fnreq(path,method='GET',body=None):
    class N(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*a):return None
    try:r=urllib.request.build_opener(urllib.request.ProxyHandler({}),N).open(urllib.request.Request(f'http://127.0.0.1:{F}{path}',method=method,data=body.encode() if body else None,headers={'content-type':'application/json'}))
    except urllib.error.HTTPError as e:r=e
    return r.status if hasattr(r,'status') else r.code,dict(r.headers),r.read().decode()
st=lambda **k:json.loads(fnreq('/state','POST',json.dumps(k) if k else None)[2]);nd=None
su(f"{B}/initdb -D {D}/db -U postgres -A trust && {B}/pg_ctl -D {D}/db -o '-p {P} -k {D}' -l {D}/log -w start")
try:
    sql("create role anon nologin;create role authenticated nologin;create role service_role nologin;grant usage on schema public to anon,service_role;");sql(open('supabase/group.sql').read());sql(open('supabase/spotify.sql').read());sql("insert into havuyacht.groups(code_hash) values(encode(sha256('TESTCODE1234'),'hex'))")
    nd=subprocess.Popen(['node','--no-warnings','--experimental-strip-types','tools/spotify_mock.mjs',F,B+'/psql',D,P],stdout=subprocess.PIPE,text=True);nd.stdout.readline()
    sv,u=C.serve('.');A={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}
    def rpc(r):
        if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=A)
        if '_backup' in r.request.url:return r.fulfill(status=404,headers=A,body='{}')
        b=json.loads(r.request.post_data);r.fulfill(content_type='application/json',headers=A,body=sql("set role anon;select public.havuyacht_call(:'a',nullif(:'t',''),:'b'::jsonb);",a=b['a'],b=json.dumps(b['b']),t=b.get('t') or ''))
    def fn(r):
        if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=A)
        s,h,t=fnreq('/functions/v1/havuyacht-spotify','POST',r.request.post_data);r.fulfill(status=s,content_type='application/json',headers=A,body=t)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None);er=[]
        def phone(name):
            c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block');c.route('**/rest/v1/rpc/**',rpc);c.route('**/functions/v1/havuyacht-spotify',fn);c.route('**/functions/v1/havuyacht',lambda r:r.fulfill(content_type='application/json',headers=A,body='{"songs":[]}'))
            g=c.new_page();g.on('pageerror',lambda e:er.append(name+': '+str(e)) if "'update'" not in str(e) else None);g.goto(u+'?live');g.wait_for_selector('[name=code]');g.fill('[name=code]','TESTCODE1234');g.fill('[name=name]',name);g.keyboard.press('Enter');g.wait_for_timeout(1500);nw=g.locator('.gcard [data-k^="new|"]');nw.count() and nw.click();g.wait_for_selector('#sv',timeout=30000);g.wait_for_timeout(600)
            g.get_by_text('לעלות לסיפון').click();g.wait_for_timeout(2600)
            if g.get_by_text('דילוג').count():g.get_by_text('דילוג').click();g.wait_for_timeout(500)
            if g.locator('.pushy').count():g.click('.pushy [data-n]');g.wait_for_timeout(600)
            g.click('.tabs [data-k=music]');g.wait_for_timeout(500);return g
        def song(g,t,a,aid=None):
            g.evaluate("async([t,a,aid])=>{const s=await import('/js/store.js');await s.save({type:'song',title:t,artist:a,aid,tag:'שקיעה',at:new Date().toISOString()})}",[t,a,aid]);g.wait_for_timeout(4500)
        shut=lambda g:(g.evaluate("document.querySelector('.scrim').click()"),g.wait_for_timeout(900))
        a=phone('אלון');song(a,'שיר בדיקה','זמר');ok(st()['log']==[],'לפני חיבור לא פונים לספוטיפיי')
        a.click('[data-a=plist][data-k=spotify]');a.wait_for_timeout(1000);a.screenshot(path=out+'/1_connect.png');a.fill('[name=c]','קצר');a.click('#sp .btn.pri');a.wait_for_timeout(900);ok(a.get_by_text('המזהה לא נראה נכון').count()>0,'מזהה שגוי מוסבר')
        a.fill('[name=c]',' '+'A1'*16+' ');a.click('#sp .btn.pri');a.wait_for_timeout(1200);a.screenshot(path=out+'/2_approve.png');q=parse_qs(urlparse(a.get_attribute('#sp a.pri','href')).query)
        ok(q['client_id']==['a1'*16] and q['scope']==['playlist-modify-public'] and q['code_challenge_method']==['S256'] and q['redirect_uri']==['https://srv/functions/v1/havuyacht-spotify'],'הקישור לספוטיפיי נכון, ומבקש רק הרשאה לפלייליסט ציבורי')
        ok(fnreq('/functions/v1/havuyacht-spotify?code=x&state=fake')[1]['location'].endswith('#expired'),'חזרה מזויפת נדחית')
        s,h,_=fnreq('/functions/v1/havuyacht-spotify?code=CODE&state='+q['state'][0]);ok(s==302 and h['location'].endswith('connected.html#ok'),'החיבור הושלם')
        import hashlib,base64;v=st()['last']['code_verifier'];ok(base64.urlsafe_b64encode(hashlib.sha256(v.encode()).digest()).decode().rstrip('=')==q['code_challenge'][0] and 43<=len(v)<=128 and 'client_secret' not in st()['last'],'אימות בלי מפתח סודי')
        ok(fnreq('/functions/v1/havuyacht-spotify?code=CODE&state='+q['state'][0])[1]['location'].endswith('#expired'),'אותו אישור לא עובד פעמיים')
        a.evaluate("document.dispatchEvent(new Event('visibilitychange'))");a.wait_for_timeout(5000);a.screenshot(path=out+'/3_linked.png');ok(st()['list']==['spotify:track:one'],'שיר שהיה לפני החיבור נכנס לפלייליסט');ok(a.get_by_text('עוד לא בפלייליסט').count()==0 and a.get_by_text('לפתוח את הפלייליסט').count()==1,'החלון התעדכן לבד');shut(a)
        c=phone('בר');song(c,'יאללה','אייל','7');ok(st()['list']==['spotify:track:one','spotify:track:eng'],'שיר של חבר אחר נכנס לבד, גם כשהשם בשפה אחרת')
        song(c,'שיר בדיקה','זמר');ok(st()['list'].count('spotify:track:one')==1,'אותו שיר פעמיים לא נכנס כפול')
        song(c,'Unknown','Someone');ok(len(st()['list'])==2,'שיר שלא נמצא לא מוחלף בשיר אחר');c.click('[data-a=plist][data-k=spotify]');c.wait_for_timeout(3000);c.screenshot(path=out+'/4_missing.png');ok(c.locator('#sp [data-in]').count()==1,'והוא מופיע ברשימה להוספה ביד');shut(c)
        rm=lambda g,t:(g.evaluate("async t=>{const s=await import('/js/store.js'),i=await import('/js/api.js');await s.remove(s.list('song').find(x=>x.title===t&&x.by===i.api.userId()).id)}",t),g.wait_for_timeout(4500))
        rm(c,'שיר בדיקה');ok('spotify:track:one' in st()['list'],'מחיקת אחד מכפולים לא מוציאה');rm(c,'יאללה');ok(st()['list']==['spotify:track:one'],'מחיקת שיר מוציאה אותו')
        st(mode='down');sql("update havuyacht.spotify set access_until=now()");song(c,'יאללה','אייל','7');ok(len(st()['list'])==1,'תקלה זמנית');st(mode='ok');c.evaluate("async()=>(await import('/js/spotify.js')).push()");c.wait_for_timeout(1500);ok(len(st()['list'])==2 and st()['last']['grant_type']=='refresh_token','אחרי התקלה השיר נכנס, והגישה חודשה')
        sql("update havuyacht.spotify set linked_at=now()-interval '170 days'");a.click('[data-a=plist][data-k=spotify]');a.wait_for_timeout(2500);a.screenshot(path=out+'/5_soon.png');ok(a.get_by_text('לחדש את החיבור').count()==1,'לפני סיום החיבור מוצע חידוש');shut(a)
        st(mode='dead');sql("update havuyacht.spotify set access_until=now()");song(a,'שיר חדש','זמר');st(mode='ok');c.click('[data-a=plist][data-k=spotify]');c.wait_for_timeout(2500);c.screenshot(path=out+'/6_broken.png');ok(c.get_by_text('החיבור לספוטיפיי פג').count()==1 and c.get_by_text('לחדש את החיבור').count()==0,'חיבור שפג: כולם רואים, ורק מי שחיבר מחדש');shut(c)
        a.click('[data-a=plist][data-k=spotify]');a.wait_for_timeout(2000);a.click('[data-re]');a.wait_for_timeout(1000);q=parse_qs(urlparse(a.get_attribute('#sp a.pri','href')).query);before=st()['list'];fnreq('/functions/v1/havuyacht-spotify?code=C2&state='+q['state'][0]);a.evaluate("document.dispatchEvent(new Event('visibilitychange'))");a.wait_for_timeout(5000);ok(sql("select count(*) from havuyacht.docs where body->>'type'='plist'")=='1' and set(before)<=set(st()['list']) and len(st()['list'])==len(set(st()['list'])),'חידוש שומר על אותו פלייליסט ובלי כפולים')
        g=b.new_page(viewport={'width':390,'height':844});g.goto(u+'connected.html#ok');g.wait_for_timeout(500);g.screenshot(path=out+'/7_page.png');ok(g.get_by_text('ספוטיפיי מחובר').count()==1,'דף הסיום')
        ok(not er,'בלי שגיאות '+str(er));b.close()
finally:
    if nd:nd.kill()
    su(f"{B}/pg_ctl -D {D}/db -m immediate stop");shutil.rmtree(D,ignore_errors=True)
