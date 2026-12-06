import assert from 'node:assert/strict';
import fs from 'node:fs';
import {read} from './poland-runtime.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const initial=read('initial.json'),proof=read('replay.public.json');
const catalog=initial.state.officialActionRouteCatalogue;
assert.equal(initial.stateHash,proof.initialHash);
const units=catalog.units.map(u=>({unit:u.pieceId,name:u.unitName,side:u.sideKey,
  routes:u.routes.map(r=>({id:r.routeId,name:r.featureName,kind:r.activationKind,sourceKind:r.sourceKind,declared:r.routeStatus,reason:r.reasonCode,witnesses:[]}))}));
const byId=new Map(units.map(u=>[u.unit,u]));
const core={deploy:'Deploy',move:'Move',run:'Run',charge:'Charge',fight:'Fight'};
function witness(unit,name,sourceKind,entry) {
  const rule=byId.get(unit)?.routes.find(r=>r.name===name&&r.sourceKind===sourceKind);
  if(rule)rule.witnesses.push(entry);
}
let pre=proof.initialHash,head=initial.journalHeadHash;
for(let i=1;i<=proof.verified;i++){
  const r=read('steps/'+i+'.json').receipt;
  assert.equal(r.preStateHash,pre);assert.equal(r.previousJournalHash,head);assert.equal(hash(r.events),r.eventsHash);
  pre=r.postStateHash;head=r.journalHash;
  const evidence={source:'cold_replayed_match',revision:i,journal:head};
  if(core[r.action.actionType])witness(r.action.pieceId,core[r.action.actionType],'core_action',evidence);
  for(const e of r.events){
    if(['ranged_attack','melee_attack'].includes(e.type)&&e.weaponName){
      witness(e.pieceId,e.weaponName,'official_card_feature',{...evidence,event:e.type});
    }
  }
}
assert.equal(pre,proof.finalHash);
const browser=JSON.parse(fs.readFileSync(new URL('browser.public.json',directory))).playerTable;
assert.equal(browser.unit,'raven-8');assert.equal(browser.roomRevisionAfter,browser.roomRevisionBefore+1);
witness(browser.unit,'Move','core_action',{source:'player_room_confirmed_move',sourceRevision:browser.sourceRevision,
  roomRevision:browser.roomRevisionAfter,point:browser.applied,evidence:'player-room/drag-confirmed.jpg'});
const rows=units.flatMap(u=>u.routes),witnessed=rows.filter(r=>r.witnesses.length),marked=rows.filter(r=>r.declared==='unsupported_explicit');
const counts={catalogue:rows.length,declared:catalog.routeStatusCounts,units:units.length,
  witnessedEntries:witnessed.length,witnessedAmongMarked:marked.filter(r=>r.witnesses.length).length,
  noWitnessInTheseSourcesAmongMarked:marked.filter(r=>!r.witnesses.length).length};
writeJson(new URL('roster-route-evidence.public.json',directory),{schema:'poland-route-evidence/v1',match:initial.matchBindingHash,
  catalogueHash:catalog.catalogueHash,sourceFinal:proof.finalHash,counts,units,fullMatchAdmission:false,
  scope:'Witnesses cover only the actual parameters and states in the cited records. A missing witness is not evidence that the unit or effect is unavailable.'});
console.log(JSON.stringify(counts));
