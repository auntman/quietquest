"""Opt-in teacher linked session, replay and failure isolation."""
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
        page.add_init_script("""const originalTimer=window.setInterval;
            window.setInterval=(f,...args)=>f.name==='tick'?0:originalTimer(f,...args);""")
        import json
        page.goto(url+'safari-trail.html?trial=route')
        def backup():
            with page.expect_download() as out:
                page.click('#saveRounds')
            return json.loads(out.value.path().read_text())
        def load(data):
            page.set_input_files('#labLoad',{'name':'rounds.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
        page.click('#rounds summary')
        page.click('#labFive')
        page.click('#archiveRound')
        assert '　0回' in page.inner_text('#labCount')
        page.click('#labOne')
        data=backup()
        assert len(data['archive'][0]['log'])==5 and len(data['trial']['log'])==1
        page.click('#labFiles summary')
        load(data)
        wait_until(page,"get('labNote').textContent.includes('空の試験')")
        page.reload()
        page.click('#rounds summary')
        page.click('#labFiles summary')
        load(dict(data,archive=data['archive']*2))
        wait_until(page,"get('labNote').textContent.includes('維持')")
        assert not page.locator('#pastRounds summary').count()
        load(data)
        wait_until(page,"get('labNote').textContent.includes('復元')")
        assert backup()==data
        page.click('#pastRounds summary')
        assert '初めてのサファリ' in page.inner_text('#pastRounds')
        assert not errors,errors
        browser.close()
        print('PASS round archive, transfer, duplicate and overwrite guard')
