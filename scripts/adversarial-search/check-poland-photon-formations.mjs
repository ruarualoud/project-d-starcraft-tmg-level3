import assert from 'node:assert/strict';
import fs from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {directory,writeJson} from './poland-budget-root.mjs';
import {photonFolder,photonRevisionReceipt} from './poland-photon-source-evidence.mjs';
import {readOpeningInput,openingInputStatus} from './poland-photon-opening-inputs.mjs';

const base='http://127.0.0.1:18947',scene='q2',file=new URL('player-formations.public.json',photonFolder);
const get=f=>JSON.parse(fs.readFileSync(f));
async function post(url,body,seat){
  const r=await fetch(base+url,{method:'POST',headers:{origin:base,'content-type':'application/json',...(seat?{authorization:'Bearer '+seat}:{})},body:JSON.stringify(body)});
  const data=await r.json();
  assert(r.ok,'HTTP '+r.status+' '+(data.error??'request rejected'));return data;
}
async function submit(){
  const index=get(new URL('equipped-match/original-deployment-coverage.public.json',directory));
  const group=index.rows.find(r=>r.unit==='medic-6'&&r.entry==='red-entry-1');
  const choices=group.actions.filter(a=>a.point[0]===12&&a.point[1]===33.5&&a.formation.length===2);
  const straight=choices.find(a=>a.formation.every(m=>m.y===33.5));
  const spread=choices.find(a=>a.formation.every(m=>m.y!==33.5));
  assert(straight&&spread);const state=await post('/desk-api/state',{scene});assert.equal(state.sourceRevision,2);
  const recovery=await post('/desk-api/seat',{scene,side:'player1'}),join=new URL(recovery.url,base);
  assert.equal(join.pathname,'/room/poland-r1-photon-q2');
  const root='/starcraft-tmg-level3/api/v1/rooms/poland-r1-photon-q2/';
  const login=await post(root+'recovery-exchange',{recoveryToken:new URLSearchParams(join.hash.slice(1)).get('recovery')});
  const seat=login.result.credential.seatToken;
  const space=(await post(root+'legal-space',{},seat)).result.legalSpace;
  const domains=space.parameterDomains.filter(d=>d.actionType==='deploy'&&d.pieceId===group.unit);assert.equal(domains.length,1);
  const issued=[];
  for(const choice of [straight,spread]){
    const proposal={kind:'parameterized',domainId:domains[0].domainId,parameters:choice.parameters};
    const preview=(await post(root+'preview',{proposal},seat)).result.preview.core;
    assert.deepEqual(preview.proposal.parameters,choice.parameters);assert.equal(preview.action.pieceId,group.unit);
    const payload={scene,root:state.origin.journal,parent:state.origin.journal,pre:state.stateHash,action:preview.proposalHash};
    let result=await post('/desk-api/photon-opening',payload);
    while(result.pending){await wait(2000);result=await post('/desk-api/photon-opening',payload);}
    const req=readOpeningInput(result.label);assert.deepEqual(req.proposal.parameters,choice.parameters);
    assert.equal(req.action,preview.proposalHash);assert.equal(req.parent,state.origin.journal);
    issued.push({source:choice.receipt,unit:req.unit,leader:choice.point,formation:choice.formation,label:result.label,action:req.action,
      state:req.after,scene:null,journal:null});
  }
  assert.deepEqual(issued[0].leader,issued[1].leader);assert.notDeepEqual(issued[0].formation,issued[1].formation);
  assert.notEqual(issued[0].label,issued[1].label);assert.notEqual(issued[0].state,issued[1].state);
  return {binding:readOpeningInput(issued[0].label).binding,parent:state.origin.journal,inputs:issued,trainingTruth:false};
}
const result=fs.existsSync(file)?get(file):await submit();
for(const r of result.inputs){
  const head=openingInputStatus(r.label);
  if(!head.scene)continue;
  const signed=photonRevisionReceipt(3,r.label),req=readOpeningInput(r.label);
  assert.equal(signed.preStateHash,req.before);assert.equal(signed.previousJournalHash,result.parent);assert.deepEqual(signed.proposal,req.proposal);
  r.journal=signed.journalHash;r.scene=head.scene;r.verifiedThrough=head.hand;
}
result.verified=result.inputs.filter(r=>r.journal).length;
writeJson(file,result,{flush:true});console.log(JSON.stringify({poses:result.inputs.map(x=>[x.leader,x.formation.map(m=>[m.x,m.y]),x.label]),verified:result.verified}));
