
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const [root,base,route,control]=process.argv.slice(2),read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const {hashStarcraftTmgContract:hash}=await import(pathToFileURL(path.join(root,'packages/authoritative-engine/referee-crypto-v1.mjs')));
const archive=await read(path.join(base,'four-restored.public.json')), room=archive.restoredRoom;
const rollout=await read(path.join(room,'rollout.json')), replay=await read(path.join(room,'replay.public.json')), prior=await read(path.join(control,'verification.public.json'));
const items=(await read(path.join(route,'collection.public.json'))).results;
assert.equal(items.length,1);const item=items[0];
assert.equal(item.terminated,false);assert.equal(item.truncated,true);assert.equal(item.acceptedJournal,4);assert.equal(item.decisions,4);
assert.equal(item.finalStateHash,archive.stateHash);assert.equal(replay.journal.at(-1).journalHash,archive.receiptHash);
const links=rollout.steps.map((step,i)=>{const receipt=replay.journal[i];assert.equal(step.toPlay,receipt.applyingSeatKey);assert.equal(step.stateRevision,i);assert.equal(step.postStateHash,receipt.postStateHash);assert.equal(step.receiptHash,receipt.journalHash);assert.deepEqual(step.signedProposal??step.proposal,receipt.proposal);return [step.stateHash,step.receiptHash,step.postStateHash,hash(step.signedProposal??step.proposal)]});
assert.equal(hash(links),prior.baseline.linkedHash);const normalized=rollout.steps.filter(x=>x.signedProposal).length;assert.ok(normalized>0);
const samples=await fs.readFile(path.join(room,'samples.ndjson'),'utf8');assert.equal(samples.trim().split('\n').length,4);
const cold=await read(path.join(route,'verification.public.json'));const result={roomId:archive.room,signed:4,controlledNormalizedActions:normalized,linkedHash:hash(links),originalSeed:rollout.seed,finalStateHash:item.finalStateHash,signedHead:archive.receiptHash,rolloutHash:item.rolloutHash,sourceTrajectoryHash:item.sourceTrajectoryHash,learnerHash:item.trajectoryHash,independentVerificationFile:path.join(route,'verification.public.json'),coldKeys:Object.keys(cold),formalTrainingStarted:false};
await fs.writeFile(path.join(base,'four-collection.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
