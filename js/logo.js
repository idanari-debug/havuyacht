// הלוגו. אותיות מצוירות בקווים ישרים, והאות A היא מפרש: ראשי וחלוץ. שתי השורות באותו רוחב
const L = { H: [70, '<path d="M12 0V100M58 0V100M12 50H58"/>'], U: [72, '<path d="M12 0V62C12 82 21 89.500 36 89.500S60 82 60 62V0"/>'], C: [74, '<path d="M61.500 36C58.500 18 50 10.500 38 10.500 21 10.500 12 25 12 50S21 89.500 38 89.500C50 89.500 58.500 82 61.500 64"/>'], T: [66, '<path d="M0 12H66M33 0V100"/>'],
  V: [78, '<path class="f" d="M0 0H26L39 64 52 0H78L52 100H26Z"/>'], Y: [76, '<path class="f" d="M0 0H27L38 34 49 0H76L50 62V100H26V62Z"/>'], A: [82, '<path class="f" d="M44 0V100H0C6 71 25 36 44 0Z"/><path class="f" d="M52 17C65 44 77 71 82 100H52Z"/>'] };
const row = (w, gaps) => { let x = 0; return [[...w].map((c, i) => { const s = `<g transform="translate(${x} 0)">${L[c][1]}</g>`; x += L[c][0] + (gaps[i] ?? 0); return s; }).join(''), x]; };
export function logo(width) {
  const [a, wa] = row('HAVU', [9, -8, 9]), [b, wb] = row('YACHT', [-15, 6, 10, 9]), k = wb / wa, h = 100 * k + 22 + 100;
  return `<svg class="logo" viewBox="0 -1.5 ${wb} ${(h + 3).toFixed(1)}" width="${width}" height="${(width * (h + 3) / wb).toFixed(1)}" role="img" aria-label="Havuyacht"><g transform="scale(${k.toFixed(4)})" stroke-width="${(24 / k).toFixed(2)}">${a}</g><g transform="translate(0 ${(100 * k + 22).toFixed(1)})" stroke-width="24">${b}</g></svg>`;
}
