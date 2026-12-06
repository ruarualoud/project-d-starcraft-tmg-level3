import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {directory} from './poland-budget-root.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {endingEntries,endingOptions} from './poland-ending-menu.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

export const folder=new URL('equipped-match/opening-status-abilities/',directory);
export const spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
export function recordFile(parent){assert(/^[a-f0-9]{64}$/.test(parent));return new URL(parent+'.json',folder);}
export function existing(parent){const file=recordFile(parent);return fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;}

// Enumerate the certified characteristic-status domain even if other domains in the same menu take coordinates.
export function inputs(space){
  const result=[];
  for(const domain of endingEntries(space).domains){
    if(domain.kind!=='resolve_characteristic_status_ability')continue;
    for(const option of endingOptions({finite:[],domains:[domain]})??[]){
      result.push({option,action:hash(option.proposal)});
    }
  }
  return result.sort((a,b)=>a.option.proposal.parameters.paymentCardInstanceIds.length-b.option.proposal.parameters.paymentCardInstanceIds.length||
    a.action.localeCompare(b.action));
}


// The denominator belongs to these finite ability domains in this one signed menu.
export function openingStatusBudget(root,parent,state,binding){
  const record=existing(parent);if(!record)return null;
  assert.equal(record.root,root);assert.equal(record.parent,parent);
  assert.equal(record.state,state);assert.equal(record.binding,binding);
  const saved=savedDecisionSpace(spaces,parent);assert.equal(saved.state,state);
  assert.equal(saved.space.legalSpaceHash,record.menu);assert.equal(saved.space.sideKey,record.side);
  assert.equal(saved.space.matchBindingHash,binding);
  const choices=inputs(saved.space),actions=choices.map(c=>c.action);
  assert.equal(choices.length,record.total);assert.equal(hash(actions),record.orderedActions);
  assert.deepEqual(record.attempts.map(r=>r.action),actions.slice(0,record.attempts.length));
  const groups=new Map();
  for(const [i,{option}] of choices.entries()){
    const id=option.proposal.domainId,row=record.attempts[i];
    const group=groups.get(id)??{id,ability:option.ability,unit:option.piece,total:0,accepted:0,rejected:0};
    group.total++;groups.set(id,group);
    if(!row)continue;
    assert.deepEqual(row.proposal,option.proposal);assert.equal(row.ability,option.ability);assert.equal(row.unit,option.piece);
    if(row.status==='verified'){
      assert(/^[a-f0-9]{64}$/.test(row.receipt)&&/^[a-f0-9]{64}$/.test(row.task));group.accepted++;
    }else{assert.equal(row.status,'rejected');assert(row.reason);group.rejected++;}
  }
  return {domains:[...groups.values()],attempts:record.attempts};
}
