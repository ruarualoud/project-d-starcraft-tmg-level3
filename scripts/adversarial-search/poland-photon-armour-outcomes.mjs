import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {restorePhotonRevisionRoom} from './poland-equipped-room.mjs';
import {photonFolder,photonRevisionAnchor,photonRevisionScene,photonRevisionReceipt,verifiedPhotonLine} from './poland-photon-source-evidence.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {revisedEntrySettlement,entryArmourFiles} from './poland-revised-entry-reactions.mjs';
import {applyConditionalRoll,facesFromRecordedRoll} from './poland-finite-dice.mjs';

const budget=Number(process.argv[2]??216);assert(Number.isSafeInteger(budget)&&budget>0);
const source=verifiedPhotonLine();assert(source);
const leaf=process.argv[3]??source.sourceReaction;
assert(/^[a-f0-9]{64}$/.test(leaf));
const label=leaf===source.sourceReaction?null:JSON.parse(fs.readFileSync(new URL('source-entry-reactions/'+leaf+'.json',photonFolder))).label;
if(label)assert(revisedEntrySettlement(originalGraph().data.root,leaf));
const roll=photonRevisionReceipt(7,label),last=photonRevisionReceipt(8,label),spec=roll.chanceReveal.spec;
assert.equal(roll.action.actionType,'roll_automatic_hits_armour_pool');
assert.deepEqual(spec,{kind:'fixed_roll_sequence',faces:6,count:3,layout:{hit:0,armour:3,evade:0,surge:0}});
const room=restorePhotonRevisionRoom(),env=photonRevisionAnchor(room,photonRevisionScene('q'+(label??'')+'6'));
assert.equal(env.journalHeadHash,roll.previousJournalHash);assert.equal(env.stateHash,roll.preStateHash);
const menu=room.menu(env),action=menu.space.finiteActions.find(f=>f.actionKey===roll.proposal.actionKey)?.action;
assert.deepEqual(action,roll.action);
const observed=roll.chanceReveal.reveals.map(x=>x.outcome),total=spec.faces**spec.count;
const files=entryArmourFiles(leaf),file=files.report,lock=new DatabaseSync(fileURLToPath(files.lock));
const read=f=>JSON.parse(fs.readFileSync(f));
function resolve(faces){
  const after=applyConditionalRoll(room,env,action,spec,faces),rolled=after.events.find(e=>e.type==='automatic_hits_armour_pool_rolled');
  assert.equal(rolled.targetId,'raven-8');assert.deepEqual(rolled.armourFacts.armourRolls,faces);
  const row={faces,saves:rolled.armourFacts.originalSaves,events:hash(after.events),rollState:hash(after.state)};
  const choices=[];
  for(const sideKey of ['player1','player2']){
    const legal=room.runtime.enumerate(after.state,{sideKey,matchBinding:env.matchBinding});
    assert(legal.legalSpaceComplete);
    choices.push(...legal.candidates,...legal.parameterDomains);
  }
  if(choices.length!==1||choices[0].actionType!=='resolve_automatic_hits_evade_pool')return {...row,open:true};
  const done=room.runtime.apply(after.state,choices[0],{matchBinding:env.matchBinding,postRevision:8});
  assert(done.ok,JSON.stringify(done.reason??done.error));
  const event=done.events.find(e=>e.type==='automatic_hits_damage');
  assert(event&&done.events.some(e=>e.type==='automatic_hits_complete')&&!done.state.pendingOfficialAutomaticHits);
  assert.equal(event.targetId,'raven-8');assert(!event.stages.evadeEligible);assert.equal(event.stages.toughValue,0);
  assert.equal(done.state.activeSideKey,'player1');assert.equal(done.state.selectedRosterActivationWindow?.pieceId,'raven-8');
  return {...row,damage:event.stages.totalDamage,remainingWounds:done.state.pieces.find(p=>p.id===event.targetId).models[0].remainingWounds,
    settledEvents:hash(done.events),settledState:hash(done.state)};
}
try{
  lock.exec('BEGIN IMMEDIATE');
  const report=fs.existsSync(file)?read(file):{binding:env.matchBindingHash,parent:env.journalHeadHash,state:env.stateHash,
    action:roll.proposalHash,signedRoll:roll.journalHash,signedSettlement:last.journalHash,spec,total,rows:[],trainingTruth:false};
  assert.equal(report.binding,source.binding);assert.equal(report.signedRoll,roll.journalHash);assert.equal(report.parent,env.journalHeadHash);
  for(const [i,row] of report.rows.entries())assert.deepEqual(row.faces,facesFromRecordedRoll(spec,observed,i));
  const actual=resolve(observed);assert.equal(actual.events,roll.eventsHash);assert.equal(actual.settledEvents,last.eventsHash);
  const end=photonRevisionAnchor(room,photonRevisionScene('q'+(label??'')+'8'));
  assert.equal(actual.remainingWounds,end.state.pieces.find(p=>p.id==='raven-8').models[0].remainingWounds);
  assert.equal(last.postStateHash,end.stateHash);
  assert.equal(actual.damage,last.events.find(e=>e.type==='automatic_hits_damage'&&e.targetId==='raven-8').stages.totalDamage);
  if(report.rows.length)assert.deepEqual(report.rows[0],actual);
  const initial=report.rows.length;
  for(let i=initial;i<Math.min(total,initial+budget);i++){
    const row=i===0?actual:resolve(facesFromRecordedRoll(spec,observed,i));report.rows.push(row);
    report.covered=report.rows.length;report.remaining=total-report.covered;
    report.byDamage={};report.openChoices=0;
    for(const r of report.rows){if(r.open)report.openChoices++;else report.byDamage[r.damage]=(report.byDamage[r.damage]??0)+1;}
    writeJson(file,report,{flush:true});
    if(i===0||report.covered%24===0||!report.remaining)console.log(report.covered,'/',total,report.byDamage,'open',report.openChoices);
  }
}finally{lock.close();}
