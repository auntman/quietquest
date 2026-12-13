"""Carousel layers, visitors, motion controls and snapshots."""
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
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.set_default_timeout(8000)
        page.set_viewport_size({'width':1366,'height':768})
        page.goto(url+'?view=demo&theme=park&look=1&focus=carousel')
        pane=page.locator('#parkPanorama')
        assert page.input_value('#parkFocus')=='carousel'
        pose="""()=>[...$('parkPanorama').querySelectorAll('.park-pony')].map(p=>getComputedStyle(p).transform)"""
        for light,grade in [('lake','1'),('night','3')]:
            page.select_option('#parkLookTime',light)
            page.select_option('#parkLookGrade',grade)
            assert pane.locator('.park-pony').count()==6
            assert pane.locator('.park-guest[data-stop=carousel]').count()==1
            assert pane.locator('.park-pony image[href$="/3.webp"]').count()==2
            assert len(set(page.evaluate(pose)))==6
            if os.getenv('PONY'):
                pane.screenshot(path='/tmp/screen'+light+'.png')
            page.check('#parkLookMotion')
            start=page.evaluate(pose)
            page.wait_for_timeout(650)
            assert page.evaluate(pose)!=start
            page.uncheck('#parkLookMotion')
            page.wait_for_timeout(150)
            frozen=page.evaluate(pose)
            with page.expect_download() as png:
                page.click('#parkLookSave')
            assert png.value.path().read_bytes().startswith(b'\x89PNG')
            assert frozen==page.evaluate(pose)
            assert page.evaluate("""()=>{const svg=$('parkPanorama').firstChild;const still=parkStill(svg);return [...svg.querySelectorAll('.park-pony')].every((p,i)=>getComputedStyle(p).transform===still.querySelectorAll('.park-pony')[i].getAttribute('transform'))}""")
            if os.getenv('PONY'):
                png.value.save_as('/tmp/pony'+light+'.png')
            if light=='night':
                result=page.evaluate("""()=>{
                  const svg=$('parkPanorama').firstChild;
                  const animations=svg.getAnimations({subtree:true});
                  const count=svg.querySelectorAll('*').length;
                  const horses=[...svg.querySelectorAll('.park-pony')];
                  const positions=()=>horses.map(n=>new DOMMatrix(getComputedStyle(n).transform).e*(n.dataset.lane==="back"?-1:1));
                  let min=Infinity,max=-Infinity;
                  for(let t=0;t<=7200000;t+=5000){
                    for(const a of animations)a.currentTime=t;
                    const x=positions();
                    min=Math.min(min,...x);max=Math.max(max,...x);
                  }
                  return [count,svg.querySelectorAll('*').length,animations.length,svg.getAnimations({subtree:true}).length,min,max];
                }""")
                print('two-hour timeline samples',result)
                assert result[0]==result[1] and result[2]==result[3] and result[4:]==[-39,39]
        page.uncheck('#parkLookVisitors')
        assert not pane.locator('.park-guest').count()
        assert pane.locator('.park-pony image[href$="/0.webp"]').count()==2
        page.emulate_media(reduced_motion='reduce')
        assert len(set(page.evaluate(pose)))==6
        page.click('#parkLookClose')
        wait_until(page,"!$('parkPanorama').children.length")
        assert page.is_checked('#parkVisitors')
        page.select_option('#parkCount','1')
        assert not page.locator('.park-pony').count()
        page.select_option('#parkCount','2')
        assert page.locator('.park-pony').count()==6
        page.select_option('#parkMotion','off')
        assert not page.locator('.park-pony').count()
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS carousel, riders, motion, pause, reduced motion, PNG and build gates')
