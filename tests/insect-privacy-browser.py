"""Insect lesson only. Synthetic input, fresh storage, no real microphone or names."""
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
        from urllib.parse import urlsplit
        origin=os.getenv('BASE_URL',url)
        violations=[]
        def inspect(route):
            r=route.request
            u=urlsplit(r.url)
            if (u.scheme,u.netloc)!=(urlsplit(origin).scheme,urlsplit(origin).netloc) or r.method!='GET' or r.resource_type not in ['document','image','stylesheet','script','font','other'] or r.post_data_buffer:
                violations.append(r.resource_type)
                route.abort()
            else:
                route.continue_()
        page.context.route('**/*',inspect)
        page.context.on('page',lambda p:p.on('websocket',lambda ws:violations.append('websocket')))
        page.on('websocket',lambda ws:violations.append('websocket'))
        page.add_init_script("""
          window.sentCount=0;
          window.hasRaw=(obj,seen=new Set())=>{
            if(!obj||typeof obj!=='object'||seen.has(obj))return false;
            seen.add(obj);
            if(ArrayBuffer.isView(obj)||obj instanceof ArrayBuffer||obj instanceof MediaStream||
              obj instanceof Blob||obj instanceof AudioBuffer||obj instanceof MediaStreamTrack)return true;
            if(Array.isArray(obj)&&obj.length>=1024&&obj.every(v=>typeof v==='number'))return true;
            return Object.values(obj).some(v=>hasRaw(v,seen));
          };
          const send=BroadcastChannel.prototype.postMessage;
          BroadcastChannel.prototype.postMessage=function(msg){
            if(hasRaw(msg))window.rawSeen=true;
            if(msg.kind==='state')window.sentCount++;
            return send.call(this,msg);
          };
          Object.defineProperty(navigator,'mediaDevices',{value:{
            async getUserMedia(){
              const synth=window.synth=new AudioContext();
              const out=synth.createMediaStreamDestination();
              const input=synth.createConstantSource();
              input.offset.value=.025;
              input.connect(out);input.start();
              await synth.resume();
              return window.synthetic=out.stream;
            }
          }});
        """)
        page.goto(origin,timeout=60000)
        wait_until(page,'ready')
        projector=page.context.new_page()
        projector.goto(origin+'?view=project',timeout=60000)
        page.select_option('#theme','insects')
        page.select_option('#mode','continue')
        page.check('#insect50')
        page.click('#mic')
        wait_until(page,"source==='mic'&&measure()>0")
        page.click('#start')
        page.select_option('#specific','INS01')
        page.click('#specificGo')
        wait_until(projector,"document.querySelector('.insLessonScene img')?.naturalWidth>0")
        page.once('dialog',lambda d:d.accept())
        page.click('#end')
        wait_until(page,'!run')
        checks=page.evaluate("""async ()=>{
          await synth.close();
          if(!await persist(true))return false;
          const record=await new Promise((resolve,reject)=>{
            const r=db.transaction('state').objectStore('state').get('main');
            r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
          });
          return {ended:synthetic.getTracks().every(t=>t.readyState==='ended'),released:!stream&&!samples&&!analyser&&!ctx,
            sent:sentCount>0,clean:!window.rawSeen,storage:!hasRaw(record),saved:record.profiles.some(q=>q.insect50?.events.length)}
        }""")
        assert checks and all(checks.values()),checks
        assert not violations,violations
        browser.close()
print('PASS synthetic insect input, release, BroadcastChannel, IndexedDB and request scope')
