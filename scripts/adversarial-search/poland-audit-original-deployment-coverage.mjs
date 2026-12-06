import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {nextGridCertificate} from './poland-certified-deployment-grid.mjs';
import {fileURLToPath} from 'node:url';
import {atomicWrite} from '../lib/development-context.mjs';
import {directory} from './poland-budget-root.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {readVerifiedPosition} from './poland-verified-positions.mjs';
import {indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {gridBoundaryChecks} from './poland-verify-grid-bound.mjs';
import {placementWindow} from './poland-deployment-grid.mjs';
import {gridBoundary} from './poland-grid-bound.mjs';

assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
const match=new URL('equipped-match/',directory),catalog=JSON.parse(fs.readFileSync(new URL('original-deployment-coverage.public.json',match)));
const hand=verifiedEquippedStep(2).receipt;
assert.equal(hand.journalHash,catalog.root);assert.equal(hand.postStateHash,catalog.state);
const args=process.argv.slice(2),option=args[0];
assert(args.length<=1);
const batch=/^--groups=([1-9]\d*)$/.exec(option??'');
assert(!option||batch||/^[a-f0-9]{64}$/.test(option));
const limit=batch?Number(batch[1]):1;assert(Number.isSafeInteger(limit));
const folder=new URL('original-deployment-boundaries/',match);
fs.mkdirSync(folder,{recursive:true});
const lock=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',folder)));
async function certify(action,source,room,study,menu){
  const row=catalog.rows.flatMap(g=>g.actions).find(a=>a.action===action);assert(row?.proof);
  const r=indexedOriginalReceipt(catalog.root,row.receipt);assert(r);
  const d=menu.space.parameterDomains.find(d=>d.domainId===r.proposal.domainId);
  const e=d.constraints.entrySegments.find(e=>e.segmentId===r.proposal.parameters.entrySegmentId);
  const proof=gridBoundary(source.state,d,e,r.proposal,placementWindow(d,e,r.proposal),r);
  assert.deepEqual(proof,row.proof);
  const checks=gridBoundaryChecks(source,study,menu,d,e,r.proposal,proof);
  if(!checks.some(c=>c.inside&&c.accepted)){
    const anchor=study.engine.preview({envelope:source,seatAuthority:study.auth[menu.side],proposal:r.proposal});
    assert(anchor.ok);assert.equal(anchor.preview.core.proposalHash,action);
    assert.equal(anchor.preview.core.result.postStateHash,r.postStateHash);
    checks.push({along:proof.window.anchorAlong,depth:proof.window.anchorDepth,inside:true,accepted:true,action,adjudication:r.postStateHash});
  }
  assert(checks.some(p=>!p.inside));assert(checks.some(p=>p.inside));assert(checks.every(p=>p.inside||!p.accepted));
  const replay=room.engine.replay({initialEnvelope:source,journal:[r]});assert(replay.ok);
  assert.equal(replay.appliedCount,1);assert.equal(replay.envelope.journalHeadHash,row.receipt);assert.equal(replay.envelope.stateHash,r.postStateHash);
  const evidence={root:catalog.root,binding:catalog.binding,hand:3,menu:catalog.legalSpace,action,proof:proof.digest,
    unit:d.pieceId,entry:e.segmentId,receipt:r.journalHash,post:r.postStateHash,checks,window:proof.window.total,
    excluded:proof.excluded,remaining:proof.inside.total,entireFormationDomain:false,trainingTruth:false};
  await atomicWrite(fileURLToPath(new URL('original-deployment-boundaries/'+action+'.json',match)),JSON.stringify(evidence,null,2)+'\n');
  console.log(JSON.stringify({unit:evidence.unit,entry:evidence.entry,verified:checks.length,excluded:evidence.excluded,remaining:evidence.remaining}));
}
async function run(){
  try{lock.exec('BEGIN IMMEDIATE');}catch(error){if((error.errcode&255)===5)return;throw error;}
  let action=batch?nextGridCertificate({groupsOnly:true,coverage:catalog}):option??verifiedEquippedStep(3).receipt.proposalHash;
  if(!action)return;
  const {room}=restoreEquippedPolandRoom({reuse:false});
  const source=readVerifiedPosition(room.engine,room.initial,hand);assert(source);
  const study=studyFor(source,{},room),menu=study.menu(source);
  assert.equal(menu.space.legalSpaceHash,catalog.legalSpace);assert.equal(menu.side,catalog.side);
  for(let i=0;i<limit&&action;i++){
    await certify(action,source,room,study,menu);
    if(batch&&i+1<limit)action=nextGridCertificate({groupsOnly:true,coverage:catalog});
  }
}
try{await run();}finally{lock.close();}
