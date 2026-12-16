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
    page.set_viewport_size({'width':1024,'height':640})
    page.add_init_script("Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2})")
    page.goto(base)
    page.wait_for_function('ready')
    page.evaluate("""()=>{
      const w=makeWorld();forestEnsure(w);
      w.total=250;w.seen=items('forest').filter(a=>forestArt(a.id)).map(a=>a.id);
      const pop=forestPopulationEnsure(w);
      for(const species of Object.keys(FOREST_LIFECYCLES)){
       const parent=pop.entries.find(e=>e.species===species).id;
       pop.entries.push({species,id:'young-'+species,joined:0,parent,young:true,fawn:species==='forest-3'});
      }
      p.worlds.forest=w;
    }""")
    before=page.evaluate('JSON.stringify([savedForest(),p.catalog,p.history])')
    page.click('[data-tab=viewing]')
    page.select_option('#viewMotion','natural')
    page.select_option('#viewCamera','zoom')
    poses=set()
    for area in ['deep-green','beginning','stream']:
        page.select_option('#viewArea',area)
        expected=page.evaluate("forestViewGroups(savedForest(),forestViewArea(250,$('viewArea').value)).map(o=>o.serial)")
        seen=[]
        for i in range(6):
            group=page.evaluate("forestViewPage(savedForest(),forestViewArea(250,$('viewArea').value)).map(o=>[o.serial,o.id,o.lifeStage])")
            assert 0<len(group)<=4
            seen.extend(r[0] for r in group)
            for serial,species,stage in group:
                if serial.startswith('young-'):
                    assert sum(r[1]==species for r in group)==2
                pose={'cub':'kit-play','bearCub':'cub-look','fawn':'fawn-rest'}.get(stage)
                if not pose:
                    continue
                page.check('#viewYoung')
                node=page.locator('#viewPreview [data-young-pose='+pose+']')
                node.wait_for(state='attached')
                assert node.evaluate("n=>n.querySelector('.young-pose').getAnimations().length===1")
                poses.add(pose)
                page.emulate_media(reduced_motion='reduce')
                assert node.evaluate("n=>getComputedStyle(n.querySelector('.young-pose')).opacity==='0'")
                page.emulate_media(reduced_motion='no-preference')
                page.select_option('#viewQuality','light')
                assert not node.count()
                page.select_option('#viewQuality','standard')
            if os.getenv('FOREST_REVIEW'):
                page.locator('#viewPreview .world').screenshot(path=f'/tmp/pair89-{area}-{i}.png')
            if seen==expected:
                break
            page.click('#viewResidents')
        assert seen==expected,(seen,expected)
    assert len(poses)==3
    page.click('[data-tab=achievements]')
    prompts=set()
    for i in range(42):
        prompts.add(page.inner_text('#forestQuest'))
        page.click('#forestQuestNext')
    assert len(prompts)==42 and all('undefined' not in t for t in prompts)
    assert before==page.evaluate('JSON.stringify([savedForest(),p.catalog,p.history])')
    assert not errors,errors
    browser.close()
server.shutdown()
