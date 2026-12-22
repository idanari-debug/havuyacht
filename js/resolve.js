// קישור מקוצר מאפליקציית טיקטוק מגיע בלי מספר סרטון. טיקטוק עצמה מפענחת אותו. נבדק באייפון ב־22.12.2026
import { link } from './model.js';
export async function resolve(text) {
  const l = link(text); if (!l || l.id || l.src !== 'tiktok') return l;
  try { const j = await (await fetch('https://www.tiktok.com/oembed?url=' + encodeURIComponent(l.url))).json(), id = (String(j.html || '').match(/data-video-id="(\d+)"/) || [])[1] || j.embed_product_id; return id && /^\d+$/.test(id) ? { ...l, id, thumb: /^https:/.test(j.thumbnail_url || '') ? j.thumbnail_url : null, title: j.title || '' } : l; } catch (e) { return l; }
}
