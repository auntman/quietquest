"""Check all upgraded illustrations in preview, static mode and exported views."""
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
        page.goto(url+'?view=demo&theme=park&time=night&look=1&level=3&focus=castle')
        assert page.input_value('#parkFocus')=='castle'
        root=page.locator('#parkPanorama')
        grand='image[href*="/grand/"]'
        for light in ['lake','sunset','night']:
            page.select_option('#parkLookTime',light)
            for grade in ['1','2','3']:
                page.select_option('#parkLookGrade',grade)
                assert root.locator(grand).count()==(9 if grade=='3' else 0)
                assert root.locator('.park-ride').count()==9
                if grade!='3':
                    continue
                assert root.locator('.park-addition').count()==3
                assert root.locator(grand).evaluate_all("""async images=>{
                  await Promise.all(images.map(im=>{const pic=new Image();pic.src=im.href.baseVal;return pic.decode()}));
                  return images.every(im=>im.href.baseVal.endsWith('-night.webp')===($('parkLookTime').value==='night'))
                }""")
                for area in ['castle','shops','stage','all']:
                    page.select_option('#parkFocus',area)
                    if area in ['castle','all'] and light!='sunset':
                        with page.expect_download() as png:
                            page.click('#parkLookSave')
                        assert png.value.path().read_bytes().startswith(b'\x89PNG')
                        if os.getenv('GRAND'):
                            png.value.save_as('/tmp/qq65-'+light+'-'+area+'.png')
        page.click('#parkLookClose')
        wait_until(page,"!$('parkPanorama').children.length")
        page.select_option('#parkMotion','off')
        assert page.locator('#demoPreview '+grand).count()==9
        page.click('#parkInspect summary')
        for i in range(9):
            page.select_option('#parkDetail',index=i)
            assert page.evaluate("""async()=>{await $('parkGrandImage').decode();return $('parkGrandImage').alt.length>0}""")
        assert not errors,errors
        assert page.evaluate('!localStorage.length')
        browser.close()
    server.shutdown()
print('PASS 9 grand designs, daylight, sunset, night, levels, export and original art')
