"""Matched scenic captures on an offline checkout. No simulation controls or storage writes."""
import base64
import os
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root, out = [Path(p).resolve() for p in sys.argv[1:3]]
out.mkdir(parents=True, exist_ok=True)
# Fixed chase poses on the existing roads. The car is alone to expose the verges.
views = [
    ('pass', 0, 315), ('town', 0, 631), ('bluffs', 0, 1250),
    ('coast', 1, 95), ('bridge', 1, 473), ('haven', 1, 960),
    ('divide', 2, 145), ('market', 2, 740), ('port', 2, 390), ('forest', 0, 450),
    ('snow', 2, 420), ('delivery', 1, 980)
]
capture = """([name,route,s])=>{
  const g=name==='forest'?Ruin.pursuit.start(0,1,2):name==='snow'?Ruin.rally.start(route):
    name==='delivery'?Ruin.courier.start(route):Ruin.create(route);
  const p=g.cars[0];
  Object.assign(p,{x:0,v:48,s});
  g.clock=16;
  if(g.pursuit)g.cars[1].s=s+97;
  else if(Ruin.combat(g)){g.cars=[p];g.gates=[];g.items=[];}
  if(g.rally)g.rally.high=true;
  const state=JSON.stringify(g);
  const cpu=paintTrial(g);
  if(JSON.stringify(g)!==state)throw Error('Render changed '+name);
  const canvas=document.querySelector('#world');
  return [cpu,canvas.width,canvas.height,canvas.toDataURL('image/webp',.94)];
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
        assert not errors, errors
        print(browser.version, backend, len(views), 'matched poses')
        browser.close()
