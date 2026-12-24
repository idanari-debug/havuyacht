"""הפתיחה והפיד: אין הבזק של מסך הבית, הפתיחה רצה פעם אחת גם אחרי עדכון, מצטרף חדש נוחת, ונגיעה שנייה לא יוצאת לטיקטוק. שימוש: python3 tools/test_open.py"""
import sys,os,json,shutil,tempfile,re,time;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
bad=[]
def ok(x,m):
    print('✓' if x else '✗',m)
    if not x:bad.append(m)
LOG="""(()=>{const L=window.__log=[];const f=()=>{const r=document.querySelector('#root');if(r){const s=r.classList.contains('intro')?'intro':r.querySelector('.boot')?'boot':r.querySelector('.tabs')?'home':r.querySelector('.gate')?'gate':'?';if(L.at(-1)!==s)L.push(s)}requestAnimationFrame(f)};f()})()"""
H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}
ppl=[{'id':'u1','name':'אלון'},{'id':'u2','name':'בר'}];docs=[{'id':'d1','body':{'type':'me','by':'u1'},'updated_at':'1','deleted_at':None}];
def rpc(r):
    if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=H)
    if '_backup' in r.request.url:return r.fulfill(status=404,headers=H,body='{}')
    a=json.loads(r.request.post_data)['a'];b={'list':{'members':ppl,'docs':docs},'me':{'name':'אלון'}}.get(a,{})
    r.fulfill(content_type='application/json',headers=H,body=json.dumps(b))
def fake(mode):   # quiet: הקול נדלק בלי הודעה, והסוף בלי הודעה · block: האייפון עוצר, ורק נגיעה בנגן עצמו מפעילה
    return '''<body style="background:#357;margin:0;height:100vh"><script>const M="%s",s=(type,value)=>parent.postMessage({type,value,'x-tiktok-player':true},'*');let t=0,on=true,hot=false;
onmessage=e=>{if(!up)return;const k=e.data.type;if(k==='unMute'&&M==='block'&&!hot){on=false;s('onStateChange',2)}if(k==='play'&&(M!=='block'||hot)){on=true;s('onStateChange',1)}if(k==='pause'){on=false;s('onStateChange',2)}};
onclick=()=>{if(on){parent.postMessage({left:1},'*');window.open('https://example.com/');try{top.location='https://example.com/'}catch(e){}}else{hot=on=true;s('onStateChange',1)}};
const D=M==='early'?1500:0;if(D)on=false;let up=!D;setTimeout(()=>{up=true;on=true;s('onPlayerReady');s('onStateChange',1)},D||200);setInterval(()=>{if(!on)return;t+=.25;if(t>=7){on=false;return}s('onCurrentTime',{currentTime:t,duration:7})},250)</script>'''%mode
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None);er=[]
    V=dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    sv,u=C.serve('.');c=b.new_context(**V,service_workers='block');c.add_init_script(LOG);c.add_init_script("if(location.host&&!localStorage.getItem('havuyacht-live.member')){localStorage.setItem('havuyacht-live.member',JSON.stringify({id:'u1',token:'t',name:'אלון'}));localStorage.setItem('havuyacht-live.news','999999');localStorage.setItem('havuyacht-live.tour','1')}")
    c.add_init_script("(()=>{const f=window.fetch;window.fetch=async(u,o)=>{if(String(u).includes('/rpc/'))await new Promise(r=>setTimeout(r,+localStorage.getItem('lag')||0));return f(u,o)}})()");c.route('**/rest/v1/rpc/**',rpc);g=c.new_page()
    slow=lambda ms:g.evaluate(f"localStorage.setItem('lag',{ms})")
    def till(x,ms=9000):
        t=time.time()
        while not g.evaluate(x):
            if time.time()-t>ms/1000:return -1
            g.wait_for_timeout(50)
        return time.time()-t
    g.on('pageerror',lambda e:er.append(str(e)))
    g.goto(u+'lab.html');slow(1500);g.goto(u+'?live');g.wait_for_timeout(7500);l=g.evaluate('__log');ok(l==['boot','intro','home'],f'פתיחה ראשונה, שרת איטי {l}');n=lambda:g.evaluate("[...document.querySelectorAll('.hero .prs')].map(e=>e.getAttribute('aria-label'))");ok(sorted(n())==['אלון','בר'],f'על הסיפון: {n()}')
    slow(3000);ppl.append({'id':'u3','name':'גל'});g.reload();d=till("__log.includes('intro')");ok(0<=d<2.2,f'עותק במכשיר: הפתיחה מתחילה בלי לחכות לשרת ({d:.1f} שניות)');ok(len(n())==2,'בפתיחה: מי שמוכר')
    till("document.querySelectorAll('.hero .prs').length===3");l=g.evaluate('__log');ok(l==['boot','intro','home'],f'מצטרף חדש נוסף אחרי הפתיחה {l}');g.wait_for_timeout(1500);ok(g.evaluate("[...document.querySelectorAll('.hero .fg')].every(e=>!e.getAttribute('style')||!/transform/.test(e.getAttribute('style')))"),'הנחיתה הסתיימה נקי')
    slow(0);g.reload();g.wait_for_timeout(5500);ok(len(n())==3 and g.evaluate('__log')==['boot','intro','home'],'בפתיחה הבאה שלושתם נופלים')
    ppl[:]=[{'id':f'u{i}','name':f'חבר {i}'} for i in range(1,13)];g.reload();g.wait_for_timeout(6500);ok(len(n())==12,f'שנים עשר על הסיפון: {len(n())}')
    ppl[:]=ppl[:1];g.reload();g.wait_for_timeout(6000);ok(len(n())==1,'לבד על הסיפון');c.close()
    # גרסה חדשה עלתה בין פתיחות
    T=tempfile.mkdtemp();shutil.copytree('.',T+'/a',ignore=shutil.ignore_patterns('.git'));s2,u2=C.serve(T+'/a');c=b.new_context(**V);c.add_init_script(LOG);g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));nav=[]
    g.goto(u2);g.wait_for_selector('[name=name]');g.fill('[name=name]','דני');g.locator('.join .pri').click();g.wait_for_selector('#sv');g.wait_for_timeout(1500);g.locator('#sv').click();g.wait_for_timeout(3500);g.evaluate("document.querySelector('[data-s]')?.click()");g.wait_for_timeout(500)
    f=T+'/a/sw.js';x=open(f).read();open(f,'w').write(re.sub(r'havuyacht-v\d+','havuyacht-v9999',x));g.on('framenavigated',lambda e:nav.append(1));g.goto(u2+'?a=1');g.wait_for_timeout(9000)
    ok(len(nav)==1 and g.evaluate('__log')==['boot','intro','home'],f'אחרי עדכון: פתיחה אחת, בלי רענון ({len(nav)} טעינות, {g.evaluate("__log")})');k=g.evaluate("caches.keys()");ok(k==['havuyacht-v9999'],f'והגרסה החדשה נכנסה {k}');c.close()
    # הפיד
    for mode in('quiet','block','early'):
        c=b.new_context(**V,service_workers='block');c.route('**/*tiktok.com/**',lambda r:r.fulfill(status=200,content_type='text/html',body=fake(mode)));g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));pop=[];c.on('page',lambda q:pop.append(1) if q!=g else None)
        g.goto(u+'?demo');g.wait_for_selector('[name=name]');g.fill('[name=name]','דני');g.locator('.join .pri').click();g.wait_for_selector('#sv');g.wait_for_timeout(1500);g.locator('#sv').click();g.wait_for_timeout(3500);g.evaluate("document.querySelector('[data-s]')?.click()");g.wait_for_timeout(500);g.evaluate("window.left=0;addEventListener('message',e=>{if(e.data.left)left++});__app.A.tab('feed')")
        for i in(222,111):
            g.evaluate("__app.A.edit('reel')");g.wait_for_timeout(600);g.locator('form input:visible').last.fill(f'https://www.tiktok.com/@a/video/7000000000000000{i}');g.wait_for_timeout(300);g.evaluate("document.querySelector('form').requestSubmit()");g.wait_for_timeout(900)
        g.evaluate("__app.A.tab('home')");g.wait_for_timeout(300);g.evaluate("__app.A.tab('feed')");g.wait_for_timeout(300);g.click('[aria-label="מסך מלא"]');st=lambda:g.evaluate("(()=>{const l=document.querySelector('.reels>li[data-st]:not([data-st=\"\"])');return l?[l.querySelector('.vid').dataset.vid.slice(-3),l.dataset.st]:null})()");tap=lambda:g.touchscreen.tap(200,330)
        if mode=='early':g.wait_for_timeout(600);tap();g.wait_for_timeout(300);tap();g.wait_for_timeout(1300);ok(st()[1]=='preview',f'נגיעה לפני שהנגן עלה: מחכים {st()}')
        g.wait_for_timeout(900);a=st();tap();g.wait_for_timeout(1700);q=st()
        if mode=='block':tap();g.wait_for_timeout(700);q2=st();ok(a[1]=='preview' and q[1]=='tap' and q2[1]=='playing',f'קול חסום: {a} {q} {q2}')
        else:ok(a[1]=='preview' and q[1]=='playing',f'קול בלי הודעה: {a} {q}')
        tap();g.wait_for_timeout(400);w=st();tap();g.wait_for_timeout(400);ok(w[1]=='paused' and st()[1]=='playing' and not pop and g.evaluate('left')==0,f'נגיעה נוספת עוצרת וממשיכה, לא יוצאת: {w} {st()}')
        g.wait_for_timeout(8500);ok(st() and st()[0]=='222',f'נגמר בלי הודעת סוף ועבר לבא: {st()}');c.close()
    er=[e for e in er if 'Access is denied for this document' not in e];ok(not er,'בלי שגיאות '+str(er));b.close()
sys.exit(1 if bad else 0)
