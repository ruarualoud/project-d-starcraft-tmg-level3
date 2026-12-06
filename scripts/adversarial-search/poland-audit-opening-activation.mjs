import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {folder,unpack} from './poland-long-jobs.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {authorityCore} from './poland-ending-menu.mjs';
import {searchReceipt} from './poland-search-receipt.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {createOfficialRelocationFamilyAdapterV1} from '../../packages/product-composition/official-relocation-family-adapter-v1.mjs';
import {atomicWrite} from '../lib/development-context.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const json=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const match=path.join(folder,'..','equipped-match');
const origin=json(path.join(match,'opening-support-choice.public.json'));
const release=json(path.join(folder,'..','equipped-release','player-manifest.json'));
const queue=new DatabaseSync(path.join(folder,'queue.sqlite'),{readOnly:true});
queue.exec('pragma busy_timeout=20000');
const queued=queue.prepare('select start from line_request where job=? and start=?');
function seatCard(state,side,id){
  const c=state.cardResources[side].find(card=>card.cardInstanceId===id);
  assert(c);return c;
}
function signedReceipt(job,journal){
  const r=searchReceipt(folder,job,journal);
  const {journalHash,refereeSignature,audit,...body}=r;
  assert.equal(journalHash,journal);assert(verifyPolandReceipt(body,refereeSignature));
  return r;
}
function envelope(db,journal){
  const row=db.prepare('select state,env from node where id=?').get(journal);
  const e=unpack(row.env);assert.equal(e.journalHeadHash,journal);
  assert.equal(hash(e.state),row.state);assert.equal(e.stateHash,row.state);return e;
}

// This is a component diagnostic, never an accepted match transition or search edge.
function probeEdgeLock(state,domain,parameters){
  const bundle=state.officialRelocationFamilySourceBundle;
  const adapter=createOfficialRelocationFamilyAdapterV1(bundle);
  let inner=domain;while(inner.sourceDomain)inner=inner.sourceDomain;
  const offered=adapter.legalSpace(state,{sideKey:domain.sideKey}).parameterDomains.find(d=>d.domainId===inner.domainId);
  assert(offered);assert.equal(offered.sourceInstanceId,domain.sourceInstanceId);
  const preview=adapter.preview(state,{domain:offered,parameters});
  assert.equal(preview.geometryPlanHash,null);
  const applied=adapter.apply(state,{action:preview.action});assert.equal(applied.ok,true);
  const lock=applied.state.board.deploymentEdgeLocks.at(-1);
  assert.equal(lock.sourceDefinitionId,domain.definitionId);assert.equal(lock.edgeSide,parameters.edgeSide);
  assert.equal(lock.sourceSideKey,domain.sideKey);assert.equal(lock.targetSideKey,'player2');
  assert.equal(lock.expiresAt,'round_end');assert.equal(lock.roundApplied,state.round);
  assert(applied.events.some(e=>e.type==='enemy_deployment_edge_locked'&&e.edgeSide===parameters.edgeSide));
  assert.equal(seatCard(applied.state,domain.sideKey,domain.sourceInstanceId).readiness,'exhausted');
  const actor=s=>s.pieces.find(u=>u.id===domain.pieceId);
  assert.deepEqual(actor(applied.state).models,actor(state).models);
  return {executor:adapter.descriptor.adapterId,version:adapter.descriptor.adapterVersion,
    bundle:bundle.bundleHash,preview:preview.previewHash,edge:lock.edgeSide,target:lock.targetSideKey,
    expiry:lock.expiresAt,cardReadiness:'exhausted',matchReceipt:null};
}

async function audit(c,db){
  const env=envelope(db,c.parent),r0=signedReceipt(c.job,c.parent);
  assert.equal(r0.preStateHash,origin.opening);assert.equal(r0.postStateHash,env.stateHash);
  const {side,space}=studyFor(env).menu(env),native=authorityCore(space);
  const report=json(path.join(folder,'activation-menu-'+c.parent+'.public.json'));
  assert.equal(report.source,env.stateHash);assert.equal(report.binding,env.matchBindingHash);
  assert.equal(report.legalSpace,space.legalSpaceHash);assert.equal(native.sideKey,side);
  assert.equal(native.stateHash,env.stateHash);assert.equal(side,'player1');
  assert.equal(report.domains.length,7);assert.deepEqual(report.domains.map(d=>d.domain),space.parameterDomains.map(d=>d.domainId));
  const cold=studyFor(env,{reuse:false}),coldDecision=cold.menu(env);
  assert.equal(coldDecision.space.legalSpaceHash,space.legalSpaceHash);
  const actions=[],refusals=[],geometry=new Map(),successors=[];
  for(const d of report.domains){
    const domain=space.parameterDomains.find(x=>x.domainId===d.domain);
    for(const x of d.receipts){
      const r=signedReceipt(c.job,x.journal),child=envelope(db,x.journal),p=r.proposal.parameters;
      assert.equal(r.preStateHash,env.stateHash);assert.equal(r.previousJournalHash,c.parent);
      assert.equal(r.applyingSeatKey,side);assert.equal(r.matchBindingHash,env.matchBindingHash);
      assert.equal(r.postStateHash,child.stateHash);assert.equal(r.proposal.domainId,d.domain);
      assert.equal(r.proposalHash,x.action);assert.equal(hash(r.proposal),x.action);
      assert.equal(r.legalSpaceHash,space.legalSpaceHash);assert(queued.get(c.job,x.journal));
      const a={journal:x.journal,action:x.action,postState:r.postStateHash,ability:d.ability??d.kind,card:d.sourceInstance};
      if(['extra_move','detection_indicator'].includes(d.effect)){
        const before=seatCard(env.state,side,d.sourceInstance),after=seatCard(child.state,side,d.sourceInstance);
        assert.equal(before.readiness,'ready');assert.equal(after.readiness,'exhausted');
        assert(r.events.some(e=>e.type.endsWith('card_exhausted')&&e.cardInstanceId===d.sourceInstance));
        a.cardName=after.cardName;a.readiness=after.readiness;
      }
      if(d.effect==='extra_move'){
        const e=r.events.find(e=>e.type==='relocation_ability_resolved');
        assert.equal(e.pieceId,'jim_raynor-9');assert.equal(e.actionLimitConsumed,false);
        const m=child.state.pieces.find(u=>u.id===e.pieceId).models.find(m=>m.id===p.leadingModelId);
        a.destination=[m.xInches,m.yInches];assert.deepEqual(a.destination,x.point);
        const key=a.destination.join(',');if(!geometry.has(key))geometry.set(key,[]);
        geometry.get(key).push({card:d.sourceInstance,state:child.stateHash});
      }else if(d.effect==='detection_indicator'){
        const e=r.events.find(e=>e.type==='battlefield_asset_created');assert.equal(e.assetKind,'detection_aura');
        const m=child.state.board.markers.find(m=>m.markerId===e.assetId&&m.markerHash===e.assetHash);
        assert.equal(m.markerRole,'detection_aura');assert.deepEqual(m.coordinate,e.coordinate);
        assert.deepEqual([m.coordinate.x,m.coordinate.y],x.abilityPoint);
        assert(child.state.officialBattlefieldAssetBindings.some(b=>b.bindingHash===e.bindingHash));
        a.scanner={marker:m.markerId,point:x.abilityPoint,binding:e.bindingHash};
        if(!successors.length){
          const next=cold.menu(child);
          assert.equal(next.side,side);
          const names=next.space.parameterDomains.map(p=>p.abilityName??p.actionType);
          assert(!next.space.parameterDomains.some(p=>p.sourceInstanceId===d.sourceInstance));
          successors.push({journal:x.journal,legalSpace:next.space.legalSpaceHash,names,exhaustedCard:d.sourceInstance});
        }
      }
      actions.push(a);
    }
    for(const x of d.refusals){
      const proposal={kind:'parameterized',domainId:d.domain,parameters:x.parameters};
      const preview=cold.engine.preview({envelope:env,seatAuthority:cold.auth[side],proposal,expectedLegalSpaceHash:space.legalSpaceHash});
      assert.equal(preview.ok,false);
      assert.equal(preview.error?.code??preview.reason,x.code);assert.equal(preview.error?.message??preview.message,x.reason);
      refusals.push({definition:domain.definitionId,card:domain.sourceInstanceId,parameters:x.parameters,code:x.code,reason:x.reason,
        ...(domain.effectKind==='deployment_edge_lock'?{component:probeEdgeLock(env.state,domain,x.parameters)}:{})});
    }
  }
  const lock=report.domains.find(d=>d.ability==='ComSat Station');
  const tested=refusals.filter(r=>r.definition===lock.definition);
  assert.deepEqual(tested.map(x=>x.parameters.edgeSide).sort(),[...lock.edgeSides].sort());
  assert(tested.every(x=>x.reason==='POST_PLACE_NATIVE_SOURCE_REQUIRED'));
  const shared=[...geometry.entries()].filter(([,rows])=>new Set(rows.map(x=>x.card)).size===3);
  assert(shared.length>=2);for(const [,rows] of shared)assert.equal(new Set(rows.map(x=>x.state)).size,3);
  assert(actions.length>=10);assert(actions.filter(a=>a.scanner).length>=2);
  console.log('Verified opening',c.point,actions.length,'receipts,',tested.length,'cold preview refusals');
  return {scene:c.scene,point:c.point,parent:c.parent,job:c.job,state:env.stateHash,binding:env.matchBindingHash,
    legalSpace:space.legalSpaceHash,offered:report.domains.length,signedDomains:report.domains.filter(d=>d.receipts.length).length,
    actions,refusals,scannerSuccessors:successors};
}

try{
  const rows=[];
  for(const c of origin.rows){
    const db=new DatabaseSync(path.join(folder,c.job+'.sqlite'),{readOnly:true});db.exec('pragma busy_timeout=20000');
    try{rows.push(await audit(c,db));}finally{db.close();}
  }
  await atomicWrite(path.join(match,'opening-activation-audit.public.json'),JSON.stringify({
    schema:'poland-opening-activation-audit/v1',release:release.releaseId,manifest:release.manifestHash,
    opening:origin.opening,rows,trainingTruth:false
  },null,2)+'\n');
}finally{queue.close();}
