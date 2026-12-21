"""Opt-in teacher linked session, replay and failure isolation."""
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
        page.click('#routeLaunch summary')
        page.check('#testMode')
        def launch(keep=True):
            with page.expect_popup() as popup:
                page.click('#routeKeep' if keep else '#routeOpen')
            w=popup.value
            w.on('pageerror',lambda e:errors.append(str(e)))
            w.on('dialog',lambda d:d.accept())
            wait_until(w,"document.getElementById('labNote')?.textContent.includes('連携準備完了')")
            return w
        def saved(w):
            wait_until(w,"get('keeperMessage').textContent.includes('保存済み')")
        def backup(w):
            w.evaluate("get('labFiles').open=true")
            with w.expect_download() as out:
                w.click('#labSave')
            return out.value.path()
        snap='JSON.stringify([p.worlds,p.history,p.catalog])'
        before=page.evaluate(snap)
        w=launch()
        assert '新しい' in w.inner_text('#keeperMessage')
        w.check('#skyLight')
        w.select_option('#labRescue','ramp')
        w.evaluate("get('bonusSetup').open=true")
        w.select_option('#labClimate',index=2)
        w.select_option('#labMode','plain')
        page.click('#start')
        page.evaluate("""()=>{
          $('sim').value=0;
          for(let i=0;i<18;i++){run.target=1;lastTick=performance.now()-1000;tick()}
        }""")
        wait_until(w,"get('labCount').textContent.includes('18回')")
        w.click('#rounds summary')
        w.click('#archiveRound')
        assert '活動を終了' in w.inner_text('#roundNote')
        assert not w.locator('#pastRounds summary').count()
        w.click('#rounds summary')
        page.click('#end')
        wait_until(w,"get('labCount').textContent.includes('18回')")
        w.locator('#fieldCards').scroll_into_view_if_needed()
        wait_until(w,"document.querySelectorAll('#fieldCards .observed').length===2")
        saved(w)
        original=backup(w)
        count=w.inner_text('#honorSummary')
        w.close()
        assert page.evaluate(snap)==before
        original_id=page.evaluate('p.id')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('p.id')==original_id
        page.select_option('#theme','safari')
        page.evaluate("$('routeLaunch').open=true")
        page.check('#testMode')
        w=launch()
        assert '18回' in w.inner_text('#keeperMessage')
        assert w.inner_text('#honorSummary')==count
        assert w.input_value('#labMode')=='plain' and w.input_value('#labRescue')=='ramp'
        assert w.is_checked('#skyLight') and w.input_value('#labClimate')=='夜'
        assert backup(w).read_bytes()==original.read_bytes()
        w.set_input_files('#labLoad',original)
        wait_until(w,"get('labNote').textContent.includes('保護')")
        w.evaluate("""()=>{
          const real=IDBDatabase.prototype.transaction;
          IDBDatabase.prototype.transaction=function(...args){
            if(args[1]==='readwrite'){
              IDBDatabase.prototype.transaction=real;
              throw new DOMException('full','QuotaExceededError');
            }
            return real.apply(this,args)
          }
        }""")
        w.select_option('#labRescue','off')
        w.locator('#keeperRetry').wait_for()
        assert '未保存' in w.inner_text('#keeperMessage')
        w.click('#keeperRetry')
        saved(w)
        w.close()
        w=launch()
        assert w.input_value('#labRescue')=='off'
        w.close()
        w=launch(False)
        assert '　0回' in w.inner_text('#labCount') and w.is_hidden('#keeper')
        w.close()
        assert page.evaluate(snap)==before
        page.evaluate("""()=>{
          const other=defaultProfile('別の学級');data.profiles.push(other);selectProfile(other.id)
        }""")
        page.select_option('#theme','safari')
        page.check('#testMode')
        page.evaluate("$('routeLaunch').open=true")
        w=launch()
        assert '　0回' in w.inner_text('#labCount')
        w.evaluate("get('labFiles').open=true")
        w.set_input_files('#labLoad',original)
        wait_until(w,"get('labNote').textContent.includes('復元')")
        saved(w)
        assert w.inner_text('#honorSummary')==count
        w.click('#rounds summary')
        w.click('#archiveRound')
        saved(w)
        assert '　0回' in w.inner_text('#labCount')
        w.close()
        w=launch()
        w.click('#rounds summary')
        w.click('#pastRounds summary')
        assert '18回' in w.inner_text('#pastRounds')
        assert '　0回' in w.inner_text('#labCount')
        # Simulate another window committing after our read, then a damaged log.
        def change_record(operation):
            return w.evaluate("""async op=>{
              const slot=window.opener.safariTrialSlot(window);
              const db=await new Promise(resolve=>{
                const req=indexedDB.open('QuietQuest-safari-trial:'+location.pathname);
                req.onsuccess=()=>resolve(req.result);
              });
              return new Promise((resolve,reject)=>{
                const tx=db.transaction('sessions','readwrite'),store=tx.objectStore('sessions');
                const req=store.get(slot);
                req.onsuccess=()=>{
                  const value=req.result;
                  if(op==='other'){value.revision++;value.settings[1]='fixed'}
                  if(op==='damage')value.archive[0].log[0][3]=300;
                  if(op!=='read')store.put(value,slot)
                };
                tx.oncomplete=()=>{db.close();resolve(req.result)};
                tx.onabort=()=>reject(tx.error);
              })
            }""",operation)
        newer=change_record('other')
        w.select_option('#labRescue','off')
        wait_until(w,"get('keeperMessage').textContent.includes('別の画面')")
        assert change_record('read')==newer
        corrupt=change_record('damage')
        w.reload()
        wait_until(w,"document.getElementById('keeperMessage')?.textContent.includes('停止')")
        assert w.is_disabled('#labLoad') and change_record('read')==corrupt
        assert not errors,errors
        browser.close()
        print('PASS opt-in, 18 linked draws, observations, honors, retry, import guard, separate profiles')
