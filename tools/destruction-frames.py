"""Run instrumented file:// views on a trusted checkout. Supply root and output directory."""
import base64
import json
from math import ceil
import os
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root, out = (Path(arg).resolve() for arg in sys.argv[1:3])
assert sys.argv[3:] in ([], ['--baseline'], ['--gpu'])
out.mkdir(parents=True, exist_ok=True)
tools = Path(__file__).parent
with sync_playwright() as pw:
    poses = None
    for cpu in (False, True):
        name = 'cpu' if cpu else 'webgl'
        args = ['--disable-webgl'] if cpu else ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
        if not cpu and '--gpu' in sys.argv:
            args = ['--enable-gpu', '--use-angle=gl', '--use-gl=angle', '--disable-software-rasterizer']
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=args)
        page = browser.new_page(viewport={'width': 640, 'height': 360}, offline=True, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(('file:', 'blob:')) else None)
        page.add_init_script((tools/'frames.js').read_text()+Path(__file__).with_suffix('.js').read_text())
        page.goto((root/'index.html').as_uri())
        if not cpu:
            renderer = page.evaluate("""()=>{const gl=world.getContext('webgl');
                return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}""")
            print(renderer, flush=True)
            if '--gpu' in sys.argv:
                assert 'SwiftShader' not in renderer and 'llvmpipe' not in renderer
        assert not errors, errors
        result = page.evaluate('crashFrames()')
        assert result['low'] == cpu
        for key, image in result.pop('images').items():
            (out/f'{name}-{key}.webp').write_bytes(base64.b64decode(image.split(',')[1]))
        assert poses is None or poses == result['poses']
        poses = result['poses']
        samples = result['samples']
        ms = sorted(f['ms'] for f in samples)
        result['depth'] = page.evaluate('depthProbes()')
        (out/f'{name}.json').write_text(json.dumps(result, indent=2))
        print(browser.version, name, 'ms p50 p95 p99 max', [round(ms[ceil(len(ms)*p)-1], 2) for p in (.5, .95, .99, 1)],
              'max draws triangles active buffers bytes', [max(f[k] for f in samples)
              for k in ('draws', 'triangles', 'active', 'buffers', 'bytes')])
        print('restart buffers', [(f['buffers'], f['bytes']) for f in result['restarts']])
        print(result['checks'], result.get('peak'), result.get('expired'))
        print(result['depth'], flush=True)
        assert not errors, errors
        if '--baseline' not in sys.argv:
            assert result['peak']['bursts'] == 3
            depth = result['depth']
            assert depth['faces'] == 102 and not depth['failures']
            assert all(a == 0 and b > 100 for a, b in depth['controls'].values())
            checks = result['checks']
            assert checks['pause'] == 0
            assert all(checks[f'body{i}'] > 100 for i in range(3))
            for slot in range(4):
                a, b = checks[f'cover{slot}']
                assert a == 0 and b > 100
            assert checks['capacity'] == dict(sparks=280, tracks=24, bursts=9)
            assert not any(checks['far'].values())
            assert not any(result['expired'].values()) and not any(result['cleared'].values())
            assert result['restarts'][-1]['bytes'] <= result['restarts'][0]['bytes']
        browser.close()
