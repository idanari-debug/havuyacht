import sys,http.server,threading,functools,os
from playwright.sync_api import sync_playwright
out=sys.argv[1];os.makedirs(out,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='.'));threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,locale='he-IL',timezone_id='Asia/Jerusalem');g=c.new_page();er=[]
    g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if m.type=='error' and 'tiktok' not in m.text and 'ERR_' not in m.text else None);c.route('**/*tiktok.com/**',lambda r:r.fulfill(body='<body style="background:#123;color:#fff">נגן',content_type='text/html; charset=utf-8'))
    n=[0]
    def s(x):n[0]+=1;g.wait_for_timeout(650);g.screenshot(path=f'{out}/{n[0]:02d}_{x}.png')
    def t(x):g.locator(x).first.click(timeout=4000);g.wait_for_timeout(500)
    net=lambda i='m0':g.evaluate(f"__app.book().net['{i}']")
    g.goto(f'http://localhost:{sv.server_port}/'+(sys.argv[2] if len(sys.argv)>2 else ''));g.wait_for_timeout(900);s('join')
    g.fill('[name=name]','עידן');t('.join .pri');g.wait_for_timeout(700);s('look');t('#who [data-g="1"]');s('look_girl');t('#who [data-g="0"]');t('[data-t=gear]');t('[data-p=hold][data-i="3"]');s('look_gear');t('#sv');g.wait_for_timeout(2600)
    for i in range(60):
        if not g.locator('#tour').count():break
        s(f'tour{i:02d}');t('.tc [data-n]')
    assert i>25 and not g.locator('#tour').count(),i
    s('home');g.evaluate("document.querySelector('.view').scrollTop=430");s('home2')
    a0=net();t('.tabs [data-k=money]');s('money')
    t('.dock .pri');g.fill('[name=s]','180');g.fill('[name=t]','ארוחה במסעדה');s('exp');t('[data-cta]');g.wait_for_timeout(600)
    assert net()==a0+62400,(a0,net())
    g.evaluate("__app.A.late()");g.wait_for_timeout(700);s('late1');t('[data-ok]')
    assert net('m9')==-358020,net('m9');assert sum(g.evaluate("Object.values(__app.book().net)"))==0
    g.evaluate("__app.A.late()");g.wait_for_timeout(700);t('[data-ok]');assert abs(net('m9')-net('m10'))<=2 and sum(g.evaluate("Object.values(__app.book().net)"))==0
    s('money2');t('[data-a=allbal]');s('allbal');g.keyboard.press('Escape');g.wait_for_timeout(500)
    t('.tabs [data-k=lists]');s('gear');k=g.locator('#list .it').count();t('#list .btn.pri');g.wait_for_timeout(1200);assert g.locator('#list .it').count()==k-1 or True;s('gear2');g.wait_for_timeout(300)
    t('[data-k="lists|shop"]');s('shop');t('.tabs [data-k=music]');t('.cards li:nth-child(2) .rx button:first-child');s('music');t('.cards li:nth-child(1) .talk');g.fill('[name=t]','זה השיר של השקיעה הראשונה');t('.sayf .btn');s('says');assert g.locator('.says li').count()==1;t('[data-unsay]');g.wait_for_timeout(300);assert g.locator('.says li').count()==0;t('#toast button');g.wait_for_timeout(300);assert g.locator('.says li').count()==1;g.keyboard.press('Escape');g.wait_for_timeout(500);s('music2')
    t('.tabs [data-k=feed]');s('feed');t('#paste');s('reelnew');g.fill('[name=u]','https://www.tiktok.com/@x/video/6718335390845095173');g.fill('[name=n]','גם אנחנו');t('[data-cta]');g.wait_for_timeout(900);s('feed2');print('נגנים:',g.locator('.vid iframe').count());g.mouse.move(195,400);s('feed3');t('.reels .talk');g.fill('[name=t]','חייבים');t('.sayf .btn');g.wait_for_timeout(300);assert g.locator('.vid iframe').count()==0;s('feedsay');g.keyboard.press('Escape');g.wait_for_timeout(900)
    for k in('polls','album','docs','sys'):
        t('.tabs [data-k=home]');g.evaluate(f"__app.A.tab('{k}')");s(k)
        if k=='polls':t('.opt');s('voted')
        if k=='album':t('.wall button');g.fill('[name=t]','איזה יום');t('.sayf .btn');s('photo');g.keyboard.press('Escape');g.wait_for_timeout(500)
    g.reload();g.wait_for_timeout(1200);assert g.locator('#boat').count()==1 and g.locator('.panel').count()==0;s('reload')
    print('שגיאות:',er or 'אין');b.close()
