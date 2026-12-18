"""Exercise safari family succession with forced sightings and accelerated growth."""
import functools
import http.server
import os
from pathlib import Path
import shutil
import threading
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def wait_until(page, predicate):
    deadline = time.monotonic() + 8
    while time.monotonic() < deadline:
        if page.evaluate(predicate):
            return
        page.wait_for_timeout(40)
    raise AssertionError(predicate)



def setup_sightings(page):
    page.evaluate("""()=>{
          const original=choose;
          window.sighting=()=>{
            choose=()=>items('safari').find(a=>a.id==='safari-2');
            try{award(false)}finally{choose=original}
          };
          window.advance=n=>{for(let i=0;i<n;i++)safariAdvance(run,1,1);draw(true)};
          }""")


with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT)) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
        page = browser.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.set_default_timeout(8000)
        page.add_init_script("""const originalTimer=window.setInterval;
            window.setInterval=(f,...args)=>f.name==='tick'?0:originalTimer(f,...args);""")
        page.goto(url)
        wait_until(page,'ready')
        page.click('#manual')
        page.select_option('#theme','safari')
        page.select_option('#mode','continue')
        assert page.input_value('#safariStyle')=='adult'
        page.select_option('#safariStyle','lineage')
        page.click('#start')
        assert page.is_hidden('#safariTrialPanel')
        assert page.is_hidden('#safariPhotos')
        setup_sightings(page)
        page.evaluate("sighting()")
        assert page.evaluate("run.discovery.text.includes('子どもの育成開始')")
        page.evaluate("""()=>{
          advance(5400);
          for(let i=0;i<5;i++)award(true,'safari-2');
          if(run.world.safariGrowth['safari-2'].family)throw Error('manual birth');
          sighting()
        }""")
        assert page.evaluate("""run.world.total===7&&run.auto===2&&run.manual===5&&run.world.seen.length===1&&
            run.discovery.text.includes('第2世代')&&publicState().objects.filter(o=>o.safariChild==='calf').length===1""")
        page.locator('#preview [data-descendant=calf] .safari-young').wait_for()
        page.click('#safariFamilyHelp summary')
        page.evaluate('draw(true)')
        assert '誕生 1回' in page.inner_text('#safariFamilyLog')
        page.click('#pause')
        page.evaluate('advance(100)')
        assert page.evaluate("run.world.safariGrowth['safari-2'].family.seconds===0")
        page.click('#pause')
        page.evaluate("advance(1800)")
        page.locator('#preview [data-descendant=junior] .safari-young').wait_for()
        assert page.locator('#preview [data-descendant=junior] .safari-young').evaluate("async im=>{await im.decode();return im.src.endsWith('/elephant-juvenile.webp')}")
        if os.getenv('SAFARI_REVIEW'):
            page.locator('#preview .world').first.screenshot(path='/tmp/junior100.png',animations='disabled')
        page.click('#end')
        page.evaluate('persist(true)')
        expected=page.evaluate('[p.worlds.safari,p.history,p.catalog]')
        assert page.is_visible('#safariPhotos')
        assert page.input_value('#safariPhotoChoice')=='safari-2'
        page.reload()
        wait_until(page,'ready')
        assert page.input_value('#safariStyle')=='lineage'
        assert page.evaluate('[p.worlds.safari,p.history,p.catalog]')==expected
        page.click('#safariPhotos summary')
        assert page.input_value('#safariPhotoChoice')=='safari-2'
        assert '第2世代' in page.inner_text('#safariPhotoChoice')
        page.route('**/elephant-young.webp',lambda route:route.abort())
        page.click('#safariPhotoSave')
        wait_until(page,"$('safariPhotoNote').textContent.includes('できません')")
        page.unroute('**/elephant-young.webp')
        with page.expect_download() as picture:
            page.click('#safariPhotoSave')
        img=picture.value.path().read_bytes()
        assert img.startswith(b'\x89PNG') and int.from_bytes(img[16:20],'big')==1280
        assert picture.value.suggested_filename.startswith('QuietQuest-safari-2-G2-')
        assert picture.value.suggested_filename.endswith(page.evaluate("localDateStamp(new Date(p.worlds.safari.safariGrowth['safari-2'].family.bornAt))")+".png")
        if os.getenv('SAFARI_REVIEW'):
            picture.value.save_as('/tmp/elephant105.png')
        assert page.evaluate('[p.worlds.safari,p.history,p.catalog]')==expected
        page.click('[data-tab=catalog]')
        page.select_option('#catTheme','safari')
        page.select_option('#catScope','profile')
        page.click('.safari-record summary')
        assert '若い個体' in page.inner_text('.safari-record')
        assert '第2世代' in page.inner_text('.safari-record')
        with page.expect_popup() as win:
            page.click('.safari-record a')
        preview=win.value
        preview.wait_for_selector('#portrait')
        assert preview.inner_text('#animal')=='水辺の親子'
        preview.close()
        page.select_option('#catScope','all')
        assert page.locator('.safari-record').count()==0
        assert page.evaluate('[p.worlds.safari,p.history,p.catalog]')==expected
        page.click('[data-tab="data"]')
        with page.expect_download() as backup:
            page.click('#backup')
        snapshot=backup.value.path().read_bytes()
        page.evaluate("delete p.worlds.safari.safariGrowth['safari-2'].family")
        page.set_input_files('#restore',{'name':'family.json','mimeType':'application/json','buffer':snapshot})
        wait_until(page,"$('alert').textContent.includes('復元しました')")
        assert page.evaluate('[p.worlds.safari,p.history,p.catalog]')==expected
        page.click('[data-tab="main"]')
        page.click("#manual")
        page.click('#start')
        setup_sightings(page)
        page.evaluate("advance(3600)")
        grown=page.locator('#preview [data-descendant=grown] .safari-young')
        grown.wait_for()
        assert grown.evaluate("async im=>{await im.decode();return im.getAttribute('src')===safariArt('safari-2')}")
        page.evaluate('sighting()')
        assert page.evaluate("run.world.safariGrowth['safari-2'].family.generation===3")
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS safari family and restore')
