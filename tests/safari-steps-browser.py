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
    page.goto(base+'/safari-trail.html?area=special')
    def loaded():
        page.evaluate('async()=>await Promise.all([...document.images].filter(im=>im.src).map(im=>im.decode()))')
    def count():
        return page.locator('#scene').evaluate("s=>s.getAnimations({subtree:true}).length")
    def left(sel):
        return page.locator(sel).bounding_box()['x']
    def shot(sel,name):
        if os.getenv('SAFARI_REVIEW'):
            page.locator(sel).screenshot(path='/tmp/'+name+'.png')
    assert page.is_visible('#sequence')
    page.click('#replay')
    assert count()==16
    page.click('#still')
    assert not count() and not page.is_visible('#replay')
    for scene in range(2):
        page.locator('#stops button').nth(scene).click()
        positions=[]
        for step in range(3):
            page.locator('#frames button').nth(step).click()
            loaded()
            assert count()==0
            assert page.locator('#frames [aria-pressed=true]').count()==1
            positions.append((left('#flock img:first-child'),left('#wild button')))
            shot('#scene',f'scene98-{scene}-{step}')
        assert positions[0][0]>positions[2][0] and positions[0][1]>positions[1][1]>positions[2][1]
        page.click('#ages summary')
        page.locator('#ageRows img').first.wait_for()
        loaded()
        assert page.locator('#ageRows img').count()==[4,3][scene]
        shot('#ages',f'ages98-{scene}')
        assert page.locator('#entries button:enabled').count()==0
    page.click('#still')
    page.click('#replay')
    assert count()==2
    page.wait_for_timeout(4400)
    assert count()==0
    assert page.get_attribute('#flock img','src').endswith('/drink.webp')
    assert page.get_attribute('#wild img','src').endswith('elephant-young.webp')
    page.click('#replay')
    page.emulate_media(reduced_motion='reduce')
    page.locator('#replay').wait_for(state='hidden')
    assert count()==0
    page.click('#wild button')
    assert page.locator('#entries button:enabled').count()==1
    for width in [1366,1024,768,390]:
        page.set_viewport_size({'width':width,'height':740})
        for b in page.locator('#frames button').all():
            b.click()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.emulate_media(reduced_motion='no-preference')
    for _ in range(5):
        page.locator('#stops button').first.click()
        page.click('#replay')
        assert count()==16
        page.locator('#stops button').nth(1).click()
        assert count()==2
    page.click('#plain')
    assert not page.is_visible('#sequence') and not page.is_visible('#ages')
    assert page.locator('#flock img,#ageRows img,#frames button').count()==0
    page.click('#special')
    page.click('#E02')
    assert page.inner_text('#spot')=='親子'
    page.click('#still')
    for route,expected in [('plain',{'S01','S02','S03'}),('water',{'S09','S10','S11'}),('woods',{'S17','S19','S23'})]:
        page.click('#'+route)
        checked=set()
        for stop in page.locator('#stops button').all():
            stop.click()
            for b in page.locator('#wild button').all():
                b.click()
                code=b.get_attribute('data-species')
                if code not in expected:
                    assert not page.is_visible('#ages')
                    continue
                if not page.locator('#ages').evaluate('a=>a.open'):
                    page.click('#ages summary')
                page.locator('#ageRows img').first.wait_for()
                loaded()
                assert page.locator('#ageRows img').count()==(3 if code=='S09' else 2)
                checked.add(code)
        assert checked==expected
    assert not errors,errors
    browser.close()
server.shutdown()
