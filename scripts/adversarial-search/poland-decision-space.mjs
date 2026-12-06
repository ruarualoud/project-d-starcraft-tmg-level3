import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gzipSync,gunzipSync} from 'node:zlib';
import {atomicWrite} from '../lib/development-context.mjs';
import {authorityCore} from './poland-ending-menu.mjs';

function paths(folder,parent){
  assert(typeof parent==='string'&&/^[a-f0-9]{64}$/.test(parent));
  return {packed:path.join(folder,'decision-menus',parent.slice(0,2),parent+'.json.gz'),legacy:path.join(folder,'legal-'+parent+'.json')};
}
export function savedDecisionSpace(folder,parent){
  const {packed,legacy}=paths(folder,parent);
  const bytes=fs.existsSync(packed)?gunzipSync(fs.readFileSync(packed)):fs.existsSync(legacy)?fs.readFileSync(legacy):null;
  if(!bytes)return null;
  const packet=JSON.parse(bytes);
  assert.equal(packet.parent,parent);assert.equal(packet.state,packet.space.stateHash);
  authorityCore(packet.space);return packet;
}
export async function saveDecisionSpace(folder,env,decision){
  const {space,side}=decision,core=authorityCore(space),parent=env.journalHeadHash;
  assert.equal(core.stateHash,env.stateHash);assert.equal(core.matchBindingHash,env.matchBindingHash);
  assert.equal(core.roomId,env.roomId);assert.equal(core.sideKey,side);
  const existing=savedDecisionSpace(folder,parent);
  if(existing){assert.equal(existing.space.legalSpaceHash,space.legalSpaceHash);return;}
  const packet={parent,state:env.stateHash,space:{...core,legalSpaceHash:space.legalSpaceHash}};
  await atomicWrite(paths(folder,parent).packed,gzipSync(JSON.stringify(packet)));
}
