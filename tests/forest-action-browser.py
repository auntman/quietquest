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
    page.set_default_timeout(10000)
    base=f'http://127.0.0.1:{server.server_port}'
    for focus,pose,ms in [('squirrel','climb',5200),('owl','wings',3350),('kingfisher','dive',3950),('kingfisher','return',4900)]:
        page.goto(base+'/?view=demo&theme=forest&focus='+focus)
        node=page.locator('#demoPreview .forest-action[data-play=yes]')
        node.wait_for()
        status="n=>n.getAnimations({subtree:true}).map(a=>a.playState)"
        assert set(node.evaluate(status))=={'paused'}
        page.click('#demoStart')
        assert set(node.evaluate(status))=={'running'}
        assert page.is_checked('#demoObserve')
        if pose=='climb':
            page.click('#demoQuiet')
            page.wait_for_timeout(5500)
            assert page.locator('#demoPreview .forest-art').count()==1
            page.click('#demoLoud')
            page.wait_for_timeout(2500)
            assert set(node.evaluate(status))=={'paused'}
            page.click('#demoQuiet')
            assert set(node.evaluate(status))=={'running'}
        page.click('#demoStart')
        assert set(node.evaluate(status))=={'paused'}
        node.evaluate("(n,t)=>n.getAnimations({subtree:true}).forEach(a=>a.currentTime=t)",ms)
        assert node.locator('.'+pose).evaluate("n=>getComputedStyle(n).opacity")=='1',pose
        if os.getenv('FOREST_REVIEW'):
            page.locator('#demoPreview .world').screenshot(path='/tmp/'+pose+'75.png')
            node.evaluate("n=>n.getAnimations({subtree:true}).forEach(a=>a.currentTime=0)")
            page.locator('#demoPreview .world').screenshot(path='/tmp/'+focus+'75.png')
        page.emulate_media(reduced_motion='reduce')
        assert not node.evaluate(status)
        assert node.locator('.home').evaluate("n=>getComputedStyle(n).opacity")=='1'
        page.emulate_media(reduced_motion='no-preference')
    page.goto(base)
    page.wait_for_function('ready')
    page.click('#manual')
    page.select_option('#mode','continue')
    page.click('#start')
    page.evaluate("award(true,'forest-1');draw(true)")
    live=page.locator('#preview .forest-action[data-play=yes]')
    live.wait_for()
    page.click('#pause')
    assert set(live.evaluate(status))=={'paused'}
    page.click('#pause')
    assert set(live.evaluate(status))=={'running'}
    page.evaluate("""()=>{
        for(let i=0;i<15;i++)award(true,'forest-0');
        $('forestVisit').value='deep-green';
        for(let i=0;i<18;i++)award(true,'forest-4');
        $('forestVisit').value='stream';award(true,'forest-27');draw(true)
    }""")
    page.click('#end')
    assert page.evaluate('persist(true)')
    page.reload()
    page.wait_for_function('ready')
    page.click('[data-tab=viewing]')
    before=page.evaluate('JSON.stringify(savedForest())')
    for area in ['beginning','deep-green','stream']:
        page.select_option('#viewArea',area)
        page.select_option('#viewMotion','natural')
        page.select_option('#viewQuality','standard')
        node=page.locator('#viewPreview .forest-action')
        node.locator('.home img').wait_for()
        page.locator("#viewPreview .forest-action[data-play=yes]").wait_for()
        for quality in ['light','still']:
            page.select_option('#viewQuality',quality)
            assert node.locator('.fa-track').count()==1
            assert not node.evaluate(status)
        with page.expect_download() as png:
            page.click('#viewSaveImage')
        assert png.value.path().read_bytes().startswith(b'\x89PNG')
        if os.getenv('FOREST_REVIEW'):
            png.value.save_as('/tmp/'+area+'75.png')
    assert before==page.evaluate('JSON.stringify(savedForest())')
    assert page.evaluate("""()=>{
        const list=[{id:'forest-1',x:50,y:75},{id:'forest-3',x:20,y:60},{id:'forest-3',x:29,y:63}];
        const copy=JSON.stringify(list);
        const arr=forestActionLayout(list,forestActionPlan(list,'beginning'));
        return arr[1].x>=33&&arr[2].x-arr[1].x===9&&JSON.stringify(list)===copy;
    }""")
    assert not errors,errors
    browser.close()
server.shutdown()
