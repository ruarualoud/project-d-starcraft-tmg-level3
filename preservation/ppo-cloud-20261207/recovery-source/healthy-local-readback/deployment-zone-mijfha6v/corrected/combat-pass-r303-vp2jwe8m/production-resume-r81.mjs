import assert from 'node:assert/strict';
import {createReadStream} from 'node:fs';
import {readFile,writeFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
const [root,d]=process.argv.slice(2), load=f=>import(pathToFileURL(join(root,f)));
const {openPpoV31Room,loadPpoV31Inputs}=await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {resumeSampleReceipts,bindSampleReceipt}=await load('scripts/support/starcraft-ppo-signed-history.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {seatSamplingStreams,replaySampledDecision}=await load('packages/ppo/actor-critic-v1.mjs');
const read=async f=>JSON.parse(await readFile(f,'utf8'));
const original=await read(join(d,'restored.public.json')), roomId=original.room;
const directory=original.restoredRoom,policy=await read(join(directory,'behavior-checkpoint.json'));
const host=await openPpoV31Room({loaded:await loadPpoV31Inputs(root),directory,roomId,readOnly:true,matchId:roomId+'-chance',candidateVersion:policy.freeze.candidateVersion,sceneKind:policy.freeze.scenario});
const db=new DatabaseSync(join(directory,'room.sqlite'),{readOnly:true});
try{
  const n=81, anchor=80;
  const checkpoint=await host.native.store.loadCheckpointAtRevision(roomId,anchor);
  assert.equal(checkpoint.stateRevision,anchor);
  const journal=[],steps=[],rng=seatSamplingStreams(2102);
  const row=db.prepare('select payload_json from sc_public_journal where room_id=? and sequence=?');
  for await(const line of createInterface({input:createReadStream(join(directory,'samples.ndjson')),crlfDelay:Infinity})){
    const s=JSON.parse(line),i=steps.length,pub=JSON.parse(row.get(roomId,i+2).payload_json).payload;
    const entry=await host.native.store.loadPrivateJournalEntryAt(roomId,5+4*i);assert.equal(entry.payload.type,'accepted_transition');
    const rec=entry.payload.payload.receipt;assert.equal(rec.preStateRevision,i);assert.equal(rec.journalHash,pub.journalHash);assert.equal(rec.postStateHash,pub.postStateHash);
    assert.equal(s.observationHash,hash(s.observation));replaySampledDecision(policy,s.observation,rng[s.toPlay],s);
    delete s.signedProposal;delete s.receiptHash;delete s.postStateHash;
    steps.push(s);journal.push(entry);if(steps.length===n)break;
  }
  const last=journal.at(-1).payload.payload.receipt;
  const bundle={privateJournal:journal,initialEnvelope:host.initial,latestCheckpoint:checkpoint,currentAggregate:{envelope:{stateRevision:n,stateHash:last.postStateHash,journalHeadHash:last.journalHash}}};
  const progress=[];
  const actual=await resumeSampleReceipts(host,bundle,steps,x=>progress.push([x.samplesBound,x.reexecuted]));
  assert.equal(actual.checkpointRevision,anchor);assert.equal(actual.reexecuted,1);assert.equal(actual.envelope.stateRevision,n);
  assert.equal(actual.envelope.stateHash,last.postStateHash);assert.equal(actual.envelope.journalHeadHash,last.journalHash);
  const normalized=[],ordered=[];
  for(const [i,s] of steps.entries()){
    const rec=journal[i].payload.payload.receipt;assert.equal(s.receiptHash,rec.journalHash);assert.equal(s.postStateHash,rec.postStateHash);assert.deepEqual(s.signedProposal??s.proposal,rec.proposal);
    if(s.signedProposal)normalized.push(i+1);
    if([38,64,76].includes(i+1)){
      assert.ok(s.signedProposal);assert.notDeepEqual(s.proposal.parameters.placements,s.signedProposal.parameters.placements);ordered.push(i+1);
      const stop=Error('native pre-state requested by whole-game binding');
      assert.throws(()=>bindSampleReceipt(host,i,s,rec,()=>{throw stop;}),e=>e===stop);
    }
  }
  const bad=structuredClone(journal[37]);bad.payload.payload.receipt.proposalHash='0'.repeat(64);
  const changed=journal.slice();changed[37]=bad;
  await assert.rejects(resumeSampleReceipts(host,{...bundle,privateJournal:changed},steps),/signed history/);
  const result={room:roomId,sourceArchive:original.archiveSha256,recoveredSteps:n,checkpointRevision:anchor,reexecuted:actual.reexecuted,seed:2102,originalPolicyDraws:steps.length,normalized:normalized.length,reorderedFollowers:ordered,fullReplayStillUsesNativeFor:ordered,tamperedPrefixRejected:true,progress,finalState:last.postStateHash,finalReceipt:last.journalHash,trainingTruth:false};
  await writeFile(join(d,'production-resume-r81.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
} finally {db.close();host.native.close();}
