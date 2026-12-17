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
    base=f'http://127.0.0.1:{server.server_port}'
    def wait_for(predicate):
        for _ in range(240):
            if page.evaluate(predicate):
                return
            page.wait_for_timeout(50)
        raise AssertionError((predicate,errors))
    page.goto(base)
    wait_for('ready')
    page.set_viewport_size({'width':1366,'height':768})
    page.click('#manual')
    page.select_option('#theme','forest')
    page.evaluate('document.querySelectorAll("details").forEach(d=>d.open=true)')
    page.select_option('#forestWeather','rain')
    page.select_option('#forestQuality','standard')
    page.select_option('#motion','natural')
    page.click('#start')
    with page.expect_popup() as window:
        page.click('#openProject')
    screen=window.value
    screen.on('pageerror',lambda e:errors.append(str(e)))
    rain='qq-forest-rain'
    projection=screen.locator('#projectRoot '+rain)
    projection.wait_for()
    screen.wait_for_timeout(600)
    assert projection.evaluate('r=>r.elapsed>0')
    page.click('#pause')
    screen.wait_for_timeout(550)
    assert projection.evaluate('r=>!r.frame')
    page.click('#pause')
    screen.wait_for_timeout(550)
    assert projection.evaluate('r=>!!r.frame')
    screen.close()
    page.click('#end')
    page.evaluate("""()=>{
      const w=makeWorld();forestEnsure(w);
      w.total=250;w.seen=items('forest').filter(a=>forestArt(a.id)).map(a=>a.id);
      p.worlds.forest=w;
    }""")
    page.click('[data-tab=viewing]')
    before=page.evaluate('JSON.stringify(savedForest())')
    page.select_option('#viewWeather','rain')
    page.select_option('#viewDay','day')
    page.select_option('#viewMotion','natural')
    world=page.locator('#viewPreview .world')
    layer=world.locator(rain)
    for area in ['beginning','deep-green','stream','sky','secret']:
        page.select_option('#viewArea',area)
        page.select_option('#viewQuality','still')
        world.scroll_into_view_if_needed()
        assert layer.count()==1 and layer.evaluate('r=>!r.frame&&r.elapsed===0')
        assert layer.evaluate('r=>r.plan.water')==(area in ['stream','secret'])
        world.evaluate('async w=>Promise.all([...w.querySelectorAll("img")].map(i=>i.decode()))')
        if os.getenv('FOREST_REVIEW'):
            world.screenshot(path='/tmp/rain-'+area+'.png')
        with page.expect_download() as pic:
            page.click('#viewSaveImage')
        assert pic.value.path().read_bytes().startswith(b'\x89PNG')
        if os.getenv('FOREST_REVIEW'):
            pic.value.save_as('/tmp/memory-'+area+'.png')
    page.select_option('#viewArea','beginning')
    for quality in ['standard','light','high']:
        page.select_option('#viewQuality',quality)
        world.scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        assert layer.evaluate('r=>r.elapsed>0')
        print(quality,layer.evaluate("""async r=>{
          const t=performance.now(),start=r.elapsed,draw=r.draw.bind(r),samples=[];
          r.draw=()=>{const a=performance.now();draw();samples.push(performance.now()-a)};
          await new Promise(done=>setTimeout(done,1200));
          r.draw=draw;
          return [r.canvas.width,r.plan.drops.length,samples.length,performance.now()-t,
            samples.reduce((a,b)=>a+b,0),r.elapsed-start]
        }"""))
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_timeout(160)
    assert layer.evaluate('r=>!r.frame')
    page.emulate_media(reduced_motion='no-preference')
    page.wait_for_timeout(160)
    assert layer.evaluate('r=>!!r.frame')
    page.select_option('#viewMotion','still')
    assert layer.evaluate('r=>!r.frame')
    page.select_option('#viewMotion','natural')
    page.evaluate("window.oldRain=document.querySelector('#viewPreview qq-forest-rain')")
    for i in range(10):
        page.select_option('#viewWeather','sun')
        assert layer.count()==0 and page.evaluate('!oldRain.frame')
        page.select_option('#viewWeather','rain')
        assert layer.count()==1
    assert page.evaluate('JSON.stringify(savedForest())')==before
    for quality in ['light','still','standard']:
        page.goto(base+'/?view=demo&theme=forest&weather=rain&quality='+quality)
        demo=page.locator('#demoPreview qq-forest-rain')
        demo.scroll_into_view_if_needed()
        page.wait_for_timeout(500)
        assert demo.evaluate('r=>r.elapsed>0')==(quality!='still')
        assert page.is_checked('#demoObserve')
        assert page.locator('#demoPreview .forest-rain-back').count()==1
        if os.getenv('FOREST_REVIEW'):
            page.locator('#demoPreview .world').screenshot(path='/tmp/demo-'+quality+'.png')
    assert not errors,errors
    browser.close()
server.shutdown()
