// בחירת השרת לפי ההגדרות. לכולם אותן פעולות, ולכן שאר האפליקציה לא יודעת מול מה היא עובדת.
// נטען בפונקציה ולא ברמת הקובץ: המתנה ברמת הקובץ נתקעת בחלק מגרסאות ספארי.
import { CONFIG } from './config.js';
export let api = null;
export async function connect() {
  api = await (CONFIG.mode === 'demo' ? import('./api-demo.js') : CONFIG.level === 'group' ? import('./api-group.js') : import('./api-account.js'));
}
