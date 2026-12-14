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
        page.select_option('#theme','park')
        print('visible',page.is_visible('#plEnable'),page.evaluate("document.querySelector('#alert').textContent"),errors,flush=True)
        page.check('#plEnable')
        page.click('#manual')
        page.evaluate("""()=>{
          $('minutes').value='45';$('interval').value='60';$('first').value='60';
          $('variation').value='0';$('sim').value='10';
        }""")
        page.click('#start')
        assert page.evaluate("run.parkLab&&run.world.total===0")
        page.evaluate("advanceLesson(60)")
        assert page.evaluate("run.auto===1&&run.world.total===1&&validParkLab(p)")
        page.click('#pause')
        page.evaluate('advanceLesson(10)')
        assert page.evaluate('run.elapsed===60&&!award(true)')
        page.click('#pause')
        page.click('#reward')
        page.evaluate('advanceLesson(2640)')
        assert page.evaluate("!run&&parkSaved().total===46&&parkSaved().activities[0].manual===1&&validParkLab(p)")
        print('45 min ok',errors,flush=True)
        assert page.evaluate('persist(true)')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('parkSaved().total===46')
        assert not page.is_checked('#plEnable')
        page.check('#plEnable')
        page.click('#parkBook summary')
        with page.expect_download() as download:page.click('#parkCard')
        assert download.value.path().stat().st_size>10000
        page.set_viewport_size({'width':1024,'height':600})
        page.click('#parkLook')
        assert page.is_visible('#parkPanorama .park-scenery')
        page.click('#parkLookClose')
        project=page.context.new_page()
        project.goto(url+'?view=project')
        page.click('#manual') if page.evaluate("vol===null") else None
        page.click('#start')
        wait_until(project,"!!document.querySelector('#projectRoot .park-scenery')")
        page.evaluate("""()=>{
          for(let i=0;i<9;i++)for(let j=0;j<6;j++)award(true,'park-'+i);
          advanceLesson(12)
        }""")
        page.click('#end')
        assert page.evaluate("!run&&parkSaved().activities.length===2&&validParkLab(p)&&parkHonors(parkSaved()).every(a=>a.earned)")
        with page.expect_download() as cert:page.click('#parkCard')
        assert 'certificate' in cert.value.suggested_filename
        page.locator('#plManagement summary').first.click()
        with page.expect_download() as backup:page.click('#plExport')
        file=backup.value.path().read_bytes()
        initial=page.evaluate('p.parkLabCatalog')
        for action,total in [('Copy',100),('Reset',0),('New',0)]:
            page.click('#pl'+action)
            wait_until(page,'!parkBusy')
            assert page.evaluate('parkSaved().total')==total,page.inner_text('#plStatus')
        page.select_option('#plList','original')
        wait_until(page,'!parkBusy&&parkSaved().total===100')
        for content,condition in [(b'{}',"$('plStatus').textContent.includes('復元できません')"),(file,"!parkBusy&&p.parkLab.parkArchives.length===4")]:
            page.set_input_files('#plImport',{'name':'park.json','mimeType':'application/json','buffer':content})
            wait_until(page,condition)
        assert page.evaluate('p.parkLabCatalog')==initial
        assert page.evaluate("""async()=>{
          const original=persist,before=JSON.stringify(p.parkLab);
          try{persist=async()=>false;await changePark('new');return before===JSON.stringify(p.parkLab)&&$('plStatus').textContent.includes('保存できません')}
          finally{persist=original}
        }""")
        page.check('#gameOff')
        page.click('#start')
        assert page.evaluate("run.off&&!run.parkLab&&!award(true)")
        page.click('#end')
        assert page.evaluate('parkSaved().total===100&&validParkLab(p)')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate("p.parkLab.parkArchives.length===4&&parkSaved().total===100")
        print('projection, certificate, archive, import, failed save, game off OK')
        page.uncheck('#gameOff')
        page.check('#plEnable')
        page.click('#manual')
        page.check('#testMode')
        page.select_option('#plManage','select')
        page.click('#plBody > details > summary')
        page.select_option('#plQuality','light')
        page.click('#start')
        assert page.evaluate("!award(true,'park-8')&&!publicState().parkPreview.visitors&&run.world.total===0")
        page.evaluate("""()=>{for(let i=0;i<4;i++)award(true,'park-0')}""")
        page.click('#plImprove')
        assert page.evaluate("run.world.amenities.bench&&run.parkStats.equipped===1")
        page.evaluate("""()=>{$('sim').value='100';advanceLesson(90)}""")
        assert page.evaluate("run.auto===0")
        page.click('#end')
        assert page.evaluate("parkSaved().total===100&&parkSaved().activities.length===2")
        assert page.evaluate('p.parkLabCatalog')==initial
        assert page.evaluate("""()=>{
          $('carry-worlds').checked=true;const q=selectedProfileCopy(p,'引継ぎ');
          const bad=structuredClone(parkSaved());
          bad.visits['park-1'].manual++;
          return !validParkWorld(bad)&&validParkLab(p)&&JSON.stringify(q.parkLab)===JSON.stringify(p.parkLab)
        }""")
        assert not errors,errors
        browser.close()
    server.shutdown()
