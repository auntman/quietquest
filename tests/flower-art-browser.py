"""Exercise the garden art on a same-origin HTTP server."""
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
        page.goto(url+'?view=demo&theme=flowers&season=spring')
        root = page.locator('#demoPreview')
        assert root.locator('.flower-picture').count()==9
        assert page.locator('#sampleSpecies option').count()==7
        for i in range(1,8):
            page.select_option('#sampleSpecies','flowers-'+str(i))
            for j in range(3):
                page.select_option('#sampleColor',str(j))
                assert page.evaluate("""async()=>{const pics=[...document.querySelectorAll('#sampleStrip img')];
                  await Promise.all(pics.map(p=>p.decode()));
                  return pics.length===5 && pics.every((p,k)=>p.src.endsWith(flowerArt($('sampleSpecies').value,FLOWER_STAGES[k],Number($('sampleColor').value))));
                }""")
        page.select_option('#demoFlowerStage','mixed')
        assert page.evaluate("""FLOWER_STAGES.every(stage=>document.querySelector('#demoPreview [data-life="'+stage+'"]'))""")
        for season in ['summer','autumn','winter','spring']:
            page.select_option('#demoFlowerSeason',season)
            assert root.locator('.scenery image').first.get_attribute('href').endswith('/'+season+'.webp')
        for level in ['0','1','2']:
            page.select_option('#demoFlowerDecor',level)
            assert root.locator(f'.scenery image[href$="bed{level}.webp"]').count()==7
        for stage in ['0','2','4','12','8']:
            page.select_option('#demoFlowerStage',stage)
            assert page.evaluate("""async()=>{const pics=[...document.querySelectorAll('#demoPreview .flower-picture')];if(new Set(pics.map(p=>p.src)).size!==9)return false;await Promise.all(pics.map(p=>p.decode()));return pics.every(p=>p.src.endsWith('.webp'))}""")
        for color in ['0','1','2']:
            page.select_option('#demoFlowerColor',color)
            assert root.locator(f'.flower-picture[src$="-{color}.webp"]').count()==7
        assert page.evaluate("""async()=>{
          const w={total:24,seen:items('flowers').map(x=>x.id),objects:[],flowerLife:{}};
          for(let id of w.seen.filter(flowerLiving))w.flowerLife[id]={units:8,blooms:1,seeds:0};
          const before=JSON.stringify(w),state=flowerViewingState(w);
          state.flowerEnv=flowerClimate(24,'summer','sun');state.daylight='day';
          state.flowerLevels={bed:2,path:2,greenhouse:2,fountain:2};
          const c=await flowerMemorialCanvas(state);
          return c.width===1600&&c.height===700&&c.toDataURL().startsWith('data:image/png')&&before===JSON.stringify(w);
        }""")
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS garden scenes, stages, facilities, flower colors and PNG')
