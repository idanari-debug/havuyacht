#!/usr/bin/env python3
"""סריקת קוד לפני העלאה, על כל אפליקציה סטטית (גם כזו שלא נבנתה מהשלד). קריאה בלבד.
שימוש: scan_release.py תיקיית_המאגר [--base origin/main] [--history]
--history סורק גם את כל ההיסטוריה (לפני הפיכה לציבורי, או בבדיקת אבטחה)."""
import argparse, pathlib, re, shutil, subprocess, sys, tempfile
a = argparse.ArgumentParser(); a.add_argument('repo'); a.add_argument('--base', default='origin/main'); a.add_argument('--history', action='store_true'); o = a.parse_args()
R = pathlib.Path(o.repo).resolve(); out = {'✗': [], '•': []}
bad = lambda m: out['✗'].append(m); warn = lambda m: out['•'].append(m)
git = lambda *x: subprocess.run(['git', '-C', str(R), *x], capture_output=True, text=True, errors='replace')
SKIP = ('.git', 'node_modules', 'vendor', 'lib', 'tools')
files = [f for f in R.rglob('*') if f.is_file() and not set(f.relative_to(R).parts[:-1]) & set(SKIP)]
T = {str(f.relative_to(R)): f.read_text('utf8', 'replace') for f in files if f.suffix in ('.js', '.mjs', '.ts', '.css', '.html', '.md', '.sql', '.json', '.txt', '.webmanifest', '.py', '.sh')}
clean = lambda s: re.sub(r'base64,[A-Za-z0-9+/=]+', 'base64,', s)
SECRET = {'מפתח סודי': r'sb_secret_[\w-]{10,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|sk-[A-Za-z0-9_-]{24,}|-----BEGIN [A-Z ]*PRIVATE KEY', 'מפתח ניהול של השרת': r'eyJ[\w-]+\.eyJ[\w-]*(?:c2VydmljZV9yb2xl|InNlcnZpY2Vfcm9sZS|zZXJ2aWNlX3JvbGUi)[\w-]*'}
PERSONAL = {'מייל': r'\b[\w.+-]+@(?!users\.noreply|example\.|mock\.)[\w-]+\.(?:com|co\.il|net|org)\b', 'טלפון': r'\b05\d-?\d{7}\b', 'מדידת גוף או בריאות': r'(?:משקל|שקילה|מותני\w*|שומן|טבור|לחץ דם)[^\n|]{0,24}?\b\d{2,3}(?:\.\d)?\s?(?:ק[״"]ג|ס[״"]מ|%)|\bה-?\d{2}(?:\.\d)? של \d{2}\.\d{2}'}
for n, s in T.items():
    s = clean(s)
    for k, p in SECRET.items():
        if re.search(p, s): bad(f'{k} בקובץ {n}')
    if n.startswith('tools/'): continue
    for k, p in PERSONAL.items():
        L = [i for i, l in enumerate(s.split('\n'), 1) if len(l) < 20000 and re.search(p, l)]
        if L: (bad if k == 'מדידת גוף או בריאות' and n.endswith('.md') else warn)(f'ייתכן מידע אישי ({k}) ב־{n}, שורות {", ".join(map(str, L[:8]))}')
if o.history:
    h = clean(git('log', '--all', '-p', '--no-color').stdout)
    for k, p in {**SECRET, 'מייל': PERSONAL['מייל'], 'טלפון': PERSONAL['טלפון']}.items():
        n = len(set(re.findall(p, h)));  k in SECRET and n and bad(f'{k} בהיסטוריה'); k not in SECRET and n and warn(f'{k} בהיסטוריה: {n} ערכים שונים')
# ---------- קוד שלא נטען ----------
if shutil.which('node'):
    with tempfile.TemporaryDirectory() as t:
        for n, s in T.items():
            if n.endswith(('.js', '.mjs')):
                f = pathlib.Path(t) / 'x.mjs'; f.write_text(s, 'utf8'); r = subprocess.run(['node', '--check', str(f)], capture_output=True, text=True)
                if r.returncode: e = [l for l in r.stderr.split('\n') if 'Error' in l]; bad(f'הקובץ {n} לא ייטען: {e[0] if e else "שגיאת תחביר"}')
for n, s in T.items():   # ייבוא של שם שלא קיים בקובץ השני
    if not n.endswith('.js'): continue
    for names, src in re.findall(r"import\s*(?:\w+\s*,\s*)?\{([^}]*)\}\s*from\s*['\"](\.[^'\"]+)['\"]", s):
        t = str((R / n).parent.joinpath(src).resolve().relative_to(R)) if (R / n).parent.joinpath(src).resolve().is_relative_to(R) else None
        if t not in T: (R / (t or '-')).exists() or bad(f'{n} מייבא קובץ שלא קיים: {src}'); continue
        if 'export *' in T[t]: continue
        for x in names.split(','):
            x = x.split(' as ')[0].strip()
            if x and not re.search(rf'export\s+(?:async\s+)?(?:function\*?|const|let|var|class)\s+{re.escape(x)}(?![\w$])|export\s*(?:const|let|var)\s[^;]*\b{re.escape(x)}\s*=|export\s*\{{[^}}]*\b{re.escape(x)}\b', T[t]): bad(f'{n} מייבא את {x}, אבל הוא לא קיים ב־{src}')
# ---------- מטמון וגרסה ----------
sw = next((n for n in T if n.endswith('sw.js')), None)
if not sw: warn('אין קובץ שירות: האפליקציה לא תיפתח בלי רשת')
else:
    s = T[sw]; V = lambda t: (re.search(r"(?:const|let|var)\s+(?:V|CACHE|VERSION)\s*=\s*['\"]([^'\"]+)", t or '') or [None, None])[1]; v = V(s)
    d = str(pathlib.Path(sw).parent); shell = [x for x in re.findall(r"['\"]([^'\"\s]+)['\"]", (re.search(r'SHELL\s*=\s*\[([^\]]*)\]', s) or ['', ''])[1])]
    for x in shell:
        if x != './' and not (R / d / x).exists(): bad(f'קובץ השירות מחפש קובץ שלא קיים: {x} (ההתקנה תיכשל וכולם יישארו בגרסה הישנה)')
    if shell:
        for n in T:
            if n.endswith(('.js', '.css')) and n != sw and not n.startswith('supabase') and n not in shell: warn(f'{n} לא ברשימת הקבצים של קובץ השירות, ולכן יהיה חסר בלי רשת')
    k = re.search(r'caches\s*\.keys\(\).*?caches\.delete', s, re.S)
    if k and 'startsWith' not in k[0]: bad('קובץ השירות מוחק מטמון של אפליקציות אחרות באותו אתר (חסר סינון לפי שם)')
    if '.put(' in s and not re.search(r'\br(?:es)?\.ok|\.ok\b', s): warn('קובץ השירות שומר גם תשובות שגיאה')
    old = git('show', f'{o.base}:{sw}').stdout; ch = [x for x in git('diff', '--name-only', o.base).stdout.split() + git('ls-files', '-o', '--exclude-standard').stdout.split() if not x.endswith('.md') and not x.startswith(('supabase/', 'tools/'))]
    if old and ch and V(old) == v: bad(f'{len(ch)} קבצים השתנו אבל גרסת המטמון נשארה {v}. הטלפון יישאר בגרסה הישנה')
# ---------- עיצוב ----------
css = {n: re.sub(r'/\*.*?\*/', '', s, flags=re.S) for n, s in T.items() if n.endswith('.css')}
base = {}
for n in css:
    r = git('show', f'{o.base}:{n}').stdout; base[n] = set(re.findall(r'\.(-?[A-Za-z_][\w-]*)', re.sub(r'/\*.*?\*/', '', r, flags=re.S)))
allold = set().union(*base.values()) if base else set()
diff = git('diff', '-U0', o.base, '--', *css).stdout if css else ''
for c in sorted(set(re.findall(r'^\+\s*\.(-?[A-Za-z_][\w-]*)\s*[{,]', diff, re.M)) & allold):
    if not re.search(rf'^-\s*\.{re.escape(c)}\s*[{{,]', diff, re.M): bad(f'שם העיצוב החדש "{c}" כבר תפוס. הוא ידרוס רכיב קיים')
for n, s in css.items():
    top = re.sub(r'@[\w-]+[^{;]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}', '', s); seen = {}
    for c in re.findall(r'(?:^|\})\s*\.([\w-]+)\s*\{', top): seen[c] = seen.get(c, 0) + 1
    d = [c for c, k in seen.items() if k > 1]; d and warn(f'הוגדרו פעמיים ב־{n}: {", ".join(d[:12])}')
# ---------- צד לקוח ----------
H = '\n'.join(s for n, s in T.items() if n.endswith('.html')); JS = '\n'.join(s for n, s in T.items() if n.endswith(('.js', '.html')) and not n.startswith('supabase'))
if 'Content-Security-Policy' not in H: bad('אין מדיניות אבטחה בדף הראשי')
for u in sorted(set(re.findall(r"(?:from|import\(|src=)\s*['\"](https://[^'\"]+)", JS))): warn(f'קוד נטען מאתר חיצוני: {u}')
if 'fonts.googleapis.com' in H: warn('הגופנים נטענים מגוגל ולא מהאפליקציה: לא יופיעו בפתיחה ראשונה בלי רשת')
if not re.search(r'top\s*!==?\s*(?:window\.)?self', JS): warn('אין חסימת הטמעה באתר זר')
if '__pwn' in JS or 'debugger;' in JS: bad('נשאר קוד בדיקה')
if re.search(r'mode:\s*[\'"]demo', T.get('js/config.js', '')): warn('האפליקציה עדיין במצב הדגמה')
if 'הערכים כאן ניטרליים בכוונה' in ''.join(T[n] for n in css): warn('העיצוב הוא עדיין השלד הניטרלי')
m = T.get('CLAUDE.md'); 
if not m: warn('אין קובץ המשכיות')
elif len(m.encode()) > 20000: warn(f'קובץ ההמשכיות גדול ({len(m.encode())//1024} קילובייט). כל שיחה קוראת אותו. כדאי להעביר היסטוריה לקובץ נפרד')
if re.search(r'functions/v1/|/rpc/|/rest/v1/|createClient', JS) and not any(n.startswith('supabase') for n in T): warn('האפליקציה משתמשת בשרת, אבל קוד השרת לא שמור במאגר')
for k in ('✗', '•'):
    for x in dict.fromkeys(out[k]): print(k, x)
print(f'סיכום: {len(set(out["✗"]))} לתיקון לפני העלאה, {len(set(out["•"]))} לתשומת לב'); sys.exit(1 if out['✗'] else 0)
