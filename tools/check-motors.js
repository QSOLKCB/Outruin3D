// Verify the optional Soundcheck Motor JSON export against an external studio.
// Only the pinned module is instantiated. No replacement of the game's vendor file.
import '../src/race.js';
import '../src/render.js';
import '../src/road.js';
import '../src/synth.js';
import '../src/radio.js';
import '../src/bank.js';
import '../src/revs.js';

const pin='1eb887db7db476fedfa23db9d6e7500c0a65f58c6a1ea1dea6564f5005e84a05';
const html=await Bun.file(Bun.argv[2]).text();
const bytes=Buffer.from(html.match(/AGFzbQ[A-Za-z0-9+/=]+/)[0],'base64');
if(new Bun.CryptoHasher('sha256').update(bytes).digest('hex')!==pin)
  throw Error('Expected Demolab a15ae17a4df1c488b1b60273304dfaeb9cd20cb8');
const open=await Ruin.synth.open(Buffer.from(Bun.gzipSync(bytes)).toString('base64'));
for(const model of [0,1,2]){
  const recipe=Ruin.revs.recipe(model);
  const {receipt,wav}=open(recipe);
  const repeat=open(JSON.parse(JSON.stringify(recipe)));
  if(receipt.frames!==384000 || !Buffer.from(wav).equals(repeat.wav))
    throw Error('Invalid drive export for '+model);
  console.log(recipe.name,recipe.cues[0].sound.drive.points.length,'points',
    receipt.frames,'frames',receipt.peak,'peak',receipt.wav_sha256);
}
