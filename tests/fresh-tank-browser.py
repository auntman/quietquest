"""Check aquarium scenes, cards and discovery filtering."""
import functools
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
        page = browser.new_context().new_page()
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.set_default_timeout(8000)
        page.goto(url)
        page.on('dialog',lambda d:d.accept())
        page.click('#manual')
        page.select_option('#theme','aquarium')
        page.select_option('#mode','continue')
        page.locator('#aquariumReview').evaluate("e=>e.open=true")
        page.check('#freshTank')
        page.select_option('#freshRescue','fixed')
        proj=page.context.new_page()
        proj.on('pageerror',lambda e:errors.append(str(e)))
        proj.goto(url+'?view=project')
        page.click('#start')
        assert page.evaluate("document.getElementById('tankZone').options[2].disabled")
        page.select_option('#specific','medaka')
        page.click('#specificGo')
        assert page.evaluate("""()=>{
          for(const id of ['oikawa','kawamutsu','tamoroko','dojo','ayu'])award(true,id);
          if(run.world.freshTank1.miss!==0)return false;
          draw(true);
          return run.freshTank && run.world.total===0 && !run.world.seen.length;
        }""")
        for tab in [page,proj]:
            tab.wait_for_selector('.freshViewport',timeout=15000)
            wait_until(tab,"document.querySelector('.freshViewport').contentDocument?.defaultView?.eval('typeof applyTank===typeof Object && tank?.levels.ayu===2')")
        page.evaluate("""()=>{
          FreshTank.grow(run,1799);
          run.paused=true; FreshTank.grow(run,60);draw(true)
        }""")
        assert page.evaluate('run.world.freshTank1.rows.medaka.steps.length')==1
        page.evaluate("run.paused=false;FreshTank.grow(run,1);draw(true)")
        for tab in [page,proj]:
            wait_until(tab,"document.querySelector('.freshViewport').contentDocument?.defaultView?.eval('tank.levels.medaka===1')")
        page.click('#feedTank')
        wait_until(proj,"document.querySelector('.freshViewport').contentDocument?.defaultView?.eval('tank.meal===1')")
        page.click('#feedTank')
        assert page.evaluate('run.feedNumber===1')
        assert page.evaluate('''()=>{
          run.fedAt=-Infinity;
          run.feedElapsed=299;
          FreshTank.grow(run,1);
          return run.feedNumber===2 && run.world.total===0;
        }''')
        page.evaluate("FreshTank.grow(run,3600);{const rng=Math.random;try{Math.random=()=>0;award(false)}finally{Math.random=rng}}draw(true)")
        wait_until(proj,"document.querySelector('.freshViewport').contentDocument?.defaultView?.eval('tank.levels.dojo===2')")
        assert page.evaluate("""()=>{
          const t=run.world.freshTank1;
          return FreshTank.pick({...t,miss:20},'fixed',()=>0)==='ayu' &&
            FreshTank.pick({...t,miss:20},'off',()=>0)==='medaka' &&
            FreshTank.pick({...t,miss:20},'gradual',()=>0)==='ayu' &&
            Object.values(t.rows).every(r=>r.steps.length===3||r===t.rows.ayu)
        }""")
        wait_until(proj,"document.querySelector('#projectRoot .pcount').textContent.includes('7回')")
        assert page.evaluate('run.world.total===0 && !run.world.freshLesson1')
        assert page.evaluate('''()=>{
          const bad=structuredClone(data);
          bad.profiles[0].worlds.aquarium.freshTank1.rows.medaka.age=-1;
          try{validate(bad);return false}catch{return true}
        }''')
        assert page.evaluate("""()=>{
          const rows=run.world.freshTank1.rows;
          if(FreshTank.progress(rows).rank!==1)return false;
          return [[2,1,2],[5,2,2],[5,3,3],[9,4,4],[13,4,4],[13,5,5]].every(([n,k,v])=>{
            const sample=Object.fromEntries(Object.keys(rows).slice(0,k).map((id,i)=>[id,{auto:i?1:n-k+1}]));
            return FreshTank.progress(sample).rank===v;
          })
        }""")
        page.evaluate("""()=>{
          Object.values(run.world.freshTank1.rows).forEach(r=>r.auto=3);
          draw(true)
        }""")
        wait_until(proj,"document.querySelector('.freshViewport').contentDocument.querySelector('#bubbles').style.display===''")
        assert proj.evaluate("document.querySelector('.freshViewport').contentDocument.querySelector('#adult').getAttribute('href').includes('medaka-adult.webp')")
        proj.screenshot(path="/tmp/projection.png")
        page.evaluate("Object.values(run.world.freshTank1.rows).forEach(r=>r.auto=2);FreshTank.show(run.world.freshTank1)")
        check="document.querySelector('.freshViewport')?.contentWindow?.applyTank && document.querySelector('.freshViewport').contentWindow.eval('tank?.levels."
        page.select_option('#tankZone','tetra')
        page.select_option('#specific','neon')
        page.click('#specificGo')
        wait_until(proj,check+"neon===0')")
        assert page.evaluate("FreshTank.feed(run,false).includes('育つ')")
        assert page.evaluate('''()=>{
          const r=structuredClone(run.world.tropical1.neon);
          delete r.fromEgg;
          const old={zone:'tetra',world:{tropical1:{neon:r},freshTank1:{}}};
          FreshTank.checkTropical(old.world.tropical1);
          FreshTank.grow(old,90);
          return FreshTank.frame(old,false,true).levels.neon===2&&r.steps.length===1;
        }''')
        for n,sec in [(1,1800),(2,3600)]:
            page.evaluate(f'FreshTank.grow(run,{sec});draw(true)')
            for tab in (page,proj):
                wait_until(tab,check+f"neon==={n}')")
        assert page.evaluate("FreshTank.feed(run,false).includes('待って')")
        page.evaluate('run.fedAt-=13000')
        assert page.evaluate("FreshTank.feed(run,false).includes('あげました')")
        page.select_option('#tankZone','guppy')
        page.evaluate("award(false);draw(true)")
        for n,seconds in enumerate([0,1800,3600],1):
            page.evaluate(f"FreshTank.grow(run,{seconds});draw(true)")
            for view in (page,proj):
                wait_until(view,check+f"guppy==={n} && !tank.levels.neon')")
                kinds=view.locator('.freshViewport').content_frame.locator('#river > g:not([style*=none])').evaluate_all('els=>els.map(e=>e.dataset.kind)')
                assert set(kinds)==[{'guppy-fry'},{'guppy-young'},{'guppy-male','guppy-female'}][n-1],kinds
        page.select_option('#tankZone','cory')
        page.click('#specificGo')
        for n,sec in enumerate([0,1800,3600]):
            page.evaluate(f'FreshTank.grow(run,{sec});draw(true)')
            for view in (page,proj):
                wait_until(view,check+f"cory==={n} && !tank.levels.guppy')")
                kinds=view.locator('.freshViewport').content_frame.locator('#river > g:not([style*=none])').evaluate_all('els=>els.map(e=>e.dataset.kind)')
                assert set(kinds)==({'cory'} if n else set()),kinds
        page.select_option('#tankZone','angel')
        page.evaluate("award(false);draw(true)")
        for n,sec in enumerate([0,1800,3600]):
            page.evaluate(f'FreshTank.grow(run,{sec});draw(true)')
            for view in (page,proj):
                wait_until(view,check+f"angel==={n} && !tank.levels.cory')")
                kinds=view.locator('.freshViewport').content_frame.locator('#river > g:not([style*=none])').evaluate_all('els=>els.map(e=>e.dataset.kind)')
                assert set(kinds)==({'angel'} if n else set()),kinds
        page.select_option('#tankZone','betta')
        page.click('#specificGo')
        page.evaluate("award(false);FreshTank.grow(run,5400);draw(true)")
        for view in (page,proj):
            wait_until(view,check+"betta===2 && !tank.levels.angel')")
            kinds=view.locator('.freshViewport').content_frame.locator('#river > g:not([style*=none])').evaluate_all('els=>els.map(e=>e.dataset.kind)')
            assert kinds==['betta']
        page.select_option('#tankZone','tour')
        assert page.locator('#specific option').count()==10
        assert page.evaluate('''()=>{
          const pick=(miss,mode,a,b,rows={})=>{
            const nums=[a,b];return FreshTank.drawTropical(rows,miss,mode,()=>nums.shift())
          };
          return pick(20,'off',0,0)==='neon' && pick(20,'fixed',0,0)==='honey' &&
            pick(20,'gradual',.75,0)==='discus' && pick(10,'gradual',.4,0)==='honey' &&
            pick(0,'off',.55,0)==='angel' && pick(0,'off',.80,.6)==='glass' &&
            pick(0,'off',.95,0)==='discus' && pick(0,'off',0,.08,{neon:{}})==='cardinal';
        }''')
        page.evaluate('run.world.freshTank1.miss=20')
        for id,n in [('pristella',0),('honey',2),('glass',1),('discus',2)]:
            page.select_option('#specific',id)
            page.click('#specificGo')
            for view in (page,proj):
                wait_until(view,check+f"{id}==={n}')")
        assert page.evaluate('run.world.freshTank1.miss')==20
        page.evaluate('FreshTank.grow(run,1800)')
        assert page.evaluate('run.world.tropical1.pristella.steps.length')==2
        page.evaluate('FreshTank.grow(run,3600)')
        assert page.evaluate('run.world.tropical1.glass.steps.length')==2
        page.evaluate("award(false);draw(true)")
        assert page.evaluate("run.world.freshTank1.miss===0 && ['honey','glass','discus'].includes(run.latestFish)")
        assert page.evaluate('''()=>{
          const w=run.world,t=w.tropical1;
          t.pristella.auto+=27-FreshTank.summary(w).total;
          FreshTank.show(w.freshTank1,t,w);
          return document.querySelector('option[value=reef][disabled]')!==null && FreshTank.summary(w).total===27
        }''')
        page.select_option('#specific','pristella')
        page.click('#specificGo')
        assert page.evaluate('FreshTank.summary(run.world).total')==27
        page.evaluate("award(false);draw(true)")
        assert page.evaluate("FreshTank.summary(run.world).total===28 && !!run.world.tankDates1.unlock28")
        for view in (page,proj):
            wait_until(view,"document.querySelector('.freshViewport')?.contentDocument?.querySelector('#pond')?.dataset.tier==='5'")
        page.select_option('#tankZone','reef')
        page.select_option('#specific','AQ21')
        page.click('#specificGo')
        assert page.evaluate('FreshTank.summary(run.world).total')==28
        for view in (page,proj):
            wait_until(view,"document.querySelector('.freshViewport')?.contentDocument?.querySelector('#view')?.getAttribute('aria-label')==='カクレクマノミ'")
        assert page.evaluate("!run.world.reefDecor1")
        page.evaluate("Reef.bonus(run.world,()=>0);Reef.bonus(run.world,()=>0);for(let i=0;i<13;i++)award(false);draw(true)")
        page.check('#reefMirror1')
        page.check('#reefBare1')
        for view in (page,proj):
            wait_until(view,"document.querySelector('.freshViewport')?.contentDocument?.querySelector('#view')?.dataset.layout==='true,false,true'")

        assert page.evaluate("FreshTank.summary(run.world).total===41 && !!run.world.tankDates1.reef2")
        page.locator('.reefInspect:not([data-specimen])').first.click()
        wait_until(proj,"document.querySelector('.freshViewport')?.contentDocument?.querySelector('#view')?.getAttribute('aria-label')==='カクレクマノミ'")
        assert page.evaluate("FreshTank.summary(run.world).total===41")
        stage="document.querySelector('.freshViewport')?.contentDocument?.querySelector('#view')?.dataset.stage"
        for view in (page,proj):
            wait_until(view,stage+"==='young'")
        page.evaluate('''()=>{
          for(const id of Reef.ids.slice(0,5)){
            if(!run.world.reef1[id])award(true,id);
            run.world.reef1[id].auto=3;
          }
          run.lastReef='AQ21';
          FreshTank.grow(run,60);draw(true)
        }''')
        assert page.evaluate('!!run.world.reef1.AQ21.pairAt')
        page.evaluate('FreshTank.grow(run,5340);draw(true)')
        for view in (page,proj):
            wait_until(view,stage+"==='adult'")
        assert page.evaluate('!!run.world.reef1.AQ21.grownAt')
        page.evaluate('''()=>{
          for(const row of Object.values(run.world.reef1)){row.auto=0;row.manual=1}
          run.world.reef1.AQ21.auto=18;
          award(false);draw(true);
        }''')
        assert page.evaluate("FreshTank.summary(run.world).total===47 && document.querySelector('option[value=ocean]').disabled")
        page.evaluate('award(false);draw(true)')
        assert page.evaluate('!!run.world.tankDates1.unlock48')
        page.select_option('#tankZone','ocean')
        scene="document.querySelector('.freshViewport')?.contentDocument?.querySelector('#view')?.dataset"
        for id in ('AQ37','AQ38','AQ40','AQ36'):
            page.select_option('#specific',id)
            page.click('#specificGo')
            for view in (page,proj):
                wait_until(view,scene+"?.id==='"+id+"'")
        for view in (page,proj):
            wait_until(view,scene+"?.stage==='egg'")
        assert page.evaluate('''()=>{
          const before=run.world.ocean1.AQ36.age;
          run.paused=true;FreshTank.grow(run,5400);run.paused=false;
          return Number.isFinite(before)&&run.world.ocean1.AQ36.age===before;
        }''')
        page.evaluate('FreshTank.grow(run,1800);draw(true)')
        for view in (page,proj):
            wait_until(view,scene+"?.stage==='young'")
        assert page.evaluate("Ocean.phase('AQ40',run.world.ocean1.AQ40)==='young'")
        page.evaluate('FreshTank.grow(run,3600);draw(true)')
        for view in (page,proj):
            wait_until(view,scene+"?.stage==='adult'")
        assert page.evaluate('!!run.world.ocean1.AQ40.grownAt && !!run.world.ocean1.AQ36.hatchedAt')
        for id in ['AQ36','AQ37','AQ40']:
            page.click('[data-observe="'+id+'"]')
        assert page.evaluate('Object.keys(run.world.oceanDecor1).length===1')
        page.evaluate('Ocean.bonus(run.world,()=>0);Ocean.bonus(run.world,()=>0);FreshTank.show(run.world.freshTank1,run.world.tropical1,run.world)')
        page.check('#oceanRight1')
        page.select_option('#oceanLight1','AE28')
        for view in (page,proj):
            wait_until(view,scene+"?.light==='AE28' && "+scene+"?.right==='true'")
        assert page.evaluate('FreshTank.summary(run.world).total===48')
        page.evaluate('''()=>{
          for(let i=0;i<23;i++)award(false);
          for(const id of Ocean.ids.slice(0,5)){
            if(!run.world.ocean1[id]?.auto){
              const donor=Object.values(run.world.ocean1).find(r=>r.auto>=2);
              donor.auto--;
              if(!run.world.ocean1[id])award(true,id);
              run.world.ocean1[id].auto++;
            }
          }
          draw(true)
        }''')
        assert page.evaluate('!!run.world.tankDates1.ocean5')
        page.locator('.oceanInspect').first.click()
        for view in (page,proj):
            wait_until(view,scene+"?.id==='AQ37' && "+scene+"?.rank==='5'")
        assert page.evaluate("FreshTank.summary(run.world).total===71 && document.querySelector('option[value=jelly]').disabled")
        page.evaluate('award(false);draw(true)')
        assert page.evaluate('!!run.world.tankDates1.unlock72')
        ocean=page.evaluate('run.world.ocean1')
        page.select_option('#tankZone','jelly')
        page.select_option('#specific','AQ44')
        page.click('#specificGo')
        for view in (page,proj):
            wait_until(view,scene+"?.id==='AQ44'")
        assert page.evaluate('FreshTank.summary(run.world).total===72')
        page.evaluate("for(let i=0;i<100 && FreshTank.summary(run.world).jelly.rank<5;i++)award(false);draw(true)")
        assert page.evaluate('!!run.world.tankDates1.jelly5')
        page.locator('.jellyInspect').first.click()
        for view in (page,proj):
            wait_until(view,scene+"?.id==='AQ44' && "+scene+"?.rank==='5'")
        for id in ['AQ41','AQ42','AQ43']:
            page.select_option('#specific',id)
            page.click('#specificGo')
            page.click('[data-observe="'+id+'"]')
        assert page.evaluate("!!Object.keys(run.world.jellyDecor1).length")
        page.evaluate("for(let i=0;i<3;i++)Jelly.bonus(run.world,()=>0);FreshTank.show(run.world.freshTank1,run.world.tropical1,run.world)")
        page.select_option('#jellyFlow1','slow')
        page.select_option('#jellyBackdrop1','AE32')
        page.check('#jellyNoSoft1')
        beforeMap=page.evaluate('FreshTank.summary(run.world).total')
        for life in ['polyp','strobila','ephyra','adult']:
            page.select_option('#moonPhase',life)
            for view in (page,proj):
                wait_until(view,scene+"?.life==='"+life+"' && "+scene+"?.flow==='slow' && "+scene+"?.backdrop==='AE32'")
        page.click('#tankCount')
        for i in range(5):
            page.locator('#tankAtlas nav button').nth(i).click()
            assert page.locator('#tankAtlas article').count()==10
        page.select_option('#tankAtlas select','1')
        assert page.locator('#tankAtlas article a').count()==page.evaluate('Object.keys(run.world.jelly1).length')
        assert page.evaluate("run.zone==='jelly' && FreshTank.summary(run.world).total") == beforeMap
        jelly=page.evaluate('run.world.jelly1')
        page.select_option('#tankZone','fresh')
        wait_until(proj,check+"medaka>0')")
        for id in ['kinbuna','aburahaya','shima','tenaga']:
            page.select_option('#specific',id)
            page.click('#specificGo')
            for tab in (page,proj):
                wait_until(tab, "document.querySelector('.freshViewport').contentWindow.eval(`stage==='"+id+"' && tank.levels."+id+"===2`)")
        assert page.evaluate('Object.keys(run.world.freshTank1.rows).length===10')
        page.click('[data-river=kinbuna]')
        wait_until(proj,"document.querySelector('.freshViewport').contentWindow.eval(`stage==='kinbuna'`)")
        page.click('[data-river=main]')
        wait_until(proj,"document.querySelector('.freshViewport').contentWindow.eval(`stage==='all'`)")
        page.click('#end')
        wait_until(page,'!run')
        page.evaluate('validate(structuredClone(data))')
        tropical=page.evaluate('p.worlds.aquarium.tropical1')
        assert tropical['betta']['auto']>=1 and tropical['betta']['manual']==1
        assert len(tropical['betta']['steps'])==1 and tropical['betta']['age']==0
        assert tropical['angel']['auto']>=1 and len(tropical['angel']['steps'])==3
        assert tropical['cory']['manual']==1 and len(tropical['cory']['steps'])==3
        assert tropical['neon']['manual']==1 and tropical['guppy']['auto']>=1
        before=page.evaluate('JSON.stringify(p.worlds.aquarium.freshTank1)')
        reef=page.evaluate('[p.worlds.aquarium.reef1,p.worlds.aquarium.tankDates1]')
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate('p.worlds.aquarium.ocean1')==ocean
        assert page.evaluate('p.worlds.aquarium.jelly1')==jelly
        assert page.evaluate("p.worlds.aquarium.jellyFlow1==='slow' && p.worlds.aquarium.jellyBackdrop1==='AE32' && p.worlds.aquarium.jellyNoSoft1")
        assert page.evaluate("p.worlds.aquarium.oceanRight1&&p.worlds.aquarium.oceanLight1==='AE28'")
        assert page.evaluate('p.worlds.aquarium.tropical1')==tropical
        assert page.evaluate("p.worlds.aquarium.reefMirror1 && p.worlds.aquarium.reefBare1 && !!p.worlds.aquarium.reefDecor1.AE27")
        assert page.evaluate('[p.worlds.aquarium.reef1,p.worlds.aquarium.tankDates1]')==reef
        assert page.evaluate('''()=>{const d=structuredClone(data);d.profiles[0].worlds.aquarium.reef1.AQ21.auto=-1;try{validate(d);return false}catch{return true}}''')
        assert page.evaluate('''()=>{const d=structuredClone(data);d.profiles[0].worlds.aquarium.tropical1.guppy.age=-1;try{validate(d);return false}catch{return true}}''')
        assert page.evaluate('JSON.stringify(p.worlds.aquarium.freshTank1)')==before
        assert page.evaluate('''()=>{
          const t={miss:0,rows:{medaka:{}}};
          const pick=(tier,member)=>{let n=0;return FreshTank.pick(t,'off',()=>n++?member:tier)};
          return pick(0,.05)==='medaka' && pick(0,.06)==='oikawa' &&
            pick(.58,0)==='dojo' && pick(.85,0)==='ayu';
        }''')
        assert page.evaluate('''()=>{
          const w=structuredClone(p.worlds.aquarium);
          const single={zone:'fresh',world:{freshTank1:{rows:{tenaga:w.freshTank1.rows.tenaga}}}};
          if(FreshTank.frame(single,false,true).focus!=='tenaga'||FreshTank.frame(single,true,true).focus!==null)return false;
          for(const [rows,ids] of [[w.reef1,Reef.ids],[w.ocean1,Ocean.ids],[w.jelly1,Jelly.ids]]){
            for(const id of ids)rows[id]??={first:1,last:1,auto:0,manual:1};
          }
          for(const option of document.querySelectorAll('#tankZone option')){
            if(['fresh','tour','reef','ocean','jelly','fantasy'].includes(option.value))continue;
            const ids=option.value==='tetra'?['neon','cardinal']:[option.value];
            for(const id of ids)w.tropical1[id]??={steps:[1],last:1,age:0,auto:0,manual:1};
          }
          FreshTank.show(w.freshTank1,w.tropical1,w);
          return document.getElementById('tankCount').textContent.includes('50 / 50');
        }''')
        assert not errors,errors
        print('PASS direct teacher/project, stages, pause, rescue, reload')
