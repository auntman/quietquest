"""Classroom scenery, unlocked routes, motion and classroom replay."""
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
        page.set_viewport_size({'width':1024,'height':700})
        projector.set_viewport_size({'width':1024,'height':700})
        page.click('#classSettings summary')
        page.select_option('#classZone','water')
        page.select_option('#classHelp','ramp')
        page.select_option('#classClimate','2')
        page.click('#start')
        page.evaluate("for(let i=0;i<12;i++)award()")
        assert page.evaluate("run.safari48.last===0")
        page.select_option('#specific','S15')
        page.click('#specificGo')
        bird="document.querySelector('.classScene .birdHead')"
        for tab in (page,projector):
            wait_until(tab,bird+"?.naturalWidth>0")
            assert tab.evaluate("getComputedStyle("+bird+").animationName==='qqBird'")
            assert '夜' in tab.locator('.savannaLabel').first.inner_text()
        projector.locator('.classScene').first.screenshot(path='/tmp/qq120.png')
        page.click('#pause')
        wait_until(projector,"getComputedStyle("+bird+").animationPlayState==='paused'")
        page.click('#pause')
        page.click("#habitatOptions summary")
        page.select_option('#safariQuality','light')
        wait_until(projector,"document.querySelector('.savannaSky').width===640 && !document.querySelector('.moving.classScene')")
        page.select_option('#safariQuality','still')
        wait_until(projector,"document.querySelector('.savannaSky').width===960 && !document.querySelector('.moving.classScene')")
        page.select_option('#safariQuality','standard')
        projector.emulate_media(reduced_motion='reduce')
        wait_until(projector,bird+"?.naturalWidth>0")
        assert projector.evaluate("getComputedStyle("+bird+").animationName==='none'")
        page.select_option('#classHelp','off')
        page.select_option('#classClimate','3')
        page.select_option('#classZone','plain')
        page.select_option('#specific','S01')
        page.click('#specificGo')
        page.select_option('#classAge','pair')
        wait_until(projector,"document.querySelector('.classScene .calf')?.naturalWidth>0")
        assert projector.locator('.classScene .savannaAnimal').count()==2
        page.select_option('#classAge','young')
        wait_until(projector,"document.querySelectorAll('.classScene .savannaAnimal').length===1")
        assert page.evaluate('run.safari48.total===14')
        wait_until(projector,"document.querySelector('.savannaLabel').textContent.includes('雨上がり')")
        assert page.evaluate("run.safari48.log.at(-1)[1]==='off' && run.safari48.last===0")
        assert page.evaluate("""async()=>{
          const q=document.querySelector('#preview .projection'),state=publicState();
          const images=[];
          for(let a=0;a<6;a++)for(let j=0;j<8;j++){
            state.safariFrame={a,ids:[8*a+j],total:14,level:3,quality:'standard',env:{season:a%4,time:'day',weather:'rain'}};
            SafariClass.render(q,state);
            images.push(...q.querySelectorAll('.classScene img'));
            if(q.querySelectorAll('.classScene canvas').length!==(a===5?0:2))return false;
          }
          await Promise.all(images.map(img=>img.decode()));
          draw(true);return images.every(img=>img.naturalWidth>0)
        }""")
        page.click('#end')
        page.evaluate('persist(true)')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate("""()=>{
          const s=SafariClass.restore(p.safari48);
          return s.total===14&&s.log[12][0]==='water'&&s.log[12][1]==='ramp'&&s.bonus.env.weather==='after'&&$('classHelp').value==='off'
        }""")
        assert not errors,errors
        print('PASS classroom scenes, teacher settings, pause, projection, quality, reduced motion, 48 render cases and replay')
        browser.close()
