"""Simulated lesson time, no live microphone or real-time performance claim."""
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
        page.add_init_script("""let clockMs=0;
          performance.now=()=>clockMs;
          window.advanceLesson=(steps,ms=1000)=>{for(let i=0;i<steps;i++){clockMs+=ms;tick()}};
        """)
        page.on('dialog',lambda d:d.accept())
        page.goto(url)
        wait_until(page,'ready')
        page.click('#manual')
        for key in ['town','farm','flowers','forest','safari','ice','insects','aquarium','park']:
            if page.evaluate("source==='none'"):page.click('#manual')
            page.select_option('#theme',key)
            page.select_option('#mode','continue')
            page.evaluate("""()=>{
              $('minutes').value='45';$('interval').value='60';$('first').value='60';
              $('variation').value='0';$('sim').value='10';
            }""")
            page.click('#start')
            page.evaluate('advanceLesson(1,10000)')
            assert page.evaluate('run.elapsed===0&&run.progress===0')
            page.click('#pause')
            page.evaluate('advanceLesson(10)')
            assert page.evaluate('run.elapsed===0&&run.progress===0')
            page.click('#pause')
            page.evaluate('advanceLesson(2699)')
            stats=page.evaluate('[run.auto,run.remaining,run.world.total,run.world.objects.length,document.querySelectorAll("#preview *").length]')
            print(key,stats,flush=True)
            assert stats[:3]==[44,1,44]
            page.evaluate('advanceLesson(1)')
            wait_until(page,'!run')
            assert page.evaluate("p.worlds[$('theme').value].total===45")
            assert page.evaluate('persist(true)')
        page.click('#manual')
        page.select_option('#theme','town')
        page.select_option('#mode','continue')
        page.evaluate("""
          $('minutes').value='1';$('first').value='5';$('interval').value='5';$('variation').value='0';
        """)
        page.click('#start')
        page.evaluate('advanceLesson(582,103);advanceLesson(1,54)')
        print('irregular clock',page.evaluate('[run?.remaining,p.history[0].auto]'),flush=True)
        assert page.evaluate('!run && p.history[0].auto===12')
        assert page.evaluate('persist(true)')
        # An update straddling the end must not award a discovery due after it.
        page.click('#manual')
        page.evaluate("$('minutes').value='1';$('first').value='60.5'")
        page.click('#start')
        page.evaluate('advanceLesson(59);advanceLesson(1,900);advanceLesson(1,900)')
        assert page.evaluate('!run && p.history[0].auto===0 && p.history[0].elapsed===60')
        assert page.evaluate('persist(true)')
        before=page.evaluate('JSON.stringify([p.worlds,p.history,p.catalog])')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('JSON.stringify([p.worlds,p.history,p.catalog])')==before
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS simulated quiet lessons, gap, pause and reload')
