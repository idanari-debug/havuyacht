#!/usr/bin/env python3
"""בודק את הליבה של אפליקציה שנוצרה מהשלד: שמירה בלי רשת, מרוצים, סל, גיבוי ושחזור, כספת, עדכון גרסה, ומול שרת מדומה.
הבדיקה רצה עם מסכי הדוגמה של השלד (core_app.js), ולכן היא עובדת גם אחרי שהמסכים הוחלפו.
שימוש: tools/test_core.py תיקיית_אפליקציה    (מתוך תיקיית הכלים של האפליקציה, עובד על עותק זמני, לא משנה את האפליקציה)"""
import base64, json, os, re, shutil, sys, tempfile, uuid
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_app import serve, launch
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); src = sys.argv[1]; res = []
def ok(name, cond, more=''): res.append(bool(cond)); print('✓' if cond else '✗', name, more if not cond else '')
# באפליקציה המזהה והמצב נבחרים לפי הכתובת (live ? א : ב). כאן קובעים אותם ביד, ולכן לוקחים את ברירת המחדל
plain = lambda s: re.sub(r"(id|mode): live \? '[^']*' : ('[^']*')", r'\1: \2', s)
def copy(**kw):
    d = tempfile.mkdtemp(); shutil.copytree(src, d, dirs_exist_ok=True, ignore=shutil.ignore_patterns('.git', 'tools'))
    for f in ('app', 'api-demo'): shutil.copy(HERE + f'/core_{f}.js', d + f'/js/{f}.js')
    p = d + '/js/config.js'; s = plain(open(p).read())
    for k, v in kw.items(): s = re.sub(rf"{k}: ('[^']*'|\d+)", f"{k}: {json.dumps(v)}", s, count=1)
    open(p, 'w').write(s); i = d + '/index.html'; h = open(i).read(); open(i, 'w').write(re.sub(r"connect-src 'self'[^;]*", "connect-src 'self' https://mock.test", h)); return d
CFG = plain(open(src + '/js/config.js').read()); ID = re.search(r"id: '(\w+)'", CFG)[1]; TB = re.search(r"table: '(\w+)'", CFG)[1]; LEVEL = re.search(r"level: '(\w+)'", CFG)[1]
def ctx(b, **k): return b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='he-IL', **k)
def demo_in(g):
    g.wait_for_selector('form')
    for i in g.locator('form input').all(): i.fill('a@b.co' if i.get_attribute('type') == 'email' else 'abcdefghij12')
    g.click('form .pri')
with sync_playwright() as p:
    b = launch(p)
    # ---------- הליבה, מול שרת מדומה במכשיר ----------
    d = copy(mode='demo', level='personal', kdfIterations=1000); s, url = serve(d); c = ctx(b); g = c.new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto(url); demo_in(g); g.wait_for_selector('.empty'); ok('מצב ריק מוצג אחרי כניסה', True)
    g.click('.empty .pri'); g.fill('[name=title]', '<img src=x onerror=window.__pwn=1>'); g.click('.panel .pri'); g.wait_for_selector('.it'); g.wait_for_timeout(500); ok('תוכן זדוני מוצג כטקסט', g.evaluate('!window.__pwn') and '<img' in g.inner_text('.it'))
    J = lambda js: g.evaluate('async()=>{const {store,db}=window.__app;const L=()=>store.list("item");const Z=ms=>new Promise(r=>setTimeout(r,ms));' + js + '}')
    J('window.__fail="offline";await store.save({type:"item",title:"בלי רשת",order:1});await Z(200)'); g.reload(); g.wait_for_selector('.it')
    J('await Z(500);await store.sync()'); ok('נשמר בלי רשת, שרד סגירה ועלה אחר כך', J('return L().some(x=>x.title=="בלי רשת")&&store.S.pending===0'))
    ok('עריכה בזמן שהקודמת עולה לא הולכת לאיבוד', J('const id=await store.save({type:"item",title:"א"});await Z(10);await store.save({id,title:"ב"});await Z(500);await store.sync();return store.get(id).title==="ב"&&JSON.parse(localStorage.getItem("%s.demo")).docs[id].body.title==="ב"' % ID))
    ok('פריט שנוצר באמצע סנכרון לא נעלם', J('const w=store.sync();await Z(70);const id=await store.save({type:"item",title:"באמצע"});await w;await Z(400);await store.sync();const r=await db.allDocs();return !!store.get(id)&&r.some(x=>x.id===id)'))
    ok('שגיאת שרת לא מוחקת כלום', J('const n=L().length;window.__fail="500";await store.sync();const r=L().length===n&&!store.S.online;window.__fail="";await store.sync();return r&&store.S.online'))
    ok('שרת שהתרוקן לא מוחק את המכשיר', J('const n=L().length,k="%s.demo",o=localStorage.getItem(k);localStorage.setItem(k,JSON.stringify({in:true,docs:{}}));await store.sync();const r=L().length===n&&!!store.S.warning;localStorage.setItem(k,o);await store.sync();return r&&!store.S.warning' % ID))
    ok('מחיקה עוברת לסל ושחזור מחזיר', J('const x=L()[0];await store.remove(x.id);const a=!store.list("item").some(y=>y.id===x.id)&&store.trash().some(y=>y.id===x.id);await store.restore(x.id);return a&&L().some(y=>y.id===x.id)'))
    ok('שחזור מגיבוי מוסיף חסר ולא דורס קיים', J('await Z(300);const t=await store.backup(),j=JSON.parse(t),x=L()[0];await store.save({id:x.id,title:"חדש יותר"});const miss=j.rows.find(r=>r.id!==x.id).id;store.S.docs.delete(miss);const r=await store.restoreBackup(store.readBackup(t));return r.added===1&&!!store.get(miss)&&store.get(x.id).title==="חדש יותר"'))
    ok('קובץ זר נדחה בהודעה ברורה', J('try{store.readBackup("%PDF-1.7");return false}catch(e){return e.message.includes("גיבוי")}'))
    J('await Z(500);await store.sync()'); g.goto(url + '?seed=many'); g.wait_for_selector('.it'); g.wait_for_timeout(700); ok('1,200 פריטים נטענים, ומוצגים בהדרגה', J('await store.sync();return L().length===1200') and g.locator('.it').count() == 100, (J('return [L().length,store.S.warning,store.S.pending]'), g.locator('.it').count()))
    a, z = [g.locator('[data-grip]').nth(i).bounding_box() for i in (0, 2)]; t0 = g.locator('.it b').first.inner_text(); g.mouse.move(a['x'] + 20, a['y'] + 28); g.mouse.down(); g.mouse.move(a['x'] + 20, z['y'] + 40, steps=8); g.wait_for_timeout(120); g.mouse.up(); g.wait_for_timeout(700)
    ok('גרירה משנה סדר ונשמרת', g.locator('.it b').nth(2).inner_text() == t0 and J('await store.sync();return L().sort((a,b)=>a.order-b.order)[2].title') == t0)
    ok('בלי שגיאות דפדפן', not errs, errs[:3])
    # ---------- עדכון גרסה ומטמון ----------
    # רענון באמצע שימוש קורה רק אחרי 25 שניות. לפני כן הקבצים כבר הגיעו חדשים מהרשת (js/update.js)
    g.goto(url); g.wait_for_timeout(26000); g.evaluate("caches.open('other-v3').then(c=>c.put('/x',new Response('1')))"); sw = d + '/sw.js'; t = open(sw).read(); m = re.search(r"-v(\d+)'", t); new = int(m[1]) + 1; open(sw, 'w').write(t.replace(m[0], f"-v{new}'")); open(d + '/css/theme.css', 'a').write('\n:root{--probe:7}')
    g.evaluate('window.__old=1;navigator.serviceWorker.getRegistration().then(r=>r.update())')
    up = False   # לא wait_for_function: מדיניות האבטחה של הדף חוסמת אותו
    for _ in range(30):
        g.wait_for_timeout(300)
        try: up = not g.evaluate('!!window.__old')
        except Exception: continue
        if up: break
    g.wait_for_timeout(1500); ok('גרסה חדשה נכנסת לבד בפתיחה הנוכחית', up and g.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--probe')").strip() == '7')
    ks = g.evaluate('caches.keys()'); ok('המטמון של אפליקציות אחרות לא נמחק', 'other-v3' in ks and f'{ID}-v{m[1]}' not in ks, ks)
    s.shutdown(); s.server_close(); g.wait_for_timeout(300)
    try: g.goto(url, wait_until='load'); g.wait_for_selector('.view', timeout=6000); off = True
    except Exception: off = False
    ok('נפתחת כשאין שרת בכלל', off); c.close()
    # ---------- כספת וזיהוי פנים ----------
    d = copy(mode='demo', level='vault', kdfIterations=1000); s, url = serve(d); c = ctx(b); g = c.new_page(); cdp = c.new_cdp_session(g); cdp.send('WebAuthn.enable'); cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'ctap2Version': 'ctap2_1', 'transport': 'internal', 'hasResidentKey': True, 'hasUserVerification': True, 'hasPrf': True, 'isUserVerified': True, 'automaticPresenceSimulation': True}})
    g.goto(url); demo_in(g); g.wait_for_selector('[name=p1]'); demo_in(g); g.wait_for_selector('.big'); rk = g.inner_text('.big').strip(); g.click('.pri'); g.wait_for_selector('.empty'); J('await store.save({type:"item",title:"סודי"});await Z(300)')
    ok('בשרת ובמכשיר נשמר רק מוצפן', g.evaluate("localStorage.getItem('%s.demo').includes('סודי')" % ID) is False and J('return !JSON.stringify(await db.allDocs()).includes("סודי")')); bak = J('return store.backup()')
    g.click('[data-k=sys]'); g.click('[data-a=faceToggle]'); g.wait_for_timeout(900); g.reload(); g.wait_for_selector('[data-a=face]'); g.click('[data-a=face]'); g.wait_for_selector('.it', timeout=5000); ok('פתיחה בזיהוי פנים (מדומה)', 'סודי' in g.inner_text('.it'))
    g.reload(); g.fill('[name=secret]', 'לא נכון'); g.click('.pri'); g.wait_for_selector('.err'); ok('סיסמה שגויה נדחית', True); g.fill('[name=secret]', rk); g.click('.pri'); g.wait_for_selector('.it'); ok('מפתח השחזור פותח', True); c.close()
    c = ctx(b); g = c.new_page(); g.goto(url); demo_in(g); g.wait_for_selector('[name=p1]'); demo_in(g); g.wait_for_selector('.big'); g.click('.pri'); g.wait_for_selector('.empty')
    ok('גיבוי מוצפן משוחזר בכספת חדשה', g.evaluate('async([t,k])=>{const {store}=window.__app,j=store.readBackup(t);let need=false;try{await store.restoreBackup(j)}catch(e){need=e.needSecret}const r=await store.restoreBackup(j,k);return need&&r.added===1&&store.list("item")[0].title==="סודי"}', [bak, rk])); c.close(); s.shutdown()
    # ---------- חיבור אמיתי: הנתיבים והכותרות מול שרת מדומה ----------
    def live(level):
        d = copy(mode='live', level=level, url='https://mock.test', key='pub', kdfIterations=1000); s, url = serve(d); c = ctx(b, service_workers='block'); g = c.new_page(); db = {'docs': {}, 'keys': None, 'down': False, 'aal': 'aal1', 'f': [], 'bad': None, 'exp': False}
        tok = lambda: 'h.' + base64.b64encode(json.dumps({'sub': 'u1', 'aal': db['aal'], 'n': uuid.uuid4().hex}).encode()).decode() + '.s'
        def h(r):
            q = r.request; u = q.url.split('mock.test')[1]; B = q.post_data_json if q.post_data else None; H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
            def R(x=None, st=200): r.fulfill(status=st, headers=H, content_type='application/json', body='' if x is None else json.dumps(x))
            if db['down']: return r.abort()
            if q.method == 'OPTIONS': return R()
            if 'token?' in u: return R({'error_description': 'Invalid login credentials'}, 400) if B.get('password') == 'wrong' else R({'access_token': tok(), 'refresh_token': 'r', 'expires_in': 3600})
            if u == '/auth/v1/user': return R({'factors': db['f']})
            if u == '/auth/v1/factors': db['f'] = [{'id': 'f1', 'status': 'unverified'}]; return R({'id': 'f1', 'totp': {'qr_code': 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>', 'secret': 'ABC'}})
            if u.endswith('/challenge'): return R({'id': 'c'})
            if u.endswith('/verify'): db['aal'] = 'aal2'; db['f'][0]['status'] = 'verified'; return R({'access_token': tok(), 'refresh_token': 'r', 'expires_in': 3600})
            if u.endswith('/logout'): return R()
            if f'/rest/v1/{TB}_docs' in u or 'rpc/' in u:
                rpc = 'rpc/' in u
                if rpc and B['a'] == 'join': return R({'error': 'קוד ההזמנה לא נכון', 'status': 400} if B['b']['code'] != 'GOOD' else {'id': 'm1', 'token': 't1'})
                if rpc and B['t'] != 't1': return R({'error': 'צריך להצטרף מחדש', 'status': 401})
                if db['exp']: db['exp'] = False; return R({'message': 'JWT expired'}, 401)
                if q.method == 'GET' or (rpc and B['a'] == 'list'):
                    off = B['b']['off'] if rpc else int(re.search(r'offset=(\d+)', u)[1]); rows = sorted(db['docs'].values(), key=lambda x: x['id'])[off:off + 1000]; return R({'docs': rows, 'members': []} if rpc else rows)
                rows = B['b']['rows'] if rpc else B
                if db['bad'] and any(db['bad'] in json.dumps(x['body'], ensure_ascii=False) for x in rows): return R({'error': 'נדחה', 'status': 400}) if rpc else R({'message': 'check'}, 400)
                for x in rows: db['docs'][x['id']] = {**x, 'updated_at': uuid.uuid4().hex}
                return R({'ok': True} if rpc else None)
            R({'message': 'unknown ' + u}, 404)
        c.route('https://mock.test/**', h); g.goto(url); return c, g, db, s
    for level in ('personal', 'group'):
        c, g, D, s = live(level); L = 'עם חשבון' if level == 'personal' else 'קבוצתי'
        if level == 'personal':
            g.fill('[name=email]', 'a@b.co'); g.fill('[name=pass]', 'wrong'); g.click('.pri'); g.wait_for_selector('.err'); ok(L + ': סיסמה שגויה מוסברת בעברית', 'לא נכונים' in g.inner_text('.err')); g.fill('[name=email]', 'a@b.co'); g.fill('[name=pass]', 'right'); g.click('.pri'); g.wait_for_selector('.qr'); g.fill('[name=otp]', '123456'); g.click('.pri')
        else:
            g.fill('[name=code]', 'bad'); g.fill('[name=name]', 'א'); g.click('.pri'); g.wait_for_selector('.err'); g.fill('[name=code]', 'good'); g.fill('[name=name]', 'א'); g.click('.pri')
        g.wait_for_selector('.empty'); ok(L + ': כניסה מלאה', True)
        def add(t): g.click('.dock .pri, .empty .pri'); g.fill('[name=title]', t); g.click('.panel .pri'); g.wait_for_timeout(700)
        add('ראשון'); ok(L + ': עלה לשרת', len(D['docs']) == 1); D['bad'] = 'פסול'; add('פסול'); add('תקין'); ok(L + ': רשומה שנדחתה לא עוצרת אחרות ומדווחת', len(D['docs']) == 2 and 'נדחו' in g.inner_text('.note')); D['bad'] = None; g.click('.note'); g.wait_for_timeout(500); ok(L + ': ניסיון חוזר מצליח', len(D['docs']) == 3)
        D['down'] = True; add('בלי קליטה'); g.reload(); g.wait_for_selector('.it'); ok(L + ': נפתחת בלי שרת עם כל הנתונים', g.locator('.it').count() == 4); D['down'] = False; g.evaluate("dispatchEvent(new Event('online'))"); g.wait_for_timeout(900); ok(L + ': עולה כשהרשת חוזרת', len(D['docs']) == 4)
        for i in range(1100): k = f'0000aaaa-0000-4000-8000-{i:012d}'; D['docs'][k] = {'id': k, 'body': {'type': 'item', 'title': str(i)}, 'deleted_at': None, 'updated_at': 'x'}
        if level == 'personal': D['exp'] = True
        g.reload(); g.wait_for_timeout(1800); ok(L + ': מעל אלף רשומות לא נעלמות' + (', וחיבור שפג מתחדש' if level == 'personal' else ''), '1004' in g.inner_text('.view')); c.close(); s.shutdown()
    b.close()
print(f'{sum(res)} מתוך {len(res)} עברו'); sys.exit(0 if all(res) else 1)
