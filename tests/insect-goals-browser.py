"""Insect lesson acceptance with a separate projector and isolated browser profile."""
import functools
import json
import copy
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
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'],proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('BASE_URL') and os.getenv('HTTPS_PROXY') else None)
        page = browser.new_context(ignore_https_errors=True).new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.set_default_timeout(8000)
        page.add_init_script("""const originalTimer=window.setInterval;
            window.setInterval=(f,...args)=>f.name==='tick'?0:originalTimer(f,...args);""")
        page.on('pageerror',lambda e:print(e))
        url=os.getenv('BASE_URL',url)
        page.goto(url,timeout=60000)
        wait_until(page,'ready')
        page.click('#manual')
        page.select_option('#theme','insects')
        page.select_option('#mode','continue')
        page.check('#insect50')
        # Replay a legacy world without claiming dates for earlier awards.
        page.evaluate("""()=>{
          const s=InsectTrial.fresh(1),events=[];
          for(let n=1;n<=700;n++){
            s.time=n*60;InsectTrial.lessonDraw(s);
            events.push([n*60000,0,s.last.i,0]);
          }
          p.insect50={format:'QQ-insect-lesson-1',seed:1,events,ms:45000000};
          InsectClass.panel();
        }""")
        page.click('#insSummary')
        assert '日時未記録' in page.inner_text('#insProgressBody')
        assert '楽園完成' not in page.inner_text('#insSummary')
        page.click('#start')
        projector=page.context.new_page()
        projector.on('pageerror',lambda e:errors.append(str(e)))
        projector.goto(url+'?view=project',timeout=60000)
        before=page.evaluate("JSON.stringify(p.insect50)")
        assert page.locator('.insAlbumEntry').count()==7
        for n,art in enumerate('gilt-beetle astral-wing quartz-light petal-keeper xuthus genji ant-worker'.split()):
            page.select_option('#insShow',f'album-{n}')
            for tab in [page,projector]:
                wait_until(tab,f"""document.querySelector('.insAlbumScene[data-art="{art}"] img')?.naturalWidth>0""")
                assert tab.locator('.insAlbumScene img').count()==(4 if n==6 else 1)
        page.select_option('#insShow','')
        assert page.evaluate("JSON.stringify(p.insect50)")==before
        projector.close()
        for i in [0,20,6]:
            page.select_option('#insectWatch',str(i))
            page.click('#insectCheck')
        assert '楽園完成' in page.inner_text('#insSummary')
        assert page.is_hidden('#insNewRound')
        page.locator('#insProgressBody button').first.click()
        assert page.input_value('#insectWatch')=='0'
        assert '完全変態の羽化' in page.inner_text('#insEvidence')
        page.click('#end')
        wait_until(page,'!run')
        assert page.evaluate('persist(true)')
        stamp=page.evaluate('p.insect50.dates.finish')
        assert stamp and page.evaluate('!p.insect50.dates.first')
        page.reload()
        wait_until(page,'ready')
        page.select_option('#theme','insects')
        page.check('#insect50')
        page.click('#insSummary')
        with page.expect_popup() as cert:
            page.click('#insCertificate')
        paper=cert.value
        assert '楽園の守り人' in paper.inner_text('body')
        paper.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
        assert len(paper.pdf(prefer_css_page_size=True))>2000
        paper.close()
        page.evaluate('window.realPersist=persist;persist=async()=>false')
        page.click('#insNewRound')
        assert page.evaluate('!p.insectRounds&&!!p.insect50.dates.finish')
        page.evaluate("""()=>{
          window.originalRound=p.insect50;
          window.flushes=0;
          persist=async(immediate,state)=>{
            if(++flushes===1)return realPersist(immediate);
            window.pendingValid=state.profiles.find(x=>x.id===p.id).insectRounds[0]===originalRound;
            return new Promise(resolve=>window.failRound=()=>resolve(false));
          };
        }""")
        page.click('#insNewRound')
        wait_until(page,'!!window.failRound')
        assert page.evaluate('pendingValid&&p.insect50===originalRound&&!p.insectRounds&&document.body.inert')
        page.evaluate('failRound()')
        wait_until(page,'!document.body.inert')
        assert page.evaluate('flushes===2&&p.insect50===originalRound&&!p.insectRounds')
        page.evaluate('persist=window.realPersist')
        # Abort only the candidate write in this isolated browser profile.
        page.evaluate('''()=>{
          const put=IDBObjectStore.prototype.put;
          window.roundWrites=0;
          IDBObjectStore.prototype.put=function(...args){
            const result=put.apply(this,args);
            if(this.name==='state'&&args[1]==='main'&&++roundWrites===2){
              IDBObjectStore.prototype.put=put;
              this.transaction.abort();
            }
            return result;
          };
        }''')
        page.click('#insNewRound')
        wait_until(page,'roundWrites===2&&!document.body.inert')
        assert page.evaluate('p.insect50===originalRound&&!p.insectRounds')
        assert page.evaluate('''async()=>{
          const req=db.transaction('state').objectStore('state').get('main');
          const disk=await new Promise((resolve,reject)=>{
            req.onsuccess=()=>resolve(req.result);
            req.onerror=()=>reject(req.error);
          });
          const saved=disk.profiles.find(q=>q.id===p.id);
          return !saved.insectRounds&&JSON.stringify(saved.insect50)===JSON.stringify(originalRound);
        }''')
        # Hold the candidate behind a barrier in the real IndexedDB queue.
        page.evaluate("""()=>{
          if(!navigator.locks||!writable)throw Error('teacher lock required');
          persist=(immediate,state)=>{
            if(state&&state!==data){
              saveChain=saveChain.then(()=>new Promise(resolve=>window.releaseCandidate=resolve));
            }
            return realPersist(immediate,state);
          };
        }""")
        page.click('#insNewRound')
        wait_until(page,'!!window.releaseCandidate')
        page.evaluate("dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
        other=page.context.new_page()
        other.goto(url)
        wait_until(other,'ready')
        assert not other.evaluate('writable'), 'second teacher acquired lock before candidate was saved'
        assert not page.evaluate('persist(true)'), 'departed teacher still accepts writes'
        page.evaluate('releaseCandidate()')
        wait_until(page,'p.insectRounds?.length===1&&!document.querySelector("#insNewRound").disabled')
        other.reload()
        wait_until(other,'ready')
        assert other.evaluate('writable&&p.insectRounds?.length===1')
        other.close()
        # A cached teacher page must reacquire its lock and read current data.
        with page.expect_navigation():
            page.evaluate("dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
        wait_until(page,'ready')
        assert page.evaluate('writable')
        page.select_option('#theme','insects')
        page.check('#insect50')
        page.click('#insSummary')
        assert page.evaluate('p.insect50.events.length===0')
        page.select_option('#insRound','0')
        assert '楽園完成' in page.inner_text('#insSummary')
        assert 'モンシロチョウ' in page.inner_text('#insProgressBody')
        assert page.evaluate('p.insectRounds[0].dates.finish')==stamp
        assert page.evaluate('validate(structuredClone(data));true')
        page.evaluate('''()=>{
          p.insect50={...p.insectRounds[0],events:p.insectRounds[0].events.slice(0,700),dates:{},startAt:0};
          InsectClass.panel();
        }''')
        page.select_option('#insRound','')
        assert '自動再訪' in page.inner_text('#insProgressBody')
        page.locator('#insProgressBody button').first.click()
        assert '自動再訪' in page.inner_text('#insEvidence')
        # A second completed round and a fresh active world.
        page.evaluate("p.insect50=structuredClone(p.insectRounds[0]);InsectClass.panel()")
        page.click('#insNewRound')
        wait_until(page,'p.insectRounds.length===2&&!document.querySelector("#insNewRound").disabled')
        page.select_option('#insRound','1')
        with page.expect_download() as dl:
            page.evaluate("document.getElementById('backup').click()")
        backup=json.loads(dl.value.path().read_text())
        def restore(payload):
            page.set_input_files('#restore',dict(name='world.json',mimeType='application/json',
                                                  buffer=json.dumps(payload).encode()))
            wait_until(page,"!document.getElementById('restore').value&&!document.body.inert")
            return page.inner_text('#alert')
        page.evaluate("p.name='復元前';lastFinal=null")
        before=page.evaluate('JSON.stringify(data)')
        for kind in ['broken','incomplete','trash']:
            bad=copy.deepcopy(backup)
            profile=next(x for x in bad['profiles'] if x['id']==bad['active'])
            if kind=='incomplete':
                profile['insectRounds'][1]=profile['insect50']
            else:
                profile['insectRounds'][1]['events'][0][2]=99
            if kind=='trash':
                bad['trash']=[dict(date='2027-01-01',profile=dict(profile,id='deleted'))]
                del profile['insectRounds']
            assert '復元できません' in restore(bad)
            assert page.evaluate('JSON.stringify(data)')==before
        for failure in ['persist=async()=>false',
                        'selectProfile=id=>{selectProfile=window.realSelect;throw Error("画面切替失敗")}']:
            page.evaluate('window.realPersist=persist;window.realSelect=selectProfile;'+failure+';true')
            assert '復元できません' in restore(backup)
            page.evaluate('persist=window.realPersist;true')
            assert page.evaluate('JSON.stringify(data)')==before
        page.select_option('#theme','insects')
        page.check('#insect50')
        page.select_option('#insRound','1')
        assert '復元しました' in restore(backup)
        page.select_option('#theme','insects')
        page.check('#insect50')
        assert page.input_value('#insRound')==''
        page.reload()
        wait_until(page,'ready')
        saved=next(x for x in backup['profiles'] if x['id']==backup['active'])
        for key in ['insect50','insectRounds','worlds','catalog','name']:
            assert page.evaluate('key=>p[key]',key)==saved[key],key
        print('PASS two rounds, full backup, corruption, trash, rollback and reload')
        assert not errors,errors
        browser.close()
print('PASS legacy, four goals, notebook, title dates, certificate PDF, failed save, archive and reload')
