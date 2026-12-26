"""Chromium smoke test with real Web Audio, blob workers and a manual game clock."""
import json
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else (Path(__file__).resolve().parents[1] / 'index.html').as_uri()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-webgl'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    errors, requests, workers = [], [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if 'Demolab audio unavailable' in m.text else None)
    page.on('request', lambda r: requests.append(r.url))
    page.on('worker', lambda w: workers.append(w.url))
    page.add_init_script("""
      let callback, now=100;
      window.requestAnimationFrame=f=>callback=f;
      window.frame=(n=1)=>{while(n--)callback(now+=100)};
      window.starts=[];
      const Context=window.AudioContext;
      window.AudioContext=class extends Context {
        constructor(){super(); window.context=this;}
        createBufferSource(){
          const node=super.createBufferSource();
          const start=node.start.bind(node),stop=node.stop.bind(node);
          node.start=(time,offset)=>{
            const buf=node.buffer;
            if(buf.sampleRate!==48000||buf.numberOfChannels!==2||
              !buf.getChannelData(0).some(x=>Math.abs(x)>.01))throw Error('Missing PCM');
            starts.push({time,offset,duration:buf.duration,loop:node.loop});
            const entry=starts.at(-1);
            node.stop=t=>{entry.stopped=true;stop(t)};
            node.addEventListener('ended',()=>entry.ended=true);
            start(time,offset);
          };
          return node;
        }
      };
    """)
    page.goto(url)
    page.evaluate('frame();world.style.display="none"')
    assert page.evaluate('!window.context && !starts.length')
    page.keyboard.press('h')

    def exported(button):
        with page.expect_download() as download:
            page.evaluate("id=>document.getElementById(id).click()", button)
        return json.loads(download.value.path().read_text())

    def select(key):
        page.evaluate("""key=>{
          audition.value=key;
          audition.dispatchEvent(new Event('change'));
          document.getElementById('listen').click();
        }""", key)

    def wait(condition):
        try:
            page.wait_for_function(condition, polling=60, timeout=20000)
        except Exception:
            print(condition, errors, page.evaluate('starts.slice(-8)'), flush=True)
            raise

    # A cancelled cold render must not leak into another preview or into the garage.
    assert page.evaluate("audition.options.length===90")
    select('courier')
    page.evaluate('document.getElementById("listen").click()')
    select('radio/left')
    wait("starts.some(s=>s.duration>1 && s.duration<2)")
    assert page.evaluate("context.state==='running'")
    assert exported('savePatch')['cues'][0]['sound']['text'] == 'Keep left. Roadblock ahead.'
    assert page.evaluate("document.getElementById('audioPrefs').scrollWidth<=audioPrefs.clientWidth")
    select('pursuit')
    wait('starts.filter(s=>s.duration>20).length===2')
    assert page.evaluate('starts.at(-1).time===starts.at(-2).time && starts.at(-1).duration===starts.at(-2).duration')
    for part, button in [('base', 'savePatch'), ('drive', 'saveDrive')]:
        song = exported(button)
        assert song['name'] == 'music-pursuit-' + part
        assert song['cues'][0]['sound']['bpm'] == 124
    page.keyboard.press('Escape')
    assert page.evaluate('starts.every(s=>s.ended||s.stopped)')
    page.evaluate("starts.length=0;document.getElementById('pursuitStart').click();frame(2)")
    wait("()=>{frame();return starts.some(s=>s.loop&&s.duration===1)}")
    wait("()=>{frame(2);return starts.some(s=>s.loop && s.duration>20)}")
    wait("()=>{frame();return starts.some(s=>!s.loop&&s.duration>1)}")
    page.keyboard.press('p')
    assert page.evaluate('starts.every(s=>s.ended||s.stopped)')
    page.evaluate("""engineLevel.value=35;engineLevel.dispatchEvent(new Event('input'))""")
    assert page.evaluate("localStorage.getItem('outruin3d.engineLevel')==='35'")
    page.keyboard.press('p')
    page.evaluate('frame(3)')
    assert page.evaluate('starts.filter(s=>s.loop&&s.duration>20).at(-1).offset>0')
    page.keyboard.press('m')
    count = page.evaluate('starts.length')
    page.evaluate('frame(10)')
    assert page.evaluate('starts.every(s=>s.ended||s.stopped) && starts.length') == count
    assert len(workers) == 2 and all(w.startswith('blob:') for w in workers), workers
    assert not errors, errors
    assert all(r.startswith((url.rsplit('/', 1)[0]+'/', 'blob:')) for r in requests), requests
    print('Demolab · offline soundcheck, cancelled render, stereo stems, pursuit, dispatch, pause/seek, mute OK')
    browser.close()
