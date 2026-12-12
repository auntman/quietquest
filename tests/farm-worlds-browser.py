"""Verify farm viewing, exports and read-only migration from the v0.8.33 release."""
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
BASE = '24d392e6ddf344665e10ca8253c95a07c7ce2044'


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
        names = iter(['新しい名前','コピー','次の周回','復元農場','保存失敗テスト','新規テスト'])
        page.on('dialog', lambda dialog: dialog.accept(next(names)) if dialog.type=='prompt' else dialog.accept())
        page.route('**/*', previous_source)
        page.goto(url)
        page.click('#manual')
        page.select_option('#theme','farm')
        page.select_option('#mode','continue')
        page.click('#start')
        page.evaluate("""() => {
            for (let i=0;i<25;i++) award(false,'farm-0');
            for (const item of items('farm')) award(false,item.id);
            for (let i=0;i<15;i++) award(false,'farm-0');
        }""")
        page.click('#end')
        page.evaluate('persist(true)')
        snapshot = 'JSON.stringify([p.worlds.farm,p.catalog,p.history])'
        before = page.evaluate(snapshot)
        assert page.evaluate("VERSION==='0.8.33-beta' && farmMilestones(p.worlds.farm).produced")
        page.unroute('**/*',previous_source)
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate(snapshot) == before
        assert page.evaluate('!p.worlds.farm.farmRecords')
        page.click('#manual')
        page.click('#start')
        page.evaluate("award(true,'farm-0'); award(false,'farm-0')")
        page.click('[data-tab=farm-view]')
        assert page.is_disabled('#farmWorldList')
        assert page.is_disabled('#farmWorldNew')
        page.click('[data-tab=main]')
        page.click('#end')
        page.evaluate('persist(true)')
        current = page.evaluate('p.worlds.farm')
        assert current['farmRecords']['baseTotal']==49
        entry = current['farmRecords']['entries']['farm-0']
        assert entry['first'] is None and entry['manual']==entry['auto']==1
        assert len(current['farmActivities'])==1
        assert current['farmActivities'][0]['manual']==1
        before = page.evaluate(snapshot)
        page.click('[data-tab=farm-view]')
        page.click('#farmManagement summary')
        page.click('#farmWorldRename')
        wait_until(page,"!farmWorldBusy && p.farmIdentity?.name==='新しい名前'")
        page.click('#farmWorldCopy')
        wait_until(page,"!farmWorldBusy && p.farmArchives?.length===1")
        assert page.evaluate(snapshot)==before
        assert page.evaluate('p.worlds.farm.farmLife !== p.farmArchives[0].world.farmLife')
        page.click('#farmWorldReset')
        wait_until(page,"!farmWorldBusy && p.farmArchives.length===2")
        assert page.evaluate("p.worlds.farm.total===0 && p.farmIdentity.name==='次の周回'")
        page.select_option('#farmWorldList','original')
        wait_until(page,"!farmWorldBusy && p.farmIdentity.id==='original'")
        assert page.evaluate(snapshot)==before
        page.click('#farmRecords summary')
        page.locator('#farmDiscoveries .tile').first.wait_for()
        assert '旧版・日時不明' in page.inner_text('#farmDiscoveries')
        assert page.locator('#farmActivities .farm-log-row').count()==1
        with page.expect_download() as download:
            page.click('#farmWorldExport')
        path=download.value.path()
        payload=json.loads(path.read_text())
        assert payload['world']==current
        assert 'profiles' not in payload and 'catalog' not in payload
        page.set_input_files('#farmWorldImport',path)
        wait_until(page,'!farmWorldBusy && p.farmArchives.length===3')
        assert page.evaluate(snapshot)==before
        payload['world']['farmRecords']['entries']['farm-0']['manual']+=1
        page.set_input_files('#farmWorldImport',{'name':'bad.json','mimeType':'application/json',
            'buffer':json.dumps(payload).encode()})
        wait_until(page,"$('farmWorldStatus').textContent.includes('読み込めません')")
        assert page.evaluate('p.farmArchives.length===3')
        assert page.evaluate("""() => {
          const all = structuredClone(p);
          all.farmArchives.find(entry=>entry.world.farmActivities?.length).world.farmActivities[0].seconds=-1;
          try {validate({...data,profiles:[all]});return false} catch {return true}
        }""")
        assert page.evaluate("""() => {
          for(const id of Object.keys(TRANSFER_FIELDS))$('carry-'+id).checked=id==='worlds';
          const q=selectedProfileCopy(p,'次年度');
          return q.farmArchives.length===3 && q.farmIdentity.name==='復元農場'
            && !Object.keys(q.catalog).length && q.worlds.farm.total===51;
        }""")
        page.evaluate("""() => {window.realPersist=persist;persist=async()=>false}""")
        page.click('#farmWorldNew')
        wait_until(page,"$('farmWorldStatus').textContent.includes('元の農場')")
        assert page.evaluate("p.farmIdentity.name==='復元農場' && p.farmArchives.length===3")
        page.evaluate('persist=window.realPersist')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate(snapshot)==before
        assert page.evaluate("p.farmIdentity.name==='復元農場' && p.farmArchives.length===3")
        page.click('[data-tab=farm-view]')
        assert page.evaluate("""() => {
          const q=structuredClone(p);
          while(q.farmArchives.length<WORLD_ARCHIVE_LIMIT){
            const next=worldTransition(q,'farm','new',{id:uid(),name:'追加の農場'});
            q.worlds.farm=next.world;
            q.farmArchives=next.archives;
            q.farmIdentity=next.identity;
          }
          if(!validWorldArchives(q,'farm'))return false;
          const selected=worldTransition(q,'farm','select',{id:'original'});
          if(selected.world.total!==51)return false;
          try{worldTransition(q,'farm','copy',{id:uid(),name:'上限外'});return false}
          catch(error){return error.message.includes('50')}
        }""")
        page.click('#farmManagement summary')
        page.click('#farmWorldNew')
        wait_until(page,"!farmWorldBusy && p.worlds.farm.total===0")
        page.click('[data-tab=main]')
        page.click('#manual')
        page.click('#start')
        page.evaluate("for(const item of items('farm'))award(true,item.id)")
        page.click('#end')
        page.evaluate('persist(true)')
        assert page.evaluate("validFarmRecords(p.worlds.farm) && !!p.worlds.farm.farmTitleDates.collected")
        assert page.evaluate("p.worlds.farm.farmRecords.entries['farm-0'].first !== null")
        page.click('[data-tab=farm-view]')
        page.click('#farmNextTheme')
        assert page.input_value('#theme')=='flowers'
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS v0.8.33, farm archive, copy, round, backup, invalid data, annual transfer, failed save and reload')
