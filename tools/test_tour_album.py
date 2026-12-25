"""האלבום בסיור, ב"מה חדש" ובמדריך: על נתוני דוגמה, בלי לשנות כלום באמיתי. שימוש: python3 tools/test_tour_album.py תיקיית_צילומים"""
import sys,os;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/tour';os.makedirs(out,exist_ok=True)
def ok(x,m):print('✓' if x else '✗',m,flush=True);assert x,m
sv,u=C.serve('.')
with sync_playwright() as p:
    b=C.launch(p);er=[]
    for w,h in((390,844),(375,667)):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,service_workers='block');c.add_init_script("sessionStorage.setItem('havuyacht.quiet','1');localStorage.setItem('havuyacht.tour','1');if(!localStorage.getItem('havuyacht.news'))localStorage.setItem('havuyacht.news','9')")
        g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.goto(u);g.wait_for_selector('[name=code]');g.fill('[name=code]','demo');g.fill('[name=name]','בודק');g.keyboard.press('Enter');g.wait_for_selector('#sv',timeout=9000);g.click('#sv');g.wait_for_timeout(4000);g.evaluate("sessionStorage.setItem('havuyacht.quiet','1')");g.reload()
        g.wait_for_selector('#tour',timeout=15000);docs=lambda:g.evaluate("JSON.stringify([...__app.store.S.docs.keys()].sort())");n=docs();s=lambda x:g.screenshot(path=f'{out}/{w}_{x}.png');ok('6 דברים חדשים' in g.inner_text('.tc'),'מה חדש נפתח לבד');s('0');nx=lambda t=0:(g.click('.tc [data-n]'),g.wait_for_timeout(t))
        nx(2500);nx(800);g.wait_for_selector('.bub',timeout=12000);ok(True,'הדגמה: דמות מדברת');s('0_voice');nx(3000);nx(3000);nx(5000);ok(g.locator('.panel .strip').count()==1,'הדגמה: תמונה נפתחת');s('1_view');nx(2500);ok(g.locator('.drail button').count()>2 and not g.locator('.panel').count(),'קפיצה ליום: על שורת הימים');s('2_days');nx(6500);ok(g.locator('.wall [aria-pressed=true]').count()>0,'בחירה של כמה יחד');s('3_pick');nx(1500)
        ok(not g.locator('#tour').count() and docs()==n,'בסוף חוזרים לאמיתי, ושום דבר לא השתנה');g.click('.quad [data-k=album]');g.wait_for_timeout(900);ok(not g.locator('.wall [aria-pressed]').count(),'הבחירה מהסיור לא נשארת');g.click('.hlp');g.wait_for_timeout(800);ok('איפה זה' in g.inner_text('.panel') and 'להוריד לטלפון' in g.inner_text('.panel'),'סימן השאלה מסביר את האלבום');s('5_help')
        g.click('.panel [data-all]');g.wait_for_timeout(5200);s('6_beat');ok(g.locator('.s-album').count()==1 and 'בית' in g.inner_text('.thd'),'הפרק בסיור: מהבית אל האלבום')
        for i,t in enumerate((2500,5500,7000)):nx(t);s(f'7_{i}')
        nx(1500);ok(not g.locator('#tour').count(),'הפרק נגמר');c.close()
    ok(not er,'בלי שגיאות '+str(er));b.close()
