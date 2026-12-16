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
    page.add_init_script("Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8})")
    page.set_viewport_size({'width':1366,'height':768})
    page.goto(base)
    # Poll directly through Playwright without runtime string evaluation under CSP.
    for _ in range(170):
        if page.evaluate('() => ready'):
            break
        page.wait_for_timeout(50)
    else:
        raise AssertionError('forest did not initialize')
    page.evaluate("""()=>{
      const w=makeWorld();forestEnsure(w);w.total=250;
      w.seen=items('forest').filter(a=>forestArt(a.id)).map(a=>a.id);
      p.worlds.forest=w;
    }""")
    page.click('[data-tab=viewing]')
    page.select_option('#viewMotion','still')
    before=page.evaluate('JSON.stringify([savedForest(),p.catalog,p.history])')
    world=page.locator('#viewPreview .world')
    for area in ['beginning','deep-green','stream','sky','secret']:
        page.select_option('#viewArea',area)
        for camera in ['far','middle','near','zoom']:
            page.select_option('#viewCamera',camera)
            world.evaluate('async w=>await Promise.all([...w.querySelectorAll("img")].map(im=>im.decode()))')
            if os.getenv('FOREST_REVIEW'):
                world.screenshot(path=f'/tmp/review90-{area}-{camera}.png')
            assert world.locator('[data-id]').count()<= (6 if camera=='zoom' else 12)
            for i in range(page.evaluate('forestPageCount')):
                if i: page.click('#viewResidents')
                cut=world.evaluate("""async w=>{
                 const list=[...w.querySelectorAll('.forest-art:not(.forest-action):not(.river-insect)>img:first-child,.forest-action .home img,.river-body img')];
                 await Promise.all(list.map(n=>n.decode()));
                 const b=w.getBoundingClientRect();
                 return list.flatMap(im=>{
                  const r=im.getBoundingClientRect();
                  const crop=[b.left-r.left,r.right-b.right,b.top-r.top,r.bottom-b.bottom].map(Math.round);
                  return Math.max(...crop)>2?[[im.getAttribute('src').split('/').pop(),...crop]]:[];
                 });
                }""")
                assert not cut,(area,camera,i,cut)
            if i:page.click('#viewResidents')
    page.select_option('#viewArea','beginning')
    page.check('#viewSmallGroups')
    def ids():
        return world.locator('[data-id]').evaluate_all('ns=>ns.map(n=>n.dataset.id)')
    first=ids()
    page.click('#viewPrevResidents')
    last=ids()
    assert last!=first
    page.click('#viewResidents')
    assert ids()==first
    page.click('#viewResidents')
    anchor=ids()[0]
    page.uncheck('#viewSmallGroups')
    assert anchor in ids()
    page.check('#viewSmallGroups')
    page.select_option('#viewArea','secret')
    page.click('#viewNext')
    visited=set()
    for _ in range(20):
        assert 0<len(ids())<=4
        visited.update(ids())
        page.evaluate('rotateForestViewing()')
        if page.input_value('#viewArea')=='beginning' and ids()==first:
            break
    assert len(visited)==44 and ids()==first
    if os.getenv('FOREST_ROTATION_SOAK'):
        # Check real interval registration separately from accelerated page turns.
        page.select_option('#viewMotion','natural')
        page.check('#viewRotate')
        print('timer start',page.inner_text('#viewResidents'),flush=True)
        page.wait_for_timeout(31000)
        assert page.evaluate('forestPage===1') and page.input_value('#viewArea')=='beginning'
        print('timer next',page.inner_text('#viewResidents'),flush=True)
        page.click('[data-tab=main]')
        assert page.evaluate('forestViewTimer===0')
        page.click('[data-tab=viewing]')
        assert page.evaluate('forestViewTimer!==0')
        page.uncheck('#viewRotate')
        assert page.evaluate('forestViewTimer===0')
        page.click('#viewPrevResidents')
        assert ids()==first
        cdp=page.context.new_cdp_session(page)
        snapshots=[]
        for cycle in range(12):
            covered=set()
            for _ in range(20):
                covered.update(ids())
                page.evaluate('rotateForestViewing()')
                world.evaluate('async w=>await Promise.all([...w.querySelectorAll("img")].map(im=>im.decode()))')
                if page.input_value('#viewArea')=='beginning' and ids()==first:
                    break
            assert len(covered)==44 and ids()==first
            page.wait_for_timeout(100)
            cdp.send('HeapProfiler.collectGarbage')
            counts=world.evaluate('w=>[w.querySelectorAll("*").length,w.getAnimations({subtree:true}).length]')
            snapshots.append(counts)
            print('cycle',cycle+1,'elements,animations',counts,'JS heap',cdp.send('Runtime.getHeapUsage')['usedSize'],flush=True)
        assert snapshots[0]==snapshots[-1]
        assert before==page.evaluate('JSON.stringify([savedForest(),p.catalog,p.history])')
    if os.getenv('FOREST_REVIEW'):
        shots=[
            ('beginning','dawn','spring','sun','zoom'),
            ('deep-green','day','summer','sun','zoom'),
            ('stream','dusk','summer','rainbow','middle'),
            ('sky','day','autumn','sun','middle'),
            ('secret','night','winter','off','middle'),
        ]
        page.uncheck('#viewSmallGroups')
        for area,day,season,weather,camera in shots:
            for name,val in zip(['Area','Day','Season','Weather','Camera'],[area,day,season,weather,camera]):
                page.select_option('#view'+name,val)
            world.evaluate('async w=>await Promise.all([...w.querySelectorAll("img")].map(im=>im.decode()))')
            world.screenshot(path=f'/tmp/show90-{area}.png',animations='disabled')
    assert before==page.evaluate('JSON.stringify([savedForest(),p.catalog,p.history])')
    # A typed goal must not be lost to a timer tick, a manual switch, or a redraw.
    page.locator('#gardenGoal').evaluate("n=>n.closest('details').open=true")
    page.fill('#gardenGoal','森の足あとを比べよう')
    page.locator('#gardenGoal').blur()
    page.evaluate('rotateForestViewing()')
    assert ids()==first and page.is_visible('#gardenDraftNotice')
    page.click('#viewResidents')
    assert page.input_value('#gardenGoal')=='森の足あとを比べよう'
    page.click('#viewNext')
    assert page.input_value('#gardenGoal')==''
    page.fill('#gardenGoal','木の上を探そう')
    page.select_option('#viewArea','beginning')
    assert page.input_value('#gardenGoal')=='森の足あとを比べよう'
    assert before==page.evaluate('JSON.stringify([savedForest(),p.catalog,p.history])')
    page.click('#gardenDiscardDraft')
    assert page.input_value('#gardenGoal')=='' and not page.is_visible('#gardenDraftNotice')
    page.evaluate('rotateForestViewing()')
    assert ids()!=first
    page.select_option('#viewArea','deep-green')
    assert page.input_value('#gardenGoal')=='木の上を探そう'
    page.evaluate('window.testForest=p.worlds.forest;p.worlds.forest=structuredClone(window.testForest);renderForestViewing()')
    assert page.input_value('#gardenGoal')==''
    page.evaluate('p.worlds.forest=window.testForest;renderForestViewing()')
    assert page.input_value('#gardenGoal')=='木の上を探そう'
    page.click('#gardenGoalSave')
    assert not page.is_visible('#gardenDraftNotice')
    assert page.evaluate("savedForest().forestGarden['deep-green'].goal")=='木の上を探そう'
    page.fill('#gardenGoal','')
    assert page.is_disabled('#gardenGoalDone')
    page.click('#gardenDiscardDraft')
    assert page.input_value('#gardenGoal')=='木の上を探そう'
    assert not page.is_disabled('#gardenGoalDone')
    assert not errors,errors
    browser.close()
server.shutdown()
