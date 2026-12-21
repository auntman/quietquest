"""Classroom-only album, print, cross-profile deduplication, backups and isolation."""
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
        page.click('#start')
        page.evaluate("""()=>{
          Math.random=()=>0;award();
          for(let i=0;i<5400;i++)SafariLife.advance(run,1,1);
          award();
          for(let i=0;i<8;i++)award();
        }""")
        page.click('#classWatch summary')
        page.locator('#fieldCards .field-scene').first.scroll_into_view_if_needed()
        wait_until(page,'p.safari48.photos.some(r=>r[6]===0)')
        page.click('#end')
        assert page.evaluate("p.safari48.photos.some(r=>r[6]===12) && p.safari48.trial.log.length===10")
        page.click('#classRestart')
        wait_until(page,"!$('classSaving').open")
        def session(mode,test=False):
            if page.evaluate("source==='none'"):page.click('#manual')
            page.select_option('#mode',mode)
            page.set_checked('#testMode',test)
            page.click('#start')
            page.evaluate("award(true,'S01')")
            page.click('#end')
        session('single')
        session('continue',True)
        assert page.evaluate('!p.safari48 && !p.safariCards')
        session('catalog')
        assert page.evaluate('!p.safari48 && p.safariCards.length===1')
        page.evaluate('persist(true)')
        page.reload()
        wait_until(page,'ready')
        page.evaluate("selectTab('catalog')")
        page.select_option('#catTheme','safari')
        wait_until(page,"$('safariAlbum').open && $('albumShots').children.length>=2")
        assert page.evaluate("printRows.find(x=>x.id==='safari48-S01').count===11")
        page.locator('#albumShots button').first.click()
        wait_until(page,"!$('shotSave').disabled")
        with page.expect_download() as out:
            page.click('#shotSave')
        import struct
        assert struct.unpack('>II',out.value.path().read_bytes()[16:24])==(1280,840)
        page.click('#shotClose')
        assert page.evaluate("""()=>{
          const count=$('albumShots').children.length;
          $('carry-worlds').checked=false;$('carry-catalog').checked=true;
          const copy=selectedProfileCopy(p,'partial');
          if(copy.safari48Rounds||copy.safariCards.length!==11)return false;
          data.profiles.push(copy);
          const duplicate=structuredClone(p);duplicate.id=uid();data.profiles.push(duplicate);
          validate(data);
          $('catScope').value='all';renderCatalog();
          if(printRows.find(r=>r.id==='safari48-S01').count!==11||$('albumShots').children.length!==count)return false;
          const bad=structuredClone(data);bad.profiles[0].safari48Rounds[0].photos[0][5]=99;
          try{validate(bad);return false}catch{}
          return true
        }""")
        page.select_option('#safariKind','幻想')
        assert page.evaluate("!printRows.some(r=>r.id.startsWith('safari48-'))")
        page.select_option('#catTheme','forest')
        assert page.is_hidden('#safariAlbum')
        page.evaluate("""()=>{
          const s=SafariLab.fresh(12);SafariCalendar.init(s);SafariLife.restore(s);
          const r={safari48:s,mode:'continue'},lab=SafariLab;
          let seed=19;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
          function step(mode,season,time,weather){
            const env={season,time,weather};
            const id=lab.step(s,mode,'fixed',rng,null,4,env);
            s.calendar.scenes.push(SafariCalendar.encode(env));SafariLife.found(s,id,false);
            const extra=s.bonus.found.flatMap((n,i)=>n===s.total?[40+i]:[]);
            SafariAlbum.found(r,id,extra);
            if(!s.bonus.pairAt&&s.bonus.pair)s.bonus.pairAt=s.total;
          }
          for(let i=0;i<500;i++)step('auto',1,'day','sun');
          for(const zone of ['water','plain','woods','stars'])for(const time of ['night','dusk'])
           for(let i=0;i<70;i++)step(zone,1,time,'after');
          if(!s.bonus.found.every(Boolean)||s.photos.length!==8)throw Error('bonus');
          SafariClass.save(r);
          validate(data);
          $('catScope').value='profile';$('catTheme').value='safari';$('safariKind').value='all';
          $('albumWorld').value='all';renderCatalog();
          window.print=()=>{window.printed=true};
          selectPrintAll(true);
        }""")
        page.select_option('#albumWorld','12')
        assert page.locator('#albumShots button').count()==8
        for j in range(8):
            page.locator('#albumShots button').nth(j).click()
            wait_until(page,"!$('shotSave').disabled")
            page.click('#shotClose')
        page.evaluate("printCatalog()")
        assert page.evaluate("window.printed && $('printRoot').querySelectorAll('img').length===48")
        assert not errors,errors
        print('PASS archived observations, generation, PNG, profile copy, catalog mode, test/single isolation and damaged data')
        browser.close()
