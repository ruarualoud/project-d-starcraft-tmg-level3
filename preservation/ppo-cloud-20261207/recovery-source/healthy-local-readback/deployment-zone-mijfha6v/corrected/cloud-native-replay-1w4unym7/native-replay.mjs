import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';
const [modules,fixture,output,stopText,resume]=process.argv.slice(2);
const stop=Number(stopText), sha=b=>createHash('sha256').update(b).digest('hex');
const mod=name=>import(pathToFileURL(path.resolve(modules,name)));
const {bindWave4TurretRoom}=await mod('scripts/support/wave4-turret-room-v1.mjs');
const raw=JSON.parse(gunzipSync(await fs.readFile(fixture)));
const {scope,context,authority,root,receipts}=raw;
const inputs={context,dataset:context.dataset,snapshot:context.snapshot,read:async ref=>{
  assert.equal(ref,context.manifest.source.sourceRevisionRef);return raw.sourceRevision;
}};
const bound=await bindWave4TurretRoom({inputs,...scope,state:authority.state,humanConfirmed:true,persistArtifacts:false,directory:output});
const {hashStarcraftTmgContract:hash}=await mod('packages/authoritative-engine/referee-crypto-v1.mjs');
assert.equal(hash(bound.authority),hash(authority),'archive authority mismatch');
const native=bound.open({filename:':memory:'});
const {engine}=native;
const binding=engine.createMatchBinding({roomId:root.roomId,matchId:root.matchBinding.matchId,gameId:root.gameId,dataVersion:authority.dataVersion,dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,rngSchemeId:root.matchBinding.rngSchemeId});
assert.equal(binding.bindingHash,root.matchBindingHash);
let envelope=root;
if(resume){
 const checkpoint=JSON.parse(gunzipSync(await fs.readFile(resume)));
 const expected=receipts.find(r=>r.postStateRevision===checkpoint.stateRevision);
 assert.ok(expected && expected.postStateHash===checkpoint.stateHash && expected.journalHash===checkpoint.journalHeadHash);
 const restored=engine.replay({initialEnvelope:root,checkpoint,journal:[],reuseVerifiedPrefix:false});
 assert.ok(restored.ok,JSON.stringify(restored.rejection??restored.reason));
 envelope=restored.envelope;assert.equal(envelope.stateHash,expected.postStateHash);
}
assert.ok(stop>envelope.stateRevision && stop<=receipts.at(-1).postStateRevision);
const commands=createInterface({input:process.stdin,crlfDelay:Infinity})[Symbol.asyncIterator]();
const send=x=>console.log(JSON.stringify(x));
send({ready:true,revision:envelope.stateRevision,stateHash:envelope.stateHash,pid:process.pid});
try{
 for(const receipt of receipts.filter(r=>r.preStateRevision>=envelope.stateRevision&&r.postStateRevision<=stop)){
  const cmd=await commands.next();assert.equal(cmd.value,'step');
  const start=performance.now(),startedUtcMs=Date.now();
  assert.equal(envelope.stateHash,receipt.preStateHash);
  const replay=engine.replay({initialEnvelope:envelope,journal:[receipt],reuseVerifiedPrefix:false});
  assert.ok(replay.ok,JSON.stringify(replay.rejection??replay));
  envelope=replay.envelope;assert.equal(envelope.stateRevision,receipt.postStateRevision);
  assert.equal(envelope.stateHash,receipt.postStateHash);assert.equal(envelope.journalHeadHash,receipt.journalHash);
  const replayMs=performance.now()-start;
  const ck=engine.createCheckpoint(envelope);assert.ok(ck.ok);
  const checkpointBytes=gzipSync(Buffer.from(JSON.stringify(ck.checkpoint)));
  const file='r'+envelope.stateRevision+'.json.gz';
  await fs.writeFile(path.join(output,file),checkpointBytes,{flag:'wx',mode:0o600});
  send({revision:envelope.stateRevision,stateHash:envelope.stateHash,journalHash:receipt.journalHash,checkpointHash:ck.checkpoint.checkpointHash,file,blobSha256:sha(checkpointBytes),bytes:checkpointBytes.length,startedUtcMs,endedUtcMs:Date.now(),replayMs,localCheckpointMs:performance.now()-start-replayMs,maxRssKiB:process.resourceUsage().maxRSS});
 }
} finally {native.close();process.stdin.destroy();}

