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
    for focus,names,ms in [
        ('clearing',{'leaf-search','grass-walk','sun-bask'},5000),
        ('serow',{'rock-step'},7000),('newt',{'shore-wade'},7000),
        ('tit',{'nest-peck','fa-tit-land'},5280)]:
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
            view.screenshot(path='/tmp/'+focus+'85.png')
        actual=view.evaluate('n=>n.getAnimations({subtree:true}).map(a=>a.animationName)')
        assert names.issubset(actual),(names,actual)
        if focus=='serow':
            img=view.locator('.home img')
            start=img.bounding_box()['x']
            seek(10200)
            assert abs(img.bounding_box()['x']-start)<2
            seek(15800)
            assert img.bounding_box()['x']>start+15
        if focus=='clearing':
            assert page.evaluate("""()=>{
              for(const area of Object.keys(FOREST_LANDSCAPE)){
                const render=(season,quality)=>{
                  const c=document.createElement('canvas');c.width=480;c.height=270;
                  drawForestLandscape(c.getContext('2d'),area,{season,quality,level:1},480,270);
                  return c.toDataURL()
                };
                if(new Set(FOREST_SEASONS.map(s=>render(s,'standard'))).size!==4)return false;
                if(new Set(FOREST_SEASONS.map(s=>render(s,'light'))).size!==1)return false;
              }
              return true
            }""")
            animal=view.locator('[data-id=forest-14] .home img')
            assert animal.evaluate('n=>n.style.left')=='71%'
            page.select_option('#demoWeather','rain')
            assert animal.evaluate('n=>n.style.left')=='79%'
            page.select_option('#demoWeather','sun')
            page.select_option('#demoSeason','winter')
            assert animal.evaluate('n=>n.style.left')=='79%'
        if focus=='tit':
            assert view.locator('img[src$="snag.webp"]').count()==1
            page.select_option('#demoSeason','summer')
            assert view.locator('img[src$="branch.webp"]').count()==1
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
      w.total=250;w.seen=[9,10,14,17,25,42].map(n=>'forest-'+n);
      p.worlds.forest=w;
    }""")
    assert page.evaluate('persist(true)')
    page.reload()
    page.wait_for_function('ready')
    page.click('[data-tab=viewing]')
    before=page.evaluate('JSON.stringify(savedForest())')
    page.select_option('#viewSeason','spring')
    page.select_option('#viewDay','day')
    for area in ['beginning','deep-green','stream','sky']:
        page.select_option('#viewArea',area)
        expected={'beginning':'forage','deep-green':'ledge','stream':'shore','sky':'snag'}[area]
        page.locator(f'#viewPreview img[src$="{expected}.webp"]').wait_for()
        with page.expect_download() as png:
            page.click('#viewSaveImage')
        assert png.value.path().read_bytes().startswith(b'\x89PNG')
        if os.getenv('FOREST_REVIEW'):
            png.value.save_as('/tmp/'+area+'85-full.png')
    assert before==page.evaluate('JSON.stringify(savedForest())')
    assert not errors,errors
    browser.close()
server.shutdown()
