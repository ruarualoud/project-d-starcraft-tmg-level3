import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {certifiedGridLane,checkedGridRootState} from './poland-certified-deployment-grid.mjs';
import {memberRegion,memberCounts,memberVerdict} from './poland-deployment-member-grid.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {readVerifiedPosition} from './poland-verified-positions.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';

const match=new URL('equipped-match/',directory),folder=new URL('original-deployment-member-bounds/',match);
export function memberBoundaryWitnesses(region){
  const file=new URL(region.digest+'.json',folder);
  if(!fs.existsSync(file))return null;
  const {digest,...packet}=JSON.parse(fs.readFileSync(file));assert.equal(hash(packet),digest);
  assert.equal(packet.region,region.digest);assert.equal(packet.root,region.root);assert.equal(packet.binding,region.binding);
  assert.equal(packet.menu,region.menu);assert.equal(packet.member,region.moving.model);assert.equal(packet.base,region.base);
  for(const c of packet.checks){assert.equal(c.verdict,memberVerdict(region,...c.point));assert(c.verdict==='needs_referee'||!c.accepted);}
  return packet;
}
function probes(r){
  const m=r.moving,l=r.leader,samples=[[m.x,m.y],[l.x,l.y],[0,l.y]];
  const directions=[[-1,0],[1,0],[0,-1],[0,1]];
  for(const [distance,step,excluded] of [[l.radius+m.radius-r.tolerance,-1,'base_overlap'],[r.range+l.radius-m.radius+r.tolerance,1,'outside_coherency']]){
    for(const [dx,dy] of directions){
      const a=[l.x+dx*distance,l.y+dy*distance],b=[a[0]+dx*step,a[1]+dy*step];
      if(memberVerdict(r,...a)==='needs_referee'&&memberVerdict(r,...b)===excluded){samples.push(a,b);break;}
    }
  }
  return samples;
}
export function auditMemberGrid(base,member){
  assert(/^[a-f0-9]{64}$/.test(base));
  const parent=verifiedEquippedStep(2).receipt,root=parent.journalHash;
  const {space}=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),root);
  const lane=certifiedGridLane(root,checkedGridRootState(root,space),space,base),r=memberRegion(lane,lane.base,member);assert(r);
  const {room}=restoreEquippedPolandRoom({reuse:false}),env=readVerifiedPosition(room.engine,room.initial,parent);
  assert.equal(env.journalHeadHash,root);assert.equal(env.stateHash,r.state);
  const study=studyFor(env,{},room),menu=study.menu(env);
  assert.equal(menu.space.legalSpaceHash,r.menu);assert.equal(env.matchBindingHash,r.binding);
  const checks=[];
  for(const [x,y] of probes(r)){
    const ps=lane.base.parameters,proposal={...lane.base,parameters:{...ps,placements:ps.placements.map(m=>m.modelId===member?
      {...m,xMilliInches:x,yMilliInches:y}:m)}};
    const verdict=memberVerdict(r,x,y),v=room.engine.preview({envelope:env,seatAuthority:study.auth[menu.side],proposal});
    if(verdict!=='needs_referee')assert(!v.ok,'Referee accepted an excluded member center');
    if(v.ok){assert.equal(v.preview.core.preStateHash,r.state);assert.equal(v.preview.core.proposalHash,hash(proposal));}
    if(x===r.moving.x&&y===r.moving.y){assert(v.ok);assert.equal(hash(proposal),base);}
    checks.push({point:[x,y],verdict,accepted:v.ok,reason:v.ok?null:v.error?.message??v.error?.code??v.reason,
      action:hash(proposal),after:v.ok?v.preview.core.result.postStateHash:null});
  }
  const payload={root,base,member,region:r.digest,binding:r.binding,menu:r.menu,...memberCounts(r),checks,trainingTruth:false};
  fs.mkdirSync(folder,{recursive:true});writeJson(new URL(r.digest+'.json',folder),{...payload,digest:hash(payload)},{flush:true});
  console.log(JSON.stringify({member,region:r.digest,checks:checks.map(c=>[c.point,c.verdict,c.accepted,c.reason])}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)auditMemberGrid(...process.argv.slice(2));
