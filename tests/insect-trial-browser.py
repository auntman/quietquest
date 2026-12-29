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
    import json
    import time
    base=f'http://127.0.0.1:{server.server_port}/'
    page.goto(base+'insect-trail.html')
    page.set_default_timeout(7000)
    page.set_viewport_size({'width':1366,'height':768})
    def snapshot():
        with page.expect_download() as file:
            page.click('#save')
        return json.loads(file.value.path().read_text())
    def load(data):
        page.set_input_files('#load',{'name':'insect.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
    page.check('#still')
    assert page.evaluate("!document.getElementById('insect').getAnimations().length")
    page.screenshot(path='/tmp/intro4.png')
    for b in page.locator('#areas button').all():
        b.click()
        page.evaluate("document.getElementById('land').decode()")
    assert '通常 0回' in page.inner_text('#progress')
    assert page.locator('#route option:disabled').count()==5
    for b in page.locator('#steps button').all():
        b.click()
        page.evaluate("document.getElementById('detail').decode()")
        page.click('#close')
    page.locator('details').last.locator('summary').click()
    assert snapshot()['log']==[]
    load({'format':'QQ-insect-trial-1','seed':1,'log':[]})
    page.get_by_text('試験記録を復元しました。').wait_for()
    page.click('#five')
    page.locator('#materials button').first.click()
    placed=page.locator('#materials [aria-pressed=true]').all_text_contents()
    page.select_option('#route','0')
    page.click('#five')
    assert page.locator('#materials [aria-pressed=true]').all_text_contents()==placed and '手動配置' in page.inner_text('#placement')
    held=snapshot()
    page.click('#automatic')
    page.select_option('#route','-1')
    page.evaluate("()=>{for(let i=0;i<44;i++)document.getElementById('five').click()}")
    assert page.locator('#route option:disabled').count()==0
    assert page.locator('#areas button span').all_text_contents()[5].startswith('Lv.5')
    page.locator('#areas button').first.click()
    page.evaluate("document.getElementById('land').decode()")
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path='/tmp/flower4.png')
    page.click('#album')
    page.locator("#ledger span").nth(49).wait_for()
    assert page.locator('#ledger span').count()==50
    full=snapshot()
    for kind in ['完全変態','不完全変態']:
        page.select_option('#lifeFilter',label=kind)
        cards=page.locator('#ledger small:not(.fieldNote)').all_text_contents()
        assert len(cards)==page.locator("#ledger .fieldNote").count()
        assert cards and all(c.startswith(kind) and ('蛹' in c)==(kind=='完全変態') for c in cards)
    page.select_option('#lifeFilter',label='すべて')
    assert snapshot()==full
    load(held)
    page.get_by_text('手動配置',exact=False).first.wait_for()
    assert snapshot()==held
    load(full)
    page.get_by_text('通常 230回',exact=False).first.wait_for()
    assert snapshot()==full
    load({'format':'QQ-insect-trial-1','seed':1,'log':[[0,5,1]]})
    page.get_by_text('復元できません。現在の試験記録を維持しました。').wait_for()
    assert snapshot()==full
    for width in [1024,390]:
        page.set_viewport_size({'width':width,'height':740})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
    page.reload()
    assert '通常 0回' in page.inner_text('#progress')
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS six backdrops, zero preview awards, zoom, placement, JSON, 230 draws, narrow screen')
