import os, pathlib
from playwright.sync_api import sync_playwright
url=os.getenv('BASE_URL') or pathlib.Path(__file__).resolve().parents[1].as_uri()+'/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'],proxy={'server':os.environ['HTTPS_PROXY']} if url.startswith('https') and os.getenv('HTTPS_PROXY') else None)
    p=browser.new_page(ignore_https_errors=True,viewport={'width':1024,'height':768})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url+'fantasy.html?fish=dragon')
    assert p.get_attribute('#tank','data-kind')=='dragon'
    before=p.evaluate('JSON.stringify(localStorage)')
    for i,b in enumerate(p.locator('button').all()):
        b.click()
        p.eval_on_selector('#animal','img=>img.decode()')
        assert b.inner_text()==p.get_attribute('#animal','alt')
        assert b.get_attribute('aria-pressed')=='true'
        if not i:p.screenshot(path='/tmp/fantasy.png')
    for night in [True,False]:
        for rainbow in [True,False]:
            for full in [True,False]:
                p.select_option('#time',index=int(not night))
                p.select_option('#lamp',index=int(rainbow))
                p.set_checked('#max',full)
                for b,yes in zip(p.locator('button').all(),[night,rainbow,night,full]):
                    assert (b.inner_text() in p.inner_text('#result'))==yes
    p.set_viewport_size({'width':360,'height':640})
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for mode in [1,2,0]:
        p.select_option('#mode',index=mode)
        if mode==0:p.emulate_media(reduced_motion='reduce')
        if mode!=1:assert not p.evaluate('document.getAnimations().length')
    assert before==p.evaluate('JSON.stringify(localStorage)') and not errors,errors
    print('PASS fantasy',url)
    browser.close()
