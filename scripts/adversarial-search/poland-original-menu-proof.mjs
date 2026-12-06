import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {atomicWrite} from '../lib/development-context.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {checkedMenu,verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {directory} from './poland-budget-root.mjs';

const folder=new URL('equipped-match/',directory);
export function originalMenuParents(){
  const dir=new URL('original-menu-proofs/',folder);
  return fs.existsSync(dir)?fs.readdirSync(dir).filter(name=>/^[a-f0-9]{64}\.json\.gz$/.test(name)).map(name=>name.slice(0,64)):[];
}
export function originalMenuRef(parent){
  assert(/^[a-f0-9]{64}$/.test(parent));
  return 'original-menu-proofs/'+parent+'.json.gz';
}

export function verifyOriginalMenu(packet,parent){
  const {menu,spaces,witness}=packet;
  assert.equal(packet.schema,'poland-original-menu/v1');
  const {audit,refereeSignature,journalHash,...body}=witness;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(menu.journal,parent);assert.equal(witness.previousJournalHash,parent);
  assert.equal(witness.roomId,'poland-r1-equipped');assert.equal(spaces.active.roomId,witness.roomId);
  assert.equal(spaces.active.stateRevision,witness.preStateRevision);assert.equal(menu.binding,witness.matchBindingHash);
  assert.equal(menu.state,witness.preStateHash);assert.equal(menu.side,witness.applyingSeatKey);
  assert.equal(menu.legalSpace,witness.legalSpaceHash);assert.equal(hash(witness.proposal),witness.proposalHash);
  const options=checkedMenu(menu,spaces);
  assert(options?.some(o=>hash(o.proposal)===witness.proposalHash));
  return {menu,witness,finiteActions:spaces.active.finiteActions,parameterDomains:spaces.active.parameterDomains,actions:options.map(o=>hash(o.proposal)),ref:originalMenuRef(parent)};
}
export function readOriginalMenu(parent){
  const url=new URL(originalMenuRef(parent),folder);
  if(!fs.existsSync(url))return null;
  return verifyOriginalMenu(JSON.parse(gunzipSync(fs.readFileSync(url))),parent);
}
export async function saveOriginalMenu(plan,witness){
  if(!plan.menu.covered||!plan.proposals?.length)return null;
  const packet={schema:'poland-original-menu/v1',menu:plan.menu,spaces:plan.spaces,witness};
  const result=verifyOriginalMenu(packet,witness.previousJournalHash),url=new URL(result.ref,folder);
  const prior=readOriginalMenu(witness.previousJournalHash);
  if(prior){assert.deepEqual(prior.actions,result.actions);return prior;}
  await atomicWrite(fileURLToPath(url),gzipSync(JSON.stringify(packet),{level:1}));
  return result;
}
