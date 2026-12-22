// איור קטן לכל פריט, לפי המילים שבשם שלו. אותה שפה ואותו אור כמו בסצנות. מה שלא מוכר מקבל איור כללי לפי הרשימה
const G = '#0A7488', C = '#FF6B4A', Y = '#FFC54A', N = '#1D4A6B', W = '#fff', B = '#8A5A30';
const shine = d => `<path d="${d}" stroke="#fff" stroke-width="2.200" fill="none" stroke-linecap="round" opacity=".6"/>`;
const ln = (d, c = G, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const I = {
  mask: `<path d="M17 8V-15" stroke="${Y}" stroke-width="4.500" stroke-linecap="round"/><rect x="-18" y="-9" width="31" height="19" rx="8" fill="${C}"/><path d="M-14-5H9Q11 6 4 6-1 6-2.500 2-4 6-9 6-16 6-14-5Z" fill="#9BE0EA"/>${shine('M-10-3-7 3')}`,
  cream: `<rect x="-9" y="-10" width="18" height="28" rx="5" fill="${Y}"/><rect x="-5" y="-18" width="10" height="9" rx="2.500" fill="${C}"/><circle cy="4" r="5.500" fill="#fff"/><circle cy="4" r="2.600" fill="${C}"/>${shine('M5-6V0')}`,
  towel: `<rect x="-19" y="-8" width="37" height="17" rx="8" fill="#fff" stroke="#CFE0E4"/><path d="M-9-8V9M-4-8V9M7-8V9M12-8V9" stroke="${G}" stroke-width="2.600"/><ellipse cx="-18" cy=".5" rx="3.600" ry="8" fill="#DCE8EB"/>`,
  speaker: `<rect x="-19" y="-10" width="38" height="21" rx="10" fill="${N}"/><circle cx="-8" cy=".5" r="6" fill="#0E2A3E"/><circle cx="8" cy=".5" r="6" fill="#0E2A3E"/><circle cx="-8" cy=".5" r="2.400" fill="${C}"/><circle cx="8" cy=".5" r="2.400" fill="${C}"/>${shine('M-9-7H4')}`,
  charge: `<rect x="-10" y="-17" width="20" height="33" rx="5" fill="${N}"/><path d="M2-10-5 2H0L-2 11 6-2H1Z" fill="${Y}"/>${ln('M0 16Q2 21 12 18', '#5F7480', 2.600)}`,
  cards: `<rect x="-14" y="-13" width="18" height="26" rx="3" fill="${N}" transform="rotate(-14)"/><rect x="-5" y="-13" width="18" height="26" rx="3" fill="#fff" stroke="#CFE0E4" transform="rotate(8)"/><path d="M4-3Q9-8 10-2 10 3 4 8-2 3-2-2-1-8 4-3Z" fill="${C}"/>`,
  aid: `<path d="M-6-11V-14Q-6-17-3-17H3Q6-17 6-14V-11" fill="none" stroke="#B9CBD0" stroke-width="3"/><rect x="-18" y="-11" width="36" height="26" rx="6" fill="#fff" stroke="#CFE0E4"/><path d="M-3-5H3V-1H7V5H3V9H-3V5H-7V-1H-3Z" fill="#E2382F"/>`,
  opener: `<path d="M-13-9Q0-17 13-9" stroke="${B}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M0-11V-2" stroke="#8FA4AB" stroke-width="3"/>${ln('M0-2Q7 1 0 4T0 10 0 17', '#8FA4AB', 2.800)}`,
  wine: `<path d="M-4-19H4V-9Q9-6 9 0V15Q9 18 5 18H-5Q-9 18-9 15V0Q-9-6-4-9Z" fill="#8E3B46"/><rect x="-9" y="2" width="18" height="10" fill="#F7F1E1"/>${shine('M5-4V-1')}`,
  water: `<path d="M-4-19H4V-14Q9-11 9-5V15Q9 18 5 18H-5Q-9 18-9 15V-5Q-9-11-4-14Z" fill="#8FD3E8"/><rect x="-4.500" y="-21" width="9" height="5" rx="1.500" fill="${G}"/><rect x="-9" y="-1" width="18" height="9" fill="#fff"/>${ln('M-5 4Q-2.500 1 0 4T5 4', G, 1.800)}${shine('M5-8V-5')}`,
  beer: `<path d="M9-5H14Q17-5 17-2V5Q17 9 13 9H9" fill="none" stroke="#E9B64A" stroke-width="3.500"/><path d="M-11-10H9V14Q9 17 6 17H-8Q-11 17-11 14Z" fill="${Y}"/><path d="M-13-10Q-13-17-6-15-2-19 3-16 11-16 11-10 9-6 5-9 1-5-3-8-9-4-13-10Z" fill="#fff"/>${shine('M-6-1V9M0-1V9')}`,
  eggs: `<path d="M-19 4H19L16 14H-16Z" fill="#9DB7BF"/><g fill="#F6E3C8"><path d="M-17 4Q-17-9-10.500-9T-4 4ZM-6 4Q-6-11 0-11T6 4ZM4 4Q4-9 10.500-9T17 4Z"/></g>${shine('M2-6Q4-4 4-1')}`,
  melon: `<path d="M-18-6A18 18 0 0 0 18-6Z" fill="#1E7F4F"/><path d="M-15-6A15 15 0 0 0 15-6Z" fill="#fff"/><path d="M-13-6A13 13 0 0 0 13-6Z" fill="#F0432A"/><g fill="#3A0D00"><circle cx="-6" cy="-1" r="1.300"/><circle cx="0" cy="3" r="1.300"/><circle cx="6" cy="-1" r="1.300"/></g>`,
  bread: `<path d="M-18 1Q-19-10-8-10H8Q19-10 18 1L16 10Q16 12 13 12H-13Q-16 12-16 10Z" fill="#D58A3C"/><path d="M-9-7-5 1M-1-7 3 1M7-7 11 1" stroke="#F6D7A6" stroke-width="3" stroke-linecap="round"/>`,
  cheese: `<path d="M-18 4 8-13Q18-10 18 4Z" fill="#FFD66E"/><path d="M-18 4H18V14H-18Z" fill="${Y}"/><circle cx="-7" cy="9" r="2.600" fill="#D9921E"/><circle cx="7" cy="8" r="2" fill="#D9921E"/><circle cx="6" cy="-3" r="2.600" fill="#E9A92E"/>`,
  fruit: `<path d="M0-8Q-17-13-16 3-14 17-5 16 0 14 5 16 14 17 16 3 17-13 0-8Z" fill="${C}"/><path d="M0-8Q0-14 5-18" stroke="${B}" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M2-12Q9-19 14-13 8-7 2-12Z" fill="#2AA36B"/>${shine('M8-4Q12-2 12 3')}`,
  coffee: `<path d="M10-3H14Q18-3 18 1T13 6H10" fill="none" stroke="#DCE8EB" stroke-width="3.500"/><path d="M-14-7H11V7Q11 16 2 16H-5Q-14 16-14 7Z" fill="#fff" stroke="#CFE0E4"/><path d="M-12-5H9V-1Q-1 3-12-1Z" fill="#6B4028"/>${ln('M-6-12Q-3-15-6-18M2-12Q5-15 2-18', '#B9CBD0', 2.200)}`,
  snack: `<path d="M-12-17H12L10-12 12 13 9 17H-9L-12 13-10-12Z" fill="${C}"/><circle r="8" fill="${Y}"/><path d="M-4 0Q0-6 4 0T0 5Z" fill="#fff"/><path d="M-12-17H12L11-13H-11Z" fill="#D94B2B"/>`,
  taxi: `<path d="M-12-3-8-11Q-7-13-4-13H4Q7-13 8-11L12-3Z" fill="#9BD3E0"/><rect x="-18" y="-4" width="36" height="13" rx="5" fill="${Y}"/><rect x="-5" y="-18" width="10" height="5" rx="1.500" fill="#1D2B36"/><path d="M-11 1h3M-5 1h3M1 1h3M7 1h3" stroke="#1D2B36" stroke-width="3"/><circle cx="-10" cy="10" r="4.500" fill="#1D2B36"/><circle cx="10" cy="10" r="4.500" fill="#1D2B36"/>`,
  plane: `<path d="M-18 5 18-14 6 16 0 4Z" fill="#fff" stroke="#CFE0E4"/><path d="M18-14 0 4 6 16Z" fill="${G}"/><path d="M-18 5 18-14 0 4Z" fill="#E4F2F5"/><path d="M0 4 18-14-1 14Z" fill="${N}"/>`,
  passport: `<rect x="-13" y="-18" width="26" height="36" rx="4" fill="${N}"/><circle cy="-3" r="7" fill="none" stroke="#E8C26A" stroke-width="2"/><path d="M0-9 2-3 0 3-2-3Z" fill="#E8C26A"/><path d="M-6 11H6" stroke="#E8C26A" stroke-width="2.400" stroke-linecap="round"/>`,
  pot: `<path d="M-18-3H18" stroke="#5F7480" stroke-width="4" stroke-linecap="round"/><path d="M-14-3H14V9Q14 14 9 14H-9Q-14 14-14 9Z" fill="${N}"/><path d="M-12-6Q-10-13 0-13T12-6Z" fill="#8FA4AB"/><circle cy="-15" r="2.400" fill="${C}"/>${shine('M9 1V7')}`,
  hat: `<ellipse cy="7" rx="20" ry="7" fill="#E9C98C"/><path d="M-11 6Q-12-13 0-13T11 6Q0 10-11 6Z" fill="#F6DFA6"/><path d="M-11 5Q0 9 11 5L11 1Q0 5-11 1Z" fill="${C}"/>`,
  camera: `<path d="M-7-11-4-16H4L7-11Z" fill="#1D2B36"/><rect x="-18" y="-11" width="36" height="25" rx="6" fill="#2B4656"/><circle cy="2" r="8.500" fill="#fff"/><circle cy="2" r="6" fill="${G}"/><circle cx="2" r="2" fill="#fff"/><circle cx="13" cy="-6" r="2" fill="${C}"/>`,
  fuel: `<rect x="-14" y="-16" width="20" height="33" rx="4" fill="${C}"/><rect x="-10" y="-12" width="12" height="9" rx="2" fill="#fff"/>${ln('M6-6H10Q13-6 13-2V8Q13 12 16 12T18 8V-6L13-12', '#5F7480', 2.800)}`,
  anchor: `<circle cy="-13" r="4" fill="none" stroke="${N}" stroke-width="3.600"/>${ln('M0-9V15M-8-4H8M-16 3Q-15 15 0 15T16 3', N, 4)}${ln('M-19 6-16 2-12 6M19 6 16 2 12 6', N, 3)}`,
  food: `<circle r="16" fill="#fff" stroke="#CFE0E4"/><circle r="11" fill="#E8F2F4"/><path d="M-7 1Q0-9 7 1 0 9-7 1ZM6 1 11-3V5Z" fill="#FF8E6B"/><circle cx="-3.500" cy="0" r="1" fill="#1D2B36"/>`,
  cart: `<path d="M-15-4H15L11 14Q11 16 8 16H-8Q-11 16-11 14Z" fill="#C98A4C"/><path d="M-9-4Q-8-17 0-17T9-4" fill="none" stroke="${B}" stroke-width="3.400"/><path d="M-6 1V11M0 1V11M6 1V11" stroke="${B}" stroke-width="2" opacity=".6"/><path d="M-17-4H17" stroke="${B}" stroke-width="4" stroke-linecap="round"/>`,
  light: `<path d="M-4-6 18-17V17L-4 6Z" fill="${Y}" opacity=".4"/><path d="M-18-4H-6L0-9V9L-6 4H-18Z" fill="${N}"/><rect x="-1" y="-9" width="4" height="18" rx="2" fill="${C}"/>`,
  float: `<circle r="12.500" fill="none" stroke="#fff" stroke-width="10"/><circle r="12.500" fill="none" stroke="${C}" stroke-width="10" stroke-dasharray="9.820 9.820"/>${shine('M9-11Q13-8 14-3')}`,
  bag: `<path d="M-8-9Q-8-17 0-17T8-9" fill="none" stroke="${C}" stroke-width="3.500"/><rect x="-18" y="-9" width="36" height="24" rx="8" fill="${G}"/><path d="M-9-9V15M9-9V15" stroke="${C}" stroke-width="3.500"/>`,
  phone: `<rect x="-10" y="-18" width="20" height="36" rx="5" fill="#1D2B36"/><rect x="-7.500" y="-14" width="15" height="26" rx="2" fill="#9BE0EA"/><path d="M-4-5H4V1H0L-3 4V1H-4Z" fill="#fff"/>`,
  cal: `<rect x="-16" y="-13" width="32" height="29" rx="5" fill="#fff" stroke="#CFE0E4"/><path d="M-16-8Q-16-13-11-13H11Q16-13 16-8V-4H-16Z" fill="${C}"/><path d="M-8-17V-10M8-17V-10" stroke="#8FA4AB" stroke-width="3" stroke-linecap="round"/>${ln('M-6 5-1 10 8 1', '#2AA36B', 3.600)}`,
  coin: `<circle cy="1.500" r="15" fill="#B87614"/><circle r="15" fill="${Y}"/><circle r="11.500" fill="none" stroke="#C98A1C" stroke-width="1.500"/>${ln('M-5 6V-5H-1Q2.500-5 2.500-1V2M5-5V6H1Q-2 6-2 3V-1', '#9A6410', 2.300)}`,
  swap: `<circle r="16" fill="#D9F0E2"/>${ln('M-8-4H7L3-8M8 4H-7L-3 8', '#1E7F4F', 3)}`,
  tag: `<path d="M-17-9H7L18 1 7 11H-17Q-19 11-19 9V-7Q-19-9-17-9Z" fill="${Y}"/><circle cx="9" cy="1" r="3" fill="#fff"/><path d="M-13-2H0M-13 4H-4" stroke="#B87614" stroke-width="2.600" stroke-linecap="round"/>`,
  check: `<rect x="-14" y="-16" width="28" height="33" rx="4" fill="#FFF3B8"/><path d="M-14-16H14V-11H-14Z" fill="${Y}"/>${ln('M-7 3-2 8 8-4', G, 3.600)}`,
  song: `<circle r="17" fill="#0A1C24"/><circle r="12" fill="none" stroke="#28414B" stroke-width="1.300"/><circle r="6" fill="${C}"/><circle r="1.500" fill="#fff"/>`,
  shoot: `<rect x="-17" y="-6" width="34" height="21" rx="4" fill="#1D2B36"/><path d="M-17-6-15-14 17-19 18-12Z" fill="#fff"/><path d="M-13-14.300-9-7M-4-16-0-9M6-17.500 10-10.500" stroke="#1D2B36" stroke-width="3"/><path d="M-3 0 6 4.500-3 9Z" fill="${Y}"/>`,
  wave: `<circle r="17" fill="#3FBFC6"/><path d="M-17 1Q-9-6-2 0T17 0A17 17 0 0 1-17 1Z" fill="${G}"/><circle cx="6" cy="-8" r="4" fill="${Y}"/>`
};
const WORDS = [['mask', 'שנורקל|מסכ|צלילה|סנפיר'], ['cream', 'קרם|הגנה|שיזוף'], ['towel', 'מגבת|מגבות'], ['speaker', 'רמקול'], ['charge', 'מטען|סולל|חשמל|כבל|מפצל'], ['cards', 'קלפים|משחק|טאקי'], ['aid', 'עזרה ראשונה|תרופ|פלסטר|כדורים|בחיל'], ['opener', 'פותחן|חולץ'], ['wine', 'יין|אלכוהול|וודקה|ערק|אוזו'], ['beer', 'ביר'], ['eggs', 'ביצ'], ['melon', 'אבטיח|מלון'], ['bread', 'לחם|פית|לחמני'], ['cheese', 'גבינ|חלב|יוגורט'], ['coffee', 'קפה|תה '], ['snack', 'חטיפ|במבה|ביסלי|שוקולד|עוגי'], ['fruit', 'פיר|תפוח|לימון|ירק|עגבני|מלפפון|סלט'], ['passport', 'דרכון|ביטוח'], ['taxi', 'מונית|הסע|נסיעה|רכב'], ['plane', 'טיסה|טיסות|שדה'], ['pot', 'סכין|סיר |מחבת|כלי'], ['hat', 'כובע'], ['camera', 'מצלמ|גופרו|צילום|לצלם'], ['fuel', 'דלק'], ['anchor', 'עגינ|מרינ|נמל|יאכט|סירה|סקיפר'], ['food', 'מסעד|ארוח|טברנ|אוכל|פיצה|דג'], ['cart', 'סופר|קניות'], ['light', 'פנס'], ['float', 'גלגל|מזרן|מצוף'], ['bag', 'תיק|מזווד'], ['water', 'מים|שתי'], ['phone', 'להתקשר|לברר|לשאול|לשלוח'], ['cal', 'להזמין|לקבוע|לסגור|לבדוק']].map(([k, w]) => [k, new RegExp(w)]);
const BASE = { gear: 'tag', task: 'check', shop: 'cart', exp: 'coin', song: 'song', pay: 'swap' };
export const kindOf = (title, type) => (WORDS.find(([, w]) => w.test((title || '') + ' ')) || [BASE[type] || 'tag'])[0];
export const pict = (k, n = 46) => `<svg class="pict" width="${n}" height="${n}" viewBox="-24 -24 48 48" aria-hidden="true">${I[k] || I.tag}</svg>`;
export const thing = (title, type, n) => pict(kindOf(title, type), n);
// הצעות מהירות. מה שכבר ברשימה לא מוצע שוב
export const IDEAS = {
  gear: ['מסכות שנורקל', 'קרם הגנה', 'רמקול', 'מטען נייד', 'קלפים', 'ערכת עזרה ראשונה', 'פותחן יין', 'פנס', 'מגבת מהירת ייבוש', 'כובע', 'גלגל ים', 'גופרו'],
  task: ['להזמין מונית לשדה', 'לסגור ביטוח נסיעות', 'להזמין מסעדה לערב הראשון', 'לברר על עגינה', 'לעשות קניות בסופר', 'לבדוק תוקף דרכונים'],
  shop: [['בקבוקי מים', 14], ['בירה', 7], ['ביצים', 6], ['לחם', .5], ['גבינה', .3], ['קפה', .2], ['פירות', 5], ['עגבניות', 4], ['חטיפים', 3], ['יין', .7]],
  exp: ['מסעדה', 'סופר', 'דלק', 'עגינה', 'מונית', 'יאכטה', 'טיסות', 'בירות'],
  poll: [['איפה אוכלים הערב?', 'טברנה', 'מבשלים על הסירה'], ['מתי יוצאים מחר?', 'מוקדם', 'אחרי ארוחת בוקר'], ['מה עושים היום?', 'שנורקל', 'עיירה', 'סתם שמש']],
  day: ['מפרץ ושנורקל', 'עיירה וטברנה', 'הפלגה ארוכה', 'יום חופשי', 'שקיעה על הסיפון']
};
// מה שאפשר לבחור ביד
export const ICONS = Object.keys(I).filter(k => k !== 'swap');
