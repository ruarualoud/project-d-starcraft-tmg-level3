import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {freeze} from '../packages/skill-production/common.mjs';
import {createOfficialSelectedRosterSpatialActionRuntimeV1} from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {publishWave4DualAuthoredSimulation} from './support/wave4-dual-authored-simulation-release.mjs';
import {bindOfficialReleaseRulesRuntimeV2} from '../packages/source-data/official-release-context-v2.mjs';
import {candidateRoomRecipe} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createStarcraftTmgRoomBackedSpatialRulesQueryAdapterV1 as adapter} from '../packages/online-agent-session/room-backed-spatial-rules-query-adapter-v1.mjs';
import {createStarcraftTmgSpatialActionQueryRuntimeV1 as queryRuntime} from '../packages/online-agent-session/spatial-action-query-runtime-v1.mjs';
import {decodeStarcraftTmgGeometryColumnReuseV2 as decodeGeometry} from '../packages/online-agent-session/exact-geometry-column-reuse-v2.mjs';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode,createSqliteStarcraftTmgLiveDecisionStoreV1 as store} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgLiveOpponentProviderStackV1 as createStack} from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {wave4OriginalBattleProfile} from './support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential} from './support/wave4-development-keychain.mjs';
import {proposeMovementOpportunity,movementOpportunityOutcome,MOVEMENT_OPPORTUNITY_VERSION} from '../packages/online-agent-session/movement-opportunity-v1.mjs';
import {movementEndpointFacts} from '../packages/online-agent-session/movement-decision-evidence-v1.mjs';
import {inspectOpeningDeploymentComparisonV1,validateOpeningPassComparisonV1,buildStarcraftTmgLivePromptArtifactV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
const [room,replayed,out,mode,...numbers]=process.argv.slice(2);
assert.ok(room&&replayed&&out&&['offline','live','both','resume-menu','resume-http','resume-action'].includes(mode));
const menuSource=mode==='resume-menu'?numbers.shift():null;
const failedSource=['resume-http','resume-action'].includes(mode)?numbers.shift():null;
const revisions=numbers.length?numbers.map(Number):[62,63,78,80];
const seats={62:'player2',63:'player1',78:'player1',80:'player2'};
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const put=(p,x)=>fs.writeFile(p,JSON.stringify(x,null,2),{flag:'wx',mode:0o600});
function record(file) {
  const db=new DatabaseSync(file,{readOnly:true});
  try {return decode(db.prepare('SELECT record_json FROM sc_live_decision_records LIMIT 1').get().record_json);}finally{db.close();}
}
const db=new DatabaseSync(path.join(room,'room.sqlite'),{readOnly:true,timeout:15000});
const host=await read(path.join(room,'host.private.json')), opening=await read(path.join(room,'opening.public.json'));
const root=path.resolve(room,'../../watch/runtime-r46'),scratch=path.resolve(out);
assert.ok(!scratch.startsWith(path.resolve(room)+'/'),'isolated output required');
await fs.mkdir(scratch,{recursive:true,mode:0o700});
const head=()=>hash(db.prepare('SELECT state_revision,aggregate_cipher FROM sc_rooms WHERE room_id=?').get(host.roomId));
const failedCases=[];
const initialHead=head(),codec=createStarcraftTmgPrivatePayloadCodec({key:host.storeKey,keyId:host.roomId+'-store'});
console.log('Opening frozen factory');
const release=await publishWave4DualAuthoredSimulation({root,directory:await fs.mkdtemp(path.join(scratch,'release-'))});
try {
  assert.equal(release.manifest.manifestHash,opening.identity.release.manifestHash);
  const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
  const recipes={};
  for(const [seat,config] of Object.entries(opening.identity.seats)){
    const snap=await read(path.resolve(room,'../../../..','workspace/decision-product-journeys',config.workflowId,'acceptance.json.published/snapshot.json'));
    assert.equal(hash(snap.candidateInput),config.armyHash); assert.equal(snap.plan.planHash,config.planHash);
    recipes[seat]=candidateRoomRecipe(snap.candidateInput);
  }
  assert.equal(hash(recipes),host.recipesHash);
  const start=context.resources.roomFactory.create({roomId:host.roomId,recipes,mapConfiguration:opening.identity.mapConfiguration,
    releaseContext:context,serverSeatPlan:Object.keys(recipes).map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});
  context.resources.roomFactory.verifyAuthority(start);
  const rt=bindOfficialReleaseRulesRuntimeV2({context,runtime:context.resources.rulesRuntime.create({state:start.state})});
  for(const rev of revisions){
    const seat=seats[rev]; assert.ok(seat);
    console.log('Reading signed prestate',rev,seat);
    const side=path.join(room,seat),r=record(path.join(side,'live-decisions.sqlite'));
    const c=Object.values(r.decisions).find(v=>v.authority.stateRevision===rev);
    const first=c.attemptKeys.map(k=>c.attempts[k]).find(a=>a.safeOutput?.providerTurn?.toolCalls?.some(t=>t.name==='submit_planning'));
    const artifact=await read(path.join(side,first.promptArtifactHash+'.prompt.json'));
    const n=Object.fromEntries(artifact.nodes.map(n=>[n.nodeId,n.content]));
    const cpRow=db.prepare('SELECT checkpoint_cipher FROM sc_checkpoints WHERE room_id=? AND state_revision=?').get(host.roomId,rev);
    const cp=cpRow?codec.decode(cpRow.checkpoint_cipher,'room:'+host.roomId+':checkpoint:'+rev):
      codec.decode(await fs.readFile(path.join(replayed,'state-'+rev+'.cipher'),'utf8'),'drill-c:'+host.roomId+':'+rev);
    const state=freeze(cp.state),binding=n['player-room-projection'].matchBinding;
    assert.equal(hash(state),c.authority.stateHash);assert.equal(cp.stateHash,c.authority.stateHash);
    const publicEntry=db.prepare("SELECT payload_json FROM sc_public_journal WHERE room_id=? AND json_extract(payload_json,'$.type')='accepted_transition' AND json_extract(payload_json,'$.payload.postStateRevision')=?").get(host.roomId,rev);
    assert.equal(JSON.parse(publicEntry.payload_json).payload.postStateHash,cp.stateHash);
    assert.equal(rt.descriptor.runtimeHash,binding.rulesRuntimeBinding.runtimeHash);
    console.log('Verified signed state and runtime binding',rev);
    const exact=rt.enumerate(state,{matchBinding:binding,sideKey:seat,includeDisabled:true});
    const obs=n['current-spatial-observation'];
    const input={scope:r.scope,roomProjection:n['player-room-projection'],
      legalSpace:{...n['current-legal-space'],parameterDomains:exact.parameterDomains,finiteActions:c.actionIndex.filter(x=>x.kind==='finite').map(x=>({candidateId:x.id,action:x.action}))},
      spatialObservation:{...obs,...obs.authority,terrain:decodeGeometry(obs.terrain)},
      spatialActionSpace:{authority:n['current-action-index'].authority,actionSpaceHash:c.authority.spatialActionSpaceHash,
        finiteActions:c.actionIndex.filter(x=>x.kind==='finite').map(x=>({candidateId:x.id,action:x.action})),
        parameterDomains:c.actionIndex.filter(x=>x.kind==='parameterized').map(x=>x.action)},
      matchMemory:n['same-match-memory'],planState:n['turn-plan-state'],preexecutionSearch:n['asynchronous-preexecution']};
    const agg={stateRevision:rev,envelope:{stateRevision:rev,state,stateHash:cp.stateHash,matchBinding:binding,matchBindingHash:binding.bindingHash}};
    const native=adapter({roomStore:{loadRoom:async id=>id===host.roomId?agg:null},rulesRuntime:rt,seatKey:seat});
    const port=queryRuntime({rulesQuery:native.query,rulesQueryBatch:native.queryBatch,seatKey:seat,rulesRuntime:rt,
      observeQueryLifecycle:event=>console.log('Query',rev,event.queryKind,event.stage)});
    const prior=c.completedDecision;const selected=c.actionIndex.find(a=>a.id===prior.candidateId);
    const fallback=c.queryReceipts.find(q=>prior.formationSelection?.formationReceiptHash===q.queryReceiptHash);
    const originalRefs=new Set([...(artifact.receipt.queryReceiptHashes||[]),...(fallback?(c.plannerEvidenceReceiptHashes||[]):[]),fallback?.queryReceiptHash]);
    const history=c.queryReceipts.filter(q=>originalRefs.has(q.queryReceiptHash));
    const plan=proposeMovementOpportunity(input,selected,history); assert.ok(plan);
    const work=path.join(scratch,'r'+rev);
    await fs.mkdir(work,{recursive:true,mode:0o700});
    const observedOpportunities=[];
    const queryWithEvidence={...port,async query(value){
      const result=await port.query(value);
      const args=value.request?.arguments;
      if(value.request?.queryKind==='space.solve_formation' && args?.domainId===plan.domainId
        && args.maximumCandidateAttempts===plan.search.maximumCandidateAttempts)
        observedOpportunities.push({result,request:value.request});
      return result;
    }};
    async function auditOpportunities() {
      const nativeGeometry=createOfficialSelectedRosterSpatialActionRuntimeV1(state);
      const nativeDomains=nativeGeometry.enumerate(state,{sideKey:seat}).parameterDomains;
      for(const {result,request} of observedOpportunities) {
        const outcome=movementOpportunityOutcome(plan,result);
        const matching=nativeDomains.filter(d=>d.actionType===plan.actionType && d.pieceId===plan.pieceId && d.sideKey===seat);
        assert.equal(matching.length,1,'Expected one original spatial procedure for this ordinary movement/deployment');
        const checks=(result.result?.formationOptions||[]).map(o=>{
          const check=nativeGeometry.instantiate(state,matching[0],o.canonicalParameters);
          assert.ok(check.action);assert.equal(hash(check.canonicalParameters),hash(o.canonicalParameters));
          return {optionId:o.formationOptionId,fullRoomActionHash:o.actionHash,geometryActionHash:hash(check.action),
            anchor:o.anchor,models:o.slots?.length??null,checked:true};
        });
        await put(path.join(work,'opportunity-'+result.queryReceiptHash+'.json'),{rev,seat,stateHash:cp.stateHash,
          oldType:selected.action.actionType,oldUnit:selected.action.pieceId,request,returnedAuthority:result.authority,
          receiptHash:result.queryReceiptHash,coverage:result.result?.searchCoverage,outcome,checks});
        console.log('Independent geometry',rev,checks.length,JSON.stringify(outcome.options.map(o=>o.eligibleToContest)));
      }
    }
    if(mode!=='live'&&!menuSource&&!failedSource){
      assert.ok(state.board.missionMarkers.some(m=>m.id===plan.targetId),'target must exist in the signed board');
      const request={requestId:'test-opportunity',queryKind:'space.solve_formation',arguments:{domainId:plan.domainId,...plan.search}};
      const qr=await port.query({...input,request}); const outcome=movementOpportunityOutcome(plan,qr);
      console.log('Native',rev,plan.pieceId,outcome.status,qr.reason,qr.repairContext?.reason);
      assert.equal(qr.authority.stateHash,cp.stateHash);
      assert.equal(qr.status,'exact','Expected a native option for this registered case: '+JSON.stringify({reason:qr.reason,repair:qr.repairContext}));
      assert.ok(outcome.options.length && outcome.options.every(o=>typeof o.eligibleToContest==='boolean'),'missing native qualification for '+plan.targetId);
      assert.equal(qr.result.searchCoverage.maximumCandidateAttempts,96);
      const d=exact.parameterDomains.find(d=>d.domainId===plan.domainId);
      for(const o of qr.result.formationOptions){assert.equal(hash(rt.instantiate(state,d,o.canonicalParameters,{matchBinding:binding}).action),o.actionHash);console.log('Confirmed native option',rev,o.formationOptionId.slice(0,8));}
      const comparison=inspectOpeningDeploymentComparisonV1(input,[qr]);
      const pass=c.actionIndex.find(a=>a.action?.actionType==='pass');assert.ok(pass);
      validateOpeningPassComparisonV1(input,pass,[{candidateId:plan.domainId,evaluation:'Accept the positional cost to retain reserve timing. '+outcome.evidenceRef}],[qr]);
      const old=fallback?.result.formationOptions.find(o=>o.formationOptionId===prior.formationSelection.formationOptionId);
      const fallbackFacts=old?movementEndpointFacts(old):null;
      for(const mode of ['native_tools','json_channels_v1']){
        const artifact=buildStarcraftTmgLivePromptArtifactV1({...r,providerInteractionMode:mode},input,
          {...c,movementOpportunity:outcome,providerContinuationMessages:[]},0,[...history,qr],'planning').artifact;
        assert.deepEqual(artifact.nodes.find(n=>n.nodeId==='movement-opportunity').content.options,outcome.options);
      }
      const file=path.join(work,'offline.json');
      await put(file,{revision:rev,seat,stateHash:cp.stateHash,oldType:selected.action.actionType,oldUnit:selected.action.pieceId,
        oldReason:prior.selectedReason,fallbackFacts,outcome,comparison:comparison.evidence,
        verifiedOptions:qr.result.formationOptions.map(o=>({anchor:o.anchor,actionHash:o.actionHash,piece:plan.pieceId})),signedRoomUnchanged:head()===initialHead});
      if(mode==='offline')continue;
    }
    // Resume immediately before comparing the recorded provisional decision.
    // Prior model responses are evidence; no models receive research labels or later events.
    let seed=structuredClone({...r,decisions:{}});seed.revision=0;seed.lifecycle='open';
    const base={choiceKey:c.choiceKey,authority:c.authority,currentPlan:input.planState.plan,actionIndex:c.actionIndex,
      status:'generating',movementOpportunityPolicy:MOVEMENT_OPPORTUNITY_VERSION,stage:fallback?'action':'planning',
      plannerResult:fallback?c.plannerResult:null,queryReceipts:history,formationQueryRequestKeys:c.formationQueryRequestKeys,
      attemptKeys:fallback?[]:[first.attemptKey],attempts:fallback?{}:{[first.attemptKey]:first},processedAttemptKeys:[],
      providerContinuationMessages:[],queryRounds:0,stageQueryRounds:0,proposalValidationRounds:0,semanticCorrectionRounds:0,
      stageCorrectionRounds:0,repeatedSemanticFailureCount:0,unavailableCandidateIds:[],warnings:[],completedDecision:null};
    let retainedMenuAttempt=null;
    if(menuSource) {
      const from=path.join(menuSource,'r'+rev,'menu-first-v73'),sample=record(path.join(from,'live-decisions.sqlite')).decisions[c.choiceKey];
      retainedMenuAttempt=sample.attemptKeys.map(k=>sample.attempts[k]).find(a=>a.status==='completed'&&a.safeOutput&&a.stage==='planning');
      assert.ok(retainedMenuAttempt);
      const firstMenu=await read(path.join(from,retainedMenuAttempt.promptArtifactHash+'.prompt.json'));
      assert.equal(sample.authority.stateHash,cp.stateHash);
      const saved=record(path.join(menuSource,'r'+rev,'live','live-decisions.sqlite')).decisions[c.choiceKey];
      const retained=firstMenu.receipt.queryReceiptHashes.map(h=>{
        const q=saved.queryReceipts.find(q=>q.queryReceiptHash===h);assert.ok(q);return q;
      });
      assert.equal(sample.movementOpportunity.candidateId,plan.domainId);
      assert.equal(sample.movementOpportunity.targetId,plan.targetId);
      assert.deepEqual(sample.movementOpportunity.request.preferredAnchor,plan.search.preferredAnchor);
      const witness=retained.find(q=>q.queryReceiptHash===sample.movementOpportunity.receiptHash);
      assert.ok(witness);
      observedOpportunities.push({result:witness,request:{queryKind:'space.solve_formation',arguments:{domainId:plan.domainId,...plan.search}}});
      Object.assign(base,{stage:'planning',plannerResult:null,movementOpportunity:sample.movementOpportunity,
        queryReceipts:retained,queryRounds:1,attempts:{[retainedMenuAttempt.attemptKey]:retainedMenuAttempt},
        attemptKeys:[retainedMenuAttempt.attemptKey],formationQueryRequestKeys:sample.formationQueryRequestKeys});
    }
    let retryKey=null;
    if(failedSource) {
      const recoverySource=record(path.join(failedSource,'r'+rev,'live','live-decisions.sqlite'));
      const failed=recoverySource.decisions[c.choiceKey];assert.equal(failed.authority.stateHash,cp.stateHash);
      retryKey=failed.attemptKeys.at(-1);
      if(mode==='resume-http')assert.equal(failed.attempts[retryKey].providerHttpStatus,400);
      else {assert.equal(failed.stage,'action');assert.equal(failed.status,'generating');assert.ok(failed.plannerResult);assert.equal(failed.attempts[retryKey].status,'completed');}
      const witness=failed.queryReceipts.find(q=>q.queryReceiptHash===failed.movementOpportunity.receiptHash);assert.ok(witness);
      observedOpportunities.push({result:witness,request:{queryKind:'space.solve_formation',arguments:{domainId:plan.domainId,...plan.search}}});
      seed=structuredClone({...recoverySource,revision:0,decisions:{[c.choiceKey]:failed}});
      if(mode==='resume-http')Object.assign(input,{retryApproved:true,retryOnlyAttemptKey:retryKey});
    } else seed.decisions[c.choiceKey]=base;
    const priorKeys=new Set(seed.decisions[c.choiceKey].attemptKeys);
    const limit=failedSource?3:5;seed.budget.maxProviderCalls=seed.usage.providerCalls+limit;
    const live=path.join(work,'live');
    await fs.mkdir(live,{mode:0o700});const sqlite=path.join(live,'live-decisions.sqlite'),st=store({filename:sqlite});
    try{assert.ok((await st.commit(seed.scope.scopeKey,null,seed)).ok);}finally{st.close();}
    const snapshot=r.strategySkillSnapshot;
    const entries=snapshot.skills.map((skill,i)=>({role:snapshot.skillRefs[i].role,skill,
      factionRecordKey:snapshot.ownFaction,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction}));
    let stack,result;
    try {
      stack=await createStack({roomId:host.roomId,seatKey:seat,matchBinding:binding,dataDirectory:live,
        ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction,strategyEntries:entries,providerProfiles:[wave4OriginalBattleProfile],
        providerInteractionMode:'native_tools',matchMode:'agent_vs_agent',maxProviderCalls:seed.budget.maxProviderCalls,
        requestOutputLimit:4096,maxPlanningQueryRounds:1,maxActionQueryRounds:1,
        credentialIngress:async()=>({credentialBytes:await readWave4DevelopmentCredential()}),
        transportTimeoutMs:120000,
        observeLocalDecisionFailure:({error})=>console.error('Local',error.code,error.message?.slice(0,250),error.stack?.split('\n')[1]),
        onPromptArtifact:async a=>{console.log('Dispatching',rev,a.receipt?.stage??a.stage??'seat decision');await fs.writeFile(path.join(live,a.promptArtifactHash+'.prompt.json'),JSON.stringify(a));},
        spatialQueryPort:queryWithEvidence});
      result=await stack.decisionPort.decide(input);
    }finally{await stack?.close();}
    const final=record(sqlite).decisions[c.choiceKey],next=final.completedDecision;
    assert.ok(Object.keys(final.attempts||{}).length<=limit+priorKeys.size);
    const logs=Object.values(final.attempts||{}).filter(a=>!priorKeys.has(a.attemptKey));
    const sent=[];
    for(const a of logs.filter(a=>a.promptArtifactHash)){
      const p=await read(path.join(live,a.promptArtifactHash+'.prompt.json'));
      sent.push({stage:a.stage,status:a.status,reportedModel:a.reportedModel,
        sawOpportunity:p.nodes.some(n=>n.nodeId==='movement-opportunity'&&n.content.status==='verified_options'),
        planning:a.safeOutput?.providerTurn?.toolCalls?.find(t=>t.name==='submit_planning')?.arguments?.recommendedCandidateId});
    }
    let confirmed=false;
    if(next?.proposal.kind==='parameterized'){
      const proposal=next.proposal,d=exact.parameterDomains.find(x=>x.domainId===proposal.domainId);
      const made=rt.instantiate(state,d,proposal.parameters,{matchBinding:binding});
      const receipt=final.queryReceipts.filter(q=>q.queryKind==='instantiate_parameterized_action'&&q.status==='exact'
        &&q.result?.domainId===proposal.domainId&&q.authority?.stateHash===cp.stateHash).at(-1);
      confirmed=!!made.action&&receipt?.result?.actionHash===hash(made.action);
    }
    else if(next)confirmed=input.spatialActionSpace.finiteActions.some(x=>x.candidateId===next.candidateId);
    const row={revision:rev,seat,oldType:selected.action.actionType,oldUnit:selected.action.pieceId,
      opportunity:final.movementOpportunity,status:final.status,verdict:result?.reason??result?.ok,
      finalCandidate:next?.candidateId,finalType:final.actionIndex.find(x=>x.id===next?.candidateId)?.action.actionType,
      finalUnit:final.actionIndex.find(x=>x.id===next?.candidateId)?.action.pieceId,reason:next?.selectedReason,
      comparison:next?.formationSelection?.movementComparison,confirmed,provider:sent,policy:MOVEMENT_OPPORTUNITY_VERSION,
      originalEvidenceRefs:[...originalRefs].filter(Boolean),
      lastCorrection:final.semanticCorrectionFeedbackHistory?.at(-1)?.correction,sourceUnchanged:head()===initialHead};
    if(retainedMenuAttempt)row.reusedFirstModelOutputHash=retainedMenuAttempt.outputHash;
    if(failedSource)row.terrainRepair=final.relationshipTerrainRetry;
    await put(path.join(live,'result.json'),row);
    if(!confirmed||row.verdict!==true||!row.sourceUnchanged)failedCases.push({rev,status:row.status,verdict:row.verdict});
    try{await auditOpportunities();}catch(error){failedCases.push({rev,audit:error.message});await put(path.join(live,'geometry-audit-error.json'),{revision:rev,code:error.code??error.name,message:error.message});console.error('Independent audit needs review',rev,error.message);}
    console.log('Model',rev,row.status,row.verdict,row.finalType,row.finalUnit,'native',confirmed,'calls',logs.length);
  }
  assert.equal(head(),initialHead);
  assert.deepEqual(failedCases,[],'All selected signed positions must reach a checked conclusion.');
}finally{release.close();db.close();}
