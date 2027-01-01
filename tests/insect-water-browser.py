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
    page.goto(base+'insect-trail.html?preview=water',timeout=60000)
    page.set_default_timeout(16000)
    page.locator('#waterCompare summary').click()
    for i in range(20,30):
        page.select_option('#waterType',str(i))
        page.evaluate("Promise.all([...document.querySelectorAll('#waterDialog img')].map(im=>im.decode()))")
        page.click('#waterPause')
        assert page.locator('#waterAnimal').evaluate('''el=>{
          const a=el.getAnimations({subtree:true});
          return a.length>0&&a.every(x=>x.playState==='paused')
        }''')
        assert page.locator('#waterStrip img').count()==(5 if i<25 else 3 if i<28 else 2)
        if i>=27:
            assert page.locator('#waterAnimal').evaluate("el=>el.getAnimations({subtree:true}).length===2")
        if i==25:
            assert page.evaluate("""()=>{
              const el=document.querySelector('#waterAnimal'),a=el.getAnimations()[0];
              if(a.animationName!=='surface190')return false;
              a.currentTime=7800;
              const r=el.getBoundingClientRect(),scene=el.parentElement.getBoundingClientRect();
              return r.top>=scene.top&&r.top<scene.top+scene.height*.09
            }""")
        if i==27:
            assert page.evaluate("""()=>{
              const el=document.querySelector('#waterAnimal'),list=el.getAnimations({subtree:true});
              const opacity=t=>{
                for(const a of list)a.currentTime=t;
                return +getComputedStyle(el,'::after').opacity;
              };
              return [0,3500,7000,10500].every(t=>opacity(t)>.9&&opacity(t+2000)===0);
            }""")
        if i>=28:
            assert page.evaluate("""()=>{
              const el=document.querySelector('#waterAnimal'),glow=getComputedStyle(el,'::after');
              const center=(parseFloat(glow.top)+parseFloat(glow.width)/2)/el.offsetHeight;
              return center>.85&&center<.94;
            }""")
        page.locator('#waterScene').screenshot(path=f'/tmp/water{i}.png')
        page.click('#waterPause')
    page.set_viewport_size({'width':360,'height':700})
    page.emulate_media(reduced_motion='reduce')
    for i in range(20,30):
        page.select_option('#waterType',str(i))
        assert not page.locator('#waterAnimal').evaluate('el=>el.getAnimations({subtree:true}).length')
        assert page.evaluate("document.querySelector('#waterDialog').scrollWidth<=360")
    page.click('#waterClose')
    page.emulate_media(reduced_motion='no-preference')
    page.locator('#areas button').nth(2).click()
    page.click('#waterHere')
    assert page.input_value('#waterType')=='22'
    page.click('#waterClose')
    page.check('#still')
    page.click('#waterStart')
    assert not page.is_visible('#waterPause')
    assert not page.locator('#waterAnimal').evaluate('el=>el.getAnimations({subtree:true}).length')
    page.click('#waterClose')
    page.locator('details').last.locator('summary').click()
    assert snapshot()['log']==[]
    log=[[0,-1,1]]*2000
    load({'format':'QQ-insect-trial-1','seed':1,'log':log})
    page.get_by_text('試験記録を復元しました。').wait_for()
    page.select_option('#watch','26')
    page.click('#myWater')
    assert page.input_value('#waterType')=='26'
    page.click('#waterClose')
    assert snapshot()['log']==log
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS water 10 adults, comparison, pause, still, reduced, narrow, nursery and JSON isolation')
