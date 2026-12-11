"""Run with CHROMIUM pointing to Chromium; the baseline git revision must be available."""
import functools
import http.server
import os
import shutil
import subprocess
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
base='b324f21e46cc4e76d78a337f876c0155eee5b567'
class Handler(http.server.SimpleHTTPRequestHandler):
    old=True
    def do_GET(self):
        name=self.path.split('?')[0].lstrip('/') or 'index.html'
        if Handler.old and '/' not in name and name.endswith(('.html','.css','.js')):
            data=subprocess.check_output(['git','show',base+':'+name],cwd=root)
            self.send_response(200)
            self.send_header('Content-type',self.guess_type(name));self.end_headers();self.wfile.write(data)
        else:
            super().do_GET()
    def log_message(self,*args):pass

server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1366,'height':768})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.goto(url)
    page.click('#manual');page.select_option('#theme','town');page.select_option('#mode','continue');page.fill('#minutes','0');page.click('#start')
    page.evaluate("award(true,'town-0');award(true,'town-0')")
    page.click('#end');page.evaluate('persist(true)')
    Handler.old=False
    page.reload()
    page.click('#manual');page.click('#start')
    assert page.evaluate("run.world.total===2 && townLevel(run.world,'town-0')===1 && !run.world.townWorks")
    page.evaluate("""()=>{for(const item of items('town'))for(let i=0;i<7;i++)award(true,item.id);
      for(let i=0;i<7200;i++){lastTick=performance.now()-1000;tick()}
      draw(true)}""")
    assert page.evaluate("run.elapsed>=7200 && townMilestones(run.world).every(m=>m[1])")
    page.click('#end');page.evaluate('persist(true)')
    page.click('button[data-tab=achievements]');page.click('#townView')
    assert page.locator('#townGallery .town-building').count()==12
    with page.expect_download() as download: page.click('#townDiploma')
    assert download.value.path().read_bytes().startswith(b'\x89PNG')
    page.click('button[data-tab=data]')
    with page.expect_download() as backup:page.click('#backup')
    page.locator('#restore').set_input_files(backup.value.path())
    page.get_by_text('復元しました。',exact=True).wait_for()
    assert page.evaluate("townMilestones(p.worlds.town).every(m=>m[1]) && validate(data)===data")
    page.goto(url+'?view=demo');page.select_option('#demoTheme','town');page.click('#demoTownBuilt')
    page.select_option('#demoTownWeather','rain')
    assert page.locator('#demoPreview .world').get_attribute('data-town-weather')=='rain'
    assert page.locator('#demoPreview .town-traffic img').count()==3
    page.select_option('#demoTownWeather','clear')
    page.evaluate("Promise.all(Array.from(document.querySelectorAll('#demoPreview .world img'),im=>im.decode()))")
    if os.getenv('TOWN_SCREENSHOT'):
        page.locator('#demoPreview .world').screenshot(path=os.environ['TOWN_SCREENSHOT'])
    nodes=page.locator('#demoPreview .world *').count()
    for _ in range(10):page.select_option('#demoTownWeather','cloud');page.select_option('#demoTownWeather','clear')
    assert page.locator('#demoPreview .world *').count()==nodes
    for theme in ['forest','safari','aquarium','insects','ice']:
        page.select_option('#demoTheme',theme)
        for _ in range(4):page.click('#demoAward')
        assert page.locator('#demoPreview .creature').count()>0
        page.evaluate("Promise.all(Array.from(document.querySelectorAll('#demoPreview .world img'),im=>im.decode()))")
    page.goto(url+'?view=demo&theme=town')
    assert page.locator('#demoPreview .town-building').count()==12
    assert not errors,errors
    browser.close()
server.shutdown()
print('PASS actual v0.8.17 upgrade, 2 simulated hours, 3 annexes, certificate, backup restore, demo weather and traffic')
