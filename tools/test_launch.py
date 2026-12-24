"""ההשקה, באפליקציה האמיתית מול שרת מדומה: python3 tools/test_launch.py תיקייה"""
import sys,os,json,shutil,tempfile,datetime,re;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
O=sys.argv[1] if len(sys.argv)>1 else '/tmp/launch';os.makedirs(O,exist_ok=True);bad=[]
def ok(x,m):
    print('✓' if x else '✗',m,flush=True)
    if not x:bad.append(m)
H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};T=tempfile.mkdtemp()+'/a';shutil.copytree('.',T,ignore=shutil.ignore_patterns('.git'))
def at(sec):open(T+'/launch.json','w').write(json.dumps({'at':(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(seconds=sec)).isoformat()}))
ppl=[];docs=[];st={'admin':False}
me=lambda i:{'id':f'0000000{i}-0000-4000-8000-000000000000','body':{'type':'me','by':f'u{i}','look':{'g':i%2}},'updated_at':'1','deleted_at':None}
def rpc(r):
    if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=H)
    if '_backup' in r.request.url:return r.fulfill(status=404,headers=H,body='{}')
    q=json.loads(r.request.post_data);a=q['a'];b={}
    if a=='list':b={'members':ppl,'docs':docs,'admin':st['admin'],'my':'אלון','me':'u1'}
    elif a=='put':
        for x in q['b']['rows']:docs[:]=[d for d in docs if d['id']!=x['id']]+[{**x,'body':{**x['body'],'by':'u1'},'updated_at':'2'}]
        b={'ok':True}
    elif a=='join':ppl.append({'id':'u1','name':q['b']['name']});b={'id':'u1','token':q['b']['key'],'name':q['b']['name']}
    elif a=='me':b={'name':'אלון'}
    r.fulfill(content_type='application/json',headers=H,body=json.dumps(b))
IN="if(location.host&&!localStorage.getItem('havuyacht-live.member')){localStorage.setItem('havuyacht-live.member',JSON.stringify({id:'u1',token:'t',name:'אלון'}));localStorage.setItem('havuyacht-live.tour','1');localStorage.setItem('havuyacht-live.news','9')}"
with sync_playwright() as p:
    b=C.launch(p);sv,u=C.serve(T);er=[]
    def new(init=IN,skew=0,ios=False,w=390,h=844):
        k={'user_agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'} if ios else {}
        c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,service_workers='block',locale='he-IL',timezone_id='Asia/Jerusalem',**k)
        if init:c.add_init_script(init)
        if ios:c.add_init_script("Object.defineProperty(navigator,'standalone',{value:true})")
        if skew:c.add_init_script("{const D=Date;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+%d)}static now(){return D.now()+%d}}}"%(skew,skew))
        c.route('**/rest/v1/rpc/**',rpc);g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));return c,g
    dock=lambda g:g.evaluate("!!document.querySelector('.wharf .clk')");clk=lambda g:g.evaluate("[...document.querySelectorAll('[data-c]')].map(e=>e.textContent).join(':')");tabs=lambda g:g.evaluate("!!document.querySelector('.tabs')");tour=lambda g:g.evaluate("!!document.querySelector('#tour')");deck=lambda g:g.evaluate("document.querySelectorAll('#boat .prs').length")
    # מי שכבר היה בפנים וכבר עבר סיור
    ppl[:]=[{'id':'u1','name':'אלון'},{'id':'u2','name':'בר'}];docs[:]=[me(1)];at(7200);c,g=new();g.goto(u+'?live');g.wait_for_timeout(6500)
    ok(dock(g) and not tabs(g),f'מי שכבר בפנים ננעל, והשעון רץ: {clk(g)}');ok(deck(g)==1 and 'בר בדרך' in g.inner_text('.dkc'),'בלי דמות עדיין לא על הסיפון: '+g.inner_text('.dkc'));ok(not g.is_visible('#gear'),'בלי כניסה להגדרות');g.screenshot(path=O+'/1.png')
    docs.append(me(2));g.wait_for_timeout(8500);ok(deck(g)==2 and g.inner_text('.dkc').startswith('2 '),'חבר בנה דמות, והוא נוחת לבד: '+g.inner_text('.dkc'))
    # דחייה והקדמה כשהמסך פתוח
    at(3*3600);g.evaluate("document.dispatchEvent(new Event('visibilitychange'))");g.wait_for_timeout(1200);ok(clk(g).startswith('02:59'),'דחייה מגיעה למסך פתוח: '+clk(g))
    at(13);g.evaluate("document.dispatchEvent(new Event('visibilitychange'))");g.wait_for_timeout(5000);ok(g.evaluate("!!document.querySelector('#t10')"),'ספירה גדולה בעשר השניות האחרונות');g.screenshot(path=O+'/2.png');g.wait_for_selector('#tour',timeout=30000);ok(tabs(g) and not dock(g),'נפתח לבד, והתדריך מופיע גם למי שכבר עבר סיור');g.wait_for_timeout(500);g.screenshot(path=O+'/3.png')
    ok(g.evaluate("localStorage.getItem('havuyacht-live.tour')")=='1','התדריך נרשם רק בסוף');g.reload();g.wait_for_selector('#tour',timeout=20000);ok(True,'סגרו באמצע: מופיע שוב');g.evaluate("document.querySelector('#tour [data-s]').click()");g.wait_for_timeout(3500);g.reload();g.wait_for_timeout(7000);ok(tabs(g) and not tour(g),'אחרי שסיימו לא חוזר');c.close()
    # לא היו מחוברים ברגע עצמו
    docs[:]=[me(1),me(2)];at(-3600);c,g=new();g.goto(u+'?live');g.wait_for_selector('#tour',timeout=20000);ok(tabs(g),'נכנסו רק אחרי ההשקה: תדריך');c.close()
    # שעון טלפון שגוי
    at(7200);c,g=new(skew=5*3600*1000);g.goto(u+'?live');g.wait_for_timeout(6500);ok(dock(g) and clk(g)[:5] in('01:59','02:00'),'שעון הטלפון קדימה חמש שעות: עדיין נעול, והשעון נכון '+clk(g));c.close()
    # חדש לגמרי
    ppl[:]=[];docs[:]=[];at(7200);c,g=new(init=None,ios=True);g.goto(u+'?live#i=TESTCODE1234');g.wait_for_selector('[name=name]',timeout=9000);g.fill('[name=name]','אלון');g.locator('.gcard .pri').click();g.wait_for_selector('#sv',timeout=9000);g.wait_for_timeout(1200);ok(deck(g)==0,'לפני הדמות הסיפון ריק');g.locator('#sv').click();g.wait_for_timeout(4200);ok(dock(g) and deck(g)==1,'נרשם, בנה דמות, ויושב');g.screenshot(path=O+'/4.png')
    at(9);g.evaluate("document.dispatchEvent(new Event('visibilitychange'))");g.wait_for_timeout(800);
    if g.evaluate("!!document.querySelector('.pushy')"):g.evaluate("document.querySelector('.pushy [data-n]').click()")
    g.wait_for_selector('#tour',timeout=30000);ok(True,'והתדריך נפתח בזמן');c.close()
    # באמצע עיצוב הדמות כשהזמן מגיע
    ppl[:]=[{'id':'u1','name':'אלון'}];docs[:]=[];at(5);c,g=new();g.goto(u+'?live');g.wait_for_selector('#sv',timeout=9000);g.wait_for_timeout(6000);ok(g.is_visible('#sv') and not tour(g),'הזמן הגיע באמצע עיצוב: לא קוטעים');g.locator('#sv').click();g.wait_for_selector('#tour',timeout=30000);ok(True,'וברגע שסיימו נפתח');c.close()
    # מנהל: מאחורי הקלעים
    st['admin']=True;ppl[:]=[{'id':'u1','name':'אלון'}];docs[:]=[me(1)];at(7200);c,g=new();g.goto(u+'?live');g.wait_for_timeout(6500);ok(dock(g) and g.is_visible('#gear'),'גם המנהל נעול, ורק אצלו יש כניסה');g.locator('#gear').click();g.wait_for_timeout(1500);ok(tabs(g) and g.is_visible('#backs'),'מאחורי הקלעים');g.screenshot(path=O+'/5.png');g.locator('#backs').click();g.wait_for_timeout(1500);ok(dock(g) and not tabs(g) and deck(g)==1,'וחזרה להמתנה');g.screenshot(path=O+'/6.png')
    g.locator('#gear').click();g.wait_for_timeout(800);at(3);g.evaluate("document.dispatchEvent(new Event('visibilitychange'))");g.wait_for_selector('#tour',timeout=30000);ok(True,'ההשקה מגיעה גם מאחורי הקלעים');c.close();st['admin']=False
    # בלי קליטה אחרי השעה
    at(6);c,g=new();g.goto(u+'?live');g.wait_for_timeout(4800);c.set_offline(True);g.wait_for_selector('#tour',timeout=30000);ok(True,'הקליטה נפלה ממש לפני: נפתח בכל זאת');c.close()
    at(7200);c,g=new(w=375,h=667);g.goto(u+'?live');g.wait_for_timeout(6500);r=g.evaluate("[document.querySelector('.dkc').getBoundingClientRect().bottom,document.querySelector('.clk').getBoundingClientRect().left]");ok(r[0]<=667 and r[1]>=0,f'מסך קטן: הכל נכנס {r}');g.screenshot(path=O+'/7.png');c.close()
    er=[e for e in er if 'Access is denied' not in e];ok(not er,'בלי שגיאות '+str(er[:3]));b.close()
print('נכשל' if bad else 'עבר');sys.exit(1 if bad else 0)
