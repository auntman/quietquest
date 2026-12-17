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
    page.set_default_timeout(18000)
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
    page.select_option('#theme','forest')
    cases=[('snow','winter','day')]
    cases.extend((weather,'spring','day') for weather in ['cloud','fog','rainbow','sun'])
    cases.extend(('sun',season,'day') for season in ['summer','autumn','winter'])
    cases.extend(('sun','spring',day) for day in ['dawn','dusk','night'])
    cases.append(('rain','spring','day'))
    modes=['standard','light','still']
    page.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    page.select_option('#forestDay','inherit')
    page.select_option('#motion','natural')
    page.fill('#minutes','0')
    page.click('#start')
    page.evaluate("run.target=100000;award(true,'forest-0');run.discovery=null;draw(true)")
    with page.expect_popup() as window:
        page.click('#openProject')
    screen=window.value
    screen.on('pageerror',lambda e:errors.append(str(e)))
    screen.set_viewport_size({'width':1280,'height':720})
    screen.locator('#projectRoot .forest-scene').wait_for()
    def set_scene(view,weather,season,day,quality):
        page.evaluate("""([view,w,s,d,q])=>{
          const fields=view?['viewWeather','viewSeason','viewDay','viewQuality']:['forestWeather','forestSeason','daylight','forestQuality'];
          [w,s,d,q].forEach((v,i)=>$(fields[i]).value=v);
          if(view)renderForestViewing();else draw(true)
        }""",[view,weather,season,day,quality])
    def check(target,root,role,weather,season,day,quality,area='beginning'):
        world=target.locator(root+' .world')
        world.locator(f'.forest-scene[data-area="{area}"][data-weather="{weather}"][data-season="{season}"][data-day="{day}"]').wait_for()
        target.locator(root+f' .world[data-quality="{quality}"]').wait_for()
        assert world.locator('qq-forest-snow').count()==int(weather=='snow')
        assert world.locator('qq-forest-rain').count()==int(weather=='rain')
        if weather=='snow':
            world.scroll_into_view_if_needed()
            target.wait_for_timeout(180)
            assert world.locator('qq-forest-snow').evaluate('(n,q)=>q==="still"?!n.frame:n.elapsed>0',quality)
        if os.getenv('FOREST_REVIEW') and quality=='standard':
            world.evaluate('async n=>Promise.all([...n.querySelectorAll("img")].map(i=>i.decode()))')
            world.screenshot(timeout=18000,path=f'/tmp/{role}-{weather}-{season}-{day}-{area}.png')
    for args in cases:
        for quality in modes:
            set_scene(False,*args,quality)
            check(page,'#preview','teacher',*args,quality)
            check(screen,'#projectRoot','project',*args,quality)
    set_scene(False,*cases[0],'standard')
    page.click('#pause')
    screen.wait_for_timeout(450)
    assert screen.locator('#projectRoot qq-forest-snow').evaluate('n=>!n.frame')
    page.click('#pause')
    screen.wait_for_timeout(450)
    assert screen.locator('#projectRoot qq-forest-snow').evaluate('n=>!!n.frame')
    screen.close()
    page.click('#end')
    page.evaluate("""()=>{
      const w=makeWorld();forestEnsure(w);
      w.total=250;w.seen=items('forest').filter(a=>forestArt(a.id)).map(a=>a.id);
      p.worlds.forest=w;
    }""")
    page.click('[data-tab=viewing]')
    page.select_option('#viewArea','beginning')
    page.select_option('#viewMotion','natural')
    page.evaluate("$('viewImageStats').checked=false")
    before=page.evaluate('JSON.stringify(savedForest())')
    for args in cases:
        for quality in modes:
            set_scene(True,*args,quality)
            check(page,'#viewPreview','view',*args,quality)
            with page.expect_download() as pic:
                page.click('#viewSaveImage')
            data=pic.value.path().read_bytes()
            assert data[:4]==b'\x89PNG' and int.from_bytes(data[16:20],'big')==1600
            if os.getenv('FOREST_REVIEW') and quality=='standard':
                pic.value.save_as('/tmp/png-'+'-'.join(args)+'-beginning.png')
    for area in ['deep-green','stream','sky','secret']:
        page.select_option('#viewArea',area)
        for args in cases:
            set_scene(True,*args,'standard')
            check(page,'#viewPreview','view',*args,'standard',area)
    set_scene(True,*cases[0],'standard')
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_timeout(200)
    assert page.locator('#viewPreview qq-forest-snow').evaluate('n=>!n.frame')
    for weather in ['rain','snow','sun','off']*3:
        set_scene(True,weather,'winter','day','standard')
    assert page.locator('#viewPreview qq-forest-snow,#viewPreview qq-forest-rain').count()==0
    assert page.evaluate('JSON.stringify(savedForest())')==before
    page.emulate_media(reduced_motion="no-preference")
    for weather,season,day in [cases[0],('sun','autumn','dusk'),('rainbow','summer','day'),('sun','winter','night')]:
        page.goto(base+f'/?view=demo&theme=forest&weather={weather}&season={season}&time={day}')
        check(page,'#demoPreview','demo',weather,season,day,'standard')
    assert not errors,errors
    print('PASS',cases)
    browser.close()
server.shutdown()
