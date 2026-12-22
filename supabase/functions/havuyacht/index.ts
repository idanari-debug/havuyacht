// חיפוש שירים. האייפון לא מצליח לפנות לאפל ישירות, ולכן השרת מחפש בשבילו. רק חבר בקבוצה יכול לחפש.
const ORIGIN = 'https://idanari-debug.github.io';
const H = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'apikey, content-type', 'Access-Control-Allow-Methods': 'POST', Vary: 'Origin', 'Content-Type': 'application/json' };
const out = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: H });
const https = (u: unknown) => typeof u === 'string' && u.startsWith('https://') ? u : '';
export async function handle(req: Request, base: string): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
  if (req.method !== 'POST') return out({ error: 'בקשה לא תקינה' }, 405);
  let b: { t?: unknown; q?: unknown }; try { b = await req.json(); } catch { return out({ error: 'בקשה לא תקינה' }, 400); }
  const q = String(b?.q ?? '').trim().slice(0, 80), key = req.headers.get('apikey') || '';
  if (typeof b?.t !== 'string' || !key) return out({ error: 'צריך להצטרף מחדש' }, 401);
  const me = await fetch(base + '/rest/v1/rpc/havuyacht_call', { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ a: 'me', t: b.t, b: {} }) }).then(r => r.json()).catch(() => null);
  if (!me || !me.id) return out({ error: 'צריך להצטרף מחדש' }, 401);
  if (q.length < 2) return out({ songs: [] });
  try {
    const r = await fetch('https://itunes.apple.com/search?' + new URLSearchParams({ term: q, media: 'music', entity: 'song', country: 'IL', limit: '15' }), { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return out({ error: 'החיפוש עמוס כרגע. כדאי לנסות שוב עוד רגע' }, 503);
    const j = await r.json();
    return out({ songs: (j.results || []).filter((s: any) => s.trackName).map((s: any) => ({ id: String(s.trackId), title: s.trackName, artist: s.artistName || '', art: https(s.artworkUrl100).replace('100x100bb', '300x300bb'), preview: https(s.previewUrl), apple: https(s.trackViewUrl) })) });
  } catch { return out({ error: 'החיפוש לא הצליח. כדאי לנסות שוב' }, 503); }
}
if (typeof Deno !== 'undefined') Deno.serve((r: Request) => handle(r, Deno.env.get('SUPABASE_URL')!));
