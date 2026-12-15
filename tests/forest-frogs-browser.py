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
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'), args=['--no-sandbox'])
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept('次年度テスト') if dialog.type=='prompt' else dialog.accept())
    page.set_default_timeout(8500)
    page.goto(f'http://127.0.0.1:{server.server_port}/?view=demo&theme=forest&focus=frogs')
    preview=page.locator('#demoPreview')
    page.set_viewport_size({'width':1200,'height':780})
    preview.locator('[data-life=hindlegs]').first.wait_for()
    page.click('#demoStart')
    assert preview.locator('[data-frog=water]').count()==2
    assert preview.locator('.frog-leaf').count()==2
    assert preview.locator('.frog-body,.frog-leaf').evaluate_all("async ims=>{await Promise.all(ims.map(i=>i.decode()));return ims.every(i=>i.naturalWidth>0)}")
    active="ns=>ns.flatMap(n=>n.getAnimations({subtree:true})).filter(a=>a.playState==='running').length"
    group=preview.locator('[data-frog]')
    assert group.evaluate_all(active)==6
    if os.getenv('FOREST_REVIEW'):
        preview.screenshot(path='/tmp/frogs79.png')
    page.select_option('#demoForestQuality','light')
    assert group.evaluate_all(active)==0
    page.select_option('#demoForestQuality','standard')
    page.emulate_media(reduced_motion='reduce')
    assert group.evaluate_all(active)==0
    page.set_viewport_size({'width':860,'height':605})
    for stage in ['young','transition','grown','legs']:
        page.select_option('#demoLife',stage)
        assert group.count()==4
    assert page.evaluate("""()=>{
      const residents=Array.from({length:6},(_,i)=>({id:'forest-15',x:50,y:65,serial:'g'+i}));
      const world={forestGarden:{beginning:{plants:{1:'flower',4:'reed'}}}};
      const before=JSON.stringify(residents),view=forestLifeObjects(world,residents,{key:'beginning'});
      const arranged=forestSpacing(view,[],[],{});
      return view[0].x!==view[1].x&&new Set(arranged.map(o=>o.x)).size===6&&
        JSON.stringify(residents)===before&&JSON.stringify(arranged)===JSON.stringify(forestSpacing(view,[],[],{}))
    }""")
    base=f'http://127.0.0.1:{server.server_port}/'
    page.emulate_media(reduced_motion='no-preference')
    page.set_viewport_size({'width':1240,'height':820})
    page.goto(base)
    page.wait_for_function('ready')
    assert page.evaluate('Object.keys(p.catalog).length===0')
    page.click('#manual')
    page.select_option('#mode','continue')
    page.select_option('#forestSeason','summer',force=True)
    page.select_option('#forestDay','inherit',force=True)
    page.select_option('#daylight','night',force=True)
    page.click('#start')
    page.evaluate("""()=>{
     for(let i=0;i<35;i++)award(true,'forest-0');
     $('forestVisit').value='stream';award(true,'forest-23');draw(true)
    }""")
    page.locator('#preview .frog-leaf').first.wait_for()
    page.click('#pause')
    assert page.locator('#preview [data-frog]').evaluate_all(active)==0
    page.click('#pause')
    page.click('#end')
    assert page.evaluate('persist(true)')
    page.reload()
    page.wait_for_function('ready')
    before=page.evaluate('JSON.stringify(savedForest())')
    page.click('[data-tab=viewing]')
    page.select_option('#viewArea','stream')
    page.select_option('#viewSeason','summer')
    page.locator('#viewPreview .frog-leaf').first.wait_for()
    with page.expect_download() as picture:
        page.click('#viewSaveImage')
    assert picture.value.path().read_bytes().startswith(b'\x89PNG')
    if os.getenv('FOREST_REVIEW'):
        picture.value.save_as('/tmp/memorial79.png')
    assert before==page.evaluate('JSON.stringify(savedForest())')
    assert not errors,errors
    browser.close()
server.shutdown()
