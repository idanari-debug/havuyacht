"""כל אחד במקום שלו: מ־1 עד 13 אנשים, אחרי הפתיחה, אחרי שלוש הפעלות חוזרות, וכשמצטרפים באמצע. שימוש: python3 tools/test_land.py [תיקיית צילומים]"""
import sys,json;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
bad=[];out=sys.argv[1] if len(sys.argv)>1 else None
def ok(x,m):
    print('✓' if x else '✗',m)
    if not x:bad.append(m)
H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};ppl=[];docs=[{'id':'d1','body':{'type':'me','by':'u1'},'updated_at':'1','deleted_at':None}]
def rpc(r):
    if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=H)
    a=json.loads(r.request.post_data)['a'];r.fulfill(content_type='application/json',headers=H,body=json.dumps({'list':{'members':ppl,'docs':docs},'me':{'name':'אלון'}}.get(a,{})))
# המקום הנכון נקרא מ־SLOT עצמו ולא ממה שמצויר
POS="""async()=>{const {SLOT}=await import('./js/boat.js');const P=[...document.querySelectorAll('#boat .prs')];return P.map(e=>{const i=+e.dataset.k.slice(1)-1,[x,y,r,k]=SLOT[i],t=e.getAttribute('transform')||'',f=e.querySelector('.fg'),q=f.getAttribute('transform')||'',w=k<2?`translate(${x} ${y}) rotate(${r}) scale(0.56)`:k===2?'translate(0 -16) scale(.62)':'translate(1 -16) scale(.62)';return {n:e.dataset.k,ok:t===w&&!/scale\\((?!1)/.test(q)&&getComputedStyle(e).opacity==='1'&&getComputedStyle(f).opacity==='1',t,h:f.getBoundingClientRect().height}})}"""
# כמה דמות אחת מכסה אחרת בזמן הנפילה, מעבר למצב הסופי
AIR="""()=>{const P=[...document.querySelectorAll('#boat .prs')],T=window.__tl,B=e=>e.querySelector('.fg').getBoundingClientRect(),O=e=>{let o=1;for(let x=e.querySelector('.fg');x&&x.id!=='boat';x=x.parentElement)o*=+getComputedStyle(x).opacity;return o},X=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));T.time(T.duration());const F=P.map(B);let w=0,big=0;for(let t=1.9;t<T.duration();t+=.03){T.time(t);const b=P.map(B),o=P.map(O);P.forEach((_,i)=>{if(o[i]<.3)return;big=Math.max(big,b[i].height/F[i].height);for(let j=i+1;j<P.length;j++)if(o[j]>=.3)w=Math.max(w,(X(b[i],b[j])-X(F[i],F[j]))/Math.min(F[i].width*F[i].height,F[j].width*F[j].height))})}T.time(0);return [w,big]}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);er=[];sv,u=C.serve('.');c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block',bypass_csp=True)
    c.add_init_script("if(location.host&&!localStorage.getItem('havuyacht-live.member')){localStorage.setItem('havuyacht-live.member',JSON.stringify({id:'u1',token:'t',name:'אלון'}));localStorage.setItem('havuyacht-live.news','999999');localStorage.setItem('havuyacht-live.later','9999999999999');localStorage.setItem('havuyacht-live.tour','1')}")
    c.route('**/rest/v1/rpc/**',rpc);c.route('**/js/sea.js',lambda r:r.fulfill(content_type='text/javascript',body=open('js/sea.js',encoding='utf8').read().replace('Math.min(1.25, devicePixelRatio || 1)','.4').replace('now - last > 31','now - last > 400')))
    # שומרים את ציר הזמן ומאיצים אותו, כדי לבדוק הרבה הפעלות
    c.route('**/js/intro.js',lambda r:r.fulfill(content_type='text/javascript',body=open('js/intro.js',encoding='utf8').read().replace('tl.play(); });','window.__tl=tl;if(!window.__hold)tl.timeScale(4).play(); });').replace('setTimeout(ok, 7000)','setTimeout(ok, window.__hold?60000:7000)')))
    g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));done=lambda:g.wait_for_function("document.querySelector('.tabs')&&!document.querySelector('#root').classList.contains('intro')",timeout=15000)
    def pos(m):
        r=g.evaluate(POS);z=[x for x in r if not x['ok']];ok(len(r)==len(ppl) and not z,f'{m}: {len(r)} במקום'+(f' · לא במקום: {[(x["n"],x["t"],round(x["h"])) for x in z]}' if z else ''))
    def again():
        g.evaluate("document.querySelector('#gear').click()");g.wait_for_timeout(700);g.click('[data-a=replay]');g.wait_for_timeout(900);done();g.wait_for_timeout(250)
    for n in range(1,14):
        ppl[:]=[{'id':f'u{i}','name':f'חבר {i}'} for i in range(1,n+1)];g.goto(u+'?live');g.wait_for_timeout(300);done();g.wait_for_timeout(700);pos(f'{n} אנשים, פתיחה')
        for k in range(3 if n in(1,9,10,13) else 1):again();pos(f'{n} אנשים, הפעלה חוזרת {k+1}')
        if out:g.screenshot(path=f'{out}/n{n:02d}.png')
        g.evaluate("window.__hold=1;window.__tl=null;void document.querySelector('#gear').click()");g.wait_for_timeout(700);g.click('[data-a=replay]');g.wait_for_function('!!window.__tl');w,big=g.evaluate(AIR);ok(w<.3 and big<2.6,f'{n} אנשים, באוויר: כיסוי מרבי {w:.0%} משטח דמות, גודל מרבי {big:.1f}');g.evaluate("window.__hold=0;void window.__tl.timeScale(4).play()");done()
    # מתחילים לבד, והשאר מצטרפים כשהאפליקציה פתוחה
    ppl[:]=ppl[:1];g.goto(u+'?live');g.wait_for_timeout(300);done();again()
    for n in(2,5,9,10,13):
        ppl[:]=[{'id':f'u{i}','name':f'חבר {i}'} for i in range(1,n+1)];g.evaluate("document.dispatchEvent(new Event('visibilitychange'))");g.wait_for_function(f"document.querySelectorAll('#boat .prs').length==={n}",timeout=25000);g.wait_for_timeout(5500);pos(f'הצטרפו באמצע, עכשיו {n}');again();pos(f'ואחרי הפעלה חוזרת, {n}')
    g.evaluate("document.querySelector('#boat .prs').dispatchEvent(new MouseEvent('click',{bubbles:true}))");g.wait_for_timeout(1500);g.keyboard.press('Escape');g.wait_for_timeout(600);again();pos('אחרי נגיעה בדמות והפעלה חוזרת')
    ok(not er,f'בלי שגיאות {er}');b.close()
sys.exit(1 if bad else 0)
