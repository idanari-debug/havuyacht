// המים: תוכנית גרפית קטנה שמציירת מפרץ רדוד, רשת אור על החול, וצל הסירה על הקרקעית. האור נקבע לפי השעה.
const V = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const F = `precision highp float;uniform vec2 r;uniform float t,dpr,cau,spec,led,warm;uniform vec3 sand,deep,grass,sun;uniform vec2 sh;uniform float shA,hullOn,fh,rise,foam,slide,rot;uniform vec2 piv;uniform vec2 flow;uniform vec4 rp[4];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
float web(vec2 uv,float t){vec2 p=mod(uv*6.28318,6.28318)-250.,i=p;float c=1.;for(int n=0;n<5;n++){float q=t*(1.-3.5/float(n+1));i=p+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));c+=1./length(vec2(p.x/(sin(i.x+q)/.005),p.y/(cos(i.y+q)/.005)));}c/=5.;c=1.17-pow(c,1.4);return clamp(pow(abs(c),8.),0.,1.);}
float glit(vec2 u,float t,vec2 g){vec2 q=u/g;q.x+=.5*floor(mod(q.y,2.));vec2 i=floor(q),f=fract(q)-.5;float a=h(i),b=h(i+4.7);f-=vec2(a-.5,b-.5)*.5;float tw=pow(max(0.,sin(t*(.7+a)+b*6.283)),8.);return tw*step(.55,h(i+1.3))*exp(-(f.x*f.x*26.+f.y*f.y*120.));}
float hull(vec2 q,float soft){float y=q.y,w;if(y<-52.)w=75.*sqrt(max(0.,1.-pow(clamp((-52.-y)/200.,0.,1.),1.55)));else w=75.+7.*sin(clamp((y+52.)/290.,0.,1.)*3.14)-2.*smoothstep(120.,240.,y);float d=max(abs(q.x)-w,max(y-241.,-252.-y));return 1.-smoothstep(-soft,soft,d);}
vec2 loc(vec2 u){vec2 q=u-vec2(196.+rise*.158+slide,300.+rise);float a=.15708,c=cos(a),s=sin(a);return vec2(c*q.x-s*q.y,s*q.x+c*q.y);}
void main(){vec2 u=vec2(gl_FragCoord.x,fh*dpr-gl_FragCoord.y)/dpr;if(rot!=0.){u-=piv;float cr=cos(rot),sr=sin(rot);u=vec2(cr*u.x+sr*u.y,cr*u.y-sr*u.x)+piv;}u=(u-vec2(r.x*.5,0.))*(580./r.y)+vec2(195.,0.);float rg=0.;vec2 rd=vec2(0.);for(int i=0;i<4;i++){if(rp[i].w>0.){vec2 k=u-rp[i].xy;float l=length(k)+.001,x=l-rp[i].z*118.,e=exp(-x*x/620.)*exp(-rp[i].z*1.55)*rp[i].w*smoothstep(0.,.08,rp[i].z);float q=sin(x*.21);rg+=e*q;rd+=k/l*e*q;}}vec2 s0=u;u+=rd*7.;vec2 g0=u;u-=flow;
 vec2 w=vec2(fb(u*.012+t*.05),fb(u*.012+7.-t*.045))-.5;vec2 b=u+w*26.;
 float d=fb(b*.0052+3.1),g=smoothstep(.5,.66,fb(b*.0088+vec2(11.,2.))+.10*(fb(b*.06)-.5));
 float depth=clamp(.14+g0.y/1500.+(d-.45)*1.25,0.,1.);
 vec3 c=mix(sand,deep,smoothstep(0.,1.,depth));c=mix(c,grass,g*.72);
 float a1=web(b/205.,t*.42+23.),a2=web(b.yx/131.+.37,t*.5+41.);float ca=a1*.85+a2*.4;ca*=.35+1.2*fb(u*.010-t*.03);
 float s=hullOn*hull(loc(b+flow-sh),9.)*shA;
 c+=sun*ca*cau*(1.-s)*(1.-g*.45);
 c=mix(c,deep*.42,s*.8);
 vec2 q=loc(g0+w*7.);float e=hull(q,4.),rim=hull(q/1.07,7.)-e;rim=max(rim,0.)*hullOn;c+=vec3(1.)*rim*.26*(.5+.7*n(u*.09+t*.5))*(.25+.75*cau);
 if(foam>0.){vec2 f=loc(g0+w*20.);float ay=f.y+246.,tr=n(vec2(f.x*.085,(f.y-flow.y)*.03))*.6+n(vec2(f.x*.2,(f.y-flow.y)*.085))*.55;
  float st=smoothstep(228.,262.,f.y)*exp(-max(f.y-250.,0.)/330.)*(1.-smoothstep(30.+(f.y-240.)*.06,66.+(f.y-240.)*.17,abs(f.x)));
  float arm=smoothstep(6.,60.,ay)*exp(-ay/430.)*exp(-pow((abs(f.x)-(20.+ay*.34+34.*smoothstep(0.,190.,ay)))/(9.+ay*.055),2.));
  c=mix(c,vec3(.93,.99,1.),clamp((st*smoothstep(.36,.86,tr)*1.05+arm*smoothstep(.3,.9,tr)*.95)*foam,0.,.86)*(.45+.55*clamp(cau*4.,0.,1.)));}
 c+=(vec3(.55)+sun*.45)*rg*.2*(.35+.65*clamp(cau*3.5,0.,1.));
 vec2 z=g0-vec2(400.,-60.);float ray=z.x*.42+z.y*.9,off=(z.x*.9-z.y*.42);float path=exp(-pow((off+105.+w.x*60.)/(60.+ray*.34),2.))*smoothstep(900.,60.,ray);
 vec3 dusk=mix(c,vec3(.98,.55,.36),.34*smoothstep(620.,0.,length(z)));c=mix(c,dusk,warm);
 float sw=fb(vec2(u.x*.013+w.y*2.,u.y*.045-t*.05)),fine=fb(vec2(u.x*.03-t*.03,u.y*.13+t*.05));
 float gold=warm*clamp(path*(.20+.62*smoothstep(.42,.66,fb(vec2(u.x*.017+w.x*2.+t*.02,u.y*.105-t*.07)))+.42*smoothstep(.52,.74,fine)),0.,.94);c=mix(c,sun,gold);
 c+=(sw-.47)*.10*(1.-.4*warm);
 c+=sun*(glit(u,t,vec2(30.,13.))+.7*glit(u+91.,t*1.2,vec2(21.,9.)))*spec*(.35+warm*path*1.6);
 vec2 lq=(q-vec2(0.,215.))/vec2(130.,110.);c+=vec3(.05,.75,.72)*led*exp(-dot(lq,lq)*1.6)*(.75+.5*ca);
 gl_FragColor=vec4(c,1.);}`;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
// עשרה מספרים לכל שעה. בין מפתח למפתח הכל זורם
const K = {
  night: { warm: 0, sand: '#0F3E5A', deep: '#071F39', grass: '#06192E', sun: '#A8CBE8', cau: 0.09, spec: 0.4, led: .55, sh: [-10, 16], shA: .5, b: .6, s: .85, se: 0, h: 0, glow: 1 },
  dawn: { warm: 0.35, sand: '#6DB6BE', deep: '#2B7893', grass: '#27627A', sun: '#FFE2CC', cau: 0.16, spec: 0.5, led: .12, sh: [-58, 40], shA: .6, b: .93, s: .92, se: .12, h: -4, glow: .25 },
  day: { warm: 0, sand: '#62D0CB', deep: '#0C93B0', grass: '#0E6F8A', sun: '#FFFFF0', cau: 0.36, spec: 0.5, led: 0, sh: [-30, 40], shA: .78, b: 1, s: 1, se: 0, h: 0, glow: 0 },
  gold: { warm: 1, sand: '#3E9CA8', deep: '#0F5A7E', grass: '#114B6A', sun: '#FFB46E', cau: 0.1, spec: 0.75, led: 0, sh: [-62, 40], shA: .5, b: .96, s: 1.1, se: .16, h: -8, glow: .2 },
  dusk: { warm: 0.7, sand: '#3C6480', deep: '#1A3E62', grass: '#18304E', sun: '#FF9A86', cau: 0.08, spec: 0.6, led: .3, sh: [-40, 24], shA: .5, b: .74, s: .95, se: .16, h: -6, glow: .75 }
};
const mixK = (a, b, t) => { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => v + (b[k][i] - v) * t) : a[k] + (b[k] - a[k]) * t; return o; };
for (const k in K) for (const c of ['sand', 'deep', 'grass', 'sun']) K[k][c] = hex(K[k][c]);
// זריחה ושקיעה לפי העונה, כדי שבדצמבר החושך ירד מוקדם וביוני מאוחר
export function light(d = new Date()) {
  const doy = (d - new Date(d.getFullYear(), 0, 1)) / 864e5, c = Math.cos((doy - 172) / 365 * 6.283), T = d.getTimezoneOffset ? 0 : 0, up = 6.1 - .5 * c + T, dn = 18.2 + 1.6 * c, h = d.getHours() + d.getMinutes() / 60;
  const P = [[0, 'night'], [up - .8, 'night'], [up + .1, 'dawn'], [up + 1.6, 'day'], [dn - 1.9, 'day'], [dn - .35, 'gold'], [dn + .35, 'dusk'], [dn + 1.1, 'night'], [24, 'night']];
  let i = 0; while (i < P.length - 2 && h >= P[i + 1][0]) i++; const f = (h - P[i][0]) / (P[i + 1][0] - P[i][0]); return mixK(K[P[i][1]], K[P[i + 1][1]], f * f * (3 - 2 * f));
}
export const paint = (box, L) => { box.style.setProperty('--lit', `brightness(${L.b.toFixed(3)}) saturate(${L.s.toFixed(3)}) sepia(${L.se.toFixed(3)}) hue-rotate(${L.h.toFixed(1)}deg)`); box.style.setProperty('--glow', L.glow.toFixed(3)); };
export function sea(c, { hull = 1, at = () => new Date() } = {}) {
  const g = c.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!g) return null;
  const mk = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; };
  const p = g.createProgram(); g.attachShader(p, mk(g.VERTEX_SHADER, V)); g.attachShader(p, mk(g.FRAGMENT_SHADER, F)); g.linkProgram(p); g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
  const U = {}, u = n => U[n] ??= g.getUniformLocation(p, n), box = c.parentElement; let L = light(at()), raf = 0, last = 0, lit = performance.now(), seen = true, dead = false, base = 0, lift = 0, fl = [0, 0], fo = 0, sl = 0, ro = [0, 0, 0], held = false; const drops = []; const t0 = performance.now() - 4e4;
  const draw = now => { const w = c.clientWidth, h = c.clientHeight; if (!w) return; const s = Math.min(1.25, devicePixelRatio || 1), W = Math.round(w * s), H = Math.round(h * s); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; g.viewport(0, 0, W, H); }
    const B = base || h; g.uniform2f(u('r'), w, B); g.uniform1f(u('fh'), h); g.uniform1f(u('rise'), lift * 580 / B); g.uniform1f(u('dpr'), s); g.uniform1f(u('t'), (now - t0) / 1000); g.uniform1f(u('hullOn'), hull); g.uniform2f(u('flow'), fl[0] * 580 / B, fl[1] * 580 / B); g.uniform1f(u('foam'), fo); g.uniform1f(u('slide'), sl * 580 / B); g.uniform1f(u('rot'), ro[0]); g.uniform2f(u('piv'), ro[1], ro[2]); { const r = new Float32Array(16); drops.forEach((d, i) => { const age = (now - d.t) / 1000; r.set([(d.x - w / 2) * 580 / B + 195, d.y * 580 / B, age, age < 4 ? d.a : 0], i * 4); }); g.uniform4fv(u('rp'), r); } for (const k of ['sand', 'deep', 'grass', 'sun']) g.uniform3fv(u(k), L[k]); for (const k of ['cau', 'spec', 'led', 'shA', 'warm']) g.uniform1f(u(k), L[k]); g.uniform2fv(u('sh'), L.sh); g.drawArrays(g.TRIANGLES, 0, 3); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loop = now => { raf = 0; if (dead || !c.isConnected) return; if (now - lit > 6e4) { lit = now; L = light(at()); paint(box, L); } if (!held && now - last > 31) { last = now; draw(now); } if (seen && !document.hidden && !calm) raf = requestAnimationFrame(loop); };
  const go = () => { if (!raf && !dead) raf = requestAnimationFrame(loop); }, io = new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) go(); }); io.observe(c); document.addEventListener('visibilitychange', go);
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; c.style.opacity = 0; }); c.addEventListener('webglcontextrestored', () => { if (c.isConnected) { const n = c.cloneNode(); n.style.opacity = ''; c.replaceWith(n); api.next = sea(n, { hull, at }); } });
  paint(box, L); go();
  // בכניסה הים גבוה מהרגיל בלי לשנות את קנה המידה, והצל נע יחד עם הסירה
  const api = { frame(n) { base = n; if (!dead) draw(performance.now()); }, rise(n) { lift = n; }, slide(n) { sl = n; }, rot(r, x, y) { ro = [r, x, y]; }, drive(on) { held = on; go(); },   // slide ו־rot: המצלמה מתקרבת להגה ומתיישרת. drive: מי שמנפיש מצייר בעצמו בכל תמונה, כדי שהמים והסירה יזוזו בדיוק יחד (js/helm.js)
     flow(x, y) { fl = [x, y]; }, foam(n) { fo = n; }, drop(x, y, a = 1) { if (api.next) return api.next.drop(x, y, a); if (drops.length > 3) drops.shift(); drops.push({ x, y, a, t: performance.now() }); go(); }, wake: () => api.next ? api.next.wake() : go(), set(d) { if (api.next) return api.next.set(d); L = light(d); paint(box, L); if (!dead) draw(performance.now()); go(); }, stop() { dead = true; io.disconnect(); document.removeEventListener('visibilitychange', go); const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
  return api;
}
