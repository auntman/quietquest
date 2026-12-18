"""Safari goals, visibility, failed image recovery and saved trial validation."""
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
        page.evaluate('Math.random=()=>0')
        page.emulate_media(reduced_motion='reduce')
        page.click('#still')
        page.route('**/zebra-young.webp',lambda route:route.abort())
        page.click('#labFive')
        assert page.locator('.field-scene').count()==0
        assert page.locator('#scene').get_attribute('data-development')=='2'
        page.evaluate("get('fieldJournal').hidden=true;get('labOne').click()")
        page.wait_for_timeout(350)
        assert page.locator('.observed').count()==0
        page.evaluate("get('fieldJournal').hidden=false")
        wait_until(page,"document.querySelectorAll('#fieldCards .observed').length===1")
        page.unroute('**/zebra-young.webp')
        page.click('#fieldCards button')
        wait_until(page,"document.querySelectorAll('#fieldCards .observed').length===2")
        page.evaluate("()=>{for(let i=0;i<6;i++)get('labOne').click()}")
        page.select_option('#labMode','water')
        page.click('#labFive')
        assert page.locator('.observed').count()==2
        page.click('#labOne')
        wait_until(page,"document.querySelectorAll('#fieldCards .observed').length===3")
        assert '巡回目標達成' not in page.inner_text('#fieldProgress')
        page.click('#labFiles summary')
        with page.expect_download() as save:
            page.click('#labSave')
        data=json.loads(save.value.path().read_text())
        assert data['observed']==[6,18,6] and len(data['log'])==18
        assert all(r[3]!=8 for r in data['log'])
        def load(d):
            page.set_input_files('#labLoad',{'name':'trial.json','mimeType':'application/json','buffer':json.dumps(d).encode()})
        load(dict(data,observed=[1,18,6]))
        wait_until(page,"get('labNote').textContent.includes('維持')")
        assert page.locator('.observed').count()==3
        load({'format':'QQ-safari-lab-1','log':data['log']})
        wait_until(page,"get('labNote').textContent.includes('以前')")
        assert page.locator('.observed').count()==0
        load(data)
        wait_until(page,"document.querySelectorAll('#fieldCards .observed').length===3")
        page.click('#labFiles summary')
        page.select_option('#labMode','auto')
        page.evaluate('''()=>{
          let seed=19;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
          for(let i=0;i<55&&!get('fieldProgress').textContent.includes('巡回目標達成');i++)get('labFive').click();
        }''')
        assert '巡回目標達成' in page.inner_text('#fieldProgress')
        for key in ('plain','water','woods','ridge','marsh'):
            page.click('#'+key)
            assert page.locator('#scene').get_attribute('data-development')=='3'
        page.click('#stars')
        assert page.evaluate("getComputedStyle(get('lab')).color==='rgb(39, 59, 48)'")
        page.click('#water')
        page.click('[aria-label="水飲みの場面を拡大"]')
        assert page.is_visible('#fieldZoom')
        page.keyboard.press('Escape')
        page.locator('#fieldZoom').wait_for(state='hidden')
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path='/tmp/review108.png')
        assert not errors,errors
        browser.close()
        print('PASS 3 goals, exposure, retry, migration, trial completion')
    server.shutdown()
