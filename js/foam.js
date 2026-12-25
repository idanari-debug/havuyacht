// קצף: אותיות שהשובל של היאכטה כותב על המים, וגל ששוטף אותן. שכבה שקופה מעל הים (js/sea.js) ומתחת לסירה.
// front: עד איפה כבר הגיע הירכתיים (מהמסך התחתון ולמעלה). מה שעברו עליו מתחיל כשובל סוער ונרגע לאותיות. wave: קו הגל, מה שמתחתיו מכוסה. gone: התפוגגות
const V = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const F = `precision highp float;uniform sampler2D m;uniform vec2 r;uniform float t,dpr,front,wave,gone,dim,mid,wide,cam;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
float cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=vec2(h(i+g),h(i+g+7.7));o=.5+.38*sin(t*.55+6.283*o);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
void main(){vec2 u=vec2(gl_FragCoord.x,r.y*dpr-gl_FragCoord.y)/dpr;u+=vec2(cam*.158,cam);if(wave>u.y+90.&&u.y<front-40.){gl_FragColor=vec4(0.);return;}vec2 I=1./r;float far=texture2D(m,u*I).b;if(far<.004&&wave>u.y+90.&&(abs(u.x-mid)>wide+34.||u.y-front>900.)){gl_FragColor=vec4(0.);return;}vec2 q=u+(vec2(fb(u*.03+t*.11),fb(u*.03+9.-t*.1))-.5)*6.+(vec2(fb(u*.16+3.),fb(u*.16+31.))-.5)*5.;
 vec3 k=texture2D(m,q*I).rgb;float c1=cell(u/9.+(q-u)*.1),c2=cell(u/4.3+4.),lace=smoothstep(.02,.3,cell(u/15.+(q-u)*.16)),big=fb(u*.045+vec2(0.,t*.12));
 float age=(u.y-front)/330.+(fb(u*.02)-.5)*.22,on=smoothstep(.05,.62,age);
 // גוף הקצף: שפה פרומה, ובפנים בועות וחורים קטנים שדרכם רואים מים. האור מגיע משמאל למעלה ונותן נפח
 float ed=fb(u*.21+t*.05)-.5,body=smoothstep(.30,.66,k.g+ed*.38+(c2-.3)*.10),deep=smoothstep(.55,.98,k.g);
 float hole=smoothstep(.40,.78,c1)*smoothstep(.40,.66,fb(u*.075+7.))*.42+smoothstep(.45,.8,c2)*.16;
 float L=texture2D(m,(q+vec2(5.,5.))*I).b-texture2D(m,(q-vec2(5.,5.))*I).b,l2=texture2D(m,(q+vec2(2.,2.))*I).g-texture2D(m,(q-vec2(2.,2.))*I).g;
 float spk=smoothstep(.30,.05,cell(u/7.+vec2(3.))*1.2)*smoothstep(.46,.72,fb(u*.09+vec2(t*.05,2.))),fr=smoothstep(.10,.75,k.b)*(1.-body)*(smoothstep(.40,.74,fb(u*.17+9.)+.20*k.b)*.62+spk*.45);
 float a=(body*(1.-hole*(.45+.55*deep))+fr)*on;
 float x=abs(u.x-mid-(big-.5)*30.),churn=(1.-smoothstep(wide*.45,wide,x+(fb(u*.05)-.5)*40.))*smoothstep(-.05,.05,age)*exp(-max(age,0.)*2.7);
 churn*=smoothstep(.30,.72,fb(vec2(u.x*.07,u.y*.03-t*.6))+.32*(1.-lace)+.26*exp(-max(age,0.)*5.));a=max(a,churn*.95);
 float bed=smoothstep(0.,.8,k.b)*on,lift=texture2D(m,(q+vec2(8.,-10.))*I).b*on;
 float g=gone*1.5,eat=smoothstep(g-.45,g,fb(u*.028)*.75+k.g*.35);a*=mix(1.,eat,step(.001,gone));bed*=1.-smoothstep(0.,.8,gone);lift*=1.-smoothstep(0.,.8,gone);
 vec3 c=vec3(.0,.17,.24);float A=clamp(bed*.26+lift*.36,0.,.52);vec3 P=c*A;
 float at=clamp(bed*.24*(1.-a),0.,1.);P=P*(1.-at)+vec3(.45,.93,.92)*at*dim;A=A+at*(1.-A);
 float lit=clamp(.80+L*.42+l2*.36+(c1-.25)*.16+(fb(u*.11+t*.04)-.5)*.42,0.,1.);vec3 w=mix(vec3(.66,.89,.93),vec3(1.),smoothstep(.36,.84,lit))*mix(vec3(.55,.75,.95),vec3(1.),dim);P=P*(1.-a)+w*a;A=A+a*(1.-A);
 if(wave<r.y+60.){float e=wave+sin(u.x*.013+t*.9)*13.+sin(u.x*.031-t*1.3)*6.+(fb(vec2(u.x*.03,t*.5))-.5)*34.,s=u.y-e;float sh=smoothstep(-1.,2.,s);vec3 W=mix(vec3(.62,.95,.93),vec3(.05,.50,.60),smoothstep(0.,190.,s))*mix(.75,1.,dim);
  float crest=exp(-max(s,0.)/20.)*sh;vec2 vv=vec2(u.x,u.y-wave*.9),ww=(vec2(fb(vv*.02+t*.1),fb(vv*.02+5.))-.5)*46.;float web=smoothstep(.34,.0,cell((vv+ww)/vec2(30.,22.)))*smoothstep(.36,.64,fb(vv*.022+ww*.01))*exp(-max(s,0.)/120.)*sh,wa=sh*mix(.90,.985,smoothstep(0.,60.,s));P=P*(1.-wa)+W*wa;A=A*(1.-wa)+wa;
  float f=clamp(crest*(.7+.5*lace)+web*.85,0.,1.);P=P*(1.-f)+vec3(1.)*dim*f;A=A+f*(1.-A);float sd=smoothstep(26.,0.,-s)*(1.-sh)*.22;P*=1.-sd;A=A+sd*(1.-A);}
 gl_FragColor=vec4(P,A);}`;
// הטקסט מצויר פעם אחת לתמונה קטנה עם שלוש דרגות טשטוש, וממנה הקצף נבנה. שורות: { t, size, x, y }
export function mask(lines, w, h) {
  const k = 1.5, mk = () => { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); return c; }, base = mk(), b = base.getContext('2d'); b.scale(k, k); b.fillStyle = b.strokeStyle = '#fff'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.lineJoin = 'round'; b.direction = 'rtl';
  for (const l of lines) { b.font = `800 ${l.size}px assistant, system-ui, sans-serif`; b.direction = /[א-ת]/.test(l.t) ? 'rtl' : 'ltr'; b.lineWidth = l.size * .05; b.strokeText(l.t, l.x, l.y); b.fillText(l.t, l.x, l.y); }
  // מטשטשים בהקטנה והגדלה: עובד בכל אייפון, גם בלי filter על קנבס
  const soft = px => { const s = document.createElement('canvas'), f = 1 / Math.max(1, px * k / 1.4); s.width = Math.max(2, base.width * f | 0); s.height = Math.max(2, base.height * f | 0); const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(base, 0, 0, s.width, s.height); const o = mk(), y = o.getContext('2d'); y.imageSmoothingEnabled = true; y.imageSmoothingQuality = 'high'; const d = px * k * .5; y.globalAlpha = 1; for (let i = 0; i < 6; i++) { y.globalAlpha = 1 / (i + 1); y.drawImage(s, Math.cos(i * 1.047) * d, Math.sin(i * 1.047) * d, o.width, o.height); } return o.getContext('2d').getImageData(0, 0, o.width, o.height).data; };
  const A = soft(1.5), B = soft(13), out = new Uint8Array(base.width * base.height * 4); for (let i = 0; i < out.length; i += 4) { out[i] = out[i + 1] = A[i + 3]; out[i + 2] = Math.min(255, B[i + 3] * 1.5); out[i + 3] = 255; } return { data: out, w: base.width, h: base.height };
}
export function foam(c, w, h, { dim = 1 } = {}) {
  let s = Math.min(1.35, devicePixelRatio || 1); c.width = Math.round(w * s); c.height = Math.round(h * s); c.style.width = w + 'px'; c.style.height = h + 'px';
  const g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) return null;
  try {
    const mk = (t, x) => { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; }, p = g.createProgram(); g.attachShader(p, mk(g.VERTEX_SHADER, V)); g.attachShader(p, mk(g.FRAGMENT_SHADER, F)); g.linkProgram(p); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0); g.viewport(0, 0, c.width, c.height);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
    const U = n => g.getUniformLocation(p, n), u = Object.fromEntries(['r', 't', 'dpr', 'front', 'wave', 'gone', 'dim', 'mid', 'wide', 'cam'].map(n => [n, U(n)])), t0 = performance.now(); 
    const o = { front: h * 1.3, wave: 1e4, gone: 0, mid: w / 2, wide: 74, cam: 0, write(m) { g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, m.w, m.h, 0, g.RGBA, g.UNSIGNED_BYTE, m.data); }, stop() { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); c.remove(); } };
    o.draw = () => { g.uniform2f(u.r, w, h); g.uniform1f(u.t, (performance.now() - t0) / 1000); g.uniform1f(u.dpr, s); for (const k of ['front', 'wave', 'gone', 'mid', 'wide', 'cam']) g.uniform1f(u[k], o[k]); g.uniform1f(u.dim, dim); g.drawArrays(g.TRIANGLES, 0, 3); };
    o.res = q => { s = q; c.width = Math.round(w * s); c.height = Math.round(h * s); g.viewport(0, 0, c.width, c.height); }; return o;
  } catch (e) { console.warn('foam', e); return null; }
}
// שובר טקסט לשורות ובוחר גודל: כמה שיותר גדול, עד ארבע שורות
export function lay(text, w, h, cx, cy, max = 96) {
  const x = document.createElement('canvas').getContext('2d'), W = String(text).trim().split(/\s+/); let best = null;
  for (let size = max; size >= 24; size -= 2) { x.font = `800 ${size}px assistant, system-ui, sans-serif`; const L = []; let cur = ''; for (const k of W) { const n = cur ? cur + ' ' + k : k; if (cur && x.measureText(n).width > w) { L.push(cur); cur = k; } else cur = n; } L.push(cur); const wide = Math.max(...L.map(l => x.measureText(l).width)); if (wide <= w && L.length * size * 1.02 <= h && L.length <= 4) { best = [L, size]; break; } }
  const [L, size] = best || [[text], 24], lh = size * 1.02; return L.map((t, i) => ({ t, size, x: cx, y: cy + (i - (L.length - 1) / 2) * lh }));
}
