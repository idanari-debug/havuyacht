"""רוח רפאים, שמות ובועות, באפליקציה האמיתית מול שרת מדומה: python3 tools/test_ghost.py תיקייה"""
import sys,os,json,shutil,tempfile,datetime,uuid;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
O=sys.argv[1] if len(sys.argv)>1 else '/tmp/ghost';os.makedirs(O,exist_ok=True);bad=[];H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}
def ok(x,m):
    print('✓' if x else '✗',m,flush=True)
    if not x:bad.append(m)
now=datetime.datetime.now(datetime.timezone.utc);T=tempfile.mkdtemp()+'/a';shutil.copytree('.',T,ignore=shutil.ignore_patterns('.git'))
def at(sec):open(T+'/launch.json','w').write(json.dumps({'at':(now+datetime.timedelta(seconds=sec)).isoformat()}))
W={}
def world(me=1,n=10):
    W.update(me=f'u{me}',admin=me==1,docs=[],puts=[],ppl=[{'id':f'u{i}','name':'דמות'+str(i),**({'ghost':True,'left':True,'counted':False} if i==n else {})} for i in range(1,n+1)])
    for i in range(1,n+1):add(i,'me',9000)
def add(i,t,ago=60,**k):d=str(uuid.uuid4());W['docs'].append({'id':d,'body':{'type':t,'by':f'u{i}','at':(datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(minutes=ago)).isoformat(),**k},'updated_at':'1','deleted_at':None});return d
def exp(i,c,**k):return add(i,'exp',cents=c,cur='ILS',rate=35000,eur=1,payer=f'u{i}',**{'who':'all','mode':'eq','ids':[],'not':[],'title':'הוצאה',**k})
def flag(i,on):
    m=next(m for m in W['ppl'] if m['id']==i)
    for k in('ghost','left','counted'):m.pop(k,None)
    if on:m.update(ghost=True,left=True,counted=False)
def rpc(r):
    if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=H)
    if '_call' not in r.request.url:return r.fulfill(status=404,headers=H,body='{}')
    q=json.loads(r.request.post_data);a=q['a'];b={'ok':True}
    if a=='list':b={'members':W['ppl'],'docs':W['docs'],'admin':W['admin'],'pass':True,'my':'x','me':W['me'],'rate':{'v':35000,'day':'2026-12-24'}}
    elif a=='put':
        for x in q['b']['rows']:W['puts'].append(x['body']['type']);W['docs'][:]=[d for d in W['docs'] if d['id']!=x['id']]+[{**x,'body':{**x['body'],'by':W['me']},'updated_at':str(uuid.uuid4())}]
    elif a=='ghost':flag(q['b']['id'],q['b']['on'])
    r.fulfill(content_type='application/json',headers=H,body=json.dumps(b))
with sync_playwright() as p:
    b=C.launch(p);sv,u=C.serve(T);er=[]
    def new(w=390,h=844,calm=False):
        c=b.new_context(viewport={'width':w,'height':h},bypass_csp=True,has_touch=True,service_workers='block',locale='he-IL',timezone_id='Asia/Jerusalem',reduced_motion='reduce' if calm else 'no-preference')
        c.add_init_script("if(!localStorage.getItem('havuyacht-live.member'))for(const [k,v] of Object.entries({member:JSON.stringify({id:'%s',token:'t',name:'x'}),tour:'2',news:'999',later:'9999999999999'}))localStorage.setItem('havuyacht-live.'+k,v)"%W['me'])
        c.route('**/rest/v1/rpc/**',rpc);c.route('**/functions/v1/**',lambda r:r.fulfill(status=404,headers=H,body='{}'));g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.goto(u+'?live');g.wait_for_timeout(1500);g.wait_for_function("document.querySelector('#boat')&&!document.querySelector('#root.intro')",timeout=60000);g.wait_for_timeout(500);return g
    sync=lambda g,ms=1500:(g.evaluate("document.dispatchEvent(new Event('visibilitychange'))"),g.wait_for_timeout(ms))
    tab=lambda g,k:(g.click(f'.tabs [data-k={k}]'),g.wait_for_timeout(1100));bal=lambda g:g.inner_text('#bal b').replace(' ','').replace('\u2066','').replace('\u2069','')
    deck=lambda g:g.evaluate("[document.querySelectorAll('#boat .prs:not(.gho)').length,document.querySelectorAll('#boat .gho').length]");tap=lambda g,q:g.evaluate("q=>document.querySelector(q).dispatchEvent(new MouseEvent('click',{bubbles:true}))",q)
    at(-7200)
    # הכסף אצל המנהל, לפני ואחרי
    world();exp(1,90000);exp(2,900000);g=new();ok(deck(g)==[9,1],f'תשעה על הסיפון ואחת סביבו {deck(g)}');ok(g.evaluate("document.querySelectorAll('.nt').length")==0,'סיפון נקי משמות');tab(g,'money');ok('200' in bal(g),'מתחלק על תשעה: '+bal(g))
    g.click('.dock [data-k=exp]');g.wait_for_timeout(900);ok(g.evaluate("document.querySelectorAll('[data-n=i] button').length")==9 and not g.query_selector('[data-n=i] [data-v=u10]'),'לא מופיעה בבחירת המשתתפים');g.keyboard.press('Escape');g.evaluate("document.querySelector('.scrim').click()");g.wait_for_timeout(900)
    tab(g,'home');tap(g,'.gho');g.wait_for_timeout(900);g.click('[data-adm]');g.wait_for_timeout(900);t=g.inner_text('.panel');ok('990' in t and '110' in t,'לפני האישור רואים בדיוק מה ישתנה');g.screenshot(path=O+'/1.png');g.click('[data-y]');g.wait_for_timeout(5500);ok(deck(g)==[10,0],f'עלתה לסיפון {deck(g)}');ok('110' in g.inner_text('#banner') and g.is_visible('#banner'),'הודעה: '+g.inner_text('#banner').replace('\n',' | '));g.screenshot(path=O+'/2.png');tab(g,'money');ok('90' in bal(g) and '200' not in bal(g),'מתחלק על עשרה, גם אחורה: '+bal(g))
    ok('exp' not in W['puts'] and 'pay' not in W['puts'],'אף הוצאה והעברה לא נכתבה מחדש')
    # ובחזרה, מניהול החבורה
    tab(g,'home');g.click('#gear');g.wait_for_timeout(900);g.click('[data-k=crew]');g.wait_for_timeout(900);g.click('[data-a=crewOne][data-k=u10]');g.wait_for_timeout(900);g.click('[data-do=ghost]');g.wait_for_timeout(900);g.click('[data-y]');g.wait_for_timeout(1800);ok('רוחות רפאים' in g.inner_text('.view'),'וחזרה לרוח רפאים, ברשימה נפרדת');g.screenshot(path=O+'/3.png');tab(g,'money');ok('200' in bal(g),'והכסף חזר לתשעה: '+bal(g))
    # העיניים שלה
    world(me=10);exp(2,900000);pl=add(6,'poll',0,title='לאן',opts=['א','ב']);add(5,'gear',20,title='רמקול',need=1);add(5,'shop',20,title='מים',per=1);add(3,'song',20,title='שיר',artist='x');g=new();ok(deck(g)==[9,1],'רואה את עצמה סביב היאכטה');ok('בינתיים מציצים' in g.inner_text('#now') and 'לאן' not in g.inner_text('#now') and 'רמקול' not in g.inner_text('#now'),'במסך הבית שום דבר לא מחכה לה')
    vis=lambda g,q:g.evaluate("q=>[...document.querySelectorAll(q)].filter(e=>e.offsetWidth).length",q)
    tab(g,'money');ok(vis(g,'.dock button,[data-a=kitty],[data-a=paid]')==0 and '0' in bal(g),'כסף: רואים, בלי כפתורים, והמאזן אפס');tab(g,'lists');ok(vis(g,'.dock button,[data-a=claim],[data-a=done]')==0,'רשימות: בלי כפתורים');g.click('#seg [data-k="lists|shop"]');g.wait_for_timeout(700);ok(vis(g,'[data-a=bought],.dock button')==0 and '9' in g.inner_text('.qty'),'סופר: הכמות לתשעה');tab(g,'home');g.click('.quad [data-k=polls]');g.wait_for_timeout(1100);ok(vis(g,'.dock button')==0 and 'מתוך 9' in g.inner_text('.card').replace('\u2066','').replace('\u2069',''),'הצבעות: מתוך תשעה');tap(g,'.opt');g.wait_for_timeout(900);ok('vote' not in W['puts'] and 'רוח רפאים' in g.inner_text('.panel'),'לחיצה שהגיעה בכל זאת: הסבר, ושום דבר לא נשמר');g.click('[data-x]');g.wait_for_timeout(700)
    tab(g,'music');ok(vis(g,'.dock button')==1,'שיר: אפשר להוסיף');g.click('[data-a=react]');g.wait_for_timeout(900);ok('react' in W['puts'],'ולהגיב');tab(g,'home');flag('u10',False);sync(g,4500);ok(deck(g)==[10,0] and 'המקום שלך' in g.inner_text('.panel') and '900' in g.inner_text('.panel'),'רגע ההצטרפות אצלה, עם החלק שלה');g.screenshot(path=O+'/4.png');g.click('[data-x]');g.wait_for_timeout(700);tab(g,'money');ok(vis(g,'.dock button')==1 and '900' in bal(g),'והכסף נפתח: '+bal(g))
    # בועות: אחת בכל פעם, עד ארבע, ואז שקט
    world();[add(i,'song',i,title=f'שיר {i}',artist='x') for i in range(2,9)];add(3,'song',30,title='ישן',artist='x');g=new();g.evaluate("window.__n=[];window.__m=0;window.__d=[];new MutationObserver(()=>{const l=document.querySelectorAll('.bub:not([data-c])');__m=Math.max(__m,document.querySelectorAll('.bub').length);document.querySelectorAll('.bub').length||window.__s&&(__d.push(performance.now()-__s),window.__s=0);l.forEach(e=>{e.dataset.c=1;window.__s=performance.now();const r=e.getBoundingClientRect(),h=document.querySelector('.cnt').getBoundingClientRect();__n.push([e.innerText,r.left>=0&&r.right<=innerWidth&&r.top>=0,!(r.right>h.left&&r.top<h.bottom&&r.left<h.right&&r.bottom>h.top)])})}).observe(document.querySelector('#hero'),{childList:true,subtree:true})")
    g.wait_for_timeout(34000);n=g.evaluate("__n");m=g.evaluate("__m");d=g.evaluate("__d");ok(d and min(d)>3500,f'כל בועה נשארת מספיק זמן לקרוא {[round(x/1000,1) for x in d]}');ok(4<=len(n)<=7 and m==1,f'בועה אחת בכל פעם, {len(n)} בחצי דקה');ok(all(x[1] and x[2] for x in n),'כולן בתוך המסך ולא על הלוגו');ok(all(n[i][0]!=n[i+1][0] for i in range(len(n)-1)) and len({x[0] for x in n})>=5,'עוברים על כולם, בלי אותו משפט פעמיים ברצף');add(10,'reel',0,src='tiktok',vid='1',cat='do',note='מפרץ',url='https://www.tiktok.com/@a/video/1');sync(g,300);g.wait_for_function("[...document.querySelectorAll('.bub')].some(e=>e.innerText.includes('מפרץ'))",timeout=16000);g.evaluate("document.querySelector('.bub').click()");ok('מפרץ' in g.evaluate("__n[__n.length-1][0]"),'מה שקורה עכשיו נאמר מיד, גם מרוח רפאים');g.wait_for_timeout(1500);ok(g.evaluate("document.querySelector('#root').dataset.tab")=='feed' and not g.query_selector('.bub'),'נגיעה פותחת את הדבר עצמו');g.reload();g.wait_for_selector('.bub',timeout=20000);ok(True,'גם בכניסה הבאה המשפטים מופיעים')
    # מי מחובר
    W['ppl'][3]['on']=True;sync(g,300);g.wait_for_function("[...document.querySelectorAll('.bub')].some(e=>e.innerText.includes('עכשיו כאן'))",timeout=20000);ok('עכשיו כאן' in g.inner_text('.bub') and 'דמות4' in g.inner_text('.bub'),'מי שנכנס אומר שהוא כאן')
    # הרשימה היא הניהול: מה שמחכה נשאר בה גם אחרי שהסירה סיימה לדבר
    world();exp(2,900000);add(6,'poll',900,title='לאן',opts=['א','ב']);x=add(5,'gear',900,title='רמקול',need=1);t=add(4,'task',900,title='מונית',need=1);add(1,'claim',800,of=t,st='doing');g=new();n=g.inner_text('#now');g.wait_for_timeout(36000);ok(g.evaluate("document.querySelectorAll('.obj').length") in(3,4),'ציור אחד לאדם'); g.wait_for_selector('.bub',timeout=15000);ok(True,'והמשפט ממשיך להופיע גם אחרי שהכל נקרא');tap(g,'.obj');g.wait_for_timeout(1500);ok(g.evaluate("document.querySelector('#root').dataset.tab")!='home','נגיעה בציור: ישר אל הדבר עצמו');tab(g,'home');g.wait_for_timeout(2500);W['docs'][:]=[d for d in W['docs'] if d['body']['type']!='exp'];k=g.evaluate("document.querySelectorAll('.obj').length");sync(g,2500);ok(g.evaluate("document.querySelectorAll('.obj').length")==k-1,'מה שנמחק יורד מהסירה');g.wait_for_timeout(200);ok('להעביר' not in n and all(k in n for k in('לאן','מונית','רמקול','ברשימה שלי','עוד אין מי שלקח')),'והרשימה מלאה, לפי קבוצות');g.screenshot(path=O+'/7.png')
    # המתנה, מסך רחב, והפחתת תנועה
    at(7200);world();add(3,'song',1,title='סוד',artist='x');g=new();g.wait_for_timeout(6000);ok(deck(g)==[9,1] and not g.query_selector('.bub') and not g.query_selector('.obj'),'בהמתנה: בלי לגלות תוכן');g.screenshot(path=O+'/6.png');at(-7200)
    for w,h in((1180,820),(820,1180),(375,667)):
        world();[add(i,'song',i,title=f'שיר מספר {i} עם שם ארוך',artist='x') for i in(2,5,7,9)];g=new(w,h);worst=0
        for _ in range(4):
            g.wait_for_selector('.bub',timeout=15000);g.wait_for_timeout(900);v=g.evaluate("(()=>{const q=document.querySelector('.bub');if(!q)return 0;const R=q.getBoundingClientRect(),me=null;let m=0;const by=q.querySelector('small').textContent;for(const p of document.querySelectorAll('#boat .prs')){if(by.includes(p.getAttribute('aria-label')))continue;const h=p.querySelector('.hd').getBoundingClientRect();m=Math.max(m,Math.max(0,Math.min(R.right,h.right)-Math.max(R.left,h.left))*Math.max(0,Math.min(R.bottom,h.bottom)-Math.max(R.top,h.top))/(h.width*h.height))}return R.left<0||R.right>innerWidth||R.top<0?9:m})()");worst=max(worst,v);g.wait_for_function("k=>{const q=document.querySelector('.bub');return !q||q.dataset.k!==k}",arg=g.evaluate("(document.querySelector('.bub')||{dataset:{}}).dataset.k||''"),timeout=15000)
        ok(worst<.25 and g.evaluate("document.documentElement.scrollWidth<=innerWidth"),f'{w}x{h}: המשפט לא מכסה פנים של אחרים ({round(worst*100)}%)');g.screenshot(path=f'{O}/w{w}.png')
    g=new(calm=True);ok(deck(g)==[9,1],'הפחתת תנועה: רוח הרפאים במקום קבוע');er=[e for e in er if 'Access is denied' not in e];ok(not er,'בלי שגיאות '+str(er[:3]));b.close()
print('נכשל' if bad else 'עבר');sys.exit(1 if bad else 0)
