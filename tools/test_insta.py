"""אינסטגרם בפיד: תקין ממלא מסך ומתנגן, חסום מקבל כרטיס הסבר, יציאה לאינסטגרם נזכרת, ואזהרה לפני הוספה. שימוש: python3 tools/test_insta.py תיקייה"""
import sys,os,json;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/ti';os.makedirs(out,exist_ok=True);bad=[]
def ok(x,m):
    print('✓' if x else '✗',m)
    if not x:bad.append(m)
H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'};ppl=[{'id':'u1','name':'אלון'},{'id':'u2','name':'בר'}]
R=lambda i,v,**k:{'id':i,'body':{'type':'reel','by':'u2','src':'instagram','vid':v,'url':f'https://www.instagram.com/reel/{v}/','cat':'do','note':'','at':f'2026-12-2{i[1]}T10:00:00Z',**k},'updated_at':'1','deleted_at':None}
docs=[{'id':'m1','body':{'type':'me','by':'u1'},'updated_at':'1','deleted_at':None},R('r4','GOOD1'),R('r3','BAD1'),R('r2','MUSIC1'),R('r1','OLD1')];saved=[]
def rpc(r):
    if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=H)
    if '_backup' in r.request.url:return r.fulfill(status=404,headers=H,body='{}')
    q=json.loads(r.request.post_data);saved.append(q);a=q['a']
    if a=='put':docs[:]=[d for d in docs if d['id'] not in [x['id'] for x in q['b']['rows']]]+[{**x,'updated_at':str(len(saved)+1)} for x in q['b']['rows']]
    r.fulfill(content_type='application/json',headers=H,body=json.dumps({'list':{'members':ppl,'docs':docs},'me':{'name':'אלון'}}.get(a,{})))
def ig(r):   # אותו מבנה ואותן הודעות כמו אצלם: LOADING תמיד, MOUNTED רק כשיש סרטון. OLD: בלי הודעות בכלל
    u=r.request.url;k='BAD' if 'BAD' in u else 'OLD' if 'OLD' in u else 'OK'
    s="const s=type=>parent.postMessage(JSON.stringify({type,details:{}}),'*');"+{'BAD':"s('LOADING')",'OLD':'','OK':"s('LOADING');s('MOUNTED')"}[k]
    b='<p style="padding:200px 40px">ייתכן שהקישור לתמונה או לסרטון פגום</p>' if k=='BAD' else '<div style="height:54px;background:#fff">שם החשבון</div><div style="background:#000;aspect-ratio:4/5;display:grid;place-items:center"><div style="height:100%;aspect-ratio:9/16;background:linear-gradient(#2a8,#136);display:grid;place-items:center"><button onclick="this.textContent=1" style="width:64px;height:64px">▶</button></div></div><div style="height:180px;background:#fff">37,651 לייקים</div>'
    if 'MUSIC' in u:b='<div style="height:54px;background:#fff"></div><div style="aspect-ratio:4/5;position:relative;overflow:hidden;background:linear-gradient(#e9a25b,#c65f3d 45%,#1c6a80 46%,#0b3947)"><div style="position:absolute;inset:0;background:#0008;display:grid;place-content:center;justify-items:center;color:#fff;font:600 14px sans-serif"><button style="width:64px;height:64px">▶</button>Watch on Instagram</div></div>'
    r.fulfill(content_type='text/html; charset=utf-8',body=f'<body style="margin:0;background:#fff">{b}<script>{s}</script>')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None);sv,u=C.serve('.')
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block');c.route('**/rest/v1/rpc/**',rpc);c.route('https://www.instagram.com/**',ig);c.route('https://www.tiktok.com/**',lambda r:r.fulfill(content_type='text/html',body='<body style=background:#123>'))
    c.route('**/launch.json*',lambda r:r.fulfill(content_type='application/json',body='{"at":"2026-01-01T00:00:00Z"}'))
    c.add_init_script("if(location.host&&!localStorage.getItem('havuyacht-live.member')){localStorage.setItem('havuyacht-live.member',JSON.stringify({id:'u1',token:'t',name:'אלון'}));localStorage.setItem('havuyacht-live.news','999999');localStorage.setItem('havuyacht-live.tour','2')}")
    g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(u+'?live');g.wait_for_timeout(7500)
    if g.locator('#sheet .scrim').count():g.screenshot(path=out+'/0_sheet.png');print('חלון:',g.inner_text('#sheet')[:90].replace(chr(10),' | '));g.evaluate("history.length;document.querySelector('#sheet .scrim').click()");g.wait_for_timeout(1200)
    g.evaluate("document.querySelector('.tabs [data-k=feed]').click()");g.wait_for_timeout(3200)
    if not g.locator('.fgrid').count():g.click('[data-a=grid]');g.wait_for_timeout(3000)
    st=g.evaluate("[...document.querySelectorAll('.fgrid>*')].map(b=>{const f=b.querySelector('iframe');return f?getComputedStyle(f).opacity:'-'})");ok(st==['1','-','1','1'],f'רשת: חסום לא מציג את ההודעה שלהם {st}');g.screenshot(path=out+'/1_grid.png')
    S=lambda k:g.evaluate(f"document.querySelector('li[data-id={k}]').dataset.st");to=lambda k,ms=2600:(g.evaluate(f"document.querySelector('li[data-id={k}]').scrollIntoView()"),g.wait_for_timeout(ms))
    g.click('.fgrid>button');g.wait_for_timeout(2500);to('r4',900);ok(S('r4')=='tap','תקין: מוכן לנגיעה');g.screenshot(path=out+'/2_good.png')
    x=g.evaluate("(()=>{const v=document.querySelector('li[data-id=r4] .vid'),f=v.querySelector('iframe'),a=v.getBoundingClientRect(),b=f.getBoundingClientRect(),H=b.width*1.25;return [b.width*1.25*.5625>=a.width,b.top+54<=a.top,b.top+54+H>=a.bottom]})()");ok(all(x),f'הסרטון ממלא את המסך {x}')
    fr=lambda:[f for f in g.frames if 'GOOD1' in f.url][-1];g.touchscreen.tap(195,fr().locator('button').bounding_box()['y']+32);g.wait_for_timeout(400);ok(fr().locator('button').inner_text()=='1','הנגיעה מגיעה למשולש')
    to('r3',4700);ok(S('r3')=='outside' and g.locator('li[data-id=r3] .outc').is_visible() and not g.locator('li[data-id=r3] .vid>iframe').count(),'חסום: כרטיס הסבר, בלי הנגן שלהם');g.screenshot(path=out+'/3_bad.png')
    h=lambda v:g.evaluate("x=>{Object.defineProperty(document,'hidden',{value:x,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}",v);nogo=lambda:g.locator('li[data-id=r2].no').count()
    to('r2',900);h(True);h(False);g.wait_for_timeout(900);ok(not nogo(),'יציאה בלי נגיעה: לא מסומן')
    f=[f for f in g.frames if 'MUSIC1' in f.url][-1];f.locator('button').tap();g.wait_for_timeout(300);h(True);g.wait_for_timeout(500);h(False);g.wait_for_timeout(3000);ok(nogo()==1,'הנגיעה הוציאה לאינסטגרם: נזכר');to('r2',2600);ok(g.locator('li[data-id=r2] iframe.still[data-ok]').count()==1,'והתמונה נשארת מתחת לכרטיס');g.screenshot(path=out+'/4_music.png')
    g.click('li[data-id=r2] [data-a=retry]');g.wait_for_timeout(1500);to('r2',900);ok(not nogo() and S('r2')=='tap','לנסות שוב כאן');f=[f for f in g.frames if 'MUSIC1' in f.url][-1];f.locator('button').tap();g.wait_for_timeout(3200);h(True);h(False);g.wait_for_timeout(900);ok(not nogo(),'יצאו אחרי צפייה: לא מסומן')
    to('r1',3200);ok(S('r1')=='tap','נגן בלי הודעות: מוצג כמו קודם, לא נחסם בטעות')
    g.click('#paste');g.wait_for_timeout(900);n=len(saved);g.fill('[name=u]','https://www.instagram.com/reel/BAD2/?igsh=x');g.click('[data-cta]');g.wait_for_timeout(3000);ok('בכל זאת' in g.inner_text('[data-cta]') and not any('BAD2' in json.dumps(q) for q in saved[n:]),'הוספת חסום: אזהרה לפני שעולה');g.screenshot(path=out+'/5_warn.png')
    g.click('[data-cta]');g.wait_for_timeout(1500);ok(any('BAD2' in json.dumps(q) and '"out": 1' in json.dumps(q) for q in saved[n:]),'לפיד בכל זאת: עולה ומסומן')
    g.wait_for_timeout(1200);g.click('#paste');g.wait_for_timeout(900);n=len(saved);g.fill('[name=u]','https://www.instagram.com/reel/GOOD2/');g.click('[data-cta]');g.wait_for_timeout(2500);ok(any('GOOD2' in json.dumps(q) and '"out"' not in json.dumps(q) for q in saved[n:]),'הוספת תקין: עולה מיד')
    # הדרך לאינסטגרם ובחזרה: נגיעה אחת מהרשת, והחזרה לאותו סרטון עם "איך היה?"
    docs.append({'id':'n9','body':{'type':'nogo','by':'u2','of':'r2','at':'2026-12-25T00:00:00Z'},'updated_at':'9','deleted_at':None});docs[:]=[d for d in docs if not(d['body'].get('type')=='nogo' and d['id']!='n9')];docs.append({**R('r0','MUSIC0',out=0),'body':{**R('r0','MUSIC0')['body'],'by':'u1','at':'2026-12-19T10:00:00Z'}});docs.append({'id':'n8','body':{'type':'nogo','by':'u2','of':'r0','at':'2026-12-25T00:00:00Z'},'updated_at':'9','deleted_at':None})
    h(True);h(False);g.reload();g.wait_for_timeout(7500);g.evaluate("(document.querySelector('#sheet .scrim')||{click(){}}).click()");g.wait_for_timeout(900);g.evaluate("document.querySelector('.tabs [data-k=feed]').click()");g.wait_for_timeout(4500);g.screenshot(path=out+'/6_grid.png')
    ok(g.evaluate("[...document.querySelectorAll('.fgrid>a')].map(a=>a.dataset.k).sort().join()").find('r0,r2,r3')>=0,'ברשת: סרטון חסום הוא קישור ישיר, גם זה שהתגלה עכשיו')
    c.route('https://www.instagram.com/reel/MUSIC1/',lambda r:r.fulfill(body='ig'))
    with c.expect_page() as pi:g.click('.fgrid>a[data-k=r2]')
    pi.value.close();h(True);g.wait_for_timeout(2600);h(False);g.wait_for_timeout(900);ok(g.locator('li[data-id=r2] .bk1').is_visible(),'חזרו: הסרטון על המסך עם "איך היה?"');g.screenshot(path=out+'/7_back.png')
    n=len(saved);g.click('li[data-id=r2] .bk1 [data-a=react]');g.wait_for_timeout(900);ok(any('"react"' in json.dumps(q) for q in saved[n:]) and g.locator('.bk1').count()==1,'תגובה משם נשמרת, והכרטיס נשאר');g.click('.bk1 [data-a=next1]');g.wait_for_timeout(1600);ok(not g.locator('.bk1').count() and g.evaluate("(()=>{const v=document.querySelector('.view');return document.querySelectorAll('.reels>li')[Math.round(v.scrollTop/v.clientHeight)].dataset.id})()")=='r1','לסרטון הבא')
    to('r0');g.screenshot(path=out+'/8_mine.png');ok(g.locator('li[data-id=r0] .igo').is_visible(),'חסום שלי: כפתור על כל המסך');g.click('li[data-id=r0] .lnk [data-a=edit]');g.wait_for_timeout(900);g.screenshot(path=out+'/9_swap.png');g.fill('[name=u]','https://www.tiktok.com/@a/video/7123456789012345678');n=len(saved);g.click('[data-cta]');g.wait_for_timeout(2500);ok(any('7123456789012345678' in json.dumps(q) and '"id": "r0"' in json.dumps(q) for q in saved[n:]),'הוחלף לטיקטוק, אותה רשומה');ok(not g.locator('li[data-id=r0].no').count(),'והסימון הישן כבר לא חוסם')
    ok(not er,f'בלי שגיאות {er}');b.close()
print('נכשלו' if bad else 'עבר',bad or '');sys.exit(bool(bad))
