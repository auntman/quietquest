"""Check all illustrated comparisons and browser print output."""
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
        page.goto(url+'town-book.html')
        assert page.locator('nav a').count()==9,errors
        paths=set()
        for i in range(9):
            page.locator('nav a').nth(i).click()
            wait_until(page,f"document.querySelectorAll('nav a')[{i}].getAttribute('aria-current')==='true'")
            assert page.locator('img').count()==(2 if i==8 else 6)
            paths.update(page.evaluate("async()=>{await Promise.all(Array.from(document.images,img=>img.decode()));return Array.from(document.images,img=>img.src)}"))
        assert len(paths)==50
        page.locator('nav a').nth(6).click()
        wait_until(page,"document.querySelector('h2').textContent==='駅'")
        for width in [360,1366]:
            page.set_viewport_size({'width':width,'height':800})
            assert page.evaluate('document.body.scrollWidth<=innerWidth')
        if os.getenv('BOOK_SCREEN'):
            page.screenshot(path=os.environ['BOOK_SCREEN'],full_page=True)
        page.evaluate("window.print=()=>window.printed=document.querySelectorAll('article:not([hidden])').length")
        for selector,n in [('#saveOne',1),('#saveAll',9)]:
            page.click(selector)
            wait_until(page,'window.printed==='+str(n))
            assert page.locator('article').count()==1
            assert page.inner_text('h2')=='駅'
        page.evaluate("sheets.replaceChildren(...names.map((_,i)=>card(i)))")
        page.evaluate("async()=>Promise.all(Array.from(document.images,img=>img.decode()))")
        pdf=page.pdf(prefer_css_page_size=True,print_background=True,path=os.getenv('BOOK_PDF'))
        import re
        assert len(re.findall(rb'/Type\s*/Page\b',pdf))==9
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS 50 images, responsive comparison, print selection, 9 A4 sheets')
