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
        page.add_init_script("let seed=21;Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)")
        page.set_default_timeout(9000)
        page.goto(url+'?view=demo&theme=park&time=night&mode=trial&album=1&event=auto')
        assert page.locator('#parkCollection button:disabled').count()==9
        assert page.locator('#parkCard').is_disabled()
        page.click('#parkTrialStep')
        wait_until(page,"$('parkCollection').querySelectorAll('button:enabled').length===1")
        assert page.locator('#parkBadges [data-earned=true]').count()==1
        assert '初建設' in page.inner_text('#parkRecord')
        with page.expect_download() as png:
            page.click('#parkCard')
        assert png.value.suggested_filename.endswith('-card.png')
        page.click('#parkTrialBalance summary')
        page.select_option('#parkTrialRescue','ramp')
        page.fill('#parkTrialThreshold','5')
        for _ in range(40):
            page.click('#parkTrialBatch')
            if page.locator('#parkBadges [data-earned=true]').count()==6:
                break
        assert page.locator('#parkBadges [data-earned=true]').count()==6
        assert page.locator('#demoPreview .park-level[data-level="3"]').count()==9
        for i in range(9):
            page.locator('#parkCollection button').nth(i).click()
            assert '改良完了' in page.inner_text('#parkRecord')
            assert page.locator('#parkPair img[src*="/grand/"]').count()==2
            assert page.evaluate("""async()=>{
              const imgs=[$('parkPairDay'),$('parkPairNight')];
              await Promise.all(imgs.map(i=>i.decode()));
              return imgs[0].src.replace('.webp','-night.webp')===imgs[1].src;
            }""")
        assert page.locator('#demoPreview .park-lamp').count()==6
        with page.expect_download() as png:
            page.click('#parkCard')
        assert png.value.suggested_filename.endswith('-certificate.png')
        raw=png.value.path().read_bytes()
        assert int.from_bytes(raw[16:20],'big')==1800 and int.from_bytes(raw[20:24],'big')==1280
        if os.getenv('PARK_CARD'):
            png.value.save_as(os.getenv('PARK_CARD'))
        page.select_option('#parkWeather','rain')
        assert page.locator('#demoPreview .park-guest').count()<6
        page.click('#demoReset')
        assert page.locator('#parkCard').is_disabled()
        assert page.locator('#parkBadges [data-earned=true]').count()==0
        assert not page.locator('#parkPair').is_visible()
        assert page.evaluate("async()=>!localStorage.length&&!(await indexedDB.databases()).length")
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS park trial album, six badges, card, certificate, weather, reset, no classroom storage')
