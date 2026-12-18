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
    page.goto(base+'/?view=demo&theme=safari')
    page.click('#trailLink')
    page.wait_for_url('**/safari-trail.html')
    page.evaluate("localStorage.setItem('test-key','original')")
    for i in range(3):
        page.locator('#stops button').nth(i).click()
        page.evaluate('async()=>await Promise.all([...document.images].filter(im=>im.src).map(im=>im.decode()))')
        if os.getenv('SAFARI_REVIEW'):
            page.screenshot(path='/tmp/trail92-'+str(i)+'.png',animations='disabled')
        assert page.locator('#wild button').count()==3
        for b in page.locator('#wild button').all():
            b.click()
            assert page.locator('#portrait').evaluate("async im=>{await im.decode();return im.naturalWidth>0&&im.clientWidth>0}")
            assert page.locator('#source').get_attribute('href').startswith('https://')
    assert page.locator('#entries button:enabled').count()==8
    for target in ['チーター','オグロヌー','ダチョウ','ブチハイエナ','シマウマ','イボイノシシ','ライオン','トムソンガゼル']:
        page.locator('#choices button').filter(has_not_text=target).first.click()
        assert '見比べて' in page.inner_text('#answer')
        page.locator('#choices').get_by_text(target,exact=True).click()
        assert '見つけたね' in page.inner_text('#answer')
        page.click('#nextClue')
    page.click('#windowView')
    assert not page.is_visible('#jeep')
    for j in range(3):
        page.locator('#stops button').nth(j).click()
        page.locator('#wild button').first.click()
        page.evaluate('async()=>await Promise.all([...document.images].filter(im=>im.src).map(im=>im.decode()))')
        assert page.locator('#wild button').evaluate_all("""ns=>ns.every(n=>{
          const a=n.getBoundingClientRect(),b=n.closest('#scene').getBoundingClientRect();
          return a.left>=b.left&&a.right<=b.right&&a.top>=b.top&&a.bottom<=b.bottom
        })""")
        if os.getenv('SAFARI_REVIEW'):
            page.locator('.layout').screenshot(path=f'/tmp/window92-{j}.png',animations='disabled')
    page.click('#windowView')
    assert page.is_visible('#jeep')
    for b in page.locator('#entries button').all():
        b.click()
        assert page.inner_text('#animal')==b.inner_text().strip()
    page.click('#play')
    if os.getenv('SAFARI_TIMER'):
        page.wait_for_timeout(31000)
        assert page.inner_text('#spot')=='草原の入口'
    assert page.get_attribute('#play','aria-pressed')=='true'
    page.click('#wild button:first-child')
    assert page.get_attribute('#play','aria-pressed')=='false'
    page.click('#still')
    assert page.is_disabled('#play')
    for width in [1366,1024,768,390]:
        page.set_viewport_size({'width':width,'height':700})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
    page.reload()
    assert page.locator('#entries button:enabled').count()==0
    assert page.evaluate("localStorage.getItem('test-key')")=='original'
    codes=page.evaluate('Object.values(routes).flatMap(r=>Object.keys(r.guide))')
    expected={f'{kind}{i:02d}' for kind,count in [('S',40),('F',4),('E',4)] for i in range(1,count+1)}
    assert len(codes)==48 and set(codes)==expected
    for code in codes:
        page.goto(base+'/safari-trail.html?focus='+code)
        assert page.evaluate('code=>fieldGuide[code][0]===get("animal").textContent && seen.size===1 && seen.has(code)',code),code
        page.evaluate('get("portrait").decode()')
    page.goto(base+'/safari-trail.html?focus=constructor')
    assert page.evaluate('seen.size===0 && area==="plain"')
    assert page.evaluate("localStorage.getItem('test-key')")=='original'
    assert not errors,errors
    browser.close()
server.shutdown()
