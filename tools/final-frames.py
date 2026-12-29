"""From the repository root, supply a trusted checkout/extracted game and output folder."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root, out = (Path(p).resolve() for p in sys.argv[1:3])
assert sys.argv[3:] in ([], ['--gpu'], ['--matrix'], ['--matrix', '--gpu'])
out.mkdir(parents=True, exist_ok=True)
tools = Path(__file__).parent
args = {'swift': ['--use-angle=swiftshader','--enable-unsafe-swiftshader'], 'cpu': ['--disable-webgl']}
if '--gpu' in sys.argv:
    args['gpu'] = ['--enable-gpu','--use-angle=gl','--use-gl=angle','--disable-software-rasterizer']
matrix = '--matrix' in sys.argv
scripts = ['frames.js'] + (['field.js', 'final-frames.js'] if matrix else [])


def measure(backend, browser, n):
    errors = []
    page = browser.new_page(viewport={'width': 320 if matrix else 640, 'height': 180 if matrix else 360},
                            reduced_motion='reduce', offline=True)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(('file:', 'blob:')) else None)
    page.add_init_script('\n'.join((tools/s).read_text() for s in scripts))
    page.goto((root/'index.html').as_uri())
    renderer = page.evaluate("""()=>{const gl=world.getContext('webgl');
        return gl?gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL):'CPU'}""")
    print(backend, browser.version, renderer, flush=True)
    if backend == 'gpu':
        assert not any(k in renderer.lower() for k in ['swiftshader','llvmpipe','cpu'])
    if backend == 'swift':
        assert 'SwiftShader' in renderer
    if matrix:
        page.evaluate('advance(16);checkField()')
        rows = []
        while (row := page.evaluate('nextField()')) is not None:
            rows.append(row)
            if len(rows) % 200 == 0:
                print(backend, len(rows), row[0], flush=True)
        extra = page.evaluate('extraField()')
        print(backend, len(rows), 'road entries', len(extra), 'extras', flush=True)
        assert len(rows) == len({tuple(r[0]) for r in rows}) == 1026
        assert len(extra) == 684
        result = [rows, extra]
    else:
        result = page.evaluate('measure()')
        assert result['low'] == (backend == 'cpu')
        assert result['restarts'][-1]['bytes'] <= result['restarts'][0]['bytes']
        result.update(renderer=renderer, browser=browser.version)
    assert not errors, errors
    (out/f'{backend}-{n}.json').write_text(json.dumps(result))
    return result if matrix else result['checks']


with sync_playwright() as pw:
    reference = None
    for name, flags in args.items():
        if matrix and name == 'swift' and 'gpu' in args:
            continue
        for n in range(1 if matrix else 3):
            browser = pw.chromium.launch(args=flags)
            data = measure(name, browser, n)
            if reference is None:
                reference = data
            assert reference == data, f'{name} simulation or camera mismatch'
            browser.close()
