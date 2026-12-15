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
    page.goto(base+'/?view=demo&theme=forest&focus=firefly')
    page.set_viewport_size({'width':1024,'height':650})
    preview=page.locator('#demoPreview')
    fire=preview.locator('[data-insect=firefly]')
    dragon=preview.locator('[data-insect=dragonfly]')
    for day in ['night','day','dusk','dawn']:
        page.select_option('#demoDay',day)
        night=day in ['night','dusk']
        assert fire.get_attribute('data-lit')==str(night).lower()
        assert dragon.get_attribute('data-flight')==str(not night).lower()
        assert preview.locator('.river-spark').count()==(9 if night else 0)
        assert fire.locator('.river-body img').evaluate('async im=>{await im.decode();return im.naturalWidth>0}')
        if os.getenv('FOREST_REVIEW'):
            preview.locator('.world').screenshot(path='/tmp/stream-'+day+'.png')
    page.select_option('#demoDay','night')
    status="n=>n.getAnimations({subtree:true}).map(a=>a.playState)"
    assert set(fire.evaluate(status))=={'paused'}
    page.click('#demoStart')
    assert set(fire.evaluate(status))=={'running'}
    page.click('#demoStart')
    page.select_option('#demoForestQuality','light')
    assert preview.locator('.river-spark').count()==3 and not fire.evaluate(status)
    page.select_option('#demoForestQuality','standard')
    page.emulate_media(reduced_motion='reduce')
    assert not fire.evaluate(status)
    page.emulate_media(reduced_motion='no-preference')
    page.select_option('#demoSeason','autumn')
    assert preview.locator('.river-spark').count()==0
    page.select_option('#demoLife','young')
    assert preview.locator('[data-life=nymph]').count()==1
    assert not dragon.count()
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
     $('forestVisit').value='stream';award(true,'forest-31');draw(true)
    }""")
    page.click('#forestHints summary')
    page.locator('#forestChecklist dt').first.wait_for()
    assert not page.locator('#preview .river-spark').count()
    page.select_option('#specialAssist','off',force=True)
    assert page.evaluate("""()=>{
      run.world.seasonMisses={'forest-48':9};
      const orig=Math.random;
      try{Math.random=()=>.95;award(false)}finally{Math.random=orig}
      return run.world.seasonMisses['forest-48']===9&&!run.world.seen.includes('forest-48')
    }""")
    page.select_option('#specialAssist','on',force=True)
    page.evaluate("award(false);draw(true)")
    assert page.evaluate("p.catalog['forest-48'].count===1")
    assert page.locator('#preview .river-spark').count()==9
    page.click('#pause')
    assert set(page.locator('#preview [data-insect=firefly]').first.evaluate(status))=={'paused'}
    page.click('#pause')
    page.click('#end')
    assert page.evaluate('persist(true)')
    page.reload()
    page.wait_for_function('ready')
    before=page.evaluate('JSON.stringify(savedForest())')
    page.click('[data-tab=viewing]')
    page.select_option('#viewArea','stream')
    page.select_option('#viewSeason','summer')
    page.select_option('#viewDay','night')
    assert page.locator('#viewPreview .river-spark').count()==9
    with page.expect_download() as picture:
        page.click('#viewSaveImage')
    if os.getenv('FOREST_REVIEW'):
        picture.value.save_as('/tmp/memorial78.png')
    page.click('[data-tab=catalog]')
    page.select_option('#catTheme','forest')
    with page.expect_download() as card:
        page.click('[data-pose-note="forest-31"]')
    assert card.value.path().read_bytes().startswith(b'\x89PNG')
    if os.getenv('FOREST_REVIEW'):
        card.value.save_as('/tmp/firefly78.png')
    assert before==page.evaluate('JSON.stringify(savedForest())')
    assert not errors,errors
    browser.close()
server.shutdown()
