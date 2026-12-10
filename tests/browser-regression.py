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
    page.on('dialog', lambda dialog: dialog.accept())
    page.goto(f'http://127.0.0.1:{server.server_port}')
    page.click('#manual')
    page.select_option('#mode','continue')
    page.fill('#minutes','0')
    page.click('#start')
    page.evaluate("""()=>{for(const i of [0,2,15]){award(true,'forest-'+i);award(false,'forest-'+i)}
      if(run.world.forestPopulation.entries.filter(e=>e.young).length!==3)throw Error('juvenile count');
      for(let i=0;i<7200;i++){lastTick=performance.now()-1000;tick()}
      if(run.elapsed<7200||run.world.total<=6)throw Error('clock or awards stopped');
    }""")
    page.click('#end')
    page.evaluate('persist(true)')
    page.reload()
    page.click('button[data-tab=viewing]')
    expected = page.evaluate('JSON.stringify(p.worlds.forest)')
    with page.expect_download() as download:
        page.evaluate('exportForestWorld()')
    page.locator('#forestWorldImport').set_input_files(download.value.path())
    for _ in range(100):
        if page.evaluate('p.forestArchives?.length===1'): break
        page.wait_for_timeout(50)
    assert page.evaluate('p.forestArchives?.length===1')
    assert page.evaluate('JSON.stringify(p.worlds.forest)') == expected
    page.evaluate('persist(true)')
    page.reload()
    page.click('#manual')
    page.select_option('#theme','safari')
    page.select_option('#mode','continue')
    page.click('#start')
    page.evaluate("""()=>{for(let i=0;i<30;i++){
       const a=choose('safari');if(!safariArea(i).species.includes(Number(a.id.split('-')[1])))throw Error('route');
       award(false,a.id)
    }award(true,'safari-0');draw(true)}""")
    page.locator('#preview img.safari-picture').first.wait_for()
    assert page.locator('#preview img.safari-picture').first.evaluate('im=>im.decode().then(()=>im.naturalWidth>0)')
    page.click('#end')
    page.evaluate('persist(true)')
    page.reload()
    assert page.evaluate('p.worlds.safari.total===31 && validate(data)===data')
    assert not errors, errors
    print('PASS: three juvenile arrivals, two simulated hours, forest JSON export/import, IndexedDB, safari habitats, image decoding and restart')
    browser.close()
server.shutdown()
