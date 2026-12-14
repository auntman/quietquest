"""Simulated lesson time, no live microphone or real-time performance claim."""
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
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.set_default_timeout(8000)
        page.add_init_script("""let clockMs=0;
          performance.now=()=>clockMs;
          window.advanceLesson=(steps,ms=1000)=>{for(let i=0;i<steps;i++){clockMs+=ms;tick()}};
        """)
        page.on('dialog',lambda d:d.accept(d.default_value) if d.type=='prompt' else d.accept())
        page.goto(url)
        wait_until(page,'ready')
        page.check('#gameOff')
        assert page.evaluate("""()=>{
          const original=JSON.stringify(p.worlds);
          for(const key of ['forest','safari','aquarium','insects','ice','town','farm','flowers','park']){
            $('theme').value=key;
            startRun();
            if(!run?.off||award(true))throw Error(key);
            advanceLesson(5);
            endRun();
            if(JSON.stringify(p.worlds)!==original)throw Error(key+' mutated');
          }
          return true;
        }""")
        page.uncheck('#gameOff')
        page.select_option('#theme','park')
        page.check('#plEnable')
        page.click('#manual')
        page.evaluate("""()=>{
          $('minutes').value='45';$('plTime').value='night';$('plEvent').value='auto';$('plBoard').checked=true;
          startRun();
          for(let i=0;i<9;i++)for(let j=0;j<6;j++)award(true,'park-'+i);
          advanceLesson(9)
        }""")
        assert page.evaluate('persist(true)')
        cdp=page.context.new_cdp_session(page)
        def sample():
            page.wait_for_timeout(300)
            cdp.send('HeapProfiler.collectGarbage')
            print(cdp.send('Runtime.getHeapUsage')['usedSize'],cdp.send('Memory.getDOMCounters'),flush=True)
            return page.evaluate("""()=>{
              const svg=$('preview').querySelector('.park-scenery');
              return [svg.querySelectorAll('*').length,svg.getAnimations({subtree:true}).length];
            }""")
        before=sample()
        print('start',before)
        assert before[1]>0
        for i in range(3):
            page.evaluate("""i=>{
              const svg=$('preview').querySelector('.park-scenery');
              const animations=svg.getAnimations({subtree:true});
              for(let j=1;j<=240;j++){
                for(const a of animations)a.currentTime=(i*240+j)*10000;
                svg.getBoundingClientRect()
              }
            }""",i)
            assert sample()==before
        page.click('#pause')
        assert page.evaluate("""$('preview').querySelector('.park-scenery').dataset.moving==='no'""")
        page.click('#end')
        assert page.evaluate('persist(true)')
        page.click('#parkLook')
        page.select_option('#parkLookEvent','fireworks')
        page.wait_for_timeout(600)
        if os.getenv('REVIEW'):
            page.locator('#parkPanorama svg').first.screenshot(path=os.getenv('REVIEW'))
        page.click('#parkLookClose')
        # An older simple park may only have totals, with no per-item times.
        page.uncheck('#plEnable')
        page.click('#manual')
        page.click('#start')
        page.click('#reward')
        page.click('#end')
        assert page.evaluate('p.worlds.park.total===1&&parkSaved().total===54')
        page.click('[data-tab="data"]')
        with page.expect_download() as snapshot:
            page.click('#backup')
        content=snapshot.value.path().read_bytes()
        expected=page.evaluate('[p.worlds.park,p.parkLab,p.parkLabCatalog]')
        page.get_by_text('年度引継ぎ・部分バックアップ',exact=True).click()
        profile=page.evaluate('p.id')
        page.uncheck('#carry-history')
        page.click('#carryYear')
        assert profile!=page.evaluate('p.id')
        assert page.evaluate('[p.worlds.park,p.parkLab,p.parkLabCatalog]')==expected
        assert page.evaluate('!p.history.length')
        page.set_input_files('#restore',{'name':'all.json','mimeType':'application/json','buffer':content})
        wait_until(page,"$('alert').textContent.includes('復元しました')")
        assert page.evaluate('p.id')==profile
        assert page.evaluate('[p.worlds.park,p.parkLab,p.parkLabCatalog]')==expected
        print('Year rollover and full backup with simple and trial parks OK')
        assert not errors,errors
        browser.close()
    server.shutdown()
