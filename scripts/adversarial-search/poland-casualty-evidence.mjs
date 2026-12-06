import fs from 'node:fs';
import {inflateRawSync} from 'node:zlib';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {graphReceipt} from './poland-original-graph-replay.mjs';
import assert from 'node:assert/strict';
import {directory} from './poland-budget-root.mjs';
import {endingOptions} from './poland-ending-menu.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const match=new URL('equipped-match/',directory);
export function casualtyChoices(origin,priorFrame){
  const native=origin?.action?.sourceAction?.sourceAction;
  if(native?.resolutionStage!=='defender_casualty_selection')return null;
  const revision=origin.preStateRevision,file=new URL('casualty-choices-'+revision+'.public.json',match);
  if(!fs.existsSync(file))return null;
  const packet=JSON.parse(fs.readFileSync(file)),{root}=packet;
  assert.equal(priorFrame.hash,origin.preStateHash);
  assert.equal(root.journal,origin.previousJournalHash);assert.equal(root.state,origin.preStateHash);
  assert.equal(root.binding,origin.matchBindingHash);assert.equal(root.side,origin.applyingSeatKey);
  assert.equal(root.legalSpace,origin.legalSpaceHash);assert.equal(packet.observedJournal,origin.journalHash);
  assert.equal(root.covered,true);assert.equal(hash(root),packet.menuHash);
  assert.equal(root.domains.length,1);assert.equal(root.finite.length,0);
  assert.equal(root.domains[0].truth,'official_defender_owned_ranged_casualty_selection');
  const options=endingOptions(root);assert(options);
  assert.deepEqual(options.map(o=>hash(o.proposal)),packet.moves.map(m=>m.action));
  const unit=native.pieceId,models=priorFrame.pieces.find(p=>p.id===unit).models.filter(m=>m.field&&!m.dead);
  const moves=packet.moves.map(move=>{
    const {action,proposal}=move;assert.equal(hash(proposal),action);
    const branch=JSON.parse(fs.readFileSync(new URL('casualties-'+revision+'/'+action+'.json',match)));
    assert.equal(branch.root,root.journal);assert.equal(branch.receipts.length,move.steps);
    let parent=root.journal,state=root.state,scores=null,removed=null;
    for(const [i,r] of branch.receipts.entries()){
      const {refereeSignature,journalHash,audit,...body}=r;
      assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
      assert.equal(r.previousJournalHash,parent);assert.equal(r.preStateHash,state);
      assert.equal(r.matchBindingHash,root.binding);assert.equal(r.postStateRevision,revision+i+1);
      assert.equal(hash(r.events),r.eventsHash);
      if(i===0){
        assert.equal(hash(r.proposal),action);assert.equal(r.proposalHash,action);assert.equal(r.legalSpaceHash,root.legalSpace);
        assert.equal(r.applyingSeatKey,root.side);assert.equal(r.action.pieceId,unit);
        const result=r.events.find(e=>e.type==='ranged_attack'&&e.targetId===unit);
        assert(Array.isArray(result?.casualtyModelIds));removed=result.casualtyModelIds;
        assert(removed.every(id=>models.some(m=>m.id===id)));
      }
      for(const e of r.events)if(e.type==='mission_victory_points_scored')scores=e.resultingScores;
      parent=journalHash;state=r.postStateHash;
    }
    const end=branch.receipts.at(-1).events.find(e=>e.type==='mission_end_game_checked'&&e.terminal);
    assert(end);assert.equal(end.winnerSideKey,move.terminal.winner);assert.deepEqual(scores,move.terminal.scores);
    assert.equal(parent,move.terminal.journal);assert.equal(state,move.terminal.state);
    return {action,proposal,ruleAction:hash(branch.receipts[0].action),kind:'ranged_attack',piece:unit,steps:move.steps,removed,
      survivors:models.filter(m=>!removed.includes(m.id)).map(m=>({id:m.id,x:m.x,y:m.y})),
      terminal:{winner:end.winnerSideKey,scores,round:end.round},recorded:action===origin.proposalHash};
  });
  return {root,unit,moves};
}

const modelMenus=new Map();
export function casualtySelectionModels(graph,parent,proof,source){
  const descriptor=proof.menu.domains;
  if(descriptor.length!==1||descriptor[0].truth!=='official_defender_owned_ranged_casualty_selection')return null;
  if(modelMenus.has(parent))return modelMenus.get(parent);
  const native=proof.parameterDomains?.find(d=>d.domainId===descriptor[0].id);
  const rows=native?.constraints.legalSelections;
  if(!Array.isArray(rows))return null;
  const link=graph.parents.get(parent);
  let models=null;
  if(link||source){
    const r=link?graphReceipt(graph,link):source.receipt,ref=link?.edge.ref??'';
    assert.equal(r.journalHash,parent);assert.equal(r.postStateHash,proof.menu.state);assert.equal(r.matchBindingHash,proof.menu.binding);
    let file=new URL('ending-tree/positions/'+parent+'.deflate',match);
    if(!fs.existsSync(file)&&/^original-score-lines\/[a-f0-9]{64}\/[1-9]\d*\.json$/.test(ref))file=new URL(ref.replace(/\.json$/,'.deflate'),match);
    if(!fs.existsSync(file)&&ref==='steps/'+r.postStateRevision+'.json')file=new URL('verified/positions/'+r.postStateRevision+'.deflate',match);
    if(!fs.existsSync(file)&&source)file=source.file;
    if(checkedEndingCheckpoint(r,file)){
      const {state}=JSON.parse(inflateRawSync(fs.readFileSync(file)));
      const p=state.pendingCurrentProductRangedCasualtyChoice;
      assert.equal(p?.defenderSideKey,proof.menu.side);assert.equal(p.targetPieceId,descriptor[0].piece);
      assert.deepEqual(rows,p.casualtyDomain.legalSelections);
      models=new Map(state.pieces.find(u=>u.id===p.targetPieceId).models.map(m=>[m.id,m]));
    }
  }
  const selections=new Map();
  for(const row of rows){
    const remaining=row.remainingModelIds.map(id=>{
      const m=models?.get(id);
      if(models)assert(m&&!m.isDestroyed);
      return Number.isFinite(m?.xInches)&&Number.isFinite(m?.yInches)?{id,x:m.xInches,y:m.yInches}:{id};
    });
    selections.set(row.selectionHash,{removed:row.casualtyModelIds,remaining});
  }
  const hashes=endingOptions(proof.menu).map(o=>o.proposal.parameters.casualtySelectionHash);
  assert.deepEqual([...selections.keys()].sort(),hashes.sort());
  if(models){
    if(modelMenus.size>=16)modelMenus.delete(modelMenus.keys().next().value);
    modelMenus.set(parent,selections);
  }
  return selections;
}
