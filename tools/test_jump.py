"""מהציור שמעל הראש ישר אל הדבר עצמו, לכל סוג: python3 tools/test_jump.py תיקייה"""
import sys,os,json,shutil,tempfile,datetime,uuid;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
O=sys.argv[1] if len(sys.argv)>1 else '/tmp/jump';os.makedirs(O,exist_ok=True);bad=[];H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}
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
        c.route('**/rest/v1/rpc/**',rpc);c.route('https://www.instagram.com/**',lambda r:r.fulfill(content_type='text/html',body='<body>'));c.route('**/functions/v1/**',lambda r:r.fulfill(status=404,headers=H,body='{}'));g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.goto(u+'?live');g.wait_for_timeout(1500);g.wait_for_function("document.querySelector('#boat')&&!document.querySelector('#root.intro')",timeout=60000);g.wait_for_timeout(500);return g
    sync=lambda g,ms=1500:(g.evaluate("document.dispatchEvent(new Event('visibilitychange'))"),g.wait_for_timeout(ms))
    tab=lambda g,k:(g.click(f'.tabs [data-k={k}]'),g.wait_for_timeout(1100));bal=lambda g:g.inner_text('#bal b').replace(' ','').replace('\u2066','').replace('\u2069','')
    deck=lambda g:g.evaluate("[document.querySelectorAll('#boat .prs:not(.gho)').length,document.querySelectorAll('#boat .gho').length]");tap=lambda g,q:g.evaluate("q=>document.querySelector(q).dispatchEvent(new MouseEvent('click',{bubbles:true}))",q)
    at(-7200)
    at(-7200);tab1=lambda g:g.evaluate("document.querySelector('.view').className")
    clk=lambda g,q:(g.wait_for_selector(q,state='attached',timeout=9000),g.evaluate("q=>document.querySelector(q).dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))",q),g.wait_for_timeout(1500))
    seen=lambda g,i:g.evaluate("i=>{const e=document.querySelector(`.view [data-id=\"${i}\"]`)||document.querySelector(`.view [data-k=\"${i}\"]`),r=e&&e.getBoundingClientRect();return !!r&&r.height>0&&r.top>=0&&r.top<700}",i)
    IG=dict(src='instagram',vid='AAA1',url='https://www.instagram.com/reel/AAA1/',cat='do',note='מפרץ')
    def one(name,view,mk,more=0):
        world();[add(6,'song',20000+j,title=f'ישן {j}',artist='x') for j in range(14)];[add(6,'gear',20000+j,title=f'ישן {j}',need=1) for j in range(14)];i=mk();g=new();clk(g,'.obj');ok(view in tab1(g) and seen(g,i),f'{name}: ישר אל המקום');g.screenshot(path=f'{O}/{view}_{name}.png');return g,i
    one('סרטון','v-feed',lambda:add(3,'reel',9,**IG));one('שיר','v-music',lambda:add(3,'song',9,title='שיר חדש',artist='x'));one('ציוד','v-lists',lambda:add(3,'gear',9,title='רמקול',need=1));one('הוצאה','v-money',lambda:exp(3,9000,title='דלק'));one('הצבעה','v-polls',lambda:add(3,'poll',9,title='לאן',opts=['א','ב']))
    def tk():t=add(2,'task',30000,title='מונית',need=1);add(3,'claim',9,of=t,st='done');return t
    world();i=tk();g=new();g.wait_for_selector('.bub',timeout=12000);ok('מונית' in g.inner_text('.bub') and not g.query_selector('.obj'),'נלקח: נאמר פעם אחת, בלי ציור');clk(g,'.bub');ok('v-lists' in tab1(g) and seen(g,i),'משימה שבוצעה: ישר אל המקום');tab(g,'home');g.wait_for_timeout(9000);ok(not g.query_selector('.bub') and not g.query_selector('.obj'),'ולא חוזר')
    # רק מה שעל הפרק או חדש
    world();ob=lambda g:g.evaluate("[...document.querySelectorAll('.obj')].map(e=>e.dataset.k).sort().join()");D=1440
    a1=add(2,'gear',20*D,title='צידנית',need=1);a2=add(3,'gear',60,title='רמקול',need=1);add(4,'claim',50,of=a2,st='doing');a3=add(4,'poll',60,title='סגורה',opts=['א','ב'],closed=True);a4=add(5,'poll',60,title='נגמר הזמן',opts=['א','ב'],until='2026-01-01T00:00:00.000Z');a5=add(6,'song',4*D,title='ישן',artist='x');a6=add(7,'song',2*D,title='חדש',artist='x');a7=add(8,'poll',60,title='לאן',opts=['א','ב'],until=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(seconds=48)).strftime('%Y-%m-%dT%H:%M:%S.000Z'))
    a8=add(9,'gear',60,title='מגבת',each=True);add(1,'claim',50,of=a8,st='done')
    g=new();g.wait_for_timeout(4000);ok(ob(g)=='u2,u7,u8',f'פנוי, חדש והצבעה פתוחה נשארים. נלקח, נסגר, נגמר, ישן, ומה שכבר ארזתי יורדים: {ob(g)}');y=add(1,'claim',0,of=a1,st='doing');sync(g,2500);ok(ob(g)=='u7,u8','נלקח עכשיו: יורד מיד')
    g.wait_for_timeout(62000);ok(ob(g)=='u7',f'ההצבעה נגמרה בזמן שמסתכלים: יורדת לבד {ob(g)}')
    def sy():t=add(2,'song',30000,title='ישן מאוד',artist='x');y=add(3,'say',9,of=t);W['docs'][-1]['body']['t']='איזה שיר';return t
    g,i=one('תגובה','v-music',sy);g.wait_for_timeout(900);ok(g.query_selector('.panel.talks') is not None,'תגובה: והשיחה נפתחת')
    # הרבה דברים מאותו אדם, ומה שלי
    world();r=add(3,'reel',50,**IG);s=add(3,'song',40,title='שיר',artist='x');add(3,'gear',5,title='רמקול',need=1);[add(k,'song',60+k,title=f'שיר {k}',artist='x') for k in (4,5,6,7,8)];m=add(1,'reel',10,**{**IG,'vid':'AAA2'});g=new();g.wait_for_selector('.obj',state='attached');g.wait_for_timeout(1200);n=g.evaluate("[...document.querySelectorAll('.obj')].map(e=>e.dataset.k).sort().join()");ok(len(n.split(','))==6 and 'u1' in n,f'חמישה אחרים ומה שלי: {n}');ok(not g.query_selector('.obj em'),'בלי מספרים');g.screenshot(path=O+'/deck.png')
    lab=lambda:g.evaluate("document.querySelector('.obj[data-k=u3]').getAttribute('aria-label')");L0=[]
    for _ in range(60):
        L0.append(lab());g.wait_for_timeout(250)
        if _ in(20,34,48):g.screenshot(path=f'{O}/turn{_}.png')
    uq=list(dict.fromkeys(L0));ok(len(uq)==3 and L0.index(uq[1])>4,f'הציור מתחלף בין השלושה {uq}')
    w={'סרטון':('v-feed',r),'שיר':('v-music',s),'רמקול':('v-lists',None)};now0=lab();v1=next(x for q,x in w.items() if q in now0);clk(g,'.obj[data-k=u3]');ok(v1[0] in tab1(g),f'נגיעה לוקחת למה שמוצג: {now0}');ok(g.query_selector('#more1') is not None and 'דמות3' in g.inner_text('#more1'),'וכפתור לדברים נוספים');g.screenshot(path=O+'/more.png');g.click('#more1');g.wait_for_timeout(900);ok(g.locator('.newl li').count()==3 and not g.query_selector('#more1'),'רשימה של שלושה');g.screenshot(path=O+'/list.png');clk(g,f'.newl [data-k="{r}"]');ok('v-feed' in tab1(g) and seen(g,r) and not g.query_selector('.panel'),'ומשם לסרטון עצמו');g.wait_for_timeout(8000);ok(not g.query_selector('#more1'),'הכפתור יורד לבד');tab(g,'home');g.wait_for_timeout(1200);clk(g,'.obj[data-k=u1]');ok('v-feed' in tab1(g) and seen(g,m),'שלי: ישר לסרטון שלי')
    # המשפט: שלי לא נפתח לבד, ונגיעה במשפט מובילה לדבר עצמו
    world();m=add(1,'song',3,title='שלי',artist='x');r=add(3,'reel',2,**IG);g=new();g.wait_for_selector('.bub',timeout=12000);ok('דמות3' in g.inner_text('.bub'),'נפתח המשפט של האחר');clk(g,'.bub');ok('v-feed' in tab1(g) and seen(g,r),'נגיעה במשפט: לסרטון')
    # נמחק בינתיים
    ok(not er,f'בלי שגיאות {er[:3]}');b.close()
print('נכשל:',*bad,sep='\n') if bad else print('עבר');sys.exit(bool(bad))
