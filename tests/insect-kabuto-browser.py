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
    page.goto(base+'insect-trail.html?preview=kabuto',timeout=60000)
    assert page.input_value('#sampleSpecies')=='10'
    for n in range(5):
        page.locator('#sampleChoices button').nth(n).click()
        page.evaluate("Promise.all([...document.querySelectorAll('#samplePair img')].map(im=>im.decode()))")
    page.click('#sampleClose')
    page.locator('details').last.locator('summary').click()
    assert snapshot()['log']==[]
    log=page.evaluate("""()=>{
       const s=InsectTrial.fresh(3);
       while(!s.seen[10]&&s.total<1000)InsectTrial.act(s,[0,s.open>1?1:0,1]);
       return s.log;
    }""")
    load({'format':'QQ-insect-trial-1','seed':3,'log':log})
    page.get_by_text('試験記録を復元しました。').wait_for()
    page.select_option('#watch','10')
    for n,stage in [(0,'egg'),(2,'grub'),(6,'pupa'),(4,'fresh'),(1,'adult')]:
        page.evaluate("n=>{for(let j=0;j<n;j++)document.getElementById('five').click()}",n)
        page.locator('#kabuto').evaluate('e=>e.decode()')
        for selector in ['#kabuto','#stagePair img:last-child']:
            assert 'kabuto-'+stage in page.locator(selector).get_attribute('src'),stage
        if stage in ('fresh','pupa'):
            assert page.locator('#burrow').get_attribute('data-stage')=='chamber'
        page.locator('#scene').screenshot(path='/tmp/beetle-'+stage+'.png')
    assert page.locator('#burrow').get_attribute('data-stage')=='sap'
    page.locator('#materials button').filter(has_text='樹液の出る幹').click()
    assert page.locator('#burrow').get_attribute('data-stage')=='rest'
    page.check('#still')
    page.click('#automatic')
    assert not page.evaluate("document.querySelector('#kabuto').getAnimations().length")
    page.click('#observeNow')
    page.click('#breed')
    assert 'kabuto-egg' in page.locator('#kabuto').get_attribute('src')
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS kabuto stages, chamber, sap placement, non-award preview, next generation')
