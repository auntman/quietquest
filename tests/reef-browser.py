"""Run with CHROMIUM=/path/to/chromium. BASE_URL can target a Pages deployment."""
import functools,http.server,threading,os,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=Path(__file__).resolve().parents[1])) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    root=os.getenv('BASE_URL') or f'http://127.0.0.1:{server.server_port}/'
    proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('BASE_URL') and os.getenv('HTTPS_PROXY') else None
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'],proxy=proxy)
    page=browser.new_page(viewport={'width':1024,'height':600},ignore_https_errors=bool(proxy))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.goto(root+'aquarium-fresh.html?tropical=1&rank=1&v=08143')
    for rank in [1,2,3,4,5,1]:
        page.select_option('select[aria-label="熱帯淡水の発展段階"]',str(rank))
        for level in range(2,6):
            key='#reward'+str(level) if level!=5 else '#tropicalLight'
            assert page.evaluate("s=>!!document.querySelector(s)&&getComputedStyle(document.querySelector(s)).display!=='none'",key)==(rank>=level),key
    page.goto(root+'reef.html?v=08143')
    for i in range(21,31):
        page.select_option('#fish','AQ'+str(i))
        assert page.locator('#feed').is_visible()==(i!=30)
        with page.expect_download(timeout=30000) as file:
            page.click('#save')
        assert file.value.path().stat().st_size>100000
    for i in range(21,27):
        page.select_option('#fish','AQ'+str(i))
        page.select_option('#stage','young')
        assert page.locator('#view').get_attribute('data-stage')=='young'
        with page.expect_download(timeout=30000) as card:
            page.click('#save')
        assert card.value.suggested_filename.endswith('-young.png')
    page.select_option('#fish','AQ28')
    assert not page.locator('#stage').is_visible()
    page.select_option('#fish','AQ22')
    page.select_option('#quality',label='軽量')
    assert page.locator('canvas').get_attribute('width')=='960'
    page.click('#feed')
    page.select_option('#quality',label='静止')
    def snapshot(): return page.locator('canvas').evaluate('c=>c.toDataURL()')
    page.wait_for_timeout(220)
    still=snapshot()
    page.wait_for_timeout(250)
    assert still==snapshot()
    page.emulate_media(reduced_motion='reduce')
    page.select_option('#quality',label='通常')
    still=snapshot()
    page.wait_for_timeout(240)
    assert still==snapshot()
    assert not errors,errors
    print('PASS tropical five ranks, 10 reef exhibits/PNG, light, still, reduced motion',root)
    page.goto(root+'reef.html?fish=AQ21&mirror=true&sand=true&natural=true&v=08143')
    assert page.locator('#view').get_attribute('data-layout')=='true,true,true'
    page.uncheck('#mirror')
    assert page.locator('#view').get_attribute('data-layout')=='false,true,true'
    page.goto(root+'ocean.html?v=08143')
    page.wait_for_selector('#save:enabled')
    still=snapshot()
    page.wait_for_timeout(250)
    assert still==snapshot()
    page.emulate_media(reduced_motion='no-preference')
    page.select_option('#quality',label='軽量')
    assert page.locator('canvas').get_attribute('width')=='960'
    page.click('#closeup')
    moving=snapshot()
    page.wait_for_timeout(300)
    assert moving!=snapshot()
    page.select_option('#quality',label='静止')
    still=snapshot()
    page.wait_for_timeout(250)
    assert still==snapshot()
    with page.expect_download() as card:
        page.click('#save')
    assert card.value.path().stat().st_size>100000
    assert not errors,errors
    print('PASS reef layout, ocean observation, PNG and motion modes')
    page.evaluate('''()=>{
        const ctx=document.querySelector('#view').getContext('2d'),draw=ctx.drawImage;
        window.oversize=false;
        ctx.drawImage=function(...args){
          if(args.length===9 && args[8]>540)window.oversize=true;
          return draw.apply(this,args);
        };
    }''')
    for i in range(31,41):
        page.select_option('#fish','AQ'+str(i))
        with page.expect_download() as card:
            page.click('#save')
        assert card.value.path().stat().st_size>100000
        assert not page.evaluate('window.oversize')
    for rank in range(1,6):
        page.select_option('#rank',index=rank-1)
        assert page.locator('#view').get_attribute('data-rank')==str(rank)
    assert not errors,errors
    print('PASS 10 ocean exhibits, 5 stages and cards')
    page.select_option('#fish','AQ36')
    for stage in ['egg','young','adult']:
        page.select_option('#stage',stage)
        page.wait_for_selector('#save:enabled')
        assert page.locator('#view').get_attribute('data-stage')==stage
    page.goto(root+'ocean.html?jelly=1&v=08143')
    for i in range(41,51):
        page.select_option('#fish','AQ'+str(i))
        assert page.locator('#view').get_attribute('data-id')=='AQ'+str(i)
        with page.expect_download() as card:
            page.click('#save')
        assert card.value.path().stat().st_size>50000
    page.select_option('#quality',label='軽量')
    moving=snapshot()
    page.wait_for_timeout(350)
    assert moving!=snapshot()
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function("document.querySelector('#status').textContent==='静止観察'")
    still=snapshot()
    page.wait_for_timeout(350)
    assert still==snapshot()
    assert not errors,errors
    print('PASS shark changes, jelly cards, light and reduced motion')
    page.select_option('#fish','AQ41')
    for life in ['polyp','strobila','ephyra','adult']:
        page.select_option('#life',life)
        page.wait_for_selector('#save:enabled')
        assert page.locator('#view').get_attribute('data-life')==life
        with page.expect_download() as card:
            page.click('#save')
        assert card.value.path().stat().st_size>50000
    page.select_option('#fish','AQ44')
    assert page.locator('#life').is_hidden()
    assert not errors,errors
    print('PASS moon jelly life cards')
