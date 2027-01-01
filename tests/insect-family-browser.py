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
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'), args=['--no-sandbox'])
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept('次年度テスト') if dialog.type=='prompt' else dialog.accept())
    import json
    import time
    base=f'http://127.0.0.1:{server.server_port}/'
    page.goto(base+'insect-trail.html')
    page.set_default_timeout(7000)
    page.set_viewport_size({'width':1366,'height':768})
    def snapshot():
        with page.expect_download() as file:
            page.click('#save')
        return json.loads(file.value.path().read_text())
    def load(data):
        page.set_input_files('#load',{'name':'insect.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
    page.locator('details').last.locator('summary').click()
    page.click('#sampleStart')
    for i in range(4):
        page.locator('#sampleChoices button').nth(i).click()
        page.locator('#samplePair img').last.evaluate('e=>e.decode()')
        assert page.locator('#samplePair').get_attribute('class')=='event'+str(i+1)
    page.click('#sampleClose')
    assert snapshot()['log']==[]
    load({'format':'QQ-insect-trial-1','seed':3,'log':[[0,0,1]]})
    page.get_by_text('試験記録を復元しました。').wait_for()
    assert page.input_value('#watch')=='0'
    page.click('#observeNow')
    assert page.is_disabled('#observeNow')
    for n,step in [(2,1),(3,2),(3,3),(4,4)]:
        page.evaluate("n=>{for(let i=0;i<n;i++)document.getElementById('five').click()}",n)
        assert page.locator('#stagePair').get_attribute('class')=='event'+str(step)
        assert page.evaluate("document.querySelector('#stagePair img:last-child').getAnimations().length===1")
        if step==4:
            assert '白い翅' in page.inner_text('#compare')
        page.click('#observeNow')
        if step==1:
            assert '食べた跡' in page.inner_text('#compare')
            assert 'feeding' in page.locator('#scene').get_attribute('class')
            assert page.is_visible('#compare')
            old=snapshot()
            page.click('#replay')
            assert snapshot()==old
            page.locator('#stagePair img').last.evaluate('e=>e.decode()')
            page.locator('#nursery').screenshot(path='/tmp/nursery157.png')
            page.locator('#scene').screenshot(path='/tmp/scene157.png')
            page.locator('#materials button').filter(has_text='アブラナ').click()
            assert not page.locator('#scene.feeding').count() and page.is_hidden('#compare')
            page.click('#placeHere')
            assert page.locator('#scene.feeding').count()
    assert page.is_disabled('#breed')
    page.click('#five')
    page.click('#breed')
    assert '第2世代' in page.inner_text('#timing')
    page.click('#familyTitle')
    page.locator('#familyList li').first.wait_for()
    assert 'アブラナ' in page.inner_text('#familyList')
    assert page.locator('#familyList li').count()==2
    saved=snapshot()
    assert saved['format']=='QQ-insect-trial-2'
    page.click('#five')
    load(saved)
    page.wait_for_function("document.querySelector('#progress').textContent.includes('66回')")
    assert page.input_value('#watch')=='0'
    assert snapshot()==saved and '第2世代' in page.inner_text('#timing')
    load(dict(saved,log=saved['log']+[[3,0,2]]))
    page.get_by_text('復元できません。現在の試験記録を維持しました。').wait_for()
    assert snapshot()==saved
    page.emulate_media(reduced_motion='reduce')
    page.click('#five')
    page.click('#five')
    assert not page.evaluate("document.querySelector('#stagePair').getAnimations({subtree:true}).length")
    page.set_viewport_size({'width':375,'height':730})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS stages, habitat, history, JSON 1/2, invalid replay, reduced motion and narrow viewport')
