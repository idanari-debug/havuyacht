"""על ההגה, הכרעת הצבעות, הצבעה מהירה ופירוט. עובר על הכל ומצלם. שימוש: python3 tools/test_helm.py תיקייה"""
import sys,os,json;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
from datetime import datetime,timedelta,timezone
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/th';os.makedirs(out,exist_ok=True);bad=[]
def ok(x,m):
    print('✓' if x else '✗',m)
    if not x:bad.append(m)
H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};N=['אלון','נועה','דני','מיקה','יובל','שי','רותם','גל','טל','עומר'];ppl=[{'id':f'u{i+1}','name':x} for i,x in enumerate(N)];docs=[];cn=[0]
iso=lambda h:(datetime.now(timezone.utc)+timedelta(hours=h)).strftime('%Y-%m-%dT%H:%M:%S.000Z')
def D(t,by,h=-3,**k):cn[0]+=1;i=f'00000000-0000-4000-8000-{cn[0]:012d}'[::1] if 0 else f'{cn[0]:08d}-0000-4000-8000-000000000000';docs.append({'id':i,'body':{'type':t,'by':by,'at':iso(h),**k},'updated_at':'1','deleted_at':None});return i
for p in ppl:D('me',p['id'])
LONG='דגם עם ידיות, לא מתקפל.\nיש בסופר הגדול או כאן: https://www.example.com/kitchen/openers/red-wine-opener-with-handles\nעד 40 שקלים.'
g1=D('gear','u2',title='פותחן יין',need=1,more=LONG);D('gear','u3',title='רמקול',need=1);D('task','u2',title='להזמין מונית',need=1,due='2027-05-01',more='<b>לא</b> בשבת');D('shop','u2',title='ביצים',per=6,more='גדולות')
P1=D('poll','u2',-5,title='איפה עוגנים בלילה הראשון?',opts=['מפרץ שקט','נמל עם חיים'],mins=2880,until=iso(20.4));D('vote','u3',of=P1,opt=1)
P2=D('poll','u3',-6,title='מה עושים ביום הראשון?',opts=['שנורקל','עיירה','שמש'],multi=True,mins=2880,until=iso(40));D('vote','u1',of=P2,opt=0,picks=[0,2]);D('vote','u2',of=P2,opt=0,picks=[0])
P3=D('poll','u4',-1,title='פיצה עכשיו?',opts=['כן','לא'],mins=60,until=iso(.4));D('vote','u2',of=P3,opt=0)
P4=D('poll','u2',-50,title='מי מבשל בערב הראשון?',opts=['נועה','דני','מיקה'],ppl=['u2','u3','u4'],closed=True)
for a,b in(('u1',1),('u2',1),('u4',2),('u5',2)):D('vote',a,-49,of=P4,opt=b)
P5=D('poll','u5',-60,title='לאיזה אי מפליגים קודם?',opts=['קורפו','לפקדה, ומשם לאיתקה דרך המפרץ הדרומי','פקסוס'],closed=True,anon=True);P6=D('poll','u5',-90,title='נסגרה בלי אף אחד',opts=['א','ב'],closed=True)
D('verdict','u5',-3,of=P5,win=1,cnt=[1,5,2],n=8,all=10);D('verdict','u2',-2,of=P4,win=1,cnt=[0,2,2],n=4,all=10,sea=True,tie=[1,2]);D('verdict','u5',-80,of=P6,cnt=[0,0],n=0,all=10)
HC=D('helm','u4',-1,week='2026-12-26',p=23,board={'u4':23})
R=[{'id':'u4','p':23,'k':{'take':12,'done':9,'say':2}},{'id':'u2','p':17,'k':{'song':8,'add':5,'vote':4}},{'id':'u1','p':9,'k':{'take':6,'vote':2,'add':1}},{'id':'u5','p':4,'k':{'ask':4}},{'id':'u3','p':1,'k':{'say':1}}]+[{'id':f'u{i}','p':0,'k':{}} for i in range(6,11)]
rank=[{'end':iso(60),'week':R,'way':[{**x,'p':x['p']*2} for x in R]}]
def rpc(r):
    if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=H)
    if '_backup' in r.request.url:return r.fulfill(status=404,headers=H,body='{}')
    q=json.loads(r.request.post_data);a=q['a']
    if a=='put':docs[:]=[d for d in docs if d['id'] not in [x['id'] for x in q['b']['rows']]]+[{**x,'updated_at':iso(0)+str(len(docs))} for x in q['b']['rows']]
    r.fulfill(content_type='application/json',headers=H,body=json.dumps({'list':{'members':ppl,'docs':docs,'rank':rank[0]},'me':{'name':'אלון'}}.get(a,{})))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--enable-unsafe-swiftshader'],executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None);sv,u=C.serve('.')
    def page(w=390,h=844,rites='',day=True):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=w<700,service_workers='block');c.route('**/rest/v1/rpc/**',rpc);c.route('**/launch.json*',lambda r:r.fulfill(content_type='application/json',body='{"at":"2026-01-01T00:00:00Z"}'))
        c.add_init_script("if(location.host&&!localStorage.getItem('havuyacht-live.member')){localStorage.setItem('havuyacht-live.member',JSON.stringify({id:'u1',token:'t',name:'אלון'}));localStorage.setItem('havuyacht-live.news','999999');localStorage.setItem('havuyacht-live.tour','2');localStorage.setItem('havuyacht-live.later','9e15');localStorage.setItem('havuyacht.look','day');localStorage.setItem('havuyacht-live.rites','%s')}"%rites)
        g=c.new_page();er=[];g.on('pageerror',lambda e:(er.append(str(e)),print('  שגיאה',str(e)[:200])));g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and print('  console',m.text[:300]));g.goto(u+'?live');return g,er
    shut=lambda:(g.locator('#sheet .scrim').count() and g.evaluate("document.querySelector('#sheet .scrim').click()"),g.wait_for_timeout(700));s=lambda x:g.screenshot(path=f'{out}/{x}.png');tab=lambda k:(g.evaluate(f"document.querySelector('.tabs [data-k={k}]').click()"),g.wait_for_timeout(1300));sy=lambda:(g.evaluate("window.dispatchEvent(new Event('online'))"),g.wait_for_timeout(1200))
    # הדפדפן כאן מצייר מים בלי כרטיס מסך, ולכן מחכים לאירועים ולא לזמן. את התנועה עצמה בודקים בצילום עם שעון עצור
    end=lambda k,z=60000:g.wait_for_function("t=>{const e=document.querySelector('.rite .nm'),h=document.querySelector('.tapn');return e&&h&&e.textContent.includes(t)&&getComputedStyle(h).opacity>.9}",arg=k,timeout=z);R0='.rite[role=status]';tapr=lambda:g.evaluate("document.querySelector('.rite[role=status]').click()")
    g,er=page();g.wait_for_selector(R0,timeout=30000);end('לפקדה');s('1_rite');t=g.inner_text(R0);ok('הוכרע' in t and '5 מתוך 8' in t and g.locator('.fo').count()==1,'הכרזה ראשונה: התשובה בקצף, השאלה והמספרים');tapr()
    end('דני',90000);s('2_tie');ok('הים הכריע' in g.inner_text(R0) and g.locator('.jmp').count()==1,'תיקו: נעצר על מה שהשרת הגריל, והדמות במים');ok(g.evaluate("(()=>{const o=e=>document.querySelector(e).getBoundingClientRect(),a=o('.sgn'),b=o('.jmp'),c=o('.sb');return a.bottom<=b.top+6&&b.bottom<c.top})()"),'השאלה, הדמות והמספרים לא עולים זה על זה');tapr();end('מיקה',90000);s('3_crown');ok('על ההגה' in g.inner_text(R0),'הכתרה')
    tapr();g.wait_for_function("()=>!document.querySelector('.rite')&&!document.querySelector('.asea')",timeout=60000);g.wait_for_timeout(900);ok(g.locator('.whl0').count()==1,'נסגר, והדמות על ההגה');ok(g.evaluate("(()=>{const b=document.querySelector('#boat');return !b.style.transform&&document.querySelector('.sheetish').getBoundingClientRect().top<innerHeight*.8&&document.querySelector('.tabs').getBoundingClientRect().bottom<=innerHeight+1})()"),'הבית חזר בדיוק למקום');s('4_home');g.wait_for_timeout(3500);ok(g.locator('.rite').count()==0,'לא חוזר');ok(g.evaluate("[...document.querySelectorAll('#boat .prs')].every(e=>e.style.opacity!=='0')") and g.locator('#boat .prs').count()==10,'כל עשר הדמויות על הסיפון')
    g.reload();g.wait_for_timeout(9500);ok(g.locator('.rite').count()==0,'גם אחרי כניסה חוזרת');t=g.get_attribute('.hb','aria-label');ok('מיקה על ההגה' in t and 'השבוע: 3' in t and g.inner_text('.hb b')=='3',f'הקפסולה {t!r}');ok(g.evaluate("(()=>{const o=e=>document.querySelector(e).getBoundingClientRect(),a=o('.hb'),b=o('#gear'),c=o('.sheetish');return a.left===b.left&&a.width>=44&&a.bottom<c.top})()"),'הקפסולה מיושרת להגדרות ומעל הרשימה');s('5_home');g.click('.hb');g.wait_for_timeout(1300);s('6_rank');t=g.inner_text('.panel');ok('הוספה' not in t and 'לקחת דברים 6' in t.replace('\u2066','').replace('\u2069','') and g.locator('.sea0 li').count()==5,'טבלה: רק מי שיש לו נקודות, וממה');g.click('.panel [data-t=way]');g.wait_for_timeout(700);ok('46' in g.inner_text('.sea0'),'כל הדרך');g.evaluate("document.querySelector('.how').open=true;document.querySelector('.how').scrollIntoView()");g.wait_for_timeout(400);s('7_how');shut()
    # פירוט
    tab('lists');s('8_gear');ok(g.locator('.hasm').count()==1,'סימן רק למה שיש לו פירוט');g.locator('.it',has_text='פותחן').first.locator('.bodyb').click();g.wait_for_timeout(1000);s('9_detail');ok(g.locator('.moreview a').get_attribute('href').endswith('with-handles') and 'עד 40' in g.inner_text('.moreview'),'הפירוט והקישור בכרטיס');shut()
    g.click('.dock .btn');g.wait_for_timeout(900);ok(not g.is_visible('.moret'),'בהוספה הפירוט סגור');g.fill('[name=t]','מנורת ראש');g.click('[data-more]');g.wait_for_timeout(400);g.fill('.moret','שורה\nשנייה\n'*8);s('10_add_detail');g.click('[data-cta]');g.wait_for_timeout(1500);x=[d['body'] for d in docs if d['body'].get('title')=='מנורת ראש'];ok(len(x)==1 and x[0]['more'].startswith('שורה\nשנייה'),'נשמר עם שורות')
    g.evaluate("document.querySelector('#seg [data-k=\"lists|task\"]').click()");g.wait_for_timeout(700);g.locator('.it',has_text='מונית').first.locator('.bodyb').click();g.wait_for_timeout(900);ok(g.locator('.moreview b').count()==0 and '<b>' in g.inner_text('.moreview'),'קוד שנכתב בפירוט מוצג כטקסט');shut()
    # הצבעות
    tab('home');g.evaluate("document.querySelector('.quad [data-k=polls]').click()");g.wait_for_timeout(1500);s('11_polls');t=g.inner_text('#main');ok(g.locator('.pcard').count()==2 and g.locator('.pmin').count()==1,'פתוחות: שתיים שמחכות, אחת מקופלת');ok(t.index('פיצה')<t.index('עוגנים'),'מה שנסגר קודם למעלה');ok('נסגרת בעוד' in t and 'בחרת: שנורקל, שמש' in t,'זמן שנשאר, ומה בחרתי');ok('לפקדה' not in t,'מה שהוכרע לא כאן')
    g.locator('.opt',has_text='כן').click();g.wait_for_timeout(1000);ok(g.locator('.pcard').count()==2,'אחרי שהצבעתי הכרטיס נשאר פתוח');g.click('[data-chip=done]');g.wait_for_timeout(900);s('12_done');t=g.inner_text('#list');ok(g.locator('.pmin.wrote').count()==3 and 'הים הכריע' in t and 'נסגרה בלי תשובות' in t,'הוכרעו: שורה לכל אחת');g.locator('.pmin',has_text='דני').click();g.wait_for_timeout(700);s('13_done_open');ok(g.locator('.opt.won').count()==1 and 'היה תיקו' in g.inner_text('.pcard'),'נגיעה פותחת את התוצאה המלאה')
    g.click('.dock .btn');g.wait_for_timeout(900);g.fill('[name=t]','ים או בריכה?');g.locator('[name=o]').nth(0).fill('ים');g.locator('[name=o]').nth(1).fill('בריכה');ok('48 שעות' in g.inner_text('.mnt output') and 'כולם הצביעו' in g.inner_text('[data-s=mn]'),'ברירת מחדל 48 שעות');g.evaluate("(()=>{const r=document.querySelector('[name=mr]');r.value=2;r.dispatchEvent(new Event('input'))})()");ok(g.evaluate("document.querySelector('[name=mv]').value+document.querySelector('.mnt output').textContent.replace(/[^0-9א-ת]/g,'')")=='1010דקות','גרירה לעשר דקות');g.wait_for_timeout(300);g.evaluate("document.querySelector('.setr:has([data-n=mn])').scrollIntoView({block:'end'})");s('14_new_10');[g.click('[data-m="1"]') for _ in range(15)];g.wait_for_timeout(300);g.evaluate("document.querySelector('.setr:has([data-n=mn])').scrollIntoView({block:'end'})");s('15_new_custom');g.evaluate("document.querySelector('[name=mv]').value=1");g.click('[data-cta]');g.wait_for_timeout(400);ok(g.locator('.panel').count()==1,'דקה אחת: לא נשמר');g.evaluate("document.querySelector('[name=mv]').value=25");g.click('[data-cta]');g.wait_for_timeout(1500)
    x=[d for d in docs if d['body'].get('title')=='ים או בריכה?'];m=(datetime.fromisoformat(x[0]['body']['until'].replace('Z','+00:00'))-datetime.now(timezone.utc)).total_seconds()/60 if x else 0;ok(len(x)==1 and x[0]['body']['mins']==25 and 24<m<25.1,f'נשמרה ל־25 דקות {m:.1f}')
    # הזמן נגמר: כבר לא מצביעים, וההכרעה מהשרת מגיעה למסך לבד
    for d in docs:
        if d['id']==P1:d['body']['until']=iso(-.001);d['updated_at']='9'
    sy();g.click('[data-chip=open]') if g.locator('[data-chip=open]').count() else 0;g.wait_for_timeout(800);ok('סופרים את הקולות' in g.inner_text('#main'),'נגמר הזמן: סופרים');s('16_counting')
    for d in docs:
        if d['id']==P1:d['body']['closed']=True;d['updated_at']='10'
    D('verdict','u2',0,of=P1,win=0,cnt=[4,1],n=5,all=10);g.wait_for_timeout(7000);ok('סופרים' not in g.inner_text('#main'),'ומתעדכן לבד');tab('home');g.wait_for_selector(R0,timeout=20000);g.wait_for_timeout(2300);ok(g.text_content('.rite .nm')=='מפרץ שקט','ההכרזה מחכה בבית');tab('money');g.wait_for_timeout(1500);tab('home');g.wait_for_timeout(3500);ok(g.locator('.rite').count()==0 and g.locator('.riting').count()==0 and g.locator('.asea').count()==0,'עברתי מסך באמצע: לא נתקע');ok(not er,f'בלי שגיאות {er}')
    # שרת בלי דירוג, ומי שעוד לא צבר
    rank[0]=None;docs[:]=[d for d in docs if d['body']['type']!='helm'];g,er=page();g.wait_for_timeout(9000);ok(g.locator('.hb').count()==0,'בלי דירוג מהשרת: אין קפסולה');rank[0]={'end':iso(60),'week':[{**x,'p':0,'k':{}} for x in R],'way':[]};sy();g.wait_for_selector('.hb.one .whl',state='attached',timeout=20000);ok(g.locator('.hb.one .whl').count()==1,'שבוע ריק: רק ההגה');s('17_empty');ok(not er,f'בלי שגיאות {er}')
    docs.append({'id':HC,'body':{'type':'helm','by':'u1','at':iso(-1),'week':'x','p':30,'way':True,'board':{}},'updated_at':'1','deleted_at':None});rank[0]={'end':iso(60),'week':R,'way':R}
    for w,h,n in((1180,820,'18_wide'),(375,667,'19_small')):[c.close() for c in b.contexts];g,er=page(w,h,'%');g.wait_for_selector(R0,timeout=30000);end('',150000);s(n);ok(not er,f'{n} {er}')
    b.close()
print('נכשלו' if bad else 'עבר',bad or '');sys.exit(bool(bad))
