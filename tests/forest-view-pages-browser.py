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
    page.add_init_script("Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2})")
    page.goto(base)
    page.wait_for_function('ready')
    page.evaluate("""()=>{
      const w=makeWorld();forestEnsure(w);
      w.total=250;w.seen=items('forest').filter(a=>forestArt(a.id)).map(a=>a.id);
      p.worlds.forest=w;
    }""")
    page.click('[data-tab=viewing]')
    page.select_option('#viewMotion','still')
    before=page.evaluate("JSON.stringify(savedForest())")
    seen=set()
    for area in ['beginning','deep-green','stream','sky','secret']:
        page.select_option('#viewArea',area)
        expected=set(page.evaluate("()=>forestDemoCandidates(forestViewArea(250,$('viewArea').value)).map(a=>a.id)"))
        viewed=set()
        for i in range(3):
            nodes=page.locator('#viewPreview .objects [data-id]')
            ids=nodes.evaluate_all('ns=>ns.map(n=>n.dataset.id)')
            assert 0<len(ids)<=4,(area,ids)
            assert nodes.evaluate_all('async ns=>{await Promise.all(ns.flatMap(n=>[...n.querySelectorAll("img")]).map(i=>i.decode()));return ns.every(n=>n.querySelector("img"))}')
            viewed.update(ids)
            if os.getenv('FOREST_REVIEW'):
                page.locator('#viewPreview .world').screenshot(path=f'/tmp/area80-{area}-{i}.png')
            if area=='beginning' and i==1:
                assert page.evaluate("()=>forestViewPage(savedForest(),forestViewArea(250,'beginning')).map(o=>o.id)")==ids
                with page.expect_download() as pic:
                    page.click('#viewSaveImage')
                assert pic.value.path().read_bytes().startswith(b'\x89PNG')
            if viewed==expected:
                break
            page.click('#viewResidents')
        assert viewed==expected,(area,viewed,expected)
        seen.update(viewed)
    assert len(seen)==44
    assert before==page.evaluate("JSON.stringify(savedForest())")
    assert not errors,errors
    browser.close()
server.shutdown()
