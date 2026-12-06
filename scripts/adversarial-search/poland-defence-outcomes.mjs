import fs from 'node:fs';
import assert from 'node:assert/strict';
import {directory,writeJson} from './poland-budget-root.mjs';
import {createEquippedReplayReader,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {facesFromRecordedRoll,applyConditionalRoll} from './poland-finite-dice.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

// Enumerate a conditional finite defence roll of the equipped match through
// Rules. Conditional states are distinct from the signed played journal.
const revision=Number(process.argv[2]??86),budget=Number(process.argv[3]??216);
assert(Number.isSafeInteger(revision)&&revision>=0&&Number.isSafeInteger(budget)&&budget>0);
const r=verifiedEquippedStep(revision+1)?.receipt;
assert(r&&r.action.actionType==='resolve_ranged_attack_defence_pool'&&r.proposal.kind==='finite');
const spec=r.chanceReveal.spec,total=spec.faces**spec.count;
assert(spec.kind==='fixed_roll_sequence'&&spec.faces===6&&Number.isSafeInteger(total));
const {room}=restoreEquippedPolandRoom();
const env=createEquippedReplayReader(room).at(revision);
assert.equal(env.stateHash,r.preStateHash);assert.equal(env.journalHeadHash,r.previousJournalHash);
assert.equal(env.matchBindingHash,r.matchBindingHash);
const decision=room.menu(env),entry=decision.space.finiteActions.find(a=>a.actionKey===r.proposal.actionKey);
assert.equal(decision.side,r.applyingSeatKey);assert(entry);assert.equal(hash(entry.action),hash(r.action));
const file=new URL('equipped-match/defence-outcomes-'+revision+'.public.json',directory);
const actualFaces=r.chanceReveal.reveals.map(v=>v.outcome);
function resolve(faces){
  const applied=applyConditionalRoll(room,env,entry.action,spec,faces);
  const facts=applied.events.find(e=>e.type==='ranged_armour_pool_rolled_pending_tough')?.armourFacts;
  assert(facts,'Expected a staged ranged defence result');
  return {faces,events:hash(applied.events),rulesState:hash(applied.state),saves:facts.armour.saves,
    failedDieIndices:facts.failedDieIndices,maximumConversions:facts.maximumConvertedDice};
}
const actual=resolve(actualFaces);assert.equal(actual.events,r.eventsHash);
const report=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{schema:'equipped-conditional-defence/v1',source:env.stateHash,
  parent:env.journalHeadHash,receipt:r.journalHash,action:r.proposalHash,binding:env.matchBindingHash,
  revision,spec,total,scope:'staged_armour_saves',actual,rows:[],trainingTruth:false};
assert.equal(report.schema,'equipped-conditional-defence/v1');assert.equal(report.source,env.stateHash);
assert.equal(report.receipt,r.journalHash);assert.equal(report.action,r.proposalHash);assert.deepEqual(report.actual,actual);
const facesAt=i=>facesFromRecordedRoll(spec,actualFaces,i);
assert(report.rows.length<=total);
for(const [i,row] of report.rows.entries())assert.deepEqual(row.faces,facesAt(i));
for(let i=report.rows.length,limit=Math.min(total,i+budget);i<limit;i++){
  const row=i===0?actual:resolve(facesAt(i));report.rows.push(row);
  report.covered=report.rows.length;report.remaining=total-report.covered;
  report.countBySaves={};
  for(const item of report.rows)report.countBySaves[item.saves]=(report.countBySaves[item.saves]??0)+1;
  writeJson(file,report);
  if(i===0||report.covered%12===0||report.remaining===0)console.log(revision,report.covered,'/',total,report.countBySaves);
}
