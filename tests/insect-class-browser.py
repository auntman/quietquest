"""Insect lesson acceptance with a separate projector and isolated browser profile."""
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
        projector=page.context.new_page()
        projector.on('pageerror',lambda e:errors.append(str(e)))
        projector.goto(url+'?view=project')
        for tab in (page,projector):
            assert tab.evaluate("""async ()=>{
              const host=document.createElement('div');
              for(let i=0;i<50;i++)if(!InsectViews[i].at(-1)?.endsWith('。')&&!InsectViews[i].at(-1)?.endsWith('？'))throw Error('task '+i);
              for(let i=0;i<20;i++)for(let step=0;step<5;step++){
                if([15,16].includes(i)&&step===3){if(InsectClassArt[i][3])throw Error('pupa');continue}
                InsectClass.render(host,{i,step,hide:false},{motion:'still'});
                const imgs=[...host.querySelectorAll('img')];
                if(imgs.length!==((i<6&&[1,2].includes(step)||i<10&&step===4)?2:1))throw Error('stage '+i);
                await Promise.all(imgs.map(im=>im.decode()));
                if([6,7,9,17,18,19].includes(i)&&step<4){
                  const pic=host.querySelector('.earlyYoung');
                  if(!pic||pic.getAnimations().length)throw Error('still '+i);
                }
              }
              document.body.append(host);
              try{
                for(const i of [10,11]){
                  for(const step of [0,1,2,3,4]){
                    const x={i,step,layers:[step===4?12:i===10?18:17]};
                    InsectClass.render(host,x,{});
                    const node=host.querySelector(step===4?'.woodAdult':'.insYoung');
                    if(!node||!host.textContent.includes(step===4?'樹液':i===11?'朽ち木':step===3?'土の中':'腐葉土'))throw Error('habitat '+i+'/'+step);
                    const active=[1,2,4].includes(step);
                    if(!!node.getAnimations().length!==active)throw Error('beetle motion '+step);
                    InsectClass.render(host,x,{status:'一時停止'});
                    if(active&&node.getAnimations()[0].playState!=='paused')throw Error('beetle pause');
                    for(const habitatQuality of ['light','still']){
                      InsectClass.render(host,x,{habitatQuality});
                      if(node.getAnimations().length||!host.contains(node))throw Error('beetle quality');
                    }
                  }
                  InsectClass.render(host,{i,step:4,layers:[]},{});
                  const stage=host.querySelector('.inswoodStage');
                  if(stage.dataset.move!=='wait'||getComputedStyle(stage).backgroundImage.includes('kabuto-bark'))throw Error('unearned sap');
                }
                for(let i=20;i<50;i++)for(const step of [0,1,2,3,4]){
                  const young=i<30?'.pondYoung':i<40?'.young171':'.tropicYoung';
                  if(step===3&&![25,28,29,38,40,41,42,43,46,47,48,49].includes(i)){
                    if(InsectClassArt[i][step])throw Error('unexpected pupa');
                    continue;
                  }
                  const x={i,step,hide:false};
                  InsectClass.render(host,x,{motion:'normal'});
                  await Promise.all([...host.querySelectorAll('img')].map(im=>im.decode()));
                  const bug=host.querySelector(young);
                  if(step===4){
                    const adult=host.querySelector(i<30?'.inswaterPic':'.fieldAdult');
                    if(bug||!adult||(i>=40&&!adult.naturalWidth))throw Error('adult '+i);
                    if(i<40)continue;
                    const [key,move]=InsectViews[i];
                    const name='field167'+move;
                    if(!adult.src.endsWith('/'+key+'.webp')||
                       adult.parentNode.dataset.move!==move||
                       getComputedStyle(adult).animationName!==name)throw Error('tropical mapping '+i);
                    const original=adult.getAnimations()[0];
                    for(const state of [{status:'一時停止'},{message:{pause:true}},{status:'終了'}]){
                      InsectClass.render(host,x,state);
                      if(adult.getAnimations()[0]!==original||
                         getComputedStyle(adult).animationPlayState!=='paused')throw Error('adult pause '+i);
                      InsectClass.render(host,x,{motion:'normal'});
                      if(adult.getAnimations()[0]!==original||
                         getComputedStyle(adult).animationPlayState!=='running')throw Error('adult resume '+i);
                    }
                    for(const state of [{habitatQuality:'light'},{habitatQuality:'still'},{motion:'still'}]){
                      InsectClass.render(host,x,state);
                      if(getComputedStyle(adult).animationName!=='none'||
                         host.querySelector('.fieldAdult')!==adult)throw Error('adult still '+i);
                      InsectClass.render(host,x,{motion:'normal'});
                      if(getComputedStyle(adult).animationName!==name)throw Error('adult restore '+i);
                    }
                    continue;
                  }
                  if(!bug||!bug.naturalWidth)throw Error('missing image '+i);
                  const moving=step===1||step===2;
                  if(!!bug.getAnimations().length!==moving)throw Error('motion '+i);
                  InsectClass.render(host,x,{status:'一時停止'});
                  if(moving&&bug.getAnimations()[0].playState!=='paused')throw Error('pause');
                  for(const habitatQuality of ['light','still']){
                    InsectClass.render(host,x,{habitatQuality});
                    if(bug.getAnimations().length||host.querySelector(young)!==bug)throw Error('quality');
                  }
                }
              }finally{host.remove()}
              return true;
            }""")
        legacy="JSON.stringify([p.worlds.insects,p.catalog])"
        before=page.evaluate(legacy)
        page.click('#start')
        page.evaluate("$('sim').value=0;run.target=1;lastTick=performance.now()-1000;tick()")
        assert page.evaluate("run.auto===1&&!award(true,'INS50')")
        page.select_option('#specific','INS01')
        page.click('#specificGo')
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.insLessonScene img')?.naturalWidth>0")
        page.click('#insectCheck')
        assert page.is_disabled('#insectCheck')
        page.click('#insectNotebook summary')
        wait_until(page,"document.querySelectorAll('#insHistory li').length===1")
        assert page.locator('#insHistory li').count()==1
        assert page.locator('#insTimeline img').count()==1
        assert page.evaluate("""()=>{
          const image=$('insTimeline').querySelector('img'),option=$('insectWatch').selectedOptions[0];
          for(let i=0;i<10;i++)InsectClass.panel();
          return image && image===$('insTimeline').querySelector('img') && option===$('insectWatch').selectedOptions[0];
        }""")
        page.click('#pause')
        page.evaluate("lastTick=performance.now()-1000;tick()")
        assert page.evaluate('run.insect50.s.time<2')
        page.click('#pause')
        page.evaluate("InsectClass.advance(run,650);draw(true)")
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.insLessonScene span')?.textContent.includes('幼虫')")
            wait_until(tab,"document.querySelector('.insLarva')?.naturalWidth>0&&document.querySelector('.insLeaf')?.naturalWidth>0")
        page.click('#insectCheck')
        assert page.locator('#insHistory li').count()==2
        page.evaluate("InsectClass.advance(run,3100);draw(true)")
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.insflowerBug')?.naturalWidth>0")
            wait_until(tab,"document.querySelector('.insflowerScene')?.dataset.visitor==='0'")
            assert tab.evaluate("getComputedStyle(document.querySelector('.insflowerBug')).getPropertyValue('--loop').trim()==='11s'")
        page.click('#pause')
        wait_until(projector,"!!document.querySelector('.insLessonScene.paused')")
        page.click('#pause')
        assert page.evaluate("p.insect50.format==='QQ-insect-lesson-1'")
        page.click('#insGarden summary')
        slot=page.locator('#insGardenList [data-slot]').first
        slot.click()
        while page.evaluate('InsectTrial.categories(run.insect50.s.zones[0])>=2'):
            page.locator('#insGardenList [data-slot^="0-"][aria-pressed="true"]').first.click()
        assert '異なる2分類' in page.locator('#insGardenList').text_content()
        assert slot.get_attribute('aria-pressed')=='false'
        page.click('#insGarden summary')
        page.click('#end')
        assert page.evaluate('persist(true)')
        assert page.evaluate("p.insect50.format==='QQ-insect-lesson-2'")
        page.evaluate('validate(structuredClone(data));true')
        assert page.evaluate(legacy)==before
        saved=page.evaluate('JSON.stringify(p.insect50)')
        assert page.evaluate("""()=>{const copy=structuredClone(data);
        copy.profiles.find(q=>q.id===p.id).insect50.events[0][2]=55;
        try{validate(copy);return false}catch{return true}}""")
        page.reload()
        wait_until(page,'ready')
        page.click('#manual')
        page.select_option('#theme','insects')
        page.check('#insect50')
        page.click('#start')
        assert page.evaluate("run.insect50.s.zones[0].manual&&!run.insect50.s.zones[0].placed.includes(run.insect50.s.zones[0].owned[0])")
        assert page.evaluate('run.insect50.s.total===2&&InsectTrial.field(run.insect50.s,0).step===4')
        page.click('#end')
        assert page.evaluate('InsectClass.restore(p.insect50).s.families[0][0].checks.map(c=>c.step)')==[0,1]
        if not page.locator('#insectNotebook').evaluate('e=>e.open'):
            page.click('#insectNotebook summary')
        wait_until(page,"document.querySelectorAll('#insHistory li').length===2")
        assert page.locator('#insHistory li').count()==2
        assert all(term in page.inner_text('#insHistory') for term in ('卵','幼虫'))
        page.check('#testMode')
        page.click('#manual')
        page.click('#start')
        page.click('#reward')
        page.evaluate('''()=>{
          const a=run.insect50;
          for(let i=0;i<2000;i++){InsectClass.advance(run,60);InsectTrial.lessonDraw(a.s)}
          if(a.s.size!==50||a.s.open!==6)throw Error('locked');
          InsectClass.options(a);
        }''')
        for ident,layer in [(0,'blossom'),(12,'log'),(15,'kunugi'),(16,'konara'),(14,'willow'),(22,'reed'),(23,'brook'),(20,'marsh'),(30,'tussock'),(36,'shrub'),(43,'log'),(17,'kabuto-bark'),(29,'bank'),(33,'litter'),(38,'ant-nest')]:
            page.select_option('#insectWatch',str(ident))
            for tab in (page,projector):
                wait_until(tab,f"document.querySelector('.insLessonScene')?.style.backgroundImage.includes('{layer}.webp')")
                if ident in (23,20):
                    companion,excluded=('river-stones','marsh') if ident==23 else ('perch','brook')
                    bg=tab.locator('.insLessonScene').evaluate('e=>e.style.backgroundImage')
                    assert companion+'.webp' in bg and excluded+'.webp' not in bg
            if ident==22:
                assert 'ヨシ' in page.inner_text('#insCompare')
        page.click('#insGarden summary')
        assert page.locator('#insGardenList p').count()==6
        page.eval_on_selector_all('#insGardenList img','imgs=>Promise.all(imgs.map(i=>{i.loading="eager";return i.decode()}))')
        assert page.evaluate("new Set([...document.querySelectorAll('#insGardenList img')].map(i=>i.src)).size") == 34
        assert page.locator('#insGardenList .insTree img').count()==4
        assert 'シダレヤナギの例' in page.inner_text('#insGardenList')
        assert '34 / 34' in page.inner_text('#insGardenTitle')
        page.select_option('#insShow','4-16')
        for n,art in enumerate(['bromeliad','rattan','tree-fern','ensete'],1):
            page.select_option('#insRegion',str(n))
            for tab in (page,projector):
                wait_until(tab,f"document.querySelector('.insLessonScene .insStill')?.src.endsWith('/{art}.webp') && document.querySelector('.insLessonScene .insStill').naturalWidth>0")
        page.select_option('#insRegion','0')
        page.click('[data-slot="4-16"]')
        assert page.input_value('#insShow')==''
        page.click('[data-auto="4"]')
        assert page.locator('[data-slot="4-16"]').get_attribute('aria-pressed')=='true'
        page.click('#insGarden summary')
        before_show=page.evaluate('run.insect50.events.length')
        for key,asset in [('4-6','parsonsia'),('0-7','gardenia'),('3-13','miscanthus'),('4-16','understory'),('5-30','starflower'),('5-31','moongrass'),('5-32','prism-leaf'),('5-33','glow-log')]:
            page.select_option('#insShow',key)
            for tab in (page,projector):
                wait_until(tab,f"document.querySelector('.insLessonScene .insStill[src$=\"{asset}.webp\"]')?.naturalWidth>0")
                if key.startswith('5-'):assert '光の幻想庭園' in tab.locator('.insLessonScene').evaluate('e=>e.parentElement.querySelector(".stageLabel").textContent')
                assert ('架空' in tab.inner_text('.insLessonScene'))==key.startswith('5-')
            assert page.is_disabled('#insectCheck') and page.is_disabled('#insectNext')
        page.select_option('#insShow','')
        assert page.evaluate('run.insect50.events.length')==before_show
        for i,kind in [(6,'bee'),(7,'bumble'),(38,'ant'),(48,'cutter')]:
            page.select_option('#insectWatch',str(i))
            assert page.input_value('#insSide')==''
            count=page.evaluate('run.insect50.events.length')
            for side in ('out','in'):
                page.select_option('#insSide',side)
                for tab in (page,projector):
                    wait_until(tab,f"document.querySelector('.insNestScene[data-kind={kind}]')?.classList.contains('inside')==={str(side=='in').lower()}")
                    tab.evaluate("Promise.all([...document.querySelectorAll('.insNestScene img')].map(im=>im.decode()))")
                    assert tab.locator('.insNest-nurse').count()==int(side=='in')
                    assert tab.locator('.insNest-worker').first.evaluate('e=>e.getAnimations().length>0')
                    if tab==projector:tab.locator('.insLessonScene').screenshot(path=f'/tmp/nest174-{i}-{side}.png')
            assert page.evaluate('run.insect50.events.length')==count
            page.click('#insectCheck')
            assert page.is_disabled('#insectCheck')
            page.select_option('#insSide','out')
            assert page.is_disabled('#insectCheck')
            assert page.evaluate('run.insect50.events.length')==count+1
        page.click('#pause')
        wait_until(projector,"document.querySelector('.insNest-worker')?.getAnimations()[0]?.playState==='paused'")
        page.click('#pause')
        assert page.evaluate('''()=>{
          const host=document.createElement('div');document.body.append(host);
          try{
            for(const level of [1,2,3]){
              const x={i:48,step:4,side:'out',level};
              for(const habitatQuality of ['light','still']){
                InsectClass.render(host,x,{habitatQuality});
                if(host.querySelectorAll('.insNest-worker').length!==level||host.getAnimations({subtree:true}).length)return false;
              }
              InsectClass.render(host,{...x,hide:true},{});
              if(host.querySelector('.insNestScene'))return false;
            }
            return true;
          }finally{host.remove()}
        }''')
        for i in [*range(10,20),*range(30,50)]:
            cls="woodAdult" if i<20 else "fieldAdult"
            page.select_option('#insectWatch',str(i))
            for tab in (page,projector):
                wait_until(tab,f"document.querySelector('.insLessonScene')?.dataset.key.startsWith('{i}/')&&document.querySelector('.{cls}')?.naturalWidth>0")
                if i in (10,11):
                    assert tab.locator('.inswoodStage').get_attribute('data-move')=='sap'
                    assert '樹液の雑木林' in tab.locator('.insLessonScene').evaluate('e=>e.parentElement.querySelector(".stageLabel").textContent')
                    if tab==projector:tab.locator('.insLessonScene').screenshot(path=f'/tmp/beetle{i}.png')
        page.select_option('#insectWatch','28')
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.inswaterPic')?.naturalWidth>0")
        page.select_option('#insectWatch','49')
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.insLessonScene span')?.textContent.includes('ゴライアス')")
        assert page.locator('.insLessonScene img').count()==1
        page.click('#insectCheck')
        page.click('#insectNext')
        assert '第2世代' in page.inner_text('#insectPrompt')
        assert '第1世代' in page.inner_text('#insHistory')
        for seconds,stage in [(0,'egg'),(650,'young'),(1800,'pupa')]:
            page.evaluate('n=>{InsectClass.advance(run,n);draw(true)}',seconds)
            for tab in (page,projector):
                wait_until(tab,f"document.querySelector('.insLessonScene .tropicYoung[src$=\"goliath-{stage}.webp\"]')?.naturalWidth>0")
        page.evaluate("InsectClass.advance(run,1200);draw(true)")
        for tab in (page,projector):
            wait_until(tab,"document.querySelector('.insLessonScene .fieldAdult')?.naturalWidth>0")
        page.click('#end')
        assert page.evaluate('JSON.stringify(p.insect50)')==saved
        assert page.evaluate(legacy)==before
        assert not errors,errors
        browser.close()
print('PASS lesson, projection, automatic/manual, pause, restore, test isolation and legacy')
