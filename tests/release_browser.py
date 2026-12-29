"""Optional release checks for layout, input handoff and storage-denied runs."""
import os
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv) > 1 else (root / 'index.html').as_uri()
sizes = [
    (320, 568), (360, 640), (375, 667), (390, 844), (600, 800), (720, 720),
    (820, 1180), (930, 1000), (568, 320), (640, 480), (667, 375), (740, 360),
    (800, 600), (844, 390), (853, 480), (915, 640), (1024, 576), (1024, 600),
    (1024, 768), (1280, 681), (1280, 720), (1366, 768), (1440, 900),
    (1600, 930), (1920, 1080)
]
clock = """
let now=100, render;
window.requestAnimationFrame=f=>render=f;
window.frame=(ms=50)=>render(now+=ms);
"""
layout = """()=>{
  const issues=[];
  function check(name,selector){
    const elements=Array.from(document.querySelectorAll(selector));
    const boxes=elements.map(el=>[el,el.getBoundingClientRect()]).filter(([,r])=>r.width*r.height);
    boxes.forEach(([el,r],i)=>{
      const key=el.id||el.dataset.drive||el.dataset.fps||el.nodeName;
      if(r.x<-.1||r.y<-.1||r.right>innerWidth+.1||r.bottom>innerHeight+.1)
        issues.push([name,key,'clipped']);
      if(el.tagName==='BUTTON'&&el.scrollWidth>el.clientWidth+3)issues.push([name,key,'overflow']);
      for(const [other,s] of boxes.slice(i+1)){
        if(s.top<r.bottom-1&&s.left<r.right-1&&s.right>r.left+1&&s.bottom>r.top+1)
          issues.push([name,key,'overlaps',other.id||other.textContent]);
      }
    });
  }
  check('garage','#modes button,#ride,.selectLine,header,#launch h1,#best');
  const groups={
    start:'#place,#centre,#weapons', pursuitStart:'#rear,#patrolClock,#tracker,#unit,#dispatch',
    flagStart:'#trialClock,#flagGuide,#splits', courierStart:'#deliveryClock,#waybill,#cargo',
    relayStart:'#field,#relayClock,#tow,#streak', rallyStart:'#stageClock,#paceCard,#stageInfo',
    driftStart:'#driftTotal,#bendCard,#linkClock,#slipDial',
    lastStart:'#cutPosition,#cutBoard,#packMirror,#safetyPanel',
    raidStart:'#objective,#vitals,#rounds,#pauseRaid,#raidPad button'
  };
  for(const [id,selector] of Object.entries(groups)){
    document.getElementById(id).click();frame();
    check(id,selector+',#drive,#pauseGame,#lookBack,#touch button,#count,#notice');
    if(id==='relayStart'&&linkBar.style.transform!=='scaleX(0)')issues.push('relay meter');
    if(id==='driftStart'&&driftBar.style.transform!=='scaleX(0)')issues.push('drift meter');
    document.getElementById(id==='raidStart'?'pauseRaid':'pauseGame').click();
    if(panel.scrollWidth>panel.clientWidth+1||action.getBoundingClientRect().bottom>innerHeight)
      issues.push([id,'pause actions clipped']);
    quit.click();
  }
  return issues;
}"""

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-webgl'])
    errors = []
    page = browser.new_page(has_touch=True, reduced_motion='reduce')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script(clock)
    page.goto(url)
    page.evaluate("""frame();world.style.display='none';sound.click();
      localStorage.setItem('outruin3d.road4.1.time.0','77');
      localStorage.setItem('outruin3d.road4.1.raid.0','89');
      document.querySelector('[data-route="1"]').click();
      document.querySelector('[data-route="-1"]').click()""")
    for width, height in sizes:
        page.set_viewport_size(dict(width=width, height=height))
        issues = page.evaluate(layout)
        assert not errors and not issues, (width, height, issues, errors)
    print('PASS garage and nine HUDs at', len(sizes), 'viewport sizes')
    page.close()

    page = browser.new_page(reduced_motion='reduce')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script(clock + """
        Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied')}});
        window.pad={connected:true,mapping:'standard',axes:[0,0,0,0],
          buttons:Array.from({length:17},()=>({pressed:false}))};
        navigator.getGamepads=()=>[pad];
        window.tap=i=>{pad.buttons[i].pressed=true;frame();pad.buttons[i].pressed=false;frame()};
    """)
    page.goto(url)
    page.evaluate("frame();world.style.display='none';sound.click();tap(3);tap(9)")
    assert page.locator('#sessionOnly').is_visible()
    assert page.locator('#guideMode').input_value() == 'trial'
    page.evaluate("tap(14)")
    assert page.evaluate("document.activeElement===quit")
    page.evaluate("tap(0)")
    assert page.locator('#home').is_visible()
    page.keyboard.press('h')
    assert page.locator('#guideMode option').count() == 10
    for option in page.locator('#guideMode option').all():
        key = option.get_attribute('value')
        page.evaluate("k=>{guideMode.value=k;guideMode.onchange()}", key)
        assert page.locator('[data-guide]:visible').count() == 1
        assert page.locator('[data-guide]:visible').get_attribute('data-guide') == key
    page.keyboard.press('Escape')
    # Use the same pilot as the Bun shift tests. Observe the session created by
    # the UI and drive it at 20 Hz using only gamepad axes and buttons.
    driver = (root / 'tests' / 'patrol-driver.js').read_text().replace('export function', 'function')
    page.add_script_tag(content=driver)
    page.evaluate("""()=>{
      for(const key of ['start','next']){
        const launch=Ruin.pursuit[key];
        Ruin.pursuit[key]=(...args)=>window.shiftGame=launch(...args);
      }
      pursuitStart.click();frame();
    }""")
    for case in range(5):
        result = page.evaluate("""()=>{
          for(let i=0;i<2400&&!panel.open;i++){
            const input=pilot(shiftGame);
            pad.axes[0]=input.steer;pad.buttons[7].pressed=true;pad.buttons[2].pressed=input.boost;
            frame();
          }
          pad.axes[0]=0;pad.buttons.forEach(b=>b.pressed=false);frame();
          return heading.textContent;
        }""")
        assert not errors and result == ('Shift complete' if case == 4 else 'Case closed'), (case, result, errors)
        if case < 4:
            page.evaluate("action.click();frame()")
    page.evaluate("quit.click()")
    assert 'Best' in page.locator('#patrolBest').text_content()
    page.keyboard.press('Enter')
    page.keyboard.down('w')
    page.evaluate('for(let i=0;i<1200&&!panel.open;i++)frame(200)')
    page.keyboard.up('w')
    assert page.locator('#panel').is_visible()
    page.evaluate("quit.click()")
    assert 'Best' in page.locator('#best').text_content()
    assert not errors, errors
    print('PASS guide, gamepad pause navigation and session records for five cases and a race')
    browser.close()
