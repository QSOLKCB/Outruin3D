"""Drive Ember Gorge twice per renderer through the live pad and mixer."""
from pathlib import Path
import os
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv) > 1 else (root / 'index.html').as_uri()
driver = (root/'tests/rally-driver.js').read_text().replace('export function', 'function')

with sync_playwright() as pw:
    reference = None
    for software in (False, True):
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
            '--disable-webgl' if software else '--enable-unsafe-swiftshader'])
        images = None
        for gain in (85, 0):
            page = browser.new_page(viewport={'width': 640, 'height': 360}, reduced_motion='reduce',
                                    offline=url.startswith('file:'))
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.add_init_script(path=root/'tools/frames.js')
            page.add_init_script(driver + """
              window.rallyDriver=rallyDriver;
              window.pad={connected:true,mapping:'standard',axes:[0,0,0,0],
                buttons:Array.from({length:17},()=>({pressed:false}))};
              navigator.getGamepads=()=>[pad];
            """)
            page.goto(url)
            page.evaluate('advance(16)')
            page.click('#help')
            page.select_option('#handling', 'dynamic.v1')
            page.evaluate("""gain=>{
              radioLevel.value=gain;
              radioLevel.dispatchEvent(new Event('input'));
            }""", gain)
            page.click('#action')
            page.click('#rallyStart')
            result = page.evaluate("""()=>{
              advance(16);
              const g=current(),p=g.cars[0],q=g.rally,frames=[],checks=[];
              // Skip rasterisation between checkpoints. The real loop still
              // samples the pad and delivers events to the mixer each frame.
              world.style.display='none';
              for(let i=0;i<2000&&!g.done;i++){
                const u=rallyDriver(g);
                pad.axes[0]=u.steer;
                pad.buttons[7].pressed=u.gas;
                pad.buttons[6].pressed=u.brake;
                pad.buttons[2].pressed=u.high!==q.high;
                advance(50);
                if(p.s>=[690,755][checks.length]){
                  checks.push([g.clock,p.s,q.fog,q.call?.key]);
                  world.style.display='';
                  const high=q.high;
                  for(q.high of [false,true]){
                    paintTrial(g);
                    frames.push(world.toDataURL());
                  }
                  q.high=high;
                  world.style.display='none';
                }
              }
              world.style.display='';
              const low=paintTrial(g);
              return {low,frames,state:[g.handling,g.done,checks,q.splits,q.hits,q.penalty]};
            }""")
            assert not errors, errors
            assert result['low'] == software
            state = result['state']
            assert state[:2] == ['dynamic.v1', True] and len(state[3]) == 3
            assert state[2][0][2] == 0 and state[2][0][3].startswith('fog') and state[2][1][2] > .5
            if reference:
                assert state == reference
            reference = state
            assert len(set(result['frames'])) == 4
            if images:
                assert images == result['frames']
            images = result['frames']
            print('PASS', 'CPU' if software else 'WebGL', gain, state, flush=True)
            page.close()
        browser.close()
