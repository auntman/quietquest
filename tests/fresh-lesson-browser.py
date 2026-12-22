"""Check aquarium scenes, cards and discovery filtering."""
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
    url = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
        page = browser.new_page()
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.set_default_timeout(8000)
        page.goto(url)
        page.on('dialog',lambda d:d.accept())
        page.click('#manual')
        page.select_option('#theme','aquarium')
        page.select_option('#mode','continue')
        page.click('#start')
        page.evaluate("award(true,'aquarium-0');draw(true)")
        page.click('#end')
        page.click('#aquariumReview summary')
        wait_until(page,"document.querySelectorAll('#aquariumAnimal option').length===1")
        before=page.evaluate("JSON.stringify([p.worlds.aquarium,p.catalog,p.history])")
        page.evaluate("$('daylight').value='night';draw(true);persist(true)")
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate("JSON.stringify([p.worlds.aquarium,p.catalog,p.history])")==before
        assert page.evaluate('!p.worlds.aquarium.freshLesson1')
        page.click('#manual')
        page.select_option('#theme','aquarium')
        page.select_option('#mode','continue')
        page.locator('#aquariumReview').evaluate('e=>e.open=true')
        page.check('#freshEnable')
        page.click('#start')
        assert page.evaluate("""()=>{
          for(let i=0;i<15;i++)if(!award(i%2===0))return false;
          draw(true);
          return run.world.total===16 && Object.values(run.world.freshLesson1).length===5 &&
            Object.values(run.world.freshLesson1).every(r=>r.steps.length===3&&r.auto+r.manual===3)
        }""")
        page.click('#end')
        wait_until(page,'!run')
        page.evaluate('validate(structuredClone(data))')
        after=page.evaluate('JSON.stringify(p.worlds.aquarium.freshLesson1)')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('JSON.stringify(p.worlds.aquarium.freshLesson1)')==after
        assert page.evaluate("""()=>{
          const bad=structuredClone(data);
          bad.profiles[0].worlds.aquarium.freshLesson1.dojo.steps=[-2];
          try{validate(bad);return false}catch{return true}
        }""")
        assert not errors,errors
        print('PASS opt-in, manual/auto, growth, reload and validation')
