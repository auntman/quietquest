"""Freshwater preview regression."""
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


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with http.server.ThreadingHTTPServer(('127.0.0.1',0), functools.partial(Handler,directory=ROOT)) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url = os.getenv('BASE_URL') or f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        proxy = {'server':os.environ['HTTPS_PROXY']} if os.getenv('BASE_URL') and os.getenv('HTTPS_PROXY') else None
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'],proxy=proxy)
        p = browser.new_page(ignore_https_errors=True)
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(30000)
        response=p.goto(url+'aquarium-fresh.html?t='+str(time.time_ns()))
        assert response.ok, response.status
        assert p.evaluate('document.querySelector("#water").naturalWidth') == 1504
        before=p.evaluate('JSON.stringify(localStorage)')
        for fish in ['medaka','dojo','tamoroko','oikawa','kawamutsu','ayu','kinbuna','aburahaya','shima','tenaga']:
            p.select_option('#species',fish)
            assert p.is_visible('#fieldNotes') and p.text_content('#fieldTask')
            cards=p.locator('#growthStrip button')
            assert cards.count()==(3 if fish in ['medaka','dojo','tamoroko','oikawa','kawamutsu'] else 0)
            for card in cards.all():
                card.click()
                assert card.get_attribute('aria-pressed')=='true'
                assert card.locator('use').get_attribute('href')==p.locator('#detail').get_attribute('href')
                assert card.locator('use').evaluate('u=>u.getBBox().width>0')
        p.select_option('#species','all')
        assert not p.is_visible('#fieldNotes')
        p.select_option('#species','medaka')
        assert before==p.evaluate('JSON.stringify(localStorage)')
        print('PASS 10 tasks, growth comparisons, unchanged storage')
        tail = p.locator('#school > g').first.locator('use').last
        tail_before = tail.get_attribute('transform')
        def pose():
            return p.locator('#school > g').first.get_attribute('transform')
        before=pose()
        p.wait_for_timeout(300)
        assert before != pose()
        assert tail_before != tail.get_attribute('transform')
        for width in [1366,360]:
            p.set_viewport_size(dict(width=width,height=768))
            for stage in ['eggs','fry','adult']:
                p.click('[data-id='+stage+']')
                assert p.locator('#detail').get_attribute('href')=='#'+stage
                assert p.locator('#cluster').is_visible()==(stage=='eggs')
                assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
                for mode,count in [('通常',7),('軽量',4),('静止',7)]:
                    p.select_option('#quality',label=mode)
                    assert p.locator('#school > g:not([style*=none])').count()==(0 if stage=='eggs' else count)
                before=pose()
                p.wait_for_timeout(160)
                assert pose()==before
        p.emulate_media(reduced_motion='reduce')
        p.select_option('#quality',label='通常')
        before=pose()
        p.wait_for_timeout(250)
        assert pose()==before
        for species,total in [('all',10),('tamoroko',3),('dojo',1),('oikawa',3),('kawamutsu',3)]:
            p.select_option('#species',species)
            assert p.locator('#river > g:not([style*=none])').count()==total
            assert bool(p.locator('#bed').bounding_box())==(species in ['all','dojo'])
            assert bool(p.locator('#detail').bounding_box())==(species!='all')
            assert p.locator('#stages').is_visible()==(species!='all')
            p.select_option('#quality',label='軽量')
            assert p.locator('#river > g:not([style*=none])').count()==(5 if species=='all' else 1)
            p.select_option('#quality',label='静止')
            p.select_option('#quality',label='通常')
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        p.select_option('#species','all')
        def poses():
            return p.eval_on_selector_all('#river > g:not([style*=none])','els=>els.map(e=>e.getAttribute("transform"))')
        still=poses()
        p.wait_for_timeout(260)
        assert poses()==still
        p.emulate_media(reduced_motion='no-preference')
        p.wait_for_timeout(300)
        assert all(a!=b for a,b in zip(still,poses()))
        p.select_option('#quality',label='静止')
        still=poses()
        p.wait_for_timeout(300)
        assert still==poses()
        p.select_option('#species','medaka')
        assert p.locator('#stages').is_visible()
        assert p.evaluate('localStorage.length+sessionStorage.length')==0
        p.select_option('#species','ayu')
        assert not p.locator('#stages').is_visible()
        with p.expect_download(timeout=9000) as card:
            p.click('#saveCard')
        assert 'アユ' in card.value.suggested_filename
        for fish in ['kinbuna','shima','tenaga']:
            p.select_option('#species',fish)
            assert not p.locator('#stages').is_visible()
            assert p.locator('#detail').get_attribute('href')=='#'+fish
            assert p.locator('#river > g:not([style*=none])').count()==1
            with p.expect_download(timeout=30000) as card:
                p.click('#saveCard')
            assert card.value.path().stat().st_size>50000
            if fish=='tenaga':assert '成体' in card.value.suggested_filename
        key='quietquest.trial.fresh.v1'
        p.evaluate("localStorage.setItem('legacy','intact')")
        p.click('summary')
        for species in ['medaka','oikawa','kawamutsu','dojo','tamoroko']:
            p.select_option('#species',species)
            for n in range(3):
                p.click('#record')
                with p.expect_download(timeout=9000) as png:
                    p.click('#saveCard')
                blob=png.value.path().read_bytes()
                assert blob.startswith(b'\x89PNG') and len(blob)>80000
                if species=='medaka':
                    Path('/tmp/medaka'+str(n)+'.png').write_bytes(blob)
                p.wait_for_timeout(400)
        p.reload()
        assert '5 / 5' in p.inner_text('#total')
        assert p.locator('#book button').filter(has_text='成魚・3回').count()==5, p.text_content('#book')
        assert p.evaluate("localStorage.legacy")=='intact'
        p.evaluate("key=>localStorage.setItem(key,'bad')", key)
        p.locator('details').evaluate('e=>e.open=true')
        p.click('#record')
        assert p.evaluate('key=>localStorage.getItem(key)',key)=='bad'
        p.select_option('#species','aburahaya')
        assert p.locator('#detail').get_attribute('href')=='#aburahaya'
        with p.expect_download(timeout=9000) as png:
            p.click('#saveCard')
        assert 'アブラハヤ' in png.value.suggested_filename
        p.click('#switchTank')
        p.wait_for_function("document.querySelector('#water').naturalWidth>0")
        assert p.locator('#river > g:not([style*=none])').count()==12
        assert p.locator('#school > g:not([style*=none])').count()==0
        p.click('#feedDemo')
        assert p.locator('#meal circle').count()==8
        assert p.locator('#meal').bounding_box()
        p.click('#feedDemo')
        assert '待って' in p.inner_text('#status')
        assert p.locator('#driftwood').is_visible()
        p.select_option('#species','cory')
        assert p.evaluate('''()=>{
            const fish=document.querySelector('[data-kind=cory]');
            const x=()=>fish.transform.baseVal[0].matrix.e;
            clock=0;draw();const initial=x();
            clock=9;draw();const hidden=x();
            mealStart=clock;clock+=3.3;draw();
            const feeding=x();
            return initial<370 && hidden>640 && feeding<390 &&
              [...document.querySelectorAll('#meal circle')].every(d=>Number(d.getAttribute('cy'))>=410)
              && !!(fish.compareDocumentPosition(byId('driftwood'))&4);
        }''')
        p.select_option('#quality',label='軽量')
        assert p.locator('#river > g:not([style*=none])').count()==1
        p.select_option('#quality',index=0)
        p.select_option('#species','betta')
        assert not p.locator('#stages').is_visible()
        assert p.evaluate('''()=>{
            const el=document.querySelector('[data-kind=betta]');
            let peak=0,quiet=0,low=540,rest=0;
            for(let i=0;i<720;i++){
              clock=i/20;draw();
              const m=el.transform.baseVal[0].matrix;
              const tail=Math.abs(el.children[2].transform.baseVal[0].matrix.b);
              if(!Number.isFinite(m.e+m.f+tail))return false;
              low=Math.min(m.f,low);
              if(clock>=11&&clock<17){
                rest=Math.max(rest,Math.abs(m.e-712));
                quiet=Math.max(quiet,tail);
              }else peak=Math.max(peak,tail);
            }
            return low<75 && rest<=5 && quiet<peak*.4 && quiet>.01 && peak>.15 &&
              floating.style.display!== 'none' && !!(el.compareDocumentPosition(floating)&4);
        }''')
        p.select_option('#quality',label='軽量')
        assert p.locator('#river > g:not([style*=none])').count()==1
        p.select_option('#quality',label='静止')
        frozen=p.locator('#river').inner_html()
        p.wait_for_timeout(200)
        assert frozen==p.locator('#river').inner_html()
        p.select_option('#quality',index=0)
        p.select_option('#species','angel')
        assert p.evaluate("floating.style.display==='none'")
        assert p.evaluate('''()=>{
            const fish=document.querySelector('[data-kind=angel]');
            if(fish.style.display==='none'||fish.firstChild.hasAttribute('clip-path'))return false;
            if(!(leaves[0].compareDocumentPosition(fish)&4 && fish.compareDocumentPosition(leaves[1])&4))return false;
            const directions=new Set();
            let min=1,max=0;
            for(let i=0;i<800;i++){
              clock=i/20;
              if(i===630)mealStart=clock;
              draw();
              if(/NaN|Infinity/.test(fish.getAttribute('transform')))return false;
              const m=fish.transform.baseVal[0].matrix;
              if(!Number.isFinite(m.e)||m.e<120||m.e>830||m.f<125||m.f>405)return false;
              directions.add(Math.sign(fish.transform.baseVal[2].matrix.a));
              const ratio=Math.abs(fish.transform.baseVal[2].matrix.a/fish.transform.baseVal[2].matrix.d);
              min=Math.min(min,ratio);max=Math.max(max,ratio);
            }
            return directions.size===2&&min<.21&&max>.94;
        }''')
        p.select_option('#quality',label='静止')
        frozen=poses()
        p.wait_for_timeout(220)
        assert frozen==poses()
        p.select_option('#quality',index=0)
        p.select_option('#species','glass')
        assert not p.locator('#stages [data-id=eggs]').is_visible()
        p.click('#stages [data-id=fry]')
        assert p.locator('#detail').get_attribute('href')=='#glass-young'
        with p.expect_download(timeout=9000) as png:
            p.click('#saveCard')
        assert '若魚' in png.value.suggested_filename
        for tetra in ['pristella','neon','cardinal','cory','angel']:
            p.select_option('#species',tetra)
            for stage,suffix in [('eggs','-eggs'),('fry','-young')]:
                p.click('#stages [data-id='+stage+']')
                assert p.locator('#detail').get_attribute('href')=='#'+tetra+suffix
                with p.expect_download(timeout=9000) as png:
                    p.click('#saveCard')
                assert png.value.path().stat().st_size>80000
        for species in ['pristella','glass','honey','discus','betta','angel','cory','neon','guppy-male','guppy-female','guppy-fry','guppy-young','cardinal']:
            p.select_option('#species',species)
            assert p.locator('#detail').get_attribute('href')=='#'+species
            with p.expect_download(timeout=9000) as png:
                p.click('#saveCard')
            assert png.value.path().stat().st_size>80000
        p.select_option('#quality',label='軽量')
        assert p.locator('#river > g:not([style*=none])').count()==3
        p.select_option('#quality',label='静止')
        before=poses()
        p.wait_for_timeout(200)
        assert before==poses()
        assert not errors,errors
        print('PASS freshwater, 44 cards, tropical, trial growth and corrupt record protection',url)
