"""Exercise optional safari growth using simulated volume and a controlled tick clock."""
import functools
import http.server
import mimetypes
import os
from pathlib import Path
import shutil
import subprocess
import threading
import time
from urllib.parse import urlsplit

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
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
        page = browser.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.set_default_timeout(8000)
        page.add_init_script("""const originalTimer=window.setInterval;
            window.setInterval=(f,...args)=>f.name==='tick'?0:originalTimer(f,...args);""")
        page.goto(url)
        wait_until(page,'ready')
        page.click('#manual')
        page.select_option('#theme','safari')
        page.select_option('#mode','continue')
        assert page.input_value('#safariStyle')=='adult'
        page.select_option('#safariStyle','growth')
        page.fill('#minutes','0')
        page.click('#start')
        page.evaluate("""()=>{
          window.step=(seconds=1)=>{
            const now=performance.now();
            Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
            try{lastTick=now-seconds*1000;tick()}finally{delete performance.now}
          };
          if(!award(true,'safari-0')||run.world.safariGrowth)throw Error('manual');
          const orig=choose;
          choose=()=>items('safari').find(a=>a.id==='safari-2');
          $('sim').value=0;run.target=1;step();choose=orig;run.target=100000;
          window.elapsedGrowth=()=>run.world.safariGrowth['safari-2'].seconds;
        }""")
        assert page.evaluate("elapsedGrowth()===0&&run.auto===1&&run.manual===1")
        page.locator('#preview [data-safari-stage=calf]').wait_for()
        page.click('#pause')
        page.evaluate('step()')
        assert page.evaluate('elapsedGrowth()')==0
        page.click('#pause')
        page.evaluate("""()=>{
          step(4);
          $('sim').value=100;$('penalty').value='stop';run.over=20;step();
          $('sim').value=0;message={pause:true,text:'休止'};step();message=null;
          const original=source;source='none';step();source=original;
        }""")
        assert page.evaluate('elapsedGrowth()')==0
        page.select_option('#safariStyle','pair')
        page.evaluate('step()')
        assert page.evaluate('elapsedGrowth()')==0
        page.select_option('#safariStyle','growth')
        page.evaluate('for(let i=0;i<1800;i++)step();draw(true)')
        assert page.evaluate('elapsedGrowth()')==1800
        page.locator('#preview [data-safari-stage=junior]').wait_for()
        assert page.evaluate("""async()=>{
          const im=document.querySelector('#preview [data-safari-stage=junior] img');
          await im.decode();
          return im.src.endsWith('/elephant-juvenile.webp')&&publicState().objects.some(o=>o.lifeStage==='junior')
        }""")
        page.evaluate('for(let i=0;i<900;i++)step()')
        assert page.evaluate('elapsedGrowth()')==2700
        page.click('#end')
        page.evaluate('persist(true)')
        page.reload()
        wait_until(page,'ready')
        assert page.input_value('#safariStyle')=='growth'
        assert page.evaluate("p.worlds.safari.safariGrowth['safari-2'].seconds") == 2700
        assert page.evaluate("""()=>{
          const backup=JSON.parse(JSON.stringify(data));
          validate(backup);
          const w=backup.profiles.find(q=>q.id===p.id).worlds.safari;
          for(const seconds of [-1,5401,'90',null]){
            w.safariGrowth['safari-2'].seconds=seconds;
            try{validate(backup);return false}catch{}
          }
          delete w.safariGrowth;validate(backup);
          return !w.safariGrowth;
        }""")
        page.click('#manual')
        page.click('#start')
        page.evaluate("""()=>{
          run.target=100000;
          for(let i=0;i<2701;i++)safariAdvance(run,1,1);
          draw(true);
        }""")
        assert page.evaluate("""run.world.total===2&&run.world.safariGrowth['safari-2'].seconds===5400&&
             !publicState().objects.some(o=>o.lifeStage==='junior')""")
        page.click('#end')
        page.click('[data-tab="data"]')
        with page.expect_download() as backup:
            page.click('#backup')
        snapshot=backup.value.path().read_bytes()
        expected=page.evaluate('[p.worlds.safari,p.catalog,p.history]')
        page.evaluate('delete p.worlds.safari.safariGrowth')
        page.set_input_files('#restore',{'name':'safari.json','mimeType':'application/json','buffer':snapshot})
        wait_until(page,"$('alert').textContent.includes('復元しました')")
        assert page.evaluate('[p.worlds.safari,p.catalog,p.history]')==expected
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS growth, pause, restore, cap and old saves')
