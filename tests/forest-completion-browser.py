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
    page.add_init_script("""let clockMs=0; performance.now=()=>clockMs;
    window.stepLesson=n=>{for(let i=0;i<n;i++){clockMs+=1000;tick()}}""")
    def wait_for(predicate):
        for _ in range(240):
            if page.evaluate(predicate):
                return
            page.wait_for_timeout(50)
        raise AssertionError((predicate,errors))
    page.goto(base)
    wait_for('ready')
    page.click('#manual')
    page.select_option('#mode','continue')
    page.evaluate("""()=>{
     let seed=81;
     Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
     $('minutes').value='45';$('interval').value=$('first').value='60';
     $('variation').value='0';$('sim').value='10';
    }""")
    cdp=page.context.new_cdp_session(page)
    for lesson in range(3):
        if page.evaluate("source==='none'"):page.click('#manual')
        page.click('#start')
        page.click('#pause')
        page.evaluate('stepLesson(30)')
        assert page.evaluate('run.elapsed===0&&run.progress===0')
        page.click('#pause')
        for block in range(3):
            page.evaluate('stepLesson(899)')
            cdp.send('HeapProfiler.collectGarbage')
            stats=page.evaluate("""()=>[run.elapsed,run.auto,run.world.total,
               document.querySelectorAll('#preview *').length,$('preview').getAnimations({subtree:true}).length]""")
            print(lesson,block,stats,cdp.send('Runtime.getHeapUsage')['usedSize'],flush=True)
            assert stats[0]==900*(block+1)-1 and stats[1]==15*(block+1)-1
            assert stats[3]<1000
            page.evaluate('stepLesson(1)')
        wait_for('!run')
        assert page.evaluate('savedForest().total')==45*(lesson+1)
        assert page.evaluate('persist(true)')
    print(page.evaluate('[forestAchievementIds(savedForest()),savedForest().forestAwardDates]'))
    assert page.evaluate('forestComplete(savedForest()) && !!savedForest().forestAwardDates.world')
    assert page.evaluate('savedForest().activities.length===3')
    page.click('[data-tab=achievements]')
    page.locator('#forestCertificate').wait_for()
    with page.expect_download() as cert:
        page.click('#forestCertificate')
    assert cert.value.path().read_bytes().startswith(b'\x89PNG')
    if os.getenv('FOREST_REVIEW'):
        cert.value.save_as('/tmp/cert81.png')
    before=page.evaluate('[savedForest(),p.catalog,p.history,forestIdentity()]')
    assert page.evaluate("""async()=>{
      const original=persist;
      const state=JSON.stringify(p);
      try{
       persist=async()=>false;
       await changeForestWorld('reset');
       return state===JSON.stringify(p)&&!$('app').inert;
      }finally{persist=original}
    }""")
    page.click('#forestReplay')
    wait_for('!forestSaving&&savedForest().total===0')
    assert page.evaluate('[p.forestArchives[0].world,p.catalog,p.history]')==before[:3]
    page.reload()
    wait_for('ready')
    page.click('[data-tab=viewing]')
    page.get_by_text('同じセーブの森を管理').click()
    page.select_option('#forestWorldList',before[3]['id'])
    wait_for('!forestSaving&&savedForest().total===135')
    assert page.evaluate('[savedForest(),p.catalog,p.history,forestIdentity()]')==before
    with page.expect_download() as backup:
        page.click('#forestWorldExport')
    page.locator('#forestWorldImport').set_input_files(backup.value.path())
    wait_for('!forestSaving&&p.forestArchives.length===2')
    assert page.evaluate('[savedForest(),p.catalog,p.history]')==before[:3]
    assert page.evaluate("""()=>{
      const d=structuredClone(data),w=d.profiles.find(q=>q.id===p.id).worlds.forest;
      w.forestAwardDates.world='invalid';
      try{validate(d);return false}catch(e){return e.message.includes('達成日時')}
    }""")
    assert page.evaluate("""()=>{
      const w=structuredClone(savedForest());delete w.forestAwardDates;
      recordForestAwards(w,forestTitleIds(w),forestAchievementIds(w),new Date().toISOString());
      return !w.forestAwardDates && forestAwardDate(w,'world')==='日時の記録なし'
    }""")
    page.click('[data-tab=achievements]')
    page.click('#nextSafari')
    assert page.input_value('#theme')=='safari'
    assert page.evaluate('savedForest()')==before[0]
    assert not errors,errors
    browser.close()
server.shutdown()
