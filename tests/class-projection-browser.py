"""Synthetic class records only, isolated profile, real projection channel."""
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
        url=os.getenv('BASE_URL',url)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url,timeout=60000,wait_until='domcontentloaded')
        wait_until(page,'ready')
        peer=page.context.new_page()
        peer.on('pageerror',lambda e:errors.append(str(e)))
        peer.goto(url+'?view=project',timeout=60000,wait_until='domcontentloaded')
        peer.evaluate("""()=>{
          window.listener=new BroadcastChannel(SCOPE+'state');
          listener.onmessage=e=>{if(e.data.kind==='state'&&e.data.s.theme==='class')window.incoming=e.data.s};
        }""")
        page.select_option('#theme','class')
        page.select_option('#mode','continue')
        page.evaluate("""()=>{
          const img=document.createElement('canvas').toDataURL();
          const base={id:'fake',name:'見本A',emoji:'星',serial:'item1',x:52,y:63,rarity:1,img};
          p.avatars=[{...base,active:true}];
          p.worlds.class={...makeWorld(),total:1,seen:[base.id],objects:[{
            ...base,extra:'SYNTHETIC_ONLY',nested:{memo:'SYNTHETIC_ONLY'},samples:[.2,.3],airborne:true
          }]};
          validate(structuredClone(data));
          window.original=JSON.stringify(p.worlds.class);
          window.expected=base;
        }""")
        for labels in (False,True,False):
            peer.evaluate('window.incoming=null')
            page.evaluate("v=>{$('avatarLabels').checked=v;draw(true)}",labels)
            wait_until(peer,"window.incoming?.objects[0]?.serial==='item1'")
            result=peer.evaluate('window.incoming')
            assert 'SYNTHETIC_ONLY' not in str(result)
            expected=page.evaluate('expected')
            if not labels:
                expected['name']=''
                assert '見本A' not in str(result)
            assert result['objects']==[expected]
            wait_until(peer,"document.querySelector('.objects .creature img')?.naturalWidth>0")
            assert peer.locator('.objects .creature').first.text_content()==expected['name']
            assert page.evaluate("JSON.stringify(p.worlds.class)===original")
        assert page.evaluate("""()=>{
          const o=p.worlds.class.objects[0];
          o.rarity={secret:true};o.serial=['x'];
          const v=publicState().objects[0];
          return !('rarity' in v)&&!('serial' in v)
        }""")
        assert not errors,errors
        browser.close()
print('PASS class projection filter, label toggle, image, source preservation')
