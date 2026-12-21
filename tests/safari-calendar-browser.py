"""Classroom clock, environment replay, partner visibility and milestones."""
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
        page.click('#classSettings summary')
        page.evaluate("""()=>{
          $('classPace').value='short';$('classSpecial').value='2';$('classFantasy').value='0';
          $('classFocus').value='1';$('classClimate').value='0';$('classAge').value='adult';
          $('sim').value=0;storeConfig();
        }""")
        def start():
            if page.evaluate("source==='none'"):page.click('#manual')
            page.click('#start')
        start()
        assert page.evaluate("""()=>{
          const r=run,s=r.safari48,c=s.calendar;
          award(true,'S01');award(true,'S02');
          if(c.seconds||s.pace!=='short'||s.bonus.settings[0]!==6)return false;
          SafariCalendar.advance(r,5,1);SafariCalendar.advance(r,1,0);
          for(let i=0;i<448;i++)SafariCalendar.advance(r,1,.5);
          if(c.seconds!==224||SafariCalendar.current(s).time!=='dawn')return false;
          lastTick=performance.now()-1001;tick();draw(true);
          return SafariCalendar.current(s).time==='day'&&$('fieldCards').children[1].classList.contains('classFocus')
        }""")
        wait_until(projector,"document.querySelector('.savannaLabel')?.textContent.includes('昼') && document.querySelector('.savannaMate')?.naturalWidth>0")
        page.click('#pause')
        page.evaluate("lastTick=performance.now()-1000;tick()")
        page.click('#end')
        assert page.evaluate('p.safari48.calendar.sessions===0')
        for k in range(3):
            start()
            page.evaluate("""()=>{
              for(let i=0;i<300;i++)SafariCalendar.advance(run,1,1);
              award(true);draw(true)
            }""")
            page.click('#end')
            assert page.evaluate('p.safari48.calendar.sessions')==k+1
        start()
        assert page.evaluate("SafariCalendar.current(run.safari48).season===1")
        page.select_option('#classClimate','11')
        wait_until(projector,"document.querySelector('.savannaRain')!==null")
        page.click('#reward')
        page.evaluate("""()=>{
          $('classClimate').value='2';
          for(let i=0;i<240;i++)award();
          draw(true)
        }""")
        page.click('#end')
        out=page.evaluate('JSON.stringify(SafariClass.restore(p.safari48).bonus.found)')
        assert page.evaluate("""()=>{
          const rec=structuredClone(p.safari48);
          if(SafariClass.restore(rec).bonus.env.time!=='night')return false;
          rec.calendar.scenes[1]=64;
          try{SafariClass.restore(rec);return false}catch{}
          const s=SafariLab.fresh(15);
          for(let i=0;i<400;i++)SafariLab.step(s,'auto','fixed');
          const legacy={version:1,trial:SafariLab.exportTrial(s)};
          const old=SafariClass.restore(legacy);
          SafariCalendar.init(old);
          return old.calendar.start===400&&old.calendar.seconds===0&&old.pace==='standard'&&JSON.stringify(old.bonus.found)===JSON.stringify(s.bonus.found)
        }""")
        page.evaluate('persist(true)')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('JSON.stringify(SafariClass.restore(p.safari48).bonus.found)')==out
        assert page.evaluate('p.safari48.calendar.sessions===3')
        assert not errors,errors
        print('PASS valid time, pause, season, settings, partner, weather, bonus replay, old data and invalid scene')
        browser.close()
