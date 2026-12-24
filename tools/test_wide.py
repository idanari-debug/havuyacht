"""אייפד ומחשב: צילום כל מסך וחיפוש גלישה וחיתוך. שימוש: python3 tools/test_wide.py תיקייה"""
import sys,os;sys.path.insert(0,'tools');import check_app as C
from playwright.sync_api import sync_playwright
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/wide';os.makedirs(out,exist_ok=True);bad=[]
SZ={'pc':(1440,900),'laptop':(1180,760),'ipadl':(1180,820),'ipadp':(820,1180),'mini':(744,1133),'phone':(390,844),'phonel':(844,390)}
only=sys.argv[2].split(',') if len(sys.argv)>2 else SZ
sv,u=C.serve('.')
with sync_playwright() as p:
    b=C.launch(p)
    for n in only:
        w,h=SZ[n];touch=n not in('pc','laptop')
        c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,service_workers='block',locale='he-IL',timezone_id='Asia/Jerusalem',reduced_motion='reduce');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(u+'?demo');g.wait_for_timeout(900)
        def s(x):
            g.wait_for_timeout(450);g.screenshot(path=f'{out}/{n}_{x}.png')
            q=g.evaluate("()=>{const r=[];if(document.documentElement.scrollWidth>innerWidth)r.push('הדף גולש');for(const v of document.querySelectorAll('.view'))if(v.scrollWidth>v.clientWidth+1)r.push('המסך גולש '+v.scrollWidth+'>'+v.clientWidth);for(const e of document.querySelectorAll('.btn,.tabs button,.ib,.panel')){const a=e.getBoundingClientRect();if(a.width&&(a.left<-1||a.right>innerWidth+1)&&!e.closest('.filt,.drail,#albtop,.sug,.ppl,.strip'))r.push('מחוץ למסך: '+(e.innerText||e.className).slice(0,30))}return r}")
            for m in q:bad.append(f'{n} {x}: {m}')
        s('join');g.fill('[name=code]','DEMO');g.fill('[name=name]','עידן');g.click('.pri');g.wait_for_timeout(1500);s('look');g.click('#sv');g.wait_for_timeout(1800);s('tour')
        if g.get_by_text('דילוג').count():g.get_by_text('דילוג').click()
        g.wait_for_timeout(900);s('home')
        for k in('money','lists','music','feed'):g.click(f'.tabs [data-k={k}]');g.wait_for_timeout(500);s(k)
        t=g.locator('.fgrid button').first
        if t.count():t.click();g.wait_for_timeout(700);s('reel')
        g.click('.tabs [data-k=home]');g.wait_for_timeout(400);g.click('.quad [data-k=album]');g.wait_for_timeout(700);s('album');g.locator('.wall button').first.click();g.wait_for_timeout(900);s('photo');g.keyboard.press('Escape');g.wait_for_timeout(500)
        g.click('.tabs [data-k=home]');g.wait_for_timeout(400);g.click('.quad [data-k=polls]');g.wait_for_timeout(400);s('polls');g.click('.tabs [data-k=home]');g.wait_for_timeout(300);g.click('#gear');g.wait_for_timeout(400);s('sys');g.click('[data-k=guide]');g.wait_for_timeout(400);s('guide')
        g.click('.tabs [data-k=money]');g.wait_for_timeout(300);g.click('.dock .btn');g.wait_for_timeout(700);s('exp');g.keyboard.press('Escape')
        if er:bad.append(f'{n}: {er[:2]}')
        c.close()
    b.close()
print('נכשל:\n'+'\n'.join(dict.fromkeys(bad)) if bad else 'עבר');sys.exit(1 if bad else 0)
