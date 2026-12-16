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
    view=page.locator('#demoPreview')
    for focus, checks in {
        'songbirds':[(1800,'shrike-land'),(3800,'bunting-land'),(6100,'shrike-watch'),(6100,'bunting-song')],
        'flycatcher':[(2500,'blue-up'),(3700,'blue-down'),(5800,'blue-down')],
        'crested':[(7300,'crest-dive'),(8000,'ripple'),(8600,'crest-rise')]
    }.items():
        page.goto(base+'/?view=demo&theme=forest&focus='+focus)
        page.click('#demoStart')
        tracks=view.locator('.forest-action')
        assert tracks.count()==(2 if focus=='songbirds' else 1),(focus,errors)
        assert tracks.locator('img').evaluate_all("async ns=>{await Promise.all(ns.map(n=>n.decode()));return ns.length>0}")
        page.click('#demoStart')
        assert view.locator('img[src$="branch.webp"]:visible').count()==1
        for ms,pose in checks:
            view.evaluate("(n,t)=>n.getAnimations({subtree:true}).forEach(a=>a.currentTime=t)",ms)
            track=view.locator('.'+pose)
            assert track.evaluate('n=>Number(getComputedStyle(n).opacity)>.7'),(focus,ms,pose)
            assert tracks.evaluate_all('ns=>ns.every(n=>n.getAnimations({subtree:true}).every(a=>a.playState==="paused"))')
            if os.getenv('FOREST_REVIEW'):
                view.screenshot(path=f'/tmp/{pose}86.png')
        page.select_option('#demoDay','night')
        assert tracks.evaluate_all('ns=>ns.every(n=>!n.getAnimations({subtree:true}).length)')
        assert tracks.locator('.home img').count()==tracks.count()
        page.select_option('#demoDay','day')
        page.emulate_media(reduced_motion='reduce')
        assert tracks.evaluate_all('ns=>ns.every(n=>!n.getAnimations({subtree:true}).length)')
        page.emulate_media(reduced_motion='no-preference')
        for quality in ['light','still']:
            page.select_option('#demoForestQuality',quality)
            assert tracks.evaluate_all('ns=>ns.every(n=>!n.getAnimations({subtree:true}).length)')
    # A missing alternate pose must leave the original bird visible.
    page.route('**/crest-rise.webp',lambda route:route.abort())
    page.goto(base+'/?view=demo&theme=forest&focus=crested')
    page.click('#demoStart')
    fallback=view.locator('[data-id=forest-29][data-play=no]')
    fallback.wait_for(state='attached')
    assert fallback.locator('.home img').evaluate("async im=>{await im.decode();return getComputedStyle(im.parentNode).opacity==='1'}")
    page.unroute('**/crest-rise.webp')
    page.goto(base)
    page.wait_for_function('ready')
    page.evaluate("""()=>{
      const w=makeWorld();forestEnsure(w);
      w.total=250;w.seen=[12,13,22,29].map(n=>'forest-'+n);
      p.worlds.forest=w;
    }""")
    assert page.evaluate('persist(true)')
    page.reload()
    page.wait_for_function('ready')
    page.click('[data-tab=viewing]')
    before=page.evaluate('JSON.stringify(savedForest())')
    page.select_option('#viewSeason','spring')
    page.select_option('#viewDay','day')
    for num in [12,13,22,29]:
        assert page.evaluate("async id=>(await forestNote('forest-'+id,true)).width===1440",num)
    for area in ['beginning','deep-green','stream']:
        page.select_option('#viewArea',area)
        page.locator('#viewPreview img[src$="branch.webp"]:visible').first.wait_for()
        with page.expect_download() as png:
            page.click('#viewSaveImage')
        assert png.value.path().read_bytes().startswith(b'\x89PNG')
        if os.getenv('FOREST_REVIEW'):
            png.value.save_as('/tmp/'+area+'86-full.png')
    assert before==page.evaluate('JSON.stringify(savedForest())')
    assert not errors,errors
    browser.close()
server.shutdown()
