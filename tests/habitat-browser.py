"""Freshwater decor, separate window and classroom synchronization."""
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
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        if page.evaluate(predicate):
            return
        page.wait_for_timeout(40)
    raise AssertionError(predicate)



with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT)) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = os.getenv('BASE_URL') or f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'],proxy={'server':os.environ['HTTPS_PROXY']} if url.startswith('https') and os.getenv('HTTPS_PROXY') else None)
        page = browser.new_context(ignore_https_errors=True).new_page()
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.set_default_timeout(65000)
        page.goto(url)
        page.on('dialog',lambda d:d.accept())
        page.click('#manual')
        page.select_option('#theme','aquarium')
        page.select_option('#mode','continue')
        page.locator('#aquariumReview').evaluate("e=>e.open=true")
        page.check('#freshTank')
        page.select_option('#freshRescue','fixed')
        proj=page.context.new_page()
        proj.on('pageerror',lambda e:errors.append(str(e)))
        proj.goto(url+'?view=project')
        page.click('#start')
        assert page.evaluate("document.querySelector('[value=fantasy]').disabled")
        page.evaluate("""()=>{
          const w=run.world;
          const seed=ids=>Object.fromEntries(ids.map(k=>[k,{auto:2,manual:0,first:1,last:1}]));
          w.freshTank1={miss:0,rows:seed(['medaka','oikawa','kawamutsu','dojo','tamoroko','ayu','kinbuna','aburahaya','shima','tenaga'])};
          w.tropical1=seed(['neon','cardinal','pristella','angel','cory','guppy','glass','betta','discus','honey']);
          for(const row of [...Object.values(w.freshTank1.rows),...Object.values(w.tropical1)])Object.assign(row,{steps:[1],age:0});
          for(const id of ['pristella','angel','cory'])w.tropical1[id].fromEgg=true;
          w.reef1=seed(Reef.ids);w.ocean1=seed(Ocean.ids);w.jelly1=seed(Jelly.ids);
          w.jelly1.AQ41.auto--;
          FreshTank.show(w.freshTank1,w.tropical1,w);
        }""")
        assert page.evaluate("document.querySelector('#tankZone [value=fantasy]').disabled")
        page.evaluate('award(true,"medaka")')
        assert page.evaluate('!run.world.habitat1')
        page.evaluate('award(false)')
        page.locator('#habitatPanel').evaluate('e=>e.open=true')
        page.select_option('#fresh-bottom','none')
        page.click('#project-fresh')
        def items(tab,token):
            wait_until(tab,"document.querySelector('.freshViewport')?.contentDocument?.querySelector('canvas')?.dataset.items?.includes('"+token+"')")
        for tab in [page,proj]:
            items(tab,'AE11')
            items(tab,'AE15')
            assert not tab.evaluate("document.querySelector('.freshViewport').contentDocument.querySelector('canvas').dataset.items.includes('AE01')")
        page.select_option('#fresh-bottom','AE01')
        items(proj,'AE01')
        page.select_option('#fresh-bottom','none')
        page.evaluate("award(false);draw(true)")
        wait_until(proj,"document.querySelector('.freshViewport')?.contentDocument?.getElementById('pond')!=null")
        page.select_option('#tankZone','tour')
        page.evaluate("award(false);draw(true)")
        page.click('#project-tropical')
        items(proj,'AE12')
        items(proj,'AE17')
        page.select_option('#tropical-plant','none')
        wait_until(proj,"!document.querySelector('.freshViewport').contentDocument.querySelector('canvas').dataset.items.includes('AE17')")
        page.click('#end')
        wait_until(page,'!run')
        page.evaluate('validate(structuredClone(data))')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate("p.worlds.aquarium.habitat1.fresh.bottom==='none'")
        assert page.evaluate("p.worlds.aquarium.habitat1.tropical.plant==='none'")
        for area,ids in [('fresh',['AE15','AE16']),('tropical',['AE17','AE18','AE19','AE20'])]:
            page.goto(url+'habitat.html?area='+area)
            for key in ids:
                page.select_option('#plant',key)
                page.wait_for_selector('canvas[data-items*="'+key+'"]')
                assert bool(page.text_content('#plantNote'))
                page.click('#zoom')
                assert page.is_visible('#specimen')
                page.eval_on_selector('#leaf','x=>x.decode()')
                page.click('#zoom')
                assert page.is_visible('#runner')==(key=='AE16')
                page.locator('canvas').screenshot(path='/tmp/'+key+'.png')
        page.goto(url+'habitat.html?area=tropical')
        page.wait_for_selector('canvas[data-items]')
        page.click('#compare')
        page.wait_for_selector('canvas[data-items=""]')
        page.click('#compare')
        page.wait_for_selector('canvas[data-items*="AE07"]')
        assert not errors,errors
        print('PASS habitat teacher, projector, locks, restore, scene comparison')
        browser.close()
