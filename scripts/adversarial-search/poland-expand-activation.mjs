import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as delay} from 'node:timers/promises';
import {atomicWrite} from '../lib/development-context.mjs';
import {folder,openQueue,solverVersion,unpack} from './poland-long-jobs.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {verifyTreeProposal,saveTreeTransition} from './poland-tree-transition.mjs';
import {requestContinuation,searchReceipt} from './poland-search-receipt.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {valueReport} from './poland-long-value.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const [job,parent]=process.argv.slice(2);
assert([job,parent].every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)));
const queue=openQueue(),file=path.join(folder,job+'.sqlite');
assert(fs.existsSync(file));
const tree=new DatabaseSync(file);
tree.exec('pragma busy_timeout=20000');
const output=path.join(folder,'activation-menu-'+parent+'.public.json');
const point=(x,y)=>({xMilliInches:Math.round(x*1000),yMilliInches:Math.round(y*1000)});
const inches=p=>[p.xMilliInches/1000,p.yMilliInches/1000];

// The native schema owns the full action. These proposals cover named choices
// only. Finite edge sides come directly from the menu; geometry stays open.
function* parameters(domain,env){
  const schema=domain.parameterSchema;
  if(domain.effectKind==='deployment_edge_lock'){
    for(const edgeSide of schema.edgeSide.enum)yield [{edgeSide}];
  }else if(domain.effectKind==='detection_indicator'){
    const payments=schema.paymentCardInstanceIdsByChoice.default;
    for(const marker of env.state.board.missionMarkers.filter(m=>[1,3].includes(m.number))){
      yield [[0,0],[2,0],[0,2],[-2,0],[0,-2]].map(([dx,dy])=>({activeUnitId:domain.pieceId,
        paymentCardInstanceIds:payments[0],coordinate:point(marker.xInches+dx,marker.yInches+dy)}));
    }
  }else if(domain.effectKind==='extra_move'){
    const actor=env.state.pieces.find(p=>p.id===domain.pieceId);
    const models=schema.placements.exactModelIds.map(id=>actor.models.find(m=>m.id===id));
    assert(models.every(m=>m?.isOnField&&!m.isDestroyed));
    const lead=models.find(m=>m.id===schema.leadingModelId.enum[0]);
    const limit=schema.path.maxDistanceMilliInches/1000;
    for(const [dx,dy] of [[1,0],[-1,0]]){
      yield [1,.75,.5,.25].map(scale=>{
        const placements=models.map(m=>({modelId:m.id,...point(m.xInches+dx*limit*scale,m.yInches+dy*limit*scale),
          elevation:m.elevation??'ground',supportTerrainIds:m.supportTerrainIds??[],rotationDegrees:m.baseRotationDegrees??0}));
        const {modelId,rotationDegrees,...target}=placements.find(p=>p.modelId===lead.id);
        const p={leadingModelId:lead.id,placements,path:[target]};
        if(schema.required.includes('paymentCardInstanceIds'))p.paymentCardInstanceIds=schema.paymentCardInstanceIds.enum[0];
        return p;
      });
    }
  }
}

function metadata(domain,p){
  return {ability:domain.abilityName??null,definition:domain.definitionId??null,sourceInstance:domain.sourceInstanceId??null,
    edgeSide:p.edgeSide??null,abilityPoint:p.coordinate?inches(p.coordinate):null,payment:p.paymentCardInstanceIds??null,
    ...(p.placements?{members:new Set([p.leadingModelId,...p.placements.map(m=>m.modelId)]).size}:{})};
}

try{
  const task=queue.prepare("select * from job where id=? and version=? and status<>'repairing'").get(job,solverVersion());
  assert(task&&task.room.startsWith('poland-r1-equipped-'));
  const row=tree.prepare('select * from node where id=?').get(parent);
  assert(row&&row.depth>0&&!row.terminal);
  const env=unpack(row.env),study=studyFor(env),decision=study.menu(env);
  assert.equal(env.journalHeadHash,parent);assert.equal(hash(env.state),row.state);assert.equal(env.roomId,task.room);
  if(row.owner)assert.equal(row.owner,decision.side);
  const cold=studyFor(env,{reuse:false}),{space,side}=decision;
  const menuFile=path.join(folder,'legal-'+parent+'.json');
  if(fs.existsSync(menuFile)){
    const old=JSON.parse(fs.readFileSync(menuFile,'utf8'));
    assert.equal(old.parent,parent);assert.equal(old.state,row.state);assert.equal(old.space.legalSpaceHash,space.legalSpaceHash);
  }else await atomicWrite(menuFile,JSON.stringify({parent,state:row.state,space}));
  const domains=space.parameterDomains;
  const proof={schema:'native-activation-menu/v1',job,parent,source:row.state,binding:env.matchBindingHash,
    side,legalSpace:space.legalSpaceHash,finite:space.finiteActions.map(a=>a.actionKey),domains:domains.map(d=>({
      domain:d.domainId,kind:d.actionType,ability:d.abilityName??null,definition:d.definitionId??null,sourceInstance:d.sourceInstanceId??null,
      unit:d.pieceId??null,effect:d.effectKind??null,edgeSides:d.parameterSchema?.edgeSide?.enum??null,receipts:[],refusals:[]})),
    trainingTruth:false};
  const known=tree.prepare("select child from edge where parent=? and json_extract(receipt,'$.proposal.domainId')=? order by rowid");
  function collect(d,entry){
    entry.receipts=known.all(parent,d.domainId).map(({child})=>{
      const r=searchReceipt(folder,job,child);assert(r);
      const {journalHash,refereeSignature,audit,...body}=r;assert(verifyPolandReceipt(body,refereeSignature));
      assert.equal(r.legalSpaceHash,space.legalSpaceHash);assert.equal(r.previousJournalHash,parent);
      assert.equal(r.preStateHash,row.state);assert.equal(r.applyingSeatKey,side);assert.equal(r.proposal.domainId,d.domainId);
      assert.equal(r.action.actionType,d.actionType);assert.equal(r.matchBindingHash,env.matchBindingHash);
      const p=r.proposal.parameters;
      return {journal:child,action:r.proposalHash,after:r.postStateHash,...metadata(d,p),
        point:p.path?.length?inches(p.path.at(-1)):null,events:r.events.map(e=>e.type)};
    });
  }
  const flush=()=>atomicWrite(output,JSON.stringify(proof,null,2)+'\n');
  for(const [i,d] of domains.entries())collect(d,proof.domains[i]);
  await flush();
  // Prioritize a previously unexplored kind before its alternative positions.
  const plans=domains.map((domain,index)=>({domain,entry:proof.domains[index],groups:[...parameters(domain,env)]}));
  for(let n=0;n<Math.max(0,...plans.map(p=>p.groups.length));n++){
    for(const {domain,entry,groups} of plans){
      for(const params of groups[n]??[]){
        const proposal={kind:'parameterized',domainId:domain.domainId,parameters:params};
        const result=verifyTreeProposal(tree,row,env,study,cold,decision,proposal,metadata(domain,params));
        if(result.status==='rejected'){
          entry.refusals.push({parameters:params,code:result.reason.code,reason:result.reason.message});
          continue;
        }
        if(result.status==='verified')assert(!result.receipt.chanceReveal&&result.total===1&&result.weight===1);
        let child;
        for(;;){
          try{
            tree.exec('begin immediate');child=saveTreeTransition(tree,parent,row.depth,result);tree.exec('commit');break;
          }catch(error){
            if(tree.isTransaction)tree.exec('rollback');
            if(![5,6].includes(error.errcode&255))throw error;
            await delay(1000);
          }
        }
        assert(requestContinuation(queue,job,child));collect(domain,entry);
        console.log(job.slice(0,9),domain.abilityName,result.status,child);
        break;
      }
      if(groups[n])await flush();
    }
  }
  for(const [i,d] of domains.entries())collect(d,proof.domains[i]);
  await flush();
  const requested=queue.prepare('select start from line_request where job=? and start=?');
  for(const d of proof.domains)for(const r of d.receipts){
    if(!requested.get(job,r.journal))assert(requestContinuation(queue,job,r.journal));
  }
  tree.exec('begin');
  let report;
  try{const root=tree.prepare('select id from node where parent is null').get();report=valueReport(tree,root.id,JSON.parse(task.description));}
  finally{tree.exec('commit');}
  queue.prepare("update job set report=?,status=case when status='needs_coverage' then 'queued' else status end where id=? and status<>'repairing' and coalesce(json_extract(report,'$.edges'),0)<=?")
    .run(JSON.stringify(report),job,report.edges);
  console.log(proof.domains.map(d=>[d.ability??d.kind,d.receipts.length,d.refusals.length]));
}finally{tree.close();queue.close();}
