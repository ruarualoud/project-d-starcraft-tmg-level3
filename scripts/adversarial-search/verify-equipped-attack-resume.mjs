import assert from 'node:assert/strict';
import fs from 'node:fs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {readOfficialAttackTargetReactionParentV1 as readParent} from '../../packages/product-composition/official-attack-target-reaction-context-v1.mjs';

const output=new URL('equipped-match/',directory);
const read=name=>JSON.parse(fs.readFileSync(new URL(name,output)));
const checkpoint=read('verified/60.json');
const original=read('steps/60.json').receipt;
assert.equal(checkpoint.stateHash,original.postStateHash);
assert.equal(checkpoint.journalHeadHash,original.journalHash);
assert.equal(hash(checkpoint.state),checkpoint.stateHash);
const parent=readParent(checkpoint.state);
assert.equal(parent.stage,'ready');
assert.equal(parent.pieceId,'jim_raynor-9');
assert.equal(parent.targetId,'immortal-3');
assert.throws(()=>readParent({...checkpoint.state,round:checkpoint.state.round+1}),/PARENT_INVALID/);

const {room}=restoreEquippedPolandRoom({reuse:false});
assert.equal(room.initial.matchBindingHash,checkpoint.matchBindingHash);
const {space,side}=room.menu(checkpoint);
assert.equal(side,parent.sideKey);
const choices=[...space.finiteActions.map(row=>row.action),...space.parameterDomains];
assert(choices.length>0);
assert(choices.every(action=>action.actionType!=='request_ancestral_wisdom_payment'));
const continuation=choices.find(action=>action.pieceId===parent.pieceId &&
  (action.actionType==='ranged_attack' || action.actionType==='roll_ranged_attack_hit_pool'));
assert(continuation,JSON.stringify(choices.map(action=>[action.actionType,action.pieceId])));
const study=studyFor(checkpoint,{},room);
const defender=room.engine.legalSpace(checkpoint,{seatAuthority:study.auth.player2});
assert.equal(defender.finiteActions.length+defender.parameterDomains.length,0);
assert.equal(hash(checkpoint.state),checkpoint.stateHash);
const result={binding:checkpoint.matchBindingHash,at:checkpoint.stateRevision,journal:original.journalHash,
  attacker:parent.pieceId,target:parent.targetId,weapon:parent.sourceAction.weaponName,attackerChoices:choices.map(action=>action.actionType),
  defenderChoices:0,legalSpaceHash:space.legalSpaceHash,trainingTruth:false};
writeJson(new URL('target-window-resume.public.json',output),result);
console.log(result);
