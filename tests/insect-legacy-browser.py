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
    page.goto(base)
    page.locator('#manual:enabled').wait_for()
    assert page.evaluate('ready')
    page.select_option('#theme','insects')
    page.select_option('#mode','continue')
    page.click('#manual')
    page.click('#start')
    page.evaluate("""()=>{
      for(let i=0;i<11;i++)award(true,'insects-'+i);
      for(const i of [1,2,5]){
        const id='insects-'+i;
        insectLifeStart(run.world,run.world.objects.find(o=>o.id===id),{area:'meadow'});
      }
      insectLifeAdvance(run.world,380,1);
    }""")
    page.click('#end')
    assert page.evaluate('persist(true)')
    snapshot="""JSON.stringify([p.worlds.insects,p.catalog,p.history])"""
    assert page.evaluate("p.worlds.insects.seen.length===11&&Object.keys(p.worlds.insects.insectLife.entries).length===3")
    before=page.evaluate(snapshot)
    with page.expect_popup() as win:
        page.click('#insectControls a')
    trial=win.value
    trial.locator('#five').wait_for()
    trial.evaluate("()=>{for(let i=0;i<24;i++)document.getElementById('five').click()}")
    assert '120回' in trial.inner_text('#progress')
    trial.close()
    page.reload()
    page.locator('#manual:enabled').wait_for()
    assert page.evaluate(snapshot)==before
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS legacy 11 IDs, three growth entries, history and catalog unchanged after independent trial')
