"""Safari classroom generations, chronology and dates absent from legacy logs."""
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
        assert page.evaluate("run.safari48.life.families[0][0].seconds===0 && !!run.safari48.life.titles[0]")
        wait_until(projector,"document.querySelector('.classScene .calf')?.naturalWidth>0")
        page.click('#pause')
        page.evaluate("SafariLife.advance(run,1,1)")
        assert page.evaluate("run.safari48.life.families[0][0].seconds===0")
        page.click('#pause')
        page.evaluate("""()=>{
          SafariLife.advance(run,3,1);SafariLife.advance(run,1,0);
          for(let n=0;n<5400;n++)SafariLife.advance(run,1,.5);
          if(run.safari48.life.families[0][0].seconds!==2700)throw Error('rate');
          for(let n=0;n<2700;n++)SafariLife.advance(run,1,1);
          award(true,'S01');
          if(run.safari48.life.families[0].length!==1)throw Error('manual');
          award();award();
        }""")
        assert page.evaluate('run.safari48.life.families[0].length===2 && run.safari48.total===4')
        wait_until(projector,"document.querySelector('.classScene .calf')?.naturalWidth>0 && document.querySelector('.stageLabel').textContent.includes('第2世代')")
        page.evaluate("""()=>{
          while(run.safari48.total<12)award();
          $('classZone').value='water';let rolls=[.82,0];Math.random=()=>rolls.shift()||0;award();
          for(let n=0;n<1800;n++)SafariLife.advance(run,1,1);
          draw(true);
        }""")
        wait_until(projector,"document.querySelector('.classScene .calf')?.src.includes('elephant-juvenile')")
        page.click('#end')
        page.evaluate("persist(true)")
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate("""()=>{
          const s=SafariClass.restore(p.safari48),life=s.life;
          return life.times.length===13&&life.families[8][0].junior&&life.families[0][0].grown&&
            life.families[0][1].seconds===1800&&life.families[0][1].at===3;
        }""")
        page.click('#classBook summary')
        page.locator('#classList summary').first.click()
        wait_until(page,"$('classList').textContent.includes('第2回・指定')")
        assert page.evaluate("""()=>{
          for(const mutate of [v=>v.times.pop(),v=>v.titles[0]='bad',v=>v.families[0][1].at=2,v=>v.families[8][0].seconds=-1]){
            const copy=structuredClone(p.safari48);mutate(copy.life);
            try{SafariClass.restore(copy);return false}catch{}
          }
          const legacy=structuredClone(p.safari48);delete legacy.life;
          try{SafariClass.restore(legacy);return false}catch{}
          delete legacy.photos;delete legacy.calendar;
          const old=SafariClass.restore(legacy);
          let rolls=[.82,0];SafariLab.step(old,'water','fixed',()=>rolls.shift()||0);SafariLife.found(old,8,false);
          return old.life.start===13&&old.life.times.length===1&&!old.life.titles[0]&&old.life.families[8][0].at===14;
        }""")
        assert page.evaluate("""()=>{
          const lab=SafariLab,s=lab.fresh(12);
          SafariLife.restore(s);
          let seed=19;
          const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
          for(let i=0;i<500;i++){
            const id=lab.step(s,'auto','fixed',rng);
            SafariLife.found(s,id,false);
          }
          if(s.life.titles[7]||s.life.titles[2])return false;
          s.observed.fill(s.total);SafariLife.titles(s);
          const saved=structuredClone(s.life.titles);
          SafariLife.titles(s,'2026-01-01T00:00:00.000Z');
          const copy=SafariClass.restore({version:1,trial:lab.exportTrial(s),life:s.life});
          return !!saved[2]&&!!saved[7]&&!!saved[8]&&JSON.stringify(copy.life.titles)===JSON.stringify(saved)
        }""")
        page.click('#classRestart')
        wait_until(page,"!$('classSaving').open")
        page.select_option('#classRound','0')
        assert '第2世代' in page.inner_text('#classFamilies') or page.evaluate("$('classFamilies').textContent.includes('第2世代')")
        assert page.evaluate("p.safari48Rounds[0].life.times.length===13 && !p.safari48")
        assert page.evaluate(legacy)==before
        assert not errors,errors
        print('PASS generations, effective rate, juvenile projection, timestamps, corruption rejection and old data')
        browser.close()
