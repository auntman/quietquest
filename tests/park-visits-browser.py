"""Review park visits and snapshots."""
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
        page.goto(url+'?view=demo&theme=park&look=1&focus=carousel&boarding=carousel')
        pane=page.locator('#parkPanorama')
        for light in ['lake','night']:
            page.select_option('#parkLookTime',light)
            for t,seat in [('13600','0'),('15700','0'),('17700','1'),('4500','1')]:
                page.select_option('#parkPonyMoment',t)
                a=page.evaluate("""()=>{const p=$('parkPanorama').firstChild,s=parkStill(p);
                  return ['.park-mounted','.park-pony-walk','.park-empty'].map(q=>s.querySelector(q).getAttribute('opacity')).concat(getComputedStyle(p.querySelector('.park-pony')).transform)}""")
                assert a[:3]==[seat,str(1-int(seat)),str(1-int(seat))],a
                if t=='13600':stop=a[3]
                assert (stop==a[3])==(t!='4500'),a
                if light=='lake':
                    with page.expect_download() as d:
                        page.click('#parkLookSave')
                    d.value.save_as('/tmp/pony-'+t+'.png')
        page.uncheck('#parkLookVisitors')
        assert not pane.locator('.park-mounted,.park-pony-walk').count()
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS visits')
