import assert from 'node:assert/strict';
import fs from 'node:fs';
import {inflateRawSync} from 'node:zlib';
import {directory,writeJson} from './poland-budget-root.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {recordedValues} from './poland-recorded-values.mjs';
import {terminalOutcome,terminalStateValues} from './poland-terminal-outcome.mjs';
import {createOfficialMissionRuntimeV2} from '../../packages/rule-atoms/official-standard-mission-runtime-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const base=new URL('../../build/',import.meta.url);
const current=new URL('fixed-match-budget-v2/equipped-match/',base);
const load=url=>JSON.parse(fs.readFileSync(url,'utf8'));
const initial=load(new URL('initial.json',current));
const catalogue=initial.state.officialMissionEffectCatalogue;
const kernel=createOfficialMissionRuntimeV2({missionEffectCatalogue:catalogue});
function source(release,revision){
  const dir=new URL((release==='v2'?'fixed-match-budget-v2':'fixed-match-budget')+'/equipped-match/',base);
  const checkpoint=JSON.parse(inflateRawSync(fs.readFileSync(new URL('verified/positions/'+revision+'.deflate',dir))));
  const next=load(new URL('steps/'+(revision+1)+'.json',dir)).receipt;
  const {journalHash,refereeSignature,audit,...body}=next;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(hash(checkpoint.state),next.preStateHash);assert.equal(checkpoint.journalHeadHash,next.previousJournalHash);
  assert.equal(checkpoint.matchBindingHash,next.matchBindingHash);
  if(release==='v2')assert.equal(checkpoint.matchBindingHash,initial.matchBindingHash);
  assert.equal(checkpoint.state.officialMissionEffectCatalogue.catalogueHash,catalogue.catalogueHash);
  assert.equal(checkpoint.state.officialMissionRuntimeState.missionEffectIrHash,initial.state.officialMissionRuntimeState.missionEffectIrHash);
  return {checkpoint,receipt:journalHash,release,revision};
}
const middle=source('v2',227),head=load(new URL('verified-head.public.json',current));
let end;
if(head.terminal&&head.round===5){
  const last=load(new URL('steps/'+head.revision+'.json',current));
  assert.equal(last.receipt.journalHash,head.journal);assert.equal(last.frame.hash,head.stateHash);
  if(last.receipt.events.some(e=>e.type==='mission_end_game_checked'&&e.terminal&&e.round===5))
    end=source('v2',head.revision-1);
}
end??=source('v1',294);
const samples=[
  [middle,9,0,null,null],[middle,0,9,null,null],[middle,10,0,'player1','special'],[middle,0,10,'player2','special'],
  [end,11,7,'player1','limit'],[end,7,11,'player2','limit'],[end,5,5,'draw','limit'],
  [end,10,0,'player1','special'],[end,0,10,'player2','special']
];
const cases=[];
for(const [seed,p1,p2,expected,reason] of samples){
  const state={...seed.checkpoint.state,scores:{player1:p1,player2:p2}};
  const action=kernel.prepareEndGame({state});
  const result=kernel.apply({state,action});assert(result.ok);
  const event=result.events.find(e=>e.type==='mission_end_game_checked');
  assert.equal(event.reason,reason==='special'?'mission_hold_position_special_lead_10_plus':reason==='limit'?'mission_scheduled_round_limit':null);
  const frame={terminal:!!result.state.gameOver,winner:result.state.winner,scores:result.state.scores};
  const outcome=terminalOutcome(frame,result.events);assert.equal(outcome,expected);
  assert.equal(frame.terminal,expected!==null);
  assert.equal(terminalStateValues(result.state)?.outcome??null,expected);
  cases.push({round:state.round,scores:state.scores,outcome,nativeWinner:frame.winner??null,event,
    sourceRelease:seed.release,sourceRevision:seed.revision,sourceNextReceipt:seed.receipt});
}
const tied=cases.find(c=>c.outcome==='draw');
const frame={terminal:true,winner:null,scores:tied.scores};
assert.equal(terminalOutcome(frame,[]),'unknown');
const roomTie={...frame,winner:''};
assert.equal(terminalOutcome(roomTie,[tied.event]),'draw');
assert.equal(terminalOutcome(roomTie,[]),'unknown');
assert.equal(terminalOutcome({...roomTie,scores:{player1:6,player2:7}},[tied.event]),'unknown');
assert.equal(terminalOutcome(roomTie,[tied.event,tied.event]),'unknown');
assert.deepEqual(terminalStateValues({gameOver:true,winner:'',scores:tied.scores,log:[{events:[tied.event]}]}),
  {outcome:'draw',player1:['0/1','0/1'],player2:['0/1','0/1']});
assert.deepEqual(terminalStateValues({gameOver:true,winner:null,scores:tied.scores,log:[]}),
  {outcome:'unknown',player1:['0/1','1/1'],player2:['0/1','1/1']});
assert.equal(terminalOutcome({...frame,winner:'player1'},[tied.event]),'unknown');
const bounds={};
for(const winner of ['draw','unknown']){
  const row={revision:0,parent:'source',child:'terminal',action:'move',kind:'pass',side:'player1',weight:1,total:1};
  const report=recordedValues([row],{revision:1,terminal:true,winner,journal:'terminal'},new Map());
  const expected=winner==='draw'?['0/1','0/1']:['0/1','1/1'];
  bounds[winner]={};
  for(const side of ['player1','player2']){
    bounds[winner][side]=report.positions[0][side].selected;
    assert.deepEqual(bounds[winner][side],expected);
  }
}
const evidence={scope:'mission_rule_and_value_regression_only',mission:initial.state.officialMissionRuntimeState.missionEffectIrHash,
  catalogue:catalogue.catalogueHash,cases,bounds,reachableFromOpeningProved:false,trainingTruth:false};
assert.equal(directory.href,new URL('fixed-match-budget-v2/',base).href);
writeJson(new URL('mission-terminal-rules.public.json',current),evidence);
console.log('Verified',cases.length,'native scoring checks, draw and unknown intervals for both players.');
