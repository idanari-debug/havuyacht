// הגדרות האפליקציה. הכתובת והמפתח הציבורי מותרים בקוד: הגישה מוגנת בהרשאות בשרת.
// מפתח סודי, סיסמה, קוד הזמנה או נתון אישי לא נכנסים לכאן לעולם.
// עד ההשקה כולם רואים דגם. הכתובת עם ?live עוברת לשרת האמיתי במכשיר הזה, ו־?demo חוזרת לדגם
const live = (() => { try { const q = new URLSearchParams(location.search); if (q.has('live')) localStorage.setItem('havuyacht.srv', '1'); if (q.has('demo')) localStorage.removeItem('havuyacht.srv'); return localStorage.getItem('havuyacht.srv') === '1'; } catch (e) { return false; } })();
export const CONFIG = {
  id: live ? 'havuyacht-live' : 'havuyacht',            // מזהה קצר באנגלית. קידומת לכל דבר ששמור במכשיר, כי כל האפליקציות יושבות באותו אתר
  name: 'Havuyacht',
  level: 'group',      // personal = חשבון וקוד אימות · vault = גם הצפנה במכשיר וזיהוי פנים · group = קוד הזמנה, בלי חשבון
  mode: live ? 'live' : 'demo',            // demo = בלי שרת, הכל במכשיר · live = מול השרת
  url: 'https://nxhxxujhcvvbbrydjopl.supabase.co',
  key: 'sb_publishable_oPMo-bKYHx05DO4tYXOeVQ_NY0bD2S2',
  table: 'havuyacht',      // קידומת הטבלאות בשרת
  kdfIterations: 600000,
  trashDays: 30
};
