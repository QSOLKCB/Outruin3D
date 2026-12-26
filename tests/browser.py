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
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: requests.append(r.url))
    page.on('response', lambda r: errors.append(str(r.status)+' '+r.url) if r.status >= 400 else None)
    page.add_init_script(clock)
    page.goto(url)
    def frame(n=1):
        page.evaluate('n=>advance(n)', n)
        assert not errors, errors

    def click(selector):
        page.locator(selector).dispatch_event('click')
        frame()

    frame()
    assert page.locator('#course').inner_text().lower() == 'cinder pass'
    assert page.evaluate("!!document.querySelector('#world').getContext('2d')") == software
    assert page.evaluate("""() => ['#start','#ride','#help','#course','#vehicle'].every(s=>{
       const r=document.querySelector(s).getBoundingClientRect();
       return r.x>=0 && r.right<=innerWidth && r.y>=0 && r.bottom<=innerHeight;
    })""")
    click('#help')
    assert page.locator('#instructions').is_visible()
    page.keyboard.press('Escape')
    assert not page.locator('dialog').is_visible()
    click('#sound')
    for course, vehicle in [('Breaker Bay','Mako XR'),('Neon Divide','Rampart V8'),('Cinder Pass','Jackal GT')]:
        click('[data-route="1"]')
        click('[data-car="1"]')
        assert page.locator('#course').inner_text().lower() == course.lower()
        assert page.locator('#vehicle').inner_text().lower() == vehicle.lower()
    click('#start')
    assert page.locator('#rank').inner_text() == '6'
    assert page.locator('#count').inner_text() == '3'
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
        page.keyboard.down('Space')
        page.keyboard.down('KeyE')
        frame(2)
        assert '3 RKT' in page.locator('#missiles').inner_text()
    assert page.evaluate("document.querySelector('#heat').style.transform") != 'scaleX(0)'
    page.keyboard.press('Escape')
    assert page.locator('dialog').is_visible()
    before = page.locator('#lap').inner_text()
    frame(4)
    assert before == page.locator('#lap').inner_text()
    click('#camera')
    click('#action')
    assert not page.locator('dialog').is_visible()
    click('#pauseGame')
    click('#retry')
    assert page.locator('#speed').inner_text() == '0'
    if software:
        page.set_viewport_size({'width': 740, 'height': 360})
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
        assert page.locator('dialog').is_visible()
    click('#quit')
    assert page.locator('#home').is_visible()
    page.reload()
    frame()
    if software:
        click('[data-route="-1"]')
        assert page.locator('#best').inner_text().lower().startswith('best')
    assert all(r.startswith(url.rsplit('/',1)[0]+'/') for r in requests), requests
    assert not errors, errors
    print('PASS', 'software + touch + full race' if software else 'WebGL + keyboard', url)
    page.close()

with sync_playwright() as playwright:
    for sw in [False, True]:
        args = ['--disable-webgl'] if sw else ['--enable-unsafe-swiftshader']
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=args)
        check(browser,sw)
        browser.close()
