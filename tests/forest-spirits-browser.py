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
    for i,pose in enumerate(['fox-gold','deer-stars','owl-moon','guardian-light'],43):
        page.goto(base+'/?view=demo&theme=forest&focus=spirit-'+str(i))
        track=view.locator('[data-spirit='+pose+']')
        track.wait_for(state='attached')
        assert view.locator('.forest-art').count()==1
        page.click('#demoStart')
        page.click('#demoStart')
        for t,expected in [(1800,1),(6200,0)]:
            track.evaluate('(n,t)=>n.getAnimations({subtree:true}).forEach(a=>a.currentTime=t)',t)
            assert track.locator('.spirit-pose').evaluate('n=>Number(getComputedStyle(n).opacity)')==expected
            assert track.locator('img').first.evaluate('n=>Number(getComputedStyle(n).opacity)')==1-expected
            assert track.evaluate('n=>n.getAnimations({subtree:true}).every(a=>a.playState==="paused")')
            if expected and os.getenv('FOREST_REVIEW'):
                view.screenshot(path='/tmp/'+pose+'88.png')
        page.emulate_media(reduced_motion='reduce')
        assert track.locator('.spirit-pose').evaluate('n=>getComputedStyle(n).opacity==="0"')
        page.emulate_media(reduced_motion='no-preference')
        for quality in ['light','still']:
            page.select_option('#demoForestQuality',quality)
            assert not view.locator('.spirit-pose,.forest-aura').count()
    page.goto(base+'/?view=demo&theme=forest&focus=spirits')
    group=view.locator('[data-spirit]')
    group.nth(3).wait_for(state='attached')
    for ms,id in [(1800,45),(6800,43),(11800,44),(16800,46)]:
        view.evaluate('(n,t)=>n.getAnimations({subtree:true}).forEach(a=>a.currentTime=t)',ms)
        visible=group.evaluate_all("ns=>ns.filter(n=>+getComputedStyle(n.querySelector('.spirit-pose')).opacity>.5).map(n=>n.dataset.id)")
        assert visible==['forest-'+str(id)],(ms,visible)
        if os.getenv('FOREST_REVIEW'):
            view.screenshot(path=f'/tmp/group{id}.png')
    page.route('**/owl-moon.webp',lambda route:route.abort())
    page.goto(base+'/?view=demo&theme=forest&focus=spirit-45')
    view.locator('.spirit-pose').wait_for(state='detached')
    assert view.locator('img[src$="moon-owl.webp"]').evaluate('async n=>{await n.decode();return getComputedStyle(n).opacity==="1"}')
    page.unroute('**/owl-moon.webp')
    page.goto(base)
    wait_ready()
    page.evaluate("""()=>{
      const w=makeWorld();forestEnsure(w);w.total=250;w.seen=[...Object.keys(FOREST_ART).slice(0,24),...Object.keys(FANTASY_ART)];
      for(const id of w.seen)p.catalog[id]={count:1,first:'2026-12-16T00:00:00Z'};
      p.worlds.forest=w;
    }""")
    assert page.evaluate('persist(true)')
    page.reload()
    wait_ready()
    before=page.evaluate('JSON.stringify([p.catalog,p.worlds,p.history])')
    page.click('[data-tab=catalog]')
    page.select_option('#catTheme','forest')
    page.uncheck('#catUnknown')
    page.select_option('#forestCatalogFilter','fantasy')
    assert page.locator('[data-pose-note]').count()==4
    for i in range(43,47):
        with page.expect_download() as png:
            page.click(f'[data-pose-note="forest-{i}"]')
        assert png.value.path().read_bytes().startswith(b'\x89PNG')
        if os.getenv('FOREST_REVIEW'):
            png.value.save_as(f'/tmp/card{i}.png')
    page.click('[data-tab=viewing]')
    page.select_option('#viewArea','secret')
    shown=page.locator('#viewPreview [data-spirit]')
    assert not shown.count() and not page.is_checked('#viewSpirits')
    page.check('#viewSpirits')
    shown.nth(3).wait_for(state='attached')
    assert shown.count()==4
    if os.getenv('FOREST_REVIEW'):
        page.locator('#viewPreview').screenshot(path='/tmp/spirits-view88.png')
    page.select_option('#viewMotion','still')
    assert not shown.count() and page.is_disabled('#viewSpirits')
    page.select_option('#viewMotion','natural')
    shown.nth(3).wait_for(state='attached')
    page.uncheck('#viewSpirits')
    assert not shown.count()
    with page.expect_download() as png:
        page.click('#viewSaveImage')
    assert png.value.path().read_bytes().startswith(b'\x89PNG')
    assert before==page.evaluate('JSON.stringify([p.catalog,p.worlds,p.history])')
    assert not errors,errors
    browser.close()
server.shutdown()
