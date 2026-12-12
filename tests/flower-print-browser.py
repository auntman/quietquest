"""Exercise the garden print sheets on a same-origin HTTP server."""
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
        page.goto(url+'?view=demo&theme=flowers')
        for i in range(1,8):
            page.select_option('#sampleSpecies',f'flowers-{i}')
            assert page.locator('#sampleNote a').count()==int(i!=2)
            with page.expect_download() as saved:
                page.click('#sampleSave')
            raw=saved.value.path().read_bytes()
            assert raw.startswith(b'\x89PNG') and int.from_bytes(raw[16:20],'big')==1800
            if os.getenv('CARD_PREVIEW') and i==3:
                saved.value.save_as(os.environ['CARD_PREVIEW'])
        page.goto(url)
        page.on('dialog',lambda d:d.accept())
        page.click('#manual')
        page.select_option('#theme','flowers')
        page.select_option('#mode','continue')
        page.click('#start')
        page.evaluate("for (const item of items('flowers').slice(0,5)) award(true,item.id)")
        page.click('#end')
        page.click('[data-tab=flower-view]')
        snapshot='JSON.stringify([p.catalog,p.history,p.worlds.flowers])'
        old=page.evaluate(snapshot)
        assert page.locator('#flowerGuide .flower-pick').count()==4
        page.locator('.flower-pick').first.uncheck()
        page.locator('.flower-pick').last.uncheck()
        page.select_option('#flowerViewDay','night')
        assert page.locator('.flower-pick:checked').count()==2
        page.evaluate("window.print=()=>window.printSeen=true")
        page.click('#flowerPrint')
        page.wait_for_function('window.printSeen===true')
        assert page.locator('#printRoot canvas').count()==2
        pdf=page.pdf(prefer_css_page_size=True,print_background=True)
        assert pdf.startswith(b'%PDF')
        if os.getenv('PDF_PREVIEW'):
            Path(os.environ['PDF_PREVIEW']).write_bytes(pdf)
        page.evaluate("window.dispatchEvent(new Event('afterprint'))")
        assert page.locator('#printRoot canvas').count()==0
        assert page.evaluate(snapshot)==old
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS flower card PNG, source links, selective browser PDF, world unchanged')
