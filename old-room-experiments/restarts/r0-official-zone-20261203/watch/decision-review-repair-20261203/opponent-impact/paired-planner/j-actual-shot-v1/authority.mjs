import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const local=f=>import(pathToFileURL(path.join(process.cwd(),f)).href);
export async function openBranchAuthority({restart,host,launch,context,bound,source,codec,state,revision}) {
  const {candidateRoomRecipe}=await local('packages/product-composition/roster-planning-product-module-v1.mjs');
  const {createStarcraftTmgAuthoritativeEngine}=await local('packages/authoritative-engine/transition-v1.mjs');
  const roomId=host.roomId,base=path.resolve(restart,'../..');
  const opening=JSON.parse(await fs.readFile(path.join(launch.roomDirectory,'opening.public.json'),'utf8'));
  const snapshots=await Promise.all(['player1','player2'].map(async seat=>{
    const identity=opening.identity.seats[seat],id=identity.workflowId;
    assert.match(id,/^decision-[a-f0-9-]+$/);
    const snap=JSON.parse(await fs.readFile(path.join(base,'workspace/decision-product-journeys',id,'acceptance.json.published/snapshot.json'),'utf8'));
    assert.equal(snap.plan.planHash,identity.planHash);
    return [seat,candidateRoomRecipe(snap.candidateInput)];
  }));
  const authority=context.resources.roomFactory.create({roomId,recipes:Object.fromEntries(snapshots),mapConfiguration:opening.identity.mapConfiguration,releaseContext:context,serverSeatPlan:['player1','player2'].map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});
  context.resources.roomFactory.verifyAuthority(authority);assert.equal(authority.receiptHash,host.authorityHash);
  const aggregate=codec.decode(source.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(roomId).aggregate_cipher,'room:'+roomId+':aggregate');
  const binding=aggregate.envelope.matchBinding;
  const engine=createStarcraftTmgAuthoritativeEngine({rulesRuntime:bound,cryptoOptions:{privateKey:host.privateKey,hmacSecret:host.hmacSecret,keyId:roomId+'-referee',trustLevel:'development_persistent'}});
  const restored=engine.createMatchBinding({roomId,matchId:binding.matchId,gameId:binding.gameId,dataVersion:authority.dataVersion,dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,rngSchemeId:binding.rngSchemeId});
  assert.equal(restored.bindingHash,binding.bindingHash);assert.ok(engine.verifyFrozenDependencies(binding).ok);
  const envelope=engine.createEnvelope({roomId,matchBinding:binding,state,stateRevision:revision});
  const seatAuthority=Object.values(aggregate.grants).find(g=>g.grantId===host.credentials.player1.grantId).authority;
  const legalSpace=engine.legalSpace(envelope,{seatAuthority});return {engine,envelope,seatAuthority,legalSpace};
}
