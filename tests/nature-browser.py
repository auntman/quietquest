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
    page.set_default_timeout(10000)
    base=f'http://127.0.0.1:{server.server_port}'
    page.goto(base)
    page.locator('#manual:enabled').wait_for()
    assert page.evaluate('ready')
    for key in ['forest','safari','aquarium','insects','ice']:
        page.select_option('#theme',key)
        page.select_option('#mode','continue')
        if page.evaluate("source!=='manual'"):
            page.click('#manual')
        page.click('#start')
        page.evaluate("""k=>{
          award(true,k+'-0');
          $('sim').value=100;vol=100;run.over=1.5;draw(true)
        }""",key)
        assert page.evaluate("publicState().forestAlert")== 'none',key
        assert page.evaluate("""()=>{
          run.over=2.1;draw(true);
          return publicState().forestAlert==='hide'&&document.querySelector('#preview .objects').dataset.alert==='hide'
        }"""),key
        page.select_option('#'+key+'Reaction','off',force=True)
        assert page.evaluate("publicState().forestAlert")=='none',key
        page.evaluate("$('sim').value=10;vol=10;run.over=0;draw(true)")
        if key!='forest':
            page.select_option('#'+key+'Quality','still',force=True)
            assert page.evaluate("""()=>{
             draw(true);
             const n=document.querySelector('#preview .objects');
             return n.dataset.fieldStill==='true'&&!!n.querySelector('[data-response]')&&n.querySelector('[data-response]').getAnimations({subtree:true}).length===0
            }"""), key
            page.select_option('#'+key+'Quality','light',force=True)
            assert page.evaluate("""()=>{
              for(let j=0;j<6;j++)award(true,run.theme+'-0');
              draw(true);
              return document.querySelectorAll('#preview [data-response]').length<=4
            }""")
        if key=='ice':
            assert page.evaluate("""()=>{
             $('habitatVisit').value='auto';
             award(true,'ice-2');draw(true);
             const s=publicState();
             return run.world.seen.includes('ice-2')&&s.habitatKey==='antarctic'&&!s.objects.some(o=>o.id==='ice-2')
            }""")
        if key in ['ice','aquarium','insects']:
            assert page.evaluate("""k=>{
              const random=Math.random;
              try{
               $('habitatVisit').value=habitatAreas(k)[0].background;
               const before=run.auto;
               let got;
               for(let i=0;i<1010;i++){
                let call=0;Math.random=()=>call++%2?(i%10)/10:Math.floor(i/10)/101;
                const result={};choose(k,false,result);
                if(result.extra){got=result.extra.id;break}
               }
               if(!got)return false;
               const total=run.world.total;
               award(false);
               return run.world.total===total+1&&run.auto===before+1&&run.world.seen.includes(got)&&p.catalog[got].count===1&&!HABITAT_EXTRAS.has(run.world.objects.at(-1).id)
              }finally{Math.random=random}
            }""",key),key
        page.click('#pause')
        if key!='forest':
            assert page.locator('#preview .objects').get_attribute('data-field-paused')=='true'
        page.click('#pause')
        page.click('#end')
        assert page.evaluate('persist(true)')
        page.reload()
        page.locator('#manual:enabled').wait_for()
        assert page.evaluate('ready')
        assert page.input_value('#'+key+'Reaction')=='off',key
        if key=='forest':
            page.click('[data-tab=catalog]')
            page.select_option('#catTheme',key)
            assert '1 / 48' in page.inner_text('#catSummary')
            page.click('[data-tab=main]')
        if key!='forest':
            assert page.input_value('#'+key+'Quality')=='light'
            page.click('[data-tab=catalog]')
            page.select_option('#catTheme',key)
            assert '生き物' in page.inner_text('#catSummary')
            if key!='safari':
                assert '環境素材 1 /' in page.inner_text('#catSummary'),page.inner_text('#catSummary')
                page.select_option('#habitatCatalogFilter','環境素材')
                assert '生き物' not in page.inner_text('#catSummary')
                page.select_option('#habitatCatalogFilter','生き物')
                assert '環境素材' not in page.inner_text('#catSummary')
            page.click('[data-tab=main]')
        print(key,'ok',flush=True)
    assert not errors,errors
    browser.close()
server.shutdown()
