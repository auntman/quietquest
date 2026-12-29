"""Completion, certificate and atomic round trips without full collection."""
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
        page.set_default_timeout(60000)
        page.goto(url)
        page.on('dialog',lambda d:d.accept(d.default_value) if d.type=='prompt' else d.accept())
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
          const w=run.world;
          for(const rows of [w.freshTank1.rows,w.tropical1,w.reef1,w.ocean1,w.jelly1]){
            for(const k of Object.keys(rows).slice(6))delete rows[k];
            Object.values(rows)[0].auto=10;
          }
          w.fantasy1=FantasyTank.empty();
          w.fantasy1.visits=13;
          run.world.freshTank1.rows.medaka.age=1799;
          FreshTank.grow(run,2);
          award(false);draw(true);
        }""")
        assert page.evaluate("!!run.world.aquaGoals1.growth&&!run.world.aquaGoals1.master")
        page.locator('#habitatPanel').evaluate('e=>e.open=true')
        page.select_option('#fresh-bottom','AE01')
        page.click('#project-fresh')
        wait_until(page,"!!run.world.aquaGoals1.habitat")
        page.click('#project-fresh')
        for zone,id,goal in [('ocean','AQ31','school'),('jelly','AQ41','action')]:
            page.select_option('#tankZone',zone)
            page.evaluate('id=>{award(true,id);draw(true)}',id)
            wait_until(page,'!!run.world.aquaGoals1.'+goal)
        page.locator('#aquaProgress').evaluate('e=>e.open=true')
        assert page.evaluate("!!run.world.aquaGoals1.master && !run.world.aquaGoals1.normal && !run.world.aquaGoals1.all")
        page.evaluate('for(let i=0;i<30;i++)award(false)')
        assert page.evaluate("!!run.world.aquaGoals1.extra")
        page.click('#end')
        wait_until(page,'!run')
        with page.expect_download() as down:
            page.click('#aquaCertificate')
        assert down.value.path().read_bytes().startswith(b'\x89PNG')
        down.value.save_as('/tmp/award150.png')
        before=page.evaluate('p.worlds.aquarium')
        assert before['habitatLog1'][0]['after']=='AE01'
        page.evaluate('window.originalPersist=persist;persist=async()=>false')
        page.click('#aquaNext')
        assert page.evaluate('p.worlds.aquarium')==before
        page.evaluate('persist=window.originalPersist')
        page.click('#aquaNext')
        wait_until(page,'p.aquariumArchives?.length===1')
        assert page.evaluate('p.aquariumArchives[0].world')==before
        assert page.evaluate('!p.worlds.aquarium.aquaGoals1')
        with page.expect_download() as backup:
            page.evaluate("$('backup').click()")
        page.reload()
        wait_until(page,'ready')
        page.locator('#aquariumReview').evaluate('e=>e.open=true')
        page.locator('#aquaProgress').evaluate('e=>e.open=true')
        page.click('#aquaSelect-original')
        wait_until(page,'p.aquariumIdentity?.id==="original"')
        assert page.evaluate('p.worlds.aquarium')==before
        page.evaluate('validate(structuredClone(data))')
        assert page.evaluate("""()=>{
          const d=structuredClone(data);
          d.profiles[0].aquariumArchives[0].world.aquaGoals1={master:1};
          try{validate(d);return false}catch{return true}
        }""")
        page.set_input_files('#restore',{'name':'round.json','mimeType':'application/json','buffer':backup.value.path().read_bytes()})
        wait_until(page,"$('alert').textContent==='復元しました。'")
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('p.aquariumArchives[0].world')==before
        assert page.evaluate('!p.worlds.aquarium.aquaGoals1')
        print('PASS JSON download, import and reload of active and archived aquarium')
        assert not errors,errors
        print('PASS 4 goals, completion under 50, certificate, extra, save failure, archive reload and restore')
        browser.close()
