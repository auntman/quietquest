"""Check watercolor residents, vehicles, weather, motion and station alignment."""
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
        page.goto(url+'?view=demo&theme=town&level=3&weather=rain')
        paths=set()
        for day,weather,count in [('day','rain',6),('day','sun',8),('night','snow',4),('night','sun',4)]:
            page.select_option('#demoTownDay',day)
            page.select_option('#demoTownWeather',weather)
            images=page.locator('#demoPreview .town-illustration')
            assert images.count()==count
            paths.update(images.evaluate_all("xs=>xs.map(i=>i.getAttribute('href'))"))
            assert page.evaluate("""()=>{
              const layer=document.querySelector('#demoPreview .town-life');
              const r=layer.getBoundingClientRect();
              const rail=layer.querySelector('.town-life-train image').getBoundingClientRect();
              const station=document.querySelector('#demoPreview [data-id="town-6"].town-building').getBoundingClientRect();
              return Math.abs(rail.x+rail.width/2-station.x-station.width/2)<2 &&
                [...layer.querySelectorAll('image')].every(img=>{
                  const b=img.getBoundingClientRect();
                  return b.x>=r.x&&b.right<=r.right&&b.top>=r.top&&b.bottom<=r.bottom;
                });
            }""")
        assert len(paths)==13
        page.click('#demoStart')
        wait_until(page,"document.querySelector('.town-life').dataset.paused==='no'")
        page.select_option('#demoTownMotion','still')
        assert page.evaluate("document.querySelector('.town-life').getAnimations({subtree:true}).length===0")
        page.select_option('#demoTownLife','off')
        assert not page.locator('#demoPreview .town-life').count()
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS life 13 assets, weather, station stop, viewport, motion and off')
