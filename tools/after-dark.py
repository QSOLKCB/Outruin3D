"""Night fixtures for an offline checkout or extracted build. Include the effects canvas."""
import base64
import json
import os
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root, out = [Path(p).resolve() for p in sys.argv[1:3]]
out.mkdir(parents=True, exist_ok=True)
views = [
    ('approach', 'rally', 0, 691), ('dip', 'rally', 0, 713), ('glare', 'rally', 0, 713),
    ('fog', 'rally', 0, 755), ('pine', 'rally', 1, 460), ('snow', 'rally', 2, 424),
    ('bay', 'courier', 1, 886), ('city', 'courier', 2, 740), ('handoff', 'courier', 2, 940),
    ('pack', 'relay', 2, 12), ('slide', 'drift', 2, 314), ('patrol', 'pursuit', 0, 748)
]
capture = """([name,mode,route,s])=>{
  const g=mode==='pursuit'?Ruin.pursuit.start(0,1,3):Ruin[mode].start(route);
  const p=g.cars[0],canvas=document.createElement('canvas');
  canvas.width=800;canvas.height=450;
  const ctx=canvas.getContext('2d');
  Object.assign(p,{x:0,v:40,s});
  g.clock=16;
  if(g.rally){
    g.rally.high=['glare','pine','snow'].includes(name);
    g.rally.fog=Ruin.rally.mist(g.r,s,g.level);
  }
  if(g.courier){
    const cars=g.courier.traffic.slice(0,2);
    Object.assign(cars[0],{x:-3,s:s+14,signal:1,van:false});
    Object.assign(cars[1],{x:2,s:s+24,van:true});
    g.courier.traffic=name==='city'?cars:[];
    if(name==='handoff'){p.x=4;p.braking=true;}
  }
  if(g.pursuit)g.cars[1].s=s+25;
  if(g.drift)g.drift.yaw=.32;
  const state=JSON.stringify(g);
  const low=paintTrial(g);
  if(JSON.stringify(g)!==state)throw Error('Render changed '+name);
  const world=document.querySelector('#world');
  ctx.drawImage(world,0,0);
  ctx.drawImage(document.querySelector('#effects'),0,0);
  return [low,world.width,world.height,canvas.toDataURL('image/webp',.94)];
}"""
with sync_playwright() as pw:
    for backend in ['webgl', 'cpu']:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
            '--disable-webgl' if backend == 'cpu' else '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 800, 'height': 450}, reduced_motion='reduce', offline=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(('file:', 'blob:')) else None)
        page.add_init_script(path=Path(__file__).with_name('frames.js'))
        page.goto((root / 'index.html').as_uri())
        for view in views:
            cpu, w, h, data = page.evaluate(capture, view)
            assert cpu == (backend == 'cpu') and (w, h) == (800, 450)
            assert data.startswith('data:image/webp;')
            (out/f'{backend}-{view[0]}.webp').write_bytes(base64.b64decode(data.split(',')[1]))
        if '--posts' in sys.argv:
            page.set_viewport_size({'width': 640, 'height': 360})
            # Give both renderers the new internal size before reading pixels.
            page.evaluate('paintTrial(Ruin.rally.start())')
            results = []
            for fog in (0, .44, .87):
                for high in (False, True):
                    samples = [page.evaluate('args=>fogFrames(...args)', [high, fog, d+6, False, True])
                               for d in (30, 40, 50, 60, 70, 80)]
                    results.append(dict(high=high, fog=fog, pixels=samples))
                    print(backend, fog, high, samples, flush=True)
            (out/f'{backend}-posts.json').write_text(json.dumps(results, indent=2) + '\n')
        assert not errors, errors
        print(browser.version, backend, len(views), 'matched poses')
        browser.close()
