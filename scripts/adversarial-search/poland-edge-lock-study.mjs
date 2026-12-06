import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as wait} from 'node:timers/promises';
import {atomicWrite} from '../lib/development-context.mjs';
import {releaseVersion,releaseId} from './poland-release-profile.mjs';
import {openQueue,folder,register,unpack,solverVersion} from './poland-long-jobs.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {describe} from './poland-long-policy.mjs';
import {verifyTreeProposal,saveTreeTransition} from './poland-tree-transition.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {searchReceipt,requestContinuation} from './poland-search-receipt.mjs';
import {saveDecisionSpace} from './poland-decision-space.mjs';
import {createBranchScene} from './poland-branch-room.mjs';
import {valueReport} from './poland-long-value.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

assert.equal(releaseVersion,'v2');
const choice=Number(process.argv[2]);assert([0,1].includes(choice));
const base=path.resolve(folder,'..'),prior=path.resolve(base,'../fixed-match-budget');
const json=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const previous=json(path.join(prior,'equipped-match/opening-support-choice.public.json')).rows[choice];
const sameFormation=json(path.join(prior,'equipped-match/opening-response-audit.public.json')).sameFormation;
function receipt(dir,job,child){
  const r=searchReceipt(dir,job,child);assert(r);
  const {journalHash,refereeSignature,audit,...content}=r;
  assert(verifyPolandReceipt(content,refereeSignature));assert.equal(hash({receipt:content,refereeSignature}),child);
  return r;
}
const oldTree=path.join(prior,'deployment-to-outcome'),deployment=receipt(oldTree,previous.job,previous.parent);
const oldLine=sameFormation.lines.find(x=>x.job===previous.job&&!x.usesSupport);
const formation=receipt(oldTree,oldLine.job,oldLine.receipt).proposal.parameters;
const runtimeFile=path.join(base,'equipped-release/first-deployment.public.json');
const queue=openQueue();let tree;
const output=path.join(base,'equipped-match','edge-lock-opening-'+choice+'.public.json');
try{
  let root;
  while(!root){
    if(fs.existsSync(runtimeFile)){
      const proof=json(runtimeFile);
      const row=queue.prepare("select r.envelope from job j join root r on r.id=j.root where j.room='poland-r1-equipped-study' and j.pre=? and j.version=? limit 1").get(proof.root,solverVersion());
      if(row)root=unpack(row.envelope);
    }
    if(!root)await wait(2500);
  }
  assert.equal(root.stateHash,hash(root.state));assert.notEqual(root.matchBindingHash,deployment.matchBindingHash);
  assert.equal(root.state.officialDeploymentGeometryDataBundle.releaseBinding.releaseId,releaseId);
  const study=studyFor(root),cold=studyFor(root,{reuse:false});
  const opening=study.menu(root),ray=opening.space.parameterDomains.find(d=>d.actionType==='deploy'&&d.pieceId===deployment.action.pieceId);
  assert(ray);
  const p={kind:'parameterized',domainId:ray.domainId,parameters:deployment.proposal.parameters};
  const pre=study.engine.preview({envelope:root,seatAuthority:study.auth[opening.side],proposal:p});
  assert(pre.ok,JSON.stringify(pre.error??pre.reason));
  const proposal=pre.preview.core.proposal,description=describe(opening,proposal);
  assert.deepEqual(description.point,previous.point);
  const job=register(queue,root,proposal,description);assert(requestContinuation(queue,job));
  const report={schema:'poland-deployment-edge-lock/v2',release:releaseId,job,point:previous.point,source:root.stateHash,
    rootJournal:root.journalHeadHash,binding:root.matchBindingHash,oldOpeningReceipt:previous.parent,oldBinding:deployment.matchBindingHash,
    positions:[],invalidEdgePreviews:[],complete:false,trainingTruth:false};
  async function flush(){
    if(fs.existsSync(output)){
      const saved=json(output);
      assert.equal(saved.job,job);assert.equal(saved.binding,report.binding);assert.equal(saved.source,report.source);
      if(saved.positions.length>report.positions.length||(saved.complete&&!report.complete))return;
    }
    await atomicWrite(output,JSON.stringify(report,null,2)+'\n');
  }
  let ready;
  while(!ready){
    const status=queue.prepare('select report,status from job where id=?').get(job);
    assert(!['repairing','error'].includes(status.status),'Opening search '+status.status);
    ready=status.report&&JSON.parse(status.report).edges>0;
    if(!ready)await wait(1500);
  }
  tree=new DatabaseSync(path.join(folder,job+'.sqlite'));tree.exec('pragma busy_timeout=30000');
  function node(journal){
    const row=tree.prepare('select * from node where id=?').get(journal);assert(row);
    const e=unpack(row.env);assert.equal(row.id,e.journalHeadHash);assert.equal(row.state,hash(e.state));
    return {row,env:e,decision:study.menu(e)};
  }
  function stableScene(journal){
    const match=tree.prepare('select depth from node where id=?').get(journal);
    const index=path.join(base,'player-room/search-branches.sqlite');
    if(fs.existsSync(index)){
      const db=new DatabaseSync(index,{readOnly:true});
      try{const existing=db.prepare('select scene from branch where job=? and leaf=? and step=? limit 1').get(job,journal,match.depth);
        if(existing)return existing.scene;}finally{db.close();}
    }
    const scene=createBranchScene(job,journal);assert(scene);return scene;
  }
  async function apply(from,d,parameters){
    await saveDecisionSpace(folder,from.env,from.decision);
    assert(d);const p={kind:'parameterized',domainId:d.domainId,parameters};
    const verified=verifyTreeProposal(tree,from.row,from.env,study,cold,from.decision,p,
      {ability:d.abilityName??null,sourceInstance:d.sourceInstanceId??null,edgeSide:parameters.edgeSide??null});
    assert.notEqual(verified.status,'rejected',JSON.stringify(verified.reason));
    let id;
    for(;;){
      try{
        tree.exec('begin immediate');id=saveTreeTransition(tree,from.row.id,from.row.depth,verified);
        tree.exec('commit');break;
      }catch(error){
        if(tree.isTransaction)tree.exec('rollback');
        if(![5,6].includes(error.errcode&255))throw error;
        await wait(1000);
      }
    }
    const signed=receipt(folder,job,id),next=node(id);
    assert.equal(signed.previousJournalHash,from.row.id);assert.equal(signed.postStateHash,next.env.stateHash);
    assert.equal(signed.preStateHash,from.env.stateHash);assert.equal(signed.legalSpaceHash,from.decision.space.legalSpaceHash);
    assert.equal(signed.matchBindingHash,root.matchBindingHash);
    if(verified.status==='existing'||id!==verified.child){
      const replay=cold.engine.replay({initialEnvelope:from.env,journal:[signed]});assert(replay.ok);
      assert.equal(replay.envelope.journalHeadHash,id);assert.equal(replay.envelope.stateHash,next.env.stateHash);
    }
    assert(requestContinuation(queue,job,id));
    return {...next,signed};
  }
  const openingEdge=tree.prepare('select child from edge where parent=? and action=?').get(root.journalHeadHash,hash(proposal));
  assert(openingEdge);const from=node(openingEdge.child),first=receipt(folder,job,openingEdge.child);
  assert.equal(first.preStateHash,root.stateHash);assert.equal(first.postStateHash,from.env.stateHash);
  const lock=from.decision.space.parameterDomains.find(d=>d.abilityName==='ComSat Station');
  assert.deepEqual(lock.parameterSchema.edgeSide.enum,['left','right']);
  assert.equal(from.decision.side,'player1');const card=lock.sourceInstanceId;
  const readyAt=env=>env.state.cardResources.player1.find(c=>c.cardInstanceId===card).readiness;
  assert.equal(readyAt(from.env),'ready');
  report.parent=from.row.id;report.scene=stableScene(from.row.id);report.menuHash=from.decision.space.legalSpaceHash;
  for(const edgeSide of ['top','bottom']){
    const check=cold.engine.preview({envelope:from.env,seatAuthority:cold.auth.player1,
      proposal:{kind:'parameterized',domainId:lock.domainId,parameters:{edgeSide}}});
    assert.equal(check.ok,false);report.invalidEdgePreviews.push({edgeSide,code:check.error?.code??check.reason,reason:check.error?.message??check.message});
  }
  await flush();
  for(const side of ['left','right',null]){
    let current=from,locked=null;
    if(side){
      current=await apply(from,lock,{edgeSide:side});locked=current.row.id;
      const l=current.env.state.board.deploymentEdgeLocks.find(l=>l.edgeSide===side&&l.sourceDefinitionId===lock.definitionId);
      assert.equal(l.targetSideKey,'player2');assert.equal(l.sourceSideKey,'player1');assert.equal(l.roundApplied,1);assert.equal(l.expiresAt,'round_end');
      assert.equal(readyAt(current.env),'exhausted');
      const models=e=>e.state.pieces.find(u=>u.id===ray.pieceId).models;
      assert.deepEqual(models(current.env),models(from.env));
      assert(current.signed.events.some(e=>e.type==='enemy_deployment_edge_locked'&&e.edgeSide===side));
      assert(!current.env.state.pendingOfficialPostPlaceReaction);
      assert(current.decision.space.parameterDomains.every(d=>d.sourceInstanceId!==card));
    }
    const finish=current.decision.space.parameterDomains.find(d=>d.actionType==='finish_activation');
    const other=await apply(current,finish,{});
    assert.equal(other.decision.side,'player2');assert.equal(readyAt(other.env),side?'exhausted':'ready');
    const domains=other.decision.space.parameterDomains,regular=domains.filter(d=>d.actionType==='deploy');
    const squadIds=[...new Set(regular.map(d=>d.pieceId))].sort();assert.equal(squadIds.length,10);
    const segments=other.env.state.officialDeploymentGeometryBinding.entryEdgesByPlayer.player2.segments;
    assert.deepEqual(new Set(segments.map(s=>s.side)),new Set(['top','bottom']));
    const physical=regular.find(d=>d.pieceId===sameFormation.unit);
    const placed=await apply(other,physical,formation);
    const actor=placed.env.state.pieces.find(u=>u.id===sameFormation.unit);
    const models=actor.models.map(m=>({id:m.id,x:m.xInches,y:m.yInches}));
    const expected=new Map([[formation.leadingModelId,formation.path.at(-1)],...formation.placements.map(p=>[p.modelId,p])]);
    assert.equal(models.length,expected.size);
    for(const m of models){assert.deepEqual([m.x,m.y],[expected.get(m.id).xMilliInches/1000,expected.get(m.id).yMilliInches/1000]);}
    const edgeLocks=(placed.env.state.board.deploymentEdgeLocks??[]).filter(l=>l.targetSideKey==='player2').map(l=>l.edgeSide);
    assert.deepEqual(edgeLocks,side?[side]:[]);
    report.positions.push({edge:side,lockReceipt:locked,lockScene:locked?stableScene(locked):null,card,orbitalReadiness:readyAt(other.env),
      finishReceipt:other.row.id,opponentScene:stableScene(other.row.id),opponentMenu:other.decision.space.legalSpaceHash,
      squads:squadIds,entrySegments:segments.map(s=>({id:s.segmentId,side:s.side})),offeredNonEntryAbilities:domains.filter(d=>d.effectKind==='non_entry_edge_deploy').map(d=>d.abilityName),
      selectedSegment:formation.entrySegmentId,formationReceipt:placed.row.id,formationScene:stableScene(placed.row.id),models,activeEnemyEdgeLocks:edgeLocks});
    await flush();console.log('verified',previous.point,side??'no lock',other.row.id,placed.row.id);
  }
  tree.exec('begin');
  let result;try{result=valueReport(tree,root.journalHeadHash,description);}finally{tree.exec('commit');}
  queue.prepare("update job set report=? where id=? and status<>'repairing' and coalesce(json_extract(report,'$.edges'),0)<=?").run(JSON.stringify(result),job,result.edges);
  report.complete=true;report.openingActionBounds={terran:result.interval,protoss:result.protossInterval};await flush();
}finally{tree?.close();queue.close();}
