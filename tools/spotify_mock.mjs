// מריץ את פונקציית השרת האמיתית מול ספוטיפיי מדומה ומסד מקומי. שימוש: spotify_mock.mjs פורט psql תיקיית_מסד פורט_מסד
import http from 'node:http'; import { spawnSync } from 'node:child_process';
import { handle } from '../supabase/functions/havuyacht-spotify/index.ts';
const [port, psql, dir, dp] = process.argv.slice(2), S = { list: [], log: [], mode: 'ok', n: 0 }, J = (x, s = 200) => Response.json(x, { status: s });
const CAT = [['spotify:track:one', 'שיר בדיקה', 'זמר', 200000], ['spotify:track:eng', 'Yalla', 'Eyal', 181000], ['spotify:track:bad', 'Other thing', 'Nobody', 99000]].map(([uri, name, a, duration_ms]) => ({ uri, name, artists: [{ name: a }], duration_ms }));
globalThis.fetch = async (u, o = {}) => { u = String(u);
  if (u.includes('/rpc/')) { const b = JSON.parse(o.body), r = spawnSync(psql, ['-h', dir, '-p', dp, '-U', 'postgres', '-qtA', '-v', 'ON_ERROR_STOP=1', '-v', 'a=' + b.a, '-v', 'b=' + JSON.stringify(b.b)], { input: "set role service_role;select public.havuyacht_spotify(:'a',:'b'::jsonb);", encoding: 'utf8' }); if (r.status) { console.error(r.stderr); return new Response('', { status: 500 }); } return new Response(r.stdout.trim()); }
  if (u.includes('itunes')) return J({ results: u.includes('id=7&') ? [{ trackName: 'Latin Name', artistName: 'Latin Artist', trackTimeMillis: 181200 }] : [] });
  S.log.push((o.method || 'GET') + ' ' + u.split('?')[0]);
  if (S.mode === 'down') throw new Error('x'); if (S.mode === 'dead' && u.includes('/api/token')) return J({ error: 'invalid_grant' }, 400);
  if (u.includes('/api/token')) { const q = new URLSearchParams(o.body); S.last = Object.fromEntries(q); return J({ access_token: 'AT' + ++S.n, refresh_token: 'RT' + S.n, expires_in: 3600 }); }
  if (S.mode === '403') return J({}, 403);
  if (u.endsWith('/v1/me')) return J({ id: 'owner' }); if (u.endsWith('/me/playlists')) return J({ id: 'PL1' }, 201);
  if (u.includes('/search?')) { const q = new URL(u).searchParams.get('q'); return J({ tracks: { items: q.includes('שיר') ? [CAT[2], CAT[0]] : q.includes('Latin') ? [CAT[1], CAT[2]] : [CAT[2]] } }); }
  if (u.includes('/items')) { const b = JSON.parse(o.body); if (o.method === 'POST') S.list.push(...b.uris); else S.list = S.list.filter(x => !b.items.some(i => i.uri === x)); return J({ snapshot_id: 's' }, 201); }
  return J({}, 404); };
http.createServer(async (q, r) => { let b = ''; for await (const c of q) b += c; if (q.url.startsWith('/state')) { if (b) Object.assign(S, JSON.parse(b)); return r.end(JSON.stringify(S)); }
  const x = await handle(new Request('http://x' + q.url, { method: q.method, headers: q.headers, ...(b ? { body: b } : {}) }), 'https://srv', 'SK'); r.writeHead(x.status, Object.fromEntries(x.headers)); r.end(await x.text()); }).listen(+port, () => console.log('up'));
