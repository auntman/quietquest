"""Review park visits and snapshots."""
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
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
        page = browser.new_page()
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.set_default_timeout(8000)
        page.set_viewport_size({'width':1366,'height':768})
        page.goto(url+'?view=demo&theme=park&look=1&focus=carousel&boarding=carousel')
        pane=page.locator('#parkPanorama')
        for light in ['lake','night']:
            page.select_option('#parkLookTime',light)
            for t,seat in [('13600','0'),('15700','0'),('17700','1'),('4500','1')]:
                page.select_option('#parkPonyMoment',t)
                a=page.evaluate("""()=>{const p=$('parkPanorama').firstChild,s=parkStill(p);
                  return ['.park-mounted','.park-pony-walk','.park-empty'].map(q=>s.querySelector(q).getAttribute('opacity')).concat(getComputedStyle(p.querySelector('.park-pony')).transform)}""")
                assert a[:3]==[seat,str(1-int(seat)),str(1-int(seat))],a
                if t=='13600':stop=a[3]
                assert (stop==a[3])==(t!='4500'),a
                if light=='lake':
                    with page.expect_download() as d:
                        page.click('#parkLookSave')
                    d.value.save_as('/tmp/pony-'+t+'.png')
        page.uncheck('#parkLookVisitors')
        assert not pane.locator('.park-mounted,.park-pony-walk').count()
        page.check('#parkLookVisitors')
        page.select_option('#parkFocus','all')
        assert pane.locator('[data-trip]').count()==6
        for fraction in [.06,.28,.45,.57,.77,.95]:
            guests=page.evaluate("""f=>[...$('parkPanorama').querySelectorAll('.park-guest')].map(p=>{
             const a=p.getAnimations()[0],timing=a.effect.getTiming();
             a.currentTime=timing.delay+f*timing.duration;
             const m=new DOMMatrix(getComputedStyle(p).transform);
             return [m.a,m.a*(+p.getAttribute('x')+p.getAttribute('width')/2)+m.e];
            })""",fraction)
            for i,(direction,x) in enumerate(guests):
                assert direction==(-1 if fraction>.5 else 1)
                assert 100<x<700 and (i%3==0 or x-guests[i-1][1]>42),guests
        with page.expect_download() as d:page.click('#parkLookSave')
        d.value.save_as('/tmp/route.png')
        page.click('#parkLookClose')
        wait_until(page,"!$('parkPanorama').children.length")
        page.select_option('#parkCount','2')
        assert not page.locator('#demoPreview [data-trip]').count()
        page.select_option('#parkCount','5')
        assert page.locator('#demoPreview [data-trip]').count()==2
        page.goto(url+'?view=demo&theme=park&look=1&event=parade&focus=festival&level=3')
        for event,light,area,cls,count in [('parade','lake','festival','park-band',3),('fireworks','night','sky','park-firework',3),('illumination','night','all','park-event-glow',21)]:
            page.select_option('#parkLookTime',light)
            page.select_option('#parkFocus',area)
            page.select_option('#parkLookEvent',event)
            assert pane.locator('.'+cls).count()==count
            page.check('#parkLookMotion')
            page.wait_for_timeout(320)
            page.uncheck('#parkLookMotion')
            page.wait_for_timeout(120)
            check="""()=>[...$('parkPanorama').querySelectorAll('.park-parade,.park-firework,.park-event-glow')].map(p=>[getComputedStyle(p).transform,getComputedStyle(p).opacity])"""
            before=page.evaluate(check)
            with page.expect_download() as d:page.click('#parkLookSave')
            d.value.save_as('/tmp/event-'+event+'.png')
            assert page.evaluate(check)==before
        page.select_option('#parkLookTime','lake')
        page.select_option('#parkLookEvent','fireworks')
        assert not pane.locator('.park-event').count()
        assert 'お城' in page.inner_text('#parkLookNote')
        page.select_option('#parkLookTime','night')
        page.select_option('#parkFocus','all')
        page.check('#parkLookMotion')
        for w,h in [(1366,768),(1920,1080),(1024,600),(390,844)]:
            page.set_viewport_size({'width':w,'height':h})
            page.click('#parkProject')
            assert page.is_visible('#parkRestore')
            assert not page.is_visible('#parkLookTime')
            box=pane.bounding_box()
            assert abs(box['width']-w)<2 and abs(box['width']/box['height']-16/7)<.01,box
            if w==1366:
                page.screenshot(path='/tmp/projection71.png')
            if w==390:page.click('#parkRestore')
            else:page.keyboard.press('Escape')
            assert page.evaluate("$('parkTheater').open && $('parkTheater').dataset.landscape==='no'"),w
            page.wait_for_selector('#parkLookTime',timeout=2000)
            assert page.is_visible('#parkLookTime') and page.is_checked('#parkLookMotion')
        page.set_viewport_size({'width':1366,'height':768})
        page.uncheck('#parkLookMotion')
        assert pane.locator('.park-ground').count()==5
        with page.expect_download() as d:page.click('#parkLookSave')
        d.value.save_as('/tmp/night71.png')
        assert page.evaluate('!localStorage.length')
        assert not errors,errors
        browser.close()
    server.shutdown()
print('PASS visits')
