"""Repeat safari water stops and seasons in passenger view to check DOM stability."""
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
    page.goto(base+'/safari-trail.html?trial=route&area=water&sky=dry')
    def cycle():
        return page.evaluate("""async()=>{
          for(let i=0;i<36;i++){
            visit(i%3);
            get('skyPreview').value=['wet','dry','clear','night'][i%4];
            get('skyPreview').dispatchEvent(new Event('change'));
            await new Promise(requestAnimationFrame)
          }
          visit(1);
          await Promise.all([...document.querySelectorAll('#wild img')].map(img=>img.decode()));
          await new Promise(requestAnimationFrame);
          return ['#scene *','#scene canvas','.ripple','.trunk-ring'].map(s=>document.querySelectorAll(s).length).concat(get('scene').getAnimations({subtree:true}).length)
        }""")
    page.click('#windowView')
    page.set_viewport_size({'width':1024,'height':600})
    counts=[cycle() for _ in range(5)]
    print(counts)
    assert all(c==counts[0] for c in counts)
    assert not errors,errors
    browser.close()
server.shutdown()
