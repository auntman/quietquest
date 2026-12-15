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
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'), args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept('次年度テスト') if dialog.type=='prompt' else dialog.accept())
    page.set_default_timeout(8500)
    base=f'http://127.0.0.1:{server.server_port}'
    requests=[]
    page.context.on('request',lambda r:requests.append(r.url))
    def wait_for(predicate):
        for _ in range(240):
            if page.evaluate(predicate):
                return
            page.wait_for_timeout(50)
        raise AssertionError((predicate,errors))
    page.goto(base)
    wait_for('ready')
    assert page.evaluate("AUDIO_CHANNELS.every(k=>document.querySelectorAll('#audio-'+k).length===1&&$('audio-'+k).value==='0')")
    page.click('#mic')
    wait_for("source==='mic'")
    page.evaluate('window.lastTrack=stream.getAudioTracks()[0]')
    page.click('#start')
    with page.expect_popup() as window:
        page.click('#openProject')
    screen=window.value
    screen.on('pageerror', lambda e:errors.append(str(e)))
    screen.wait_for_load_state()
    page.evaluate("award(true,'forest-0');draw(true)")
    screen.locator('#projectRoot [data-id="forest-0"]').first.wait_for()
    page.click('#end')
    assert page.evaluate("lastTrack.readyState==='ended' && !stream && !ctx && !samples")
    page.click('#mic')
    wait_for("source==='mic'")
    page.evaluate("stream.getAudioTracks()[0].dispatchEvent(new Event('ended'))")
    assert page.evaluate("source==='none' && !stream")
    page.click('#manual')
    page.evaluate("$('grace').value='2';$('sim').value='10'")
    page.click('#start')
    page.evaluate("""()=>{
     window.pulse=(v,n)=>{ $('sim').value=v;for(let i=0;i<n;i++){lastTick=performance.now()-999;tick()}draw(true)};
     pulse(100,1)
    }""")
    assert page.evaluate("publicState().forestAlert!=='hide'")
    page.evaluate('pulse(100,8)')
    screen.locator('#projectRoot .objects[data-alert=hide]').first.wait_for(state='attached')
    page.evaluate('pulse(10,1)')
    screen.locator('#projectRoot .objects[data-alert=none]').first.wait_for(state='attached')
    page.click('#end')
    assert not errors,errors
    assert all(url.startswith(base+'/') or url.startswith(('data:','blob:')) for url in requests)
    browser.close()
server.shutdown()
