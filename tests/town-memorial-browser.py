"""Check town memorial PNG layers in Chromium."""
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
        page.on('dialog',lambda d:d.accept())
        page.goto(url)
        page.click('#manual')
        page.select_option('#theme','town')
        page.select_option('#mode','continue')
        page.click('#start')
        page.evaluate("""()=>{for(const a of items('town'))award(true,a.id);draw(true)}""")
        page.click('#end')
        page.click('button[data-tab="town-view"]')
        wait_until(page,"$('townViewPreview').querySelectorAll('.town-picture').length===9")
        before=page.evaluate('JSON.stringify(savedTown())')
        for day,weather in [('day','rain'),('night','sun')]:
            page.select_option('#townViewDay',day)
            page.select_option('#townViewWeather',weather)
            page.select_option('#townViewArtStyle','painted')
            samples=[]
            for mode in ['off','on']:
                page.select_option('#townViewLife',mode)
                with page.expect_download(timeout=12000) as png:
                    page.click('#townViewSave')
                raw=png.value.path().read_bytes()
                assert raw.startswith(b'\x89PNG') and int.from_bytes(raw[16:20],'big')==1600
                import base64
                samples.append(page.evaluate("""async data=>{
                 const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
                 const c=document.createElement('canvas');c.width=1600;c.height=700;
                 const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
                 return [[1180,650,200,44],[278,451,44,53],[20,70,40,40]].map(rect=>ctx.getImageData(...rect).data.reduce((a,v)=>a+v,0));
                }""",base64.b64encode(raw).decode()))
                if mode=='on' and os.getenv('TOWN_LIFE'):
                    png.value.save_as(os.getenv('TOWN_LIFE')+day+'.png')
            assert samples[0][0]!=samples[1][0] and samples[0][1]!=samples[1][1]
            assert samples[0][2]==samples[1][2]
        assert page.evaluate('JSON.stringify(savedTown())')==before
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS town day/rain and night PNG, train and person pixel changes, world unchanged')
