"""Run against a temporary origin using python-playwright and Chromium."""
import functools
import http.server
import os
from pathlib import Path
import shutil
import threading

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=root))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'), args=['--no-sandbox'],proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('BASE_URL') and os.getenv('HTTPS_PROXY') else None)
    page = browser.new_page(ignore_https_errors=True)

    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept('次年度テスト') if dialog.type=='prompt' else dialog.accept())
    import json
    import time
    base=f'http://127.0.0.1:{server.server_port}/'
    base=os.getenv('BASE_URL',base)
    page.set_default_timeout(7000)
    page.set_viewport_size({'width':1366,'height':768})
    def snapshot():
        with page.expect_download() as file:
            page.click('#save')
        return json.loads(file.value.path().read_text())
    def load(data):
        page.set_input_files('#load',{'name':'insect.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
    page.goto(base+'insect-trail.html?preview=woods',timeout=60000)
    page.set_default_timeout(15000)
    for i in range(10,20):
        page.select_option('#woodType',str(i))
        page.evaluate("Promise.all([...document.querySelectorAll('#woodDialog img')].map(im=>im.decode()))")
        assert page.locator('#woodStrip button').count()==(5 if i<15 else 1 if i==17 else 2)
        page.click('#woodPause')
        assert page.locator('.woodAdult').evaluate("e=>e.getAnimations()[0].playState==='paused'")
        page.locator('#woodStage').screenshot(path=f'/tmp/woods{i}.png')
        page.click('#woodPause')
    page.set_viewport_size({'width':360,'height':700})
    page.emulate_media(reduced_motion='reduce')
    page.select_option('#woodType','12')
    assert page.evaluate("document.querySelector('#woodDialog').scrollWidth<=360")
    assert not page.locator('.woodAdult').evaluate('e=>e.getAnimations().length')
    page.click('#woodClose')
    page.locator('details').last.locator('summary').click()
    assert snapshot()['log']==[]
    log=[[0,-1,1]]*2000
    load({'format':'QQ-insect-trial-1','seed':1,'log':log})
    page.get_by_text('試験記録を復元しました。').wait_for()
    page.select_option('#watch','17')
    page.click('#myWoods')
    assert page.input_value('#woodType')=='17'
    page.click('#woodClose')
    assert snapshot()['log']==log
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS woods 10, motion, comparison, reduced, narrow, notebook and isolation')
