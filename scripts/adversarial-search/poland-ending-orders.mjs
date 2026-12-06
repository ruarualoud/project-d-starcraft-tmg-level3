import assert from 'node:assert/strict';
import fs from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {evaluateWarmachineExactOwnerChanceDagV1 as evaluate} from '../../../portable-search-kit/reference/src/search/exact-owner-chance-dag-value-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {createEquippedReplayReader,equippedReplayStatus,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';
import {releaseVersion} from './poland-release-profile.mjs';
import {publishRecordedValues} from './poland-recorded-values.mjs';

// The last choice of first actor is often close enough to the actual
// score check to search both orders. Preserve every omitted action as open.
const sourceFolder=new URL('equipped-match/',directory);
const data=name=>JSON.parse(fs.readFileSync(new URL(name,sourceFolder)));
const signedFinal=releaseVersion==='v2'&&process.argv.includes('--signed-final');
if(!signedFinal)while(!equippedReplayStatus()?.terminal)await wait(15000);
const head=equippedReplayStatus();
const {room}=restoreEquippedPolandRoom();
let revision,origin,observed;
function committedStep(n){
  const file=new URL('steps/'+n+'.json',sourceFolder);
  if(!fs.existsSync(file))return null;
  const step=JSON.parse(fs.readFileSync(file)),r=step.receipt;
  const {audit,journalHash,refereeSignature,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(r.matchBindingHash,head.binding);assert.equal(r.postStateRevision,n);
  assert.equal(r.postStateHash,step.frame.hash);return step;
}
if(signedFinal){
  // Prove suffixes from the signed combat anchor while the separate from-start replay catches up.
  const game=data('match.public.json'),last=committedStep(game.steps);
  assert(last.frame.terminal&&last.public.round===5);assert.equal(last.frame.hash,game.finalHash);
  assert.equal(game.initialHash,room.initial.stateHash);assert.equal(room.initial.matchBindingHash,head.binding);
  const captured=data('ending-key.json');origin=captured.env;revision=origin.stateRevision;
  const prior=committedStep(revision);observed=committedStep(revision+1).receipt;
  assert.equal(origin.roomId,room.initial.roomId);assert.equal(origin.matchBindingHash,head.binding);
  assert.equal(origin.privateJournalSequence,prior.receipt.privateJournalSequence);
  assert.equal(hash(origin.state),prior.frame.hash);assert.equal(origin.stateHash,prior.frame.hash);
  assert.equal(origin.journalHeadHash,prior.receipt.journalHash);assert.equal(hash(captured.proposal),observed.proposalHash);
  assert.equal(observed.action.actionType,'choose_first_actor');assert.equal(observed.preGameClock.phase,'combat');
}else{
  revision=head.revision-1;
  while(revision>0){
    const step=verifiedEquippedStep(revision+1);
    if(step?.public.type==='choose_first_actor'&&step.public.round===5&&step.public.phase==='combat')break;
    revision--;
  }
  assert(revision>0,'No final combat first-actor decision in the verified match');
  origin=createEquippedReplayReader(room).at(revision);observed=verifiedEquippedStep(revision+1).receipt;
}
const cold=studyFor(origin,{reuse:false});
assert.equal(origin.stateHash,observed.preStateHash);assert.equal(origin.journalHeadHash,observed.previousJournalHash);
assert.equal(origin.matchBindingHash,head.binding);assert.equal(origin.state.round,5);
const one={numerator:'1',denominator:'1'},open='@open',endings=new Map(),openStates=[],receipts=[],rootChoices=[];
const graph={rootBranches:[{actionKey:'opening',successors:[{stateHash:origin.journalHeadHash,probability:one}]}],nodes:[],edges:[]};
const edge=(from,key,to)=>graph.edges.push({fromStateHash:from,actionKey:key,toStateHash:to,probability:one});
const terminalResults=[],completeMenus=[];
function expand(env,depth,events=[]){
  const from=env.journalHeadHash;
  if(env.state.gameOver){
    const st=env.state,outcome=terminalOutcome({terminal:true,winner:st.winner,scores:st.scores},events);
    endings.set(from,outcome);
    terminalResults.push({journal:from,state:env.stateHash,revision:env.stateRevision,round:st.round,scores:st.scores,reason:st.terminalReason,nativeWinner:st.winner??null,outcome});
    return;
  }
  if(depth>=10||receipts.length>=28){openStates.push(from);return;}
  const decision=room.menu(env),{side,space}=decision;
  const native=seat=>room.runtime.enumerate(env.state,{sideKey:seat,matchBinding:env.matchBinding});
  const active=native(side),other=native(side==='player1'?'player2':'player1');
  if(env.matchBinding.rulesRuntimeBinding?.legalSpaceComplete!==true||
    [active,other].some(m=>m.legalSpaceComplete!==true||m.unsupportedDiagnostics?.length)||
    other.candidates.length||other.parameterDomains.length){openStates.push(from);return;}
  graph.nodes.push({stateHash:from,decisionKind:'owned_choice',decisionOwnerSideKey:side});
  if(space.parameterDomains.length||active.parameterDomains.length||space.finiteActions.length!==active.candidates.length||
    !space.finiteActions.length)edge(from,'@other',open);
  else completeMenus.push({journal:from,state:env.stateHash,side,actions:space.finiteActions.map(a=>hash({kind:'finite',actionKey:a.actionKey})),legalSpace:space.legalSpaceHash});
  for(const candidate of space.finiteActions){
    // Avoid budgeting an unobserved dice outcome as a deterministic edge.
    const proposal={kind:'finite',actionKey:candidate.actionKey},action=hash(proposal);
    if(!depth)rootChoices.push({action,first:candidate.action.chosenFirstActorSideKey});
    if(receipts.length>=28||candidate.action.chance){edge(from,action,open);continue;}
    const actual=releaseVersion==='v2'?(signedFinal?committedStep(env.stateRevision+1):verifiedEquippedStep(env.stateRevision+1))?.receipt:null;
    const useOriginal=actual?.previousJournalHash===from&&actual.proposalHash===action;
    const applied=useOriginal?null:room.commit(env,decision,proposal,'ending-orders-'+hash([from,proposal]));
    const r=useOriginal?actual:applied.receipt;
    const check=cold.engine.replay({initialEnvelope:env,journal:[r]});
    assert(check.ok);assert.equal(r.matchBindingHash,head.binding);assert.equal(r.previousJournalHash,from);
    assert.equal(r.preStateHash,env.stateHash);assert.equal(r.proposalHash,action);
    assert.equal(check.envelope.journalHeadHash,r.journalHash);assert.equal(check.envelope.stateHash,r.postStateHash);if(applied)assert.equal(applied.envelope.stateHash,check.envelope.stateHash);
    receipts.push(r);console.log('Verified ending action',depth+1,side,r.action.actionType,receipts.length);
    if(r.chanceReveal){edge(from,action,open);continue;}
    edge(from,action,r.journalHash);expand(check.envelope,depth+1,r.events);
  }
}
expand(origin,0);
assert.deepEqual(rootChoices.map(c=>c.first).sort(),['player1','player2']);
const values={};
for(const seat of ['player1','player2']){
  const leaves=new Map([open,...openStates].map(key=>[key,{lower:0,upper:1}]));
  for(const [key,winner] of endings)leaves.set(key,winner==='unknown'?{lower:0,upper:1}:{lower:Number(seat===winner),upper:Number(seat===winner)});
  const result=evaluate(graph,{perspectiveSideKey:seat,terminalMetricByStateHash:leaves,
    objectives:['lower','upper'].map(key=>({objectiveKey:key,dimensionKeys:[key]}))});
  assert(result.exactComplete,result.issues.join(', '));values[seat]={before:[],choices:{}};
  for(const objective of result.objectives){
    const key=objective.objectiveKey,row=objective.policyRows.find(r=>r.stateHash===origin.journalHeadHash);
    assert(row);const fraction=x=>x.numerator+'/'+x.denominator;
    values[seat].before.push(fraction(row.value[key]));
    for(const choice of rootChoices){
      const action=row.actionRows.find(r=>r.actionKey===choice.action);assert(action);
      (values[seat].choices[choice.action]??=[]).push(fraction(action.value[key]));
    }
  }
}
const proof={binding:head.binding,revision,state:origin.stateHash,journal:origin.journalHeadHash,
  recordedAction:observed.proposalHash,sourceReceipt:observed.journalHash,rootChoices,values,
  terminalCount:endings.size,unexpanded:openStates.length,openEdges:graph.edges.filter(e=>e.toStateHash===open).length,
  rootMenuOpen:graph.edges.some(e=>e.fromStateHash===origin.journalHeadHash&&e.actionKey==='@other'),
  receipts,terminalResults,completeMenus,terminalJournals:Object.fromEntries(endings),trainingTruth:false};
assert(rootChoices.some(row=>row.action===proof.recordedAction));
const file=new URL('equipped-match/ending-orders.public.json',directory);
if(fs.existsSync(file)){
  const prior=JSON.parse(fs.readFileSync(file));assert.equal(prior.journal,proof.journal);assert.deepEqual(prior.values,values);
}else writeJson(file,proof);
await publishRecordedValues();
console.log(JSON.stringify({revision,values,terminals:endings.size,open:proof.openEdges+proof.unexpanded}));
