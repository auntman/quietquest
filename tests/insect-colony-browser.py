"""Insect lesson acceptance with a separate projector and isolated browser profile."""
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


def wait_until(page, predicate):
    deadline = time.monotonic() + 8
    while time.monotonic() < deadline:
        if page.evaluate(predicate):
            return
        page.wait_for_timeout(40)
    raise AssertionError(predicate)



with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT)) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'],proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('BASE_URL') and os.getenv('HTTPS_PROXY') else None)
        page = browser.new_context(ignore_https_errors=True).new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.set_default_timeout(8000)
        page.add_init_script("""const originalTimer=window.setInterval;
            window.setInterval=(f,...args)=>f.name==='tick'?0:originalTimer(f,...args);""")
        page.on('pageerror',lambda e:print(e))
        url=os.getenv('BASE_URL',url)
        page.goto(url,timeout=60000)
        wait_until(page,'ready')
        page.click('#manual')
        page.select_option('#theme','insects')
        page.select_option('#mode','continue')
        page.check('#insect50')
        projector=page.context.new_page()
        projector.on('pageerror',lambda e:errors.append(str(e)))
        projector.goto(url+'?view=project')
        for tab in (page,projector):
            assert tab.evaluate("""async ()=>{
              const host=document.createElement('div');
              document.body.append(host);
              for(const i of [6,7,38,48])for(const side of ['out','in']){
                const x={i,step:4,side,level:3};
                InsectClass.render(host,x,{motion:'normal'});
                const worker=host.querySelector('.insNest-worker');
                await worker.querySelector('img').decode();
                const a=worker.getAnimations()[0], signs=new Set();
                a.pause();
                for(let k=0;k<=100;k++){
                  a.currentTime=k*a.effect.getTiming().duration/100;
                  const m=new DOMMatrix(getComputedStyle(worker).transform);
                  if(Math.hypot(m.a,m.b)<.99)throw Error([i,side,k]);
                  signs.add(Math.sign(m.a));
                }
                if(signs.size!==2)throw Error([i,side]);
                InsectClass.render(host,x,{motion:'still'});
                if(getComputedStyle(worker).animationName!=='none')throw Error('still '+getComputedStyle(worker).animationName);
              }
              host.remove();
              return true;
            }""")
        assert not errors,errors
        browser.close()
print('PASS lesson and projection colony render, turns and still')
