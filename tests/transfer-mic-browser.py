"""Synthetic microphone lifecycle and world transfer tests. No microphone permission requested."""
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
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'],proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('BASE_URL') and os.getenv('HTTPS_PROXY') else None)
        page = browser.new_context(ignore_https_errors=True).new_page()
        import json
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept('次年度') if d.type=='prompt' else d.accept())
        page.goto(os.getenv('BASE_URL',url),timeout=60000)
        wait_until(page,'ready')
        page.evaluate("""async ()=>{
          const check=(v,msg)=>{if(!v)throw Error(msg)};
          const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
          let permission,resume,connected=0,closed=0;
          Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:()=>permission.promise}});
          window.AudioContext=class{
            resume(){return resume.promise}
            close(){closed++;return Promise.resolve()}
            createAnalyser(){return {getFloatTimeDomainData:b=>b.fill(0)}}
            createMediaStreamSource(){return {connect(){connected++}}}
          };
          function fake(){
            const track=new EventTarget();
            track.stop=()=>track.stops++;
            track.stops=0;
            return {track,getTracks:()=>[track],getAudioTracks:()=>[track]}
          }
          permission=deferred();
          const old=startMic(),late=fake();
          $('manual').click();
          permission.resolve(late);await old;
          check(source==='manual'&&late.track.stops===1&&!micPending&&!stream,'late success');
          const denied=permission=deferred(),obsolete=startMic();
          stopMic();
          permission=deferred();resume=deferred();
          const pending=startMic(),first=fake();
          denied.reject(Error('old'));await obsolete;
          check(micPending&&$('mic').disabled,'stale rejection');
          permission.resolve(first);await Promise.resolve();
          const previous=resume;
          stopMic();
          check(first.track.stops===1&&closed===1,'resume cleanup');
          permission=deferred();resume=deferred();
          const current=startMic(),second=fake();
          permission.resolve(second);resume.resolve();await current;
          previous.resolve();await pending;
          check(stream===second&&source==='mic'&&connected===1&&!micPending,'stale resume');
          second.track.dispatchEvent(new Event('ended'));
          check(!stream&&!ctx&&!analyser&&!samples&&source==='none'&&closed===2,'disconnected');
          permission=deferred();
          const failure=startMic();permission.reject(Error('denied'));await failure;
          check(!micPending&&!$('mic').disabled&&$('alert').textContent.includes('denied'),'retry');
        }""")
        print('PASS MIC-02 synthetic late permission, stale error, delayed resume, track end and retry',flush=True)
        expected=page.evaluate("""()=>{
          const s=InsectTrial.fresh(1),events=[];
          for(let n=1;n<=700;n++){
            s.time=n*60;InsectTrial.lessonDraw(s);
            events.push([n*60000,0,s.last.i,0]);
          }
          p.insectRounds=[{format:'QQ-insect-lesson-1',seed:1,events,ms:42000000,startAt:0}];
          p.insect50={format:'QQ-insect-lesson-1',seed:1,events:events.slice(0,5),ms:300000};
          p.worlds.aquarium=makeWorld();
          p.aquariumIdentity={id:'active',name:'現在'};
          p.aquariumArchives=[{id:'older',name:'保管',world:makeWorld()}];
          const fields=['aquariumIdentity','aquariumArchives','insect50','insectRounds'];
          const groups=['catalog','worlds','avatars','history','settings'];
          for(let mask=0;mask<32;mask++){
            groups.forEach((k,j)=>$('carry-'+k).checked=!!(mask&(1<<j)));
            const q=selectedProfileCopy(p,'trial');
            validate({schema:1,active:q.id,profiles:[q],rarity:[...DEFAULT_R]});
            for(const k of fields){
              if(Object.hasOwn(q,k)!==!!(mask&2)||((mask&2)&&(q[k]===p[k]||JSON.stringify(q[k])!==JSON.stringify(p[k]))))throw Error(mask+' '+k);
            }
          }
          groups.forEach(k=>$('carry-'+k).checked=k==='worlds');
          return Object.fromEntries(fields.map(k=>[k,p[k]]));
        }""")
        def check():
            for field,value in expected.items():
                assert page.evaluate('k=>p[k]',field)==value,field
        page.evaluate("$('carryYear').click()")
        wait_until(page,"p.name==='次年度'")
        check()
        with page.expect_download() as dl:
            page.evaluate("$('partExport').click()")
        item=json.loads(dl.value.path().read_text())
        for k,v in expected.items():
            assert item['profile'][k]==v
        old=page.evaluate('p.id')
        page.set_input_files('#partImport',dl.value.path())
        wait_until(page,f'p.id!=={json.dumps(old)}')
        check()
        assert page.evaluate('persist(true)')
        page.reload()
        wait_until(page,'ready')
        check()
        assert not errors,errors
        browser.close()
print('PASS SAVE-01/02 32 combinations, carry, partial export/import, reload')
