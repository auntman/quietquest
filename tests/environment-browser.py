"""Marine milestones and environment atlas."""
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
        page.evaluate("""()=>{
          run.world.oceanDecor1={AE28:200};
          run.world.jellyDecor1={AE28:100};
          run.world.oceanLight1='AE28';
          run.world.jellyNoSoft1=true;
        }""")
        for zone,keys,flag,val in [('reef',['AE08'],'bareRock','true'),('ocean',['AE04','AE10'],'scenery','true,false,false'),('jelly',['AE30'],'scenery','false,false,true')]:
            page.select_option('#tankZone',zone)
            page.evaluate('award(true)')
            assert page.evaluate("id=>!run.world.marine1?.earned[id]",keys[0])
            page.evaluate("award(false);draw(true)")
            if zone=='ocean':
                for tab in [page,proj]:
                    wait_until(tab,"document.querySelector('.freshViewport')?.contentDocument?.querySelector('#view')?.dataset.scenery==='false,true,false'")
            for key in keys:
                page.uncheck('#place'+key)
            for tab in [page,proj]:
                wait_until(tab,"document.querySelector('.freshViewport')?.contentDocument?.querySelector('#view')?.dataset."+flag+"==='"+val+"'")
        page.click('#environmentCount')
        assert page.locator('#environmentBook p').count()==36
        page.select_option('#environmentFilter','reefLife')
        assert page.locator('#environmentBook p').count()==6
        page.select_option('#environmentArea','fresh')
        assert page.locator('#environmentBook p').count()==0
        page.select_option('#environmentFilter','missing')
        assert 'Lv.5以上' in page.locator('#environmentBook').inner_text()
        page.select_option('#environmentArea','fantasy')
        assert page.locator('#environmentBook p').count()==4
        assert '15%' in page.locator('#environmentBook').inner_text()
        page.select_option('#environmentArea','')
        page.select_option('#environmentFilter','owned')
        assert page.locator('#environmentBook p').filter(has_text='AE28').count()==1
        assert page.evaluate("AquariumEnvironment.collect(run.world).AE28.first===100")
        old=page.evaluate("run.world.marine1")
        page.click('#end')
        wait_until(page,'!run')
        page.evaluate('validate(structuredClone(data))')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('p.worlds.aquarium.marine1')==old
        assert page.evaluate("p.worlds.aquarium.oceanLight1==='AE28'&&p.worlds.aquarium.jellyNoSoft1")
        assert not errors,errors
        print('PASS marine classroom, projection, atlas, legacy settings and reload')
        browser.close()
