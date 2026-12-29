"""Print the live engine bus at 48 kHz with a controlled Web Audio clock.

Pass a checkout or extracted game folder followed by a fresh output directory.
The same harness also runs on R005. No device, server or network required.
"""
import argparse
import base64
import hashlib
import json
import os
from array import array
from pathlib import Path
import sys
import wave

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
parser.add_argument('--compare', type=Path, help='Repeat of the same revision on the same browser')
args = parser.parse_args()
args.output.mkdir(parents=True)
driver = (Path(__file__).resolve().parents[1]/'tests/flag-driver.js').read_text().replace('export function', 'function')


def samples(data):
    values = array('h', data)
    if sys.byteorder != 'little':
        values.byteswap()
    return values


# Schedule at the start of each tick. Real-time playback updates AudioParams
# once per paint. Include the game's gains, compressor and scheduling lead.
render = """async ([model,scene])=>{
  const rate=48000, ticks=scene==='mesa'?960:360;
  const ctx=new OfflineAudioContext(2,ticks*400,rate);
  let clock=0;
  const rates=[],starts=[],labels=new Map();
  const original=window.AudioContext;
  window.AudioContext=function(){
    return new Proxy(ctx,{get(o,k){
      if(k==='currentTime')return clock;
      if(k==='state')return 'running';
      if(k==='createBufferSource')return ()=>{
        const node=o.createBufferSource(),start=node.start.bind(node);
        node.start=(when,offset)=>{
          const key=labels.get(node.buffer);
          starts.push([key,when,offset,node.playbackRate.value]);
          if(key==='idle'+model){
            const param=node.playbackRate,set=param.setTargetAtTime.bind(param);
            param.setTargetAtTime=(value,...rest)=>{rates.push(value);return set(value,...rest);};
          }
          start(when,offset);
        };
        return node;
      };
      const v=o[k];
      return typeof v==='function'?v.bind(o):v;
    }});
  };
  const audio=Ruin.audio(true);
  audio.volume('music',0);
  try{audio.init();}finally{window.AudioContext=original;}
  const keys=['idle'+model,'pull'+model,'wind','tyres','gravel','spray'];
  for(const k of keys)if(Ruin.bank.sounds[k])labels.set(await audio.prepare(k),k);
  const g=Ruin.flagRun.start(0,model),p=g.cars[0];
  g.clock=scene==='mesa'?0:1.37;
  let input;
  const time=performance.now();
  for(let i=0;i<ticks;i++){
    clock=i*400/rate;
    if(scene==='mesa'){
      if(i%6===0)input=slalom(g);
      Ruin.step(g,input);
      g.events.length=0;
    }else{
      g.clock+=Ruin.STEP;
      // Hold, then cross a gear boundary twenty times per second for 2 s.
      p.v=i<120?14.95:Math.floor(i/6)%2?14.95:15.05;
      input={gas:true};
    }
    audio.tick?.(g,input.gas);
    audio.update(g,input.gas);
  }
  const setup=performance.now(),pcm=await ctx.startRendering();
  const elapsed=performance.now()-setup;
  const raw=new Uint8Array(pcm.length*4),view=new DataView(raw.buffer);
  let sum=0,peak=0,step=0;
  for(let c=0;c<2;c++){
    const samples=pcm.getChannelData(c);
    for(let i=0;i<samples.length;i++){
      const v=samples[i];
      if(!Number.isFinite(v)||Math.abs(v)>=1)throw Error('Invalid output at '+i);
      peak=Math.max(peak,Math.abs(v));sum+=v*v;
      if(i)step=Math.max(step,Math.abs(v-samples[i-1]));
      view.setInt16(i*4+c*2,Math.round(v*32767),true);
    }
  }
  let bytes='';
  for(let i=0;i<raw.length;i+=16384)bytes+=String.fromCharCode(...raw.subarray(i,i+16384));
  const begin=scene==='shift'?120:1;
  const moves=rates.slice(begin).map((r,i)=>Math.abs(r-rates[begin+i-1]));
  if(rates.length!==ticks || !peak)throw Error('Missing engine');
  return {pcm:btoa(bytes),frames:pcm.length,starts,peak,rms:Math.sqrt(sum/(2*pcm.length)),step,
    maxRateStep:Math.max(...moves),jumps:moves.filter(x=>x>.5).length,
    setupMs:setup-time,renderMs:elapsed,state:[p.s,p.x,p.v,g.trial.hits]};
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-webgl'])
    page = browser.new_page(offline=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(('file:', 'blob:')) else None)
    page.add_init_script('window.requestAnimationFrame=()=>0;' + driver + '\nwindow.slalom=slalom;')
    page.goto((args.source/'index.html').resolve().as_uri())
    report = {'chromium': browser.version}
    for model in range(3):
        for scene in ('shift', 'mesa'):
            take = page.evaluate(render, [model, scene])
            name = f'{scene}-{model}'
            pcm = base64.b64decode(take.pop('pcm'))
            assert len(pcm) == take['frames']*4
            take['pcm16'] = hashlib.sha256(pcm).hexdigest()
            with wave.open(str(args.output/(name+'.wav')), 'wb') as out:
                out.setparams((2, 2, 48000, take['frames'], 'NONE', ''))
                out.writeframes(pcm)
            report[name] = take
            if args.compare:
                reference = json.loads((args.compare/'report.json').read_text())
                assert reference['chromium'] == browser.version
                for key in ['frames', 'starts', 'state', 'jumps', 'maxRateStep']:
                    assert reference[name][key] == take[key], (name, key)
                with wave.open(str(args.compare/(name+'.wav')), 'rb') as old:
                    raw = old.readframes(old.getnframes())
                assert hashlib.sha256(raw).hexdigest() == reference[name]['pcm16']
                # Chromium's floating point DSP can round differently by one
                # PCM16 count across processes. Compare every channel sample.
                delta = max(abs(x-y) for x, y in zip(samples(raw), samples(pcm), strict=True))
                print(name, 'maximum PCM16 delta', delta)
                assert delta <= 1, (name, delta)
            print(name, take['jumps'], 'jumps', round(take['maxRateStep'], 5), 'max rate step',
                  round(take['peak'], 5), 'peak', take['pcm16'][:12], flush=True)
    assert not errors, errors
    browser.close()
(args.output/'report.json').write_text(json.dumps(report, indent=2)+'\n')
