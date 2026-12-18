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
    page.goto(base+'/safari-trail.html?trial=route&sky=dry&focus=S09')
    page.locator('.drinking').wait_for()
    def animations(selector):
        return page.locator(selector).evaluate_all('ns=>ns.flatMap(n=>n.getAnimations().map(a=>a.animationName))')
    assert animations('.trunk-ring')==['trunk-waves'],errors
    page.click('#still')
    for stop in range(3):
        page.locator('#stops button').nth(stop).click()
        page.evaluate("window.first=get('wild').firstChild")
        for sky,level in [('dry','low'),('clear','high'),('morning','rising'),('evening','falling')]:
            page.select_option('#skyPreview',sky)
            assert page.get_attribute('#scene','data-bank')==level
            assert page.evaluate("window.first===get('wild').firstChild")
            assert not animations('#wild *'),animations('#wild *')
            if sky in ['dry','clear']:
                page.locator('#scene').screenshot(path=f'/tmp/bank{stop}{sky}.png')
    page.locator('#stops button').nth(1).click()
    page.select_option('#skyPreview','clear')
    page.click('#still')
    assert animations('.surface img,.submerged img')==['hippo-rise']*2
    assert animations('[data-species=S11]')==['croc-glide']
    page.click('#underwater')
    assert page.locator('.submerged img').evaluate('n=>Number(getComputedStyle(n).opacity)>0')
    page.evaluate("""()=>{for(const a of get('wild').getAnimations({subtree:true})){a.currentTime=8100}}""")
    assert page.evaluate("""()=>{
      const y=s=>document.querySelector(s).getBoundingClientRect().top;
      return y('.surface img')===y('.submerged img')&&y('.surface img')<y('.surface')
    }""")
    page.check('#skyLight')
    assert not animations('#wild *'),animations('#wild *')
    page.emulate_media(reduced_motion='reduce')
    page.uncheck('#skyLight')
    assert not animations('#wild *'),animations('#wild *')
    page.click('#plain')
    assert not page.get_attribute('#scene','data-bank') and page.is_hidden('#bankNote')
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS bank, fixed masks, motion, isolation')
