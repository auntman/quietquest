"""Check aquarium scenes, cards and discovery filtering."""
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
        for area,count in [('coast',7),('offshore',5)]:
            page.goto(url+'?view=demo&theme=aquarium&time=dusk&area='+area)
            assert page.locator('#demoPreview .aquarium-picture').count()==count
            for light in ['dusk','night','day']:
                page.select_option('#demoTankDay',light)
                src=page.evaluate("""async()=>{
                  const imgs=[...document.querySelectorAll('#demoPreview img')];
                  await Promise.all(imgs.map(i=>i.decode()));
                  return document.querySelector('#demoPreview .forest-scene>img').src;
                }""")
                assert src.endswith(area+('' if light=='day' else '-'+light)+'.webp'),src
        for i in range(11):
            page.select_option('#demoTankAnimal','aquarium-'+str(i))
            # Avoid a burst of automatic downloads in Chromium.
            page.wait_for_timeout(350)
            with page.expect_download() as png:
                page.click('#demoTankPanel button')
            assert png.value.path().read_bytes().startswith(b'\x89PNG')
        page.goto(url)
        page.on('dialog',lambda d:d.accept())
        page.click('#manual')
        page.select_option('#theme','aquarium')
        page.select_option('#mode','continue')
        page.click('#start')
        page.evaluate("award(true,'aquarium-0');draw(true)")
        page.click('#end')
        page.click('#aquariumReview summary')
        wait_until(page,"document.querySelectorAll('#aquariumAnimal option').length===1")
        before=page.evaluate("JSON.stringify([p.worlds.aquarium,p.catalog,p.history])")
        page.evaluate("$('daylight').value='night';draw(true);persist(true)")
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate("JSON.stringify([p.worlds.aquarium,p.catalog,p.history])")==before
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS aquarium scenes, 11 cards, discovery filter and save')
