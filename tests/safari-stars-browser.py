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
    page.goto(base+'/safari-trail.html?area=stars')
    assert page.is_visible('#routeNote')
    for area,answers in [('stars',['星紋のシマウマ','天空のゾウ','黄金のライオン','虹角のレイヨウ']),('special',['草原を渡る大群','黒いヒョウ','水辺の親子','白いライオン'])]:
        page.click('#'+area)
        assert page.locator('#entries button:enabled').count()==0
        assert page.locator('#stops button').count()==4
        for i in range(4):
            page.locator('#stops button').nth(i).click()
            page.click('#wild button')
            page.evaluate('''async()=>{
              const bg=new Image();
              bg.src=getComputedStyle(document.querySelector('#scene')).backgroundImage.slice(5,-2);
              await Promise.all([bg,...document.images].filter(im=>im.src).map(im=>im.decode()))
            }''')
            assert page.is_visible('#source')==(area=='special')
            assert page.locator('#flock img').count()==([15,1,0,0][i] if area=='special' else 0)
            assert page.locator('#entries button:enabled').count()==i+1
            if os.getenv('SAFARI_REVIEW'):
                page.locator('#scene').screenshot(path=f'/tmp/{area}97-{i}.png',animations='disabled')
            page.click('#detail')
            assert page.is_visible('#detailView')
            page.click('#detail')
        for name in answers:
            page.locator('#choices').get_by_text(name,exact=True).click()
            assert '見つけたね' in page.inner_text('#answer')
            page.click('#nextClue')
        page.click('#windowView')
        for width in [1366,1024,768,390]:
            page.set_viewport_size({'width':width,'height':710})
            for i in range(4):
                page.locator('#stops button').nth(i).click()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert page.locator('#wild button').evaluate('''n=>{
                  const a=n.getBoundingClientRect(),b=n.closest('#scene').getBoundingClientRect()
                  return a.left>=b.left&&a.right<=b.right&&a.top>=b.top&&a.bottom<=b.bottom
                }''')
        page.set_viewport_size({'width':1280,'height':720})
        page.click('#windowView')
    page.click('#plain')
    assert page.locator('#entries button:enabled').count()==0
    assert not page.is_visible('#routeNote')
    page.click('#stars')
    assert page.locator('#entries button:enabled').count()==4
    assert page.locator('#wild img').evaluate('im=>im.getAnimations().length===1')
    page.click('#still')
    assert page.locator('#wild img').evaluate('im=>!im.getAnimations().length')
    page.click('#still')
    page.emulate_media(reduced_motion='reduce')
    assert page.locator('#wild img').evaluate('im=>!im.getAnimations().length')
    page.reload()
    page.wait_for_selector('#routeNote')
    assert page.locator('#entries button:enabled').count()==0
    assert not errors,errors
    browser.close()
server.shutdown()
