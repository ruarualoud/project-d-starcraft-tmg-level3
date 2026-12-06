import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {loadWave4GameMediaPackV1} from '../support/wave4-game-media-pack-v1.mjs';
import {resolveStarcraftTmgBattlefieldUnitMediaV1} from '../../packages/client-domain/battlefield-media-catalog-v1.mjs';
import {read} from './poland-runtime.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const app=path.join(root,'apps/starcraft-tmg-battle-lab');
const packDirectory=process.argv[2];
assert.ok(packDirectory,'Pass the Wave4 unit-media directory');
await fs.access(path.join(packDirectory,'manifest.json'));
const {context,scene}=read('input.json');
const allowed=context.dataset.recordIndex.filter(r=>r.collectionId==='army_units').map(r=>r.recordKey);
const pack=await loadWave4GameMediaPackV1(packDirectory,allowed);
const output=path.join(app,'search-replay-media');
await fs.mkdir(output,{recursive:true});
async function copy(source){
  let bytes=pack.assets.get(source)?.bytes;
  if(!bytes){
    assert.ok(source.startsWith('/assets/')&&!source.includes('..'));
    bytes=await fs.readFile(path.join(root,source));
  }
  const name=createHash('sha256').update(bytes).digest('hex')+path.extname(source);
  await fs.writeFile(path.join(output,name),bytes);
  return './search-replay-media/'+name;
}
const commit='93de9cdbc62f67d8a5ab46a78f51bcc4cef52a7e';
const units={},pieces={},provenance={};
async function sourceEvidence(source,file){
  if(pack.assets.has(source))return {source,origin:'wave4-pack'};
  const relative=source.replace(/^\//,'');
  const expected=execFileSync('git',['rev-parse','--verify',commit+':'+relative],{cwd:root,encoding:'utf8'}).trim();
  const bytes=await fs.readFile(path.resolve(app,file));
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(blob,expected,'Unexpected media bytes for '+relative);
  return {source:relative,gitBlob:blob};
}
for(const p of scene.state.pieces){
  const key=p.officialUnitRecordKey;
  pieces[p.id]=key;
  if(units[key])continue;
  const extra=pack.unitMedia.get(key);
  const media=resolveStarcraftTmgBattlefieldUnitMediaV1(key,{releaseChannel:'development_internal'});
  const identity=extra?.identityPath??media?.identityPortraitPath;
  const active=extra?.portraitPath??media?.activePortraitPath??identity;
  assert.ok(identity&&active,'Missing board portrait '+key);
  units[key]={name:p.name,identity:await copy(identity),active:await copy(active),source:extra?'wave4-pack':'battlefield-catalogue'};
  provenance[key]={identity:await sourceEvidence(identity,units[key].identity),active:await sourceEvidence(active,units[key].active)};
}
const data={release:context.manifest.releaseId,packRows:pack.unitMedia.size,commit,pieces,units,provenance};
await fs.writeFile(path.join(app,'search-replay-media.js'),'globalThis.fixedBattleMedia='+JSON.stringify(data)+';\n');
console.log('Bound',Object.keys(units).length,'unit identities for',Object.keys(pieces).length,'squads. Pack rows',data.packRows);
