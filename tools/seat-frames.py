"""Matched offline cameras, visibility controls and mirror costs. Pass game root and output folder."""
import ast
import json
import os
from pathlib import Path
import statistics
import sys
from playwright.sync_api import sync_playwright

tools = Path(__file__).resolve().parent
root, out = (Path(s).resolve() for s in sys.argv[1:])
out.mkdir(parents=True, exist_ok=True)
# Read the actual release matrix without starting its standalone browser suite.
sizes = next(ast.literal_eval(a.value) for a in ast.parse(
    (tools.parent/'tests/release_browser.py').read_text()).body
    if isinstance(a, ast.Assign) and getattr(a.targets[0], 'id', '') == 'sizes')
scripts = (tools/'frames.js').read_text() + Path(__file__).with_suffix('.js').read_text()
url = (root/'index.html').as_uri()
reference = {}
with sync_playwright() as pw:
    for backend in ['webgl', 'cpu']:
        cpu = backend == 'cpu'
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
            '--disable-webgl' if cpu else '--enable-unsafe-swiftshader'])
        errors = []

        def launch(w, h, touch=False):
            page = browser.new_page(offline=True, has_touch=touch, viewport={'width': w, 'height': h})
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(('file:', 'blob:')) else None)
            page.add_init_script(scripts + "\nlocalStorage.setItem('outruin3d.sound','off')")
            page.goto(url)
            return page

        for i, name in enumerate(['jackal', 'mako', 'rampart']):
            page = launch(960, 540)
            state = page.evaluate('prepare', i)
            assert state.pop('low') == cpu
            assert state == reference.setdefault(i, state) and len(state['poses']) == 3
            page.screenshot(path=out/f'{name}-{backend}.jpg', quality=94)
            controls = page.evaluate('visibility()')
            print(backend, name, controls, flush=True)
            assert controls['leak'] == 0 and min(controls[k] for k in ('front','mirror','reverse')) > 20
            paths = page.evaluate('paths()')
            assert paths == reference.setdefault(name, paths)
            page.close()

        page = launch(640, 360)
        page.evaluate('prepare(0)')
        data = page.evaluate('costs()')
        (out/f'{backend}.json').write_text(json.dumps(data))
        for camera, rows in data.items():
            ms = [r['ms'] for r in rows]
            print(backend, camera, round(statistics.median(ms), 2), round(max(ms), 2),
                  *[rows[-1][k] for k in ['draws','triangles','active','buffers','bytes']], flush=True)
        page.close()
        page = launch(390, 844, True)
        page.evaluate('prepare(0)')
        for w, h in sizes:
            page.set_viewport_size({'width': w,'height': h})
            issues = page.evaluate('inspectLayout()')
            if issues:
                errors.append((w,h,issues))
            if (w,h) in [(390,844),(667,375)]:
                page.screenshot(path=out/f'{w}-{backend}.jpg', quality=94)
        assert not errors, errors
        print(backend, len(sizes), 'touch sizes at 100% and 115%')
        browser.close()
(out/'poses.json').write_text(json.dumps(reference, indent=2))
