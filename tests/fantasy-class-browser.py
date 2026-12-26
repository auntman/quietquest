"""Seed 99 automatic finds and exercise the hidden tank on two real pages."""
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
    url = os.getenv('BASE_URL') or f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'],proxy={'server':os.environ['HTTPS_PROXY']} if url.startswith('https') and os.getenv('HTTPS_PROXY') else None)
        page = browser.new_context(ignore_https_errors=True).new_page()
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.set_default_timeout(8000)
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
        page.evaluate('award(false)')
        page.select_option('#tankZone','fantasy')
        page.check('#fantasy-color')
        assert page.evaluate("""()=>{
          const old=Math.random;
          try{
            Math.random=()=>0;
            award(true);
            if(run.world.fantasy1.visits!==0)return false;
            run.paused=true;
            if(award(false))return false;
            run.paused=false;
            for(let i=0;i<13;i++)award(false);
            draw(true);
            const w=run.world,f=w.fantasy1;
            return f.visits===13&&Object.keys(f.rows).length===4&&Object.keys(f.decor).length===4&&
              FreshTank.summary(w).total===113&&run.auto===14&&FreshTank.frame(run,true,true).id===null;
          }finally{Math.random=old}
        }""")
        for tab in [page,proj]:
            wait_until(tab,"document.querySelector('.freshViewport')?.contentDocument?.querySelector('#tank')?.dataset.kind==='dragon'")
            tank=tab.frame_locator('.freshViewport')
            assert tank.locator('#scenery img').count()==4
            assert tank.locator('#depth i').count()==4
            tank.locator('#tank').evaluate('t=>Promise.all([...t.querySelectorAll("img")].map(img=>img.decode()))')
        page.evaluate('validate(structuredClone(data))')
        page.locator('#atlasPanel').evaluate("e=>e.open=true")
        page.locator('#fantasyBook button').first.click()
        wait_until(proj,"document.querySelector('.freshViewport').contentDocument.querySelector('#tank').dataset.kind==='manta'")
        assert page.evaluate('run.world.fantasy1.visits===13')
        page.click('#pause')
        wait_until(proj,"document.querySelector('.freshViewport').contentDocument.querySelector('#tank').classList.contains('paused')")
        page.click('#pause')
        page.select_option('#tankZone','fresh')
        page.select_option('#tankZone','fantasy')
        page.click('#end')
        wait_until(page,'!run')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate("p.worlds.aquarium.fantasy1.focus==='manta'&&p.worlds.aquarium.fantasy1.visits===13")
        assert not errors,errors
        print('PASS fantasy classroom, projection, atlas, counted once, reload')
        browser.close()
