"""Freshwater preview regression."""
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


with http.server.ThreadingHTTPServer(('127.0.0.1',0), functools.partial(Handler,directory=ROOT)) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url = os.getenv('BASE_URL') or f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        proxy = {'server':os.environ['HTTPS_PROXY']} if os.getenv('BASE_URL') and os.getenv('HTTPS_PROXY') else None
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'],proxy=proxy)
        p = browser.new_page(ignore_https_errors=True)
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(6000)
        response=p.goto(url+'aquarium-fresh.html?t='+str(time.time_ns()))
        assert response.ok, response.status
        assert p.evaluate('document.querySelector("#water").naturalWidth') == 1504
        def pose():
            return p.locator('#school use').first.get_attribute('transform')
        before=pose()
        p.wait_for_timeout(300)
        assert before != pose()
        for width in [1366,360]:
            p.set_viewport_size(dict(width=width,height=768))
            for stage in ['eggs','fry','adult']:
                p.click('[data-id='+stage+']')
                assert p.locator('#detail').get_attribute('href')=='#'+stage
                assert p.locator('#cluster').is_visible()==(stage=='eggs')
                assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
                for mode,count in [('通常',7),('軽量',4),('静止',7)]:
                    p.select_option('#quality',label=mode)
                    assert p.locator('#school use:visible').count()==(0 if stage=='eggs' else count)
                before=pose()
                p.wait_for_timeout(160)
                assert pose()==before
        p.emulate_media(reduced_motion='reduce')
        p.select_option('#quality',label='通常')
        before=pose()
        p.wait_for_timeout(250)
        assert pose()==before
        assert p.evaluate('localStorage.length+sessionStorage.length')==0
        assert not errors,errors
        print('PASS freshwater',url)
