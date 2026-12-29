"""Compare the default chase path at identical poses, alternating two trusted builds."""
import os
from pathlib import Path
import statistics
import sys
from playwright.sync_api import sync_playwright

roots = [Path(arg).resolve() for arg in sys.argv[1:]]
assert len(roots) == 2, 'Pass base and candidate game directories'
instrument = Path(__file__).with_name('frames.js').read_text() + """
window.observeScene=s=>window.scene=s;
window.observePass=p=>{
  const begin=p.begin;
  p.begin=(cam,...args)=>{window.pose=cam;return begin(cam,...args);};
};
localStorage.setItem('outruin3d.sound','off');
window.snapshot=()=>{
  advance(16);
  const g=Ruin.create(0,0,2);
  g.clock=0;
  for(let i=0;i<96;i++)Ruin.step(g,{gas:true,fire:true,steer:.08,boost:true});
  window.measureChase=()=>sampleDraw(()=>scene.draw(g,'run',g.clock,0,false,1));
  for(let i=0;i<4;i++)measureChase();
  const {draws,triangles}=measureChase();
  return [scene.low,g.clock,pose,draws,triangles,world.toDataURL()];
};
"""
with sync_playwright() as pw:
    for cpu in [False, True]:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
            '--disable-webgl' if cpu else '--enable-unsafe-swiftshader'])
        pages = []
        reference = None
        for root in roots:
            page = browser.new_page(offline=True, reduced_motion='no-preference', viewport={'width':640,'height':360})
            page.add_init_script(instrument)
            page.goto((root/'index.html').as_uri())
            snap = page.evaluate('snapshot()')
            assert snap[0] == cpu and (reference is None or snap == reference), 'Mismatched pose, geometry or pixels'
            reference = snap
            pages.append(page)
        samples = [[], []]
        for index in [0,1,1,0]*3:
            samples[index].extend(pages[index].evaluate('Array.from({length:4},()=>measureChase().ms)'))
        print('CPU' if cpu else 'WebGL', 'draws / triangles', reference[3:5], 'base / candidate ms',
              [(round(statistics.median(row),2),round(sorted(row)[-2],2),round(max(row),2)) for row in samples])
        browser.close()
