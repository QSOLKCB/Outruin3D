// Local paths are explicit CLI arguments only. No paths in a document are read.
import {lstatSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {limits,parse,serialize,format,request} from './sdk.js';
import {check} from './schema.js';

const maxTotal=2*limits.bytes;
async function inputs(op,paths){
  if(paths[0]==='--pipe'){
    check(paths.length===1,'pipe arguments');
    const parts=[];
    let size=0;
    for await(const chunk of Bun.stdin.stream()){
      size+=chunk.length;check(size<=maxTotal+128,'pipe size');parts.push(chunk);
    }
    const docs=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts)));
    check(Array.isArray(docs) && docs.length<=limits.batch,'pipe count');
    for(const doc of docs)serialize(doc);
    return docs;
  }
  if(op==='batch'){
    check(paths.length===1 && lstatSync(paths[0]).isDirectory(),'batch directory');
    const dir=paths[0];
    paths=readdirSync(dir).filter(n=>n.endsWith('.json')).sort().map(n=>join(dir,n));
  }
  check(paths.length<=limits.batch,'file count');
  let total=0;
  const docs=[];
  for(const path of paths){
    const stat=lstatSync(path);
    total+=stat.size;
    check(stat.isFile()&&stat.size<=limits.bytes&&total<=maxTotal,'regular file or size');
    const bytes=await Bun.file(path).slice(0,limits.bytes+1).bytes();
    check(bytes.length===stat.size,'file size changed');
    docs.push(parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
  }
  return docs;
}
if(import.meta.main){
  try{
    const [op,...args]=Bun.argv.slice(2);
    const reply=request(op,await inputs(op,args));
    console.log(serialize(reply));
    if(reply.ok===false)process.exitCode=1;
  }catch(e){
    console.error(JSON.stringify({format:format('error'),error:String(e.message).slice(0,240)}));
    process.exitCode=2;
  }
}
