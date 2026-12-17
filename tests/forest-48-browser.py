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
    page.goto(base)
    # Poll directly through Playwright without runtime string evaluation under CSP.
    for _ in range(170):
        if page.evaluate('() => ready'):
            break
        page.wait_for_timeout(50)
    else:
        raise AssertionError('forest did not initialize')
    page.evaluate("""()=>{
      for(const a of items('forest'))if(forestArt(a.id))p.catalog[a.id]={count:1,first:'2026-12-15T00:00:00Z'};
    }""")
    page.click('[data-tab=catalog]')
    page.select_option('#catTheme','forest')
    page.uncheck('#catUnknown')
    print(page.inner_text('#catSummary'))
    rows=page.evaluate("""async()=>{
     const tiles=[...document.querySelectorAll('#catGrid>.tile')];
     const out=[];
     for(const tile of tiles){
      const im=tile.querySelector('img');
      await im.decode();
      const c=document.createElement('canvas'),ctx=c.getContext('2d');
      c.width=im.naturalWidth;c.height=im.naturalHeight;ctx.drawImage(im,0,0);
      const d=ctx.getImageData(0,0,c.width,c.height).data;
      let pixels=0,edge=0;
      for(let i=0;i<c.width*c.height;i++)if(d[i*4+3]>128){
       pixels++;
       if(i%c.width===0||i%c.width===c.width-1||i<c.width||i>=c.width*(c.height-1))edge++;
      }
      out.push([im.alt,im.getAttribute('src'),c.width,c.height,pixels,edge,im.width,im.height,tile.scrollWidth-tile.clientWidth]);
     }
     return out
    }""")
    print(len(rows),[r for r in rows if r[-1] or r[-3]<90])
    if os.getenv('FOREST_REVIEW'):
        import json
        Path('/tmp/slots80.json').write_text(json.dumps(rows,ensure_ascii=False))
    assert len(rows)==len({r[1] for r in rows})==48
    assert all(r[4]>0 and r[-1]==0 for r in rows)
    assert all(r[4]<r[2]*r[3] for r in rows[:44])
    assert all(r[-3]>92 for r in rows[-4:])
    before=page.evaluate("JSON.stringify([p.catalog,p.worlds,p.history])")
    page.set_viewport_size({'width':1024,'height':640})
    page.locator('[data-forest-zoom]').first.click()
    dlg=page.locator('dialog.forest-zoom')
    names=set()
    for j,row in enumerate(rows):
        name=dlg.locator('h2').inner_text()
        assert name==row[0],(name,row[0])
        names.add(name)
        assert 'undefined' not in dlg.inner_text()
        assert dlg.evaluate('d=>d.scrollWidth<=d.clientWidth')
        for button in [None,*dlg.locator('[aria-pressed]').all()]:
            if button:
                button.click()
            assert dlg.locator('img').evaluate("async im=>{await im.decode();return im.naturalWidth>0 && im.clientWidth>0 && getComputedStyle(im).objectFit==='contain'}")
        if j in [19,45] and os.getenv('FOREST_REVIEW'):
            page.screenshot(path='/tmp/zoom80-'+str(j)+'.png')
        page.keyboard.press('ArrowRight')
    assert len(names)==48
    page.keyboard.press('Escape')
    dlg.wait_for(state='detached')
    assert page.evaluate("JSON.stringify([p.catalog,p.worlds,p.history])")==before
    for species in ['forest-6','forest-10']:
        with page.expect_download() as download:
            page.locator('[data-pose-note='+species+']').click()
        assert download.value.path().read_bytes().startswith(b'\x89PNG')
    page.select_option('#forestCatalogFilter','seasonal')
    assert page.locator('[data-forest-zoom]').count()==4
    page.locator('[data-forest-zoom]').first.click()
    page.keyboard.press('ArrowLeft')
    assert dlg.locator('h2').inner_text()=='白銀の出会い'
    dlg.get_by_text('閉じる').click()
    assert not errors,errors
    browser.close()
server.shutdown()
