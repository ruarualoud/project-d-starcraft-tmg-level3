import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {checkedGridRootState,certifiedGridLane} from './poland-certified-deployment-grid.mjs';
import {memberRegion,memberVerdict} from './poland-deployment-member-grid.mjs';
import {jointMemberRegions,jointMemberVerdict,jointMemberInput,jointMemberRanks} from './poland-joint-member-grid.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {readVerifiedPosition} from './poland-verified-positions.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {studyFor} from './poland-bound-study.mjs';

const folder=new URL('equipped-match/',directory);
const read=f=>JSON.parse(fs.readFileSync(new URL(f,folder)));
export function jointProofPath(base,members){return 'original-deployment-joint-checks/'+hash([base,members])+'.json';}

export function readJointMemberProof(base,members,root,binding,menu){
  const file=new URL(jointProofPath(base,members),folder);if(!fs.existsSync(file))return null;
  const {digest,...record}=JSON.parse(fs.readFileSync(file));
  assert.equal(hash(record),digest);assert.equal(record.base,base);assert.deepEqual(record.members,members);
  assert.equal(record.root,root);assert.equal(record.binding,binding);assert.equal(record.menu,menu);
  return record;
}

export function pendingJointMemberAudit(index){
  const groups=new Map();
  for(const row of index.autonomous?.attempts??[]){
    if(!row.jointGrid)continue;
    const {base,members}=row.jointGrid,key=jointProofPath(base,members);
    const group=groups.get(key)??{base,members,rows:[]};group.rows.push(row);groups.set(key,group);
  }
  for(const group of groups.values()){
    const record=readJointMemberProof(group.base,group.members,index.parent,index.binding,index.autonomous.menu);
    if(record)assert(record.samples.every((s,i)=>s.action===group.rows[i]?.action&&s.receipt===(group.rows[i].receipt??null)));
    if((record?.samples.length??0)<group.rows.length)return group;
  }
  return null;
}
export function auditJointMemberGrid(base,members,context={}){
  assert(/^[a-f0-9]{64}$/.test(base));assert.equal(members.length,2);
  const parent=verifiedEquippedStep(2).receipt,root=parent.journalHash;
  const {space}=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),root);
  const lane=certifiedGridLane(root,checkedGridRootState(root,space),space,base);
  const {regions,counts,total,product}=jointMemberRegions(lane,members);
  const room=context.cold??restoreEquippedPolandRoom({reuse:false}).room;
  const env=context.env??readVerifiedPosition(room.engine,room.initial,parent);
  assert.equal(env.journalHeadHash,root);assert.equal(env.stateHash,space.stateHash);
  const study=studyFor(env,{},room),menu=study.menu(env);assert.equal(menu.space.legalSpaceHash,space.legalSpaceHash);
  const orig=regions.map(r=>[r.moving.x,r.moving.y]),swapped=[orig[1],orig[0]],checks=[];
  function adjudicate(points){
    const ps=lane.base.parameters;
    const placements=ps.placements.map(m=>{
      const i=members.indexOf(m.modelId);return i<0?m:{...m,xMilliInches:points[i][0],yMilliInches:points[i][1]};
    });
    const proposal={...lane.base,parameters:{...ps,placements}};
    const v=room.engine.preview({envelope:env,seatAuthority:study.auth[menu.side],proposal});
    const verdict=jointMemberVerdict(regions,points);
    if(verdict!=='needs_referee')assert(!v.ok,'Native referee accepted an excluded joint placement');
    if(v.ok){assert.equal(v.preview.core.proposalHash,hash(proposal));assert.equal(v.preview.core.preStateHash,env.stateHash);}
    return {points,verdict,accepted:v.ok,reason:v.ok?null:v.error?.code??v.reason,action:hash(proposal),after:v.ok?v.preview.core.result.postStateHash:null};
  }
  for(const [kind,points] of [['base',orig],['only_first',[orig[1],orig[1]]],['only_second',[orig[0],orig[0]]],['exchange',swapped]]){
    checks.push({kind,...adjudicate(points)});
  }
  assert.equal(checks[0].action,base);assert(checks[0].accepted);
  for(let i=0;i<2;i++){
    const single=memberRegion(lane,lane.base,members[i]);
    const peer=single.fixed.find(f=>f.model===members[1-i]);assert(peer);
    assert.deepEqual([peer.x,peer.y],swapped[i]);assert(peer.radius+single.moving.radius>single.tolerance);
    assert(['base_overlap','outside_coherency','outside_board'].includes(memberVerdict(single,...swapped[i])));
    assert(!checks[i+1].accepted);
  }
  const [left,right]=counts.map(c=>BigInt(c.retained));
  for(const k of new Set([0n,product/2n,product-1n].filter(k=>k>=0n&&k<product))){
    const [a,b]=jointMemberRanks(k,left,right).map(BigInt);
    const q=((b-a-right/3n)%right+right)%right;
    assert.equal(q*left+a,k);
  }
  const index=read('original-table-deployment/index.public.json');assert.equal(index.parent,root);assert.equal(index.binding,env.matchBindingHash);
  const samples=[];
  for(const row of index.autonomous.attempts.filter(r=>r.jointGrid?.base===base&&JSON.stringify(r.jointGrid.members)===JSON.stringify(members))){
    const q=jointMemberInput(lane,members,row.jointGrid.index);assert.deepEqual(q.jointGrid,row.jointGrid);
    const v=adjudicate(row.jointGrid.points);assert.equal(v.action,row.action);
    assert.equal(v.accepted,Boolean(row.receipt));assert.equal(v.verdict,q.jointGrid.verdict);
    if(v.accepted){
      const r=read('original-table-deployment/'+row.action+'.json');
      assert.equal(r.matchBindingHash,index.binding);assert.equal(r.previousJournalHash,root);assert.equal(r.proposalHash,row.action);
      assert.deepEqual(r.proposal,q.proposal);assert.equal(r.journalHash,row.receipt);assert.equal(r.postStateHash,v.after);
      const replay=room.engine.replay({initialEnvelope:env,journal:[r]});assert(replay.ok,JSON.stringify(replay.error));
      assert.equal(replay.appliedCount,1);assert.equal(replay.envelope.journalHeadHash,r.journalHash);assert.equal(replay.envelope.stateHash,v.after);
    }
    samples.push({index:row.jointGrid.index,...v,receipt:row.receipt??null,task:row.line??null});
  }
  assert(samples.length&&samples[0].action===checks[3].action);
  const evidence={root,binding:index.binding,menu:space.legalSpaceHash,base,members,regions:regions.map(r=>r.digest),
    total:total.toString(),beforeMutualOverlap:product.toString(),excludedByFixedModelsAndBoundary:(total-product).toString(),
    checks,samples,trainingTruth:false};
  fs.mkdirSync(new URL('original-deployment-joint-checks/',folder),{recursive:true});
  writeJson(new URL(jointProofPath(base,members),folder),{...evidence,digest:hash(evidence)},{flush:true});
  return evidence;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [base,...members]=process.argv.slice(2);
  const r=auditJointMemberGrid(base,members);console.log(JSON.stringify({base,members,samples:r.samples.length,
    checks:r.checks.map(q=>[q.kind,q.accepted]),signed:r.samples.filter(q=>q.receipt).length}));
}
