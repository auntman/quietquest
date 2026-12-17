"""Multi-session safari, deterministic draws, fixed-area guidance and projection."""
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
        page.fill('#minutes','45')
        page.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        page.select_option('#habitatVisit','savanna')
        for lesson in range(6):
            if lesson:
                page.click('#manual')
            page.click('#start')
            if lesson==2:
                assert page.input_value('#habitatVisit')=='savanna'
                assert '区域を固定' in page.inner_text('#safariRouteGuide')
                page.click('#safariAutoRoute')
                assert page.input_value('#habitatVisit')=='auto'
            page.evaluate("""seed=>{
              const original=Math.random,now=performance.now();
              Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
              Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
              $('sim').value=0;
              try{
                for(let i=0;i<2700;i++){lastTick=now-1000;tick()}
              }finally{Math.random=original;delete performance.now}
              return persist(true);
            }""",220+lesson)
            saved=page.evaluate('p.worlds.safari')
            assert saved['safariGrowth']
            if lesson<2:
                assert all('family' not in r for r in saved['safariGrowth'].values())
            print(lesson+1,saved['total'],list(k for k,r in saved['safariGrowth'].items() if 'family' in r))
            page.reload()
            wait_until(page,'ready')
            assert page.evaluate('p.worlds.safari')==saved
        page.click('#manual')
        page.click('#start')
        page.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        assert page.input_value('#habitatVisit')=='auto'
        with page.expect_popup() as popup:
            page.click('#openProject')
        screen=popup.value
        screen.on('pageerror',lambda e:errors.append(str(e)))
        screen.set_viewport_size({'width':1024,'height':600})
        # Complete missing families under controlled choices, independently of rarity.
        for zone,ids in [('savanna',[0,6]),('woods',[1,4,5]),('water',[2,3,7])]:
            page.select_option('#habitatVisit',zone)
            page.evaluate("""ids=>{
              const original=choose;
              try{
                for(const i of ids){
                  const id='safari-'+i;
                  choose=()=>items('safari').find(a=>a.id===id);
                  if(!run.world.safariGrowth[id])award(false);
                  const r=run.world.safariGrowth[id];
                  if(!r.family){r.seconds=5400;award(false)}
                  if(!r.family)throw Error(id);
                }
              }finally{choose=original}
              draw(true);
            }""",ids)
        assert page.evaluate('validSafariGrowth(run.world)&&Object.keys(run.world.safariGrowth).length===8')
        for zone,count in [('savanna',5),('woods',4),('water',4)]:
            page.select_option('#habitatVisit',zone)
            page.evaluate('draw(true)')
            assert page.evaluate('run.discovery===null')
            for target,root in [(page,'#preview'),(screen,'#projectRoot')]:
                nodes=target.locator(root+' [data-descendant]')
                nodes.nth(count-1).wait_for()
                target.wait_for_timeout(350)
                assert nodes.count()==count,(zone,nodes.count())
                assert nodes.evaluate_all('async ns=>{await Promise.all(ns.flatMap(n=>[...n.querySelectorAll("img")]).map(i=>i.decode()));return ns.every(n=>n.querySelector(".safari-young"))}')
                if os.getenv('SAFARI_REVIEW') and target==screen:
                    target.locator(root+' .world').screenshot(path='/tmp/route-'+zone+'.png')
        page.select_option('#safariQuality','light')
        page.select_option('#habitatVisit','savanna')
        page.evaluate("award(true,'safari-6');draw(true)")
        assert page.evaluate("document.querySelectorAll('#preview [data-descendant]').length===4")
        assert page.locator('#preview .safari-young').evaluate_all('ns=>ns.every(n=>!n.getAnimations().length)')
        assert page.evaluate("publicState().objects[0].serial===run.discovery.serial")
        page.click('#end')
        page.evaluate('persist(true)')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('Object.values(p.worlds.safari.safariGrowth).every(r=>r.family)')
        screen.close()
        snapshot=page.evaluate('JSON.stringify(p.worlds.safari)')
        page.click('#safariPhotos summary')
        assert page.locator('#safariPhotoChoice option').count()==8
        before=page.evaluate('JSON.stringify([p.catalog,p.history])')
        for i in range(8):
            page.select_option('#safariPhotoChoice','safari-'+str(i))
            with page.expect_download() as picture:
                page.click('#safariPhotoSave')
            assert picture.value.suggested_filename.startswith('QuietQuest-safari-'+str(i)+'-G')
            assert picture.value.path().read_bytes().startswith(b'\x89PNG')
            if os.getenv('SAFARI_REVIEW'):
                picture.value.save_as(f'/tmp/photo105-{i}.png')
        assert before==page.evaluate('JSON.stringify([p.catalog,p.history])')
        page.select_option('#mode','single')
        assert page.is_hidden('#safariPhotos')
        page.select_option('#mode','continue')
        for zone,count in [('savanna',5),('woods',4),('water',4)]:
            page.goto(url+'?view=demo&theme=safari&focus=lineage&area='+zone)
            demo=page.locator('#demoPreview [data-descendant]')
            demo.nth(count-1).wait_for()
            assert page.is_checked('#demoObserve')
            assert demo.first.locator('.safari-young').evaluate('n=>n.getAnimations().some(a=>a.animationName==="safari-follow"&&a.playState==="running")')
            page.click('#demoStart')
            assert demo.first.locator('.safari-young').evaluate('n=>n.getAnimations().every(a=>a.playState==="paused")')
        page.goto(url)
        wait_until(page,'ready')
        assert page.evaluate('JSON.stringify(p.worlds.safari)')==snapshot
        assert not errors,errors
        browser.close()
    server.shutdown()
