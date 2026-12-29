"""Capture the same handoff approach in both renderers, including the signal layer."""
import base64
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root, out = (Path(arg).resolve() for arg in sys.argv[1:])
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    reference = None
    for cpu in (False, True):
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
            '--disable-webgl' if cpu else '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 800, 'height': 450}, offline=True, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(('file:', 'blob:')) else None)
        page.add_init_script(path=Path(__file__).with_name('frames.js'))
        page.goto((root/'index.html').as_uri())
        result = page.evaluate("""()=>{
          const g=Ruin.courier.start(),p=g.cars[0];
          g.clock=0;
          Object.assign(p,{s:555,x:0,v:36});
          const c={s:580,x:5,lane:2,v:22,van:true,paint:0x478fc0};
          g.courier.traffic=[c];
          for(let i=0;i<96;i++)Ruin.step(g,{gas:true});
          const low=paintTrial(g),image=document.createElement('canvas');
          image.width=800;image.height=450;
          const ctx=image.getContext('2d');
          for(const id of ['world','effects'])ctx.drawImage(document.getElementById(id),0,0,800,450);
          return {low,state:[p.s,p.x,c.s,c.x,c.signal||0],image:image.toDataURL('image/webp',.92)};
        }""")
        assert not errors, errors
        assert result['low'] == cpu
        assert reference is None or result['state'] == reference
        reference = result['state']
        name = 'cpu' if cpu else 'webgl'
        print(browser.version, name, reference)
        (out/f'{name}.webp').write_bytes(base64.b64decode(result['image'].split(',')[1]))
        browser.close()
