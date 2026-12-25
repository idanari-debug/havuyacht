"""לוחץ על כל כפתור גלוי בכל מסך ובכל חלון, במצב האמיתי, מול פונקציית השרת במסד מקומי. נכשל אם כפתור לא עושה כלום, מתרסק או מודיע שהוא עוד לא עובד.
שימוש: python3 tools/test_buttons.py תיקיית_צילומים"""
src=open('tools/test_entry.py').read().split("        L=u+'?live#i='+CODE")[0]
body = r'''
        L=u+'?live#i='+CODE
        a=phone(L);reg(a,'עידן');board(a);t=phone(L);reg(t,'דני');board(t)
        A,T=[g.evaluate("JSON.parse(localStorage.getItem('havuyacht-live.member')).id") for g in (a,t)];ID=lambda i:f'44444444-0000-4000-8000-{i:012d}'
        docs=[(1,A,{'type':'exp','title':'מונית','cents':9000,'cur':'ILS','rate':39000,'eur':2308,'payer':A,'who':'all','ids':[],'not':[],'mode':'eq'}),(2,T,{'type':'gear','title':'רמקול'}),(3,A,{'type':'gear','title':'מגבות'}),(4,T,{'type':'task','title':'ביטוח','due':'2027-05-01'}),(5,A,{'type':'shop','title':'מים'}),(6,T,{'type':'shop','title':'קפה'}),(7,T,{'type':'song','title':'שיר','artist':'להקה'}),(8,A,{'type':'song','title':'שיר שני','artist':'זמרת'}),(9,T,{'type':'reel','cat':'shoot','src':'tiktok','vid':'7300000000000000001','url':'https://www.tiktok.com/@a/video/7300000000000000001','note':'רעיון'}),(10,A,{'type':'reel','cat':'eat','src':'instagram','vid':'Cabcdefghij','url':'https://www.instagram.com/reel/Cabcdefghij/','note':'מסעדה'}),(11,T,{'type':'poll','title':'איפה אוכלים?','opts':['דגים','פיצה']}),(12,T,{'type':'offer','of':ID(2),'to':A}),(13,T,{'type':'pay','from':T,'to':A,'eur':500,'ils':1950,'rate':39000}),(14,A,{'type':'poll','title':'מתי יוצאים?','opts':['בוקר','ערב']})]
        def seed():
            sql("delete from havuyacht.docs where body->>'type'<>'me'")
            for i,m,b2 in docs:sql("insert into havuyacht.docs(id,grp,member,body) select :'i'::uuid,grp,id,:'b'::jsonb from havuyacht.members where id=:'m'::uuid",i=ID(i),m=m,b=json.dumps(b2,ensure_ascii=False))
        VIS="e=>{if(e.closest('.bub'))return false;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!='hidden'}"
        LIST="sc=>[...document.querySelectorAll(sc+' button,'+sc+' a,'+sc+' [data-a]:not(p)')].filter("+VIS+").map((e,i)=>(e.dataset.a||(e.dataset.p?'P:'+e.dataset.p:'')||e.id||e.className||e.tagName)+'|'+(e.getAttribute('aria-label')||e.innerText||'').trim().replace(/\\s+/g,' ').slice(0,40))"
        # תמונת מצב: מסך, חלון, מה מסומן, הודעה
        SNAP="()=>JSON.stringify([document.querySelector('#root').innerHTML,(document.querySelector('.panel')||{}).innerHTML||'',document.querySelector('#toast').innerText,document.body.className,scrollY,(document.activeElement||{}).name||'',[...document.querySelectorAll('input')].map(i=>i.value)])"
        SOON=('ייפתח','תיפתח','עוד סגור','בקרוב','אחרי שנוסיף','אחרי החיבור');dead=[];says_=set();done=set();count=0
        st=a.context.storage_state();raw=a.evaluate("JSON.stringify(localStorage)")
        a.add_init_script("window.__open=[];window.open=function(u){__open.push(u);return {closed:false,close(){},focus(){}}};document.addEventListener('click',e=>{const l=e.target.closest&&e.target.closest('a[href]');if(l&&!l.getAttribute('href').startsWith('#')){__open.push(l.href);e.preventDefault()}},true);const ck=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){if(this.type=='file')__open.push('file');return ck.call(this)};navigator.share=d=>{__open.push('share');return Promise.resolve()}")
        def fresh():
            seed();a.goto('about:blank');a.goto(u+'?live');a.evaluate("r=>{localStorage.clear();for(const[k,v]of Object.entries(JSON.parse(r)))localStorage.setItem(k,v)}",raw);a.reload();a.wait_for_selector('.tabs',timeout=9000);a.wait_for_timeout(700)
            if a.locator('.panel').count():raise Exception('חלון מכסה את המסך: '+a.inner_text('.panel')[:80])
        def go(path):
            for sc,i in path:
                els=a.evaluate_handle("([sc])=>[...document.querySelectorAll(sc+' button,'+sc+' a,'+sc+' [data-a]:not(p)')].filter("+VIS+")",[sc]);el=els.evaluate_handle('(l,i)=>l[i]',i).as_element()
                if not el:return False
                el.evaluate("e=>e.click?e.click():e.dispatchEvent(new MouseEvent(\"click\",{bubbles:true,cancelable:true}))");a.wait_for_timeout(600)
            return True
        def crawl(path,sc,depth,name):
            global_n=a.evaluate(LIST,sc)
            for i,x in enumerate(global_n):
                key=(name,x.split('|')[0],'' if depth==0 and x.split('|')[0] in ('item','lp') else '' if x.startswith('P:') else x.split('|')[1])
                if key in done or x.split('|')[0]=='signout':continue
                done.add(key);nonlocal_count[0]+=1;fresh()
                if not go(path):dead.append(f'{name}: לא הגענו שוב אל {x}');continue
                a.evaluate("document.querySelector('#toast').innerText='';__open.length=0");b4=a.evaluate(SNAP);e0=len(er);hadpanel=a.locator('.panel').count()
                if not go([(sc,i)]):dead.append(f'{name}: נעלם {x}');continue
                af=a.evaluate(SNAP);op=a.evaluate('__open.slice()');to=a.inner_text('#toast');says_.add(to) if to else None
                if any(w in to for w in SOON) or (a.locator('.panel').count() and any(w in a.inner_text('.panel') for w in SOON)):dead.append(f'{name}: {x}: {to}')
                sel=a.evaluate("([sc,i])=>{const e=[...document.querySelectorAll(sc+' button,'+sc+' a,'+sc+' [data-a]:not(p)')].filter("+VIS+")[i];return !!e&&(e.getAttribute('aria-pressed')=='true'||e.getAttribute('aria-current')!=null||e.disabled)}",[sc,i])
                # שדה חובה ריק (האייפון מסביר לבד), מספר שכבר במינימום, והדבקה כשאין מה להדביק
                fine=x in('BUTTON|פחות','btn sun|הדבקה') or a.locator('.panel form:invalid').count()
                if b4==af and not fine and not op and not sel and len(er)==e0:dead.append(f'{name}: לא קרה כלום: {x}')
                if len(er)>e0:dead.append(f'{name}: שגיאה אחרי {x}: {er[-1][:120]}')
                if depth<1 and not hadpanel and a.locator('.panel').count():crawl(path+[(sc,i)],'.panel',depth+1,name+' / '+(x.split('|')[1] or x.split('|')[0]))
        nonlocal_count=[0]
        tabs=['home','money','lists','music','feed'];fresh()
        TB="k=>{const l=[...document.querySelectorAll('#root button,#root a,#root [data-a]:not(p)')].filter("+VIS+");return l.findIndex(e=>e.matches(k))}"
        for k,css in [('home',None),('money','.tabs [data-k=money]'),('lists','.tabs [data-k=lists]'),('music','.tabs [data-k=music]'),('feed','.tabs [data-k=feed]'),('polls','.quad [data-k=polls]'),('sys','#gear')]:
            fresh();p0=[] if not css else [('#root',a.evaluate(TB,css))]
            if p0 and p0[0][1]<0:dead.append('אין דרך אל '+k);continue
            go(p0);crawl(p0,'#root',0,k);print(k,nonlocal_count[0],flush=True)
        fresh();p0=[('#root',a.evaluate(TB,'#gear'))];go(p0)
        for k in ('guide','bin','crew'):
            q=p0+[('#root',a.evaluate(TB,f'[data-k={k}]'))];fresh();go(q);crawl(q,'#root',1,k);print(k,nonlocal_count[0],flush=True);fresh();go(p0)
        print('הודעות שהופיעו:',*sorted(says_),sep='\n  ')
        print(f'{nonlocal_count[0]} כפתורים נבדקו');[print('✗',x) for x in dead];print('עבר' if not dead else f'נכשל: {len(dead)}')
finally:
    subprocess.run(['su','postgres','-s','/bin/bash','-c',f'{B}/pg_ctl -D {D}/db -m immediate stop'],stdout=subprocess.DEVNULL);shutil.rmtree(D,ignore_errors=True)
sys.exit(1 if dead else 0)
'''
exec(compile(src+body,'test_buttons','exec'))
