#!/usr/bin/env python3
"""בדיקת מסכים לפני העלאה, בכרום בגודל אייפון (לא ספארי: מה שתלוי באייפון עצמו נבדק בטלפון).
שימוש: check_app.py תיקיית_אפליקציה תיקיית_צילומים [--steps steps.json] [--query "seed=many"] [--sizes 390x844,375x667,430x932]
steps.json: רשימת מסכים, למשל [{"name":"בית"},{"name":"מערכת","click":"[data-k=sys]"},{"name":"חיפוש","fill":["#q","טקסט"],"wait":500},{"name":"סגירת חלון","tap":[195,40]}]
בודק: שגיאות, גלישה לרוחב, טקסט חתוך, אזורי מגע קטנים, ניגודיות, מרכוז של סמל בתוך כפתור עגול."""
import argparse, functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
JS = r"""() => { const out = [], W = innerWidth, vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && +c.opacity > .05 && r.bottom > 0 && r.top < innerHeight; };
 const nm = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : '')) + ' «' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 24) + '»';
 const over = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - W; if (over > 1) out.push(['חמור', 'העמוד רחב מהמסך ב־' + over + ' פיקסלים']);
 const lum = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = s => (s.match(/[\d.]+/g) || []).map(Number);
 for (const e of document.querySelectorAll('body *')) { if (!vis(e) || e.closest('[aria-hidden=true]')) continue; const r = e.getBoundingClientRect(), c = getComputedStyle(e), txt = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  if (e.matches('button,a[href],input,select,textarea,[role=button]') && !e.disabled && (r.width < 43.5 || r.height < 43.5) && !(e.type === 'file')) out.push(['בינוני', 'אזור מגע קטן ' + Math.round(r.width) + 'x' + Math.round(r.height) + ': ' + nm(e)]);
  if (txt && (r.left < -1 || r.right > W + 1) && !e.closest('[data-scroll-x]')) out.push(['חמור', 'טקסט יוצא מהמסך: ' + nm(e)]);
  if (txt && e.scrollWidth > e.clientWidth + 1 && c.overflowX !== 'visible' && c.textOverflow !== 'ellipsis' && c.display !== 'inline' && !e.matches('input,textarea')) out.push(['בינוני', 'טקסט חתוך: ' + nm(e)]);
  if (txt && !e.disabled) { let b = e, bg = null; while (b) { const s = getComputedStyle(b); if (s.backgroundImage !== 'none') { bg = null; break; } const k = rgb(s.backgroundColor); if (k.length && (k.length < 4 || k[3] > .98)) { bg = k; break; } b = b.parentElement; } const f = rgb(c.color); if (bg && f.length && (f[3] === undefined || f[3] > .98)) { const a = lum(f.slice(0, 3)), d = lum(bg.slice(0, 3)), q = (Math.max(a, d) + .05) / (Math.min(a, d) + .05), big = parseFloat(c.fontSize) >= 24 || (parseFloat(c.fontSize) >= 18.6 && +c.fontWeight >= 700); if (q < (big ? 3 : 4.5)) out.push(['בינוני', 'ניגודיות ' + q.toFixed(1) + ': ' + nm(e)]); } }
  if (e.children.length === 1 && e.children[0].tagName === 'svg' && !e.textContent.trim() && Math.abs(r.width - r.height) < 2) { const s = e.children[0].getBoundingClientRect(), dx = (s.left + s.right - r.left - r.right) / 2, dy = (s.top + s.bottom - r.top - r.bottom) / 2; if (Math.hypot(dx, dy) > 1) out.push(['בינוני', 'סמל לא ממורכז (' + dx.toFixed(1) + ', ' + dy.toFixed(1) + '): ' + nm(e)]); } }
 return [...new Map(out.map(o => [o[1], o])).values()]; }"""
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve(d):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)); threading.Thread(target=s.serve_forever, daemon=True).start(); return s, f'http://localhost:{s.server_port}/'
def launch(p): return p.chromium.launch(**({'executable_path': '/usr/bin/google-chrome'} if os.path.exists('/usr/bin/google-chrome') else {}))
def main():
    a = argparse.ArgumentParser(); a.add_argument('app'); a.add_argument('out'); a.add_argument('--steps'); a.add_argument('--query', default=''); a.add_argument('--sizes', default='390x844,375x667,430x932'); o = a.parse_args()
    os.makedirs(o.out, exist_ok=True); steps = json.load(open(o.steps)) if o.steps else [{'name': 'home'}]; srv, url = serve(o.app); hard = 0
    with sync_playwright() as p:
        b = launch(p)
        for size in o.sizes.split(','):
            w, h = map(int, size.split('x'))
            for look in ('day', 'night'):
                c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='he-IL', timezone_id='Asia/Jerusalem', color_scheme='dark' if look == 'night' else 'light')
                g = c.new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e))); g.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
                g.goto(url + ('?' + o.query if o.query else '')); g.wait_for_timeout(900)
                g.evaluate("l => window.Look && Look.set(l)", look)
                for n, s in enumerate(steps):
                    try:
                        if s.get('click'): g.locator(s['click']).first.click(timeout=3000)
                        if s.get('tap'): g.mouse.click(*s['tap'])
                        if s.get('fill'): g.fill(*s['fill'])
                        g.wait_for_timeout(s.get('wait', 600))
                    except Exception as e: print('✗', size, look, s['name'], 'הצעד נכשל:', str(e).split('\n')[0]); hard += 1; continue
                    f = f'{o.out}/{n:02d}_{size}_{look}.png'; g.screenshot(path=f)
                    for sev, msg in g.evaluate(JS): hard += sev == 'חמור'; print('✗' if sev == 'חמור' else '•', size, look, s['name'], msg)
                for e in dict.fromkeys(errs): print('✗', size, look, 'שגיאה:', e[:200]); hard += 1
                c.close()
        b.close()
    print('נכשל:' if hard else 'עבר.', hard or '', 'הצילומים ב־', o.out, '— לפתוח ולהסתכל, הדוח לא מחליף עיניים'); sys.exit(1 if hard else 0)
if __name__ == '__main__': main()
