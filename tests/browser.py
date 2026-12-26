"""Optional Chromium smoke and end-to-end checks with an explicit animation clock."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else (Path(__file__).resolve().parents[1] / 'index.html').as_uri()
clock = """
let frameTime = 100, callbacks = [];
window.requestAnimationFrame = f => callbacks.push(f);
window.advance = (n, ms=200) => {
  for (let i = 0; i < n; i++) {
    const work = callbacks;
    callbacks = [];
    frameTime += ms;
    for(const f of work) f(frameTime);
  }
};
"""

def check(browser, software):
    page = browser.new_page(viewport={'width': 390 if software else 1280, 'height': 844 if software else 720},
                            has_touch=software, reduced_motion='reduce')
    errors = []
    requests = []
    workers = set()
    page.on('worker', lambda w: workers.add(w.url))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: requests.append(r.url))
    page.on('response', lambda r: errors.append(str(r.status)+' '+r.url) if r.status >= 400 else None)
    page.add_init_script(clock)
    page.goto(url)
    def frame(n=1):
        # Bound the queue of full-screen draws on synchronous software WebGL.
        while n > 0:
            batch = min(n, 4 if not software else 20)
            page.evaluate('n=>advance(n)', batch)
            assert not errors, errors
            n -= batch

    def click(selector):
        page.locator(selector).dispatch_event('click')
        frame()

    frame()
    assert page.locator('#course').inner_text().lower() == 'cinder pass'
    assert page.evaluate("!!document.querySelector('#world').getContext('2d')") == software
    assert page.evaluate("""() => ['#start','#raidStart','#pursuitStart','#careerStart','#flagStart','#courierStart','#relayStart','#rallyStart','#driftStart','#lastStart','#ride','#help','#course','#vehicle'].every(s=>{
       const r=document.querySelector(s).getBoundingClientRect();
       return r.x>=0 && r.right<=innerWidth && r.y>=0 && r.bottom<=innerHeight;
    })""")
    assert page.locator('#levelName').inner_text().lower() == 'rival'
    page.keyboard.press('g')
    frame()
    assert page.locator('#levelName').inner_text().lower() == 'redline'
    click('#level')
    assert page.locator('#levelName').inner_text().lower() == 'tour'
    click('#level')
    click('#help')
    assert page.locator('#instructions').is_visible()
    assert page.locator('#audioPrefs').is_visible()
    assert page.locator('#radioLevel').is_visible()
    page.locator('#sirenLevel').evaluate("""s=>{
        s.value=0;s.dispatchEvent(new Event("input"));
    }""")
    assert page.evaluate("localStorage.getItem('outruin3d.sirenLevel')") == '0'
    page.keyboard.press('Escape')
    assert not page.locator('#panel').is_visible()
    click('#sound')
    for course, vehicle in [('Breaker Bay','Mako XR'),('Neon Divide','Rampart V8'),('Cinder Pass','Jackal GT')]:
        click('[data-route="1"]')
        click('[data-car="1"]')
        assert page.locator('#course').inner_text().lower() == course.lower()
        assert page.locator('#vehicle').inner_text().lower() == vehicle.lower()
    if not software:
        page.set_viewport_size({'width': 800, 'height': 450})
    # Unarmed on both paths, including after a pause or a case restart.
    if software:
        page.locator('#pursuitStart').tap()
    else:
        page.keyboard.press('v')
    frame()
    assert page.locator('#patrolHud').is_visible()
    assert page.locator('#weapons').is_hidden()
    assert page.locator('#callSign').inner_text().lower() == 'phantom runner'
    assert page.locator('#gap').inner_text().lower() == '460 m'
    assert page.locator('#rear').is_visible()
    assert page.evaluate("""()=>{
        const rect=id=>document.getElementById(id).getBoundingClientRect();
        const m=rect('rear');
        return m.width>100 && ['tracker','patrolClock','pauseGame'].every(id=>{
            const b=rect(id);
            return m.top>=b.bottom || m.bottom<=b.top || m.right<=b.left || m.left>=b.right;
        });
    }""")
    assert page.locator('#stop').is_hidden()
    page.keyboard.press('q')
    page.keyboard.press('4')
    page.keyboard.press('e')
    frame()
    assert page.locator('#raidHud').is_hidden()
    assert page.locator('#patrolHud').is_visible()
    if software:
        assert page.locator('#touch button:visible').count() == 4
        frame(16)
        # Captions must still work under master mute.
        assert page.locator('#comms').is_visible()
        assert page.locator('#speaker').text_content() == 'Dispatch'
        assert 'Pursuit' in page.locator('#message').text_content()
        page.locator('[data-drive="boost"]').tap()
        frame(2)
        assert '×2' in page.locator('#boostName').inner_text()
        before = page.locator('#timeLeft').inner_text()
        click('#pauseGame')
        frame(6)
        assert page.locator('#timeLeft').inner_text() == before
        page.locator('#radioLevel').evaluate("""s=>{
            s.value=35;s.dispatchEvent(new Event("input"));
        }""")
        assert page.evaluate("localStorage.getItem('outruin3d.radioLevel')") == '35'
        click('#retry')
        assert page.locator('#comms').is_hidden()
        assert page.locator('#timeLeft').inner_text().lower() == '70s'
        assert '×3' in page.locator('#boostName').inner_text()
    click('#pauseGame')
    click('#quit')
    assert page.locator('#home').is_visible()
    assert page.locator('#rear').is_hidden()
    # The solo run owns its clock and records, even with the master muted.
    if software:
        page.locator('#flagStart').tap()
    else:
        page.keyboard.press('t')
    frame()
    assert page.locator('#flagHud').is_visible()
    assert page.locator('#weapons').is_hidden()
    assert page.locator('#gateGuide').is_hidden()
    assert page.locator('#stop').is_hidden()
    assert page.locator('#patrolHud').is_hidden()
    if software:
        assert page.locator('#touch button:visible').count() == 3
    page.keyboard.press('q')
    page.keyboard.down('w')
    frame(22)
    assert page.locator('#raidHud').is_hidden()
    frozen = page.locator('#trialTime').text_content()
    assert frozen != '0:00.00'
    click('#pauseGame')
    frame(3)
    assert page.locator('#trialTime').text_content() == frozen
    assert page.locator('#showTrace').is_checked()
    click('#showTrace')
    assert page.evaluate("localStorage.getItem('outruin3d.ghost')") == 'off'
    click('#retry')
    assert page.locator('#trialTime').text_content() == '0:00.00'
    page.keyboard.up('w')
    page.keyboard.press('g')
    assert page.evaluate("localStorage.getItem('outruin3d.ghost')") == 'on'
    if software:
        # Touch auto-throttle completes a deliberately imperfect first run.
        frame(320)
        assert page.locator('#heading').text_content() == 'Personal best'
        assert 'Adjusted time' in page.locator('#results').text_content()
        saved = page.evaluate("JSON.parse(localStorage.getItem('outruin3d.flags.v1.0.0'))")
        assert saved['misses'] > 0 and len(saved['trace']) > 100
        click('#action')
        assert page.locator('#traceStatus').text_content() == 'PB ghost'
        assert page.locator('#trialTime').text_content() == '0:00.00'
    click('#pauseGame')
    click('#quit')
    assert page.locator('#home').is_visible()
    assert page.locator('#flagHud').is_hidden()
    # A missed drop never submits a score, and retry resets the delivery clock.
    if software:
        page.locator('#courierStart').tap()
    else:
        page.keyboard.press('n')
    frame()
    assert page.locator('#courierHud').is_visible()
    for selector in ['#weapons', '#flagHud', '#stop', '#gateGuide', '#patrolHud']:
        assert page.locator(selector).is_hidden()
    assert page.locator('#address').text_content() == 'Ember Yard'
    assert page.locator('#conditionMeter').get_attribute('aria-valuenow') == '100'
    assert page.locator('#due').text_content() == '27.0s'
    page.keyboard.press('q')
    frame(22)
    assert page.locator('#raidHud').is_hidden()
    frozen = page.locator('#due').text_content()
    assert frozen != '27.0s'
    click('#pauseGame')
    frame(4)
    assert page.locator('#due').text_content() == frozen
    click('#retry')
    assert page.locator('#due').text_content() == '27.0s'
    if software:
        assert page.locator('#touch button:visible').count() == 3
        frame(130)
        assert page.locator('#heading').text_content() == 'Missed delivery'
        assert page.locator('#action').text_content() == 'Retry drop'
        assert page.evaluate("localStorage.getItem('outruin3d.courier.v1.0.0.1')") is None
        click('#action')
        assert page.locator('#condition').text_content() == '100%'
    click('#pauseGame')
    click('#quit')
    assert page.locator('#home').is_visible()
    # Rolling start with an empty tank. The only charge comes from the wake.
    if software:
        page.locator('#relayStart').tap()
    else:
        page.keyboard.press('r')
    frame()
    assert page.locator('#relayHud').is_visible()
    for selector in ['#weapons', '#flagHud', '#courierHud', '#stop', '#gateGuide', '#patrolHud']:
        assert page.locator(selector).is_hidden()
    assert page.locator('#relayRank').text_content() == '11'
    assert page.locator('#boostValue').text_content() == '0%'
    page.keyboard.press('q')
    page.keyboard.down('w')
    frame(20)
    assert page.locator('#raidHud').is_hidden()
    assert page.locator('#towRate').text_content().startswith('+')
    charge = int(page.locator('#boostValue').text_content()[:-1])
    assert charge >= 20
    if software:
        assert page.locator('#touch button:visible').count() == 4
        bounds = page.locator('[data-drive="boost"]').bounding_box()
        relay_touch = page.context.new_cdp_session(page)
        relay_touch.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[
            dict(id=1,x=bounds['x']+10,y=bounds['y']+10)]))
    else:
        page.keyboard.down('Shift')
    frame(2)
    assert int(page.locator('#boostValue').text_content()[:-1]) < charge
    if software:
        relay_touch.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        relay_touch.detach()
    else:
        page.keyboard.up('Shift')
    page.keyboard.up('w')
    frozen = page.locator('#relayTime').text_content()
    click('#pauseGame')
    frame(4)
    assert page.locator('#relayTime').text_content() == frozen
    click('#retry')
    assert page.locator('#boostValue').text_content() == '0%'
    assert page.locator('#links').text_content() == '×0'
    click('#pauseGame')
    click('#quit')
    assert page.locator('#home').is_visible()
    # Solo night stage. Lights work during the countdown and muted calls
    # still appear at the same distance on keyboard and touch.
    if software:
        page.locator('#rallyStart').tap()
    else:
        page.keyboard.press('b')
    frame()
    assert page.locator('#rallyHud').is_visible()
    for selector in ['#weapons', '#stop', '#gateGuide', '#relayHud', '#courierHud']:
        assert page.locator(selector).is_hidden()
    assert page.locator('#stageName').text_content() == 'Ember Gorge'
    assert page.locator('#stageTime').text_content() == '0:00.00'
    assert page.locator('#paceCaption').text_content() == 'Stand by'
    assert page.locator('#beamState').text_content() == 'Low beam'
    if software:
        assert page.locator('#touch button:visible').count() == 4
        page.locator('[data-drive="boost"]').tap()
    else:
        page.keyboard.down('Space')
        page.keyboard.down('Space')
        page.keyboard.up('Space')
    frame()
    assert page.locator('#beamState').text_content() == 'High beam'
    page.keyboard.press('q')
    page.keyboard.down('w')
    frame(36)
    page.keyboard.up('w')
    assert page.locator('#raidHud').is_hidden()
    assert page.locator('#paceCaption').text_content() == 'Easy right.'
    frozen = page.locator('#stageTime').text_content()
    assert frozen != '0:00.00'
    click('#pauseGame')
    frame(3)
    assert page.locator('#stageTime').text_content() == frozen
    click('#retry')
    assert page.locator('#stageTime').text_content() == '0:00.00'
    assert page.locator('#beamState').text_content() == 'Low beam'
    click('#pauseGame')
    click('#quit')
    assert page.locator('#home').is_visible()
    # Career starts independently from the classic shift. Locked previews
    # cannot launch and abandoned investigations leave the casebook intact.
    if software:
        page.locator('#careerStart').tap()
    else:
        page.keyboard.press('k')
    frame()
    assert page.locator('#casebook').is_visible()
    assert page.locator('#rankName').text_content() == 'Constable'
    assert page.locator('#alias').text_content() == 'Switch'
    assert 'scanners' in page.locator('#assignmentGoal').text_content()
    assert page.locator('#suspectPhoto').evaluate("""el => {
        const px=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
        return px.some((v,i)=>i%4===0 && v>170 && px[i+1]<130);
    }""")
    page.keyboard.press('ArrowDown')
    assert page.locator('#deploy').is_disabled()
    page.keyboard.press('ArrowUp')
    click('[data-part="2"]')
    assert page.locator('#deploy').is_disabled()
    page.keyboard.press('1')
    assert page.locator('#deploy').is_enabled()
    if software:
        page.locator('#deploy').tap()
    else:
        page.keyboard.press('Enter')
    frame()
    assert page.locator('#phase').text_content() == 'Trace'
    assert page.locator('#weapons').is_hidden()
    assert page.locator('#stop').is_hidden()
    assert page.locator('#laneMap').get_attribute('class') == 'scanning'
    if software:
        assert page.locator('#touch button:visible').count() == 4
        frame(16)
        assert 'Trace' in page.locator('#message').text_content()
    click('#pauseGame')
    frozen = page.locator('#timeLeft').text_content()
    frame(3)
    assert page.locator('#timeLeft').text_content() == frozen
    click('#retry')
    assert page.locator('#gap').text_content() == '340 m'
    click('#pauseGame')
    click('#quit')
    assert page.locator('#casebook').is_visible()
    assert page.locator('#serviceTotal').text_content().startswith('0 / 5')
    click('#leaveBook')
    assert page.locator('#home').is_visible()
    # Last Car Running has a separate mirror, threat indicator and records.
    if software:
        page.locator('#lastStart').tap()
    else:
        page.keyboard.press('l')
    frame()
    assert page.locator('#lastHud').is_visible()
    assert page.locator('#packMirror').is_visible()
    for selector in ['#weapons', '#hint', '#stop', '#gateGuide', '#patrolHud', '#driftHud']:
        assert page.locator(selector).is_hidden()
    if software:
        assert page.locator('#touch button:visible').count() == 4
    assert page.locator('#cutRank').text_content() == '6'
    assert page.locator('#safetyGap').text_content() == '8.0 m'
    assert page.locator('#safetyCue').text_content() == 'Pass VOLT'
    page.keyboard.press('q')
    page.keyboard.down('w')
    page.keyboard.down('Shift')
    frame(20)
    page.keyboard.up('Shift')
    page.keyboard.up('w')
    assert page.locator('#raidHud').is_hidden()
    assert page.locator('#boostValue').text_content() != '50%'
    click('#pauseGame')
    frozen = page.locator('#cutRange').text_content()
    frame(3)
    assert page.locator('#cutRange').text_content() == frozen
    click('#retry')
    assert page.locator('#cutRange').text_content() == '960 m'

    def fast_forward(n):
        # Keep physics and inputs at normal cadence, skipping the intermediate draws.
        page.evaluate("""n=>{
          const road=document.querySelector('#world');
          road.style.display='none';advance(n);road.style.display='';advance(1);
        }""", n)
        assert not errors, errors

    page.keyboard.down('s')
    fast_forward(130)
    page.keyboard.up('s')
    assert page.locator('#heading').text_content() == 'Eliminated'
    assert 'Place 6 / 6' in page.locator('#results').text_content()
    assert page.evaluate("localStorage.getItem('outruin3d.last.v1.0.0.1')") is None
    click('#action')
    assert page.locator('#lastHud').is_visible()
    click('#pauseGame')
    click('#quit')
    assert page.locator('#packMirror').is_hidden()

    # Win on Tour. Switching cars and class must select independent records.
    click('#level')
    click('#level')
    click('#lastStart')
    page.keyboard.down('w')
    page.keyboard.down('Shift')
    fast_forward(110)
    assert page.locator('#cutField').text_content() == ' / 5'
    assert page.locator('#gapLabel').text_content() == 'Cushion'
    fast_forward(320)
    page.keyboard.up('Shift')
    page.keyboard.up('w')
    assert page.locator('#heading').text_content() == 'Last car running'
    assert 'Personal best' in page.locator('#results').text_content()
    click('#quit')
    assert ':' in page.locator('#lastBest').text_content()
    click('[data-car="1"]')
    assert '5 cuts' in page.locator('#lastBest').text_content()
    click('[data-car="-1"]')
    click('#level')
    assert '5 cuts' in page.locator('#lastBest').text_content()
    # Drift through the first marked bend with ordinary controls.
    if software:
        page.locator('#driftStart').tap()
    else:
        page.keyboard.press('x')
    frame()
    assert page.locator('#driftHud').is_visible()
    assert page.locator('#driftRoute').text_content() == 'Mesa Sweep'
    for selector in ['#weapons', '#rallyHud', '#gateGuide', '#stop', '#patrolHud']:
        assert page.locator(selector).is_hidden()
    page.keyboard.down('w')
    frame(49)
    if software:
        assert page.locator('#touch button:visible').count() == 4
        cdp = page.context.new_cdp_session(page)
        points = []
        for i, control in enumerate(['right', 'boost']):
            box = page.locator('[data-drive="'+control+'"]').bounding_box()
            points.append(dict(id=i+1, x=box['x']+12, y=box['y']+12))
        cdp.send('Input.dispatchTouchEvent', dict(type='touchStart', touchPoints=points))
    else:
        page.keyboard.down('d')
        page.keyboard.down('Shift')
    frame(3)
    assert page.locator('#slipAngle').text_content() != '0°'
    if software:
        cdp.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[]))
    else:
        page.keyboard.up('Shift')
        page.keyboard.up('d')
    frame(2)
    assert page.locator('#driftPocket').text_content() != '+0'
    frame(13)
    page.keyboard.up('w')
    assert page.locator('#driftScore').text_content() != '0'
    assert page.locator('#driftFactor').text_content() == '×2'
    click('#pauseGame')
    frozen = page.locator('#bendRange').text_content()
    frame(3)
    assert page.locator('#bendRange').text_content() == frozen
    click('#retry')
    assert page.locator('#driftScore').text_content() == '0'
    assert page.locator('#driftFactor').text_content() == '×1'
    click('#pauseGame')
    click('#quit')
    assert page.locator('#home').is_visible()
    # A raid via visible controls. No level skips, state edits or shortcuts.
    click('#raidStart')
    assert page.locator('#raidHud').is_visible()
    assert page.locator('#ammo').inner_text() == '18'
    if software:
        cdp = page.context.new_cdp_session(page)
        bounds = page.locator('[data-fps="fire"]').bounding_box()
        points = [dict(id=1,x=60,y=480),dict(id=2,x=bounds['x']+9,y=bounds['y']+9)]
        cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=points))
        frame()
        cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        assert page.locator('.pressed').count() == 0
    else:
        page.mouse.click(530,300)
        page.wait_for_function("document.pointerLockElement?.id==='raidHud'", polling=20)
        frame()
        assert page.locator('#ammo').inner_text() == '18'
        page.mouse.down()
        frame()
        page.mouse.up()
    remaining = int(page.locator('#ammo').inner_text())
    assert remaining < 18
    if software:
        bounds = page.locator('[data-fps="swap"]').bounding_box()
        page.touchscreen.tap(bounds['x']+12,bounds['y']+12)
    else:
        page.mouse.wheel(0,100)
        page.wait_for_timeout(100)
    frame(2)
    assert page.locator('#ammo').inner_text() == '6'
    for key, name, count in [('3','kite 36',36),('4','ion pike',4),('1','vektor ar',remaining)]:
        page.keyboard.press(key)
        frame(2)
        assert page.locator('#rifle').inner_text().lower() == name
        assert int(page.locator('#ammo').inner_text()) == count
    page.keyboard.press('p')
    assert page.locator('#aimPrefs').is_visible()
    assert page.locator('#audioPrefs').is_visible()
    assert page.locator('#sirenLevel').input_value() == '0'
    assert page.locator('#camera').is_hidden()
    click('#retry')
    assert page.locator('#health').inner_text() == '120'
    click('#pauseGame')
    click('#quit')
    page.keyboard.press('ControlLeft+q')
    assert page.locator('#home').is_visible()
    page.keyboard.press('q')
    frame()
    def hold(key,n):
        page.keyboard.down(key)
        frame(n)
        page.keyboard.up(key)
    # At ADS walking speed one second puts us beside the armour case.
    # At normal speed we overshoot it, and ignoring Ctrl leaves us at spawn.
    page.keyboard.down('ControlLeft')
    page.keyboard.down('ArrowUp')
    page.keyboard.down('Space')
    frame(5)
    page.keyboard.up('Space')
    page.keyboard.up('ArrowUp')
    assert int(page.locator('#ammo').inner_text()) < 18
    assert 'ARMOUR' in page.locator('#prompt').inner_text().upper()
    page.keyboard.press('e')
    page.keyboard.up('ControlLeft')
    frame()
    assert '1 OF 3' in page.locator('#depotName').inner_text().upper()
    page.keyboard.press('r')
    frame()
    assert page.locator('#rifle').inner_text().lower() == 'reloading'
    hold('w',4)
    hold('d',3)
    hold('w',17)
    hold('a',3)
    page.keyboard.down('Shift')
    hold('w',16)
    page.keyboard.up('Shift')
    assert 'EXTRACT' in page.locator('#prompt').inner_text().upper()
    page.keyboard.press('e')
    frame()
    assert page.locator('#heading').inner_text().lower() == 'extracted'
    click('#action')
    assert page.locator('#hud').is_visible()
    assert page.locator('#health').inner_text() == '165'
    assert page.locator('#count').inner_text() == '3'
    click('#pauseGame')
    click('#quit')
    if not software:
        page.set_viewport_size({'width': 960, 'height': 540})
    click('#start')
    assert page.locator('#patrolHud').is_hidden()
    assert page.locator('#weapons').is_visible()
    assert page.locator('#rank').inner_text() == '6'
    assert page.locator('#count').inner_text() == '3'
    if software:
        buttons = page.locator('#touch button')
        assert buttons.count() == 7
        for button in buttons.all():
            bounds = button.bounding_box()
            assert bounds['x'] >= 0 and bounds['x']+bounds['width'] <= 390
        page.locator('[data-drive="swap"]').tap()
    else:
        page.keyboard.press('r')
    frame()
    assert 'emp' in page.locator('#loadout').inner_text().lower()
    for key, name in [('3','mine'),('4','coil'),('1','seeker')]:
        page.keyboard.press(key)
        frame()
        assert name in page.locator('#loadout').inner_text().lower()
    if not software:
        page.keyboard.down('KeyW')
    frame(16)
    assert int(page.locator('#speed').inner_text()) > 0
    if software:
        # Actual touch events including simultaneous steer and fire.
        cdp = page.context.new_cdp_session(page)
        points = []
        for i, action in enumerate(('left','fire')):
            bounds = page.locator('[data-drive="'+action+'"]').bounding_box()
            points.append(dict(id=i+1,x=bounds['x']+16,y=bounds['y']+16))
        cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=points))
        frame(2)
        assert page.locator('.pressed').count() == 2
        cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        frame()
        assert page.locator('.pressed').count() == 0
    else:
        page.mouse.move(541,349)
        page.mouse.down()
        page.mouse.click(541,349,button='right')
        frame(2)
        page.mouse.up()
        assert '3 RKT' in page.locator('#missiles').inner_text()
    assert page.evaluate("document.querySelector('#heat').style.transform") != 'scaleX(0)'
    page.keyboard.press('Escape')
    assert page.locator('#panel').is_visible()
    before = page.locator('#lap').inner_text()
    frame(4)
    assert before == page.locator('#lap').inner_text()
    click('#camera')
    click('#action')
    assert not page.locator('#panel').is_visible()
    click('#pauseGame')
    click('#retry')
    assert page.locator('#speed').inner_text() == '0'
    if software:
        page.set_viewport_size({'width': 740, 'height': 360})
        for n in range(14):
            frame(20)
            if page.locator('#stop').is_visible():
                break
        assert page.locator('#stop').is_visible()
        before = [page.locator(s).inner_text() for s in ('#lap','#speed','#remain','#health')]
        click('#stop')
        frame(4)
        assert page.locator('#raidHud').is_visible()
        click('#pauseRaid')
        click('#retry')
        assert page.locator('#stop').is_hidden()
        assert before == [page.locator(s).inner_text() for s in ('#lap','#speed','#remain','#health')]
        click('#pauseGame')
        click('#retry')
        page.keyboard.down('Space')
        page.keyboard.down('Shift')
        page.keyboard.down('KeyE')
        for n in range(30):
            frame(20)
            if page.locator('#results').is_visible():
                break
        result = page.locator('#results').inner_text()
        print(result)
        assert 'Personal best' in result and 'YOU' in result
        click('#action')
        assert page.locator('#where').inner_text().lower() == 'breaker bay'
        click('#pauseGame')
    else:
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        assert page.locator('#panel').is_visible()
    click('#quit')
    assert page.locator('#home').is_visible()
    page.reload()
    frame()
    if software:
        click('[data-route="-1"]')
        assert page.locator('#best').inner_text().lower().startswith('best')
        click('#level')
        assert not page.locator('#best').inner_text()
        click('#level')
        click('#level')
        assert page.locator('#best').inner_text().lower().startswith('best')
    if software:
        page.evaluate('''() => {
          window.pressed = [];
          navigator.getGamepads = () => [{connected:true,mapping:'standard',axes:[0,0,0,0],
            buttons:Array.from({length:17},(_,i)=>({pressed:window.pressed.includes(i)}))}];
        }''')
        def buttons(*down):
            page.evaluate('keys=>window.pressed=keys', list(down))
            frame()

        buttons(8)
        assert page.locator('#lastHud').is_visible()
        buttons()
        buttons(7,2)
        frame(18)
        assert page.locator('#boostName').text_content() == 'Boosting'
        buttons()
        click('#pauseGame')
        click('#quit')
        buttons(10)
        assert page.locator('#casebook').is_visible()
        buttons(13)
        assert page.locator('#deploy').is_disabled()
        buttons(12)
        assert page.locator('#deploy').is_enabled()
        buttons(1)
        assert page.locator('#casebook').is_hidden()
        buttons()
        buttons(5)
        assert page.locator('#levelName').inner_text().lower() == 'redline'
        buttons()
        buttons(0)
        buttons()
        frame(16)
        buttons(5)
        assert 'emp' in page.locator('#loadout').inner_text().lower()
        buttons(1)
        assert 'jammed' in page.locator('#notice').inner_text().lower()
        buttons()
        frame(40)
        assert page.locator('#gateGuide').is_visible()
        assert 'left' in page.locator('#gateLane').inner_text().lower()
        click('#pauseGame')
        click('#quit')
        click('#level')
        click('#level')

        # A held throttle must be released before it can fire in the depot.
        buttons(4,7)
        frame(2)
        assert page.locator('#raidHud').is_visible()
        assert page.locator('#ammo').inner_text() == '18'
        page.evaluate('window.pressed=[]')
        frame()
        page.evaluate('window.pressed=[7]')
        frame()
        assert int(page.locator('#ammo').inner_text()) < 18
        page.evaluate('window.pressed=[5]')
        frame(3)
        assert page.locator('#ammo').inner_text() == '6'
        page.evaluate('window.pressed=[9]')
        frame()
        assert page.locator('#heading').inner_text().lower() == 'raid paused'
    if not software:
        # The same RT press starts Drift and drives away. Follow only the
        # displayed bend cues at 20 Hz, skipping draws during this replay.
        page.evaluate("""() => {
            const pad={connected:true,mapping:'standard',axes:[0,0,0,0],
              buttons:Array.from({length:17},(_,i)=>({pressed:i===7}))};
            navigator.getGamepads=()=>[pad];
            const canvas=document.querySelector('#world');
            canvas.style.display='none';
            advance(1,50);
            let last='',remaining=0;
            for(let i=0;i<1050 && !document.querySelector('#panel').open;i++){
              const bend=document.querySelector('#bendNumber').textContent;
              if(bend!==last && document.querySelector('#bendRange').textContent.startsWith('Zone')){
                remaining=11;last=bend;
              }
              const pull=remaining>0;
              if(pull)remaining--;
              pad.buttons[2].pressed=pull;
              pad.axes[0]=pull?(bend.startsWith('Right')?1:-1):0;
              advance(1,50);
            }
            canvas.style.display='';
        }""")
        assert page.locator('#heading').text_content() == 'Gold'
        assert 'Clean exits × 8' in page.locator('#results').text_content()
        click('#action')
        assert page.locator('#driftScore').text_content() == '0'
        page.reload()
        frame()
        assert '49,508 pts' in page.locator('#driftBest').text_content()
        click('[data-car="1"]')
        assert '8 bends' in page.locator('#driftBest').text_content()
        click('[data-car="-1"]')
    # Choosing a difficulty before mute creates the local Demolab effects worker.
    assert all(r.startswith(url.rsplit('/',1)[0]+'/') or
               (r.startswith('blob:') and r in workers) for r in requests), requests
    assert not errors, errors
    print('PASS', 'software + touch + full race' if software else 'WebGL + keyboard', url)
    page.close()

with sync_playwright() as playwright:
    for sw in [False, True]:
        args = ['--disable-webgl'] if sw else ['--enable-unsafe-swiftshader']
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=args)
        check(browser,sw)
        browser.close()
