"""Synthetic inputs only. Exercise the classroom clock with no audio permissions."""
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
        page.click('#start')
        page.evaluate("""()=>{
          const check=(ok,k)=>{if(!ok)throw Error(k)};
          const r=run, track={readyState:'live',enabled:true,muted:false,stop(){}};
          const step=(ms=500)=>{lastTick=performance.now()-ms;tick()};
          const snapshot=()=>JSON.stringify([r.progress,r.valid,r.auto,r.insect50.s.time,r.insect50.events]);
          const frozen=(reason,ms,invalid=true)=>{
            const before=snapshot();
            step(ms);
            check(snapshot()===before,reason+' advanced');
            if(invalid)check(r.state==='invalid'&&vol===null,reason+' measured');
          };
          r.target=60;
          source='mic';stream={getAudioTracks:()=>[track],getTracks:()=>[track]};
          ctx={state:'running',close:async()=>{}};
          samples=new Float32Array(32);
          let sample=0;
          analyser={getFloatTimeDomainData(buf){if(sample==='fail')throw Error('read');buf.fill(sample)}};
          step();check(r.progress>0&&r.valid>0,'valid quiet');
          r.paused=true;frozen('pause',500,false);r.paused=false;
          frozen('inactive gap',60000,false);
          track.muted=true;frozen('mute');track.muted=false;
          ctx.state='suspended';frozen('suspended');ctx.state='running';
          track.readyState='ended';frozen('ended');track.readyState='live';
          track.enabled=false;frozen('disabled');track.enabled=true;
          for(sample of [NaN,Infinity,'fail'])frozen('sample '+sample);
          sample=1;step();check(r.state==='loud','recovery loud');
          track.muted=true;frozen('interruption');track.muted=false;
          sample=0;const before=r.progress;step();
          check(r.state==='quiet'&&r.progress>before,'quiet recovery');
          dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
          check(!stream&&!ctx&&source==='none','mic after pagehide');
          frozen('disconnected');
          dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
          check(run===r&&writable,'lost active lesson');
        }""")
        page.click('#end')
        wait_until(page,'!run')
        assert page.evaluate('persist(true)')
        saved=page.evaluate('JSON.stringify(p.insect50)')
        assert saved
        page.evaluate("""()=>{
          for(const gap of [500,60000,86400000]){
            lastTick=performance.now()-gap;
            tick();
          }
        }""")
        assert page.evaluate('JSON.stringify(p.insect50)')==saved
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('JSON.stringify(p.insect50)')==saved
        assert not errors,errors
        browser.close()
print('PASS synthetic mic, invalid samples, interruptions, pause, gap and recovery')
