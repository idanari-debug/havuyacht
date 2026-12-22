"""בודק את הכלל: אף פעם לא שני נגנים, ושקט מוחלט אחרי יציאה מהמסך. עם נגן מדומה שמדבר כמו טיקטוק."""
import sys;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
sv,u=C.serve('.')
FAKE="<script>let p=0;const s=(type,value)=>parent.postMessage({type,value,'x-tiktok-player':true},'*');onmessage=e=>{if(e.data.type==='play'){p=1;s('onStateChange',1)}if(e.data.type==='pause'){p=0;s('onStateChange',2)}parent.postMessage({log:e.data.type},'*')};s('onPlayerReady')</script>"
with sync_playwright() as p:
    b=C.launch(p);c=b.new_context(viewport={'width':390,'height':800});g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)))
    c.route('**/fake.html*',lambda r:r.fulfill(content_type='text/html',body=FAKE))
    c.route('**/t.html',lambda r:r.fulfill(content_type='text/html',body="<!doctype html><body style='margin:0'><div id=r style='height:800px;overflow:auto'></div>"))
    g.goto(u+'t.html')
    g.evaluate("""async()=>{const {createPlayer}=await import('/js/player.js');window.log=[];window.max=0;addEventListener('message',e=>{if(e.data.log)log.push(e.data.log)});
     r.innerHTML=Array.from({length:12},(_,i)=>`<div style="height:640px;margin:20px" data-src="${i%4==3?'instagram':'tiktok'}" data-vid="${i}"></div>`).join('');
     new MutationObserver(()=>{max=Math.max(max,document.querySelectorAll('iframe,video').length)}).observe(document,{childList:true,subtree:true});
     window.st=[];window.P=createPlayer(r,{onState:x=>st.push(x.state),frame:{tiktok:i=>'/fake.html?'+i,instagram:i=>'/fake.html?i'+i,youtube:i=>'/fake.html'}});}""")
    n=lambda:g.evaluate("document.querySelectorAll('iframe,video').length");cur=lambda:g.evaluate("P.current()&&+P.current().dataset.vid")
    def ok(x,m):print('✓' if x else '✗',m);assert x,m
    g.wait_for_timeout(700);ok(cur()==0 and n()==1 and 'playing' in g.evaluate('st'),'הראשון מתחיל לבד')
    for i in(1,2,3,7,4):g.evaluate(f"r.scrollTo(0,{i}*660)");g.wait_for_timeout(420);ok(cur()==i and n()==1,f'גלילה לסרטון {i+1}: רק הוא מתנגן')
    for i in range(40):g.evaluate(f"r.scrollTo(0,{(i*977)%7400})");g.wait_for_timeout(25)
    g.wait_for_timeout(450);ok(n()<=1 and g.evaluate('max')==1,'גלילה מהירה: אף פעם לא היו שניים יחד')
    g.evaluate("r.scrollTo(0,0)");g.wait_for_timeout(450);g.evaluate("P.sound(true)");g.wait_for_timeout(80);ok('unMute' in g.evaluate('log'),'קול נדלק')
    g.evaluate("r.scrollTo(0,660)");g.wait_for_timeout(500);ok(g.evaluate("log.slice(-2).includes('unMute')"),'הקול נשאר דולק בסרטון הבא')
    g.evaluate("P.stop()");ok(n()==0,'חלון נפתח: שקט');g.evaluate("r.scrollTo(0,1980)");g.wait_for_timeout(450);ok(n()==0,'לא מתחיל מאחורי חלון');g.evaluate("P.resume()");g.wait_for_timeout(300);ok(n()==1,'חוזר כשסוגרים')
    g.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))");ok(n()==0,'יציאה מהאפליקציה: שקט')
    g.evaluate("Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))");g.wait_for_timeout(400);ok(n()==1,'חזרה לאפליקציה: ממשיך')
    g.evaluate("document.body.innerHTML='<p>מסך אחר'");g.wait_for_timeout(400);ok(n()==0 and not g.evaluate("P.playing()"),'מעבר למסך אחר: שקט');ok(not er,'בלי שגיאות '+str(er));b.close()
