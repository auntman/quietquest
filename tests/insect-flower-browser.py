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
    page.goto(base+'insect-trail.html?preview=flowers',timeout=60000)
    page.set_viewport_size({'width':390,'height':740})
    routes=set()
    for i in range(10):
        page.select_option('#flowerType',str(i))
        page.evaluate("Promise.all([...document.querySelectorAll('#flowerScene img')].map(im=>im.decode()))")
        assert page.locator('#flowerBug').evaluate('e=>e.getAnimations().length===1'),(i,page.locator('#flowerBug').evaluate('e=>e.getAnimations().map(a=>a.animationName)'))
        if i<6:
            routes.add(page.evaluate("""()=>{
              const bug=document.querySelector('#flowerBug'),plant=document.querySelector('#flowerPlant');
              const [a]=bug.getAnimations(),[b]=plant.getAnimations();
              if(a.animationName!=='visit185'||b.animationName!=='stem185')throw Error('missing flower motion');
              return a.effect.getTiming().duration
            }"""))
        assert page.evaluate("document.querySelector('#flowerDialog').scrollWidth<=390")
        page.locator('#flowerScene').screenshot(path=f'/tmp/flower{i}.png')
    assert len(routes)==6
    page.emulate_media(reduced_motion='reduce')
    page.select_option('#flowerType','0')
    assert not page.locator('#flowerPlant').evaluate('e=>e.getAnimations().length')
    assert not page.locator('#flowerBug').evaluate('e=>e.getAnimations().length')
    page.click('#flowerClose')
    page.click('#sampleStart')
    for i in range(6):
        page.select_option('#sampleSpecies',str(i))
        for k in range(4):
            page.locator('#sampleChoices button').nth(k).click()
            page.evaluate("Promise.all([...document.querySelectorAll('#samplePair img,#leafExample img')].map(im=>im.decode()))")
            assert page.locator('#leafExample').is_visible()==(k<2)
    for i in range(12,17):
        page.select_option('#sampleSpecies',str(i))
        assert page.locator('#sampleChoices button').nth(2).is_visible()==(i<15)
        for k in ([0,1,2,3] if i<15 else [0,1,3]):
            page.locator('#sampleChoices button').nth(k).click()
            assert page.locator('#samplePair img').count()==2
            page.evaluate("Promise.all([...document.querySelectorAll('#samplePair img')].map(im=>im.decode()))")
        assert ('幼虫 → 成虫' if i>=15 else '蛹 → 成虫') in page.inner_text('#sampleLabel')
    page.select_option('#sampleSpecies','8')
    for k in range(4):
        page.locator('#sampleChoices button').nth(k).click()
        page.evaluate("Promise.all([...document.querySelectorAll('#samplePair img')].map(im=>im.decode()))")
    page.click('#sampleClose')
    page.locator('details').last.locator('summary').click()
    assert snapshot()['log']==[]
    log=[[0,-1,1]]*2000
    load({'format':'QQ-insect-trial-1','seed':1,'log':log})
    page.get_by_text('試験記録を復元しました。').wait_for()
    seen=page.evaluate('''async ()=>{
      const watch=document.querySelector('#watch'), painted=[];
      if(watch.options.length!==50)throw Error('incomplete roster');
      for(let i=0;i<50;i++){
        watch.value=String(i);
        watch.dispatchEvent(new Event('change'));
        if(!document.querySelector('#question').textContent.trim())throw Error('empty task '+i);
        const pic=document.querySelector('#stagePair img:last-child');
        if(pic){await pic.decode();painted.push(i)}
      }
      return painted
    }''')
    assert seen==list(range(50)),seen
    assert snapshot()['log']==log
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS 10 flower adults, reduced motion, narrow layout, ladybug growth, preview isolation')
