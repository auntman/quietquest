"""Test the wheel in motion, with two SVG instances, at rest and in exports."""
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
        page.goto(url+'?view=demo&theme=park&time=night&look=1')
        page.check('#parkLookMotion')
        assert page.locator('.park-rotor').count()==2
        for light in ['night','lake']:
            page.select_option('#parkLookTime',light)
            wait_until(page,"$('parkPanorama').querySelector('.park-rotor').getAnimations()[0]?.currentTime>0")
            state="""()=>{
              const root=$('parkPanorama'),r=root.querySelector('.park-rotor');
              const m=r.getCTM();
              const pods=[...r.querySelectorAll('.park-cabin')].map(p=>p.getCTM());
              const base=root.querySelector('.park-rotor+use').getCTM();
              return {angle:Math.atan2(m.b,m.a),x:pods[0].e,y:pods[0].f,
                level:pods.length===12&&pods.every(p=>Math.abs(Math.atan2(p.b,p.a))<0.0001),
                base:[base.a,base.b,base.c,base.d,base.e,base.f]};
            }"""
            base=page.evaluate(state)
            page.wait_for_timeout(240)
            assert page.evaluate(state)['angle']!=base['angle']
            page.uncheck('#parkLookMotion')
            wait_until(page,"$('parkPanorama').querySelector('.park-rotor').getAnimations()[0].playState==='paused'")
            page.wait_for_timeout(100)
            frozen=page.evaluate(state)
            page.wait_for_timeout(100)
            assert frozen==page.evaluate(state)
            for ms in (0,6000,12000,24000,36000):
                page.evaluate("ms=>$('parkPanorama').querySelector('.park-rotor').getAnimations({subtree:true}).forEach(a=>a.currentTime=ms)",ms)
                result=page.evaluate(state)
                if not ms:start=result
                assert result['level'] and result['base']==base['base'],result
                if ms==12000:
                    assert result['x']>start['x']+50 and result['y']>start['y']+50
                if ms==6000:
                    with page.expect_download() as png:
                        page.click('#parkLookSave')
                    if os.getenv('WHEEL'):
                        png.value.save_as(os.environ['WHEEL']+light+'.png')
                    assert png.value.path().read_bytes().startswith(b'\x89PNG')
            page.check('#parkLookMotion')
            wait_until(page,"$('parkPanorama').querySelector('.park-rotor').getAnimations()[0].currentTime>36000")
        page.click('#parkLookClose')
        page.select_option('#parkMotion','off')
        assert page.locator('.park-rotor').count()==0
        assert page.locator('.park-ride[href*="wheel"]').is_visible()
        page.select_option('#parkMotion','natural')
        page.select_option('#parkCount','4')
        assert not page.locator('.park-rotor').count()
        page.select_option('#parkCount','5')
        assert page.locator('.park-rotor').count()==1
        page.emulate_media(reduced_motion='reduce')
        assert page.evaluate("document.querySelector('.park-rotor').getAnimations({subtree:true}).length===0")
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS wheel: 12 upright cabins, stationary supports, pause/resume, two lights, PNG, reduced motion')
