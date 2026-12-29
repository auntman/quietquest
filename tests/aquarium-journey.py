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
        page.emulate_media(reduced_motion='reduce')
        page.evaluate("""()=>{
          let seed=154
          Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
        }""")
        for zone,key in [('fresh','fresh'),('tour','tropical'),('reef','reef'),('ocean','ocean'),('jelly','jelly')]:
            page.select_option('#tankZone',zone)
            rank=page.evaluate("""key=>{
              for(let i=0;i<80;i++){
                const s=FreshTank.summary(run.world)[key];
                if(s.count>=20&&s.kinds>=6&&s.rank===5)return s.rank;
                award(false)
              }
            }""",key)
            assert rank==5,(zone,page.evaluate('FreshTank.summary(run.world)'))
            if zone=='fresh':
                page.evaluate('FreshTank.grow(run,1801);draw(true)')
                page.locator('#habitatPanel').evaluate('e=>e.open=true')
                for _ in range(5):
                    page.select_option('#fresh-bottom','AE01')
                    page.select_option('#fresh-bottom','auto')
                page.select_option('#fresh-bottom','none')
                page.select_option('#fresh-bottom','auto')
                assert page.locator('#habitatChanges p').count()==10
                assert '置かない → 自動' in page.locator('#habitatChanges p').first.text_content()
                page.click('#project-fresh')
                wait_until(page,'!!run.world.aquaGoals1.habitat')
                page.click('#project-fresh')
            if zone in ('ocean','jelly'):
                goal,fish=('school','AQ31') if zone=='ocean' else ('action','AQ41')
                page.evaluate('id=>{award(true,id);draw(true)}',fish)
                wait_until(page,'!!run.world.aquaGoals1.'+goal)
        assert page.evaluate('!run.world.aquaGoals1.master')
        page.select_option('#tankZone','fantasy')
        page.evaluate('for(let i=0;i<12;i++)award(false)')
        assert page.evaluate('!run.world.aquaGoals1.master')
        page.evaluate('award(false);draw(true)')
        before=page.evaluate('run.world.aquaGoals1')
        assert before.get('master'),before
        print('PASS journey',page.evaluate('FreshTank.summary(run.world).total'),before)
        page.click('#end')
        wait_until(page,'!run')
        page.evaluate('validate(structuredClone(data))')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('p.worlds.aquarium.aquaGoals1.master')==before['master']
        assert page.evaluate("p.worlds.aquarium.habitatLog1.length===10")
        assert not errors,errors
        browser.close()
