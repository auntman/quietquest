"""Verify farm viewing, exports and read-only migration from the v0.8.32 release."""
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
BASE = '7cc73aa7a4baeff2420a4f24b21c5ef666b93729'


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


def previous_source(route):
    name = urlsplit(route.request.url).path.lstrip('/') or 'index.html'
    if '/' in name or Path(name).suffix not in {'.html', '.js', '.css'}:
        return route.continue_()
    content = subprocess.check_output(['git', 'show', BASE + ':' + name], cwd=ROOT)
    route.fulfill(body=content, content_type=mimetypes.guess_type(name)[0])


with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT)) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'), args=['--no-sandbox'])
        page = browser.new_page()
        page.set_default_timeout(8500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('dialog', lambda dialog: dialog.accept())
        page.route('**/*', previous_source)
        page.goto(url)
        page.click('#manual')
        page.select_option('#theme','farm')
        page.select_option('#mode','continue')
        page.click('#start')
        page.evaluate("""() => {
            for (let i=0;i<25;i++) award(false,'farm-0');
            for (const item of items('farm')) award(false,item.id);
            for (let i=0;i<15;i++) award(false,'farm-0');
        }""")
        page.click('#end')
        page.evaluate('persist(true)')
        snapshot = 'JSON.stringify([p.worlds.farm,p.catalog,p.history])'
        before = page.evaluate(snapshot)
        assert page.evaluate("VERSION==='0.8.32-beta' && farmMilestones(p.worlds.farm).produced")
        page.unroute('**/*',previous_source)
        page.reload()
        wait_until(page,'ready')
        assert page.evaluate(snapshot) == before
        assert page.input_value('#farmArtStyle') == 'classic'
        page.select_option('#farmArtStyle','painted')
        page.evaluate('persist(true)')
        page.reload()
        wait_until(page,'ready')
        assert page.input_value('#farmArtStyle') == 'painted'
        assert page.evaluate("publicState().farmArtStyle==='painted'")
        page.locator("#farmDayMode").evaluate("node=>node.closest('details').open=true")
        page.select_option('#farmDayMode','game')
        page.fill('#farmDayMinutes','4')
        assert page.evaluate('[0,60,120,180,240].map(elapsed=>farmSessionDay({elapsed}))') == ['dawn','day','dusk','night','dawn']
        page.select_option('#farmDayMode','random')
        page.select_option('#farmSeason','random')
        assert page.evaluate("farmSessionDay({forestRandomDay:'night'})==='night' && farmSessionClimate({total:0},{forestRandomSeason:'winter'}).season==='winter'")
        page.select_option('#farmSeason','real')
        assert page.evaluate("farmSessionClimate({total:0}).season===forestSeasonValue('real')")
        page.click('button[data-tab="farm-view"]')
        page.select_option('#farmViewArtStyle','painted')
        page.select_option('#farmViewWeather','sun')
        page.select_option('#farmViewSeason','summer')
        assert page.locator('#farmGuide figure[aria-current]').count() == 6
        assert page.locator('#farmGuide img').count() == 18
        assert page.locator('#farmViewPreview .farm-picture').count() == 9
        page.evaluate("""async () => Promise.all([...document.querySelectorAll('#tab-farm-view img')].map(i=>{
            i.loading='eager';return i.decode();
        }))""")
        with page.expect_download() as certificate:
            page.click('#farmCertificate')
        assert Path(certificate.value.path()).read_bytes().startswith(b'\x89PNG')
        with page.expect_download() as png:
            page.click('#farmViewSave')
        assert Path(png.value.path()).read_bytes()[:8] == b'\x89PNG\r\n\x1a\n'
        if os.getenv('FARM_PREVIEW'):
            png.value.save_as(os.environ['FARM_PREVIEW'])
        page.select_option('#farmViewMotion','off')
        page.select_option('#farmViewDay','night')
        page.select_option('#farmViewWeather','snow')
        assert page.locator('#farmViewPreview .town-weather').get_attribute('data-moving') == 'no'
        assert page.locator('#farmViewPreview [data-farm-activity="rest"]').count() == 3
        page.select_option('#farmViewSeason','winter')
        with page.expect_download() as snowy:
            page.click('#farmViewSave')
        assert Path(snowy.value.path()).read_bytes().startswith(b'\x89PNG')
        assert page.evaluate(snapshot) == before
        page.evaluate("p.worlds.farm.seen = p.worlds.farm.seen.filter(id=>id!=='farm-8');renderFarmViewing()")
        assert page.is_enabled('#farmCertificate')
        page.evaluate("delete p.worlds.farm;renderFarmViewing()")
        assert page.is_disabled('#farmCertificate') and page.is_disabled('#farmViewSave')
        page.goto(url+'?view=demo&theme=farm')
        for units in ['0','2','6','12']:
            page.select_option('#demoFarmStage',units)
            page.click('#demoFarmShow')
            assert page.evaluate("""async () => {
              const pics=[...document.querySelectorAll('#demoPreview .farm-picture')];
              await Promise.all(pics.map(pic=>pic.decode()));
              return pics.length===9 && pics.every(pic=>pic.src.endsWith('.webp'));
            }""")
        for level, count in [('0',2),('1',5),('2',6)]:
            page.select_option('#demoFarmLevel',level)
            page.click('#demoFarmShow')
            assert page.locator('#demoPreview .scenery image').count() == count
            assert page.evaluate('validFarmEconomy(farmDemoWorld(12,'+level+'))')
        if os.getenv('FARM_PREVIEW'):
            page.locator('#demoPreview .world').screenshot(path=os.environ['FARM_PREVIEW']+'.demo.png')
        page.select_option('#demoFarmWeather','sun')
        for season in ['spring','summer','autumn','winter']:
            page.select_option('#demoFarmSeason',season)
            image = page.locator('#demoPreview .scenery image').first
            assert image.get_attribute('href') == page.evaluate('FARM_LANDSCAPES.'+season)
        assert page.locator('#demoPreview img[src$="-feed.webp"]').count() == 3
        page.click('#demoFarmCycle')
        for product in ['egg','milk','wool']:
            assert page.locator('#demoPreview [data-prop="'+product+'"]').count() == 1
        for weather in ['rain','snow']:
            page.select_option('#demoFarmWeather',weather)
            assert page.locator('#demoPreview img[src$="-rest.webp"]').count() == 3
            assert page.locator('#demoPreview [data-prop="shelter"]').count() == 1
            assert page.locator('#demoPreview [data-parked="true"]').count() == 1
        page.select_option('#demoFarmQuality','light')
        assert page.locator('#demoPreview .objects').get_attribute('data-farm-motion') == 'off'
        page.select_option('#demoFarmLifeMode','off')
        assert not page.locator('#demoPreview .farm-prop, #demoPreview img[src$="-rest.webp"]').count()
        page.select_option('#demoFarmWeather','off')
        assert not page.locator('#demoPreview .town-weather').count()
        assert page.evaluate("""() => {
          const root = document.querySelector('#demoPreview');
          const world = {total:24,seen:items('farm').map(a=>a.id),objects:[]};
          const state = {...farmViewingState(world),farmArtStyle:'painted'};
          renderProjection(root,state);
          const nodes = [...root.querySelectorAll('.farm-picture')];
          for(let i=0;i<1800;i++)renderProjection(root,state);
          return nodes.length===9 && nodes.every(pic=>pic.isConnected);
        }""")
        assert not errors, errors
        browser.close()
    server.shutdown()
print('PASS farm migration, read-only viewing, milestones, artwork, weather, PNG and 1800 redraws')
