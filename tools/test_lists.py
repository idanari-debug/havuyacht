"""ציוד, משימות והצבעות: מי מביא, מי עושה ומי ביקש ממי. עובר על כל המצבים ומצלם. שימוש: python3 tools/test_lists.py תיקייה"""
import sys,os,json;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/tl';os.makedirs(out,exist_ok=True);bad=[]
def ok(x,m):
    print('✓' if x else '✗',m)
    if not x:bad.append(m)
H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};N=['אלון','נועה','דני','מיקה'];ppl=[{'id':f'u{i+1}','name':x} for i,x in enumerate(N)];docs=[];cn=[0]
def D(t,by,**k):cn[0]+=1;i=f'd{cn[0]}';docs.append({'id':i,'body':{'type':t,'by':by,'at':f'2026-12-24T10:{cn[0]:02d}:00Z',**k},'updated_at':'1','deleted_at':None});return i
for p in ppl:D('me',p['id'])
for T,a in(('gear',['רמקול','פותחן יין','מגבות חוף','משחקי קופסה','ערכת עזרה ראשונה','כבל מאריך']),('task',['להזמין מונית מהמרינה','לבדוק ביטוח נסיעות','להזמין מסעדה לערב הראשון','לאשר את מספר הנוסעים','לברר על חניה בשדה','להדפיס כרטיסים'])):
    k={'need':1} if T=='gear' else {'need':1,'due':'2027-05-20'};x=[D(T,'u3' if j%2 else 'u2',title=t,**k) for j,t in enumerate(a)]
    D('offer','u3',of=x[0],to='u1');D('offer','u1',of=x[2],to='u4');D('claim','u1',of=x[3],st='doing');D('claim','u2',of=x[4],st='doing');D('claim','u4',of=x[5],st='done')
from datetime import datetime,timedelta,timezone
iso=lambda h:(datetime.now(timezone.utc)+timedelta(hours=h)).strftime('%Y-%m-%dT%H:%M:%S.000Z')
P1=D('poll','u2',title='איפה עוגנים בלילה הראשון?',opts=['מפרץ שקט','נמל עם חיים'],multi=False);D('vote','u2',of=P1,opt=0);D('vote','u3',of=P1,opt=1)
P2=D('poll','u3',title='מה עושים ביום הראשון?',opts=['שנורקל','עיירה','סתם שמש','ארוחה במסעדה'],multi=True);D('vote','u2',of=P2,opt=0,picks=[0,2]);D('vote','u4',of=P2,opt=0,picks=[0,3])
P3=D('poll','u1',title='מי שוטף כלים בערב הראשון?',opts=['אלון','נועה','דני'],anon=True,multi=False,open=iso(30));P4=D('poll','u2',title='מתי יוצאים מהבית?',opts=['מוקדם','בצהריים'],closed=True);D('vote','u1',of=P4,opt=0)
def rpc(r):
    if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=H)
    if '_backup' in r.request.url:return r.fulfill(status=404,headers=H,body='{}')
    q=json.loads(r.request.post_data);a=q['a']
    if a=='put':docs[:]=[d for d in docs if d['id'] not in [x['id'] for x in q['b']['rows']]]+[{**x,'updated_at':'2'} for x in q['b']['rows']]
    r.fulfill(content_type='application/json',headers=H,body=json.dumps({'list':{'members':ppl,'docs':docs},'me':{'name':'אלון'}}.get(a,{})))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None);sv,u=C.serve('.')
    c=b.new_context(viewport={'width':390,'height':1180},device_scale_factor=2,has_touch=True,is_mobile=True,service_workers='block');c.route('**/rest/v1/rpc/**',rpc)
    c.route('**/launch.json*',lambda r:r.fulfill(content_type='application/json',body='{"at":"2026-01-01T00:00:00Z"}'))
    c.add_init_script("if(location.host&&!localStorage.getItem('havuyacht-live.member')){localStorage.setItem('havuyacht-live.member',JSON.stringify({id:'u1',token:'t',name:'אלון'}));localStorage.setItem('havuyacht-live.news','999999');localStorage.setItem('havuyacht-live.tour','2')}")
    g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(u+'?live');g.wait_for_timeout(7500)
    shut=lambda:(g.locator('#sheet .scrim').count() and g.evaluate("document.querySelector('#sheet .scrim').click()"),g.wait_for_timeout(900));s=lambda x:(g.wait_for_timeout(500),g.screenshot(path=f'{out}/{x}.png'))
    shut();g.evaluate("(document.querySelector('#now')||document.body).scrollIntoView()");g.wait_for_timeout(600);s('1_home');home=g.inner_text('#main');B=lambda q:g.evaluate("q=>{const e=document.querySelector(q+' .bdg');return e?[e.dataset.n,e.className]:null}",q)
    ok(B('.tabs [data-k=lists]')==['6true','bdg hot'],f"רשימות: שישה, כתום {B('.tabs [data-k=lists]')}");ok(B('.quad [data-k=polls]')[0]=='2true','הצבעות: שתיים');ok(B('.tabs [data-k=money]') is None and B('.tabs [data-k=home]') is None and B('.tabs [data-k=feed]') is None,'אין סימונים מיותרים');ok(home.count('עוד אין מי ש')>=2 and 'לבדוק ביטוח' in home and 'פותחן' in home,'בבית: גם משימות וגם ציוד שאף אחד לא לקח')
    item=lambda t:(g.locator('.sheetish .it',has_text=t).first.locator('.bodyb').click(),g.wait_for_timeout(900))
    g.evaluate("document.querySelector('.tabs [data-k=lists]').click()");g.wait_for_timeout(1500);T={}
    for k in('gear','task'):
        g.evaluate(f"document.querySelector('#seg [data-k=\"lists|{k}\"]').click()");g.wait_for_timeout(800);s(f'2_{k}');T[k]=g.inner_text('#main')
        for i,(t,nm) in enumerate({'gear':[('רמקול','ask_me'),('פותחן','free'),('מגבות','asked'),('קופסה','mine'),('עזרה','other')],'task':[('מונית','ask_me'),('ביטוח','free')]}[k]):item(t);s(f'3_{k}_{nm}');T[k+nm]=g.inner_text('.panel');shut()
        g.click('.dock .btn');g.wait_for_timeout(900);s(f'4_{k}_new');T[k+'new']=g.inner_text('.panel');shut()
    ok('עליי' not in home+''.join(T.values()) and 'הצעה' not in home+''.join(T.values()) and 'לבקשת' not in home+''.join(T.values()),'המילים המבלבלות ירדו מכל המסכים')
    ok(T['gear'].count('רמקול')==1 and T['task'].count('להזמין מונית')==1,'מה שביקשו ממני מופיע פעם אחת בלבד');ok('ביקשו ממך' in T['gear'] and 'בקשה אישית מדני' in T['gear'],'רואים מי ביקש')
    ok('מחכים לתשובה ממיקה' in T['gear'],'רואים אצל מי הבקשה');ok('עוד אין מי שיביא' in T['gearfree'] and 'אני אביא' in T['gearfree'] and 'לבקש ממישהו' in T['gearfree'],'כרטיס פנוי: שאלה, מצב ופעולה')
    ok('אני אעשה' in T['task'] and 'אני אביא' not in T['task'],'במשימות: לעשות ולא להביא')
    ids=lambda t:[d for d in docs if d['body'].get('type')==t and not d.get('deleted_at')]
    g.click('.dock .btn');g.wait_for_timeout(800);g.click('.panel [data-n=o] [data-v=u3]');g.wait_for_timeout(300);ok('בקשה אל דני' in g.inner_text('#oh'),'בבחירת אדם כתוב מה יקרה');g.screenshot(path=f'{out}/4_task_new2.png');shut()
    g.evaluate("document.querySelector('.tabs [data-k=home]').click()");g.wait_for_timeout(900);g.evaluate("document.querySelector('.quad [data-k=polls]').click()");g.wait_for_timeout(1500);s('5_polls');g.locator('.later').first.screenshot(path=f'{out}/5b_later.png');t=g.inner_text('#main')
    ok(all(x in t for x in('פתוחות','מתוזמנות','הוכרעו','תיפתח לכולם')),'הצבעות: פתוחות, מתוזמנות, והוכרעו בנפרד');ok(g.locator(f'.opt[data-k^="{P3}"]').count()==0,'במתוזמנת עוד לא מצביעים')
    V=lambda q:[d['body'] for d in ids('vote') if d['body']['of']==q and d['body']['by']=='u1'];tap=lambda q,i:(g.locator(f'.opt[data-k="{q}|{i}"]').click(),g.wait_for_timeout(1300))
    tap(P2,1);tap(P2,2);ok(len(V(P2))==1 and V(P2)[0]['picks']==[1,2],f'כמה תשובות: נוסף {V(P2)}');tap(P2,1);ok(V(P2)[0]['picks']==[2],'נגיעה נוספת מורידה');s('6_polls_multi');tap(P2,2);ok(not V(P2),'בלי אף תשובה: כאילו לא הצבעתי')
    tap(P1,0);tap(P1,1);ok(len(V(P1))==1 and V(P1)[0]['opt']==1,'תשובה אחת: מחליפה')
    g.click('.dock .btn');g.wait_for_timeout(900);g.fill('[name=t]','איפה אוכלים בערב האחרון?');g.locator('[name=o]').nth(0).fill('טברנה');g.locator('[name=o]').nth(1).fill('על הסירה');g.click('[data-n=mu] [data-v=many]');g.click('[data-n=wh] [data-v=late]');g.wait_for_timeout(400);g.evaluate("document.querySelector('.setc').scrollIntoView({block:'center'})");s('7_poll_new');ok('לתזמן' in g.inner_text('[data-cta]') and 'רק אצלך' in g.inner_text('.setc'),'החלון אומר מתי זה נפתח')
    g.fill('[name=dd]','2026-01-01');ok('עברה' in g.inner_text('.setc'),'שעה שעברה: אזהרה');g.click('[data-cta]');g.wait_for_timeout(600);ok(g.locator('.panel').count()==1,'ולא נשמר');g.fill('[name=dd]',(datetime.now()+timedelta(days=3)).strftime('%Y-%m-%d'));g.click('[data-cta]');g.wait_for_timeout(1800)
    n=[d['body'] for d in ids('poll') if 'האחרון' in d['body']['title']];ok(len(n)==1 and n[0]['multi'] and n[0]['open']>iso(24),f'נשמרה עם הזמן שלה');s('8_polls_after')
    g.locator(f'[data-a=pollNow][data-k="{P3}"]').click();g.wait_for_timeout(1500);ok(not next(d for d in docs if d['id']==P3)['body'].get('open') and g.locator(f'.opt[data-k^="{P3}"]').count()==3,'לפתוח עכשיו: נפתחת מיד')
    for o in [d for d in docs if d['body'].get('type')=='offer' and d['body']['to']=='u1']:docs.append({'id':'p'+o['id'],'body':{'type':'pass','by':'u1','of':o['id'],'at':iso(0)},'updated_at':'3','deleted_at':None})
    D('exp','u2',title='דלק',cents=10000,cur='ILS',rate=39000,eur=2564,payer='u2',who='all',ids=[],mode='eq');docs[-1]['body']['at']=iso(0);sy=lambda:(g.evaluate("window.dispatchEvent(new Event('online'))"),g.wait_for_timeout(1500));tb=lambda k:(g.evaluate(f"document.querySelector('.tabs [data-k={k}]').click()"),g.wait_for_timeout(3800))
    sy();tb('lists');tb('home');x=B('.tabs [data-k=lists]');ok(x and x[0]=='6false' and x[1]=='bdg',f'אחרי שראיתי: אותו מספר, רגוע {x}');ok(B('.tabs [data-k=money]')==['true','bdg hot dot'],'כסף: נקודה בלי מספר');s('9_home_calm');tb('money');tb('home');ok(B('.tabs [data-k=money]') is None,'ונעלמת אחרי כניסה')
    D('task','u3',title='חדש לגמרי',need=1);docs[-1]['body']['at']=(datetime.now(timezone.utc)+timedelta(seconds=2)).strftime('%Y-%m-%dT%H:%M:%S.000Z');sy();ok(B('.tabs [data-k=lists]')==['7true','bdg hot'],'משימה חדשה: שוב כתום')
    ok(not er,f'בלי שגיאות {er}');b.close()
print('נכשלו' if bad else 'עבר',bad or '');sys.exit(bool(bad))
