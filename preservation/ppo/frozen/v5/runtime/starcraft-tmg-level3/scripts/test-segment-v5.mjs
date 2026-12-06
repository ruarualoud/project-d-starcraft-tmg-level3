import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';import assert from 'node:assert/strict';
import {loadPpoV31Inputs,openPpoV31Room,currentPpoCandidates,knowledgeAtEnvelope,enumeratePpoCandidates,verifyPpoRecordedMenu} from './support/starcraft-ppo-v31-host-v1.mjs';
import {verifyPpoSeatKnowledge} from './support/starcraft-ppo-seat-visibility-audit.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {encodeVisibleDecision,createPpoDecisionPort} from '../packages/ppo/decision-port-v1.mjs';
import {projectFriendlyUnit,FRIENDLY_UNIT_ENCODER as V5} from '../packages/ppo/friendly-unit-projection-v5.mjs';
import {verifyPolicy,sealPolicy,seatSamplingStreams,replaySampledDecision} from '../packages/ppo/actor-critic-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),work=path.resolve(root,'../..');
const cfg=JSON.parse(await fs.readFile(path.join(work,'config.safe.json'))),dir=cfg.isolatedRoom,id=cfg.room;
const policy=JSON.parse(await fs.readFile(path.join(dir,'behavior-checkpoint.json')));verifyPolicy(policy);
const loaded=await loadPpoV31Inputs(root),host=await openPpoV31Room({loaded,directory:dir,roomId:id,matchId:id+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
const report={schema:'segment_v5_regression_v1',isolatedOnly:true,originalRoomNotOpened:true,negativeTests:[]};
try {
  const head=await host.native.store.loadOwnedRoom(id),env=head.envelope;assert.equal(env.stateRevision,257);
  const credentials=JSON.parse(await fs.readFile(path.join(dir,id+'.seats.private.json'))),inputs={};
  for(const seat of ['player1','player2']) {
    const projection=(await host.native.room.readRoom({roomId:id,seatToken:credentials[seat].seatToken})).projection;
    const legalSpace=(await host.native.room.legalSpace({roomId:id,seatToken:credentials[seat].seatToken})).legalSpace;
    const k2=knowledgeAtEnvelope(env,projection,loaded.inputs.dataset,policy.freeze.candidateVersion,policy.encoderVersion);
    const k5=knowledgeAtEnvelope(env,projection,loaded.inputs.dataset,policy.freeze.candidateVersion,V5,undefined,{rulePort:host.rulePort,legalSpace});
    assert.deepEqual(k5.observation,k2.observation);assert.deepEqual(k5.refs,k2.refs);
    assert.equal(k5.observation.rangedAttack,undefined);assert.equal(k5.observation.recentMeleeRolls,undefined);
    verifyPpoSeatKnowledge(env,k5,loaded.inputs.dataset,k5.observation.mode);
    inputs[seat]={projection,legalSpace,k2,k5};
  }
  const {projection,legalSpace,k2,k5}=inputs.player1,menu=await currentPpoCandidates(host,{roomProjection:projection,legalSpace}),candidates=menu.candidates;
  assert.equal(candidates.length,13);assert.equal(hash(candidates.map(c=>c.key)),'add1df300cce2ebf51fa1c4793f5987a8a25044292c7c17ca05513f0c94170d7');
  const encode=(knowledge,rows=candidates)=>encodeVisibleDecision({roomProjection:projection,legalSpace,candidates:rows,freeze:policy.freeze,knowledge});
  assert.throws(()=>encode(k2),/PPO_ACTION_PARAMETER_VISIBILITY_UNREVIEWED:friendlyUnitId/);
  let visible=[];const observation=encodeVisibleDecision({roomProjection:projection,legalSpace,candidates,freeze:policy.freeze,knowledge:k5,onVisibleChoice:c=>visible.push(c)});
  assert.equal(observation.encoderVersion,V5);assert.equal(observation.candidates.length,13);assert.equal(visible.length,13);
  const friendly=candidates.filter(c=>Object.hasOwn(c.proposal.parameters??{},'friendlyUnitId'));assert.equal(friendly.length,9);
  for(const [i,c] of candidates.entries()) {
    if(!friendly.includes(c))assert.deepEqual(encode(k2,[c]).candidates[0].features,observation.candidates[i].features);
  }
  assert.deepEqual(encode(k2,[candidates.find(c=>!friendly.includes(c))]).global,observation.global);
  const c=friendly.find(c=>c.proposal.parameters.friendlyUnitId!=='skip');
  const outer=legalSpace.parameterDomains.find(d=>d.domainId===c.proposal.domainId),native=outer.constraints?.delegateDomain??outer;
  const reject=(name,fn)=>{assert.throws(fn);report.negativeTests.push({name,rejected:true});};
  const changed=(changes)=>({...c,proposal:{...c.proposal,parameters:{...c.proposal.parameters,...changes}}});
  reject('other_action',()=>projectFriendlyUnit({...c,semantic:{...c.semantic,actionType:'move'}},native,k5,'player1'));
  reject('other_native_effect',()=>projectFriendlyUnit(c,{...native,effectKind:'other'},k5,'player1'));
  reject('other_native_executor_version',()=>projectFriendlyUnit(c,{...native,executorVersion:'999'},k5,'player1'));
  reject('wrong_seat',()=>projectFriendlyUnit(c,native,k5,'player2'));
  for(const value of [null,17,[],{},'SKIP','diagnostic-hidden-unit'])reject('invalid_value_'+typeof value,()=>projectFriendlyUnit(changed({friendlyUnitId:value}),native,k5,'player1'));
  const enemy=[...k5.refs].find(([id,label])=>/^opponent\/unit\/\d+$/.test(label))?.[0];
  reject('enemy_unit',()=>projectFriendlyUnit(changed({friendlyUnitId:enemy}),native,k5,'player1'));
  const hiddenRefs=new Map(k5.refs);hiddenRefs.delete(c.proposal.parameters.friendlyUnitId);
  reject('native_legal_but_not_visible',()=>projectFriendlyUnit(c,native,{...k5,refs:hiddenRefs},'player1'));
  const enemyRefs=new Map(k5.refs);enemyRefs.set(c.proposal.parameters.friendlyUnitId,'opponent/unit/0');
  reject('native_legal_but_wrong_owner',()=>projectFriendlyUnit(c,native,{...k5,refs:enemyRefs},'player1'));
  reject('native_validator_missing',()=>projectFriendlyUnit(c,native,{...k5,validateFriendlyUnitCandidate:undefined},'player1'));
  reject('invalid_payment_combination',()=>projectFriendlyUnit(changed({paymentCardInstanceIds:[]}),native,k5,'player1'));
  reject('extra_parameter',()=>projectFriendlyUnit(changed({extra:1}),native,k5,'player1'));
  let invalidPairFound=false;
  for(const row of friendly) {
    const d=legalSpace.parameterDomains.find(d=>d.domainId===row.proposal.domainId),n=d.constraints?.delegateDomain??d;
    for(const value of n.parameterSchema.friendlyUnitId.enum) {
      const altered={...row,proposal:{...row.proposal,parameters:{...row.proposal.parameters,friendlyUnitId:value}}};
      try{k5.validateFriendlyUnitCandidate(altered,n);}catch{reject('cross_target_friendly_pair',()=>projectFriendlyUnit(altered,n,k5,'player1'));invalidPairFound=true;break;}
    }
    if(invalidPairFound)break;
  }
  const rawIds=[...k5.refs.keys()].filter(x=>typeof x==='string'&&x.length>8),visibleText=JSON.stringify(visible);
  assert.ok(rawIds.every(x=>!visibleText.includes(JSON.stringify(x))));
  const historyRaw=await fs.readFile(path.join(dir,'samples.ndjson')),steps=historyRaw.toString().trim().split('\n').map(JSON.parse),jobs=JSON.parse(await fs.readFile(path.join(work,'runtime/jobs/config.json'))),streams=seatSamplingStreams(jobs.seeds.A);
  for(const step of steps){assert.equal(step.observation.encoderVersion,policy.encoderVersion);replaySampledDecision(policy,step.observation,streams[step.toPlay],step);}
  const checkpoint=await host.native.store.loadCheckpointAtRevision(id,256),bundle=await host.native.store.loadOwnedReplayBundle(id);
  const restored=host.native.engine.replay({initialEnvelope:bundle.initialEnvelope,checkpoint,journal:[]});assert.ok(restored.ok);
  const old=steps.at(-1),pre=restored.envelope,preProjection={room:{stateRevision:pre.stateRevision,stateHash:pre.stateHash},viewer:{seatKey:old.toPlay},state:project(pre.state,old.toPlay)};
  const preLegal=host.native.engine.legalSpace(pre,{internalServerAuthority:true,sideKey:old.toPlay}),preMenu=enumeratePpoCandidates(host.rulePort,pre,preLegal,policy.freeze.candidateVersion).candidates;verifyPpoRecordedMenu(preMenu,old);
  const preKnowledge=knowledgeAtEnvelope(pre,preProjection,loaded.inputs.dataset,policy.freeze.candidateVersion,policy.encoderVersion),preObs=encodeVisibleDecision({roomProjection:preProjection,legalSpace:preLegal,candidates:preMenu,freeze:policy.freeze,knowledge:preKnowledge});
  assert.deepEqual(preObs,old.observation);assert.equal(hash(preObs),old.observationHash);
  assert.deepEqual(await fs.readFile(path.join(dir,'samples.ndjson')),historyRaw);
  Object.assign(report,{status:'passed',fullOriginalCandidateCount:13,friendlyCandidatesEncoded:9,skipCandidatesEncoded:friendly.filter(c=>c.proposal.parameters.friendlyUnitId==='skip').length,unitCandidatesEncoded:friendly.filter(c=>c.proposal.parameters.friendlyUnitId!=='skip').length,twoSeatsPassed:true,v5KnowledgeExactlyV2Baseline:true,rangedAndCombatFeaturesDisabled:true,v2RejectsOriginalPosition:true,otherCandidateFeaturesUnchanged:true,candidateOrderUnchanged:true,nativeCombinationChecks:true,crossTargetInvalidPairExercised:invalidPairFound,rawIdsAbsentFromVisibleChoice:true,historicalSamplesReplayed:steps.length,historicalLastObservationAndMenuExact:true,historicalPrefixByteIdentical:true,policyId:policy.policyId,observationHash:hash(observation),rngAfterHistoricalPrefix:{player1:streams.player1.state,player2:streams.player2.state}});
} catch(e){Object.assign(report,{status:'failed',errorType:e.name,errorCode:e.message.split('\n')[0].slice(0,150),frames:e.stack.split('\n').filter(x=>/^\s+at /.test(x)).map(x=>x.replaceAll(root,'<runtime>'))});process.exitCode=1;}
finally{host.native.close();}
await fs.writeFile(path.join(work,'regression.safe.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
