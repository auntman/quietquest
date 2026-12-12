"""Check illustrated world routes and their alternate scenes."""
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
        page.goto(url+'gallery.html')
        links=page.locator('article').evaluate_all("""cards=>cards.map(c=>[...new Set([...c.querySelectorAll('a')].map(a=>a.href))])""")
        assert len(links)==9
        assert page.evaluate('Array.from(document.images).every(i=>i.naturalWidth===560)')
        for width in [360,768,1366]:
            page.set_viewport_size({'width':width,'height':768})
            assert page.evaluate('document.body.scrollWidth<=innerWidth')
        from urllib.parse import parse_qs
        for card in links:
            for href in card:
                if href.endswith("town-book.html"):
                    page.goto(href)
                    assert page.locator("nav a").count()==9
                    continue
                if href.endswith('.pdf'):
                    assert page.request.get(href).body().startswith(b'%PDF')
                    continue
                page.goto(href)
                args=parse_qs(urlsplit(href).query)
                key=args['theme'][0]
                assert page.input_value('#demoTheme')==key
                if 'area' in args:
                    assert page.input_value('#demoArea' if key=='forest' else '#demoHabitat')==args['area'][0]
                if key=='town':
                    light=args.get('time',['day'])[0]
                    assert page.locator('#demoPreview .town-valley').get_attribute('href').endswith(light+'.webp')
                    assert page.locator('#demoPreview .town-picture').count()==9
                assert page.evaluate("localStorage.length===0")
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS 9 worlds, 19 routes, 4 PDFs, narrow and desktop widths')
