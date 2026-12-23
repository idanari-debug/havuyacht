// שליחת התראות: הצפנה שנפתחת בצד השני כמו בטלפון, חתימה תקפה, טלפון שנמחק, ותקלה זמנית. node --experimental-strip-types tools/test_push.mjs
import { handle, newKeys } from '../supabase/functions/havuyacht-push/index.ts';
import crypto from 'node:crypto';
const bad = [], ok = (x, m) => { console.log(x ? '✓' : '✗', m); if (!x) bad.push(m); }, b = x => Buffer.from(x, 'base64url');
const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto.randomBytes(16), sub = n => ({ endpoint: 'https://web.push.apple.com/' + n, p256dh: ua.getPublicKey('base64url'), auth: auth.toString('base64url') });
function open(body) {   // צד הטלפון, בספרייה אחרת מזו שהצפינה
  const salt = body.subarray(0, 16), n = body[20], as = body.subarray(21, 21 + n), ct = body.subarray(21 + n), h = (i, s, f, l) => Buffer.from(crypto.hkdfSync('sha256', i, s, f, l));
  const ikm = h(ua.computeSecret(as), auth, Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), as]), 32), d = crypto.createDecipheriv('aes-128-gcm', h(ikm, salt, 'Content-Encoding: aes128gcm\0', 16), h(ikm, salt, 'Content-Encoding: nonce\0', 12));
  d.setAuthTag(ct.subarray(-16)); const t = Buffer.concat([d.update(ct.subarray(0, -16)), d.final()]); return JSON.parse(t.subarray(0, t.lastIndexOf(2)).toString());
}
let keys = null, queue = [], calls = [], got = [];
globalThis.fetch = async (u, o) => {
  if (String(u).includes('/rpc/')) { const { a, b: x } = JSON.parse(o.body); calls.push([a, x]); if (a === 'key') { if (x.pub) keys = x; return Response.json(keys); } if (a === 'take') return Response.json(queue.splice(0)); return Response.json({ ok: true }); }
  got.push([String(u), o]); return new Response(null, { status: +String(u).split('/').pop() });
};
const run = a => handle(new Request('https://x/', { method: 'POST', body: JSON.stringify({ a }) }), 'https://db', 's'), did = a => calls.filter(c => c[0] === a).map(c => c[1]);
const k = await (await run('key')).json(); ok(b(k.pub).length === 65 && Object.keys(k).length === 1, 'המפתח הציבורי יוצא, והפרטי לא');
queue = [{ ns: [1], title: 'הוצאה חדשה: דלק', body: '300 ₪', url: 'abc', tag: 'n1', subs: [sub(201)] }, { ns: [2], title: 'א', body: '', url: 'home', tag: 'n2', subs: [sub(410)] }, { ns: [3], title: 'ב', body: '', url: 'home', tag: 'n3', subs: [sub(500)] }, { ns: [4], title: 'ג', body: '', url: 'home', tag: 'n4', subs: [sub(201), sub(503)] }];
const r = await (await run('run')).json(), m = got.filter(g => g[0].endsWith('201')).map(g => open(Buffer.from(g[1].body))).find(x => x.tag === 'n1') || {}; ok(m.title === 'הוצאה חדשה: דלק' && m.url === 'abc', 'הטלפון פותח את ההצפנה וקורא עברית');
const [, jwt, pub] = got[0][1].headers.Authorization.match(/^vapid t=(.+), k=(.+)$/), [h, p, s] = jwt.split('.'), c = JSON.parse(b(p)); ok(crypto.verify('sha256', Buffer.from(h + '.' + p), { key: crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b(pub).subarray(1, 33).toString('base64url'), y: b(pub).subarray(33).toString('base64url') } }), dsaEncoding: 'ieee-p1363' }, b(s)), 'החתימה תקפה');
ok(c.aud === 'https://web.push.apple.com' && c.exp - Date.now() / 1000 < 86400 && !/@/.test(c.sub), 'הכתובת והתוקף כמו שאפל דורשת, בלי מייל');
ok(r.sent === 2 && did('gone').length === 1 && did('later').map(x => x.ns[0]).join() === '3' && did('done').map(x => x.ns[0]).sort().join() === '1,2,4', 'טלפון שנמחק יורד, תקלה זמנית נשלחת שוב, ומה שהגיע לא נשלח פעמיים');
ok((await run('take')).status === 400 && (await handle(new Request('https://x/'), 'https://db', 's')).status === 405, 'בקשות אחרות נדחות');
console.log(bad.length ? 'נכשל' : 'עבר'); process.exit(bad.length ? 1 : 0);
