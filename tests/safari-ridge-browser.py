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
    page.goto(base+'/safari-trail.html?area=ridge')
    assert page.inner_text('#areaName')=='岩山の見晴らし台'
    assert page.is_visible('#ridgeInfo')
    for i in range(3):
        page.locator('#stops button').nth(i).click()
        assert not page.is_visible('#detailView')
        assert page.locator('#scene.dusk').count()==int(i==2)
        for b in page.locator('#wild button').all():
            b.click()
            assert page.locator('#portrait').evaluate("async im=>{await im.decode();return im.naturalWidth>0}")
            page.click('#detail')
            assert page.is_visible('#detailView') and not page.is_visible('#portrait')
            assert page.locator('#detailView').evaluate("c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>100)")
            if os.getenv('SAFARI_REVIEW'):
                page.locator('#lens').screenshot(path='/tmp/detail-'+b.get_attribute('data-species')+'.png')
            page.click('#detail')
            assert page.is_visible('#portrait')
        page.evaluate('async()=>await Promise.all([...document.images].filter(im=>im.src).map(im=>im.decode()))')
        if os.getenv('SAFARI_REVIEW'):
            page.locator('.layout').screenshot(path=f'/tmp/ridge95-{i}.png',animations='disabled')
    assert page.locator('#entries button:enabled').count()==8
    for name in ['クリップスプリンガー','ラーテル','シロエリハゲワシ','ケープハイラックス','ツチブタ','アヌビスヒヒ','アフリカタテガミヤマアラシ','セグロジャッカル']:
        page.locator('#choices').get_by_text(name,exact=True).click()
        assert '見つけたね' in page.inner_text('#answer')
        page.click('#nextClue')
    page.click('#windowView')
    for width in [1366,1024,768,390]:
        page.set_viewport_size({'width':width,'height':700})
        for j in range(3):
            page.locator('#stops button').nth(j).click()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert page.locator('#wild button').evaluate_all("""ns=>ns.every(n=>{
              const a=n.getBoundingClientRect(),b=n.closest('#scene').getBoundingClientRect();
              return a.left>=b.left&&a.right<=b.right&&a.top>=b.top&&a.bottom<=b.bottom
            })"""),(width,j)
    for key in ['plain','water','woods','ridge']:
        page.click('#'+key)
        assert page.locator('#entries button:enabled').count()==(8 if key=='ridge' else 0)
    page.click('#S29')
    page.click('#detail')
    page.click('#water')
    assert not page.is_visible('#detailView') and not page.is_visible('#ridgeInfo')
    page.click('#ridge')
    page.reload()
    page.wait_for_selector('#ridgeInfo')
    assert page.locator('#entries button:enabled').count()==0
    assert not errors,errors
    browser.close()
server.shutdown()
