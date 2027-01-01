"""Accelerated render calls only. Not 45 minutes of wall time or a GPU benchmark."""
import functools
import http.server
import os
from pathlib import Path
import shutil
import threading
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass





with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT)) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'],proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('BASE_URL') and os.getenv('HTTPS_PROXY') else None)
        page = browser.new_context(ignore_https_errors=True).new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        for suffix in ['', '?view=project']:
            page.goto(os.getenv('BASE_URL',url)+suffix,timeout=60000)
            page.wait_for_function("typeof InsectClass==='object'")
            page.evaluate("""()=>{
              const host=document.createElement('div');
              host.id='loadHost';
              host.style.cssText='position:fixed;inset:0;z-index:10000';
              document.body.append(host);
            }""")
            session=page.context.new_cdp_session(page)
            samples=[]
            for cycle in range(3):
                stats=page.evaluate("""async ()=>{
                  const host=document.getElementById('loadHost');
                  let maxNodes=0,maxAnimations=0;
                  for(let i=0;i<50;i++){
                    const x={i,step:4,hide:false},show=state=>InsectClass.render(host,x,state);
                    show({});
                    const imgs=[...host.querySelectorAll('img')];
                    if(!imgs.length)throw Error('no image '+i);
                    await Promise.all(imgs.map(el=>el.decode()));
                    const animations=()=>host.getAnimations({subtree:true});
                    const initial=animations();
                    if(i<6&&initial.length!==2)throw Error('flower '+i);
                    maxNodes=Math.max(maxNodes,host.querySelectorAll('*').length);
                    maxAnimations=Math.max(maxAnimations,initial.length);
                    const observer=new MutationObserver(()=>{});
                    observer.observe(host,{childList:true,subtree:true});
                    for(let j=0;j<180;j++)show({});
                    if(observer.takeRecords().length||!initial.every(a=>animations().includes(a)))throw Error('recreated '+i);
                    observer.disconnect();
                    show({status:'一時停止'});
                    if(animations().some(a=>a.playState!=='paused'))throw Error('pause '+i);
                    for(const mode of [{habitatQuality:'light'},{habitatQuality:'still'},{motion:'still'}]){
                      show(mode);
                      if(animations().length||!imgs.every(el=>host.contains(el)))throw Error('low '+i);
                    }
                    show({});
                    if(animations().length!==initial.length)throw Error('resume '+i);
                  }
                  InsectClass.render(host,null,{});
                  if(host.childElementCount||host.getAnimations({subtree:true}).length)throw Error('cleanup');
                  return [maxNodes,maxAnimations]
                }""")
                session.send('HeapProfiler.collectGarbage')
                samples.append((stats,session.send('Runtime.getHeapUsage')['usedSize']))
            print(suffix or 'teacher',samples,flush=True)
            assert all(x[0]==samples[0][0] for x in samples)
            session.detach()
        assert not errors,errors
        browser.close()
print('PASS stable scenes and motion modes')
