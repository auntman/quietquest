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
    page.set_default_timeout(9000)
    base=f'http://127.0.0.1:{server.server_port}'
    page.set_viewport_size({'width':1024,'height':650})
    for species,poses in [('hare',{'ground-home':0,'graze':42,'leap':22}),
                          ('fox',{'ground-home':0,'step-a':13,'step-b':15,'curl':42})]:
        page.goto(base+'/?view=demo&theme=forest&focus='+species)
        node=page.locator('#demoPreview [data-ground='+species+'][data-ready=yes]')
        node.wait_for()
        print(species,flush=True)
        if species=='fox':
            assert page.locator('#demoPreview [data-life=cub]').count()==1
        status="n=>n.getAnimations({subtree:true}).map(a=>a.playState)"
        assert set(node.evaluate(status))=={'paused'}
        for pose,t in poses.items():
            node.evaluate("""(n,t)=>n.getAnimations({subtree:true}).forEach(a=>{
              a.currentTime=a.effect.getTiming().duration*t/100;
            })""",t)
            assert node.locator('.'+pose).evaluate("n=>getComputedStyle(n).opacity")=='1',pose
            if os.getenv('FOREST_REVIEW'):
                page.locator('#demoPreview .world').screenshot(path='/tmp/'+species+'-'+pose+'.png')
        page.click('#demoStart')
        assert set(node.evaluate(status))=={'running'}
        page.click('#demoStart')
        for quality in ['light','still']:
            page.select_option('#demoForestQuality',quality)
            assert page.locator('#demoPreview .ground-frame').count()==0
        page.select_option('#demoForestQuality','standard')
        node.wait_for()
        page.emulate_media(reduced_motion='reduce')
        assert not node.evaluate(status)
        page.emulate_media(reduced_motion='no-preference')
    page.goto(base+'/?view=demo&theme=forest&focus=deer')
    for season,pose in [('summer','doe'),('winter','doe-winter')]:
        page.select_option('#demoSeason',season)
        herd=page.locator('#demoPreview [data-ground=deer][data-ready=yes]')
        herd.nth(1).wait_for()
        assert page.locator('#demoPreview [data-life=fawn]').count()==1
        assert herd.locator('.'+pose).count()==2
        for t in [25,75]:
            herd.evaluate_all('''(nodes,t)=>nodes.forEach(n=>n.getAnimations({subtree:true}).forEach(a=>{
              a.currentTime=a.effect.getTiming().duration*t/100
            }))''',t)
            values=herd.locator('.'+pose).evaluate_all('nodes=>nodes.map(n=>getComputedStyle(n).opacity)')
            assert values==(['1','0'] if t==25 else ['0','1']),values
            if os.getenv('FOREST_REVIEW') and t==25:
                page.locator('#demoPreview .world').screenshot(path='/tmp/'+pose+'77.png')
    page.goto(base)
    page.wait_for_function('ready')
    assert page.evaluate("Object.keys(p.catalog).length===0")
    page.click('#manual')
    page.select_option('#mode','continue')
    page.select_option('#forestSeason','spring',force=True)
    page.click('#start')
    page.evaluate("""()=>{
       for(const id of ['forest-0','forest-2']){
        award(true,id);award(false,id);
       }
       draw(true)
    }""")
    scene=page.locator('#preview')
    scene.locator('[data-ground=fox][data-ready=yes]').wait_for()
    for k in ['leveret','cub']:
        assert scene.locator('[data-life='+k+']').count()==1
    assert scene.locator('[data-cub-side]').count()==1
    page.click('#pause')
    assert set(scene.locator('[data-ground=fox]').evaluate(status))=={'paused'}
    page.click('#pause')
    page.click('#end')
    assert page.evaluate('persist(true)')
    page.reload()
    page.wait_for_function('ready')
    before=page.evaluate('JSON.stringify(savedForest())')
    page.click('[data-tab=catalog]')
    page.select_option('#catTheme','forest')
    assert page.locator('#catGrid .forest-demo-link').count()==2
    assert page.locator('[data-pose-note]').count()==2
    for id in ['forest-0','forest-2']:
        with page.expect_download() as download:
            page.click('[data-pose-note="'+id+'"]')
        assert download.value.suggested_filename.endswith('-motion.png')
        assert download.value.path().read_bytes().startswith(b'\x89PNG')
        if os.getenv('FOREST_REVIEW'):
            download.value.save_as('/tmp/'+id+'-motion.png')
    assert page.evaluate("""async()=>{
      for(const id of Object.keys(FOREST_POSE_NOTES)){
       const c=await forestNote(id,true);
       if(c.width!==1440||c.height!==960||!c.toDataURL().startsWith('data:image/png'))return false;
      }
      return true;
    }""")
    page.click('[data-tab=viewing]')
    page.select_option('#viewArea','beginning')
    assert page.locator('#viewPreview [data-cub-side]').count()==1
    with page.expect_download() as download:
        page.click('#viewSaveImage')
    if os.getenv('FOREST_REVIEW'):
        download.value.save_as('/tmp/garden77.png')
    assert before==page.evaluate('JSON.stringify(savedForest())')
    page.click('[data-tab=main]')
    page.click('#manual')
    page.click('#start')
    page.evaluate("forestPopulationAdvance(run.world,1800,1);draw(true)")
    assert scene.locator('[data-life=leveret]').count()==0
    assert scene.locator('[data-life=cub]').count()==1
    page.evaluate("forestPopulationAdvance(run.world,1800,1);draw(true)")
    assert scene.locator('[data-life=cub]').count()==0
    assert page.evaluate("run.world.forestPopulation.entries.length===4")
    assert not errors,errors
    browser.close()
server.shutdown()
