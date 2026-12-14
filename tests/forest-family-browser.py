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
    page.goto(f'http://127.0.0.1:{server.server_port}')
    page.set_default_timeout(9000)
    page.wait_for_function('ready')
    page.click('#manual')
    page.select_option('#mode','continue')
    page.click('#forestHints summary')
    page.locator('#forestControls summary').last.click()
    page.select_option('#forestSeason','spring')
    page.select_option('#forestFocus','growth')
    page.select_option('#forestReview','both')
    page.click('#start')
    page.evaluate("""()=>{
      for(let i=0;i<15;i++)award(true,'forest-0');
      $('forestVisit').value='deep-green';
      award(true,'forest-16');award(false,'forest-16');
      draw(true);
    }""")
    stage = '#preview [data-id=forest-16]'
    assert page.locator(stage).count()==2, (errors,page.evaluate('publicState().objects'))
    assert page.locator(stage+'[data-life=infant]').count()==1
    page.click('#pause')
    assert page.evaluate("""()=>[...document.querySelectorAll('#preview .forest-art img')].every(n=>getComputedStyle(n).animationPlayState==='paused')""")
    page.click('#pause')
    page.evaluate("forestPopulationAdvance(run.world,900,1);draw(true)")
    assert page.locator(stage+'[data-life=junior]').count()==1
    page.click('#end')
    assert '歩き回る子ザル' in page.inner_text('#result')
    assert page.evaluate("lastFinal.message.text.includes('歩き回る子ザル')")
    assert page.evaluate("persist(true)")
    page.reload()
    page.wait_for_function('ready')
    assert page.input_value('#forestFocus')=='growth'
    page.click('[data-tab=population]')
    page.click('#tab-population summary:has(#lifeGoal)')
    assert '45分' in page.inner_text('#lifeRows'),page.inner_text('#lifeRows')
    page.click('#lifeRows button')
    assert page.input_value('#populationSpecies')=='forest-16'
    page.click('[data-tab=catalog]')
    page.select_option('#catTheme','forest')
    assert page.locator('#catGrid img[src$="macaque-junior.webp"]').count()==1
    assert page.locator('[data-note="forest-26"]').count()==0
    with page.expect_download() as card:
        page.click('#catGrid [data-note="forest-16"]')
    if os.getenv('FOREST_REVIEW'):
        card.value.save_as('/tmp/macaque-card.png')
    assert card.value.path().read_bytes().startswith(b'\x89PNG')
    assert page.evaluate("""async()=>{
      const before=JSON.stringify(p);
      for(const id of Object.keys(FOREST_ART)){
        if(!FOREST_QUESTIONS[id.slice(7)])throw Error(id);
        const card=await forestNote(id);
        if(card.width!==1440||card.height!==960||!card.toDataURL().startsWith('data:image/png'))throw Error(id);
        card.width=0;
      }
      return Object.keys(FOREST_ART).length===40&&before===JSON.stringify(p)
    }""")
    page.click('[data-tab=viewing]')
    page.select_option('#viewArea','deep-green')
    assert '1種・代表 2個体' in page.inner_text('#viewNote'),page.inner_text('#viewNote')
    def save(name):
        with page.expect_download() as image:
            page.click('#viewSaveImage')
        assert image.value.path().read_bytes().startswith(b'\x89PNG')
        if os.getenv('FOREST_REVIEW'):
            image.value.save_as('/tmp/'+name+'.png')
    save('troop')
    page.click('[data-tab=main]')
    page.click('#manual')
    page.click('#start')
    page.evaluate("""()=>{
      forestPopulationAdvance(run.world,2700,1);
      for(let i=0;i<18;i++)award(true,'forest-4');
      $('forestVisit').value='stream';
      award(true,'forest-26');draw(true)
    }""")
    page.click('#end')
    page.click('[data-tab=population]')
    assert '1 / 8' in page.inner_text('#lifeGoal')
    page.click('[data-tab=viewing]')
    page.select_option('#viewArea','stream')
    page.select_option('#viewMotion','natural')
    before=page.evaluate('JSON.stringify(savedForest())')
    for light,animation in [('day','qqStoneShelter'),('night','qqCrab')]:
        page.select_option('#viewDay',light)
        crab=page.locator('#viewPreview [data-id=forest-26]')
        assert crab.evaluate("n=>getComputedStyle(n,'::after').backgroundImage.includes('crab-stone.webp')")
        assert crab.evaluate("n=>getComputedStyle(n.querySelector('img')).animationName")==animation
    page.select_option('#viewDay','day')
    save('stone')
    assert before==page.evaluate('JSON.stringify(savedForest())')
    assert page.evaluate('persist(true)')
    page.goto(f'http://127.0.0.1:{server.server_port}/?view=demo&theme=forest&focus=family')
    assert page.locator('#demoPreview [data-id=forest-16]').count()==2
    assert page.locator('#demoPreview [data-life=infant]').count()==1
    page.select_option('#demoLife','transition')
    assert page.locator('#demoPreview [data-life=junior]').count()==1
    page.click('#demoStone')
    assert page.locator('#demoPreview [data-id=forest-26]').count()==1
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_function('ready')
    assert before==page.evaluate('JSON.stringify(savedForest())')
    assert not errors,errors
    print('Family, growth journal, preferences, pause, crab and PNG OK')
    browser.close()
server.shutdown()
