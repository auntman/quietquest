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
    page.goto(base+'insect-trail.html?preview=grass',timeout=60000)
    page.set_default_timeout(15000)
    for i in range(30,50):
        page.select_option('#fieldType',str(i))
        page.evaluate("Promise.all([...document.querySelectorAll('#fieldDialog img')].map(im=>im.decode()))")
        assert page.locator('#fieldStrip button').count()==5
        page.click('#fieldPause')
        assert page.locator('.fieldAdult').evaluate("e=>e.getAnimations()[0].playState==='paused'")
        if i in (30,31,32,33,38):
            assert page.locator('.fieldAdult').evaluate("""el=>{
              const a=el.getAnimations()[0],t=a.effect.getTiming().duration;
              const sample=n=>{
                a.currentTime=t*n/100;
                return new DOMMatrix(getComputedStyle(el).transform);
              };
              for(let n=0;n<=100;n++)if(Math.abs(sample(n).a)<.95)throw Error('collapsed '+n);
              return sample(48).a>0&&sample(50).a<0&&sample(98).a<0&&
                sample(23).e<sample(29).e&&sample(73).e>sample(79).e&&sample(26).f<0;
            }""")
        if i in (41,44,45,48):
            assert page.locator('.fieldAdult').evaluate("""(el,i)=>{
              const a=el.getAnimations()[0], duration=a.effect.getTiming().duration;
              const at=n=>{
                a.currentTime=duration*n/100;
                return new DOMMatrix(getComputedStyle(el).transform);
              };
              if(i===41)return at(29).b<0&&at(66).b>0;
              if(i===44)return at(29).b<0&&at(53).b>0&&at(71).b<0;
              if(i===45)return at(65).f===0&&at(73).f>0&&at(77).f<0;
              let prev=at(0);
              for(let n=1;n<=100;n++){
                const m=at(n);
                if(Math.abs(m.a)<.98||(m.e-prev.e)*m.a<-.01)throw Error('carry '+n);
                prev=m;
              }
              return at(45).a>0&&at(50).a<0&&at(95).a<0&&at(0).a>0;
            }""",i)
        page.locator('#fieldStage').screenshot(path=f'/tmp/grass{i}.png')
        page.click('#fieldPause')
    page.set_viewport_size({'width':360,'height':700})
    page.emulate_media(reduced_motion='reduce')
    page.select_option('#fieldType','32')
    assert page.evaluate("document.querySelector('#fieldDialog').scrollWidth<=360")
    assert not page.locator('.fieldAdult').evaluate('e=>e.getAnimations().length')
    page.click('#fieldClose')
    page.locator('details').last.locator('summary').click()
    assert snapshot()['log']==[]
    log=[[0,-1,1]]*2000
    load({'format':'QQ-insect-trial-1','seed':1,'log':log})
    page.get_by_text('試験記録を復元しました。').wait_for()
    page.select_option('#watch','47')
    page.click('#myField')
    assert page.input_value('#fieldType')=='47'
    page.click('#fieldClose')
    assert snapshot()['log']==log
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS grass and tropics 20, motion, comparison, reduced, narrow, notebook and isolation')
