import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
import {loadPpoV31Inputs,openPpoV31Room,currentPpoCandidates,knowledgeAtEnvelope,enumeratePpoCandidates,verifyPpoRecordedMenu} from './support/starcraft-ppo-v31-host-v1.mjs';
import {verifyPpoSeatKnowledge} from './support/starcraft-ppo-seat-visibility-audit.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {PAYMENT_ENCODER,projectDamagePayment,isReviewedDamageDefinition} from '../packages/ppo/friendly-damage-payment-v6.mjs';
import {seatSamplingStreams,replaySampledDecision} from '../packages/ppo/actor-critic-v1.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),work=path.resolve(root,'../..'),cfg=JSON.parse(await fs.readFile(path.join(work,'config.safe.json'))),directory=cfg.isolatedRoom,room=cfg.room;
const policy=JSON.parse(await fs.readFile(path.join(directory,'behavior-checkpoint.json'))),old2=JSON.parse(await fs.readFile(path.join(directory,'segment/behavior-v2.json'))),loaded=await loadPpoV31Inputs(root);
const host=await openPpoV31Room({loaded,directory,roomId:room,matchId:room+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion}),report={schema:'segment_v6_regression_v1',fixtureOnly:true,negativeTests:[]};
try{
  const env=(await host.native.store.loadOwnedRoom(room)).envelope;assert.equal(env.stateRevision,270);
  const credentials=JSON.parse(await fs.readFile(path.join(directory,room+'.seats.private.json'))),bySeat={};
  for(const seat of ['player1','player2']){
    const projection=(await host.native.room.readRoom({roomId:room,seatToken:credentials[seat].seatToken})).projection,legalSpace=(await host.native.room.legalSpace({roomId:room,seatToken:credentials[seat].seatToken})).legalSpace;
    const old=knowledgeAtEnvelope(env,projection,loaded.inputs.dataset,policy.freeze.candidateVersion,policy.encoderVersion,undefined,{rulePort:host.rulePort,legalSpace}),newer=knowledgeAtEnvelope(env,projection,loaded.inputs.dataset,policy.freeze.candidateVersion,PAYMENT_ENCODER,undefined,{rulePort:host.rulePort,legalSpace});
    assert.deepEqual(old.observation,newer.observation);assert.deepEqual(old.refs,newer.refs);verifyPpoSeatKnowledge(env,newer,loaded.inputs.dataset,newer.observation.mode);bySeat[seat]={projection,legalSpace,old,newer};
  }
  const {projection,legalSpace,old,newer}=bySeat.player2,menu=await currentPpoCandidates(host,{roomProjection:projection,legalSpace}),rows=menu.candidates;
  assert.equal(rows.length,179);assert.equal(hash(rows.map(c=>c.key)),'4ab1fd6acaeaff867ec45af3ff87bb0aff6bab091be4938bd9430ddc097f631b');
  const encode=(knowledge,candidates=rows)=>encodeVisibleDecision({roomProjection:projection,legalSpace,candidates,freeze:policy.freeze,knowledge});
  assert.throws(()=>encode(old),/unbound player-visible action reference: friendlyDamagePayment/);
  const visible=[];const observation=encodeVisibleDecision({roomProjection:projection,legalSpace,candidates:rows,freeze:policy.freeze,knowledge:newer,onVisibleChoice:(x,key)=>visible.push({x,key})});
  const domainFor=c=>{const d=legalSpace.parameterDomains.find(d=>d.domainId===c.proposal.domainId);return d?.constraints?.delegateDomain??d;};
  const isNewComposite=c=>typeof c.proposal.parameters?.friendlyDamagePayment==='string'&&c.proposal.parameters.friendlyDamagePayment.includes(' / ')&&isReviewedDamageDefinition(domainFor(c));
  let composites=0,preserved=0,scalarPayments=0,legacyComposites=0;
  for(const [i,c] of rows.entries()){
    const raw=c.proposal.parameters?.friendlyDamagePayment;
    if(isNewComposite(c)){composites++;assert.deepEqual(Object.keys(visible[i].x.parameters.friendlyDamagePayment),['donor','casualties']);}
    else{assert.deepEqual(encode(old,[c]).candidates[0].features,observation.candidates[i].features);preserved++;if(typeof raw==='string'&&!raw.includes(' / '))scalarPayments++;if(typeof raw==='string'&&raw.includes(' / '))legacyComposites++;}
  }
  assert.equal(composites,16);assert.equal(preserved,163);assert.deepEqual(encode(old,[rows[0]]).global,observation.global);
  const candidate=rows.find(isNewComposite),outer=legalSpace.parameterDomains.find(d=>d.domainId===candidate.proposal.domainId),native=outer.constraints?.delegateDomain??outer;
  const change=p=>({...candidate,proposal:{...candidate.proposal,parameters:{...candidate.proposal.parameters,...p}}});
  const reject=(name,fn)=>{assert.throws(fn);report.negativeTests.push({name,rejected:true});};
  reject('wrong_seat',()=>projectDamagePayment(candidate,native,newer,'player1'));
  reject('wrong_action',()=>projectDamagePayment({...candidate,semantic:{...candidate.semantic,actionType:'move'}},native,newer,'player2'));
  reject('wrong_definition',()=>projectDamagePayment(candidate,{...native,definitionId:'unreviewed'},newer,'player2'));
  reject('wrong_effect',()=>projectDamagePayment(candidate,{...native,effectKind:'unreviewed'},newer,'player2'));
  reject('wrong_executor_version',()=>projectDamagePayment(candidate,{...native,executorVersion:'999'},newer,'player2'));
  reject('wrong_actor',()=>projectDamagePayment(change({activeUnitId:'invalid-actor'}),native,newer,'player2'));
  for(const key of Object.keys(candidate.proposal.parameters)){const p={...candidate.proposal.parameters};delete p[key];reject('missing_'+key,()=>projectDamagePayment({...candidate,proposal:{...candidate.proposal,parameters:p}},native,newer,'player2'));}
  for(const value of [null,[],17,'skip','unknown / hidden'])reject('invalid_value_'+typeof value,()=>projectDamagePayment(change({friendlyDamagePayment:value}),native,newer,'player2'));
  const parts=candidate.proposal.parameters.friendlyDamagePayment.split(' / '),refs=new Map(newer.refs);refs.delete(parts[1]);reject('hidden_model',()=>projectDamagePayment(candidate,native,{...newer,refs},'player2'));
  const enemy=new Map(newer.refs);enemy.set(parts[0],'opponent/unit/0');reject('enemy_donor',()=>projectDamagePayment(candidate,native,{...newer,refs:enemy},'player2'));
  const wrongParent=new Map(newer.refs);wrongParent.set(parts[1],'self/unit/999/model/0');reject('model_under_different_unit',()=>projectDamagePayment(candidate,native,{...newer,refs:wrongParent},'player2'));
  reject('wrong_native_combination',()=>projectDamagePayment(change({paymentCardInstanceIds:['not-a-card']}),native,newer,'player2'));
  reject('extra_parameter',()=>projectDamagePayment(change({extra:1}),native,newer,'player2'));
  reject('missing_validator',()=>projectDamagePayment(candidate,native,{...newer,validateDamagePaymentCandidate:undefined},'player2'));
  const forged=new Map(newer.refs);const wrongModels=[...newer.refs].filter(([id,ref])=>/^self\/unit\/\d+\/model\//.test(ref)&&!ref.startsWith(newer.refs.get(parts[0])+'/model/'));
  if(wrongModels.length){const val=[parts[0],wrongModels[0][0]].join(' / ');reject('mixed_native_payment_tuple',()=>projectDamagePayment(change({friendlyDamagePayment:val}),native,newer,'player2'));}
  assert.ok([...newer.refs.keys()].filter(x=>typeof x==='string'&&x.length>8).every(id=>!JSON.stringify(visible).includes(JSON.stringify(id))));
  const data=await fs.readFile(path.join(directory,'samples.ndjson')),samples=data.toString().trim().split('\n').map(JSON.parse),jobs=JSON.parse(await fs.readFile(path.join(work,'runtime/jobs/config.json'))),streams=seatSamplingStreams(jobs.seeds.A);
  for(const s of samples)replaySampledDecision(s.stateRevision<257?old2:policy,s.observation,streams[s.toPlay],s);
  assert.equal(samples.length,270);assert.deepEqual(await fs.readFile(path.join(directory,'samples.ndjson')),data);
  const bundle=await host.native.store.loadOwnedReplayBundle(room),receipts=bundle.privateJournal.filter(x=>x.payload?.type==='accepted_transition').map(x=>x.payload.payload.receipt);
  const historicalMenus=samples.filter(s=>s.candidateProposals.some(c=>Object.hasOwn(c.parameters??{},'friendlyDamagePayment')));let historicScalarCandidates=0;
  for(const step of historicalMenus){
    const revisions=await host.native.store.listCheckpointRevisions(room,step.stateRevision),anchor=revisions.at(-1),checkpoint=anchor?await host.native.store.loadCheckpointAtRevision(room,anchor):undefined;
    const replay=host.native.engine.replay({initialEnvelope:bundle.initialEnvelope,checkpoint,journal:receipts.slice(anchor??0,step.stateRevision)});assert.ok(replay.ok);const pre=replay.envelope;
    const projection={room:{stateRevision:pre.stateRevision,stateHash:pre.stateHash},viewer:{seatKey:step.toPlay},state:project(pre.state,step.toPlay)},legalSpace=host.native.engine.legalSpace(pre,{internalServerAuthority:true,sideKey:step.toPlay});
    const candidates=enumeratePpoCandidates(host.rulePort,pre,legalSpace,policy.freeze.candidateVersion).candidates;verifyPpoRecordedMenu(candidates,step);
    const oldKnowledge=knowledgeAtEnvelope(pre,projection,loaded.inputs.dataset,policy.freeze.candidateVersion,step.observation.encoderVersion,undefined,{rulePort:host.rulePort,legalSpace}),newKnowledge=knowledgeAtEnvelope(pre,projection,loaded.inputs.dataset,policy.freeze.candidateVersion,PAYMENT_ENCODER,undefined,{rulePort:host.rulePort,legalSpace});
    const a=encodeVisibleDecision({roomProjection:projection,legalSpace,candidates,freeze:policy.freeze,knowledge:oldKnowledge}),b=encodeVisibleDecision({roomProjection:projection,legalSpace,candidates,freeze:policy.freeze,knowledge:newKnowledge});
    assert.deepEqual(a,step.observation);assert.deepEqual(b.global,a.global);assert.deepEqual(b.candidates,a.candidates);historicScalarCandidates+=candidates.filter(c=>Object.hasOwn(c.proposal.parameters??{},'friendlyDamagePayment')).length;
  }
  assert.equal(historicScalarCandidates,42);report.historicalScalarMenusRebuilt=historicalMenus.length;report.historicalScalarCandidatesFeatureExact=historicScalarCandidates;

  Object.assign(report,{status:'passed',fullOriginalMenu:179,newCompositeRepresentations:16,legacyCandidateFeaturesExactlyPreserved:163,oldScalarPaymentCandidatesPreserved:scalarPayments,oldWrathCompositeCandidatesPreserved:legacyComposites,oldV5RejectionReproduced:true,bothSeatsPassed:true,baseKnowledgeExactlyV5:true,rawPrivateIdsAbsent:true,candidateOrderUnchanged:true,oldPolicyDrawsReplayed:270,historyPrefixByteIdentical:true,observationHash:hash(observation),newNativeApplyCount:0});
}catch(e){Object.assign(report,{status:'failed',errorType:e.name,errorCode:e.message.split('\n')[0].slice(0,160),frames:e.stack.split('\n').filter(x=>/^\s+at /.test(x)).map(x=>x.replaceAll(root,'<runtime>'))});process.exitCode=1;}finally{host.native.close();}
await fs.writeFile(path.join(work,'regression.safe.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
