"""Bonus journal, v2 migration, parent exposure and replay."""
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
        import json
        page.click('#still')
        page.click('#labBook summary')
        page.locator('#labList button').first.wait_for()
        assert page.locator('#labList button:disabled').count()==48
        page.click('#labBook summary')
        old=page.evaluate('''()=>{
          let seed=19;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
          const w=SafariLab.fresh();
          for(let i=0;i<500;i++)SafariLab.step(w,'auto','fixed',rng);
          return {format:'QQ-safari-lab-2',start:0,log:w.log,observed:[0,0,0]};
        }''')
        def load(data):
            page.set_input_files('#labLoad',{'name':'trial.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
            wait_until(page,"get('labNote').textContent.includes('復元')")
        page.click('#labFiles summary')
        load(old)
        assert '40 / 48' in page.inner_text('#bonusCount')
        page.click('#labFiles summary')
        page.evaluate("get('specialHelp').selectedIndex=1")
        page.select_option('#labMode','plain')
        page.click('#labOne')
        page.select_option('#labMode','water')
        page.click('#labOne')
        page.locator('[data-goal="3"]').scroll_into_view_if_needed()
        wait_until(page,"get('fieldCards').lastElementChild.classList.contains('observed')")
        for zone,env in [('water',0),('plain',4),('woods',0),('stars',1),('stars',2),('stars',3)]:
            page.select_option('#labMode',zone)
            page.evaluate('''env=>{
              get('labClimate').selectedIndex=env;
              for(let i=0;i<10;i++)get('labFive').click();
            }''',env)
        assert '48 / 48' in page.inner_text('#bonusCount')
        page.click('#labBook summary')
        page.locator('#labList button').first.wait_for()
        wait_until(page,"document.querySelectorAll('#labList button:enabled').length===48")
        assert page.locator('#labList button:enabled').count()==48
        page.locator('[data-entry="E04"]').scroll_into_view_if_needed()
        page.evaluate("Promise.all([...document.querySelectorAll('#labList img')].map(i=>{i.loading='eager';return i.decode()}))")
        page.locator('#labList button[data-entry="F01"]').evaluate("el=>window.testEntry=el")
        page.evaluate("get('labOne').click()")
        assert page.evaluate("window.testEntry===document.querySelector('[data-entry=F01]')")
        page.locator('[data-entry="E04"]').scroll_into_view_if_needed()
        page.screenshot(path='/tmp/album109.png')
        for width in [390,1366]:
            page.set_viewport_size({'width':width,'height':740})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.locator('[data-entry="E04"]').scroll_into_view_if_needed()
        page.locator('#labList').screenshot(path='/tmp/all109.png')
        before=page.inner_text('#labCount')
        page.click('[data-entry="E02"]')
        assert page.inner_text('#animal')=='水辺の親子'
        assert page.inner_text('#labCount')==before
        page.click('#labFiles summary')
        with page.expect_download() as saved:
            page.click('#labSave')
        obj=json.loads(saved.value.path().read_text())
        assert obj['bonus']['pairAt']>=502
        page.reload()
        page.click('#labFiles summary')
        load(obj)
        assert '48 / 48' in page.inner_text('#bonusCount')
        assert page.inner_text('#labCount')==before
        assert not errors,errors
        browser.close()
        print('PASS all 48 tiles, independent trial restoration, no preview awards')
    server.shutdown()
