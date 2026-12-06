import fs from 'node:fs';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {readOriginalMenu} from './poland-original-menu-proof.mjs';

const folder=new URL('equipped-match/ending-tree/',directory);
const verified=new Map();
const stamp=stat=>[stat.ino,stat.size,stat.mtimeMs].join('/');
// Expose only edges which already have an independently replayed, signed position.
// The native menu verifier and outcome solver check the assembled tree again.
export function pendingEndingProof(origin,rootPacket,action,observe=file=>fs.statSync(file,{throwIfNoEntry:false})){
  const move=rootPacket.moves.find(m=>m.action===action);if(!move)return null;
  function edgeAt(parent,key){
    const file=new URL('edge-'+hash([parent,key])+'.json',folder);
    const edge=observe(file);if(!edge)return null;
    const saved=verified.get(file.href),edgeStamp=stamp(edge);
    const r=saved?.edgeStamp===edgeStamp?saved.r:JSON.parse(fs.readFileSync(file));
    assert.equal(r.previousJournalHash,parent);assert.equal(r.proposalHash,key);assert.equal(r.matchBindingHash,origin.matchBindingHash);
    const checkpoint=new URL('positions/'+r.journalHash+'.deflate',folder),stat=observe(checkpoint);
    if(!stat)return null;
    const checkpointStamp=stamp(stat);
    if(saved?.edgeStamp===edgeStamp&&saved.checkpointStamp===checkpointStamp)return saved;
    const position=checkedEndingCheckpoint(r,checkpoint);if(!position)return null;
    const value={r,position,edgeStamp,checkpointStamp};
    if(verified.size>=128&&!saved)verified.delete(verified.keys().next().value);
    verified.set(file.href,value);return value;
  }
  function visit({r,position}){
    const journal=r.journalHash,state=r.postStateHash,open={journal,state,open:true};
    if(r.chanceReveal||r.action.chance||r.manualAdjudication)return open;
    if(position.terminal){
      const winner=position.terminal.outcome;
      return ['player1','player2','draw'].includes(winner)?{journal,state,terminal:true,winner,scores:position.scores}:open;
    }
    if(!observe(new URL('space-'+journal+'.json.gz',folder))||!observe(new URL('../original-menu-proofs/'+journal+'.json.gz',folder)))return open;
    const saved=readOriginalMenu(journal);if(!saved)return open;
    assert.equal(saved.menu.state,state);assert.equal(saved.menu.binding,origin.matchBindingHash);
    const node={menu:saved.menu,branches:[],remainingActions:[]};
    for(const key of saved.actions){
      const next=edgeAt(journal,key);
      if(next)node.branches.push({action:key,child:visit(next)});
      else node.remainingActions.push(key);
    }
    return node;
  }
  const first=edgeAt(origin.previousJournalHash,action);if(!first)return null;
  if(first.r.chanceReveal||first.r.action.chance||first.r.manualAdjudication)return null;
  return {revision:origin.preStateRevision,binding:origin.matchBindingHash,state:origin.preStateHash,journal:origin.previousJournalHash,
    rootMenuHash:hash(rootPacket.root),action,ruleAction:hash(first.r.action),kind:move.kind,unit:move.piece,
    ability:move.ability,payment:move.proposal.parameters?.paymentCardInstanceIds,tree:visit(first),trainingTruth:false};
}
