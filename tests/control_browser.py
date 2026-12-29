"""Controlled real loop on disk, without a network. Optional extracted index URL."""
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv) > 1 else (root / 'index.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-webgl'])
    page = browser.new_page(viewport={'width': 800, 'height': 500}, offline=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(('file:', 'blob:')) else None)
    page.add_init_script(path=root/'tools/frames.js')
    page.add_init_script("""
        localStorage.setItem('outruin3d.sound','off');
        localStorage.setItem('outruin3d.flags.v1.0.0','{broken');
        window.pad={connected:true,mapping:'standard',axes:[0,0,0,0],
          buttons:Array.from({length:17},()=>({pressed:false}))};
        navigator.getGamepads=()=>pad.connected?[pad]:[];
    """)
    page.goto(url)
    run = page.evaluate
    run("""()=>{
      const tick=Ruin.revs.tick;
      Ruin.revs.tick=(a,g,gas)=>{window.pedal=gas;return tick(a,g,gas);};
    }""")
    key = page.keyboard
    run('advance(16)')
    key.press('t')
    run('advance(16);for(let i=0;i<13;i++)advance(250)')
    assert run('current().trial.best===null')
    start = run('current().clock')
    key.down('w')
    run('advance(1000)')
    delta = run('current().clock')-start
    assert abs(delta-.25) < 1e-9
    print('1 s stall advanced', delta, 's')
    key.down('a')
    key.down('d')
    run('advance(100)')
    assert run('current().cars[0].steer') == 0
    key.up('a')
    run('advance(100)')
    assert run('current().cars[0].steer') == 1
    run('dispatchEvent(new Event("blur"))')
    assert page.locator('#panel').is_visible()
    v = run('current().cars[0].v')
    key.press('p')
    run('advance(16);advance(100)')
    assert run('current().cars[0].v') < v
    key.up('d')
    key.up('w')
    run('pad.axes[0]=.13;advance(150)')
    assert run('current().cars[0].steer') == 0
    run('pad.axes[0]=-.6;pad.buttons[7].pressed=true;pad.buttons[7].value=.4;advance(100)')
    assert run('current().cars[0].steer') == -.6
    assert run('window.pedal') == .4
    key.down('w')
    run('advance(50)')
    assert run('window.pedal') == 1
    key.up('w')
    key.press('p')
    key.press('p')
    v = run('current().cars[0].v')
    run('advance(16);advance(100)')
    assert run('current().cars[0].v') < v
    assert run('window.pedal') == 0
    run('pad.connected=false;dispatchEvent(new Event("gamepaddisconnected"))')
    assert page.locator('#panel').is_visible()
    key.press('p')
    page.set_viewport_size({'width': 420, 'height': 800})
    run('advance(20);advance(100)')
    assert run('current().cars[0].steer') == 0
    if run('document.fullscreenEnabled'):
        key.press('f')
        page.wait_for_function('!!document.fullscreenElement', polling=50, timeout=3000)
        key.press('f')
        page.wait_for_function('!document.fullscreenElement', polling=50, timeout=3000)
        print('Headless fullscreen entered and exited')
    # Inject actual touch contacts and cancel the entire chord.
    client = page.context.new_cdp_session(page)
    client.send('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 5})
    client.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 100, 'y': 400}]})
    client.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    points = []
    for i, name in enumerate(['left', 'brake']):
        box = page.locator(f'[data-drive="{name}"]').bounding_box()
        points.append({'id': i+1, 'x': box['x']+box['width']/2, 'y': box['y']+box['height']/2})
    client.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': points})
    run('advance(100)')
    assert run('current().cars[0].braking && current().cars[0].steer<0')
    client.send('Input.dispatchTouchEvent', {'type': 'touchCancel', 'touchPoints': []})
    run('advance(100)')
    assert run('!current().cars[0].braking && !current().cars[0].steer')
    assert not errors, errors
    browser.close()
    print('PASS pause, device changes, resize, touch cancellation, corrupt storage')
