"""Matched Pursuit views and pixel control. Pass checkout and new output directory."""
import base64
import os
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root, out = (Path(arg).resolve() for arg in sys.argv[1:])
out.mkdir(parents=True, exist_ok=True)
capture = """kind=>{
  const trace=kind==='scanner';
  const g=trace?Ruin.career.records(()=>null,()=>{}).launch(1,0,0):Ruin.pursuit.start();
  const q=g.pursuit,[p,t]=g.cars;
  g.clock=8;q.traffic=[];q.spawn=999;
  if(trace)Object.assign(p,{s:253,x:-2,v:61});
  else{
    Object.assign(p,{s:735,x:1,v:48});t.s=1160;
    q.traffic.push({x:2,s:755,lane:2,v:36,van:true,paint:0x478fc0});
  }
  for(let i=0;i<12;i++)Ruin.step(g,{gas:true});
  const canvas=document.createElement('canvas');
  canvas.width=800;canvas.height=450;
  const ctx=canvas.getContext('2d');
  const draw=()=>{
    const before=JSON.stringify(g);
    const low=paintTrial(g);
    if(JSON.stringify(g)!==before)throw Error('Draw mutated simulation');
    for(const id of ['world','effects'])ctx.drawImage(document.getElementById(id),0,0);
    return {low,pixels:ctx.getImageData(0,0,800,450).data};
  };
  const a=draw(),image=canvas.toDataURL('image/webp',.94);
  const c=q.traffic[0],signal=c?.signal||0;
  if(c)c.signal=0;
  const b=draw();
  let changed=0;
  for(let i=0;i<a.pixels.length;i+=4){
    if(Math.max(...[0,1,2].map(j=>Math.abs(a.pixels[i+j]-b.pixels[i+j])))>8)changed++;
  }
  return {low:a.low,pose:[p.s,p.x,c?.s,c?.x,signal],changed,image};
}"""
with sync_playwright() as pw:
    poses = {}
    for cpu in (False, True):
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
            '--disable-webgl' if cpu else '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 800, 'height': 450}, offline=True, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(('file:', 'blob:')) else None)
        page.add_init_script(path=Path(__file__).with_name('frames.js'))
        page.goto((root/'index.html').as_uri())
        for kind in ('merge', 'scanner'):
            result = page.evaluate(capture, kind)
            name = ('cpu' if cpu else 'webgl') + '-' + kind
            assert not errors, errors
            assert result['low'] == cpu and poses.setdefault(kind, result['pose']) == result['pose']
            print(browser.version, name, result['pose'], result['changed'])
            assert bool(result['changed']) == bool(result['pose'][-1])
            (out/f'{name}.webp').write_bytes(base64.b64decode(result['image'].split(',')[1]))
        browser.close()
