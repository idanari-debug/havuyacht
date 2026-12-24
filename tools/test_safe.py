"""הגיבוי הלילי בטלפון: ירד רק למנהל, מוצפן, נשמר, ונפתח בחזרה לשרת ריק. מול מסד מקומי. שימוש: python3 tools/test_safe.py תיקייה"""
src=open('tools/test_entry.py').read().split("        L=u+'?live#i='+CODE")[0].replace("if '_backup' in q.url and q.method!='OPTIONS':return r.fulfill(status=404,headers={'Access-Control-Allow-Origin':'*'},body='{}')","if '_backup' in q.url and q.method!='OPTIONS':asked.append(1);return r.fulfill(content_type='application/json',headers=H,body=sql(\"set role anon;select public.havuyacht_backup(:'t');\",t=json.loads(q.post_data).get('t') or '').replace(*swapd))")
body = r'''
        L=u+'?live#i='+CODE
        for f in("backup",):
            sql(open(f'supabase/{f}.sql').read())
        code=sql("select code from havuyacht.backup_key");SAFE="async()=>new Promise(r=>{const o=indexedDB.open('havuyacht-live');o.onsuccess=()=>{const q=o.result.transaction('kv').objectStore('kv').get('safe');q.onsuccess=()=>r(q.result||[])}})"
        sys_=lambda g:(g.evaluate("document.querySelector('#gear').click()"),g.wait_for_timeout(600))
        a=phone(L);reg(a,'עידן');board(a);d=phone(L);reg(d,'דני');board(d)
        sql("select havuyacht.backup()");n0=len(asked);a.goto('about:blank');a.goto(u+'?live');a.wait_for_timeout(3500);sys_(a)
        ok(a.locator('[data-a=safe]').count()==1 and 'היום' in a.inner_text('[data-a=safe]'),'המנהל רואה מתי היה הגיבוי האחרון');a.locator('[data-a=safe]').scroll_into_view_if_needed();s(a,'row');a.click('[data-a=safe]');a.wait_for_timeout(500);s(a,'sheet')
        with a.expect_download() as dl:a.click('[data-f]')
        f=open(dl.value.path()).read();ok(f.startswith('-----BEGIN PGP MESSAGE') and 'עידן' not in f and code not in f,'הקובץ שנשמר מוצפן, ובלי הקוד');a.keyboard.press('Escape');a.wait_for_timeout(400)
        k=a.evaluate(SAFE);ok(len(k)==1 and k[0]['data']==f,'עותק נשמר גם בטלפון')
        n1=len(asked);d.goto('about:blank');d.goto(u+'?live');d.wait_for_timeout(3000);sys_(d);ok(len(asked)==n1 and not d.locator('[data-a=safe]').count() and not d.evaluate(SAFE),'חבר רגיל: בלי שורה, בלי עותק ובלי בקשה')
        # עותק פגום בדרך לא מחליף את התקין
        swapd[:]=['BEGIN PGP','BEGIN XXX'];a.goto('about:blank');a.goto(u+'?live');a.wait_for_timeout(3000);ok(a.evaluate(SAFE)[0]['data']==f,'עותק שהגיע פגום לא דורס את התקין');swapd[:]=['~~','~~']
        # השרת אבד כולו. משחזרים רק מהקובץ שבטלפון ומהקוד
        t0=sql("select md5(string_agg(x::text,'|' order by x.id)) from havuyacht.docs x");sql("delete from havuyacht.groups;delete from havuyacht.backups");sql("select havuyacht.restore(:'d',:'c')",d=f,c=code)
        ok(t0==sql("select md5(string_agg(x::text,'|' order by x.id)) from havuyacht.docs x"),'שחזור לשרת ריק מהעותק שבטלפון: זהה');a.reload();a.wait_for_timeout(3000);ok(v(a)=='home','והטלפון ממשיך כרגיל, בלי להירשם מחדש')
        ok(not er,'בלי שגיאות '+str(er[:3]));b.close()
'''
import re
src=src.replace("def rpc(r):","asked=[];swapd=['~~','~~']\n    def rpc(r):",1)
i=open('tools/test_entry.py').read();tail=i[i.index('\nfinally:'):] if '\nfinally:' in i else ''
exec(compile(src+body.lstrip('\n')+tail,'test_safe','exec'))
