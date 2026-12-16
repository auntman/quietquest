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
    page.set_default_timeout(8500)
    base=f'http://127.0.0.1:{server.server_port}'
    page.goto(base+'/safari-trail.html?area=water')
    assert page.inner_text('#areaName')=='命の水辺'
    page.locator('.drinking').wait_for()
    assert page.locator('.drink').evaluate('im=>im.getAnimations().length===1')
    page.click('#still')
    assert page.locator('.drink').evaluate('im=>!im.getAnimations().length')
    page.click('#still')
    page.emulate_media(reduced_motion='reduce')
    assert page.locator('.drink').evaluate('im=>!im.getAnimations().length')
    page.emulate_media(reduced_motion='no-preference')
    def loaded():
        page.evaluate('async()=>await Promise.all([...document.images].filter(im=>im.src).map(im=>im.decode()))')
    for i in range(3):
        page.locator('#stops button').nth(i).click()
        loaded()
        assert page.locator('#wild button').count()==3
        for b in page.locator('#wild button').all():
            b.click()
            loaded()
            if b.get_attribute('data-species')=='S09':
                page.click('#drinkStep')
                loaded()
                assert page.get_attribute('#portrait','src').endswith('drink.webp')
            else:
                assert not page.is_visible('#drinkStep')
            assert page.get_attribute('#source','href').startswith('https://')
        if i:
            assert page.get_attribute('#underwater','aria-pressed')=='false'
            page.click('#underwater')
            assert page.is_visible('#waterNote')
            assert page.locator('.below').evaluate_all('ns=>ns.length>=2 && ns.every(n=>Number(getComputedStyle(n).opacity)>0)')
            if os.getenv('SAFARI_REVIEW') and i==1:
                page.locator('#scene').screenshot(path='/tmp/cutaway93.png',animations='disabled')
            page.click('#underwater')
        if os.getenv('SAFARI_REVIEW'):
            page.locator('.layout').screenshot(path=f'/tmp/water93-{i}.png',animations='disabled')
    assert page.locator('#entries button:enabled').count()==8
    for name in ['ゾウ','ウォーターバック','クラハシコウ','ワニ','サンショクウミワシ','カバ','アフリカハゲコウ','アフリカスイギュウ']:
        page.locator('#choices').get_by_text(name,exact=True).click()
        assert '見つけたね' in page.inner_text('#answer')
        page.click('#nextClue')
    page.click('#plain')
    assert not page.is_visible('#challenge') and page.locator('#entries button:enabled').count()==0
    page.click('#wild button:first-child')
    page.click('#water')
    assert page.is_visible('#challenge') and page.locator('#entries button:enabled').count()==8
    page.click('#windowView')
    for width in [1366,1024,768,390]:
        page.set_viewport_size({'width':width,'height':700})
        for j in range(3):
            page.locator('#stops button').nth(j).click()
            loaded()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert page.locator('#wild button').evaluate_all("""ns=>ns.every(n=>{
              const a=n.getBoundingClientRect(),b=n.closest('#scene').getBoundingClientRect();
              return a.left>=b.left&&a.right<=b.right&&a.top>=b.top&&a.bottom<=b.bottom
            })"""),(width,j)
    page.click('#plain')
    assert not page.is_visible('#underwater')
    assert page.locator('#entries button:enabled').count()==1
    page.reload()
    assert page.locator('#entries button:enabled').count()==0
    assert not errors,errors
    browser.close()
server.shutdown()
