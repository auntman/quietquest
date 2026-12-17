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
    def wait_for(predicate):
        for _ in range(240):
            if page.evaluate(predicate):
                return
            page.wait_for_timeout(50)
        raise AssertionError((predicate,errors))
    page.goto(base)
    wait_for('ready')
    page.set_viewport_size({'width':1366,'height':768})
    page.click('#manual')
    page.evaluate("""()=>{
      for(const [id,value] of Object.entries({forestVisit:'beginning',forestDay:'inherit',
         daylight:'day',forestWeather:'sun',motion:'natural',forestQuality:'standard',sim:'5'}))$(id).value=value;
    }""")
    page.click('#start')
    page.evaluate("""()=>{
      run.target=1000;
      for(const id of ['forest-10','forest-11','forest-0'])award(true,id);
      run.discovery=null;draw(true);
    }""")
    with page.expect_popup() as window:
        page.click('#openProject')
    screen=window.value
    screen.on('pageerror',lambda e:errors.append(str(e)))
    roots=[page.locator('#preview .objects'),screen.locator('#projectRoot .objects')]
    for root in roots:
        root.locator('[data-id="forest-11"][data-play=yes]').wait_for()
        root.locator('[data-id="forest-10"][data-play=yes]').wait_for()
        root.evaluate("""r=>{
          const n=r.querySelector('[data-id="forest-11"]'),a=n.querySelector('.lark-up').getAnimations()[0];
          a.currentTime=6200;
          window.prior={n,a,t:a.currentTime,removed:[]};
          new MutationObserver(ms=>ms.forEach(m=>m.removedNodes.forEach(v=>prior.removed.push(v)))).observe(r,{childList:true});
        }""")
    page.evaluate("""()=>{
      const original=choose;
      try{
        choose=()=>items('forest').find(a=>a.id==='forest-9');
        run.progress=run.target-.05;lastTick=performance.now()-200;tick();draw(true);
      }finally{choose=original}
    }""")
    assert page.evaluate('run.auto===1&&run.progress<2')
    for root in roots:
        root.locator('[data-id="forest-9"]').wait_for()
        assert root.evaluate("""r=>r.contains(prior.n)&&!prior.removed.includes(prior.n)&&
          prior.n.querySelector('.lark-up').getAnimations()[0]===prior.a&&prior.a.currentTime>prior.t"""),'flight restarted at award'
    page.evaluate("run.discovery=null;run.world.forestLife.clock=61;draw(true)")
    page.wait_for_timeout(350)
    for root in roots:
        assert root.evaluate('r=>r.contains(prior.n)&&prior.a.currentTime>prior.t')
    for root in roots:
        assert root.evaluate("""r=>{
          const bird=r.querySelector('[data-id="forest-11"]');
          const positions=[26,39,45.5,47,54,61].map(p=>{
            const tracks=[...bird.querySelectorAll('.lark-up,.lark-down')];
            for(const track of tracks){
              const a=track.getAnimations()[0];a.pause();a.currentTime=p*160;
            }
            const x=tracks[0].firstChild.getBoundingClientRect().x;
            if(!tracks.every(t=>Math.abs(parseFloat(getComputedStyle(t).scale))===1 &&
               parseFloat(getComputedStyle(t).scale)===(p<46?1:-1)))throw Error('heading '+p);
            return x;
          });
          const [a,b,c,d,e,f]=positions;
          return a<b&&b<c&&d>e&&e>f;
        }""")
    for root in roots:
        bird=root.locator('[data-id="forest-10"]')
        states=bird.evaluate("""n=>{
          const home=n.querySelector('.home');
          return [12,13.5,15,16.5,18,30,44.5,58,61,76].map(t=>{
            for(const a of home.getAnimations({subtree:true})){a.pause();a.currentTime=t*160}
            const track=getComputedStyle(home);
            const dx=parseFloat(track.translate)*home.offsetWidth/100;
            const sign=parseFloat(track.scale);
            const feet=[...home.querySelectorAll('.pheasant-foot')].map(im=>{
              const style=getComputedStyle(im),matrix=new DOMMatrix(style.transform);
              return [dx+sign*matrix.c*parseFloat(style.height)*.19,matrix.d];
            });
            return [dx,sign,...feet];
          })
        }""")
        assert all(abs(s[1])==1 for s in states)
        assert states[1][2][1]==1 and states[1][3][1]<.85
        assert states[3][3][1]==1 and states[3][2][1]<.85
        assert states[0][0]>states[2][0]>states[5][0] and states[7][0]<states[8][0]<states[9][0]
        for start,stop,foot in [(0,2,2),(2,4,3),(7,8,2)]:
            assert abs(states[start][foot][0]-states[stop][foot][0])<1,states
        if os.getenv('FOREST_REVIEW') and root==roots[0]:
            for step in (12,13.5,15,16.5,18,61):
                bird.evaluate('(n,t)=>n.getAnimations({subtree:true}).forEach(a=>a.currentTime=t*160)',step)
                bird.screenshot(path=f'/tmp/walk-{step}.png')
    page.emulate_media(reduced_motion='reduce')
    assert roots[0].locator('.pheasant-foot:visible').count()==0
    assert roots[0].locator('.pheasant-body:visible').count()==1
    page.emulate_media(reduced_motion='no-preference')
    page.click('#end')
    assert not errors,errors
    browser.close()
server.shutdown()
