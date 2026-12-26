"""Optional full Rival career in Chromium. Requires Bun and Playwright."""
import json
import os
from pathlib import Path
import subprocess

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
tapes = json.loads(subprocess.check_output(['bun', 'tests/career-driver.js'], cwd=root))
clock = """
let time = 100, tick;
window.requestAnimationFrame = callback => tick = callback;
window.frame = () => tick(time += 50);
const pad = {connected:true, mapping:'standard', axes:[0,0,0,0],
  buttons:Array.from({length:17},()=>({pressed:false}))};
navigator.getGamepads = () => [pad];
window.drive = samples => {
  const canvas = document.querySelector('#world');
  // Skip intermediate draws on software renderers. The real game loop
  // advances its own simulation, inputs, audio, HUD and results.
  canvas.style.display='none';
  for (const [i,[stick,boost,brake]] of samples.entries()) {
    pad.axes[0]=stick;
    pad.buttons[2].pressed=boost;
    pad.buttons[6].pressed=brake;
    pad.buttons[7].pressed=true;
    if (i===samples.length-1) canvas.style.display='';
    frame();
  }
  pad.axes[0]=0;
  pad.buttons.forEach(button=>button.pressed=false);
  frame();
};
"""

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-webgl'])
    page = browser.new_page(viewport={'width': 800, 'height': 480}, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.add_init_script(clock)
    page.goto((root / 'index.html').as_uri())
    page.evaluate('frame()')
    page.keyboard.press('k')
    assert len(tapes) == 15
    for slot, tape in enumerate(tapes):
        if slot == 1:
            page.reload()
            page.evaluate('frame()')
            page.keyboard.press('k')
            assert page.locator('[data-part="1"]').get_attribute('aria-pressed') == 'true'
        elif slot and slot % 3 == 0:
            page.locator('#action').click()
            page.keyboard.press('ArrowDown')
        if slot == 1 or slot % 3 == 0:
            assert page.locator('#deploy').is_enabled()
            page.keyboard.press('Enter')
        else:
            page.locator('#action').click()
        page.evaluate('frame()')
        assert page.locator('#patrolHud').is_visible()
        page.evaluate('drive', tape['samples'])
        assert not errors, errors
        title = page.locator('#heading').text_content()
        expected = ('Ring dismantled' if slot == 14 else
                    'Suspect arrested' if slot % 3 == 2 else 'Evidence secured')
        assert page.locator('#panel').is_visible() and title == expected, (slot, title)
        print(slot + 1, title)
    page.locator('#action').click()
    page.keyboard.press('ArrowDown')
    assert page.locator('#unitName').text_content() == 'Rampart Gold'
    page.locator('#deploy').click()
    page.evaluate('frame()')
    assert page.locator('#unitHp').text_content() == '150'
    page.reload()
    page.evaluate('frame()')
    page.keyboard.press('k')
    assert page.locator('#rankName').text_content() == 'Superintendent'
    assert page.locator('#serviceTotal').text_content() == f"5 / 5 arrests   ·   {tapes[-1]['total']:,} pts"
    assert page.locator('#unitName').text_content() == 'Rampart Gold'
    assert not errors, errors
    print('PASS', page.locator('#serviceTotal').text_content())
    browser.close()
