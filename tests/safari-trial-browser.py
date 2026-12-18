"""Shadow trial on real rendered parent and child, without granting an award."""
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



def setup_sightings(page):
    page.evaluate("""()=>{
          const original=choose;
          window.sighting=()=>{
            choose=()=>items('safari').find(a=>a.id==='safari-2');
            try{award(false)}finally{choose=original}
          };
          window.advance=n=>{for(let i=0;i<n;i++)safariAdvance(run,1,1);draw(true)};
          }""")


with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT)) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
        page = browser.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.set_default_timeout(8000)
        page.add_init_script("""const originalTimer=window.setInterval;
            window.setInterval=(f,...args)=>f.name==='tick'?0:originalTimer(f,...args);""")
        page.goto(url+'?safariTrial=water')
        wait_until(page,'ready')
        page.click('#manual')
        page.select_option('#theme','safari')
        page.select_option('#mode','continue')
        page.select_option('#safariStyle','lineage')
        page.select_option('#safariTrialMode','fixed')
        page.click('#start')
        setup_sightings(page)
        page.evaluate('''()=>{
          vol=0;
          crypto.getRandomValues=a=>{a[0]=4000000000;return a};
          sighting();advance(5400);
          for(let i=0;i<5;i++)award(true,'safari-2');
          sighting()
        }''')
        wait_until(page,'safariTrials.get(run)?.tries===1')
        page.evaluate("safariTrialObserve(run,run.discovery.serial)")
        page.evaluate("award(true,'safari-2')")
        page.wait_for_timeout(120)
        assert page.evaluate("safariTrials.get(run).tries===1")
        page.evaluate('''()=>{
          const serial=run.discovery.serial;
          for(const prop of ['off','paused','test']){
            run[prop]=true;
            if(safariTrialEligible(run,serial))throw Error(prop);
            run[prop]=false;
          }
          vol=null;if(safariTrialEligible(run,serial))throw Error('invalid');
          vol=0;
          const f=run.world.safariGrowth['safari-2'].family;
          f.seconds=5400;if(safariTrialEligible(run,serial))throw Error('adult');
          f.seconds=0;
        }''')
        page.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        page.select_option('#habitatVisit','savanna')
        page.evaluate('sighting()')
        page.wait_for_timeout(150)
        assert page.evaluate('safariTrials.get(run).tries===1')
        page.select_option('#habitatVisit','water')
        page.select_option('#safariQuality','still')
        page.add_style_tag(content='#preview .safari-young {visibility:hidden!important}').evaluate('s=>s.id="hideYoung"')
        page.evaluate('sighting()')
        page.wait_for_timeout(180)
        assert page.evaluate('safariTrials.get(run).tries===1')
        page.evaluate("document.getElementById('hideYoung').remove()")
        page.select_option('#safariQuality','light')
        for n in range(2,17):
            page.evaluate('sighting()')
            wait_until(page,f'safariTrials.get(run).tries==={n}')
            assert page.evaluate('safariTrials.get(run).found')==(n==16)
        assert page.evaluate('run.world.total===run.auto+run.manual && run.world.total===p.catalog["safari-2"].count')
        page.evaluate('sighting()')
        assert page.evaluate("safariTrials.get(run).tries===16")
        page.click('#end')
        assert page.evaluate("!JSON.stringify(p).includes('safariTrial')")
        assert not errors,errors
        browser.close()
    server.shutdown()
