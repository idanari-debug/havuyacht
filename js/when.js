// מתי צולם, לפי מה שכתוב בתוך הקובץ. האייפון ממיר בבחירה, והתאריך של הקובץ עצמו יכול להיות רגע הבחירה ולא רגע הצילום
const two = n => String(n).padStart(2, '0'), local = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
const text = b => new TextDecoder('latin1').decode(b), DATE = /(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)/, good = s => { const t = s && Date.parse(s); return t && s >= '2000-01-02' && t < Date.now() + 864e5 ? s : ''; };
const read = async (f, a, z) => { let t; try { return await Promise.race([f.slice(a, z).arrayBuffer(), new Promise((_, no) => { t = setTimeout(() => no(new Error('late')), 8000); })]); } finally { clearTimeout(t); } };
const stamp = s => { const m = DATE.exec(s); return m ? good(`${m[1]}-${m[2]}-${m[3]}T${m[4]}`) : ''; };
function exif(buf) {
  const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return stamp(text(buf)); let p = 2;
  while (p + 4 < v.byteLength && v.getUint8(p) === 0xFF) {
    const mark = v.getUint8(p + 1), len = v.getUint16(p + 2); if (mark === 0xDA) return '';
    if (mark === 0xE1 && v.getUint32(p + 4) === 0x45786966) {
      const t = p + 10, le = v.getUint16(t) === 0x4949, u2 = o => v.getUint16(t + o, le), u4 = o => v.getUint32(t + o, le), tags = o => { const m = {}; for (let i = 0, n = u2(o); i < n; i++) m[u2(o + 2 + i * 12)] = u4(o + 10 + i * 12); return m; }, str = o => o ? stamp(text(buf.slice(t + o, t + o + 19))) : '';
      const a = tags(u4(4)), b = a[0x8769] ? tags(a[0x8769]) : {}; return str(b[0x9003]) || str(b[0x9004]) || str(a[0x0132]);
    }
    p += 2 + len;
  }
  return '';
}
async function movie(f) {
  for (let p = 0, n = 0; p + 16 <= f.size && n < 60; n++) {
    const v = new DataView(await read(f, p, p + 16)), name = text(v.buffer.slice(4, 8)); let len = v.getUint32(0); if (len === 1) len = Number(v.getBigUint64(8)); if (len === 0) len = f.size - p; if (len < 8) return '';
    if (name === 'moov') {
      if (len > 40e6) return ''; const b = await read(f, p, p + len), s = text(b), iso = /(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)[+-]\d\d:?\d\d/.exec(s); if (iso && good(iso[1])) return iso[1];
      const i = s.indexOf('mvhd'); if (i < 0) return ''; const d = new DataView(b), sec = d.getUint8(i + 4) === 1 ? Number(d.getBigUint64(i + 8)) : d.getUint32(i + 8); return sec ? good(local(new Date((sec - 2082844800) * 1000))) : '';
    }
    p += len;
  }
  return '';
}
export async function when(f, video) { let s = ''; try { s = video ? await movie(f) : exif(await read(f, 0, 262144)); } catch (e) {} return s || local(new Date(Math.min(f.lastModified || Date.now(), Date.now()))); }
