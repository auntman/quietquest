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
    for _ in range(200):
        if page.evaluate("typeof ready!=='undefined' && ready"): break
        page.wait_for_timeout(25)
    assert page.evaluate("ready")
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
    for _ in range(200):
        if page.evaluate("typeof ready!=='undefined' && ready"): break
        page.wait_for_timeout(25)
    assert page.evaluate("ready")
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
    for _ in range(200):
        if page.evaluate("typeof ready!=='undefined' && ready"): break
        page.wait_for_timeout(25)
    assert page.evaluate("ready")
    assert page.evaluate('p.worlds.safari.total===31 && validate(data)===data')
    assert page.evaluate("AUDIO_CHANNELS.every(k=>document.getElementById('audio-'+k).value==='0') && !playbackContext")
    page.click('#manual')
    page.select_option('#theme','aquarium')
    page.evaluate("""()=>{document.getElementById('audio-arrival').value='35';
      document.getElementById('audio-arrival').dispatchEvent(new Event('input'))}""")
    page.click('#start')
    page.evaluate("""()=>{for(let i=0;i<20;i++){const a=choose('aquarium');
      if(!aquariumTank(i).species.includes(Number(a.id.split('-')[1])))throw Error('tank');
      award(false,a.id)}draw(true)}""")
    assert page.evaluate("playbackContext.state==='running' && document.querySelector('#preview .stageLabel').textContent.includes('2槽')")
    assert page.evaluate("items('aquarium').length===11 && items('aquarium').every(a=>Number.isInteger(a.rarity))")
    page.click('#end')
    page.evaluate('persist(true)')
    page.reload()
    for _ in range(200):
        if page.evaluate("typeof ready!=='undefined' && ready"): break
        page.wait_for_timeout(25)
    assert page.evaluate("ready")
    assert page.evaluate("p.worlds.aquarium.total===20 && p.config['audio-arrival']==='35' && validate(data)===data")
    page.select_option('#themeStatus','完成版')
    assert page.locator('#themeEmpty').is_visible() and page.locator('#start').is_disabled()
    page.select_option('#themeStatus','簡易版')
    page.click('#randomTheme')
    assert page.evaluate("themeStatus(document.getElementById('theme').value)==='簡易版'")
    assert not errors, errors
    print('PASS: three juvenile arrivals, two simulated hours, forest JSON export/import, IndexedDB, safari habitats, image decoding, aquarium expansion, audio defaults/settings and restart')
    browser.close()
server.shutdown()
