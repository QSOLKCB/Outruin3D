"""Exercise the actual front and mirror passes across section evictions and retries."""
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv) > 1 else (root / 'index.html').as_uri()
observe = """
const resident=new Map(),retired=new WeakSet();
let built=0,passes=[];
window.observeRoad=(base,[,,i,,,options])=>{
  built++;
  resident.set(base,['core',i]);
  const {detail}=options,finish=detail.finish;
  detail.finish=()=>{
    const batch=finish();
    resident.set(batch,['trim',i]);
    return batch;
  };
};
window.observePass=out=>{
  const {begin,draw,release}=out;
  out.begin=(...args)=>{
    passes.push({core:[],trim:[]});
    return begin(...args);
  };
  out.draw=(data,...args)=>{
    if(retired.has(data))throw Error('Retired batch resubmitted');
    const tag=resident.get(data);
    if(tag)passes.at(-1)[tag[0]].push(tag[1]);
    return draw(data,...args);
  };
  out.release=data=>{
    if(!resident.delete(data))throw Error('Unexpected or duplicate release');
    retired.add(data);
    release?.(data);
  };
};
window.driveSections=()=>{
  // The garage is still open. Supply a mirror rectangle as the live HUD would.
  document.getElementById('packMirror').getBoundingClientRect=()=>({x:100,y:4,width:220,height:56});
  const g=Ruin.lastCar.start(0);
  g.clock=15;
  const pictures=[];
  function render(game,s){
    game.cars[0].s=s;
    const state=JSON.stringify(game);
    passes=[];
    const cpu=paintTrial(game);
    if(!cpu && world.getContext('webgl').getError())throw Error('WebGL error during road or mirror pass');
    if(JSON.stringify(game)!==state)throw Error('Simulation changed during draw');
    if(game===g)pictures.push(world.toDataURL());
    return {cpu,built,passes,batches:resident.size};
  }
  const a=render(g,289),b=render(g,382),jump=render(g,1921),back=render(g,289);
  const retry=render(Ruin.lastCar.start(0),289),swap=render(Ruin.create(1),289);
  if(pictures[0]!==pictures[3])throw Error('Return view changed after eviction');
  return {a,b,jump,back,retry,swap};
};
"""
with sync_playwright() as pw:
    for cpu in (False, True):
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
            '--disable-webgl' if cpu else '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 480, 'height': 270}, offline=url.startswith('file:'),
                                reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script(path=root/'tools/frames.js')
        page.add_init_script(observe)
        page.goto(url)
        data = page.evaluate('driveSections()')
        count = 5 if cpu else 8
        assert not errors and data['a']['cpu'] == cpu, errors
        for name, loads in [('a', 1), ('b', 1), ('jump', 2), ('back', 3), ('retry', 4)]:
            frame = data[name]
            assert frame['built'] == loads*count and frame['batches'] == 2*count, frame
            front, mirror = frame['passes']
            section = 20 if name == 'jump' else 3
            assert front['core'] == list(range(section+count-3, section-2, -1))
            assert mirror['core'] == [section, section-1, section-2]
        assert 5 not in data['a']['passes'][0]['trim'] and 5 in data['b']['passes'][0]['trim']
        assert 1 in data['a']['passes'][1]['trim'] and 1 not in data['b']['passes'][1]['trim']
        assert data['swap']['batches'] == 2*(count-1)
        assert data['swap']['built'] == 5*count-1
        print('PASS', 'CPU' if cpu else 'WebGL', 'mirror, detail switch, eviction, return, retry, route swap')
        browser.close()
