"""Exercise the safari child and adult illustrations on a same-origin HTTP server."""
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
        for area,count in [('savanna',5),('woods',4),('water',4)]:
            page.goto(url+'?view=demo&theme=safari&area='+area)
            assert page.locator('#demoPreview .safari-young').count()==count
            assert page.evaluate("""async()=>{
              const imgs=[...document.querySelectorAll('#demoPreview .safari-animal img')];
              await Promise.all(imgs.map(i=>i.decode()));
              return imgs.every(i=>getComputedStyle(i).borderRadius==='0px'&&getComputedStyle(i).backgroundColor==='rgba(0, 0, 0, 0)');
            }""")
            page.select_option('#demoSafariStyle','young')
            assert not page.locator('#demoPreview [data-family=young] .safari-picture:visible').count()
            page.select_option('#demoSafariStyle','adult')
            assert page.locator('#demoPreview .safari-young').count()==0
        for i in range(8):
            page.select_option('#demoSafariAnimal','safari-'+str(i))
            with page.expect_download() as png:
                page.click('#demoSafariPanel button')
            assert png.value.path().read_bytes().startswith(b'\x89PNG')
        page.goto(url)
        page.on('dialog',lambda d:d.accept())
        page.click('#manual')
        page.select_option('#theme','safari')
        page.select_option('#mode','continue')
        assert page.input_value('#safariStyle')=='adult'
        page.click('#start')
        page.evaluate("award(true,'safari-0');award(true,'safari-0');draw(true)")
        page.click('#end')
        page.click('#safariBook summary')
        wait_until(page,"document.querySelectorAll('#safariAnimal option').length===1")
        assert page.locator('#safariAnimal option').count()==1
        before=page.evaluate("JSON.stringify([p.worlds.safari,p.catalog,p.history])")
        page.select_option('#safariStyle','pair')
        page.evaluate("draw(true)")
        page.locator('#preview .safari-young').first.wait_for()
        assert page.locator('#preview .safari-young').count()==1
        page.evaluate('persist(true)')
        page.reload()
        wait_until(page,'ready')
        assert page.input_value('#safariStyle')=='pair'
        assert page.evaluate("JSON.stringify([p.worlds.safari,p.catalog,p.history])")==before
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS 3 areas, 8 cards, display controls, repeated animals, save and reload')
