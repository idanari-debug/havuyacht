#!/usr/bin/env python3
"""הדגמת ההשקה בקובץ אחד, על הקוד האמיתי: python3 tools/launch_demo.py יעד.html"""
import sys,shutil,tempfile,pathlib,subprocess,json,re
D=pathlib.Path(__file__).resolve().parent.parent;T=pathlib.Path(tempfile.mkdtemp())/'a';shutil.copytree(D,T,ignore=shutil.ignore_patterns('.git'))
a=(T/'js/api-demo.js').read_text('utf8')
i=a.index('function seed(name) {');j=a.index('const load = () =>')
a=a[:i]+'''const CREW = [['תומר', 0, 2], ['נועה', 1, 3], ['גיא', 0, 5], ['מאיה', 1, 1], ['רוני', 1, 4], ['איתי', 0, 6], ['ליאור', 0, 1], ['שירה', 1, 2]];
function seed(name) { const s = { in: true, docs: {}, members: [{ id: 'm0', name }] }, st = window.__launch.start; for (let i = 0; i < st; i++) board1(s, i); if (window.__launch.me) doc(s, 'm0', { g: 0, cut: 1, hair: 1, wear: 2 }); return s; }
const doc = (s, id, look) => { const k = '00000000-0000-4000-8000-0000000000' + (10 + +id.slice(1)); s.docs[k] = { id: k, body: { type: 'me', by: id, at: new Date().toISOString(), look }, updated_at: new Date().toISOString(), deleted_at: null }; };
const board1 = (s, i) => { const [n, g, w] = CREW[i], id = 'm' + (i + 1); s.members = [...s.members, { id, name: n }]; doc(s, id, { g, cut: (i * 3) % 6, hair: i % 5, wear: w, suit: i % 6, mood: i % 3, eyes: i % 4 === 1 ? 1 : 0, hat: 0, hold: 0 }); };
window.__sim = { next() { const s = read(), i = s.members.length - 1; if (i >= CREW.length) return false; board1(s, i); write(s); load(); return true; } };
'''+a[j:]
a=a.replace("const hasSession = () => !!read().in;","const hasSession = () => { if (window.__launch.me && !read().in) { write(seed('ארי קיד')); load(); } return !!read().in; };").replace("try { mem = JSON.parse(localStorage.getItem(K)); } catch (e) {}","").replace("try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {}","")
(T/'js/api-demo.js').write_text(a,'utf8')
p=(T/'js/push.js').read_text('utf8');names=set(re.findall(r'export (?:async )?(?:function|const|let) (\w+)',p))
stub={'state':"() => window.__p || 'ask'",'on':"async () => { await new Promise(r => setTimeout(r, 700)); window.__p = 'on'; return true; }",'given':"() => false",'keep':"async () => {}",'onOpen':"() => {}",'took':"() => ''"}
(T/'js/push.js').write_text("export let wanted = '';\n"+'\n'.join(f"export const {n} = {stub.get(n,'async () => {}')};" for n in names if n!='wanted'),'utf8')
s=(T/'js/app.js').read_text('utf8');s=s.replace("ask = !DEMO && /ask","ask = /ask");(T/'js/app.js').write_text(s,'utf8')
b=(T/'tools/bundle.py').read_text('utf8').replace("'gate.css')","'gate.css','launch.css')").replace("window.__one=1;","window.__one=1;window.__launch=parent.__L||{at:Date.now()+36e5,start:4,me:1};");(T/'tools/bundle.py').write_text(b,'utf8')
# תמונות שהקוד מבקש לפי כתובת
import base64;ic='data:image/png;base64,'+base64.b64encode((D/'icons/icon-180.png').read_bytes()).decode()
subprocess.run([sys.executable,str(T/'tools/bundle.py'),str(T/'o.html')],check=True);app=(T/'o.html').read_text('utf8').replace('icons/icon-180.png',ic).replace('icons/icon-192.png',ic)
outer=(D/'tools/launch_demo.html').read_text('utf8');pathlib.Path(sys.argv[1]).write_text(outer.replace('/*APP*/',json.dumps(app).replace('</','<\\/')),'utf8')
