#!/usr/bin/env python3
"""דגם בקובץ אחד להצגה: python3 tools/bundle.py יעד.html"""
import subprocess,sys,base64,re,pathlib
D=pathlib.Path(__file__).resolve().parent.parent
js=subprocess.run(['npx','esbuild',str(D/'js/app.js'),'--bundle','--format=iife','--minify','--target=safari16'],capture_output=True,text=True,cwd=D,check=True).stdout
css='\n'.join((D/'css'/f).read_text('utf8') for f in('theme.css','base.css','screens.css','gate.css'))
css=re.sub(r"url\(\.\./fonts/([^)]+)\)",lambda m:'url(data:font/woff2;base64,'+base64.b64encode((D/'fonts'/m[1]).read_bytes()).decode()+')',css)
look="window.__one=1;window.Look={pref:()=>'day',set(){}};document.documentElement.dataset.theme='day';document.documentElement.dir='rtl';document.documentElement.lang='he';"
pathlib.Path(sys.argv[1]).write_text(f'<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Havuyacht דגם</title><meta name="claude:search" content="דגם עובד בעברית של אפליקציה לטיול יאכטה: חלוקת הוצאות, רשימת ציוד, משימות, פלייליסט משותף, פיד סרטונים, הצבעות, מסלול ואלבום. במסך הבית יאכטה מלמעלה עם דמויות. כל הנתונים לדוגמה."><style>{css}</style></head><body><div id="root"></div><div id="sheet"></div><div id="toast" role="status"></div><script>{look}</script><script>{js.replace("</script","<\\/script")}</script></body></html>','utf8')
