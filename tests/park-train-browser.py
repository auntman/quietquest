"""Track and car alignment, snapshots and projection views."""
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
        page.set_viewport_size({'width':1366,'height':768})
        page.goto(url+'?view=demo&theme=park&look=1&focus=train')
        assert page.input_value('#parkFocus')=='train'
        assert page.locator('#parkPanorama .park-car').count()==3
        for light in ['lake','night']:
            page.select_option('#parkLookTime',light)
            page.check('#parkLookMotion')
            wait_until(page,"$('parkPanorama').querySelector('.park-car').getAnimations()[0]?.currentTime>0")
            page.uncheck('#parkLookMotion')
            wait_until(page,"$('parkPanorama').querySelector('.park-car').getAnimations()[0]?.playState==='paused'")
            page.wait_for_timeout(80)
            pose="""()=>[...$('parkPanorama').querySelectorAll('.park-car')].map(c=>{
             const m=new DOMMatrix(getComputedStyle(c).transform);
             return [m.e,m.f,m.a,m.b];
            })"""
            for t in range(0,19001,250):
                page.evaluate("t=>$('parkPanorama').querySelectorAll('.park-car').forEach(c=>c.getAnimations()[0].currentTime=t)",t)
                coords=page.evaluate(pose)
                if t==0:first=coords
                for x,y,a,b in coords:
                    assert abs(a)+abs(b)>.35 and -64<=x<=64 and -101<=y<=-9,(t,x,y)
                if t==4750:
                    assert coords!=first
                    with page.expect_download() as png:
                        page.click('#parkLookSave')
                    if os.getenv('PARK_TRAIN'):
                        png.value.save_as(os.environ['PARK_TRAIN']+light+'.png')
                    assert png.value.path().read_bytes().startswith(b'\x89PNG')
            assert coords==first
            before=page.evaluate(pose)
            for area in ['plaza','all','wheel','train']:
                page.select_option('#parkFocus',area)
                assert before==page.evaluate(pose)
                assert page.evaluate("""()=>[...$('parkPanorama').querySelectorAll('.park-cabin')].every(p=>Math.abs(p.getCTM().b)<.001)""")
        page.click('#parkLookClose')
        wait_until(page,"!$('parkPanorama').children.length")
        page.select_option('#parkCount','5')
        assert page.locator('.park-car').count()==0
        page.select_option('#parkCount','6')
        assert page.locator('.park-car').count()==3
        page.emulate_media(reduced_motion='reduce')
        assert page.evaluate("!document.querySelector('.park-car').getAnimations().length")
        page.select_option('#parkMotion','off')
        assert page.locator('.park-car').count()==0
        assert page.locator('.park-ride[href*="coaster"]').is_visible()
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS park coaster day/night, looping, pause, zoom, PNG, reduced motion and original art')
