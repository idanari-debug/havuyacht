"""ההשקה, באפליקציה האמיתית מול שרת מדומה: python3 tools/test_launch.py תיקייה"""
import sys,os,json,shutil,tempfile,datetime,re;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
O=sys.argv[1] if len(sys.argv)>1 else '/tmp/launch';os.makedirs(O,exist_ok=True);bad=[]
def ok(x,m):
    print('✓' if x else '✗',m,flush=True)
    if not x:bad.append(m)
H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};T=tempfile.mkdtemp()+'/a';shutil.copytree('.',T,ignore=shutil.ignore_patterns('.git'))
def at(sec):open(T+'/launch.json','w').write(json.dumps({'at':(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(seconds=sec)).isoformat()}))
ppl=[];docs=[];st={'admin':False,'pass':True,'sent':None}
me=lambda i:{'id':f'0000000{i}-0000-4000-8000-000000000000','body':{'type':'me','by':f'u{i}','look':{'g':i%2}},'updated_at':'1','deleted_at':None}
def rpc(r):
    if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=H)
    if '_backup' in r.request.url:return r.fulfill(status=404,headers=H,body='{}')
    q=json.loads(r.request.post_data);a=q['a'];b={}
    if a=='list':b={'members':ppl,'docs':docs,'admin':st['admin'],'pass':st['pass'],'my':'אלון','me':'u1'}
    elif a=='put':
        for x in q['b']['rows']:docs[:]=[d for d in docs if d['id']!=x['id']]+[{**x,'body':{**x['body'],'by':'u1'},'updated_at':'2'}]
        b={'ok':True}
    elif a=='pass':st['pass']=True;b={'ok':True}
    elif a=='login':b={'id':'u1','token':q['b']['key'],'name':q['b']['name']} if q['b']['pass']=='secret12' else {'error':'השם או הסיסמה לא מתאימים','status':401,'wrong':True}
    elif a=='join':st['sent']=q['b'].get('pass');ppl.append({'id':'u1','name':q['b']['name']});b={'id':'u1','token':q['b']['key'],'name':q['b']['name']}
    elif a=='me':b={'name':'אלון'}
    r.fulfill(content_type='application/json',headers=H,body=json.dumps(b))
NP="Object.defineProperty(Notification,'permission',{configurable:true,get:()=>window.__pm||'granted'});"
IN=NP+"if(location.host&&!localStorage.getItem('havuyacht-live.member')){localStorage.setItem('havuyacht-live.member',JSON.stringify({id:'u1',token:'t',name:'אלון'}));localStorage.setItem('havuyacht-live.tour','1');localStorage.setItem('havuyacht-live.news','9')}"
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
    ppl[:]=[];docs[:]=[];at(7200);c,g=new(init=None,ios=True);g.goto(u+'?live#i=TESTCODE1234');g.wait_for_selector('[name=name]',timeout=9000);ok(g.is_visible('[name=pass]') and not g.query_selector('#sv'),'קודם יוזר: שם וסיסמה, לפני הדמות');g.screenshot(path=O+'/8.png');g.fill('[name=name]','אלון');g.fill('[name=pass]','secret12');g.locator('.gcard .pri').click();g.wait_for_selector('#sv',timeout=9000);ok(st['sent']=='secret12','הסיסמה נשלחה בהרשמה');ok(not g.evaluate("JSON.stringify(localStorage).includes('secret12')"),'והסיסמה לא נשמרת במכשיר');g.wait_for_timeout(1200);ok(deck(g)==0,'לפני הדמות הסיפון ריק');g.locator('#sv').click();g.wait_for_timeout(4200);ok(dock(g) and deck(g)==1,'נרשם, בנה דמות, ויושב');g.screenshot(path=O+'/4.png')
    at(9);g.evaluate("document.dispatchEvent(new Event('visibilitychange'))");g.wait_for_timeout(800);
    if g.evaluate("!!document.querySelector('.pushy')"):g.evaluate("document.querySelector('.pushy [data-n]').click()")
    g.wait_for_selector('#tour',timeout=30000);ok(True,'והתדריך נפתח בזמן');c.close()
    # אותו משתמש ממחשב, ואחר כך מי שעוד אין לו סיסמה
    ppl[:]=[{'id':'u1','name':'אלון'},{'id':'u2','name':'בר'}];docs[:]=[me(1),me(2)];at(7200)
    for n,(w,h) in {'pc':(1440,900),'ipadp':(820,1180),'ipadl':(1180,820)}.items():
        c,g=new(init=None,w=w,h=h);g.goto(u+'?live#i=TESTCODE1234');g.wait_for_selector('[name=name]',timeout=9000);g.locator('[data-k^="login|"]').click();g.fill('[name=name]','אלון');g.fill('[name=pass]','secret12');g.locator('.gcard .pri').click();g.wait_for_selector('.wharf .clk',timeout=20000);g.wait_for_timeout(1500);g.wait_for_function("!document.querySelector('#root.intro')",timeout=30000);g.wait_for_timeout(900);r=g.evaluate("(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),c=q('.clk'),b=q('#boat svg'),v=q('.hero canvas');return [c.top>0&&c.bottom<=innerHeight&&c.left>=0,Math.abs(c.left+c.width/2-innerWidth/2)<3,v.width>=innerWidth-2&&v.height>=innerHeight-2,document.documentElement.scrollWidth<=innerWidth]})()");ok(dock(g) and deck(g)==2 and all(r) and not g.query_selector('#sv'),f'{n}: נכנסים עם אותה סיסמה, אותה דמות, והפריסה נכונה {r}');g.screenshot(path=f'{O}/w_{n}.png')
        if n=='pc':at(12);g.evaluate("document.dispatchEvent(new Event('visibilitychange'))");g.wait_for_selector('#tour',timeout=40000);ok(tabs(g) and not dock(g),'גם במחשב נפתח עם תדריך');g.wait_for_timeout(700);g.screenshot(path=O+'/w_open.png');at(7200)
        c.close()
    st['pass']=False;c,g=new();g.goto(u+'?live');g.wait_for_selector('#sheet [name=pass]',timeout=15000);ok(dock(g),'מי שכבר בפנים בלי סיסמה: מתבקש לבחור כבר בהמתנה');g.wait_for_timeout(500);g.screenshot(path=O+'/9.png');g.fill('#sheet [name=pass]','secret12');g.locator('#sheet .pri').click();g.wait_for_timeout(1500);ok(st['pass'] and dock(g) and not g.query_selector('#sheet .panel'),'נשמרה, וחוזרים ליאכטה');c.close();st['pass']=True
    # בלי התראות: המסך קופץ בכניסה ובחזרה, ולא חוסם את ההשקה
    ppl[:]=[{'id':f'u{i}','name':f'חבר {i}'} for i in range(1,10)];docs[:]=[me(i) for i in range(1,10)];at(7200);A="window.__pm='default';"
    c,g=new(IN+A,ios=True);g.goto(u+'?live');g.wait_for_selector('.pushy',timeout=25000);ok(dock(g) and deck(g)==9,'תשעה על היאכטה, ומי שבלי התראות רואה את הבקשה מיד בכניסה');g.wait_for_timeout(1600);g.screenshot(path=O+'/10.png');g.locator('.pushy [data-n]').click();g.wait_for_timeout(800);ok(dock(g) and not g.query_selector('.pushy') and g.is_visible('[data-a=pushAsk]'),'אחר כך: חוזרים ליאכטה, והכפתור נשאר')
    V="document.dispatchEvent(new Event('visibilitychange'))";g.evaluate(V);g.wait_for_timeout(1800);ok(not g.query_selector('.pushy'),'לא קופץ שוב באותן דקות');g.reload();g.wait_for_selector('.pushy',timeout=25000);ok(True,'בכניסה הבאה קופץ שוב')
    at(22);g.evaluate(V);g.wait_for_timeout(3000);ok(g.is_visible('.pushy'),'הבקשה עוד פתוחה חצי דקה לפני');g.wait_for_selector('#t10',timeout=25000);ok(not g.query_selector('.pushy'),'נסגרה לבד לפני הספירה');g.wait_for_selector('#tour',timeout=30000);ok(True,'ונפתח בזמן, עם התדריך, בלי שנגעו בכלום');c.close()
    c,g=new(IN+"localStorage.setItem('havuyacht-live.push','u1');",ios=True);at(7200);g.goto(u+'?live');g.wait_for_selector('.wharf .clk');g.wait_for_timeout(8000);ok(not g.query_selector('.pushy') and not g.query_selector('[data-a=pushAsk]'),'מי שהפעיל לא רואה כלום מזה');c.close()
    c,g=new(IN+"localStorage.setItem('havuyacht-live.push','0');",ios=True);at(7200);g.goto(u+'?live');g.wait_for_selector('.wharf .clk');g.wait_for_timeout(8000);ok(not g.query_selector('.pushy') and g.is_visible('.dockp [data-a=pushOn]'),'הפעיל וכיבה: בהמתנה לא קופץ, והכפתור הצהוב נשאר');g.screenshot(path=O+'/11.png');c.close()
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
