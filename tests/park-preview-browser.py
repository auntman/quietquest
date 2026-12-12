"""Exercise the park preview on a same-origin HTTP server."""
import functools
import http.server
import mimetypes
import os
from pathlib import Path
import shutil
import subprocess
import threading
import time
from urllib.parse import urlsplit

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
        page.goto(url+'?view=demo&theme=park&time=night')
        root=page.locator('#demoPreview')
        assert root.locator('.park-ride').count()==9
        assert root.locator('.park-guest').count()==6
        page.click('#parkInspect summary')
        for time in ['night','sunset','lake']:
            page.select_option('#parkTime',time)
            for i in range(9):
                page.select_option('#parkDetail',index=i)
                assert page.evaluate("""async()=>{const im=$('parkDetailImage');await im.decode();
                   return im.src.endsWith('-night.webp')===($('parkTime').value==='night')}""")
            assert root.locator('.park-ride[href$="-night.webp"]').count()==(9 if time=='night' else 0)
            with page.expect_download() as png:
                page.click('#parkSave')
            raw=png.value.path().read_bytes()
            assert raw.startswith(b'\x89PNG') and int.from_bytes(raw[16:20],'big')==1600 and int.from_bytes(raw[20:24],'big')==700
        for n in range(10):
            page.select_option('#parkCount',str(n))
            assert root.locator('.park-ride').count()==n
        page.uncheck('#parkVisitors')
        assert not root.locator('.park-guest').count()
        page.select_option('#parkStyle','classic')
        assert not root.locator('.park-scenery').count()
        assert root.locator('.creature').count()==9
        page.select_option('#parkStyle','art')
        page.click('#demoReset')
        assert not root.locator('.park-ride').count()
        page.select_option('#demoTheme','flowers')
        assert page.locator('#parkControls').is_hidden()
        assert not root.locator('.park-scenery').count()
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS 9 park attractions, 3 times, 10 layouts, visitor controls, PNG and classic mode')
