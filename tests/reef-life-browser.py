"""Reef classroom exhibits and cards."""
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
        page.select_option('#tankZone','reef')
        page.evaluate('award(true)')
        assert page.evaluate('!run.world.reefDecor1')
        page.evaluate("""()=>{
          award(false);
          const w=run.world;
          for(let i=0;i<6;i++)Reef.bonus(w,()=>0);
          FreshTank.show(w.freshTank1,w.tropical1,w);draw(true)
        }""")
        saved=page.evaluate('run.world.reefDecor1')
        assert len(saved)==8
        dataset="document.querySelector('.freshViewport')?.contentDocument?.querySelector('#view')?.dataset."
        for i in range(21,27):
            key='AE'+str(i)
            page.locator('[data-specimen="'+key+'"]').evaluate('e=>e.click()')
            for tab in (page,proj):
                wait_until(tab,dataset+"specimen==='"+key+"'")
        for tab in (page,proj):
            tab.emulate_media(reduced_motion='reduce')
        page.locator('.reefInspect:not([data-specimen])').first.evaluate('e=>e.click()')
        for key in ('AE25','none','AE26'):
            page.locator('#reefHost1').evaluate("(e,k)=>{e.value=k;e.dispatchEvent(new Event('change'))}",key)
            for tab in (page,proj):
                wait_until(tab,dataset+"host==='"+('' if key=='none' else key)+"'")
                scene="document.querySelector('.freshViewport')?.contentWindow?.observedScene"
                wait_until(tab,scene+("!=='pair'" if key=='none' else "==='pair'"))
        page.click('#end')
        wait_until(page,'!run')
        page.evaluate('validate(structuredClone(data))')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('p.worlds.aquarium.reefHost1')=='AE26'
        assert page.evaluate('p.worlds.aquarium.reefDecor1')==saved
        page.goto(url+'reef.html?specimen=AE21')
        for i in range(21,27):
            page.select_option('#specimen','AE'+str(i))
            with page.expect_download() as file:
                page.click('#save')
            assert file.value.path().stat().st_size>100000
        assert not errors,errors
        print('PASS 6 exhibits, teacher, projection, host change, reload, PNG')
        browser.close()
