"""בודק: אף פעם לא שני נגנים, קובץ מתנגן לבד עם קול ונשאר כך, קישור זז בלי קול ומקבל קול בנגיעה, ושקט אחרי כל יציאה."""
import sys,subprocess,os;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
for n,f in((1,440),(2,660)):subprocess.run(['ffmpeg','-y','-loglevel','error','-f','lavfi','-i','color=c=teal:s=180x320:d=3','-f','lavfi','-i',f'sine=f={f}:d=3','-c:v','libvpx','-c:a','libopus',f'/tmp/p{n}.webm'],check=True)
sv,u=C.serve('.')
FAKE="<script>const s=(type,value)=>parent.postMessage({type,value,'x-tiktok-player':true},'*');onmessage=e=>{const t=e.data.type;parent.postMessage({log:t},'*');if(t==='unMute'){if(location.search.includes('block'))s('onStateChange',2);else s('onMute',null)}if(t==='play')s('onStateChange',1);if(t==='pause')s('onStateChange',2)};s('onPlayerReady');if(location.search.includes('busy'))s('onPlayerError',{errorCode:2005});else s('onStateChange',1)</script>"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None);c=b.new_context(viewport={'width':390,'height':800});g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)))
    c.route('**/fake.html*',lambda r:r.fulfill(content_type='text/html',body=FAKE))
    for k in('1','2'):c.route(f'**/p{k}.webm',lambda r:r.fulfill(content_type='video/webm',body=open('/tmp/'+r.request.url.split('/')[-1],'rb').read()))
    c.route('**/t.html',lambda r:r.fulfill(content_type='text/html',body="<!doctype html><body style='margin:0'><button id=b>x</button><div id=r style='height:760px;overflow:auto'></div>"))
    g.goto(u+'t.html');g.click('#b')
    g.evaluate("""async()=>{const {createPlayer}=await import('/js/player.js');window.log=[];window.max=0;addEventListener('message',e=>{if(e.data.log)log.push(e.data.log)});
     const T=['file','file','tiktok','file','instagram'];r.innerHTML=Array.from({length:15},(_,i)=>`<div style="height:640px;margin:20px" data-src="${T[i%5]}" data-vid="${T[i%5]==='file'?'/p'+(i%2+1)+'.webm':i}"></div>`).join('');
     new MutationObserver(()=>{max=Math.max(max,document.querySelectorAll('iframe,video').length)}).observe(document,{childList:true,subtree:true});
     window.st='';const f=i=>'/fake.html?'+i;window.P=createPlayer(r,{onState:x=>st=x.state,frame:{tiktok:f,instagram:f,youtube:f}});}""")
    n=lambda:g.evaluate("document.querySelectorAll('iframe,video').length");st=lambda:g.evaluate('st');v=lambda:g.evaluate("(()=>{const v=document.querySelector('video');return v&&{on:!v.paused,snd:!v.muted}})()")
    def to(i):g.evaluate(f"r.scrollTo(0,{i}*660)");g.wait_for_timeout(600)
    def ok(x,m):print('✓' if x else '✗',m);assert x,m
    g.wait_for_timeout(900);ok(st()=='playing' and v()=={'on':True,'snd':True},'קובץ מתחיל לבד, עם קול')
    to(1);ok(v()=={'on':True,'snd':True} and n()==1,'הקובץ הבא: שוב לבד, שוב עם קול')
    g.evaluate('log.length=0');to(2);ok(st()=='preview' and n()==1 and 'unMute' not in g.evaluate('log'),'קישור: זז לבד, בלי קול')
    g.evaluate('P.tap()');g.wait_for_timeout(150);ok(st()=='playing' and 'unMute' in g.evaluate('log'),'נגיעה אחת: מתנגן עם קול')
    g.evaluate('P.tap()');g.wait_for_timeout(150);ok(st()=='paused','נגיעה נוספת: עוצר')
    to(3);ok(v()=={'on':True,'snd':True} and n()==1,'חזרה לקובץ אחרי קישור: הקול נשאר');to(4);g.wait_for_timeout(1700);ok(st()=='tap' and n()==1,'אינסטגרם: מחכה ללחיצה עליו')
    for i in range(50):g.evaluate(f"r.scrollTo(0,{(i*977)%9000})");g.wait_for_timeout(25)
    g.wait_for_timeout(500);ok(g.evaluate('max')==1,'גלילה מהירה: אף פעם לא שניים')
    to(1);g.evaluate("P.sound(false)");to(3);ok(v()['snd'] is False,'כיבוי קול נשמר');g.evaluate("P.sound(true)")
    g.evaluate("P.stop()");ok(n()==0,'חלון נפתח: שקט');g.evaluate("P.resume()");g.wait_for_timeout(400);ok(v()=={'on':True,'snd':True},'נסגר: חוזר עם קול')
    h=lambda x:g.evaluate("x=>{Object.defineProperty(document,'hidden',{value:x,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}",x)
    h(True);ok(n()==0,'יציאה מהאפליקציה: שקט');h(False);g.wait_for_timeout(500);ok(n()==1,'חזרה: ממשיך')
    g.evaluate("r.insertAdjacentHTML('beforeend','<div style=\"height:640px;margin:20px\" data-src=\"outside\" data-vid=\"x\"></div><div style=\"height:640px;margin:20px\" data-src=\"file\" data-vid=\"/missing.webm\"></div>');P.refresh()")
    g.evaluate("r.insertAdjacentHTML('beforeend','<div style=\"height:640px;margin:20px\" data-src=\"tiktok\" data-vid=\"block\"></div>');P.refresh()")
    to(17);ok(st()=='preview','סרטון חסום: זז בלי קול');g.evaluate('P.tap()');g.wait_for_timeout(300);ok(st()=='preview' and n()==1,'האייפון חסם קול והסרטון רץ: הנגיעה נשארת אצלנו');g.evaluate('P.tap()');g.wait_for_timeout(300);ok(st()=='tap' and g.evaluate('log').__getitem__(-1)=='pause','נחסם שוב: עוצרים, והנגיעה הבאה עוברת לנגן שלהם')
    g.evaluate("r.insertAdjacentHTML('beforeend','<div style=\"height:640px;margin:20px\" data-src=\"tiktok\" data-vid=\"busy\"></div>');P.refresh()")
    to(18);ok(st()=='busy','טיקטוק עמוסה: הודעה זמנית');g.evaluate('P.tap()');g.wait_for_timeout(300);ok(st()=='busy' and n()==1,'נגיעה: מנסה שוב')
    to(15);ok(st()=='outside' and n()==0,'סרטון חיצוני: כרטיס בלי נגן');to(16);ok(st()=='error' and n()==0,'קובץ שלא נטען: עובר לכרטיס הסבר, לא נתקע');to(1);ok(v()=={'on':True,'snd':True},'והבא אחריו מתנגן כרגיל')
    g.evaluate("window.VV=document.querySelector('video');document.body.innerHTML='<p>מסך אחר'");g.wait_for_timeout(400);ok(n()==0 and g.evaluate("!VV||VV.paused"),'מעבר למסך אחר: שקט');ok(not er,'בלי שגיאות '+str(er));b.close()
