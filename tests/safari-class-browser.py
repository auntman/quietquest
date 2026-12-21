"""Standalone safari route, restore and optional teacher test window."""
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
        page = browser.new_context().new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.set_default_timeout(8000)
        page.add_init_script("""const originalTimer=window.setInterval;
            window.setInterval=(f,...args)=>f.name==='tick'?0:originalTimer(f,...args);""")
        page.on('pageerror',lambda e:print(e))
        page.goto(url)
        wait_until(page,'ready')
        page.click('#manual')
        page.select_option('#theme','safari')
        page.select_option('#mode','continue')
        page.check('#safari48')
        projector=page.context.new_page()
        projector.on('pageerror',lambda e:errors.append(str(e)))
        projector.goto(url+'?view=project')
        legacy="JSON.stringify([p.worlds.safari,p.catalog])"
        before=page.evaluate(legacy)
        page.click('#start')
        page.evaluate("Math.random=()=>0;$('sim').value=0;run.target=1;lastTick=performance.now()-1000;tick()")
        assert page.evaluate('run.auto===1 && !award(true,\'S40\') && run.safari48.total===1')
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.classScene img')?.naturalWidth>0")
        scene="document.querySelector('.classScene').dataset.key"
        assert page.evaluate(scene)==projector.evaluate(scene)
        page.click('#pause')
        page.evaluate('lastTick=performance.now()-5000;tick()')
        assert page.evaluate('run.auto===1')
        page.click('#pause')
        page.click('#reward')
        page.select_option('#specific','S01')
        page.click('#specificGo')
        assert page.evaluate('run.manual===2 && run.auto===1 && run.safari48.log[2][3]===0')
        page.evaluate('for(let j=0;j<33;j++)award()')
        page.bring_to_front()
        assert page.evaluate("run.safari48.observed.every(n=>!n)")
        page.click("#classWatch summary")
        card=page.locator('#fieldCards .field-scene').first
        card.scroll_into_view_if_needed()
        wait_until(page,"run.safari48.observed.some(Boolean)")
        card.click()
        assert page.locator('#fieldZoom').is_visible()
        page.click('#fieldClose')
        assert "観察目標" in page.locator("#fieldProgress").text_content()
        page.click('#classBook summary')
        wait_until(page,"document.querySelectorAll('#classList>div').length===48")
        page.click('#end')
        assert page.evaluate(legacy)==before
        assert page.evaluate("""()=>{
          const backup=structuredClone(data);validate(backup);
          backup.profiles.find(x=>x.id===p.id).safari48.trial.log[0][3]=99;
          try{validate(backup);return false}catch{return true}
        }""")
        page.evaluate('persist(true)')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('p.safari48.trial.log.length===36')
        page.click('#manual')
        page.select_option('#theme','safari')
        page.select_option('#mode','continue')
        page.check('#safari48')
        page.click('#start')
        assert page.evaluate('run.safari48.total===36 && run.safari48.observed.some(Boolean)')
        page.click('#end')
        if page.evaluate("source==='none'"):page.click("#manual")
        page.check('#testMode')
        page.click('#start')
        assert page.evaluate('run.safari48.total===0 && award()')
        stats=page.evaluate("""()=>{
          const r=run;
          r.remaining=2700;r.target=60;$('sim').value=0;
          for(let j=0;j<2700&&run;j++){lastTick=performance.now()-1000;tick()}
          return [r.remaining,r.auto,r.safari48.total];
        }""")
        assert stats[0]==0 and stats[1]==stats[2] and stats[1]>1,stats
        wait_until(projector, f"JSON.parse(document.querySelector('.classScene').dataset.key).total==={stats[2]}")
        assert page.evaluate('p.safari48.trial.log.length===36')
        assert page.evaluate(legacy)==before
        page.evaluate("window.realPersist=persist;persist=async()=>false")
        page.click('#classRestart')
        assert page.evaluate('p.safari48.trial.log.length===36 && !p.safari48Rounds')
        page.evaluate('()=>{persist=window.realPersist}')
        page.click('#classRestart')
        wait_until(page,"!$('classSaving').open")
        assert page.evaluate("!p.safari48 && p.safari48Rounds[0].manualLog[1][1]==='selected'")
        page.select_option('#classRound','0')
        assert page.evaluate("document.querySelector('#honorList li').dataset.earned==='true'")
        page.click('#honorSummary')
        page.click('#honorSample')
        wait_until(page,"!$('diplomaPicture').hidden")
        page.click('#diplomaClose')
        assert page.evaluate("""()=>{
          $('carry-worlds').checked=false;
          if(selectedProfileCopy(p,'A').safari48Rounds)return false;
          $('carry-worlds').checked=true;
          $('carry-history').checked=false;
          return selectedProfileCopy(p,'B').safari48Rounds[0].trial.log.length===36
        }""")
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('p.safari48Rounds[0].trial.log.length===36 && !p.safari48')
        page.evaluate("""()=>{
          let seed=19;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
          const s=SafariLab.fresh(12);
          for(let i=0;i<500&&!SafariLab.complete(s);i++){
            SafariLab.step(s,'auto','fixed',rng);
            s.ready.forEach((r,j)=>{if(r&&!s.observed[j])s.observed[j]=s.total});
          }
          p.safari48={version:1,trial:SafariLab.exportTrial(s)};
          SafariClass.book();
        }""")
        page.click('#honorSummary')
        page.locator('#honorList button').first.click()
        wait_until(page,"!$('diplomaPicture').hidden")
        assert '授業用 第2周' in page.inner_text('#diplomaTitle')
        with page.expect_download() as out:
            page.click('#diplomaSave')
        assert out.value.path().read_bytes()[:4]==bytes([137,80,78,71])
        page.click('#diplomaClose')
        with page.expect_download() as backup:
            page.evaluate("$('partExport').click()")
        path=backup.value.path()
        page.set_input_files('#partImport',{'name':'test.json','mimeType':'application/json','buffer':path.read_bytes()})
        wait_until(page,'data.profiles.length===2')
        assert page.evaluate("SafariLab.complete(SafariClass.restore(p.safari48)) && p.safari48Rounds[0].manualLog.length===2")
        assert not errors,errors
        print('safari classroom OK')
        browser.close()
