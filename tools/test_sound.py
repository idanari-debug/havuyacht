"""הצליל בנגיעה, גם אחרי יציאה וחזרה שבה מנוע הצליל נתקע כמו באייפון: python3 tools/test_sound.py [קובץ צליל אחר להשוואה]"""
import sys;sys.path.insert(0,'tools');import check_app as C,shutil,tempfile
from playwright.sync_api import sync_playwright
T=tempfile.mkdtemp()+'/a';shutil.copytree('.',T,ignore=shutil.ignore_patterns('.git'));bad=[]
if len(sys.argv)>1:shutil.copy(sys.argv[1],T+'/js/sound.js')
open(T+'/s.html','w').write('<!doctype html><body style="height:600px"><script type="module" src="s.js"></script>')
open(T+'/s.js','w').write("import * as s from './js/sound.js';s.setup({on:true,hush:()=>false,keep:()=>{}});addEventListener('click',()=>s.S.plop());window.ok=1")
# המונה סופר רק צלילים שבאמת יוצאים: מנוע פעיל שהשעון שלו זז
P="""window.n=0;const A=AudioContext;window.dead=new Set();for(const K of [OscillatorNode,AudioBufferSourceNode]){const f=K.prototype.start;K.prototype.start=function(...a){if(!dead.has(this.context)&&this.context.state==='running')n++;return f.apply(this,a)}}
window.all=[];window.AudioContext=class extends A{constructor(...a){super(...a);all.push(this)}get state(){return dead.has(this)?mode:super.state}get currentTime(){return dead.has(this)?1:super.currentTime}resume(){return dead.has(this)?(mode==='running'?Promise.resolve():new Promise(()=>{})):super.resume()}};
let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid});window.vis=h=>{hid=h;document.dispatchEvent(new Event('visibilitychange'))};window.mode='running'"""
def ok(x,m):
    print('✓' if x else '✗',m)
    if not x:bad.append(m)
with sync_playwright() as p:
    b=p.chromium.launch();sv,u=C.serve(T);er=[]
    def new():
        c=b.new_context(viewport={'width':390,'height':700},has_touch=True,is_mobile=True,service_workers='block');g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.add_init_script(P);g.goto(u+'s.html');g.wait_for_function('window.ok');return g
    def tap(g):n=g.evaluate('n');g.touchscreen.tap(100,300);g.wait_for_timeout(450);return g.evaluate('n')-n
    g=new();ok(tap(g)==3,'הנגיעה הראשונה נשמעת');ok(tap(g)==3,'וגם הבאה')
    g.evaluate('vis(true)');g.wait_for_timeout(200);g.evaluate('vis(false)');ok(tap(g)==3,'יציאה וחזרה רגילה')
    for m in('running','interrupted'):
        g=new();tap(g);g.evaluate(f"mode='{m}';vis(true);all.forEach(c=>dead.add(c));vis(false)");ok(tap(g)==3,f'המנוע נתקע בזמן שהאפליקציה ברקע ({m}): הנגיעה הראשונה בחזרה נשמעת')
        g=new();tap(g);g.wait_for_timeout(1400);g.evaluate(f"mode='{m}';all.forEach(c=>dead.add(c))");tap(g);g.wait_for_timeout(1400);ok(tap(g)==3,f'נתקע בלי יציאה ({m}): מתאושש בנגיעה הבאה')
    g=new();[tap(g) for _ in range(12)];ok(g.evaluate('all.length')==1,'בשימוש רגיל נפתח מנוע אחד בלבד');ok(not er,'בלי שגיאות '+str(er[:2]));b.close()
print('נכשל' if bad else 'עבר');sys.exit(1 if bad else 0)
