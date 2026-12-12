"""Check the v0.8.24 town save and the optional painted facility set in Chromium."""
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
BASE = '18397a7b57cfe7a91af88cbcb7f979f960a4aea3'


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
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('dialog', lambda d: d.accept('複製した街') if d.type == 'prompt' else d.accept())
        page.route('**/*', previous_source)
        page.goto(url)
        page.click('#manual')
        page.select_option('#theme', 'town')
        page.select_option('#mode', 'continue')
        page.click('#start')
        page.evaluate("""() => {for (let i=0;i<6;i++) award(false,'town-0'); award(true,'town-1');}""")
        page.click('#end')
        page.evaluate('persist(true)')
        snapshot = 'JSON.stringify([savedTown(),townTitleIds(savedTown())])'
        original = page.evaluate(snapshot)
        assert page.evaluate("VERSION==='0.8.24-beta' && townLevel(savedTown(),'town-0')===3")
        page.unroute('**/*', previous_source)
        page.reload()
        wait_until(page, 'ready')
        assert page.evaluate(snapshot) == original
        assert page.input_value('#townArtStyle') == 'classic'
        page.locator('#townControls summary', has_text='施設イラスト').click()
        page.select_option('#townArtStyle', 'painted')
        page.evaluate('persist(true)')
        page.reload()
        wait_until(page, 'ready')
        assert page.input_value('#townArtStyle') == 'painted'
        page.click('button[data-tab="town-view"]')
        page.select_option('#townViewDay', 'day')
        page.select_option('#townViewArtStyle', 'painted')
        page.wait_for_selector('#townViewPreview img[src$="house-lv3.webp"]')
        with page.expect_download() as png:
            page.click('#townViewSave')
        assert Path(png.value.path()).read_bytes().startswith(b'\x89PNG')
        page.locator('#tab-town-view summary', has_text='同じセーブの街を管理').click()
        page.click('#townWorldCopy')
        wait_until(page, "townIdentity(p).name==='複製した街'")
        page.select_option('#townWorldList', 'original')
        wait_until(page, "townIdentity(p).id==='original'")
        assert page.evaluate(snapshot) == original
        with page.expect_download() as backup:
            page.click('#townWorldExport')
        page.locator('#townWorldImport').set_input_files(backup.value.path())
        wait_until(page, 'p.townArchives.length===2')
        assert page.evaluate(snapshot) == original
        page.evaluate('persist(true)')
        page.reload()
        wait_until(page, 'ready')
        assert page.evaluate(snapshot) == original
        page.goto(url + '?view=demo&theme=town')
        for level in ('1','2','3'):
            page.select_option('#demoTownLevel', level)
            page.click('#demoTownShow')
            wait_until(page, """() => {const pics=[...document.querySelectorAll('#demoPreview .town-picture')];
              return pics.length===9 && pics.every(i=>i.complete && i.naturalWidth && i.src.endsWith('.webp'));}""")
            assert page.locator('#demoPreview .town-building[data-id="town-0"]').get_attribute('data-level') == level
        if os.getenv('TOWN_PREVIEW'):
            page.locator('#demoPreview .world').screenshot(path=os.environ['TOWN_PREVIEW'])
        assert page.evaluate("""() => {
            const root = document.querySelector('#demoPreview');
            const state = townViewState(demoFixture(), {style:'painted'});
            function demoFixture() {
                const seen = items('town').map(item => item.id);
                return {...makeWorld(), total:24, seen};
            }
            renderProjection(root,state);
            const pictures = [...root.querySelectorAll('.town-picture')];
            for (let i=0;i<1800;i++) renderProjection(root,state);
            return pictures.length===9 && pictures.every(pic=>pic.isConnected);
        }""")
        page.select_option('#demoTownDay', 'night')
        paths=set()
        for level in ('1','2','3'):
            page.select_option('#demoTownLevel', level)
            page.click('#demoTownShow')
            wait_until(page, """() => {
              const pics=[...document.querySelectorAll('#demoPreview .town-picture')];
              return pics.length===9 && pics.every(i=>i.src.endsWith('-night.webp') && i.complete && i.naturalWidth);
            }""")
            paths.update(page.locator('#demoPreview .town-picture').evaluate_all('list=>list.map(i=>i.src)'))
            assert page.evaluate("""() => [...document.querySelectorAll('#demoPreview .town-level')].every(label=>{
              const r=label.getBoundingClientRect();
              return [...document.querySelectorAll('#demoPreview .town-picture')].every(pic=>{
                const b=pic.getBoundingClientRect();
                return b.bottom<=r.top+1||b.top>=r.bottom-1||b.left>=r.right||b.right<=r.left;
              });
            })""")
        assert len(paths)==25
        page.select_option('#demoTownArtStyle', 'classic')
        wait_until(page, """() => [...document.querySelectorAll('.town-picture')].every(i=>i.src.endsWith('-night.svg') && i.complete && i.naturalWidth)""")
        assert not errors, errors
        browser.close()
    server.shutdown()
print('PASS v0.8.24 town migration, art setting, memory PNG, archive/copy/JSON, titles, all painted levels and night')
