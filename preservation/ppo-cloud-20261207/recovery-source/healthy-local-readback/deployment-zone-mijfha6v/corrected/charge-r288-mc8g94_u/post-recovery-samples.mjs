import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {createInterface} from 'node:readline';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
const [root,directory,artifact,mirror,archives]=process.argv.slice(2),roomId=path.basename(directory);
const {hashStarcraftTmgContract:hash}=await import(pathToFileURL(path.join(root,'packages/authoritative-engine/referee-crypto-v1.mjs')));
const {verifyPolicy,seatSamplingStreams,replaySampledDecision}=await import(pathToFileURL(path.join(root,'packages/ppo/actor-critic-v1.mjs')));
const read=async file=>JSON.parse(await fsp.readFile(file,'utf8'));
const start=await read(path.join(artifact,'open-resume.public.json')),initial=await read(path.join(artifact,'ranged-branches.public.json'));
const ack=await read(path.join(mirror,roomId,'confirmed.public.json'));
assert.ok(ack.revision>=390);assert.equal(start.revision,383);assert.equal(initial.seed,2101);
assert.deepEqual(ack,await read(path.join(archives,ack.file+'.verified.json')));
const file=path.join(directory,'behavior-checkpoint.json'),bytes=await fsp.readFile(file);
assert.equal(createHash('sha256').update(bytes).digest('hex'),start.unchangedMembersSha256['behavior-checkpoint.json']);
const policy=JSON.parse(bytes);verifyPolicy(policy);const streams=seatSamplingStreams(initial.seed);
const sql=new DatabaseSync(path.join(directory,'room.sqlite'),{readOnly:true});
const records=sql.prepare('select payload_json from sc_public_journal where room_id=? and sequence>? and sequence<=? order by sequence').all(roomId,start.revision+1,ack.revision+1).map(r=>JSON.parse(r.payload_json).payload);sql.close();
assert.equal(records.length,ack.revision-start.revision);
const lines=createInterface({input:fs.createReadStream(path.join(directory,'samples.ndjson')),crlfDelay:Infinity});
const prefix=createHash('sha256');let i=0,previous=start.stateHash,summary=[];
for await(const line of lines){
 const sample=JSON.parse(line),stream=streams[sample.toPlay];assert.equal(sample.stateRevision,i);assert.equal(sample.policyId,policy.policyId);
 if(i<start.revision){prefix.update(line+'\n');stream.next();assert.equal(stream.state,sample.rngAfter);}
 else{
  const receipt=records[i-start.revision];assert.equal(receipt.preStateRevision,i);assert.equal(receipt.postStateRevision,i+1);assert.equal(receipt.roomId,roomId);
  assert.equal(sample.stateHash,previous);assert.equal(receipt.preStateHash,previous);assert.equal(sample.matchBindingHash,receipt.matchBindingHash);
  assert.equal(sample.legalSpaceHash,receipt.legalSpaceHash);assert.equal(receipt.action.sideKey,sample.toPlay);assert.equal(sample.semantic.actionType,receipt.action.actionType);
  assert.equal(sample.observationHash,hash(sample.observation));assert.deepEqual(sample.observation.candidates.map(x=>x.key),sample.candidateOrder);
  assert.deepEqual(sample.proposal,sample.candidateProposals[sample.actionIndex]);
  const draw=replaySampledDecision(policy,sample.observation,stream,sample);assert.deepEqual(draw.probabilities,sample.probabilities);
  if(i===383){assert.equal(draw.index,initial.seededChoiceIndex);assert.equal(receipt.postStateHash,initial.seededPostStateHash);}
  const outcome=receipt.events.map(({type})=>type);
  const byAction={};
  for(const domain of sample.candidateCoverage??[]){
   const type=domain.actionType,row=byAction[type]??={domains:0,tried:0,accepted:0};
   row.domains++;row.tried+=domain.generated;row.accepted+=domain.accepted;
  }
  summary.push({revision:i+1,coverageByAction:byAction,seat:sample.toPlay,action:receipt.action.actionType,choices:sample.candidateOrder.length,chosenIndex:draw.index,probability:draw.probabilities[draw.index],publicEvents:outcome,stateHash:receipt.postStateHash,receiptHash:receipt.journalHash});
  previous=receipt.postStateHash;
 }
 i++;if(i>=ack.revision)break;
}
assert.equal(i,ack.revision);assert.equal(prefix.digest('hex'),start.unchangedMembersSha256['samples.ndjson']);assert.equal(previous,ack.stateHash);assert.equal(summary.at(-1).receiptHash,ack.receiptHash);
const evidence={observedAt:new Date().toISOString(),room:roomId,policyId:policy.policyId,seed:initial.seed,priorSamplePrefix:start.revision,newConfirmedSteps:summary,ack:ack.revision,archiveReceipt:path.join(archives,ack.file+'.verified.json'),naturalTerminal:records.some(r=>r.events.some(e=>e.type==='mission_end_game_checked'&&e.terminal)),fullGameColdReplay:false,trainingTruth:false};
const out=path.join(artifact,'open-post-recovery-samples-r'+ack.revision+'.public.json');await fsp.writeFile(out,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});console.log(out);
