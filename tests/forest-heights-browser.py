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
    def wait_ready():
        # Poll from the test runner without string evaluation in the app.
        for _ in range(170):
            if page.evaluate('()=>typeof ready!=="undefined" && ready'):
                return
            page.wait_for_timeout(50)
        raise AssertionError('QuietQuest startup timed out')
    view=page.locator('#demoPreview')
    for focus, checks in {
        'woodland':[(3700,'marten-bound'),(5500,'copper-peck')],
        'seedlings':[(2300,'tail-flight'),(6100,'nut-seed')],
        'soaring':[(12000,'eagle-bank'),(12000,'hawk-bank')],
        'skywatch':[(5000,'copper-peck'),(10000,'hawk-bank')]
    }.items():
        page.goto(base+'/?view=demo&theme=forest&focus='+focus)
        page.click('#demoStart')
        tracks=view.locator('.forest-action')
        assert tracks.count()==(6 if focus=='skywatch' else 2),(focus,errors)
        assert tracks.locator('img').evaluate_all("async ns=>{await Promise.all(ns.map(n=>n.decode()));return ns.length>0}")
        page.click('#demoStart')
        assert view.locator('img[src$="branch.webp"]:visible').count()==int(focus in ('seedlings','skywatch'))
        for ms,pose in checks:
            view.evaluate("(n,t)=>n.getAnimations({subtree:true}).forEach(a=>a.currentTime=t)",ms)
            track=view.locator('.'+pose)
            assert track.evaluate('n=>Number(getComputedStyle(n).opacity)>.7'),(focus,ms,pose)
            assert tracks.evaluate_all('ns=>ns.every(n=>n.getAnimations({subtree:true}).every(a=>a.playState==="paused"))')
            if os.getenv('FOREST_REVIEW'):
                view.screenshot(path=f'/tmp/{pose}87.png')
        if focus=='skywatch':
            assert view.evaluate('''root=>{
              const nodes=()=>root.querySelectorAll('*').length;
              const animations=()=>root.getAnimations({subtree:true});
              const before=nodes(),tracks=animations();
              for(let t=0;t<=2700000;t+=30000){
                tracks.forEach(a=>a.currentTime=t);
                if(nodes()!==before||animations().length!==tracks.length)return false;
              }
              return true;
            }''')
        page.select_option('#demoDay','night')
        assert tracks.evaluate_all("""ns=>ns.every(n=>n.dataset.id==='forest-34'||!n.getAnimations({subtree:true}).length)""")
        if focus in ('woodland','skywatch'):
            view.locator('[data-id=forest-34][data-play=yes]').wait_for(state='attached')
            assert view.locator('.marten-bound').evaluate('n=>n.getAnimations().length===1')
        assert tracks.locator('.home img').count()==tracks.count()
        page.select_option('#demoDay','day')
        page.emulate_media(reduced_motion='reduce')
        assert tracks.evaluate_all('ns=>ns.every(n=>!n.getAnimations({subtree:true}).length)')
        page.emulate_media(reduced_motion='no-preference')
        for quality in ['light','still']:
            page.select_option('#demoForestQuality',quality)
            assert tracks.evaluate_all('ns=>ns.every(n=>!n.getAnimations({subtree:true}).length)')
    # A missing alternate pose must leave the resting animal visible.
    page.route('**/marten-bound.webp',lambda route:route.abort())
    page.goto(base+'/?view=demo&theme=forest&focus=marten')
    page.click('#demoStart')
    fallback=view.locator('[data-id=forest-34][data-play=no]')
    fallback.wait_for(state='attached')
    assert fallback.locator('.home img').evaluate("async im=>{await im.decode();return getComputedStyle(im.parentNode).opacity==='1'}")
    page.unroute('**/marten-bound.webp')
    page.goto(base)
    wait_ready()
    page.evaluate("""()=>{
      const w=makeWorld();forestEnsure(w);
      w.total=250;w.seen=[33,34,37,39,40,41].map(n=>'forest-'+n);
      p.worlds.forest=w;
    }""")
    assert page.evaluate('persist(true)')
    page.reload()
    wait_ready()
    page.click('[data-tab=viewing]')
    before=page.evaluate('JSON.stringify(savedForest())')
    page.select_option('#viewSeason','spring')
    page.select_option('#viewDay','day')
    for num in [33,34,37,39,40,41]:
        assert page.evaluate("async id=>(await forestNote('forest-'+id,true)).width===1440",num)
    for area in ['sky']:
        page.select_option('#viewArea',area)
        page.locator('#viewPreview img[src$="branch.webp"]:visible').first.wait_for()
        assert page.locator('#viewPreview .forest-action').count()==6
        for camera in ['far','near','zoom','middle']:
            page.select_option('#viewCamera',camera)
            assert page.locator('#viewPreview .forest-action .home img').evaluate_all('''ns=>ns.length===6&&ns.every(n=>{
              const a=n.getBoundingClientRect(), b=n.closest('.world').getBoundingClientRect();
              return a.left>=b.left-2&&a.right<=b.right+2&&a.top>=b.top-2&&a.bottom<=b.bottom+2
            })'''),camera
        with page.expect_download() as png:
            page.click('#viewSaveImage')
        assert png.value.path().read_bytes().startswith(b'\x89PNG')
        if os.getenv('FOREST_REVIEW'):
            png.value.save_as('/tmp/'+area+'87-full.png')
    assert before==page.evaluate('JSON.stringify(savedForest())')
    page.evaluate('''()=>{
      p.worlds.forest.seen=Array.from({length:10},(_,i)=>'forest-'+(33+i));
      persist(true);
    }''')
    page.reload()
    wait_ready()
    page.click('[data-tab=viewing]')
    page.select_option('#viewArea','sky')
    page.select_option('#viewDay','day')
    page.select_option('#viewSeason','summer')
    page.select_option('#viewMotion','still')
    assert page.locator('#viewPreview .forest-action').count()==9
    if os.getenv('FOREST_REVIEW'):
        page.locator('#viewPreview').screenshot(path='/tmp/crowd87.png')
    assert not errors,errors
    browser.close()
server.shutdown()
