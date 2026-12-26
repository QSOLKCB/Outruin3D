// The same offline Demolab ABI runs in a blob worker, the bank checks and the exporter.
(() => {
  'use strict';
  const rate=48000;
  async function open(payload){
    const bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const {instance}=await WebAssembly.instantiate(await new Response(stream).arrayBuffer(),{});
    const api=instance.exports,encoder=new TextEncoder(),decoder=new TextDecoder();
    return (recipe,op='render')=>{
      const bytes=encoder.encode(JSON.stringify({op,recipe}));
      if(bytes.length>65536)throw Error('Demolab recipe too large');
      const address=api.input();
      new Uint8Array(api.memory.buffer,address,bytes.length).set(bytes);
      const size=api.run(bytes.length);
      const reply=JSON.parse(decoder.decode(new Uint8Array(api.memory.buffer,api.response(),size)));
      if(!reply.ok)throw Error(recipe.name+' '+JSON.stringify(reply.error));
      const receipt=reply.result;
      if(op!=='render')return receipt;
      const {frames,rate,channels,clipped,silent}=receipt;
      if(rate!==48000||channels!==2||clipped||silent||api.audio_len()!==44+frames*4)
        throw Error(recipe.name+' invalid PCM '+JSON.stringify(receipt));
      return {receipt,wav:new Uint8Array(api.memory.buffer,api.audio(),api.audio_len()).slice()};
    };
  }
  function decode({receipt,wav},sweep=false){
    const n=receipt.frames,pcm=new DataView(wav.buffer,wav.byteOffset+44);
    const channels=[new Float32Array(n),new Float32Array(n)];
    for(let i=0;i<n;i++){
      // Warp one periodic horn cycle train. Both position and rate meet at the seam.
      const pos=sweep?i-.33*n*Math.sin(2*Math.PI*i/n)/(2*Math.PI):i;
      const a=Math.floor(pos),t=pos-a,b=(a+1)%n;
      for(let ch=0;ch<2;ch++){
        const x=pcm.getInt16(a*4+2*ch,true);
        channels[ch][i]=(x+(t?(pcm.getInt16(b*4+2*ch,true)-x)*t:0))/32768;
      }
    }
    return channels;
  }
  function workerMain(){
    let engine;
    self.onmessage=async ({data:{payload,recipe,sweep}})=>{
      try{
        engine??=await open(payload);
        const channels=decode(engine(recipe),sweep);
        self.postMessage({channels},channels.map(c=>c.buffer));
      }catch(error){self.postMessage({error:String(error)});}
    };
  }
  // One job in flight per lane. An arriving call can jump ahead of prefetches,
  // and a long tracker render never blocks an engine or a weapon.
  function lane(){
    const queue=[];
    let worker,current,inline,first=true;
    function finish({channels,error}){
      if(error)current.reject(Error(error));
      else current.resolve(channels);
      current=null;
      pump();
    }
    function fallback(){
      worker?.terminate();worker=null;
      inline??=open(Ruin.demolab);
      pump();
    }
    function pump(){
      if(!current)current=queue.shift();
      if(!current)return;
      const {recipe,sweep}=current;
      if(inline){
        setTimeout(async()=>{
          try{finish({channels:decode((await inline)(recipe),sweep)});}
          catch(error){finish({error});}
        },0);
        return;
      }
      if(!worker){
        if(!globalThis.window?.Worker)return fallback();
        const source=open+'\n'+decode+'\n('+workerMain+')();';
        let url;
        try{
          url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
          worker=new Worker(url);
          worker.onmessage=e=>finish(e.data);
          worker.onerror=e=>{e.preventDefault();fallback();};
        }catch{return fallback();}
        finally{if(url)URL.revokeObjectURL(url);}
      }
      worker.postMessage({recipe,sweep,payload:first?Ruin.demolab:null});
      first=false;
    }
    return (recipe,sweep,urgent)=>new Promise((resolve,reject)=>{
      const job={recipe,sweep,resolve,reject};
      if(urgent)queue.unshift(job);else queue.push(job);
      if(!current)pump();
    });
  }
  const effects=lane(),scores=lane();
  function render(key,urgent=false){
    const music=key.startsWith('music/');
    return (music?scores:effects)(Ruin.bank.recipe(key),key==='wail'||key==='yelp',urgent);
  }
  function proximity(g){
    if(g.pursuit?.phase!=='contact'||g.done)return 0;
    const [p,t]=g.cars;
    return Ruin.clamp((150-Math.hypot(p.s-t.s,p.x-t.x))/140);
  }
  Ruin.synth={rate,open,decode,render,proximity};
})();
