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
    for key,i,z in [('anax',22,2),('locust',30,3)]:
        page.goto(base+'insect-trail.html?preview='+key,timeout=60000)
        page.emulate_media(reduced_motion='reduce')
        assert page.input_value('#sampleSpecies')==str(i)
        assert page.locator('#sampleChoices button:visible').count()==3
        for n in (0,1,3):
            page.locator('#sampleChoices button').nth(n).click()
            page.evaluate("Promise.all([...document.querySelectorAll('#samplePair img')].map(im=>im.decode()))")
            assert '蛹' not in page.inner_text('#sampleLabel')
            assert page.locator('#samplePair img').count()==2
        page.locator('#sampleDialog').screenshot(path='/tmp/'+key+'158.png')
        page.click('#sampleClose')
        page.locator('details').last.locator('summary').click()
        assert not snapshot()['log']
        log=page.evaluate("""i=>{
          const s=InsectTrial.fresh(3);
          while(!s.seen[i]&&s.total<2000)InsectTrial.act(s,[0,-1,1]);
          return s.log;
        }""",i)
        load({'format':'QQ-insect-trial-1','seed':3,'log':log})
        page.get_by_text('試験記録を復元しました。').wait_for()
        page.select_option('#watch',str(i))
        for step,phase in [(0,'egg'),(2,'nymph'),(6,'adult')]:
            page.evaluate("n=>{for(let j=0;j<n;j++)document.getElementById('five').click()}",step)
            page.locator('#areas button').nth(z).click()
            page.locator('#wildlife').evaluate('e=>e.decode()')
            assert page.locator('#wildlife').get_attribute('data-form')==key+'-'+phase
            assert phase in page.locator('#stagePair img').last.get_attribute('src')
            assert not page.evaluate("document.querySelector('#wildlife').getAnimations().length")
            page.locator('#scene').screenshot(path='/tmp/'+key+phase+'.png')
        page.emulate_media(reduced_motion='no-preference')
        page.wait_for_function("document.querySelector('#wildlife').getAnimations().length===1")
        page.check('#still')
        assert not page.evaluate("document.querySelector('#wildlife').getAnimations().length")
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS preview, no awards, 6 sprites in nursery and habitat, still and reduced motion')
