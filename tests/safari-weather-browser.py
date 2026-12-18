"""Scenery, motion policy and isolation of view previews."""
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
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.set_default_timeout(8000)
        page.goto(url+'safari-trail.html?trial=route')
        page.set_viewport_size({'width':1280,'height':720})
        page.click('#still')
        page.click('#labOne')
        assert page.get_attribute('#scene','data-sky')=='dawn',errors
        page.click('#labFiles summary')
        def snapshot():
            with page.expect_download() as saved:
                page.click('#labSave')
            return saved.value.path()
        before=snapshot()
        page.evaluate("window.originalAnimal=get('wild').firstChild")
        for sky in ['dry','morning','wet','clear','evening','night']:
            page.select_option('#skyPreview',sky)
            assert page.evaluate("originalAnimal===get('wild').firstChild")
            assert page.get_attribute('#safariRain','data-moving')=='no'
            page.locator('#scene').screenshot(path='/tmp/sky-'+sky+'.png')
        assert before.read_bytes()==snapshot().read_bytes()
        page.select_option('#skyPreview','wet')
        page.click('#still')
        page.locator('#scene').scroll_into_view_if_needed()
        wait_until(page,"get('safariRain').dataset.moving==='yes'")
        page.check('#skyLight')
        assert page.evaluate("get('safariRain').dataset.moving==='no' && get('safariSky').width===640")
        page.emulate_media(reduced_motion='reduce')
        page.uncheck('#skyLight')
        wait_until(page,"get('safariRain').dataset.moving==='no'")
        for region in ['water','woods','ridge','marsh','stars','special','plain']:
            page.click('#'+region)
            assert page.locator('#safariSky').is_hidden()==(region in ('stars','special'))
            assert page.locator('#safariRain').is_hidden()==(region in ('stars','special'))
        page.select_option('#skyPreview','')
        page.click('#labFive')
        assert page.get_attribute('#scene','data-sky')=='day'
        page.set_input_files('#labLoad',before)
        wait_until(page,"get('labNote').textContent.includes('復元')")
        assert page.get_attribute('#scene','data-sky')=='dawn'
        page.evaluate("()=>{for(let i=0;i<30;i++)get('labFive').click()}")
        assert page.locator('#scene canvas').count()==2
        page.set_viewport_size({'width':1024,'height':600})
        page.goto(url+'safari-trail.html?trial=route&sky=wet')
        assert page.evaluate("get('skyPreview').value==='wet' && get('safariRain').dataset.moving==='no' && document.documentElement.scrollWidth<=1024")
        page.goto(url+'safari-trail.html?focus=S09')
        assert page.locator('#skyTools').is_hidden() and not page.locator('#safariSky').count()
        assert not errors, errors
        browser.close()
        print('PASS preview, JSON, motion, 7 areas, restore, canvas count and non-trial')
