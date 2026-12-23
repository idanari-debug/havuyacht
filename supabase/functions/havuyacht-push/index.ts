// שליחת התראות לטלפון. מי מקבל ומה כתוב נקבע במסד (supabase/push.sql). כאן רק מצפינים לכל טלפון ושולחים.
// הבקשה "run" פתוחה בכוונה: היא רק שולחת את מה שכבר הגיע זמנו, ולא מקבלת תוכן מבחוץ.
const ORIGIN = 'https://idanari-debug.github.io';
const H = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'apikey, content-type', 'Access-Control-Allow-Methods': 'POST', Vary: 'Origin', 'Content-Type': 'application/json' };
const out = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: H });
const te = new TextEncoder();
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hkdf = async (ikm: Uint8Array, salt: Uint8Array, info: Uint8Array, n: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
const EC = { name: 'ECDH', namedCurve: 'P-256' }, SG = { name: 'ECDSA', namedCurve: 'P-256' };

// הצפנה לפי התקן של התראות דפדפן (RFC 8291): רק הטלפון עצמו יכול לקרוא
export async function seal(text: string, p256dh: string, auth: string) {
  const ua = un(p256dh), eph = await crypto.subtle.generateKey(EC, true, ['deriveBits']) as CryptoKeyPair, as = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, EC, false, []) }, eph.privateKey, 256));
  const ikm = await hkdf(secret, un(auth), cat(te.encode('WebPush: info\0'), ua, as), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', await hkdf(ikm, salt, te.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await hkdf(ikm, salt, te.encode('Content-Encoding: nonce\0'), 12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, cat(te.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, ct);
}
export async function newKeys() { const k = await crypto.subtle.generateKey(SG, true, ['sign', 'verify']) as CryptoKeyPair; return { pub: b64(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))), priv: await crypto.subtle.exportKey('jwk', k.privateKey) }; }
export async function vapid(endpoint: string, keys: { pub: string; priv: JsonWebKey }) {
  const part = (x: unknown) => b64(te.encode(JSON.stringify(x))), body = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: ORIGIN + '/havuyacht/' });
  const k = await crypto.subtle.importKey('jwk', keys.priv, SG, false, ['sign']);
  return `vapid t=${body}.${b64(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(body))))}, k=${keys.pub}`;
}

export async function handle(req: Request, base: string, secret: string): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
  if (req.method !== 'POST') return out({ error: 'בקשה לא תקינה' }, 405);
  let b: any; try { b = await req.json(); } catch { return out({ error: 'בקשה לא תקינה' }, 400); }
  const db = async (a: string, x: unknown = {}) => { const r = await fetch(base + '/rest/v1/rpc/havuyacht_push', { method: 'POST', headers: { apikey: secret, Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' }, body: JSON.stringify({ a, b: x }), signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error('db ' + r.status); return r.json(); };
  try {
    const keys = await db('key') || await db('key', await newKeys());
    if (b?.a === 'key') return out({ pub: keys.pub });
    if (b?.a !== 'run') return out({ error: 'בקשה לא תקינה' }, 400);
    let sent = 0;
    for (let round = 0; round < 5; round++) {
      const list = await db('take'); if (!list.length) break;
      await Promise.all(list.map(async (n: any) => {
        const text = JSON.stringify({ title: n.title, body: n.body, url: n.url, tag: n.tag }); let retry = false, good = 0;
        await Promise.all(n.subs.map(async (s: any) => {
          try {
            const r = await fetch(s.endpoint, { method: 'POST', redirect: 'manual', headers: { Authorization: await vapid(s.endpoint, keys), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' }, body: await seal(text, s.p256dh, s.auth), signal: AbortSignal.timeout(10000) });
            await r.body?.cancel();
            if (r.ok) good++; else if (r.status === 404 || r.status === 410) await db('gone', { endpoint: s.endpoint }); else { console.error('push', new URL(s.endpoint).hostname, r.status); retry = true; }
          } catch (e) { console.error('push', String((e as Error).name)); retry = true; }
        }));
        // נשלח לטלפון אחד לפחות: לא שולחים שוב, כדי לא להכפיל
        sent += good; await db(retry && !good ? 'later' : 'done', { ns: n.ns });
      }));
    }
    return out({ sent });
  } catch (e) { console.error(String(e)); return out({ error: 'משהו לא הצליח' }, 500); }
}
declare const Deno: any;
if (typeof Deno !== 'undefined') Deno.serve((r: Request) => handle(r, Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')));
