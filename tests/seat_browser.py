"""Offline real-loop driver and raid handoffs. Only the device snapshots are synthetic."""
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv) > 1 else (root/'index.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-webgl'])
    page = browser.new_page(offline=True, viewport={'width': 800,'height': 500})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script(path=root/'tools/frames.js')
    page.add_init_script("""
      localStorage.setItem('outruin3d.sound','off');
      localStorage.setItem('outruin3d.far','true');
      window.observeScene=s=>window.scene=s;
      window.pad={id:'test',index:0,connected:false,mapping:'standard',axes:[0,0,0,0],
        buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      window.raw={id:'wheel',index:1,connected:false,mapping:'',axes:[0,1,1]};
      navigator.getGamepads=()=>[pad,raw];
      window.pref=(el,v)=>{if(el.type==='checkbox')el.checked=v;else el.value=v;el.oninput();};
    """)
    page.goto(url)
    run, key = page.evaluate, page.keyboard
    run('advance(16);start.click();advance(16);current().clock=10')
    for mode in ['far','close','bonnet','cockpit','chase','far']:
        assert run('cameraMode.value') == mode
        key.press('c')
        run('advance(9)')
    run('pref(cameraMode,"cockpit");pref(still,true);pref(shake,0);pref(flash,0);pref(contrast,true);pref(captions,true);pref(trigger,15)')
    page.reload()
    assert run('cameraMode.value==="cockpit" && still.checked && contrast.checked && +flash.value===0')
    run('advance(16);start.click();advance(16);current().clock=10')
    key.down('d')
    run('advance(9)')
    assert abs(run('current().cars[0].steer')-14/120)<1e-9
    key.down('z')
    run('advance(100)')
    assert run('current().cars[0].steer') == .5
    key.up('d')
    key.up('z')
    key.down('v')
    assert run("advance(50);scene.options.reverse && !current().cars[0].steer")
    key.up('v')
    assert run("advance(16);!scene.options.reverse && battleMirror.offsetWidth>0")
    run("pref(mirrorMode,0);advance(16)")
    assert not page.locator('#battleMirror').is_visible()
    # Held controls on a hot plug must first return to neutral.
    run('pad.axes[0]=1;pad.buttons[7].value=.3;pad.connected=true;advance(100)')
    assert run('!current().cars[0].v && !current().cars[0].steer')
    run('pad.axes[0]=0;pad.buttons[7].value=0;advance(16);pad.buttons[7].value=.3;advance(100)')
    v = run('current().cars[0].v')
    assert v > 0
    key.press('p')
    run('advance(16)')
    key.press('p')
    run('advance(16);advance(100)')
    assert run('current().cars[0].v')<v
    run('pad.buttons[11].pressed=true;advance(16)')
    assert run('scene.options.reverse')
    run('pad.connected=false;advance(16)')
    assert run('panel.open && !scene.options.reverse')
    run('pref(rawWheel,true);raw.connected=true;action.click();advance(16);raw.axes=[.75,-1,1];advance(100)')
    assert run('current().cars[0].steer===.75 && current().cars[0].v>0')
    run('raw.connected=false;advance(16)')
    assert run('panel.open')
    print('PASS saved settings, camera cycle, 1 tick response, half steering, mirror, hot plug and raw pedals')

    # Run each road HUD with both first-person views and the full rear pass.
    run('quit.click();pref(mirrorMode,2)')
    for name in ['start','pursuitStart','flagStart','courierStart','relayStart','rallyStart','driftStart','lastStart']:
        run(f'{name}.click();advance(16)')
        for view in ['bonnet','cockpit']:
            run(f'pref(cameraMode,"{view}");advance(16)')
            key.down('v')
            run('advance(16)')
            key.up('v')
            run('advance(16)')
        run('pauseGame.click();quit.click()')
    print('PASS eight road HUDs, two onboard views and rear view')

    # The road threshold can be above the controller's own pressed threshold.
    # Entering a depot with that much travel must still disarm the trigger.
    run("""pref(trigger,65);pad.connected=true;pad.axes[0]=0;pad.buttons[11].pressed=false;pad.buttons[7].value=0;
        advance(16);start.click();advance(16);current().clock=10;
        current().cars[0].s=current().end*.4;
        pad.buttons[7]={pressed:true,value:.6};advance(16)""")
    key.press('q')
    run('advance(16);advance(16)')
    assert run('current().raid.ammo.loaded===18')
    run('pad.buttons[7]={pressed:false,value:0};advance(16);pauseRaid.click();retry.click();pauseGame.click();quit.click()')
    page.reload()
    run('advance(16)')
    run('raidStart.click();advance(16);window.r=current().raid')
    mouse = page.mouse
    mouse.click(380,250)
    page.wait_for_function("document.pointerLockElement===raidHud", polling=20, timeout=3000)
    run('advance(16)')
    assert run('r.ammo.loaded') == 18
    run("sensitivity.value=150;invert.checked=true;raidHud.dispatchEvent(new MouseEvent('mousemove',{movementY:10,bubbles:true}))")
    pitch = run('r.p.pitch')
    run("invert.checked=false;raidHud.dispatchEvent(new MouseEvent('mousemove',{movementY:10,bubbles:true}))")
    assert abs(pitch-run('r.p.pitch')-.0345)<1e-8
    mouse.down(button='right')
    run('advance(100)')
    assert run('r.ads>0 && r.ammo.loaded===18')
    mouse.down()
    run('advance(16)')
    mouse.up()
    mouse.up(button='right')
    assert run('r.ammo.loaded===17')
    key.press('r')
    run('advance(16)')
    assert run('r.reload>0 && !caption.hidden && caption.textContent.includes("Reloading")')
    for code in 'wasd':
        travel = run('r.travel')
        key.down(code)
        run('advance(60)')
        key.up(code)
        assert run('r.travel')>travel
    run('Object.assign(r.p,{x:r.cases[0].x,z:r.cases[0].z})')
    key.press('e')
    run('advance(16)')
    assert run('r.haul===1')
    key.press('Escape')
    assert run('panel.open')
    page.wait_for_function("!document.pointerLockElement", polling=20, timeout=3000)
    print('PASS capture, ADS, fire, look sensitivity, inversion, WASD, reload, captions, use and Escape')

    page.reload()
    run('advance(16);raidStart.click();advance(16);window.r=current().raid;pad.connected=true;advance(16)')
    run('pad.buttons[6].pressed=true;pad.buttons[7].pressed=true;advance(16)')
    assert run('r.ammo.loaded===17 && r.ads>0')
    run('pad.buttons[6].pressed=pad.buttons[7].pressed=false;advance(200)')
    # Real touch contacts, including a cancel before the first sampled tick.
    client = page.context.new_cdp_session(page)
    client.send('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 5})
    client.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':120,'y':240}]})
    client.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
    def touch(selector, cancel):
        box = page.locator(selector).bounding_box()
        pt = {'id': 1,'x': box['x']+12,'y': box['y']+12}
        client.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[pt]})
        client.send('Input.dispatchTouchEvent', {'type':'touchCancel' if cancel else 'touchEnd','touchPoints':[]})
        run('advance(16)')
        assert not page.locator('.pressed').count()
    for cancel in [True,False]:
        touch('[data-fps=fire]',cancel)
        assert run('r.ammo.loaded')==(17 if cancel else 16)
    run('pauseRaid.click();retry.click();advance(16);current().clock=10')
    for cancel in [True,False]:
        touch('[data-drive=swap]',cancel)
        assert run('current().cars[0].slot')==(0 if cancel else 1)
    assert not errors, errors
    print('PASS pad ADS and fire, cancelled and short touch taps in both modes')
    browser.close()
