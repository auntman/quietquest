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
    for focus,ms in [('lark',6300),('twilight',6400),('winterfloor',5000),('dormouse',0),('tit',2600),('momonga',8500)]:
        page.goto(base+'/?view=demo&theme=forest&focus='+focus)
        page.click('#demoStart')
        tracks=view.locator('.forest-action')
        assert tracks.count(),(focus,errors)
        assert tracks.locator('img').evaluate_all("async ns=>{await Promise.all(ns.map(n=>n.decode()));return ns.length>0}")
        page.click('#demoStart')
        def seek(t):
            view.evaluate("(n,t)=>n.getAnimations({subtree:true}).forEach(a=>a.currentTime=t)",t)
        seek(ms)
        print(focus,tracks.evaluate_all("ns=>ns.map(n=>[n.dataset.play,n.dataset.id,n.getAnimations({subtree:true}).map(a=>a.animationName)])"),errors)
        if os.getenv('FOREST_REVIEW'):
            view.screenshot(path='/tmp/'+focus+'84.png')
        def opacity(selector):
            return view.locator(selector).first.evaluate("n=>Number(getComputedStyle(n).opacity)")
        if focus=='twilight':
            assert opacity('.sail')==1
            assert view.locator('.home img[src$="tit-rest.webp"]').bounding_box()['x']<view.locator('.forest-action[data-id=forest-36]>img').last.bounding_box()['x']
            seek(8000)
            assert view.locator('[data-id=forest-42] .home').evaluate("n=>n.getBoundingClientRect().top<n.parentElement.getBoundingClientRect().top")
            page.select_option('#demoDay','day')
            assert not view.locator('.sail').count()
        if focus=='lark':
            assert opacity('.lark-up')==1 and opacity('.home')==0
            seek(11000)
            assert opacity('.home')==1
        if focus=='tit':
            assert opacity('.tit-land')==1
        if focus=='winterfloor':
            assert opacity('.dig')==1
        if focus=='dormouse':
            assert view.locator('[src$="winter-nest.webp"]').count()==1
            assert view.evaluate('''root=>{
              const original=renderProjection;
              let sample;
              try{
                renderProjection=(r,s)=>{if(r===root)sample=s;return original(r,s)};
                $('demoForestQuality').dispatchEvent(new Event('change'));
              }finally{renderProjection=original}
              const objects=[...sample.objects,{...sample.objects[0],serial:'second',x:30}];
              original(root,{...sample,objects});
              const images=root.querySelectorAll('img[src$="winter-nest.webp"]');
              return images.length===2&&[...images].every(i=>i.alt.includes('冬眠中'));
            }''')
            page.select_option('#demoSeason','spring')
            assert view.locator('[src$="dormouse.webp"]').count()==1
        if focus=='momonga':
            assert opacity('.home')==1
        page.emulate_media(reduced_motion='reduce')
        assert tracks.evaluate_all('ns=>ns.every(n=>!n.getAnimations({subtree:true}).length)')
        page.emulate_media(reduced_motion='no-preference')
        for quality in ['light','still']:
            page.select_option('#demoForestQuality',quality)
            assert tracks.evaluate_all('ns=>ns.every(n=>!n.getAnimations({subtree:true}).length)')
    page.goto(base)
    page.wait_for_function('ready')
    page.evaluate("""()=>{
      const w=makeWorld();forestEnsure(w);
      w.total=250;w.seen=[11,18,20,36,38,42].map(n=>'forest-'+n);
      p.worlds.forest=w;
    }""")
    assert page.evaluate('persist(true)')
    page.reload()
    page.wait_for_function('ready')
    page.click('[data-tab=viewing]')
    before=page.evaluate('JSON.stringify(savedForest())')
    page.select_option('#viewSeason','winter')
    for area in ['beginning','deep-green','sky']:
        page.select_option('#viewArea',area)
        if area=='deep-green':
            page.locator('#viewPreview img[src$="winter-nest.webp"]').wait_for()
        if area=='sky':
            assert page.locator('#viewPreview img[src$="trunk.webp"]:visible').count()==2
        with page.expect_download() as png:
            page.click('#viewSaveImage')
        assert png.value.path().read_bytes().startswith(b'\x89PNG')
        if os.getenv('FOREST_REVIEW'):
            png.value.save_as('/tmp/'+area+'84.png')
    assert before==page.evaluate('JSON.stringify(savedForest())')
    assert not errors,errors
    browser.close()
server.shutdown()
