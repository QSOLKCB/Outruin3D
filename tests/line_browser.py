"""Serve the source-only inspector under the Pages project path."""
import json
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with TemporaryDirectory() as site, ThreadingHTTPServer(
    ('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=site)
) as server, sync_playwright() as pw:
    (Path(site) / 'Outruin3D').symlink_to(root, target_is_directory=True)
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page = browser.new_page(viewport={'width': 1180, 'height': 892})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'http://127.0.0.1:{server.server_port}/Outruin3D/tools/line.html')
    assert not errors, errors
    assert page.locator('#pairs tr').count() == 18
    assert '0.650 m' in page.inner_text('#summary')
    for method in ['fixed', 'adaptive']:
        page.select_option('#method', method)
        if method == 'fixed':
            page.click('#worst')
        else:
            page.click('#events button')
            assert '4402' in page.inner_text('#position')
        if len(sys.argv) > 1:
            page.evaluate("scrollTo(0, 0)")
            page.screenshot(path=Path(sys.argv[1]) / f'{method}.png')
        page.select_option('#axis', 'tick')
        here = page.inner_text('#position')
        page.click('#back')
        assert page.inner_text('#position') != here
        page.click('#next')
        assert page.inner_text('#position') == here
        page.select_option('#axis', 's')
    with page.expect_download() as result:
        page.click('#save')
    data = json.loads(result.value.path().read_text())
    assert data['run']['summary']['hits'] == 1
    assert page.evaluate('localStorage.length') == 0
    page.evaluate("""r=>{
        localStorage.setItem('outruin3d.flags.v1.0.0',JSON.stringify({
          key:'flags.v1.0.0',raw:r.summary.raw,misses:0,splits:r.gates.map(g=>g.raw),
          trace:[0,0,0,r.summary.raw,240000,10]}))
    }""", data['ref'])
    saved = page.evaluate('JSON.stringify(localStorage)')
    page.click('#pb')
    assert 'Saved' in page.inner_text('#best')
    page.select_option('#method', 'fixed')
    page.select_option('#course', '1')
    page.click('#miss')
    assert '−' in page.inner_text('#back') and 'Miss' in page.inner_text('#pairs')
    for width in [390, 800, 1280]:
        page.set_viewport_size({'width': width, 'height': 810})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert page.evaluate('JSON.stringify(localStorage)') == saved
    assert not errors, errors
    browser.close()
    server.shutdown()
    print('PASS traces, contact seeking, export, saved ghost isolation, responsive layout')
