"""Insect lesson acceptance with a separate projector and isolated browser profile."""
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
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'],proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('BASE_URL') and os.getenv('HTTPS_PROXY') else None)
        page = browser.new_context(ignore_https_errors=True).new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.set_default_timeout(8000)
        page.add_init_script("""const originalTimer=window.setInterval;
            window.setInterval=(f,...args)=>f.name==='tick'?0:originalTimer(f,...args);""")
        page.on('pageerror',lambda e:print(e))
        url=os.getenv('BASE_URL',url)
        page.goto(url,timeout=60000)
        wait_until(page,'ready')
        page.click('#manual')
        page.select_option('#theme','insects')
        page.select_option('#mode','continue')
        page.check('#insect50')
        projector=page.context.new_page()
        projector.on('pageerror',lambda e:errors.append(str(e)))
        projector.goto(url+'?view=project')
        legacy="JSON.stringify([p.worlds.insects,p.catalog])"
        before=page.evaluate(legacy)
        page.click('#start')
        page.evaluate("$('sim').value=0;run.target=1;lastTick=performance.now()-1000;tick()")
        assert page.evaluate("run.auto===1&&!award(true,'INS50')")
        page.select_option('#specific','INS01')
        page.click('#specificGo')
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.insLessonScene img')?.naturalWidth>0")
        page.click('#insectCheck')
        assert page.is_disabled('#insectCheck')
        page.click('#pause')
        page.evaluate("lastTick=performance.now()-1000;tick()")
        assert page.evaluate('run.insect50.s.time<2')
        page.click('#pause')
        page.evaluate("InsectClass.advance(run,650);draw(true)")
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.insLessonScene span')?.textContent.includes('幼虫')")
        page.evaluate("InsectClass.advance(run,3100);draw(true)")
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.insflowerBug')?.naturalWidth>0")
        page.click('#pause')
        wait_until(projector,"!!document.querySelector('.insLessonScene.paused')")
        page.click('#pause')
        page.click('#end')
        assert page.evaluate('persist(true)')
        page.evaluate('validate(structuredClone(data));true')
        assert page.evaluate(legacy)==before
        saved=page.evaluate('JSON.stringify(p.insect50)')
        assert page.evaluate("""()=>{const copy=structuredClone(data);
        copy.profiles.find(q=>q.id===p.id).insect50.events[0][2]=55;
        try{validate(copy);return false}catch{return true}}""")
        page.reload()
        wait_until(page,'ready')
        page.click('#manual')
        page.select_option('#theme','insects')
        page.check('#insect50')
        page.click('#start')
        assert page.evaluate('run.insect50.s.total===2&&InsectTrial.field(run.insect50.s,0).step===4')
        page.click('#end')
        page.check('#testMode')
        page.click('#manual')
        page.click('#start')
        page.click('#reward')
        page.evaluate('''()=>{
          const a=run.insect50;
          for(let i=0;i<2000;i++){InsectClass.advance(run,60);InsectTrial.lessonDraw(a.s)}
          if(a.s.size!==50||a.s.open!==6)throw Error('locked');
          InsectClass.options(a);
        }''')
        for i in [*range(10,20),*range(30,50)]:
            cls="woodAdult" if i<20 else "fieldAdult"
            page.select_option('#insectWatch',str(i))
            for tab in (page,projector):
                wait_until(tab,f"document.querySelector('.insLessonScene')?.dataset.key.startsWith('{i}/')&&document.querySelector('.{cls}')?.naturalWidth>0")
        page.select_option('#insectWatch','28')
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.inswaterPic')?.naturalWidth>0")
        page.select_option('#insectWatch','49')
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.insLessonScene span')?.textContent.includes('ゴライアス')")
        assert page.locator('.insLessonScene img').count()==1
        page.click('#end')
        assert page.evaluate('JSON.stringify(p.insect50)')==saved
        assert page.evaluate(legacy)==before
        assert not errors,errors
        browser.close()
print('PASS lesson, projection, automatic/manual, pause, restore, test isolation and legacy')
