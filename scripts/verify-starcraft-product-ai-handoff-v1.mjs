import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createStarcraftProductServerV1} from './serve-starcraft-product-v1.mjs';

const root=process.cwd();
const directory=path.join(root,'build/starcraft-product-integration-20261109/ai-handoff-gate');
const configuration=JSON.parse(await readFile(path.join(root,
  'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json')));
const calls=[];
const server=await createStarcraftProductServerV1({
  fixtureRoot:configuration.fixtureRoot,
  mapConfiguration:JSON.parse(await readFile(configuration.mapConfigurationFile)),
  dataDirectory:directory,port:4175,liveEnabled:false,
  providerFactory:async input=>({decisionPort:{async decide(request){
    calls.push({seatKey:request.scope.seatKey,roomId:request.scope.roomId,
      stateRevision:request.spatialActionSpace?.stateRevision});
    // This gate checks only the product's scheduling boundary. It deliberately
    // stops before model inference; no fabricated move or model result.
    return {ok:false,reason:'ENGINEERING_GATE_OBSERVED_NO_MODEL',retryable:false};
  }},async close(){}}),
});
let result;
try{
  const post=async(url,body,token)=>{
    const r=await fetch(server.origin+url,{method:body===undefined?'GET':'POST',
      headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},
      body:body===undefined?undefined:JSON.stringify(body)});
    const v=await r.json();assert.equal(r.ok,true,JSON.stringify(v));return v;
  };
  const product='/starcraft-tmg-level3/product/v1';
  const catalogue=await post(product+'/catalogue');
  const created=await post(product+'/rooms',{army:catalogue.presets[0],
    matchMode:'user_vs_agent',title:'工程验收 · 人机自动交接'});
  assert.equal(created.ok,true);
  const roomId=created.match.roomId;
  const api='/starcraft-tmg-level3/api/v1/rooms/'+roomId;
  const recovery=new URLSearchParams(new URL(created.match.joinUrl).hash.slice(1)).get('recovery');
  const recovered=(await post(api+'/recovery-exchange',{recoveryToken:recovery})).result;
  assert.equal(recovered.ok,true);
  const token=recovered.credential.seatToken;
  const steps=[];
  for(let i=0;i<4&&!calls.length;i++){
    const projection=(await post(api,undefined,token)).result.projection;
    if(projection.state.activeSideKey==='player2')break;
    const space=(await post(api+'/legal-space',{},token)).result.legalSpace;
    const candidate=space.candidates.find(c=>c.action?.chosenFirstActorSideKey==='player2')
      ||space.candidates.find(c=>c.action?.actionType==='pass')||space.candidates[0];
    assert.ok(candidate,'human setup has a finite action');
    const p=(await post(api+'/preview',{candidateId:candidate.candidateId},token)).result;
    assert.equal(p.ok,true,p.reason);
    const c=(await post(api+'/confirm',{previewId:p.preview.previewId,
      previewToken:p.preview.previewToken,previewContentHash:p.preview.previewSeal.contentHash},token)).result;
    assert.equal(c.ok,true,c.reason);
    const l=(await post(api+'/control-lease',{sessionId:'product-gate-human'},token)).result.controlLease;
    const a=(await post(api+'/apply',{previewId:p.preview.previewId,
      confirmationId:c.confirmation.confirmationId,leaseId:l.leaseId,leaseFence:l.leaseFence,
      expectedStateRevision:projection.room.stateRevision,idempotencyKey:'product-handoff-'+i},token)).result;
    assert.equal(a.ok,true,a.reason);steps.push(candidate.action.actionType);
  }
  const deadline=Date.now()+30000;
  while(!calls.length&&Date.now()<deadline)await new Promise(r=>setTimeout(r,500));
  assert.ok(calls.length,'host must automatically reach the AI decision boundary');
  assert.ok(calls.every(c=>c.seatKey==='player2'&&c.roomId===roomId));
  result={ok:true,roomId,steps,calls,realModelRequests:0,
    boundary:'HTTP human Apply → automatic hosted AI → injected decision boundary',
    realAIActionVerified:false};
}catch(error){result={ok:false,error:error.message,realModelRequests:0};process.exitCode=1;}
finally{
  await writeFile(path.join(directory,'result.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));await server.close();
}
