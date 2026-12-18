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
    page.goto(base+'/safari-trail.html?trial=route&focus=S14&sky=clear')
    page.set_viewport_size({'width':1366,'height':768})
    page.locator('.watch-bird').nth(2).wait_for()
    def animated(sel):
        return page.locator(sel).evaluate_all("ns=>ns.flatMap(n=>n.getAnimations().map(a=>a.animationName))")
    def challenge(keys):
        page.click('#watchTitle')
        before=page.evaluate("[get('labCount').textContent,get('bonusCount').textContent,get('count').textContent]")
        for i,k in enumerate(keys):
            choices=page.locator('#watchChoices button')
            choices.nth((k+1)%3).click()
            assert not page.locator('.watch-target').count()
            choices.nth(k).click()
            assert page.locator('#wild button').nth(k).evaluate("n=>n.classList.contains('watch-target')")
            if i==0:page.locator('#scene').screenshot(path='/tmp/watch-'+str(keys)+'.png')
            page.click('#watchNext')
        assert before==page.evaluate("[get('labCount').textContent,get('bonusCount').textContent,get('count').textContent]")
        page.click('#watchTitle')
    assert animated('.bird-head')==['bird-look']*3, errors
    page.evaluate("""()=>document.querySelectorAll('.bird-head').forEach(n=>{
        const a=n.getAnimations()[0];a.currentTime=a.effect.getTiming().duration*.32;
    })""")
    page.locator('#scene').screenshot(path='/tmp/bird-motion.png')
    for b in page.locator('#wild button').all():
        b.click()
        page.click('#detail')
        assert page.locator('#detailView').is_visible()
        page.click('#detail')
    page.click('#underwater')
    assert page.locator('.below').count()==2
    page.check('#skyLight')
    assert not animated('.bird-head')
    page.uncheck('#skyLight')
    page.click('#still')
    assert not animated('.bird-head')
    challenge([1,2,0])
    page.click('#plain')
    page.select_option('#skyPreview','morning')
    assert page.locator('#flock img').count()==6
    assert not animated('#flock img')
    challenge([1,0,2])
    page.click('#still')
    assert animated('#flock img').count('follow-leader')==6
    page.emulate_media(reduced_motion='reduce')
    assert not animated('#flock img')
    page.select_option('#skyPreview','dry')
    assert not page.locator('#flock img').count()
    page.click('#watchTitle')
    page.locator('#flock img').first.wait_for()
    page.click('#water')
    assert page.is_hidden('#watch') and not page.locator('#flock img').count()
    page.locator('#stops button').nth(2).click()
    page.locator('.watch-bird').nth(2).wait_for()
    assert not animated('.bird-head')
    page.click('#watchTitle')
    for width in [1024,390]:
        page.set_viewport_size({'width':width,'height':720})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.goto(base+'/safari-trail.html?focus=S14')
    assert page.is_hidden('#watch') and not page.locator('.bird-head').count()
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS bird masks, zoom, observation prompts, herd, reduced motion and isolation')
