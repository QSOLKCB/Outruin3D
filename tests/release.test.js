import {test,expect} from 'bun:test';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';

const file=path=>new URL('../'+path,import.meta.url);
const read=path=>readFileSync(file(path),'utf8');
const html=read('index.html');
const ids=Array.from(html.matchAll(/\sid="([^"]+)"/g),m=>m[1]);
const idsSet=new Set(ids);
const scripts=Array.from(html.matchAll(/<script defer src="([^"]+)"/g),m=>m[1]);

test('every HUD id is unique and labels, icons and script lookups resolve',()=>{
  expect(ids.filter((id,i)=>ids.indexOf(id)!==i)).toEqual([]);
  const refs=Array.from(html.matchAll(/(?:\bfor|aria-labelledby|href)="#?([^"]+)"/g),m=>m[1]);
  for(const path of scripts.filter(p=>p.startsWith('src/'))){
    for(const m of read(path).matchAll(/(?:\$|getElementById|meter|txt)\('([^']+)'[),]/g)){
      refs.push(m[1]);
    }
  }
  expect([...new Set(refs)].filter(id=>!idsSet.has(id)&&!existsSync(file(id)))).toEqual([]);
});

test('the offline page references local assets and loads its scripts once in order',()=>{
  const files=Array.from(html.matchAll(/(?:src|href)="([^"#]+)"/g),m=>m[1]);
  expect(files.filter(path=>!/^([\w.-]+\/)*[\w.-]+$/.test(path)||!existsSync(file(path)))).toEqual([]);
  expect(new Set(scripts).size).toBe(scripts.length);
  expect(scripts[0]).toBe('src/race.js');
  expect(scripts.at(-1)).toBe('src/game.js');
});

test('the bundled audio engine matches the Demolab pin',()=>{
  const bytes=gunzipSync(Buffer.from(read('vendor/demolab.js').match(/Ruin\.demolab='([^']+)'/)[1],'base64'));
  const digest=read('tools/vendor_demolab.py').match(/DIGEST = '([a-f0-9]{64})'/)[1];
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(digest);
  expect(WebAssembly.validate(bytes)).toBe(true);
});
