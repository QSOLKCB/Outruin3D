"""Real context loss, storage and lifecycle checks. Give an extracted game root."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve()
script = (Path(__file__).resolve().parents[1] / 'tools/frames.js').read_text()
setup = """
localStorage.setItem('outruin3d.sound','off');
localStorage.setItem('outruin3d.seat.cameraMode','cockpit');
localStorage.setItem('outruin3d.garage.v1.0','3121');
localStorage.setItem('outruin3d.garage.v1.1','101junk');
localStorage.setItem('outruin3d.road4.1.time.0','73.125');
localStorage.setItem('outruin3d.pursuit.career.v1.1','{"scores":[123,234,345,null,999],"unit":1}');
window.observeScene=s=>window.scene=s;
window.next=()=>{advance(16);advance(50)};
"""
gpu = ['--enable-gpu', '--use-gl=angle', '--use-angle=gl', '--disable-software-rasterizer']
with sync_playwright() as pw:
    for backend, args in [('swift', ['--use-angle=swiftshader','--enable-unsafe-swiftshader']),
                          ('fallback', []), ('gpu', gpu)]:
        if backend == 'gpu' and '--gpu' not in sys.argv:
            continue
        browser = pw.chromium.launch(args=args)
        page = browser.new_page(offline=True, viewport={'width': 640, 'height': 360})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(('file:', 'blob:')) else None)
        page.add_init_script(script + setup)
        if backend == 'fallback':
            page.add_init_script("WebGLRenderingContext.prototype.compileShader=()=>{throw Error('injected compile failure')}")
        page.goto((root / 'index.html').as_uri())
        run = page.evaluate
        run("next(); start.click(); next(); current().clock=8; next()")
        assert run("best.textContent.includes('1:13.13')")
        assert run("scene.coach.paint(0)===0x00be96 && scene.coach.paint(1)===Ruin.garage[1].paint")
        assert run("cameraMode.value==='cockpit' && careerBest.textContent.startsWith('1 / 5')")
        if backend != 'fallback':
            assert not run("scene.low")
            print(backend, run("""()=>{const g=world.getContext('webgl');
                return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}"""), flush=True)
            for phase in ['road','raid','garage']:
                if phase == 'raid':
                    run("quit.click(); next(); raidStart.click(); next()")
                if phase == 'garage':
                    run("quit.click(); next(); customise.click(); document.getElementById('parts-colour').children[4].click(); next()")
                run("""window.savedGame=current(); window.snapshot=JSON.stringify(savedGame);
                    window.recovered=false;window.interrupted=false;
                    world.addEventListener('webglcontextlost',()=>window.interrupted=true,{once:true});
                    world.addEventListener('webglcontextrestored',()=>window.recovered=true,{once:true});
                    window.loss=world.getContext('webgl').getExtension('WEBGL_lose_context');
                    loss.loseContext()""")
                page.wait_for_function("window.interrupted", polling=50)
                assert run("panel.open || workshop.open")
                assert run("next(); scene.low && JSON.stringify(current())===snapshot")
                run("loss.restoreContext()")
                page.wait_for_function("!window.savedGame || window.recovered", polling=50)
                assert run("!!window.savedGame"), 'context restoration reloaded the document'
                assert run("window.recovered && !scene.low")
                assert run("next(); current()===savedGame && JSON.stringify(current())===snapshot")
                assert run("scene.coach.paint(0)===0x00be96 && scene.options.cameraMode==='cockpit'")
                if phase == 'garage':
                    run('applyPaint.click(); next()')
                    assert run("scene.coach.paint(0)===0x1660e3")
            run('start.click(); next(); current().clock=8; next()')
        else:
            assert run("scene.low")
        # Measure warm retry through the first synchronised gameplay draw.
        restart = run("""()=>{
            const samples=[];
            for(let i=0;i<13;i++){
                const old=current();
                pauseGame.click();
                const frame=sampleDraw(()=>{retry.click();advance(16)});
                if(current()===old || current().clock!==-3 || !frame.draws)throw Error('Stale restart');
                if(i)samples.push(frame.ms);
            }
            return samples.sort((a,b)=>a-b);
        }""")
        print(backend, 'retry ms median/max', round((restart[5]+restart[6])/2,2),
              round(restart[-1],2), flush=True)
        # Hidden-tab time cannot reach the race, even across a resize.
        run("""window.before=current().clock;
            Object.defineProperty(document,'hidden',{value:true,configurable:true});
            document.dispatchEvent(new Event('visibilitychange'));advance(600000)""")
        page.set_viewport_size({'width': 390, 'height': 844})
        assert run('advance(100);panel.open && current().clock===before')
        run("delete document.hidden;action.click();advance(300000);advance(50)")
        assert run("Math.abs(current().clock-before-.05)<1e-8")
        page.set_viewport_size({'width': 640, 'height': 360})
        assert run("localStorage.getItem('outruin3d.road4.1.time.0')==='73.125'")
        run('pauseGame.click();quit.click();next()')
        for button, key in [('raidStart','raid'),('flagStart','trial'),('courierStart','courier'),
                            ('relayStart','relay'),('rallyStart','rally'),('driftStart','drift'),
                            ('lastStart','lastCar'),('pursuitStart','pursuit'),('start','combat')]:
            run("id=>{document.getElementById(id).click(); next()}", button)
            assert run("""key=>{const g=current();const modes=['raid','trial','courier','relay','rally','drift','lastCar','pursuit'];
                return modes.every(k=>!!g[k]===(k===key)) && !g.done && g.clock<0}""", key), key
            run("(current().raid?pauseRaid:pauseGame).click();quit.click();next()")
        assert not errors, errors
        print(backend, 'lifecycle passed', flush=True)
        browser.close()
