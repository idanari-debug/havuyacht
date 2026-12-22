// פתיחת הכספת בזיהוי פנים: מפתח גישה של המכשיר מפיק סוד, וממנו נגזר מפתח שעוטף את מפתח הכספת. הכל נשאר במכשיר.
// כל האפליקציות באותו אתר, ולכן המזהה כולל את שם האפליקציה. בלי זה אפליקציה אחת דורסת את המפתח של השנייה.
import * as C from './crypto.js';
import { kv } from './db.js';
import { CONFIG } from './config.js';
const te = new TextEncoder(), NO = 'המכשיר הזה לא תומך בפתיחה בזיהוי פנים';
export const supported = () => !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create);
export const enrolled = async () => !!(await kv.get('pk'));
export const remove = () => kv.del('pk');
async function wrapper(out) { const b = await crypto.subtle.importKey('raw', out, 'HKDF', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: te.encode(CONFIG.id + '-passkey-v1'), info: te.encode('wrap') }, b, { name: 'AES-GCM', length: 256 }, false, ['wrapKey', 'unwrapKey']); }
async function prf(id, salt) {
  const a = await navigator.credentials.get({ publicKey: { challenge: C.randomBytes(32), rpId: location.hostname, timeout: 60000, allowCredentials: [{ type: 'public-key', id }], userVerification: 'required', extensions: { prf: { eval: { first: salt } } } } });
  const r = a.getClientExtensionResults(); if (!r.prf || !r.prf.results || !r.prf.results.first) throw new Error(NO); return new Uint8Array(r.prf.results.first);
}
export async function enroll(master, user) {
  if (!supported()) throw new Error(NO);
  const salt = C.randomBytes(32);
  const c = await navigator.credentials.create({ publicKey: { rp: { name: CONFIG.name, id: location.hostname }, user: { id: te.encode((CONFIG.id + ':' + user).slice(0, 64)), name: CONFIG.name, displayName: CONFIG.name }, challenge: C.randomBytes(32), pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { residentKey: 'required', userVerification: 'required' }, timeout: 60000, extensions: { prf: { eval: { first: salt } } } } });
  const x = c.getClientExtensionResults(); if (!x.prf || x.prf.enabled === false) throw new Error(NO);
  const id = new Uint8Array(c.rawId), out = x.prf.results && x.prf.results.first ? new Uint8Array(x.prf.results.first) : await prf(id, salt);
  await kv.set('pk', { id: C.b64.enc(id), salt: C.b64.enc(salt), wrapped: await C.wrap(master, await wrapper(out)) });
}
export async function unlock() { const k = await kv.get('pk'); const out = await prf(C.b64.dec(k.id), C.b64.dec(k.salt)); return C.unwrap(k.wrapped, await wrapper(out)); }
