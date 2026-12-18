"""Restore a separate safari backup without overwriting classroom records."""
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
        import json
        page.evaluate("()=>{for(let i=0;i<9;i++)award(true,'safari-'+i)}")
        page.evaluate("()=>{for(let i=0;i<45;i++)award(true,'safari-0')}")
        page.click('#end')
        await_saved=page.evaluate("persist(true)")
        assert await_saved
        expected=page.evaluate('safariSnapshot(p)')
        assert len(expected['world']['seen'])==9
        assert len(expected['catalog'])==9
        assert len(expected['world']['objects'])==40
        assert all(o['id']=='safari-0' for o in expected['world']['objects'])
        page.evaluate('checkSafariSnapshot(safariSnapshot(p))')
        page.click('[data-tab=data]')
        page.click('#safariTransfer summary')
        with page.expect_download() as out:
            page.click('#safariExport')
        saved=json.loads(out.value.path().read_text())
        assert saved==expected and 'history' not in saved and 'avatars' not in saved
        # Exercise only in this browser test, with the actual classroom export.
        projection=(Path(__file__).resolve().parents[1]/'tools/safari-projection.js').read_text()
        preview=page.evaluate("item=>{"+projection+";return safariProjection(checkSafariSnapshot(item),SAFARI_TRAIL_KEYS)}",saved)
        assert preview['total']==expected['world']['total']
        assert preview['retained']['catalog']==expected['catalog']['safari-8']
        assert preview['slots'][0]['record']['objects']==expected['world']['objects']
        for slot in preview['slots']:
            record=slot['record']
            if record:
                assert record['growth']==expected['world']['safariGrowth'].get(record['id'])
                assert record['catalog']==expected['catalog'][record['id']]
        assert page.evaluate('safariSnapshot(p)')==expected
        def load(d):
            page.set_input_files('#safariImport',{'name':'backup.json','mimeType':'application/json','buffer':json.dumps(d).encode()})
            wait_until(page,"!$('safariImportCard').hidden||!!$('safariTransferNote').textContent")
        load(saved)
        assert page.is_disabled('#safariApply')
        assert '旧版のまま保持' in page.inner_text('#safariCompareIds')
        assert '第2世代' in page.inner_text('#safariCompareIds')
        page.evaluate("()=>{const q=defaultProfile('確認用');data.profiles.push(q);selectProfile(q.id)}")
        load(saved)
        assert page.is_disabled('#safariApply')
        assert '重複' in page.inner_text('#safariImportRule')
        page.evaluate("""()=>{
           data.profiles=[p];p.worlds.forest=makeWorld();
           p.catalog['forest-0']={count:2,first:new Date().toISOString()};refreshAll();
           return persist(true);
        }""")
        baseline=page.evaluate('JSON.stringify(p)')
        for bad in [{'format':'QQ-safari-lab-3'},dict(saved,world={**saved['world'],'seen':['safari-9']}),
                   dict(saved,catalog={'S01':{'count':1,'first':'2026-01-01'}}),
                   dict(saved,world={**saved['world'],'safariGrowth':{'safari-2':{'seconds':5600,'serial':'old'}}})]:
            load(bad)
            assert page.is_hidden('#safariImportCard')
            assert page.evaluate('JSON.stringify(p)')==baseline
        load(dict(saved,world=None))
        assert page.is_enabled('#safariApply') and '世界の記録なし' in page.inner_text('#safariIncoming')
        load(dict(saved,catalog={}))
        assert page.is_enabled('#safariApply') and '図鑑 0種類' in page.inner_text('#safariIncoming')
        assert page.evaluate('JSON.stringify(p)')==baseline
        load(saved)
        assert page.is_enabled('#safariApply')
        page.evaluate("window.realPersist=persist;persist=async()=>false")
        page.click('#safariApply')
        wait_until(page,"$('safariTransferNote').textContent.includes('保存に失敗')")
        assert page.evaluate('JSON.stringify(p)')==baseline
        page.evaluate('()=>{persist=window.realPersist}')
        page.click('#safariApply')
        wait_until(page,"$('safariTransferNote').textContent.includes('復元しました')")
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('safariSnapshot(p)')==expected
        assert page.evaluate("p.catalog['forest-0'].count===2&&p.worlds.forest.total===0&&p.history.length===0")
        page.click('[data-tab=data]')
        with page.expect_download() as all_data:
            page.click('#backup')
        payload=json.loads(all_data.value.path().read_text())
        assert page.evaluate('d=>safariSnapshot(validate(d).profiles[0])',payload)==expected
        assert not errors,errors
        browser.close()
        print('PASS classroom export, duplicates, invalid data, simulated save failure, reload and 9 stable IDs')
    server.shutdown()
