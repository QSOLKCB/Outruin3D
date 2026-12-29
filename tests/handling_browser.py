"""Exercise the live selector and two independent bests, including denied storage."""
from pathlib import Path
import os
import sys

from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'index.html').as_uri()
clock = """
let now=100,render;
window.requestAnimationFrame=f=>render=f;
window.frame=()=>render(now+=50);
"""


def choose(page, handling):
    page.click('#help')
    page.select_option('#handling', handling)
    page.click('#action')
    assert ('Dynamic' in page.text_content('#class')) == (handling == 'dynamic.v1')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-webgl'])
    for denied in [False, True]:
        errors = []
        page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, reduced_motion='reduce',
                                offline=url.startswith('file:'))
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.add_init_script(clock + ("""
          Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied')}});
        """ if denied else ''))
        page.goto(url)
        page.evaluate("""()=>{
          frame();world.style.display='none';sound.click();
          const launch=Ruin.flagRun.start;
          Ruin.flagRun.start=(...args)=>window.run=launch(...args);
        }""")
        assert page.input_value('#handling') == 'classic'
        for handling in ['classic', 'dynamic.v1']:
            choose(page, handling)
            page.click('#flagStart')
            page.evaluate('frame()')
            assert page.evaluate('run.trial.best') is None
            page.click('#pauseGame')
            assert page.is_hidden('#handlingPrefs')
            page.click('#retry')
            assert page.evaluate("run.handling||'classic'") == handling
            page.keyboard.down('w')
            page.evaluate('for(let i=0;i<3000&&!panel.open;i++)frame()')
            page.keyboard.up('w')
            assert page.evaluate('run.done && run.trial.improved')
            page.click('#quit')
        for handling in ['classic', 'dynamic.v1']:
            choose(page, handling)
            page.click('#flagStart')
            page.evaluate('frame()')
            prefix = '' if handling=='classic' else handling+'.'
            assert page.evaluate('run.trial.best.key') == prefix+'flags.v1.0.0'
            page.click('#pauseGame')
            page.click('#quit')
        if not denied:
            page.reload()
            assert page.input_value('#handling') == 'dynamic.v1'
            assert 'Best' in page.text_content('#flagBest')
            choose(page, 'classic')
            assert 'Best' in page.text_content('#flagBest')
        assert not errors, errors
        print('PASS two handling profiles, retries and ghosts, denied storage', denied)
        page.close()
    browser.close()
