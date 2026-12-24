"""האלבום באפליקציה מקצה לקצה, מול פונקציית השרת האמיתית ומסד מקומי. רק גוגל מדומה. שימוש: python3 tools/test_album.py תיקיית_צילומים"""
import sys,time,base64,subprocess,os,json,tempfile,glob,shutil,ssl,urllib.request,hashlib
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/album';os.makedirs(out,exist_ok=True)
B=sorted(glob.glob('/usr/lib/postgresql/*/bin'))[-1];D=tempfile.mkdtemp();os.chmod(D,0o777);P='5593';F='5592';T=tempfile.mkdtemp();BASE='https://idanari-debug.github.io/havuyacht/';FN='https://nxhxxujhcvvbbrydjopl.supabase.co/functions/v1/havuyacht-photos'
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
    for f in('group','spotify','push','photos'):sql(open(f'supabase/{f}.sql').read())
    sql("insert into havuyacht.groups(code_hash) values(encode(sha256('TESTCODE1234'),'hex'))")
    tk=[json.loads(sql(f"set role anon;select public.havuyacht_call('join',null,'{{\"sure\":true,\"pass\":\"גלים 2027\",\"code\":\"TESTCODE1234\",\"name\":\"{n}\"}}')")) for n in('אלון','בר','גל')]
    for j in tk:sql(f"insert into havuyacht.docs(id,grp,member,body) select gen_random_uuid(),grp,id,'{{\"type\":\"me\",\"look\":{{\"g\":0,\"skin\":1,\"cut\":1,\"hair\":1,\"suit\":1,\"wear\":0,\"mood\":0,\"beard\":0,\"hat\":0,\"eyes\":0,\"hold\":0}}}}' from havuyacht.members where id='{j['id']}';insert into havuyacht.push_subs(endpoint,member,p256dh,auth) values('https://web.push.apple.com/{j['id']}','{j['id']}','x','y')")
    from PIL import Image,ImageDraw
    def jpg(name,at,c='#0A7488',n=''):
        f=T+'/'+name;i=Image.new('RGB',(1200,900),c);ImageDraw.Draw(i).rectangle((200,300,900,700),fill='#FFC54A');e=Image.Exif();e[0x0132]='2020:01:01 00:00:00'
        if at:e.get_ifd(0x8769)[0x9003]=at
        i.save(f,exif=e,quality=90);return f
    def mov(name,at):f=T+'/'+name;sh('ffmpeg','-y','-loglevel','error','-i',VID,'-c','copy','-metadata','creation_time='+at,f);return f
    nd=subprocess.Popen(['node','--no-warnings','--experimental-strip-types','tools/photos_mock.mjs',F,B+'/psql',D,P,T],stdout=subprocess.PIPE,text=True);nd.stdout.readline()
    link=lambda j:BASE+'?live#m='+base64.b64encode(json.dumps([j['id'],j['token']]).encode()).decode()
    with sync_playwright() as p:
        hosts=','.join(f'MAP {h} 127.0.0.1:{F}' for h in('www.googleapis.com','lh3.googleusercontent.com','idanari-debug.github.io','nxhxxujhcvvbbrydjopl.supabase.co'))
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,args=['--host-resolver-rules='+hosts,'--ignore-certificate-errors','--no-proxy-server']);er=[]
        INIT="localStorage.setItem('havuyacht-live.news','99');localStorage.setItem('havuyacht-live.later','9999999999999');localStorage.setItem('havuyacht-live.tour','1');sessionStorage.setItem('havuyacht.quiet','1');localStorage.setItem('havuyacht-live.snd','0');window.__share=[];navigator.canShare=()=>true;navigator.share=async d=>{if(!navigator.userActivation.isActive)throw new DOMException('','NotAllowedError');__share.push(d.files.map(f=>[f.name,f.size]))}"
        def watch(g):g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if 'Content Security' in m.text else None)
        def phone(j):c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,ignore_https_errors=True);c.add_init_script(INIT);g=c.new_page();watch(g);g.goto(link(j));g.wait_for_selector('.tabs',timeout=15000);g.wait_for_timeout(2500);return g
        def till(g,x,ms=40000,m=''):
            for _ in range(ms//200):
                if g.evaluate(x):return
                g.wait_for_timeout(200)
            g.screenshot(path=out+'/stuck.png');raise Exception('לא קרה: '+(m or x)+' | '+g.inner_text('body')[-500:]+str(st()['log'][-8:])+str(st()['bad'])+str(er))
        tab=lambda g,k:(g.evaluate("k=>{const b=document.querySelector(`#root [data-a=tab][data-k=${k}]`);b.click()}",k),g.wait_for_timeout(700))
        def album(g):tab(g,'home');tab(g,'album')
        def add(g,*f):
            with g.expect_file_chooser() as fc:g.click('[data-a=upload]')
            fc.value.set_files(list(f))
        empty=lambda g,ms=60000:till(g,"!/עלו|שומרים|אין קליטה|עולה/.test(document.querySelector('#upbar').innerText)||document.querySelector('#upbar').hidden",ms,'ההעלאה לא הסתיימה')
        def idle(g,ms=60000):g.wait_for_timeout(600);empty(g,ms);g.wait_for_timeout(1200)
        data=lambda:[f for f in st()['files'].values() if f.get('data') and not f.get('trashed')];tiles=lambda g:g.locator('.wall [data-a=pic]').count();s=lambda g,n:g.screenshot(path=f'{out}/{n}.png');shut=lambda g:(g.keyboard.press('Escape'),g.wait_for_timeout(700))
        a=phone(tk[0]);album(a);ok('עוד לא מחובר' in a.inner_text('#main') and not a.locator('.dock').count(),'לפני חיבור: מוסבר, ובלי כפתורים שלא עובדים');s(a,'01_off')
        tab(a,'feed');a.click('#paste');a.wait_for_timeout(600);ok(not a.locator('#gal').count(),'גם בפיד אין כפתור גלריה לפני חיבור');shut(a)
        rd=json.load(open(T+'/reader.json'));SRV=lambda act,t,**k:a.evaluate("async([u,b])=>{const r=await fetch(u,{method:'POST',headers:{apikey:'x','content-type':'application/json'},body:JSON.stringify(b)});return{status:r.status,...await r.json()}}",[FN,{'a':act,'t':t,**k}])
        ok(SRV('keys',tk[0]['token'],client='123-abc.apps.googleusercontent.com',secret='GOCSPX-testtest',reader=rd['client_email'],reader_key=rd['private_key'])['ok'],'מפתחות נשמרו בשרת')
        def approve(url):q=parse_qs(urlparse(url).query);x=a.context.new_page();x.goto(FN+f"?state={q['state'][0]}&code=C");x.wait_for_timeout(500);t=x.inner_text('body');x.close();return t
        ok('האלבום מחובר' in approve(SRV('start',tk[0]['token'])['url']),'אחרי האישור בגוגל חוזרים לדף שאומר שהאלבום מחובר')
        album(a);a.wait_for_timeout(1500);ok('עוד ריק' in a.inner_text('#main') and a.locator('.dock .btn').count()==1,'מחובר וריק');s(a,'02_empty')
        v1=mov('IMG_1b.mov','2027-06-14T09:30:00Z');fs=[jpg('IMG_A.jpg','2027:06-14 10:00:00'.replace('-',':')),jpg('IMG_B.jpg','2027:06:13 21:15:00','#F0533A'),jpg('IMG_C.jpg','2027:03:02 12:00:00','#17607A'),v1]
        # התאריכים בעתיד ביחס להיום, ולכן השעון של הדף מוזז
        def june(g):g.evaluate("()=>{const d=Date.now;const k=Date.parse('2027-06-14T20:00:00')-d();Date.now=()=>d()+k}")
        june(a);st(sleep=250);add(a,*fs);till(a,"/עלו \\d/.test(document.querySelector('#upbar').innerText)",15000);ok(not a.is_hidden('#upbar'),'באלבום רואים התקדמות: '+a.inner_text('#upbar'));s(a,'03_bar');tab(a,'home');a.wait_for_timeout(300);ok(a.is_hidden('#upbar'),'במסך אחר ההעלאה ממשיכה בשקט');s(a,'04_home');album(a);idle(a);st(sleep=0);album(a);a.wait_for_timeout(1500)
        ok(tiles(a)==4 and [x.strip() for x in a.locator('.alh h2').all_inner_texts()]==['שני, 14.6','ראשון, 13.6','לפני הטיול'],'ארבעה פריטים, לפי היום שבו צולמו '+str(a.locator('.alh h2').all_inner_texts()));s(a,'05_album')
        ok(sorted(f['data'] for f in data())==sorted(md(f) for f in fs),'כולם הגיעו זהים בית מול בית');fo={k:f['name'] for k,f in st()['files'].items() if not f.get('data')};ok(sorted(fo[f['parents'][0]] for f in data())==['2027-03-02','2027-06-13','2027-06-14','2027-06-14'],'בגוגל: תיקייה לכל יום')
        ok(a.locator('#gdir').count()==1,'המנהל רואה כפתור לתיקייה');c=phone(tk[1]);album(c);till(c,"document.querySelectorAll('.wall [data-a=pic]').length===4",8000);ok(not c.locator('#gdir').count() and 'folder' not in SRV('album',tk[1]['token']),'חבר רגיל רואה הכל, בלי כפתור לתיקייה, והשרת לא מוסר לו אותה')
        ok(SRV('share',tk[1]['token'],on=True)['status']==403,'חבר רגיל לא יכול לפתוח את התיקייה');a.click('#gdir');a.wait_for_timeout(700);s(a,'05b_dir');a.click('[data-w]');a.wait_for_timeout(1500);ok(st()['anyone']=={'type':'anyone','role':'reader','allowFileDiscovery':False},'המנהל פותח את התיקייה, לצפייה בלבד');album(c);c.wait_for_timeout(1200);ok('/folders/' in (c.get_attribute('#gdir','href') or ''),'והחברים מקבלים כפתור')
        a.click('[data-w]');a.wait_for_timeout(1500);ok(st()['anyone'] is False,'וסוגר אותה');shut(a);album(c);c.wait_for_timeout(1500);ok(not c.locator('#gdir').count(),'והכפתור נעלם אצלם')
        till(c,"[...document.querySelectorAll('.wall img')].every(i=>i.naturalWidth>0)",9000);ok(True,'תמונות מוקטנות נטענות');ok(st()['log'].count('GET /drive/v3/files')<=9,'ובבקשה אחת לכל יום')
        ok(not any(n in c.inner_text('body') for n in('IMG_','.jpg','.mov')),'שמות קבצים לא מוצגים')
        # צפייה
        c.locator('.wall [data-a=pic]').nth(0).click();c.wait_for_timeout(1500);s(c,'06_view');ok('1 / 4' in c.inner_text('.pinfo') and not c.locator('[data-o=del]').count(),'צפייה, ובלי מחיקה למה שלא שלי')
        c.evaluate("()=>{const t=document.querySelector('.strip');t.scrollTo({left:-t.clientWidth})}");c.wait_for_timeout(900);txt=c.inner_text('.pinfo');ok('2 / 4' in txt,'החלקה עוברת לפריט הבא');st(log=[])
        isv=lambda:c.evaluate("!!document.querySelectorAll('.slot')[Math.round(Math.abs(document.querySelector('.strip').scrollLeft)/390)].querySelector('.bigv')")
        if not isv():c.evaluate("()=>{const t=document.querySelector('.strip');t.scrollTo({left:0})}");c.wait_for_timeout(900)
        ok(isv(),'לסרטון יש כפתור ניגון');c.evaluate("()=>{const t=document.querySelector('.strip');[...t.children][Math.round(Math.abs(t.scrollLeft)/390)].querySelector('.bigv').dispatchEvent(new MouseEvent('click',{bubbles:true}))}");till(c,"(()=>{const v=document.querySelector('.slot video');return v&&v.currentTime>.4&&!v.muted})()",15000);ok(any('media bytes=' in x for x in st()['log']),'סרטון מתנגן עם קול, ישר מגוגל ובחלקים');s(c,'07_video')
        c.evaluate("()=>{document.querySelector('.slot video').currentTime=9}");till(c,"document.querySelector('.slot video').currentTime>9.2",9000);ok('VIEW' not in c.evaluate("performance.getEntriesByType('resource').map(x=>x.name).join()"),'קפיצה לאמצע עובדת, והאישור לא מופיע בשום כתובת')
        c.locator('.prx button').nth(1).click();c.wait_for_timeout(600);ok(c.locator('.prx [aria-pressed=true]').count()==1,'תגובה באימוג׳י');c.fill('.sayf [name=t]','איזה יום');c.click('.sayf .btn');c.wait_for_timeout(1500);ok('איזה יום' in c.inner_text('.saybox'),'תגובה בכתב');s(c,'08_say')
        q=json.loads(sql(f"select jsonb_agg(jsonb_build_object('t',title,'b',body,'u',url,'ty',typ)) from havuyacht.push_queue where member='{tk[0]['id']}'"));cid=[x for x in q if x['ty']=='say'];ok(len(cid)==1 and cid[0]['b']=='איזה יום' and any(x['ty']=='react' for x in q),'מי שהעלה מקבל התראה על התגובה')
        c.click('[data-o=get]');till(c,"document.querySelector('[data-o=get]').innerText.includes('לשמור')",15000);c.click('[data-o=get]');c.wait_for_timeout(500);sv=c.evaluate('__share');ok(len(sv)==1 and sv[0][0][0].startswith('Havuyacht 2027-06-14') and sv[0][0][1]==os.path.getsize(v1),'הורדה: קודם מכינים, ואז נגיעה שומרת '+str(sv));shut(c);ok(c.evaluate("!document.querySelector('.slot video')"),'סגירה עוצרת את הסרטון')
        # התראה פותחת את הפריט
        a.evaluate("u=>navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{open:u}}))",cid[0]['u']);a.wait_for_timeout(1800);ok(a.locator('.pvw').count()==1 and 'איזה יום' in a.inner_text('.saybox'),'לחיצה על ההתראה פותחת את התמונה עצמה')
        # העברה, מחיקה ושחזור
        a.click('[data-o=day]');a.wait_for_timeout(900);s(a,'09_day');a.locator('.chips button',has_text='15.6').click();a.wait_for_timeout(1800);ok('שלישי, 15.6' in a.locator('.alh h2').all_inner_texts() and any(st()['files'][f['parents'][0]]['name']=='2027-06-15' for f in data()),'מעבר ליום אחר, גם בתיקייה')
        n=tiles(a);a.locator('.wall [data-a=pic]').nth(0).click();a.wait_for_timeout(900);a.click('[data-o=del]');a.wait_for_timeout(1600);ok(tiles(a)==n-1 and len(data())==n-1,'מחיקה מורידה גם מהתיקייה');album(c);c.wait_for_timeout(1200);ok(tiles(c)==n-1,'ונעלמת אצל כולם')
        a.click('#toast button');a.wait_for_timeout(2000);ok(tiles(a)==n and len(data())==n,'ביטול מחזיר אותה');a.locator('.wall [data-a=pic]').nth(0).click();a.wait_for_timeout(900);a.click('[data-o=del]');a.wait_for_timeout(1500);a.reload();a.wait_for_selector('.tabs');a.wait_for_timeout(1500);tab(a,'home');a.click('#gear');a.wait_for_timeout(700);a.click('[data-k=bin]');a.wait_for_timeout(700);ok('מהאלבום' in a.inner_text('#main'),'ומופיעה בסל המחזור');s(a,'10_bin');a.click('[data-a=albUndel]');a.wait_for_timeout(2000);ok(len(data())==n,'ומשוחזרת משם')
        own=[f for f in SRV('album',tk[0]['token'])['files'] if not f.get('gone')][0]['id'];ok(all(SRV(x,tk[1]['token'],id=own,day='2027-06-12')['status']==403 for x in('del','move','undel')),'השרת חוסם מחיקה, העברה ושחזור של קובץ של אחר')
        # הורדה של כמה יחד
        album(c);c.click('[data-a=albPick]');c.wait_for_timeout(500);ok(c.is_disabled('[data-a=albGet]'),'בלי בחירה אין הורדה');[c.locator('[data-a=albDay]').nth(i).click() for i in range(c.locator('[data-a=albDay]').count())];c.wait_for_timeout(400);s(c,'11_pick');ok('נבחרו 4' in c.inner_text('.pkl'),'בחירה של יום שלם')
        c.click('[data-a=albGet]');till(c,"!!document.querySelector('.gt [data-s]')",20000);s(c,'12_ready');c.click('.gt [data-s]');c.wait_for_timeout(700);sv=c.evaluate('__share');ok(len(sv[-1])==4 and len(set(x[0] for x in sv[-1]))==4 and 'הכל נשמר' in c.inner_text('.gt'),'ארבעה פריטים בשמירה אחת, בשמות שונים');shut(c)
        # בחירה באצבע, ופעולות על כמה יחד
        def touch(g,pts,hold=0):
            q=g.context.new_cdp_session(g);T=lambda t,p:q.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':p});T('touchStart',[{'x':pts[0][0],'y':pts[0][1]}]);g.wait_for_timeout(hold)
            for x,y in pts[1:]:T('touchMove',[{'x':x,'y':y}]);g.wait_for_timeout(60)
            T('touchEnd',[]);g.wait_for_timeout(300);q.detach()
        two=[jpg('S1.jpg','2027:06:13 08:00:00','#884400'),jpg('S2.jpg','2027:06:13 08:01:00','#448800'),jpg('S3.jpg','2027:06:13 08:02:00','#004488')]
        album(a);june(a);add(a,*two);idle(a);album(a);a.wait_for_timeout(1500);n=tiles(a);bx=lambda i:(lambda b:(b['x']+b['width']/2,b['y']+b['height']/2))(a.locator('.alday[data-day="2027-06-13"] [data-a=pic]').nth(i).bounding_box());a.locator('.alday[data-day="2027-06-13"]').scroll_into_view_if_needed();a.evaluate("document.querySelector('.alday[data-day=\"2027-06-13\"]').scrollIntoView()");a.wait_for_timeout(500);sel=lambda g:g.locator('.wall [aria-pressed=true]').count()
        k=a.locator('.alday[data-day="2027-06-13"] [data-a=pic]').count();y0=a.evaluate("document.querySelector('.view').scrollTop");p0=bx(0);p1=bx(k-1);touch(a,[p0],650);ok(sel(a)==1 and not a.locator('.pvw').count(),'לחיצה ארוכה נכנסת לבחירה ומסמנת, בלי לפתוח');ok(abs(bx(0)[1]-p0[1])<2,'והמסך לא קופץ מתחת לאצבע');s(a,'18_sel1')
        a.click('[data-a=albPick]');a.wait_for_timeout(400);mid=[(p0[0]+(p1[0]-p0[0])*t/6,p0[1]+(p1[1]-p0[1])*t/6) for t in range(7)];touch(a,mid,650);ok(sel(a)==k and k>=3,f'וגרירה מסמנת ברצף ({sel(a)} מתוך {k})');s(a,'19_sel_drag')
        a.click('[data-a=albMove]');a.wait_for_timeout(700);a.locator('.chips button',has_text='17.6').click();a.wait_for_timeout(3500);ok(a.locator('.alday[data-day="2027-06-17"] [data-a=pic]').count()==k,'כולן עברו יחד ליום אחר');s(a,'20_moved');a.click('#toast button');a.wait_for_timeout(3000);ok(a.locator('.alday[data-day="2027-06-13"] [data-a=pic]').count()==k and not a.locator('.alday[data-day="2027-06-17"]').count(),'וביטול מחזיר כל אחת ליום שלה')
        a.click('[data-a=albPick]');a.evaluate("document.querySelector('.alday[data-day=\"2027-06-13\"] [data-a=albDay]').click()");a.wait_for_timeout(300);k=sel(a);a.click('[data-a=albDel]');a.wait_for_timeout(700);s(a,'21_delask');ok(tiles(a)==n,'לפני מחיקה שואלים');a.click('[data-yes]');a.wait_for_timeout(3500);ok(tiles(a)==n-k and k>=3,f'נמחקו {k} יחד');a.click('#toast button');a.wait_for_timeout(4000);ok(tiles(a)==n,'וביטול מחזיר את כולם')
        album(c);c.wait_for_timeout(1500);c.click('[data-a=albPick]');c.click('[data-k=all]');c.wait_for_timeout(300);ok(c.is_disabled('[data-a=albDel]') and c.is_disabled('[data-a=albMove]') and not c.is_disabled('[data-a=albGet]'),'של אחרים: אפשר להוריד, ואי אפשר למחוק או להעביר');s(c,'22_others');c.click('[data-a=albPick]')
        # ניקוי, כדי שהמשך הבדיקה יספור נכון
        a.evaluate("async()=>{const D=await import('./js/drive.js');for(const x of [...D.L.items.values()].filter(x=>!x.gone&&x.day==='2027-06-13'&&/08:0/.test(x.taken)))await D.call('del',{id:x.id});await D.sync()}");album(c);c.wait_for_timeout(1200)
        # פיד
        june(a);tab(a,'feed');a.click('#paste');a.wait_for_timeout(700)
        with a.expect_file_chooser() as fc:a.click('#gal')
        v2=mov('IMG_F.mov','2027-06-14T12:00:00Z');fc.value.set_files(v2);a.wait_for_timeout(500);a.fill('[name=n]','קפיצה מהסיפון');s(a,'13_reel');st(sleep=400);a.click('[data-cta]');a.wait_for_timeout(900);ok(not a.locator('.fgrid button,.reels>li').count(),'הסרטון לא בפיד לפני שהגיע');idle(a);st(sleep=0);a.wait_for_timeout(1500);tab(a,'feed');ok(a.locator('.fgrid button').count()==1,'אחרי שהגיע הוא בפיד');s(a,'14_feed')
        nt=json.loads(sql(f"select jsonb_agg(typ) from havuyacht.push_queue where member='{tk[1]['id']}'"));ok(nt.count('reel')==1 and nt.count('photo')==7,'התראה אחת על סרטון מהפיד, ולא שתיים '+str(nt))
        st(thumb='latevid');c.reload();c.wait_for_selector('.tabs');c.wait_for_timeout(2500);tab(c,'feed');till(c,"(()=>{const i=document.querySelector('.fgrid img');return i&&i.src.startsWith('blob:')&&i.naturalWidth>100})()",15000);ok(True,'גוגל עוד לא הכינה תמונה: הטלפון מוציא אותה מהסרטון');s(c,'14b_cover');st(thumb='ok');c.click('.fgrid button');till(c,"(()=>{const v=document.querySelector('.reels video');return v&&v.currentTime>.4&&!v.muted&&!v.paused})()",15000);ok(True,'חבר אחר: הסרטון מתנגן בפיד עם קול');s(c,'15_feedplay')
        r=json.loads(sql("select body from havuyacht.docs where body->>'type'='reel'"));ok(r['vid'].startswith('drive:') and 'local' not in r['vid'],'נשמרת כתובת אמיתית');album(c);c.wait_for_timeout(1000);ok(tiles(c)==5,'והוא מופיע גם באלבום')
        # סרטון מהאלבום לפיד
        c.evaluate("()=>[...document.querySelectorAll('.wall [data-a=pic]')].find(x=>x.ariaLabel.startsWith('סרטון')).click()");c.wait_for_timeout(1500);k0=c.inner_text('.acts')
        if 'לראות בפיד' in k0:shut(c);c.evaluate("()=>[...document.querySelectorAll('.wall [data-a=pic]')].filter(x=>x.ariaLabel.startsWith('סרטון'))[1].click()");c.wait_for_timeout(1500)
        c.click('[data-o=feed]');c.wait_for_timeout(1200);s(c,'16_tofeed');ok(not c.locator('[name=u]').count(),'הוספה לפיד מהאלבום, בלי לבקש קישור');c.click('[data-cta]');c.wait_for_timeout(1500);ok(c.locator('.reels>li').count()==2,'סרטון מהאלבום נכנס לפיד')
        # מחיקת סרטון שבפיד
        album(a);a.wait_for_timeout(800);i=a.evaluate("async v=>{const D=await import('./js/drive.js');return D.byFile(v).cid}",r['vid'][6:]);a.click(f'.wall [data-k="{i}"]');a.wait_for_timeout(1000);a.click('[data-o=del]');a.wait_for_timeout(1500);ok('ומהפיד' in a.inner_text('#toast'),'מחיקה מהאלבום מורידה גם מהפיד');a.click('#toast button');a.wait_for_timeout(2000);tab(a,'feed');till(a,"document.querySelectorAll('.fgrid button').length===2",25000);ok(True,'וביטול מחזיר לשניהם')
        # תקלות העלאה
        album(a);n=len(data());v3=mov('IMG_3.mov','2027-06-12T10:00:00Z');st(sleep=2500,bad=[]);add(a,v3);a.wait_for_timeout(2300);part=list(st()['sess'].values())[-1];x=a.context.new_page();a.close();a=x;watch(a);st(sleep=0);a.goto(BASE+'?live');a.wait_for_selector('.tabs');idle(a);f=[f for f in data() if f['data']==md(v3)];ok(0<part<os.path.getsize(v3) and len(f)==1,'סגירה באמצע ופתיחה מחדש: ההעלאה המשיכה לבד ('+str(part)+')')
        album(a);june(a);ok(a.evaluate("async()=>{const d=await new Promise(r=>{const o=indexedDB.open('havuyacht-album');o.onsuccess=()=>r(o.result)});const g=n=>new Promise(r=>{const q=d.transaction(n).objectStore(n).count();q.onsuccess=()=>r(q.result)});const n=[await g('m'),await g('p')];d.close();return n.join()}")=='0,0','אחרי העלאה לא נשאר כלום בטלפון')
        st(mode='nosrv');f1=jpg('N1.jpg','2027:06:12 08:00:00','#123456');add(a,f1);a.wait_for_timeout(2500);ok('אין קליטה' in a.inner_text('#upbar'),'בלי קליטה: נאמר בבירור');s(a,'17_off');st(mode='ok');idle(a);ok(any(f['data']==md(f1) for f in data()),'וממשיך לבד')
        st(mode='nocors');v6=mov('IMG_6.mov','2027-06-12T11:00:00Z');add(a,v6);idle(a,120000);st(mode='ok');ok(len([f for f in data() if f['data']==md(v6)])==1,'הדרך הישירה נחסמת: עובר לבד דרך השרת')
        st(mode='full');f2=jpg('N2.jpg','2027:06:12 08:01:00','#654321');add(a,f2);a.wait_for_timeout(3000);album(a);ok('נגמר המקום' in a.inner_text('.stopd') and 'לא עלה' in a.inner_text('#upbar'),'נגמר המקום בגוגל: מוסבר, והקובץ לא נעלם');s(a,'18_full');st(mode='ok');a.click('[data-a=albAgain]');idle(a);ok(any(f['data']==md(f2) for f in data()),'ניסיון חוזר מצליח')
        st(sleep=60000);f3=mov('IMG_9.mov','2027-06-12T12:00:00Z');t0=time.time();add(a,f3);a.wait_for_timeout(3500);st(sleep=0);idle(a,70000);ok(len([f for f in data() if f['data']==md(f3)])==1 and 18<time.time()-t0<60,'שליחה שנתקעה: ניסיון חוזר לבד אחרי 25 שניות')
        # שתי לשוניות
        a2=a.context.new_page();watch(a2);a2.goto(BASE+'?live');a2.wait_for_selector('.tabs');a2.wait_for_timeout(1500);album(a2);june(a2);n=len(data());ns=len(st()['sess']);st(sleep=700);v5=[mov(f'IMG_5{i}.mov',f'2027-06-12T13:0{i}:00Z') for i in range(2)];add(a,*v5);a2.wait_for_timeout(1500);f4=jpg('N4.jpg','2027:06:12 08:09:00','#AA5500');add(a2,f4);idle(a,90000);idle(a2,90000);st(sleep=0);z=st();ok(len(data())==n+3 and len(z['sess'])==ns+3 and z['bad']==[],'שתי לשוניות יחד: כל קובץ עולה פעם אחת בלבד');a2.close()
        # חיבור שפג
        sql("update havuyacht.photos set access_until=now()");st(mode='dead');f5=jpg('N5.jpg','2027:06:12 09:00:00','#00AA55');add(a,f5);a.wait_for_timeout(2500);tab(a,'home');tab(a,'album');a.wait_for_timeout(2500);ok('נותק' in a.inner_text('#main') and a.locator('[data-a=albLink]').count()==1,'חיבור שפג: המנהל מקבל כפתור');s(a,'19_broken');album(c);c.wait_for_timeout(1500);ok('נותק' in c.inner_text('#main') and not c.locator('[data-a=albLink]').count(),'חבר רגיל רק מקבל הסבר');st(mode='ok')
        a.click('[data-a=albLink]');a.wait_for_selector('.gt a.btn');u=a.get_attribute('.gt a.btn','href');s(a,'20_link');approve(u);a.evaluate("document.dispatchEvent(new Event('visibilitychange'))");a.wait_for_timeout(2500);idle(a);ok(any(f['data']==md(f5) for f in data()) and len([1 for f in st()['files'].values() if f['name']=='Havuyacht'])==1,'חיבור מחדש: אותה תיקייה, ומה שחיכה עלה לבד')
        # תמונה מוקטנת שעוד לא מוכנה
        album(a);june(a);st(thumb='late');f6=jpg('N6.jpg','2027:06:14 19:00:00','#884400');add(a,f6);idle(a);a.wait_for_timeout(1500);s(a,'21_late');k=a.evaluate("async()=>{const D=await import('./js/drive.js');return [...D.L.items.values()].filter(x=>!x.gone).sort((x,y)=>y.at.localeCompare(x.at))[0].cid}");a.click(f'.wall [data-k="{k}"]');till(a,"(()=>{const i=[...document.querySelectorAll('.slot img')].find(i=>i.src.startsWith('blob:'));return i&&i.naturalWidth===1200})()",15000);ok(True,'גוגל עוד לא הקטינה: מוצג המקור');st(thumb='ok');shut(a);till(a,"[...document.querySelectorAll('.wall img')].slice(0,5).every(i=>i.naturalWidth>0)",40000);ok(True,'והיא מופיעה לבד כשהיא מוכנה')
        # הרבה
        sql("delete from havuyacht.push_queue");many=[]
        for i in range(60):f=f'{T}/M{i:02d}.jpg';e=Image.Exif();e.get_ifd(0x8769)[0x9003]=f'2027:06:16 10:{i:02d}:00';Image.frombytes('RGB',(500,400),os.urandom(600000)).save(f,quality=90,exif=e);many.append(f)
        a.evaluate("()=>{const d=Date.now;Date.now=()=>d()+3*864e5}");st(sleep=100);add(a,*many);a.wait_for_timeout(9000);ok('מתוך 60' in a.inner_text('#upbar'),'60 קבצים בבחירה אחת: '+a.inner_text('#upbar'));s(a,'22_many');idle(a,150000);st(sleep=0);g={f['data'] for f in data()};ok(all(md(f) in g for f in many),'כל ה־60 הגיעו שלמים');album(a);a.wait_for_timeout(1500);s(a,'23_many')
        ok(a.locator('.alday').first.locator('[data-a=pic]').count()==60,'וכולם תחת אותו יום')
        sql("update havuyacht.push_queue set due=now()-interval '1 minute';update havuyacht.members set notes='{\"quiet\":false}'");o=[x for x in json.loads(sql("set role service_role;select public.havuyacht_push('take')")) if tk[1]['id'] in str(x['subs'])];ok(len(o)==1 and o[0]['body']=='60 תמונות' and o[0]['url']=='album','60 תמונות הן התראה אחת: '+o[0]['title']+', '+o[0]['body'])
        import re;lg=(tab(c,'home'),c.wait_for_timeout(100),album(c),tab(c,'home'),c.wait_for_timeout(1500),c.inner_text('.log'))[-1];ok(len(re.findall('לאלבום',lg))==1 and re.search(r'6\d תמונות',lg),'ובבית שורה אחת, לא שישים')
        # גלילה בין פריטים בלי דליפת זיכרון
        album(c);c.locator('.wall [data-a=pic]').nth(0).click();c.wait_for_timeout(600);[(c.evaluate(f"()=>{{const t=document.querySelector('.strip');t.scrollTo({{left:-t.clientWidth*{i}}})}}"),c.wait_for_timeout(200)) for i in range(1,12)];c.wait_for_timeout(500);ok('12 / ' in c.inner_text('.pinfo') and c.evaluate("[...document.querySelectorAll('.slot')].filter(s=>s.firstChild).length")<=3,'בצפייה נטענים רק השכנים');shut(c)
        # איחוד חשבונות והסרה
        g3=phone(tk[2]);album(g3);june(g3);f7=jpg('G7.jpg','2027:06:14 07:00:00','#3355AA');add(g3,f7);idle(g3);x=json.loads(sql(f"set role anon;select public.havuyacht_call('merge','{tk[0]['token']}','{{\"id\":\"{tk[2]['id']}\",\"to\":\"{tk[1]['id']}\"}}')"));ok(sql(f"select count(*) from havuyacht.photos_files where member='{tk[1]['id']}'")=='1' and sql(f"select count(*) from havuyacht.photos_files where member='{tk[2]['id']}'")=='0','איחוד חשבונות מעביר את התמונות');g3.reload();g3.wait_for_timeout(5000);album(g3);g3.wait_for_timeout(1500);ok(g3.evaluate("async()=>{const D=await import('./js/drive.js');const {api}=await import('./js/api.js');return [...D.L.items.values()].filter(x=>x.by===api.userId()).length}")==1,'והטלפון שאוחד רואה אותן כשלו')
        n=len(data());sql(f"update havuyacht.members set left_at=now() where id='{tk[1]['id']}'");g3.reload();g3.wait_for_timeout(4000);ok(not g3.locator('.tabs').count() and g3.evaluate("async()=>{const d=await new Promise(r=>{const o=indexedDB.open('havuyacht-album');o.onsuccess=()=>r(o.result)});const k=await new Promise(r=>{const q=d.transaction('kv').objectStore('kv').getAllKeys();q.onsuccess=()=>r(q.result)});d.close();return !k.includes('view')&&!k.includes('list')}"),'מי שהוסר לא רואה, והאישור נמחק מהטלפון');album(a);a.wait_for_timeout(1000);ok(len(data())==n and tiles(a)==n,'ומה שהעלה נשאר')
        ok(st()['bad']==[],'כל החלקים לפי הכללים של גוגל '+str(st()['bad']));ok(not er,'בלי שגיאות '+str(er));b.close()
finally:
    if nd:nd.kill()
    su(f"{B}/pg_ctl -D {D}/db -m immediate stop");shutil.rmtree(D,ignore_errors=True);shutil.rmtree(T,ignore_errors=True)
