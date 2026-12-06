import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {scopeRequests,verifyProspectiveScope} from './support/starcraft-ppo-pilot-scope.mjs';
import {verifyPpoScenarioTransfer} from './support/starcraft-ppo-v31-host-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const [source,sameScenario,truncated,output]=process.argv.slice(2);
const read=async (folder,name)=>JSON.parse(await fs.readFile(path.join(folder,name),'utf8'));
const [a,b,oldPolicy,newPolicy]=await Promise.all([read(source,'authority.json'),read(sameScenario,'authority.json'),
  read(source,'behavior-checkpoint.json'),read(sameScenario,'behavior-checkpoint.json')]);
const transfer=verifyPpoScenarioTransfer(a.state,b.state,oldPolicy.freeze,newPolicy.freeze);
assert.notEqual(transfer.sourceInitialBoardHash,transfer.actualInitialBoardHash);
const changed=structuredClone(b.state);changed.board.widthInches++;
assert.throws(()=>verifyPpoScenarioTransfer(a.state,changed,oldPolicy.freeze,{...newPolicy.freeze,initialBoardHash:hash(changed.board)}));
const collection={policyId:'test',results:[{episodeId:'test',terminated:true,truncated:false,acceptedJournal:7,finalStateHash:'end',rolloutHash:'roll'}]};
const cold={episodeId:'test',terminal:true,coldProcessReplay:true,actorReencodingMatches:true,admission:{technicalEligibilityChecksPassed:true},
  rosterEvaluation:{pairHash:'pair'},fullMatch:{reasons:['full_match_not_admitted'],minerals:{player1:2000,player2:2000},initialStateHash:'opening'},
  checks:{actions:7,hiddenNoninterference:7,futureNoninterference:7,
    seatVisibility:{mode:'closed',positions:8,firstStateHash:'opening',lastStateHash:'end',
      bySeat:Object.fromEntries(['player1','player2'].map(seat=>[seat,{positions:8,digest:hash(seat)}]))}},
  trajectoryHash:'view',finalStateHash:'end',rolloutHash:'roll'};
const requests=result=>scopeRequests('build/ppo-v31/scope-contract-only/collection.public.json',collection,
  {sourceCollectionHash:hash(collection),policyId:collection.policyId,results:[result]});
const [pending]=requests(cold);assert.equal(pending.decision,'pending');
await assert.rejects(verifyProspectiveScope(pending),/pending scope/);
const invalid=[r=>{r.terminal=false;},r=>{r.coldProcessReplay=false;},r=>{r.actorReencodingMatches=false;},
  r=>{r.fullMatch.minerals.player1=1999;},r=>{r.fullMatch.reasons.push('no_native_terminal');},r=>{r.checks.hiddenNoninterference--;},
  r=>{r.admission.technicalEligibilityChecksPassed=false;},r=>{r.finalStateHash='wrong';},
  r=>{delete r.checks.seatVisibility;},r=>{r.checks.seatVisibility.bySeat.player2.positions--;},
  r=>{r.checks.seatVisibility.bySeat.player2={...r.checks.seatVisibility.bySeat.player1};},
  r=>{r.checks.seatVisibility.lastStateHash='another-game';}];
for(const modify of invalid){const row=structuredClone(cold);modify(row);assert.deepEqual(requests(row),[]);}
const archived=await read(truncated,'collection.public.json'),verification=await read(truncated,'verification.public.json');
assert.deepEqual(scopeRequests(path.join(truncated,'collection.public.json'),archived,verification),[]);
const report={realOpeningTransferVerified:true,derivedOnlyPaths:transfer.derivedIdentityHashPaths.length,changedMapRejected:true,
  syntheticPositiveRequestPending:true,ineligibleControlsRejected:invalid.length,actualTruncationRejected:true,approvalsIssued:0,formalUpdates:0};
await atomicWrite(path.resolve(output),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
