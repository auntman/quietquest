"""Station stops, walking to the platform and garden development."""
import functools
import http.server
import os
from pathlib import Path
import shutil
import threading
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def wait_until(page, predicate):
    deadline = time.monotonic() + 8
    while time.monotonic() < deadline:
        if page.evaluate(predicate):
            return
        page.wait_for_timeout(40)
    raise AssertionError(predicate)



with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT)) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
        page = browser.new_page()
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.set_default_timeout(8000)
        page.set_viewport_size({'width':1366,'height':768})
        page.goto(url+'?view=demo&theme=park&look=1&level=3&focus=station')
        assert page.input_value('#parkFocus')=='station'
        pane=page.locator('#parkPanorama')
        def frame(t):
            return page.evaluate("""t=>{
             const svg=$('parkPanorama').firstChild;
             svg.querySelectorAll('.park-car,.park-platform,.park-passenger').forEach(c=>c.getAnimations()[0].currentTime=t);
             const css=q=>getComputedStyle(svg.querySelector(q));
             const still=parkStill(svg);
             return [css('.park-car').transform,css('.park-platform').opacity,css('.park-passenger').opacity,
               still.querySelector('.park-platform').getAttribute('opacity'),still.querySelector('.park-passenger').getAttribute('opacity')]
            }""",t)
        for light in ['lake','night']:
            page.select_option('#parkLookTime',light)
            page.check('#parkLookMotion')
            page.wait_for_timeout(400)
            page.uncheck('#parkLookMotion')
            page.wait_for_timeout(160)
            assert pane.locator('.park-passenger').count()==3
            for t in [0,5400,15000,15960,16900,17670,18800,19000]:
                a=frame(t)
                if t==0:
                    first=a
                if t==5400:
                    assert a[0]!=first[0]
                else:
                    assert a[0]==first[0],(a,first)
                assert a[1:3]==a[3:]
                if t in [15960,17670]:
                    assert a[1:3]==['1','0']
                if t in [0,18800,19000]:
                    assert a[1:3]==['0','1']
                if os.getenv('STATION') and t in [0,5400,15960,17670]:
                    with page.expect_download() as d:
                        page.click('#parkLookSave')
                    d.value.save_as(f'/tmp/s66-{light}-{t}.png')
            for area in ['garden','all','station']:
                page.select_option('#parkFocus',area)
                if os.getenv('STATION') and area!='station':
                    with page.expect_download() as d:
                        page.click('#parkLookSave')
                    d.value.save_as(f'/tmp/s66-{light}-{area}.png')
        assert page.evaluate('''()=>new Set([...$('parkPanorama').querySelectorAll('.park-car')].map(c=>new DOMMatrix(getComputedStyle(c).transform).f)).size===1''')
        page.check('#parkLookMotion')
        page.select_option('#parkMoment','15960')
        assert not page.is_checked('#parkLookMotion')
        assert pane.locator('.park-platform').first.evaluate('el=>getComputedStyle(el).opacity')=='1'
        page.select_option('#parkMoment','18800')
        assert pane.locator('.park-passenger').first.evaluate('el=>getComputedStyle(el).opacity')=='1'
        page.uncheck('#parkLookVisitors')
        assert not page.is_visible('#parkMoment')
        assert not pane.locator('.park-passenger,.park-platform').count()
        page.check('#parkLookVisitors')
        page.emulate_media(reduced_motion='reduce')
        assert pane.locator('.park-platform').first.evaluate('el=>getComputedStyle(el).opacity')=='0'
        page.click('#parkLookClose')
        wait_until(page,"!$('parkPanorama').children.length")
        for n in range(10):
            page.select_option('#parkCount',str(n))
            assert page.locator('#demoPreview .park-garden').count()==(8 if n>=8 else 6 if n>=5 else 1 if n>=3 else 0)
        assert not errors,errors
        assert page.evaluate('!localStorage.length')
        browser.close()
    server.shutdown()
print('PASS platform and seat transitions, stop, export pose, visitors, reduced motion, paths and arches')
