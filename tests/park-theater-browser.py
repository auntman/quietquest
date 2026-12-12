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
        page.set_default_timeout(8000)
        page.set_viewport_size({'width':1366,'height':768})
        page.goto(url+'?view=demo&theme=park&time=night&event=fireworks&level=3&look=1')
        dialog=page.locator('#parkTheater')
        assert dialog.is_visible()
        assert dialog.locator('.park-lamp[href$="-night.webp"]').count()==6
        for grade in [1,2,3]:
            page.select_option('#parkLookGrade',str(grade))
            assert dialog.locator('.park-bed').count()==(9 if grade>=2 else 0)
            assert dialog.locator('.park-ornament').count()==(9 if grade>=3 else 0)
        page.check('#parkLookMotion')
        assert dialog.locator('.park-scenery').get_attribute('data-moving')=='yes'
        page.uncheck('#parkLookMotion')
        with page.expect_download() as png:
            page.click('#parkLookSave')
        if os.getenv('PARK_LAND'):
            png.value.save_as(os.getenv('PARK_LAND'))
            page.screenshot(path=os.getenv('PARK_LAND')+'.screen.png')
        assert png.value.path().read_bytes().startswith(b'\x89PNG')
        page.select_option('#parkLookTime','lake')
        assert dialog.locator('.park-lamp[href$="/lamp.webp"]').count()==6
        page.keyboard.press('Escape')
        wait_until(page,"!$('parkTheater').open&&!$('parkPanorama').children.length")
        assert page.input_value('#parkTime')=='night'
        page.select_option('#parkStyle','trial')
        page.click('#parkTrialBatch')
        page.click('#demoStart')
        page.click('#parkLook')
        assert page.inner_text('#demoStart')=='再開'
        assert page.locator('#parkLookGradeWrap').is_hidden()
        assert dialog.locator('.park-level').count()==page.locator('#demoPreview .park-level').count()
        page.click('#parkLookClose')
        page.emulate_media(reduced_motion='reduce')
        page.click('#parkLook')
        assert page.locator('#parkLookMotion').is_disabled()
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS isolated park theater, artwork levels, animation, still PNG, trial pause, reduced motion')
