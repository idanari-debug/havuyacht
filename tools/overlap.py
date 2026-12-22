# בדיקת חפיפות: כל דמות מצולמת לבד על רקע ריק, בעשרות מראות אקראיים, ואז בודקים פיקסלים משותפים
import threading,http.server,functools,io,sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='.'));threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':580},device_scale_factor=2);g.goto(f'http://localhost:{sv.server_port}/tools/overlap.html');g.wait_for_timeout(400)
    N=13;worst={};tot=0
    for k in range(int(sys.argv[1]) if len(sys.argv)>1 else 12):
        g.evaluate(f'go({k})');M=[]
        for i in list(range(N))+['ob']:
            g.evaluate(f'only({i!r})');a=np.asarray(Image.open(io.BytesIO(g.screenshot(omit_background=True))))[...,3]>120;M.append(a)
        for i in range(N+1):
            for j in range(i):
                n=int((M[i]&M[j]).sum())
                if n>12:worst[(j,i)]=max(worst.get((j,i),0),n);tot+=1
    print('זוגות חופפים:',{k:v for k,v in sorted(worst.items(),key=lambda x:-x[1])} or 'אין');b.close()
