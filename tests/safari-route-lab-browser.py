"""Standalone safari route, restore and optional teacher test window."""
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
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
        page = browser.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.set_default_timeout(8000)
        page.add_init_script("""const originalTimer=window.setInterval;
            window.setInterval=(f,...args)=>f.name==='tick'?0:originalTimer(f,...args);""")
        page.goto(url+'safari-trail.html?trial=route')
        page.set_viewport_size({'width':1280,'height':720})
        page.click('#still')
        page.click('#labOne')
        page.click('#labFive')
        page.evaluate("()=>{for(let i=0;i<23;i++)get('labFive').click()}")
        assert '121回' in page.inner_text('#labCount')
        assert page.locator('#labAreas div').count()==6
        assert not page.is_disabled('#labMode option[value=marsh]')
        page.select_option('#labMode','marsh')
        page.click('#labOne')
        assert page.evaluate('area==="marsh"')
        page.evaluate('get("portrait").decode()')
        page.screenshot(path='/tmp/lab107.png')
        page.click('#labBook summary')
        page.locator('#labList button:enabled').first.click()
        assert '122回' in page.inner_text('#labCount')
        page.click('#plain')
        assert 'trial=route' in page.url
        page.click('#labFiles summary')
        with page.expect_download() as saved:
            page.click('#labSave')
        before=page.inner_text('#labCount')
        page.click('#labFive')
        page.set_input_files('#labLoad',saved.value.path())
        wait_until(page,"get('labNote').textContent.includes('復元')")
        assert page.inner_text('#labCount')==before
        page.set_input_files('#labLoad',{'name':'bad.json','mimeType':'application/json','buffer':b'{"format":"QQ-safari-lab-1","log":[["auto","fixed",4,30]]}'})
        wait_until(page,"get('labNote').textContent.includes('維持')")
        assert page.inner_text('#labCount')==before
        for width in [1024,390]:
            page.set_viewport_size({'width':width,'height':740})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        page.set_viewport_size({'width':1366,'height':768})
        page.goto(url)
        wait_until(page,'ready')
        page.click('#manual')
        page.select_option('#theme','safari')
        page.click('#routeLaunch summary')
        page.click('#routeOpen')
        assert not page.evaluate('!!routeWindow')
        page.check('#testMode')
        with page.expect_popup() as popup:
            page.click('#routeOpen')
        window=popup.value
        window.on('pageerror',lambda e:errors.append(str(e)))
        window.locator('#lab').wait_for()
        assert '連携準備完了' in window.inner_text('#labNote')
        snap='JSON.stringify([p.worlds,p.catalog,p.history])'
        before=page.evaluate(snap)
        page.click('#start')
        page.evaluate('''()=>{
          $('sim').value=0;
          award(true,'safari-2');
          run.target=1;lastTick=performance.now()-1000;tick();
        }''')
        wait_until(window,"get('labCount').textContent.includes('1回')")
        page.click('#pause')
        page.evaluate("routeWindow.postMessage({type:'QQ-route-107',step:1},location.origin)")
        page.wait_for_timeout(180)
        assert '1回' in window.inner_text('#labCount')
        page.click('#pause')
        page.evaluate("run.target=1;lastTick=performance.now()-1000;tick()")
        wait_until(window,"get('labCount').textContent.includes('2回')")
        page.click('#end')
        assert page.evaluate(snap)==before
        # Second activity. Exercise the teacher tick path, without a microphone
        # or a real-time wait. A paused tick and long gap must not award.
        if page.evaluate("source==='none'"):page.click("#manual")
        page.check("#testMode")
        page.click('#start')
        page.click('#pause')
        page.evaluate("""()=>{
          run.target=1;lastTick=performance.now()-1000;tick();
        }""")
        assert page.evaluate('routeSequence===2 && run.auto===0')
        page.click('#pause')
        stats=page.evaluate("""()=>{
          lastTick=performance.now()-5000;tick();
          if(run.auto!==0)throw Error('gap award');
          const r=run;
          r.remaining=2700;
          r.target=60;
          $('sim').value=0;
          for(let i=0;i<2700 && run;i++){
            lastTick=performance.now()-1000;
            tick();
          }
          return [r.auto,r.remaining,routeSequence];
        }""")
        auto,remaining,sequence=stats
        assert remaining==0 and auto>0 and sequence==auto+2,stats
        wait_until(window,f"get('labCount').textContent.includes('　{sequence}回')")
        assert window.locator('#honorList li[data-earned=true]').count()>=1
        page.evaluate('lastTick=performance.now()-1000;tick()')
        assert page.evaluate('routeSequence')==sequence and page.evaluate(snap)==before
        print('PASS 45 min equivalent, auto / linked total',auto,sequence)
        assert not errors,errors
        browser.close()
        print('PASS independent JSON, teacher sync, storage isolation')
    server.shutdown()
