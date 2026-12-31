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
    page.goto(base+'insect-trail.html?preview=tropiclife',timeout=60000)
    page.set_default_timeout(18000)
    page.set_viewport_size({'width':390,'height':740})
    for i in range(40,50):
        page.select_option('#sampleSpecies',str(i))
        complete=i not in (44,45)
        assert page.locator('#sampleChoices button').nth(2).is_visible()==complete
        for k in ([0,1,2,3] if complete else [0,1,3]):
            page.locator('#sampleChoices button').nth(k).click()
            page.evaluate("Promise.all([...document.querySelectorAll('#sampleDialog img[src]')].map(im=>im.decode()))")
            assert page.locator('#samplePair img').count()==2
            assert page.locator('#tropicExample').is_visible()==(k!=3)
            if k==0:
                assert page.locator('.tropicYoung').evaluate('e=>e.getAnimations().length===1')
                assert page.evaluate("document.querySelector('#sampleDialog').scrollWidth<=390")
                page.locator('#tropicExample').screenshot(path=f'/tmp/tropic{i}.png')
                if i in (44,45):
                    page.click('#tropicFind')
                    assert page.locator('#tropicExample').evaluate("e=>getComputedStyle(e,'::before').display==='none'")
                    page.click('#tropicFind')
                    assert not page.locator('#tropicExample.solo').count()
            if k==2:assert page.get_attribute('#tropicExample','data-action') in ('pupa','gold','jade','nestPupa')
    page.emulate_media(reduced_motion='reduce')
    page.select_option('#sampleSpecies','46')
    assert not page.locator('.tropicYoung').evaluate('e=>e.getAnimations().length')
    page.click('#sampleClose')
    page.locator('details').last.locator('summary').click()
    assert snapshot()['log']==[]
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS tropic 10 species, stages, motion, reduced, narrow, preview isolation')
