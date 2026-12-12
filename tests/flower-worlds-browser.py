"""Verify flower viewing, exports and read-only migration from the v0.8.43 release."""
import functools
import json
import http.server
import mimetypes
import os
from pathlib import Path
import shutil
import subprocess
import threading
import time
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'a7ed560c6226964eecbbd35c59c0ffc25119b471'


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


def previous_source(route):
    name = urlsplit(route.request.url).path.lstrip('/') or 'index.html'
    if '/' in name or Path(name).suffix not in {'.html', '.js', '.css'}:
        return route.continue_()
    content = subprocess.check_output(['git', 'show', BASE + ':' + name], cwd=ROOT)
    route.fulfill(body=content, content_type=mimetypes.guess_type(name)[0])


with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT)) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'), args=['--no-sandbox'])
        page = browser.new_page()
        page.set_default_timeout(8500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        names = iter(['新しい名前','コピー','次の周回','復元庭園','保存失敗テスト','新規テスト'])
        page.on('dialog', lambda dialog: dialog.accept(next(names)) if dialog.type=='prompt' else dialog.accept())
        page.route('**/*', previous_source)
        page.goto(url)
        page.click('#manual')
        page.select_option('#theme','flowers')
        page.select_option('#mode','continue')
        page.click('#start')
        page.evaluate("""() => {
            for (let i=0;i<25;i++) award(false,'flowers-0');
            for (const item of items('flowers')) award(false,item.id);
            for (let i=0;i<15;i++) award(false,'flowers-0');
        }""")
        page.click('#end')
        page.evaluate('persist(true)')
        snapshot = 'JSON.stringify([p.worlds.flowers,p.catalog,p.history])'
        before = page.evaluate(snapshot)
        assert page.evaluate("VERSION==='0.8.43-beta' && p.worlds.flowers.seen.length===9")
        page.unroute('**/*',previous_source)
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate(snapshot) == before
        assert page.evaluate('!p.worlds.flowers.flowerRecords')
        page.click('#manual')
        page.click('#start')
        page.evaluate("award(true,'flowers-0'); award(false,'flowers-0')")
        page.click('[data-tab=flower-view]')
        assert page.is_disabled('#flowerWorldList')
        assert page.is_disabled('#flowerWorldNew')
        page.click('[data-tab=main]')
        page.click('#end')
        page.evaluate('persist(true)')
        current = page.evaluate('p.worlds.flowers')
        assert current['flowerRecords']['baseTotal']==49
        entry = current['flowerRecords']['entries']['flowers-0']
        assert entry['first'] is None and entry['manual']==entry['auto']==1
        assert len(current['flowerActivities'])==1
        assert current['flowerActivities'][0]['manual']==1
        before = page.evaluate(snapshot)
        page.click('[data-tab=flower-view]')
        page.click('#flowerManagement summary')
        page.click('#flowerWorldRename')
        wait_until(page,"!flowerWorldBusy && p.flowersIdentity?.name==='新しい名前'")
        page.click('#flowerWorldCopy')
        wait_until(page,"!flowerWorldBusy && p.flowersArchives?.length===1")
        assert page.evaluate(snapshot)==before
        assert page.evaluate('p.worlds.flowers.flowerLife !== p.flowersArchives[0].world.flowerLife')
        page.click('#flowerWorldReset')
        wait_until(page,"!flowerWorldBusy && p.flowersArchives.length===2")
        assert page.evaluate("p.worlds.flowers.total===0 && p.flowersIdentity.name==='次の周回'")
        page.select_option('#flowerWorldList','original')
        wait_until(page,"!flowerWorldBusy && p.flowersIdentity.id==='original'")
        assert page.evaluate(snapshot)==before
        page.click('#flowerRecords summary')
        page.locator('#flowerDiscoveries .tile').first.wait_for()
        assert '旧版・日時不明' in page.inner_text('#flowerDiscoveries')
        assert page.locator('#flowerActivities .farm-log-row').count()==1
        with page.expect_download() as download:
            page.click('#flowerWorldExport')
        path=download.value.path()
        payload=json.loads(path.read_text())
        assert payload['world']==current
        assert 'profiles' not in payload and 'catalog' not in payload
        page.set_input_files('#flowerWorldImport',path)
        wait_until(page,'!flowerWorldBusy && p.flowersArchives.length===3')
        assert page.evaluate(snapshot)==before
        payload['world']['flowerRecords']['entries']['flowers-0']['manual']+=1
        page.set_input_files('#flowerWorldImport',{'name':'bad.json','mimeType':'application/json',
            'buffer':json.dumps(payload).encode()})
        wait_until(page,"$('flowerWorldStatus').textContent.includes('読み込めません')")
        assert page.evaluate('p.flowersArchives.length===3')
        assert page.evaluate("""() => {
          const all = structuredClone(p);
          all.flowersArchives.find(entry=>entry.world.flowerActivities?.length).world.flowerActivities[0].seconds=-1;
          try {validate({...data,profiles:[all]});return false} catch {return true}
        }""")
        assert page.evaluate("""() => {
          for(const id of Object.keys(TRANSFER_FIELDS))$('carry-'+id).checked=id==='worlds';
          const q=selectedProfileCopy(p,'次年度');
          return q.flowersArchives.length===3 && q.flowersIdentity.name==='復元庭園'
            && !Object.keys(q.catalog).length && q.worlds.flowers.total===51;
        }""")
        page.evaluate("""() => {window.realPersist=persist;persist=async()=>false}""")
        page.click('#flowerWorldNew')
        wait_until(page,"$('flowerWorldStatus').textContent.includes('元の庭園')")
        assert page.evaluate("p.flowersIdentity.name==='復元庭園' && p.flowersArchives.length===3")
        page.evaluate('persist=window.realPersist')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate(snapshot)==before
        assert page.evaluate("p.flowersIdentity.name==='復元庭園' && p.flowersArchives.length===3")
        page.click('[data-tab=flower-view]')
        assert page.evaluate("""() => {
          const q=structuredClone(p);
          while(q.flowersArchives.length<WORLD_ARCHIVE_LIMIT){
            const next=worldTransition(q,'flowers','new',{id:uid(),name:'追加の庭園'});
            q.worlds.flowers=next.world;
            q.flowersArchives=next.archives;
            q.flowersIdentity=next.identity;
          }
          if(!validWorldArchives(q,'flowers'))return false;
          const selected=worldTransition(q,'flowers','select',{id:'original'});
          if(selected.world.total!==51)return false;
          try{worldTransition(q,'flowers','copy',{id:uid(),name:'上限外'});return false}
          catch(error){return error.message.includes('50')}
        }""")
        page.click('#flowerManagement summary')
        page.click('#flowerWorldNew')
        wait_until(page,"!flowerWorldBusy && p.worlds.flowers.total===0")
        page.click('[data-tab=main]')
        page.click('#manual')
        page.click('#start')
        page.evaluate("for(const item of items('flowers'))award(true,item.id)")
        page.click('#end')
        page.evaluate('persist(true)')
        assert page.evaluate("validFlowerRecords(p.worlds.flowers) && !!p.worlds.flowers.flowerTitleDates.collected")
        assert page.evaluate("p.worlds.flowers.flowerRecords.entries['flowers-0'].first !== null")
        page.click('[data-tab=flower-view]')
        page.click('#flowerNextTheme')
        assert page.input_value('#theme')=='park'
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS v0.8.43, flower archive, copy, round, backup, invalid data, annual transfer, failed save and reload')
