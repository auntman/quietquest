"""Run against a temporary origin using python-playwright and Chromium."""
import functools
import http.server
import os
from pathlib import Path
import shutil
import threading

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=root))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'), args=['--no-sandbox'],proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('BASE_URL') and os.getenv('HTTPS_PROXY') else None)
    page = browser.new_page(ignore_https_errors=True)

    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept('次年度テスト') if dialog.type=='prompt' else dialog.accept())
    import json
    import time
    base=f'http://127.0.0.1:{server.server_port}/'
    base=os.getenv('BASE_URL',base)
    page.set_default_timeout(7000)
    page.set_viewport_size({'width':1366,'height':768})
    def snapshot():
        with page.expect_download() as file:
            page.click('#save')
        return json.loads(file.value.path().read_text())
    def load(data):
        page.set_input_files('#load',{'name':'insect.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
    page.goto(base+'insect-trail.html?preview=nest',timeout=60000)
    def check_turn():
        assert page.locator('.worker').first.evaluate("""e=>{
          const a=e.getAnimations()[0], signs=new Set();
          for(let i=0;i<=100;i++){
            a.currentTime=i*a.effect.getTiming().duration/100;
            const m=new DOMMatrix(getComputedStyle(e).transform);
            if(Math.hypot(m.a,m.b)<.99)return false;
            signs.add(Math.sign(m.a));
          }
          return signs.size===2;
        }""")
    for id,kind in [('38','ant'),('6','bee'),('7','bumble'),('48','cutter')]:
        page.select_option('#nestType',id)
        for count in [1,2,3]:
            page.select_option('#nestLevel',str(count))
            assert page.locator('.worker').count()==count
            assert kind+'-worker' in page.locator('.worker img').first.get_attribute('src')
        page.evaluate("Promise.all([...document.querySelectorAll('#nestScene img')].map(im=>im.decode()))")
        page.click('#nestPause')
        assert page.locator('.worker').first.evaluate('e=>e.getAnimations()[0].playState')=='paused'
        check_turn()
        for fraction,expected in [(0.2,'0'),(0.7,'1')]:
            opacity=page.locator('.worker').first.evaluate('''(e,t)=>{
              for(const a of e.getAnimations({subtree:true}))a.currentTime=t*a.effect.getTiming().duration;
              return getComputedStyle(e.querySelector('.cargo')).opacity;
            }''',fraction)
            assert opacity==expected
        page.locator('#nestScene').screenshot(path='/tmp/'+kind+'.png')
        page.click('#nestPause')
        page.select_option('#nestSide','in')
        page.evaluate("Promise.all([...document.querySelectorAll('#nestScene img:not([hidden])')].map(im=>im.decode()))")
        assert page.locator('.nurse').count()==1
        assert page.locator('.worker').first.evaluate('e=>getComputedStyle(e).animationName')=='deliver162'
        page.click('#nestPause')
        assert page.locator('#nestScene').evaluate("e=>e.getAnimations({subtree:true}).every(a=>a.playState==='paused')")
        check_turn()
        page.locator('#nestScene').screenshot(path='/tmp/'+kind+'-in.png')
        page.click('#nestPause')
        page.select_option('#nestSide','out')
    page.click('#nestClose')
    page.locator('details').last.locator('summary').click()
    assert snapshot()['log']==[]
    page.emulate_media(reduced_motion='reduce')
    for id in [6,38,7,48]:
        log=page.evaluate("""id=>{
          const s=InsectTrial.fresh(3),act=row=>InsectTrial.act(s,row);
          while(!s.seen[id]&&s.total<500)act([0,s.open>Math.floor(id/10)?Math.floor(id/10):-1,1]);
          for(const step of [0,1,3,4]){
            while(InsectTrial.field(s,id).step<step)act([0,0,1]);
            act([2,id,step]);
          }
          while(!InsectTrial.field(s,id).ready)act([0,0,1]);
          act([3,id,1]);
          return s.log;
        }""",id)
        load({'format':'QQ-insect-trial-2','seed':3,'log':log})
        page.get_by_text('試験記録を復元しました。').wait_for()
        page.select_option('#watch',str(id))
        page.click('#myNest')
        page.select_option('#nestSide','out')
        assert page.locator('.worker').count()==3
        assert not page.is_visible('#nestOptions')
        assert not page.locator('.worker').first.evaluate('e=>e.getAnimations().length')
        assert '4回' in page.inner_text('#nestStatus')
        page.click('#nestClose')
        assert snapshot()['log']==log
        page.click('#myNest')
        page.select_option('#nestSide','in')
        page.click('#nestSave')
        assert page.is_disabled('#nestSave')
        page.click('#nestClose')
        assert page.is_disabled('#observeNow')
        assert snapshot()['log']==log+[[2,id,0]]
        load(snapshot())
        page.wait_for_function("document.querySelector('#observeNow').disabled")
        assert snapshot()['log']==log+[[2,id,0]]
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS 4 nests and interiors, preview isolation, pause, reduced motion, JSON and next group')
