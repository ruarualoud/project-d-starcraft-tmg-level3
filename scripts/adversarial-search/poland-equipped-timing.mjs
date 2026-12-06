import assert from 'node:assert/strict';
import fs from 'node:fs';
import {declareWave3EngineeringCoherencyV1} from '../support/wave3-room-boundary-fixture-v1.mjs';
import {OFFICIAL_FORCE_WALL_DEFINITION_ID,OFFICIAL_PSI_LIGHTNING_DEFINITION_ID} from '../../packages/product-composition/official-force-wall-v1.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {fixedParams} from './poland-policy.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';

const order=process.argv.find(arg=>arg.startsWith('--order='))?.slice(8);
const verify=process.argv.includes('--verify-orders'),paired=!!order||verify;
assert(!order||['seeker-first','drone-first'].includes(order));
const output=new URL(order?'equipped-timing/griffin-ready/'+order+'/':'equipped-timing/',directory);
fs.mkdirSync(output,{recursive:true});
const {room,root,authority}=restoreEquippedPolandRoom({reuse:!verify});
const state=structuredClone(root.state);
const placed=[['raven-8',20.35,24],['tassadar-1',20,21]];
if(paired)placed.push(['jim_raynor-9',27,24]);
for(const [id,xInches,yInches] of placed){
  const unit=state.pieces.find(p=>p.id===id);
  assert.equal(unit.models.length,1);
  Object.assign(unit,{xInches,yInches,isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:unit.models[0].id});
  Object.assign(unit.models[0],{xInches,yInches,isOnField:true});
  state.reserveManifestBySide[unit.sideKey].find(entry=>entry.pieceId===id).deploymentStatus='deployed';
}
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'poland-conditional-'});
const roomId=paired?'poland-r1-equipped-timing-pair':'poland-r1-equipped-timing-study';
const binding=room.engine.createMatchBinding({roomId,matchId:roomId,gameId:'starcraft-tmg',dependencies:authority.dependencies,dataVersion:authority.dataVersion});
const initial=room.engine.createEnvelope({gameId:'starcraft-tmg',roomId,matchBinding:binding,state,stateRevision:0});
if(verify){
  assert(!order);
  const dir=new URL('griffin-ready/',output),load=file=>JSON.parse(fs.readFileSync(new URL(file,dir)));
  const shared=load('shared-order-position.json'),prefix=room.engine.replay({initialEnvelope:initial,journal:shared.journal});
  assert(prefix.ok,JSON.stringify(prefix.error));assert.equal(prefix.envelope.stateHash,shared.envelope.stateHash);
  assert.equal(prefix.envelope.journalHeadHash,shared.envelope.journalHeadHash);
  const choices={},menu=studyFor(prefix.envelope,{},room).menu(prefix.envelope);
  const offered=menu.space.finiteActions.filter(a=>['resolve_raven_seeker_phase_end','resolve_ordered_sabotage_drone_effect'].includes(a.action.actionType));
  assert.equal(offered.length,2);assert.equal(menu.side,'player1');
  for(const branch of ['seeker-first','drone-first']){
    const {journal}=load(branch+'/trace.json'),published=load(branch+'/timing.public.json');
    assert.deepEqual(journal.slice(0,shared.journal.length),shared.journal);
    const tail=journal.slice(shared.journal.length);
    const choice=offered.find(a=>a.actionKey===tail[0].proposal.actionKey);
    assert.equal(choice?.action.actionType,published.orderChoice.chosen);
    const replay=room.engine.replay({initialEnvelope:prefix.envelope,journal:tail});
    assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.envelope.stateHash,published.finalState);
    assert.equal(replay.envelope.state.phase,'combat');assert.equal(replay.envelope.journalHeadHash,journal.at(-1).journalHash);
    choices[branch]={first:choice.action.actionType,firstReceipt:tail[0].journalHash,steps:journal.length,finalState:replay.envelope.stateHash,
      finalJournal:replay.envelope.journalHeadHash,supplyLosses:tail.flatMap(r=>r.events.filter(e=>e.type==='supply_loss_recorded')
        .map(e=>({unit:e.unitId,side:e.ownerSideKey,supply:e.supplyDelta,receipt:r.journalHash})))};
    console.log(branch,journal.length,'verified');
  }
  assert.notEqual(choices['seeker-first'].first,choices['drone-first'].first);
  writeJson(new URL('verified-orders.public.json',dir),{source:prefix.envelope.stateHash,parent:prefix.envelope.journalHeadHash,
    binding:initial.matchBindingHash,declaredPositions:placed,side:menu.side,commonSteps:shared.journal.length,choices,trainingTruth:false});
  process.exit(0);
}
const study=studyFor(initial,{},room);
const seeker='unit:raven/seeker-missile-movement-phase@1';
const griffin='card:nova_covert_ops/griffin-support-any@1';
const seekerEnd='resolve_raven_seeker_phase_end',droneEnd='resolve_ordered_sabotage_drone_effect';
let orderChoice;
const trace=[],journal=[];
let env=initial;
const fork=new URL('../shared-order-position.json',output);
if(order==='drone-first'&&fs.existsSync(fork)){
  const saved=JSON.parse(fs.readFileSync(fork));
  assert.equal(saved.initial,initial.stateHash);
  assert.equal(saved.envelope.matchBindingHash,initial.matchBindingHash);
  assert.equal(saved.envelope.stateHash,saved.journal.at(-1).postStateHash);
  assert.equal(saved.envelope.journalHeadHash,saved.journal.at(-1).journalHash);
  env=saved.envelope;
  trace.push(...saved.trace);journal.push(...saved.journal);
}
function has(id){return trace.some(row=>row.definition===id);}
function choice(d){
  const finite=d.space.finiteActions,domains=d.space.parameterDomains;
  const take=f=>({kind:'finite',actionKey:f.actionKey});
  const param=(domain,parameters)=>({kind:'parameterized',domainId:domain.domainId,parameters});
  const ids=order?[seeker]:[seeker,OFFICIAL_FORCE_WALL_DEFINITION_ID,OFFICIAL_PSI_LIGHTNING_DEFINITION_ID];
  const ability=domains.find(domain=>domain.actionType==='resolve_characteristic_status_ability'&&
    ids.includes(domain.definitionId)&&!has(domain.definitionId));
  if(ability){
    const payments=ability.parameterSchema.paymentCardInstanceIds.enum;
    // Griffin Support needs its faction card ready when Raynor activates.
    const payment=order&&ability.definitionId===seeker?payments.find(cards=>!cards.includes('faction:player1')):payments[0];
    assert(payment,'Seeker Missile needs a legal payment that preserves Griffin Support');
    const parameters={activeUnitId:ability.pieceId,paymentCardInstanceIds:payment};
    if(ability.definitionId===seeker)parameters.targetUnitId='tassadar-1';
    if(ability.definitionId===OFFICIAL_FORCE_WALL_DEFINITION_ID)
      parameters.positions=[17000,23500].map(xMilliInches=>({xMilliInches,yMilliInches:23000,rotationDegrees:90}));
    return {proposal:param(ability,parameters),definition:ability.definitionId};
  }
  if(order&&!has(griffin)){
    const source=domains.find(r=>r.definitionId===griffin&&r.pieceId==='jim_raynor-9');
    if(source)return {proposal:param(source,{activeUnitId:source.pieceId,paymentCardInstanceIds:[],
      coordinate:{xMilliInches:22800,yMilliInches:21200}}),definition:griffin};
  }
  const effects=finite.filter(r=>[seekerEnd,droneEnd].includes(r.action.actionType));
  if(order&&effects.length===2){
    assert(!orderChoice);
    orderChoice={source:env.stateHash,journal:env.journalHeadHash,side:d.side,
      options:effects.map(r=>({type:r.action.actionType,key:r.actionKey})),chosen:order==='seeker-first'?seekerEnd:droneEnd};
    if(order==='seeker-first')writeJson(fork,{initial:initial.stateHash,envelope:env,trace,journal});
    return {proposal:take(effects.find(r=>r.action.actionType===orderChoice.chosen))};
  }
  const control=effects[0]
    ??finite.find(r=>r.action.actionType==='choose_first_actor'&&r.action.chosenFirstActorSideKey==='player2')
    ??finite.find(r=>r.action.actionType==='pass_reaction_family_window');
  if(control)return {proposal:take(control)};
  const finish=domains.find(r=>['pass_reaction_family_window','finish_activation'].includes(r.actionType));
  if(finish)return {proposal:param(finish,fixedParams(finish.parameterSchema))};
  const pass=finite.find(r=>r.action.actionType==='pass');
  if(pass)return {proposal:take(pass)};
  if(finite.length===1)return {proposal:take(finite[0])};
  for(const r of domains.filter(r=>/casualt|evade|armour|hit_pool/.test(r.actionType))){
    const parameters=fixedParams(r.parameterSchema);
    if(parameters)return {proposal:param(r,parameters)};
  }
  throw Error('No timing continuation at '+env.stateRevision+' '+JSON.stringify([...finite.map(r=>r.action.actionType),...domains.map(r=>r.actionType)]));
}
while(env.state.phase!=='combat'){
  assert.ok(trace.length<45);
  const d=study.menu(env),{proposal,definition}=choice(d);
  const step=study.commit(env,d,proposal,'timing-'+env.stateRevision);
  const receipt=step.receipt;
  const row={rev:receipt.postStateRevision,phase:env.state.phase,side:d.side,definition,
    type:receipt.action.actionType,events:receipt.events.map(e=>e.type),journal:receipt.journalHash,post:receipt.postStateHash};
  journal.push(receipt);trace.push(row);env=step.envelope;
  writeJson(new URL('trace.json',output),{source:root.stateHash,declaredPositions:placed,trace,journal});
  console.log(row.rev,row.side,row.phase,row.type,row.events.join('/'));
}
const lightning=trace.findIndex(r=>r.definition===OFFICIAL_PSI_LIGHTNING_DEFINITION_ID&&r.events.includes('ability_direct_damage'));
const impact=trace.findIndex(r=>r.events.includes('raven_seeker_missile_hits_declared'));
const skipped=trace.findIndex(r=>r.events.includes('raven_seeker_missile_skipped'));
const outcome=env.state.officialRavenSeekerPhaseEndHistory.at(-1).outcome;
if(order){
  assert(has(seeker)&&has(griffin)&&orderChoice);
  assert(impact>=0?skipped<0&&outcome==='resolved':skipped>=0&&outcome==='condition_not_met');
  assert.equal(orderChoice.side,'player1');
  const resolved=trace.filter(row=>[seekerEnd,droneEnd].includes(row.type)).map(row=>row.type);
  assert.deepEqual(resolved,order==='seeker-first'?[seekerEnd,droneEnd]:[droneEnd,seekerEnd]);
}else{
  assert(has(seeker)&&has(OFFICIAL_FORCE_WALL_DEFINITION_ID)&&lightning>=0&&impact>lightning);
  assert.equal(outcome,'resolved');
}
assert.equal(trace.filter(r=>r.events.includes('phase_advanced')&&r.phase==='assault').length,1);
const replay=room.engine.replay({initialEnvelope:initial,journal});
assert.ok(replay.ok,JSON.stringify(replay.error));
assert.equal(replay.envelope.stateHash,env.stateHash);
assert.equal(replay.envelope.journalHeadHash,env.journalHeadHash);
if(order==='drone-first'){
  const other=JSON.parse(fs.readFileSync(new URL('../seeker-first/timing.public.json',output)));
  assert.equal(other.orderChoice.source,orderChoice.source);
  assert.equal(other.orderChoice.journal,orderChoice.journal);
  assert.deepEqual(other.orderChoice.options,orderChoice.options);
}
writeJson(new URL('timing.public.json',output),{source:root.stateHash,declaredPositions:placed,receipts:trace.length,
  ...(order?{order,orderChoice,declaredDrone:trace.find(row=>row.definition===griffin),
    resolvedEffects:trace.filter(row=>[seekerEnd,droneEnd].includes(row.type))}:{lightning:trace[lightning]}),
  impact:trace[impact>=0?impact:skipped],seekerOutcome:outcome,finalState:env.stateHash,phase:env.state.phase,trainingTruth:false});
