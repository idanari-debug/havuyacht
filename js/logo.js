// הלוגו. אותיות מצוירות בקווים ישרים, והאות A היא מפרש: ראשי וחלוץ. שתי השורות באותו רוחב
const L = { H: [70, '<path d="M12 0V100M58 0V100M12 50H58"/>'], U: [72, '<path d="M12 0V60Q12 88 36 88T60 60V0"/>'], C: [74, '<path d="M62 35Q57 12 38 12 12 12 12 50T38 88Q57 88 62 65"/>'], T: [66, '<path d="M0 12H66M33 0V100"/>'],
  V: [78, '<path class="f" d="M0 0H26L39 64 52 0H78L52 100H26Z"/>'], Y: [76, '<path class="f" d="M0 0H27L38 34 49 0H76L50 62V100H26V62Z"/>'], A: [80, '<path class="f" d="M42 0V100H0Q30 58 42 0Z"/><path class="f" d="M50 16Q58 66 80 100H50Z"/>'] };
const row = (w, gaps) => { let x = 0; return [[...w].map((c, i) => { const s = `<g transform="translate(${x} 0)">${L[c][1]}</g>`; x += L[c][0] + (gaps[i] ?? 0); return s; }).join(''), x]; };
export function logo(width) {
  const [a, wa] = row('HAVU', [10, -10, 10]), [b, wb] = row('YACHT', [-14, 6, 10, 10]), k = wb / wa, h = 100 * k + 22 + 100;
  return `<svg class="logo" viewBox="0 0 ${wb} ${h.toFixed(1)}" width="${width}" height="${(width * h / wb).toFixed(1)}" role="img" aria-label="Havuyacht"><g transform="scale(${k.toFixed(4)})" stroke-width="${(24 / k).toFixed(2)}">${a}</g><g transform="translate(0 ${(100 * k + 22).toFixed(1)})" stroke-width="24">${b}</g></svg>`;
}
