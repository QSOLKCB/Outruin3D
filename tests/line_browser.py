"""Serve the source-only inspector under the Pages project path."""
import base64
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
    page.select_option('#course', '0')
    page.select_option('#handling', 'dynamic.v1')
    assert page.input_value('#grip') == '100'
    assert page.locator('#loads div').count() == 4
    page.click('#pb')
    assert 'No compatible' in page.inner_text('#status')
    with page.expect_download() as result:
        page.click('#save')
    data['dynamic'] = json.loads(result.value.path().read_text())['run']
    assert data['dynamic']['tape']['rules'] == 'flags.dynamic.v1'
    if len(sys.argv) > 1:
        page.set_viewport_size({'width': 1280, 'height': 970})
        page.evaluate('scrollTo(0,0)')
        page.screenshot(path=Path(sys.argv[1]) / 'dynamic.png')
    for width in [390, 800, 1280]:
        page.set_viewport_size({'width': width, 'height': 810})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    # The final Classic command coasts to rest short of the line at 140%.
    page.select_option('#course', '2')
    page.select_option('#grip', '140')
    assert 'Did not finish' in page.inner_text('#exp')
    values = page.locator('#summary strong').all_text_contents()
    assert values[:4] == ['DNF', '+12 s', '—', '11 / 22'], values
    assert page.evaluate('JSON.stringify(localStorage)') == saved
    assert not errors, errors
    browser.close()
    server.shutdown()
    print('PASS traces, contact seeking, export, saved ghost isolation, responsive layout')

    # Consume the exported commands through the same 120 Hz game entry point
    # with both real renderers. Capture the approach, then draw impact and finish.
    for software in (False, True):
        args = ['--disable-webgl' if software else '--enable-unsafe-swiftshader']
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=args)
        page = browser.new_page(viewport={'width': 800, 'height': 450}, offline=True, reduced_motion='reduce')
        page.add_init_script(path=root/'tools/frames.js')
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root/'index.html').as_uri())
        for label in ('ref', 'run', 'dynamic'):
            evidence = data[label]
            result = page.evaluate("""tape=>{
              const g=Ruin.flagRun.start(0,0,null,tape.initial.handling);
              g.trial.probe={lateral:tape.percent/100,clearance:Infinity};
              let low,image,contact=null;
              for(let i=0;i<tape.ticks&&!g.done;i++){
                const before=g.trial.cursor;
                Ruin.step(g,tape.commands[Math.floor(i/6)]);
                if(!image && g.cars[0].s>=1600){
                  low=paintTrial(g);
                  image=document.querySelector('#world').toDataURL('image/webp',.91);
                }
                if(g.events.some(e=>e.type==='impact')){
                  contact=i+1;paintTrial(g);
                }
                if(g.trial.cursor!==before||g.done)paintTrial(g);
                g.events.length=0;
              }
              return {low,image,contact,raw:g.clock,splits:g.trial.splits,misses:g.missed};
            }""", evidence['tape'])
            assert result['low'] == software
            assert result['contact'] == (4402 if label == 'run' else None)
            assert result['raw'] == evidence['summary']['raw']
            assert result['misses'] == evidence['summary']['misses']
            assert result['splits'] == [gate['adjusted'] for gate in evidence['gates']]
            if len(sys.argv) > 1 and not software:
                assert result['image'].startswith('data:image/webp;')
                (Path(sys.argv[1]) / f'{label}.webp').write_bytes(base64.b64decode(result['image'].split(',')[1]))
        assert not errors, errors
        browser.close()
        print('PASS reference, 60% adaptive and Dynamic fixed replay', 'CPU' if software else 'WebGL')
