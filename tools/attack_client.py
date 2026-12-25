"""תוכן זדוני בכל שדה של כל סוג רשומה, כאילו חבר (או מי שגנב לו טלפון) שלח אותו ישר לשרת. עוברים על כל המסכים והחלונות.
נכשל אם נוצר אלמנט זר, אם רץ קוד, או אם יש קישור שאינו רשת רגילה. שימוש: python3 tools/attack_client.py"""
import sys, json; sys.path.insert(0, 'tools'); import check_app as C
from playwright.sync_api import sync_playwright
P = '"\'><img src=x class=pwnd onerror=window.__pwn=1><b class=pwnd>'; J = 'javascript:window.__pwn=1//'
bad = []
def ok(x, m, more=''):
    print('✓' if x else '✗', m, '' if x else more)
    if not x: bad.append(m)
BODY = {
 'exp': dict(title=P, cents=5000, cur=P, rate=P, eur=5000, payer=P, who='all', mode=P, icon=P, note=P), 'pay': {'from': P, 'to': P, 'eur': 100, 'note': P}, 'gear': dict(title=P, need=P, icon=P, note=P), 'task': dict(title=P, due=P, icon=P, note=P),
 'shop': dict(title=P, per=P, icon=P, unit=P), 'song': dict(title=P, artist=P, art=J, preview=J, apple=J, aid=P), 'reel': dict(url=J, src=P, vid=P, cat=P, note=P, thumb=J), 'reel2': dict(url=J, src='tiktok', vid=P, cat='eat', note=P, thumb=P),
 'poll': dict(title=P, opts=[P, P], ppl=[P, P], closed=P), 'ask': dict(title=P, fields=[P, P]), 'plist': dict(app='spotify', url=J, auto=True), 'plist2': dict(app='apple', url=J), 'photo': dict(art=P, day=P, url=J), 'me2': dict(look=dict(skin=39, hair=39, suit=39, cut=39, wear=39, hat=39, eyes=39, mood=39, beard=39, hold=39, g=0)), 'me3': dict(look=dict(skin=1, hair=1, suit=1, cut=39, wear=39, hat=39, eyes=39, mood=39, beard=39, hold=39, g=1)), 'poll2': dict(title={'a': 1}, opts='x', closed={}), 'exp2': dict(title=['x'], cents='abc', cur=5, who='some', ids='x', raw=[], amt=P, payer=7), 'gear2': dict(title='מזהה מזויף', deleted_at=P, need={}, each=P), 'song2': dict(title=5, artist={}, art=7), 'me': dict(look={k: P for k in ('g', 'skin', 'hair', 'hc', 'top', 'tc', 'hat', 'acc', 'face')}, sex=P, name=P)}
CHECK = """()=>{const o=[];document.querySelectorAll('.pwnd,[onerror],[onload]').forEach(e=>o.push('אלמנט זר: '+(e.closest('section,.panel,#main')||e).className+' | '+e.outerHTML.slice(0,80)+' | '+(e.parentElement?e.parentElement.outerHTML.slice(0,160):'')));
document.querySelectorAll('a[href],iframe[src]').forEach(e=>{const u=e.href||e.src;if(!/^(https?:|about:|blob:)/.test(u))o.push('קישור: '+u.slice(0,60))});if(window.__pwn)o.push('רץ קוד');return o}"""
sv, u = C.serve('.')
with sync_playwright() as p:
    b = C.launch(p); c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, service_workers='block', reduced_motion='reduce'); g = c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)[:160]))
    g.goto(u); g.wait_for_selector('[name=code]'); g.fill('[name=code]', 'demo'); g.fill('[name=name]', 'בודק'); g.keyboard.press('Enter'); g.wait_for_timeout(1500); g.evaluate("document.querySelector('#sv')&&document.querySelector('#sv').click()"); g.wait_for_timeout(1200)
    if g.get_by_text('דילוג').count(): g.get_by_text('דילוג').click(); g.wait_for_timeout(400)
    for kind, body in BODY.items():
        n = len(er); t = kind.rstrip('23')
        ids = g.evaluate("""async([t,b])=>{const k='havuyacht.demo',s=window.__app.store,id=crypto.randomUUID();await s.save({id,type:t,...b});for(const [y,z] of [['say',{t:b.title||'x'}],['react',{e:b.note||b.title||'x'}],['claim',{st:'<img class=pwnd>'}],['offer',{to:'m0'}],['vote',{opt:'<b class=pwnd>'}],['fill',{v:['<b class=pwnd>']}]])await s.save({type:y,of:id,...z});return id}""", [t, body]); f = []
        for k in ('home', 'money', 'lists', 'music', 'feed', 'polls', 'album', 'docs', 'sys', 'bin'):
            g.evaluate("k=>{try{window.__app.A.tab(k)}catch(e){window.__e=String(e)}}", k); g.wait_for_timeout(180); f += g.evaluate(CHECK)
            for m in ('grid',) if k == 'feed' else (): g.evaluate("()=>{const x=document.querySelector('[data-k=\"fv|grid\"],[data-a=fv]');x&&x.click()}"); g.wait_for_timeout(200); f += g.evaluate(CHECK)
        for a in ('item', 'edit'):
            g.evaluate("([a,k])=>{try{window.__app.A[a](k)}catch(e){}}", [a, ids]); g.wait_for_timeout(300); f += g.evaluate(CHECK); g.keyboard.press('Escape'); g.wait_for_timeout(250)
        ok(not f, kind, '\n   ' + '\n   '.join(sorted(set(f))[:5])); 
        if len(er) > n: print('   שגיאות במסך:', sorted(set(er[n:]))[:3])
        g.evaluate("async()=>{const s=window.__app.store;for(const t of ['say','react','claim','offer','vote','fill'])for(const x of s.list(t))if(JSON.stringify(x).includes('pwnd'))await s.remove(x.id)}"); g.evaluate("id=>window.__app.store.remove(id)", ids)
    g.evaluate("""([bs])=>{const k='havuyacht.demo',o=JSON.parse(localStorage.getItem(k));bs.forEach(([t,b],i)=>{const id='99999999-0000-4000-8000-'+String(i).padStart(12,'0');o.docs[id]={id,body:{...b,id:'"><b class=pwnd>',type:t,by:'m'+(1+i%8),at:'2026-12-01T00:00:00Z'},updated_at:'2026-12-01T00:00:00Z',deleted_at:null}});localStorage.setItem(k,JSON.stringify(o))}""", [[[k.rstrip('23'), v] for k, v in BODY.items()]]); g.reload(); g.wait_for_timeout(2500); n = len(er); f = []
    for k in ('home', 'money', 'lists', 'music', 'feed', 'polls', 'docs', 'home'):
        e1 = g.evaluate("k=>{try{window.__app.A.tab(k)}catch(e){return k+': '+e.stack.slice(0,300)}}", k); f += [e1] if e1 else []; g.wait_for_timeout(350); f += g.evaluate(CHECK); f += [] if g.locator('.tabs').count() else ['המסך נפל: ' + k]
    ok(not f and g.evaluate("window.__app.store.list('gear').length") > 5, 'הכל יחד, ישר מהשרת', '\n   ' + '\n   '.join(sorted(set(f))[:6])); ok(len(er) == n, 'בלי קריסת מסך', sorted(set(er[n:]))[:4])
    b.close()
print('עבר' if not bad else f'נכשלו {len(bad)}'); sys.exit(bool(bad))
