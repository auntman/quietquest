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
    page.add_init_script("""window.policyIssues=[];
      addEventListener('securitypolicyviolation',e=>policyIssues.push(e.effectiveDirective))""")
    for tank in ['aquarium-fresh','habitat','reef','ocean','fantasy']:
        for suffix in ['', '?screen=1']:
            r=page.goto(root+tank+'.html'+suffix,timeout=60000)
            assert r.ok
            policy=page.locator('meta[http-equiv="Content-Security-Policy"]').get_attribute('content')
            assert "connect-src 'none'" in policy and "script-src 'self'" in policy
            if suffix:
                page.wait_for_function("document.querySelector('html.tank,html.screen,body.screen')!==null",timeout=6000)
            page.wait_for_timeout(300)
            assert not errors,(tank,errors)
            assert not page.evaluate('policyIssues'),(tank,page.evaluate('policyIssues'))
            # A data URL never leaves the browser. It must be rejected by connect-src.
            assert page.evaluate("""async ()=>{
                try{await fetch('data:text/plain,local-check');return false}
                catch{return true}
            }""")
            page.wait_for_function("policyIssues.includes('connect-src')",timeout=3000)
        print(tank,'PASS normal and screen',flush=True)
    browser.close()
