"""Launch one freshly extracted build from disk, localhost and a Pages-style prefix."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve()
clock = (Path(__file__).resolve().parents[1]/'tools/frames.js').read_text()


class Local(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if not path.startswith(self.server.prefix):
            return str(root/'missing')
        return super().translate_path('/'+path[len(self.server.prefix):])

    def log_message(self, *args):
        pass


def launch(browser, url, prefix):
    errors, requests = [], []
    page = browser.new_page(offline=url.startswith('file:'), viewport={'width': 800,'height': 450})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on('request', lambda r: requests.append(r.url))

    def intercept(route):
        path = route.request.url
        if path.startswith((prefix,'blob:')):
            route.continue_()
        else:
            errors.append(path)
            route.abort()

    page.route('**/*', intercept)
    page.add_init_script(clock + """
      localStorage.setItem('outruin3d.sound','off');
      localStorage.setItem('outruin3d.road4.1.time.0','73.125');
      localStorage.setItem('outruin3d.garage.v1.0','2121');
      localStorage.setItem('outruin3d.pursuit.career.v1.1','{"scores":[700,200,400],"unit":1}');
      window.observeScene=s=>window.scene=s;
    """)
    page.goto(url)
    assert page.evaluate("""advance(20); best.textContent.includes('1:13.13') &&
        careerBest.textContent.startsWith('1 / 5') && scene.coach.paint(0)===0xc2ee29""")
    page.keyboard.press('Enter')
    assert page.evaluate("""advance(16); advance(100); home.hidden && current().clock> -3 &&
        world.width>0 && world.height>0""")
    assert not errors, errors
    assert all(r.startswith((prefix,'blob:')) for r in requests), requests
    print(urlsplit(url).scheme, urlsplit(url).path, len(requests), 'requests within build or blob')
    page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-webgl'])
    launch(browser,(root/'index.html').as_uri(),root.as_uri()+'/')
    for prefix in ['','Outruin3D/']:
        with ThreadingHTTPServer(('127.0.0.1',0),partial(Local,directory=str(root))) as server:
            server.prefix = '/'+prefix
            thread = Thread(target=server.serve_forever,daemon=True)
            thread.start()
            try:
                base = f'http://127.0.0.1:{server.server_port}/{prefix}'
                launch(browser,base,base)
            finally:
                server.shutdown()
                thread.join()
    browser.close()
