// בדיקת חיפוש השירים מול שרת מדומה
import { handle } from '../supabase/functions/havuyacht/index.ts';
import assert from 'node:assert';
let apple = 'ok', calls = 0; globalThis.fetch = async (u, o) => { if (u.includes('/rpc/')) return Response.json(JSON.parse(o.body).t === 'good' ? { id: 'm1' } : { error: 'x', status: 401 }); calls++; if (apple === 'down') throw new Error('x'); if (apple === 'busy') return new Response('', { status: 403 }); return Response.json({ results: [{ trackId: 5, trackName: 'שיר', artistName: 'זמר', artworkUrl100: 'https://a/100x100bb.jpg', previewUrl: 'javascript:1', trackViewUrl: 'https://music.apple.com/x' }, { collectionName: 'בלי שם' }] }); };
const go = async (b, h = { apikey: 'k' }, m = 'POST') => { const r = await handle(new Request('https://x/', { method: m, headers: h, ...(m === 'POST' ? { body: typeof b === 'string' ? b : JSON.stringify(b) } : {}) }), 'https://s'); return [r.status, r.status === 204 ? null : await r.json()]; };
let [s, j] = await go({ t: 'good', q: 'שיר' }); assert(s === 200 && j.songs.length === 1 && j.songs[0].art.includes('300x300') && j.songs[0].preview === '');
calls = 0; for (const b of [{ t: 'bad', q: 'שיר' }, { q: 'שיר' }, { t: { a: 1 }, q: 'שיר' }]) assert((await go(b))[0] === 401); assert((await go({ t: 'good', q: 'שיר' }, {}))[0] === 401); assert(calls === 0, 'זר הגיע לאפל');
assert((await go('לא תקין'))[0] === 400); assert((await go(null, {}, 'GET'))[0] === 405); assert((await go(null, {}, 'OPTIONS'))[0] === 204); assert((await go({ t: 'good', q: 'א' }))[1].songs.length === 0);
apple = 'down'; assert((await go({ t: 'good', q: 'שיר' }))[0] === 503); apple = 'busy'; assert((await go({ t: 'good', q: 'שיר' }))[0] === 503); console.log('חיפוש: כל הבדיקות עברו');
