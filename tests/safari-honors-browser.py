"""Derived trial honors, separate milestone certificates and sample isolation."""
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
        import json
        import struct
        page.goto(url+'safari-trail.html?trial=route&honors=sample')
        page.set_viewport_size({'width':1280,'height':720})
        page.click('#still')
        assert page.locator('#honorList button:disabled').count()==3
        for i,title in enumerate(['世界完成','実在図鑑完成','全48枠達成']):
            page.select_option('#sampleKind',index=i)
            page.click('#honorSample')
            page.locator('#diplomaPicture').wait_for()
            assert title in page.inner_text('#diplomaTitle')
            assert page.is_hidden('#diplomaSave')
            page.click('#diplomaClose')
        assert page.locator('#honorList [data-earned=true]').count()==0
        page.click('#labFiles summary')
        def snapshot():
            with page.expect_download() as out:
                page.click('#labSave')
            return json.loads(out.value.path().read_text())
        empty=snapshot()
        def load(data):
            page.set_input_files('#labLoad',{'name':'trial.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
            wait_until(page,"get('labNote').textContent.includes('復元')")
        def save_cert(i):
            page.locator('#honorList button').nth(i).click()
            page.locator('#diplomaPicture').wait_for()
            with page.expect_download() as out:
                page.click('#diplomaSave')
            file=out.value
            file.save_as(f'/tmp/diploma{i}.png')
            assert struct.unpack('>II',file.path().read_bytes()[16:24])==(1600,1000)
            page.click('#diplomaClose')
        world,book=page.evaluate("""()=>{
          let seed=19;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
          const s=SafariLab.fresh(12);let world;
          for(let i=0;i<500;i++){
            SafariLab.step(s,'auto','fixed',rng);
            s.ready.forEach((r,j)=>{if(r&&!s.observed[j])s.observed[j]=s.total});
            if(!world&&SafariLab.complete(s))world=structuredClone(SafariLab.exportTrial(s));
          }
          return [world,SafariLab.exportTrial(s)];
        }""")
        load(world)
        assert page.locator('#honorList button:enabled').count()==1
        save_cert(0)
        assert snapshot()==world
        load(book)
        save_cert(1)
        page.evaluate("get('specialHelp').selectedIndex=1")
        page.select_option('#labMode','water')
        page.click('#labFive')
        page.locator('[data-goal="3"]').scroll_into_view_if_needed()
        wait_until(page,"get('fieldCards').lastElementChild.classList.contains('observed')")
        for zone,env in [('water',0),('plain',4),('woods',0),('stars',1),('stars',2),('stars',3)]:
            page.select_option('#labMode',zone)
            page.evaluate("""env=>{
              get('labClimate').selectedIndex=env;
              for(let i=0;i<10;i++)get('labFive').click();
            }""",env)
        assert page.locator('#honorList [data-earned=true]').count()==10
        save_cert(2)
        full=snapshot()
        load(empty)
        assert page.locator('#honorList [data-earned=true]').count()==0
        load(full)
        assert page.locator('#honorList [data-earned=true]').count()==10
        page.set_viewport_size({'width':390,'height':720})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.click('#honorSample')
        page.locator('#diplomaPicture').wait_for()
        assert page.evaluate("get('safariDiploma').scrollWidth<=get('safariDiploma').clientWidth")
        assert not errors,errors
        browser.close()
        print('PASS sample isolation, all PNGs, restoration and narrow layout')
