import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createStarcraftProductServerV1} from './serve-starcraft-product-v1.mjs';
const root=process.cwd(),dir=path.join(root,'build/starcraft-product-user-key-20261110');
await fs.mkdir(dir,{recursive:true});
const config=JSON.parse(await fs.readFile(path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json')));
const red=process.argv.includes('--red'),remaining=process.argv.includes('--remaining'),pvpOnly=process.argv.includes('--pvp-only'),calls=[],checks=[];
const previous=pvpOnly?JSON.parse(await fs.readFile(dir+'/opponent-passed.json','utf8')):
  remaining?JSON.parse(await fs.readFile(dir+'/result.json','utf8')):null;
if(previous)checks.push(...previous.checks);
const ticks=[];
async function driveToBoundary(item){
  for(let tick=0;tick<3;tick++){
    const r=await item.fixture.botRuntime.drive({scope:item.fixture.botScope,retry:true});
    ticks.push({outcome:r.outcome||r.reason,driveStatus:r.projection?.driveStatus});
    if(!['turn_handoff_observation_window','preexecution_search_started'].includes(r.outcome))return r;
  }
  throw Error('Expected asynchronous handoff to reach provider boundary');
}

const digest=x=>createHash('sha256').update(x).digest('hex');
let server;
const start=()=>createStarcraftProductServerV1({dataDirectory:dir,fixtureRoot:config.fixtureRoot,
  mapConfiguration:JSON.parse(config.mapConfigurationJson||'null'),
  liveEnabled:false,autoDrive:false,port:0,
  companionProviderFactory:async input=>{
    const ingress=await input.credentialIngress(),keyDigest=digest(ingress.credentialBytes);
    ingress.credentialBytes.fill(0);
    return {async complete(request){calls.push({kind:'companion',digest:keyDigest,
      roomId:request.metadata.roomId,seat:request.metadata.seatKey});
      return {ok:false,reason:'ENGINEERING_BOUNDARY_NO_MODEL'};},
    close:async()=>{calls.push({kind:'companion_closed',digest:keyDigest});}};
  },
  providerFactory:async input=>{
    const ingress=input.credentialIngress?await input.credentialIngress():null;
    calls.push({kind:'opponent',bound:Boolean(ingress),digest:ingress?digest(ingress.credentialBytes):null});
    ingress?.credentialBytes.fill(0);
    return {decisionPort:{decide:async()=>({ok:false,reason:'ENGINEERING_BOUNDARY_NO_MODEL'})},
      close:async()=>{calls.push({kind:'opponent_closed'});}};
  }});
config.mapConfigurationJson=await fs.readFile(config.mapConfigurationFile,'utf8');
const request=async(url,method='GET',body,token)=>{
  const r=await fetch(server.origin+url,{method,headers:{'content-type':'application/json',
    ...(token?{authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:r.status,...await r.json()};
};
let result;
try {
  server=await start();
  const prefix='/starcraft-tmg-level3/product/v1';
  if(red){
    const catalogue=await request(prefix+'/catalogue');
    const created=await request(prefix+'/rooms','POST',{army:catalogue.presets[0],matchMode:'user_vs_agent',title:'用户Key工程隔离房'});
    assert.equal(created.ok,true,JSON.stringify(created));
    await fs.writeFile(dir+'/fixture.json',JSON.stringify({roomId:created.match.roomId}));
    assert.equal(calls.length,0,'Creating a room without a user key must not attach a default provider');
  } else {
    const {roomId}=JSON.parse(await fs.readFile(dir+'/fixture.json'));
    const key='engineering-only-user-key-one',replacement='engineering-only-user-key-two';
    let item=null;
    if(!pvpOnly){
    const opened=await request(prefix+'/rooms/'+roomId+'/open','POST',{});
    assert.equal(opened.ok,true,JSON.stringify(opened));
    assert.equal(calls.length,0);
    const recovery=new URLSearchParams(new URL(opened.match.joinUrl).hash.slice(1)).get('recovery');
    const exchange=await request('/starcraft-tmg-level3/api/v1/rooms/'+roomId+'/recovery-exchange','POST',{recoveryToken:recovery});
    const token=exchange.result.credential.seatToken,endpoint=prefix+'/rooms/'+roomId+'/provider-key';
    if(!remaining){
      const empty=await request(endpoint,'GET',undefined,token);assert.equal(empty.provider.configured,false);
      assert.equal((await request(endpoint)).status,401);
      assert.equal((await request(endpoint,'POST',{apiKey:key,seatKey:'player2'},token)).status,400);
    }
    const attached=await request(endpoint,'POST',{apiKey:key},token);assert.equal(attached.provider.configured,true,JSON.stringify(attached));
    if(!remaining)checks.push('no_default_provider','authenticated_key','reject_seat_override');
    item=await server.host.get(roomId);const api='/starcraft-tmg-level3/api/v1/rooms/'+roomId;
    for(let i=0;i<4;i++){
      const projection=(await request(api,'GET',undefined,token)).result.projection;
      if(projection.state.activeSideKey==='player2')break;
      const space=(await request(api+'/legal-space','POST',{},token)).result.legalSpace;
      const choice=space.candidates.find(c=>c.action?.chosenFirstActorSideKey==='player2')
        ||space.candidates.find(c=>c.action?.actionType==='pass')||space.candidates[0];
      assert.ok(choice);
      const p=(await request(api+'/preview','POST',{candidateId:choice.candidateId},token)).result;assert.equal(p.ok,true,p.reason);
      const c=(await request(api+'/confirm','POST',{previewId:p.preview.previewId,previewToken:p.preview.previewToken,
        previewContentHash:p.preview.previewSeal.contentHash},token)).result;assert.equal(c.ok,true,c.reason);
      const lease=(await request(api+'/control-lease','POST',{sessionId:'user-key-gate'},token)).result.controlLease;
      const a=(await request(api+'/apply','POST',{previewId:p.preview.previewId,confirmationId:c.confirmation.confirmationId,
        leaseId:lease.leaseId,leaseFence:lease.leaseFence,expectedStateRevision:projection.room.stateRevision,
        idempotencyKey:'user-key-gate-'+i},token)).result;assert.equal(a.ok,true,a.reason);
    }
    await driveToBoundary(item);
    assert.equal(calls.find(c=>c.kind==='opponent')?.digest,digest(key));checks.push('opponent_uses_initiator_key');
    assert.equal((await request(endpoint,'POST',{apiKey:replacement},token)).ok,true);
    await driveToBoundary(item);
    assert.equal(calls.filter(c=>c.kind==='opponent').at(-1)?.digest,digest(replacement));
    assert.ok(calls.some(c=>c.kind==='opponent_closed'));checks.push('rotation_closes_old_opponent');
    assert.equal((await request(endpoint,'DELETE',undefined,token)).provider.configured,false);
    const count=calls.filter(c=>c.kind==='opponent').length;
    await driveToBoundary(item);
    assert.equal(calls.filter(c=>c.kind==='opponent').length,count);checks.push('revocation_no_fallback');
    await fs.writeFile(dir+'/opponent-passed.json',JSON.stringify({checks,calls,roomId}));
    }

    const catalogue=await request(prefix+'/catalogue');
    const pvp=await request(prefix+'/rooms','POST',{army:catalogue.presets[0],opponentArmy:catalogue.presets[1],
      matchMode:'human_vs_human',title:'双方Key隔离工程房'});assert.equal(pvp.ok,true,JSON.stringify(pvp));
    const second=await server.host.get(pvp.match.roomId),tokens={},pvpApi='/starcraft-tmg-level3/api/v1/rooms/'+pvp.match.roomId;
    const ownerRecovery=new URLSearchParams(new URL(pvp.match.joinUrl).hash.slice(1)).get('recovery');
    const ownerExchange=await request(pvpApi+'/recovery-exchange','POST',{recoveryToken:ownerRecovery});
    assert.equal(ownerExchange.result.ok,true,ownerExchange.result.reason);
    tokens.player1=ownerExchange.result.credential.seatToken;
    const invitation=await request(prefix+'/rooms/'+pvp.match.roomId+'/invite','POST',{},tokens.player1);
    assert.equal(invitation.ok,true,JSON.stringify(invitation));
    const joined=await request(pvpApi+'/invite-exchange','POST',{inviteToken:invitation.invitation.invite.inviteToken});
    assert.equal(joined.result.ok,true,joined.result.reason);
    tokens.player2=joined.result.credential.seatToken;
    assert.ok(tokens.player1&&tokens.player2,'Both real player seats must exist');
    const pvpEndpoint=prefix+'/rooms/'+second.record.roomId+'/provider-key';
    const companion='/starcraft-tmg-level3/companion/api/v1/conversations';
    const companionCatalogue=await request('/starcraft-tmg-level3/companion/api/v1/catalogue?roomId='+second.record.roomId,'GET',undefined,tokens.player1);
    assert.equal(companionCatalogue.result.ok,true,companionCatalogue.result.reason);
    const packageId=companionCatalogue.result.packages[0].packageId;
    await fs.writeFile(dir+'/pvp-ready.private.json',JSON.stringify({roomId:second.record.roomId,tokens,packageId}),{mode:0o600});
    async function converse(seat){
      const opened=await request(companion,'POST',{roomId:second.record.roomId,packageIds:[packageId]},tokens[seat]);
      assert.equal(opened.result.ok,true,opened.result.reason);
      const response=await request(companion+'/'+opened.result.conversationId+'/turns','POST',{
        roomId:second.record.roomId,content:'仅用于凭据交接工程检查。'},tokens[seat]);
      if(response.result?.reason==='COMPANION_RESPONSE_PENDING')return request(companion+'/'+opened.result.conversationId+'/continue','POST',{roomId:second.record.roomId},tokens[seat]);
      return response;
    }
    await converse('player1');assert.equal(calls.filter(c=>c.kind==='companion').length,0);
    for(const [seat,k] of [['player1',key],['player2',replacement]]){
      assert.equal((await request(pvpEndpoint,'POST',{apiKey:k},tokens[seat])).provider.ownerSeat,seat);
      await converse(seat);
      const seen=calls.filter(c=>c.kind==='companion').at(-1);
      assert.equal(seen.seat,seat);assert.equal(seen.digest,digest(k));assert.equal(seen.roomId,second.record.roomId);
    }
    checks.push('companion_missing_key_no_dispatch','pvp_companions_use_own_seat');
    assert.equal((await request(pvpEndpoint,'DELETE',undefined,tokens.player1)).provider.configured,false);
    assert.equal((await request(pvpEndpoint,'GET',undefined,tokens.player2)).provider.configured,true);
    for(const record of [item?.record,second.record].filter(Boolean)){
      const raw=await fs.readFile(path.join(dir,'rooms',record.roomId,'room.private.json'),'utf8');
      assert.equal(raw.includes(key),false);assert.equal(raw.includes(replacement),false);
    }
    checks.push('no_key_in_room_record','revoke_only_authenticated_seat');
    await fs.writeFile(dir+'/pre-cold-passed.json',JSON.stringify({checks,calls,roomId,pvpRoomId:second.record.roomId}));
    await server.close();server=await start();
    const cold=await request(pvpEndpoint,'GET',undefined,tokens.player2);
    assert.equal(cold.provider.configured,false);checks.push('cold_restart_requires_user_key');
    result={ok:true,roomId,pvpRoomId:second.record.roomId,checks,calls,ticks,realModelRequests:0,
      boundary:'real product HTTP authentication → scoped credential → actual opponent/companion adapter seam → cold restore',
      originalExperimentRoomsMutated:false,planningCredentialHandoffVerified:false};
  }
  result||={ok:true,redUnexpectedlyPassed:true};
}catch(e){result={ok:false,error:e.message,checks,calls,ticks,realModelRequests:0};process.exitCode=1;}
finally{await server?.close();await fs.writeFile(dir+'/'+(red?'red':'result')+'.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));}
