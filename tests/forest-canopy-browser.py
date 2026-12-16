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
    preview=page.locator('#demoPreview')
    for focus in ['canopy','dipper','spirits']:
        page.goto(base+'/?view=demo&theme=forest&focus='+focus)
        page.wait_for_function("Array.from(document.querySelectorAll('#demoPreview .forest-action')).every(n=>n.dataset.play==='yes')")
        tracks=preview.locator('.forest-action .fa-track,.forest-aura')
        states='ns=>ns.flatMap(n=>n.getAnimations().map(a=>a.playState))'
        assert set(tracks.evaluate_all(states))=={'paused'},focus
        page.click('#demoStart')
        assert set(tracks.evaluate_all(states))=={'running'}
        page.click('#demoStart')
        assert set(tracks.evaluate_all(states))=={'paused'}
        tracks.evaluate_all('ns=>ns.forEach(n=>n.getAnimations().forEach(a=>a.currentTime=5100))')
        if focus=='canopy':
            assert preview.locator('[data-life=bearCub] img').evaluate_all("async ns=>ns.length===2&&(await Promise.all(ns.map(async n=>{await n.decode();return n.naturalWidth>0}))).every(Boolean)")
            assert preview.locator('.glide').evaluate("n=>getComputedStyle(n).opacity")=='1'
            assert preview.locator('[data-encounter=tap]').count()==1
            assert preview.locator('img[src$="trunk.webp"]:visible').count()==2
        if focus=='spirits':
            assert tracks.count()==4
        if focus=='dipper':
            assert preview.locator('[data-encounter=dip] .home').count()==1
        if os.getenv('FOREST_REVIEW'):
            preview.screenshot(path='/tmp/'+focus+'.png')
        page.emulate_media(reduced_motion='reduce')
        assert not tracks.evaluate_all(states)
        page.emulate_media(reduced_motion='no-preference')
        for quality in ['light','still']:
            page.select_option('#demoForestQuality',quality)
            assert not tracks.evaluate_all(states)
            assert not preview.locator('.forest-aura').count()
    page.goto(base)
    page.wait_for_function('ready')
    page.click('#manual')
    page.select_option('#mode','continue')
    page.evaluate("$('forestSeason').value='spring'")
    page.click('#start')
    page.evaluate("""()=>{
      for(let i=0;i<15;i++)award(true,'forest-0');
      $('forestVisit').value='deep-green';
      for(const id of [19,21,6])award(true,'forest-'+id);
      award(false,'forest-6');
      draw(true);
    }""")
    assert page.locator('#preview [data-life=bearCub]').count()==1
    page.click('#end')
    assert page.evaluate('persist(true)')
    page.reload()
    page.wait_for_function('ready')
    page.click('[data-tab=viewing]')
    page.select_option('#viewArea','deep-green')
    assert page.locator('#viewPreview [data-life=bearCub]').count()==1
    before=page.evaluate('JSON.stringify(savedForest())')
    with page.expect_download() as photo:
        page.click('#viewSaveImage')
    assert photo.value.path().read_bytes().startswith(b'\x89PNG')
    if os.getenv('FOREST_REVIEW'):
        photo.value.save_as('/tmp/grove82.png')
    assert before==page.evaluate('JSON.stringify(savedForest())')
    assert not errors,errors
    browser.close()
