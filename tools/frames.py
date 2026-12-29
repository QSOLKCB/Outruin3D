"""Compare matched headless draws. Pass checkout and optionally a frame directory."""
import base64
import json
from math import ceil
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright


def stats(series):
    a = sorted(series)
    return [round(a[ceil(len(a)*p)-1], 3) for p in (.5, .95, .99, 1)] if a else []


root = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2]) if len(sys.argv) > 2 else None
if out:
    out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    reference = None
    for backend in ['webgl', 'cpu']:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
            '--disable-webgl' if backend == 'cpu' else '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 640, 'height': 360}, reduced_motion='reduce', offline=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(('file:', 'blob:')) else None)
        page.add_init_script(path=Path(__file__).with_suffix('.js'))
        page.goto((root/'index.html').as_uri())
        data = page.evaluate('measure()')
        assert data['low'] == (backend == 'cpu')
        if reference:
            assert reference == data['checks']
        reference = data['checks']
        samples = data['samples']
        frames = sum(samples.values(), [])
        assert all((f['width'], f['height']) == (640, 360) for f in frames)
        print(browser.version, backend, 'startup ms', data['startup'], flush=True)
        for key, group in [*samples.items(), ('all', frames), ('garage', data['restarts'])]:
            print(key, 'ms p50 p95 p99 max', stats([f['ms'] for f in group]),
                  'max draws, triangles, active, retained', [max(f[k] for f in group)
                  for k in ('draws', 'triangles', 'active', 'buffers')])
        print('garage buffers/bytes', [(f['buffers'], f['bytes']) for f in data['restarts']])
        for action, group in data['shop'].items():
            assert all(f['draws'] and f['triangles'] for f in group)
            print('workshop', action, group[0]['width'], group[0]['height'],
                  'ms p50 p95 p99 max', stats([f['ms'] for f in group]),
                  'max draws, triangles, active, retained', [max(f[k] for f in group)
                  for k in ('draws', 'triangles', 'active', 'buffers')])
        if '--check' in sys.argv[3:]:
            first, last = data['restarts'][0], data['restarts'][-1]
            assert last['bytes'] <= first['bytes'], 'Obsolete geometry retained after restart'
        for key in ['roads', 'uploads']:
            print(key, len(data[key]), stats(data[key]), 'total', round(sum(data[key]), 2))
        if out:
            (out/f'{backend}.json').write_text(json.dumps(data))
            for high in [False, True]:
                for fog in [0, .87]:
                    pixels, arrows = {}, {}
                    for distance in range(140, 19, -10):
                        name = f'{backend}-{"high" if high else "low"}-{fog}-{distance}'
                        result = page.evaluate('args=>fogFrames(...args)', [high, fog, distance, distance in (90, 70, 40)])
                        if result['image']:
                            (out/f'{name}.png').write_bytes(base64.b64decode(result['image'].split(',')[1]))
                        pixels[distance] = result['changed']
                        arrows[distance] = result['arrows']
                    print('high', high, 'fog', fog, 'changed pixels', pixels, flush=True)
                    print('arrow pixels', arrows, flush=True)
        assert not errors, errors
        browser.close()
