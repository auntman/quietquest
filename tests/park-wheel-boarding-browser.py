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
        page.goto(url+'?view=demo&theme=park&look=1&focus=wheel&boarding=wheel')
        pane=page.locator('#parkPanorama')
        assert page.is_checked('#parkLookBoarding')
        for light in ['lake','night']:
            page.select_option('#parkLookTime',light)
            assert pane.locator('.park-cabin').count()==12
            assert pane.locator('.park-wheel-seat').count()==1
            for t,seat,walk in [('51000','0','1'),('55800','0','1'),('59400','1','0'),('12000','1','0')]:
                page.select_option('#parkWheelMoment',t)
                assert not page.is_checked('#parkLookMotion')
                result=page.evaluate("""()=>{const svg=$('parkPanorama').firstChild,still=parkStill(svg);
                    const q=x=>svg.querySelector(x),f=x=>still.querySelector(x);
                    return [getComputedStyle(q('.park-wheel-seat')).opacity,getComputedStyle(q('.park-wheel-platform')).opacity,
                    f('.park-wheel-seat').getAttribute('opacity'),f('.park-wheel-platform').getAttribute('opacity'),
                    [...svg.querySelectorAll('.park-cabin')].every(c=>{const m=c.getCTM();return Math.abs(Math.atan2(m.b,m.a))<.0001})]}""")
                assert result==[seat,walk,seat,walk,True],result
            with page.expect_download() as png:
                page.click('#parkLookSave')
            assert png.value.path().read_bytes().startswith(b'\x89PNG')
        page.uncheck('#parkLookVisitors')
        assert not pane.locator('.park-wheel-seat,.park-wheel-platform').count()
        assert not page.is_visible('#parkWheelMoment')
        page.check('#parkLookVisitors')
        page.uncheck('#parkLookBoarding')
        assert not pane.locator('.park-wheel-seat,.park-wheel-platform').count()
        page.check('#parkLookBoarding')
        page.emulate_media(reduced_motion='reduce')
        assert pane.locator('.park-wheel-platform').first.evaluate('el=>getComputedStyle(el).opacity')=='0'
        page.click('#parkLookClose')
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS optional wheel boarding, scene selection, upright cabins, still export, visitors and reduced motion')
