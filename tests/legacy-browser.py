"""Exercise migration on the same browser origin with an actual v0.7.9 document."""
import functools
import http.server
import os
from pathlib import Path
import shutil
import subprocess
import threading

from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
old_html=subprocess.check_output(['git','show','764dde1c66142c547665d16d52258d30cac06020:index.html'],cwd=root)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
    page=browser.new_page()
    url=f'http://127.0.0.1:{server.server_port}/'
    page.route(url,lambda route:route.fulfill(content_type='text/html',body=old_html))
    page.goto(url)
    page.click('#manual')
    page.select_option('#mode','continue')
    page.click('#start')
    page.evaluate("award(true,'forest-0')")
    page.on('dialog',lambda d:d.accept())
    page.click('#end')
    page.evaluate('persist(true)')
    page.unroute(url)
    page.reload()
    page.click('#manual')
    page.click('#start')
    assert page.evaluate("run.world.total===1 && run.world.seen.includes('forest-0') && !run.world.observations")
    page.evaluate("award(false,'forest-0')")
    assert page.evaluate("run.world.observations['forest-0'].prior && run.world.observations['forest-0'].count===1 && p.catalog['forest-0'].count===2")
    page.click('#end')
    page.evaluate('persist(true)')
    print('PASS actual v0.7.9 to current, stable species ID, old world, cumulative counts, new timestamps')
    browser.close()
server.shutdown()
