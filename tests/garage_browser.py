"""Exercise the real workshop from source, extracted ZIP or project HTTP URL."""
import argparse
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('url', nargs='?', default=(root/'index.html').as_uri())
parser.add_argument('--shots', type=Path, help='save matched views to this directory')
parser.add_argument('--baseline', action='store_true', help='capture the R006 menu only')
args = parser.parse_args()
if args.shots:
    args.shots.mkdir(parents=True, exist_ok=True)

probe = """
window.live=0;
window.submitted=0;
window.pearl=0;
window.observePass=pass=>{
  const draw=pass.draw;
  pass.draw=(data,...rest)=>{
    submitted++;
    if(data)for(let i=9;i<data.length;i+=30)if(data[i]===1.375){pearl++;break;}
    draw(data,...rest);
  };
};
for(const name of ['createBuffer','deleteBuffer']){
  const proto=WebGLRenderingContext.prototype,fn=proto[name];
  proto[name]=function(...args){
    live+=name==='createBuffer'?1:-1;
    return fn.apply(this,args);
  };
}
window.photo=()=>{
  const c=document.querySelector('#world'),gl=c.getContext('webgl');
  const pixels=new Uint8Array(c.width*c.height*4);
  if(gl)gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  else pixels.set(c.getContext('2d').getImageData(0,0,c.width,c.height).data);
  let sum=0;
  for(let i=0;i<pixels.length;i+=13)sum=(Math.imul(sum,31)+pixels[i])|0;
  return sum;
};
window.change=(field,i)=>{
  document.getElementById('parts-'+field).children[i].click();
  advance(16);
  return photo();
};
"""


def run(browser, software):
    path = 'cpu' if software else 'webgl'
    page = browser.new_page(viewport={'width': 1152, 'height': 720}, has_touch=True,
                            reduced_motion='reduce', offline=args.url.startswith('file:'))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('requestfailed', lambda req: errors.append(req.url))
    page.on('request', lambda req: errors.append(req.url) if req.url.startswith('http')
            and not req.url.startswith(args.url.rsplit('/', 1)[0]+'/') else None)
    page.add_init_script(path=root/'tools/frames.js')
    page.add_init_script(probe)
    page.goto(args.url)
    js = page.evaluate

    def resize(w, h):
        page.set_viewport_size({'width': w, 'height': h})
        js("dispatchEvent(new Event('resize'));advance(16)")

    def shot(name):
        if args.shots:
            page.screenshot(path=args.shots/f'{name}-{path}.jpg', quality=92)

    def selected(field):
        return page.locator(f'#parts-{field} button[aria-pressed=true]').text_content()

    js('advance(16)')
    assert js("!!world.getContext('webgl')") != software
    shot('before' if args.baseline else 'after')
    resize(390, 844)
    shot('phone-before' if args.baseline else 'phone-after')
    if args.baseline:
        assert not errors, errors
        return
    resize(1152, 720)
    js("""localStorage.setItem('outruin3d.road4.1.time.0','123.45');
          window.startState=JSON.stringify(current())""")
    page.keyboard.press('j')
    js('advance(16)')
    shot('front')
    assert selected('wheel') == 'Split'
    count = js('submitted')
    js('advance(16);advance(16)')
    assert js('submitted') == count  # no idle turntable frames
    for field, n in [('colour', 8), ('finish', 3), ('stripe', 3), ('wheel', 3)]:
        frames = js(f"Array.from({{length:{n}}},(_,i)=>change('{field}',i))")
        assert len(set(frames)) == n, (path, field, frames)
    js('factory.click();views.children[3].click();advance(16)')
    shot('cabin')
    assert js("views.children[3].getAttribute('aria-pressed')==='true'")
    assert js('kit.click();advance(16);photo()') != js('kit.click();advance(16);photo()')
    for key in ['ArrowDown', 'g', 'v', 'k', 't', 'x', 'h', 'r', 'q']:
        page.keyboard.press(key)
    assert js('workshop.open && JSON.stringify(current())===startState')
    before = js('views.children[1].click();advance(16);photo()')
    page.keyboard.press('ArrowRight')
    rotated = js('advance(16);photo()')
    assert rotated != before
    page.mouse.move(650, 350)
    page.mouse.down()
    page.mouse.move(730, 350)
    page.mouse.up()
    assert js('advance(16);photo()') != rotated
    page.keyboard.press('Escape')
    js('advance(16)')
    assert js("!workshop.open && !localStorage.getItem('outruin3d.garage.v1.0')")
    js("""window.pad={connected:true,mapping:'standard',axes:[0,0,1,0],
      buttons:Array.from({length:17},()=>({pressed:false}))};
      navigator.getGamepads=()=>[pad];advance(16)""")
    assert not js('workshop.open')
    js("pad.axes[2]=0;advance(16);pad.axes[2]=1;advance(16)")
    assert js('workshop.open')
    js('pad.buttons[15].pressed=true;advance(16);pad.buttons[0].pressed=true;advance(16)')
    assert js('workshop.open') and selected('colour') == 'Vermilion'
    js('pad.buttons[1].pressed=true;advance(16);advance(16)')
    assert not js('workshop.open')
    page.tap('#customise')
    js('advance(16)')
    assert selected('colour') == 'Factory'
    page.tap('#parts-colour button:nth-child(6)')
    js("change('finish',2);change('stripe',1);change('wheel',2);kit.click();views.children[2].click();advance(16)")
    shot('custom')
    js('applyPaint.click();pearl=0;advance(16)')
    assert js("pearl===1 && localStorage.getItem('outruin3d.garage.v1.0')==='5212'")
    page.reload()
    js('advance(16)')
    assert js("localStorage.getItem('outruin3d.road4.1.time.0')==='123.45'")
    assert js('current().cars[0].paint===Ruin.garage[0].paint')
    for expr, count in [('Ruin.create()', 1), ('Ruin.flagRun.start(0)', 1),
                        ('Ruin.pursuit.start()', 0), ('Ruin.create(0,1)', 0)]:
        assert js(f'pearl=0;paintTrial({expr});pearl') == count, expr
    js('customise.click();advance(16)')
    assert selected('colour') == 'Iris' and selected('wheel') == 'Rally'
    resize(390, 844)
    shot('phone')
    session = page.context.new_cdp_session(page)
    for event, x in [('touchStart', 90), ('touchMove', 170), ('touchCancel', None)]:
        session.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints':
                     [] if x is None else [{'x': x, 'y': 140}]})
    assert js("advance(16); !views.querySelector('[aria-pressed=true]')")
    for w, h in [(320, 568), (568, 320), (600, 800), (820, 1180), (1280, 720)]:
        resize(w, h)
        assert js("""()=>{
          const a=turntable.getBoundingClientRect(),b=world.getBoundingClientRect();
          return Math.abs(a.left-b.left)<1 && Math.abs(a.height-b.height)<1 &&
            Math.abs(a.width-b.width)<1 && bench.scrollWidth<=bench.clientWidth+1 &&
            [...workshop.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1);
        }"""), (path, w, h)
    js('factory.click();cancelPaint.click();advance(16)')
    page.keyboard.press('ArrowDown')
    js('advance(16);customise.click();advance(16)')
    assert selected('wheel') == 'Aero' and selected('colour') == 'Factory'
    shot('mako')
    js('cancelPaint.click();advance(16)')
    page.keyboard.press('ArrowDown')
    js('advance(16);customise.click();advance(16)')
    assert selected('wheel') == 'Rally'
    shot('rampart')
    js('cancelPaint.click();advance(16)')
    page.keyboard.press('ArrowDown')
    js('advance(16);customise.click();advance(16)')
    assert selected('colour') == 'Iris'
    resize(640, 360)
    buffers = js("""()=>{
      const counts=[];
      for(let i=0;i<24;i++){
        views.children[i%4].click();
        document.getElementById('parts-colour').children[i%8].click();
        advance(16);
        counts.push(live);
      }
      return counts;
    }""")
    assert buffers[:8] == buffers[8:16] == buffers[16:], buffers
    js('factory.click();applyPaint.click();advance(16)')
    assert js("localStorage.getItem('outruin3d.garage.v1.0')==='0000'")
    page.add_init_script("""Object.defineProperty(window,'localStorage',{
      get(){throw new DOMException('denied','SecurityError');}
    });""")
    page.reload()
    js("advance(16);customise.click();change('colour',4);applyPaint.click()")
    assert 'session' in page.locator('#garageNote').text_content()
    js("cancelPaint.click();advance(16);customise.click();advance(16)")
    assert selected('colour') == 'Cobalt'
    assert not errors, errors
    print(path, 'drafts, views, pixel changes, isolation, reload, denied storage OK. Buffers', buffers[:8])


with sync_playwright() as pw:
    for software in (False, True):
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
            '--disable-webgl' if software else '--enable-unsafe-swiftshader'])
        run(browser, software)
        browser.close()
