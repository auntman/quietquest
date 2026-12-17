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
    for focus in ['brook','nuthatch','spirits','wagtail']:
        page.goto(base+'/?view=demo&theme=forest&focus='+focus)
        view=page.locator('#demoPreview')
        view.locator('.forest-action:not([data-play=yes])').first.wait_for(state='detached')
        print(focus,view.locator('[data-id]').evaluate_all('ns=>ns.map(n=>[n.dataset.id,n.dataset.play])'),errors)
        page.click('#demoStart')
        page.click('#demoStart')
        view.evaluate("n=>n.getAnimations({subtree:true}).forEach(a=>a.currentTime=5900)")
        def seek(ms):
            view.evaluate("(n,t)=>n.getAnimations({subtree:true}).forEach(a=>a.currentTime=t)",ms)
        def state(selector):
            return view.locator(selector).first.evaluate("n=>getComputedStyle(n).transform")
        assert view.locator('.forest-art img').evaluate_all('async ns=>{await Promise.all(ns.map(n=>n.decode()));return ns.length>0}')
        if focus in ['brook','wagtail']:
            tail='.wag-tail'
            assert view.locator(tail).evaluate('n=>n.getAnimations()[0].playState')=='paused'
            seek(0)
            rest=state(tail)
            seek(2240)
            assert state(tail)!=rest
            seek(5600)
            assert (view.locator('[data-encounter=wag-rest] .home').evaluate('n=>n.getBoundingClientRect().top<n.parentElement.getBoundingClientRect().top'))==(focus=='brook')
            if focus=='brook':
                assert view.locator('[data-encounter=dip] .home').evaluate('n=>getComputedStyle(n).opacity')=='0'
        if focus=='nuthatch':
            seek(0)
            start=view.locator('.home img').first.bounding_box()
            seek(11000)
            assert view.locator('.home img').first.bounding_box()['y']>start['y']+50
        if focus=='spirits':
            assert view.locator('[data-id=forest-45]').evaluate('n=>n.getAnimations().some(a=>a.animationName==="moon-arrival")')
        seek(2240 if focus=='brook' else 5900)
        if os.getenv('FOREST_REVIEW'):
            view.screenshot(path='/tmp/'+focus+'83.png')
        if focus in ['brook','spirits']:
            result=view.evaluate("""root=>{
              const original=renderProjection;
              let sample;
              try{
                renderProjection=(r,s)=>{if(r===root)sample=s;return original(r,s)};
                $('demoForestQuality').dispatchEvent(new Event('change'));
              }finally{renderProjection=original}
              if(!sample)throw Error('missing demo state');
              const stats=()=>[root.querySelectorAll('*').length,root.getAnimations({subtree:true}).length];
              const start=stats(),first=root.querySelector('.forest-art');
              for(let i=0;i<1800;i++)original(root,sample);
              const finish=stats(),stable=first===root.querySelector('.forest-art');
              original(root,{...sample,effect:'off'});
              const off=root.querySelectorAll('.forest-aura,[data-arrive]').length;
              original(root,sample);
              return {start,finish,stable,off}
            }""")
            print(focus,result)
            assert result['stable'] and result['start']==result['finish'] and result['off']==0
        page.emulate_media(reduced_motion='reduce')
        assert view.locator('.forest-action,.forest-aura').evaluate_all('ns=>ns.every(n=>!n.getAnimations({subtree:true}).length)')
        page.emulate_media(reduced_motion='no-preference')
        for quality in ['light','still']:
            page.select_option('#demoForestQuality',quality)
            assert not view.locator('.wag-tail,.forest-aura').count()
    page.goto(base)
    for _ in range(200):
        if page.evaluate('ready'):
            break
        page.wait_for_timeout(40)
    else:
        raise AssertionError('app did not initialize')
    page.evaluate("""()=>{
      const w=makeWorld();forestEnsure(w);
      w.total=250;w.seen=['forest-28','forest-30','forest-38'];
      p.worlds.forest=w;
    }""")
    page.click('[data-tab=viewing]')
    before=page.evaluate("JSON.stringify(savedForest())")
    for area,file in [('sky','descend'),('stream','wag')]:
        page.select_option('#viewArea',area)
        page.locator('#viewPreview .home img[src$="'+file+'.webp"]').first.wait_for()
        with page.expect_download() as png:
            page.click('#viewSaveImage')
        assert png.value.path().read_bytes().startswith(b'\x89PNG')
        if os.getenv('FOREST_REVIEW'):
            png.value.save_as('/tmp/'+area+'83.png')
    assert before==page.evaluate("JSON.stringify(savedForest())")
    # Deliberately crowd a mature stream bank and sky forest. Check coordinates only.
    assert page.evaluate("""()=>{
      for(const [area,ids] of [['stream',[28,30,27,29,23,24,25,26,31,32,28,30]],['sky',[38,33,34,35,36,37,39,40,41,42,38,37]]]){
        const objects=ids.map((id,i)=>({id:'forest-'+id,serial:'dense-'+i,x:30,y:78}));
        const before=JSON.stringify(objects);
        for(const camera of ['far','middle','near','zoom']){
          const env={level:3,quality:'standard',day:'day',camera};
          const poses=forestActionPlan(objects,area,env);
          const river=area==='stream'?streamPlan(objects,env):[];
          const layout=forestSpacing(objects,poses,river,env);
          if(layout.length!==12||JSON.stringify(objects)!==before)return false;
          if(!layout.every((o,i)=>poses[i]||river[i]||(o.x>=9&&o.x<=91&&forestHeight(o)>=56&&forestHeight(o)<=92)))return false;
          // Dedicated tracks use their own anchors, leaving saved object coordinates intact.
          const rendered=layout.map((o,i)=>poses[i]?.home[0]??river[i]?.x??o.x);
          if(rendered.some(x=>!Number.isFinite(x)||x<0||x>100)||new Set(rendered).size<5)return false;
          if(area==='sky'&&new Set(poses.filter(Boolean).map(p=>p.home[0])).size!==9)return false;
        }
      }
      return true;
    }""")
    assert page.evaluate("""()=>{
      const near=[{id:'forest-0',x:11,y:86}];
      return forestFernWidth(near,[],[])<forestFernWidth([],[],[])&&near[0].x===11;
    }""")
    assert not errors,errors
    browser.close()
server.shutdown()
