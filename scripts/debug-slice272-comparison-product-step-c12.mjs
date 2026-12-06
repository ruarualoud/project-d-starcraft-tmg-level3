// Continue only the uncompleted comparison from the saved r4 engineering chain.
// No Provider or live-room calls. The exact saved private laboratory root and
// production Rules ports own measurements; pause before Provider dispatch unless
// an explicit offline reply matches the actual schema. Never fake capabilities.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {verifyOfficialStandardRoomInitialStateAuthorityV1} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createPregameSceneLaboratoryV1,PREGAME_LAB_RECEIPT_METHODS_V1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createPregameMapEvidencePortV1} from '../packages/roster-strategist/pregame-map-evidence-port-v1.mjs';
import {projectRosterParticipantSourceV2} from '../packages/roster-strategist/roster-participant-configuration-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-final-review-continuity-c12-7xsCMQ');
const original=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const out=process.argv[2]?path.resolve(process.argv[2]):await fs.mkdtemp(path.join(root,'build/slice272-comparison-product-step-c12-'));
assert.ok(out.startsWith(path.join(root,'build/slice272-comparison-product-step-c12-')));
const load=async(dir,name)=>JSON.parse(gunzipSync(await fs.readFile(path.join(dir,name+'.json.gz'))));
let state=await load(process.argv[2]?out:source,'isolated-checkpoint'),stop=false;
const memory=new Map(await load(process.argv[2]?out:source,'new-artifacts'));
const byteHash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
// The production store addresses raw JSON bytes, not canonical contracts. Keep
// prior offline addresses readable but do not give identical production data a
// second address when the real ports republish it during a cold resume.
const retainedBytes=new Map([...memory].map(([ref,value])=>[byteHash(value),ref]));
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(path.join(original,'artifacts',ref+'.json'),'utf8'));
const store={load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);},get,
  put:async value=>{const bytesRef=byteHash(value);
    // Prefer the exact production address if it already exists there.
    try{const previous=await fs.readFile(path.join(original,'artifacts',bytesRef+'.json'),'utf8');
      assert.equal(previous,JSON.stringify(value));return bytesRef;
    }catch(error){if(error.code!=='ENOENT')throw error;}
    const ref=retainedBytes.get(bytesRef)??bytesRef;memory.set(ref,structuredClone(value));retainedBytes.set(bytesRef,ref);return ref;}};
const report=process.argv[2]?JSON.parse(await fs.readFile(path.join(out,'result.json'),'utf8')):
  {source,providerCalls:0,nativeCalls:0,productionWrites:0,trainingTruth:false,steps:[],injectedReplies:0};
let step=report.steps.length+1,log={step,startEvent:state.events.at(-1).sequence,status:'started'};
report.steps.push(log);report.status='running';
const interactive=process.argv[3]==='--interactive';
const acceptOnly=process.argv[3]==='--accept';
const lines=interactive?createInterface({input:process.stdin,crlfDelay:Infinity}):null;
const commands=lines?.[Symbol.asyncIterator]();
let reply=process.argv[3]&&!interactive&&!acceptOnly?JSON.parse(await fs.readFile(path.resolve(process.argv[3]),'utf8')):null;
let prepared=null;
const save=async()=>{
  await fs.writeFile(path.join(out,'isolated-checkpoint.json.gz'),gzipSync(JSON.stringify(state)));
  await fs.writeFile(path.join(out,'new-artifacts.json.gz'),gzipSync(JSON.stringify([...memory])));
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
};
const baseline=await get(state.draftRef);
console.log(JSON.stringify({out,step,sourceEvent:log.startEvent,mode:reply?'offline_reply':'prepare_only'}));
try{
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:path.resolve(root,'../..')});
  const bundle=createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset});
  const builderPort=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:bundle});
  const pinFile=path.join(original,'../../laboratory-sources/af0b117b8c2659d9a2113971e7d98fd39a7d1c1f4f7ba67a911c67c4e2bbba72.json.gz');
  const pinned=JSON.parse(gunzipSync(await fs.readFile(pinFile))),authority=pinned.authority;
  verifyOfficialStandardRoomInitialStateAuthorityV1(authority);
  assert.equal(hash(authority.state),state.scope.source,'Private laboratory must use the exact saved source');
  assert.equal(pinned.scope.datasetHash,fixture.dataset.datasetHash);
  const rulesRuntime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(authority.state)})});
  const core=createPregameSceneLaboratoryV1({laboratoryId:'ticket27-s271-roster-workspace-lab',sourceState:authority.state,
    sourceRoomRef:{roomId:pinned.scope.construction.roomId,stateRevision:0},rulesRuntime,armyBuilderPort:builderPort,matchBinding:authority.matchBinding});
  const mapPort=createPregameMapEvidencePortV1({sourceState:authority.state});
  const participant=({base}={})=>projectRosterParticipantSourceV2({candidateInput:baseline.candidateInput,
    referenceArmyRecipes:pinned.scope.construction.recipes,ownSide:baseline.candidateInput.sideKey,
    upgradeProfiles:bundle.purchasableUpgradeProfiles,snapshot:core.captureComparisonSnapshot({base})});
  const laboratory={...core,readParticipantConfigurations:participant,
    describeQueryContext(query={}){const context=core.describeQueryContext(query);return {...context,
      participantSource:participant({base:{kind:'branch',branchStateHash:context.baseStateHash}})};},
    describeMapQueries:mapPort.describeMapQueries,
    ...Object.fromEntries(['summarizeMap','deploymentGeometry','routeToObjective','compareObjectiveAccess','evaluateRosterRoute'].map(name=>[name,mapPort[name]])),
    ...Object.fromEntries(PREGAME_LAB_RECEIPT_METHODS_V1.map(name=>[name,(...args)=>{
      log.laboratoryOperations??=[];log.laboratoryOperations.push(name);
      // A laboratory request may perform several internal Native operations.
      // Do not continue publishing an invented exact zero once one is issued.
      report.nativeCalls=null;return core[name](...args);
    }]))};
  assert.equal(core.labDescriptor().rulesRuntimeHash,state.scope.rules);
  log.laboratory={sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules,pinFile:path.relative(root,pinFile),realProductionPorts:true};
  const app=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'offline-comparison-product-step-c12',shouldStopReadQuery:()=>stop,
    onRequest:async request=>{
      prepared=request;log.requestRef=hash(request);log.workId=request.roleCommunication.workId;log.role=request.roundKind;
      log.requestFile=`step-${step}-request.json.gz`;
      await fs.writeFile(path.join(out,log.requestFile),gzipSync(JSON.stringify(request)));
      const checked=reply?validate(request.responseFormat.schema,reply):null;
      if(!reply||!checked.ok){stop=true;log.status=reply?'fixture_schema_rejected_before_dispatch':'request_prepared';
        if(checked)log.fixtureIssues=checked.issues;}
    },
    deliberation:{async deliberate(request){
      assert.ok(reply&&!stop);assert.equal(request.contextHash,prepared.contextHash);
      report.injectedReplies++;stop=true;
      const value={output:reply,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
        contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(reply)}};
      log.replyFile=`step-${step}-reply.json.gz`;
      await fs.writeFile(path.join(out,log.replyFile),gzipSync(JSON.stringify(value)));
      log.status='offline_reply_returned';return value;
    }},
    builderPort,laboratory,
    createDraftContext(draft){assert.deepEqual(draft.candidateInput,baseline.candidateInput,'This isolated checkpoint supports Plan-only revisions; roster changes require a new official source');
      return {laboratory,scope:{...state.scope,plan:draft.plan.planHash}};}});
  // Keep the same product Run between explicit debug commands. Each boundary
  // remains saved; do not repeat cold source restoration for every next reply.
  const laboratoryIdentity=log.laboratory;
  if(acceptOnly){
    // Continue the SAME saved product workflow at its remaining delivery edge.
    // No invented acceptance/review or replay of completed role/tool work.
    const started=Date.now(),draft=await app.currentDraft();
    const directory=path.join(out,'offline-product-delivery'),id='offline-comparison-c12';
    const folder=path.join(directory,id);await fs.mkdir(folder,{recursive:true});
    const metadata={schema:'roster_decision_product_job_v1',workflowId:id,status:'paused',failure:null,
      seed:{setup:{sideKey:draft.candidateInput.sideKey},mode:draft.mode,
        candidateInput:draft.candidateInput,provenance:draft.provenance},
      createdAt:new Date().toISOString(),progress:{draftRevision:draft.revision},
      verificationMode:'offline_injection',formalProduction:false};
    try{await fs.writeFile(path.join(folder,'journey.json'),JSON.stringify(metadata,null,2)+'\n',{flag:'wx'});}
    catch(error){if(error.code!=='EEXIST')throw error;
      const saved=JSON.parse(await fs.readFile(path.join(folder,'journey.json'),'utf8'));
      assert.equal(saved.verificationMode,'offline_injection');assert.equal(saved.workflowId,id);
      assert.deepEqual(saved.seed.candidateInput,draft.candidateInput);}
    const journey=await createRosterDecisionProductJourneyV1({directory,openWorkflow:async()=>app,
      prepareSeed:async()=>assert.fail('Delivery must not initialize or regenerate'),liveAvailable:()=>false});
    try{
      const accepted=await journey.accept(id,{expectedRevision:draft.revision});
      assert.equal(accepted.workflow.status,'accepted');
      assert.deepEqual(accepted.acceptance.candidateInput,draft.candidateInput);
      assert.equal(accepted.acceptance.sessionReceipt.draftPlanHash,draft.plan.planHash);
      const saved=await journey.readAccepted(id);assert.deepEqual(saved,accepted.acceptance);
      log.delivery={directory:path.relative(out,directory),workflowId:id,status:accepted.workflow.status,
        draftRevision:draft.revision,planHash:saved.plan.planHash,receiptHash:saved.sessionReceipt.receiptHash,
        formalProduction:false,trainingTruth:false,strategyImprovementProven:false,
        originalDraftRewritten:false};
      log.status='offline_product_accepted';
    }catch(error){log.finalAssessment=await app.finalAssessment();throw error;}
    finally{await journey.close();}
    const current=await app.inspect(),cycle=await assessRosterProductHypothesisCycleV1({state:current,
      draft:await app.currentDraft(),readArtifact:app.readArtifact});
    log.endEvent=current.events.at(-1).sequence;
    log.cycle={id:cycle.id,status:cycle.status,comparisonStatus:cycle.comparisonStatus,
      ownerReturned:cycle.ownerReturned,comparisonResolved:cycle.comparisonResolved};
    log.active=current.work.filter(w=>!['evidence_ready','superseded','returned_to_owner'].includes(w.status))
      .map(w=>({id:w.id,status:w.status,failure:w.failure??null}));
    log.sourceUnchanged=hash(authority.state)===state.scope.source;
    log.stepMilliseconds=Date.now()-started;report.status=log.status;
  }else while(true){
  const stepStarted=Date.now();
  log.laboratory=laboratoryIdentity;
  let draft=await get(state.draftRef),cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get});
  log.progress=await progressRosterProductComparisonV1({run:app,state,draft,cycle,allowDecision:true});
  log.advance=await app.advance({concurrency:1}).then(value=>({ran:value.ran,pausedBeforeDispatch:value.pausedBeforeDispatch}));
  draft=await get(state.draftRef);cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get});
  log.endEvent=state.events.at(-1).sequence;log.cycle={id:cycle.id,status:cycle.status,comparisonStatus:cycle.comparisonStatus,
    ownerReturned:cycle.ownerReturned,comparisonResolved:cycle.comparisonResolved};
  log.active=state.work.filter(w=>!['evidence_ready','superseded','returned_to_owner'].includes(w.status))
    .map(w=>({id:w.id,status:w.status,failure:w.failure??null}));
  if(log.status==='offline_reply_returned'){
    const applied=state.work.find(work=>work.id===log.workId);
    log.returnedWork={status:applied.status,resultRef:applied.resultRef??null,failure:applied.failure??null};
    if(applied.failure)log.status='offline_reply_rejected_by_product';
  }
  log.sourceUnchanged=hash(authority.state)===state.scope.source;
  log.stepMilliseconds=Date.now()-stepStarted;
  report.status=log.status==='started'?'no_request_dispatched':log.status;
  await save();
  console.log(JSON.stringify({stage:'step_complete',out,step,status:report.status,event:log.endEvent,
    workId:log.workId??null,returnedWork:log.returnedWork??null,interactive,stepMilliseconds:log.stepMilliseconds}));
  if(!interactive||log.status==='offline_reply_rejected_by_product'||log.status==='fixture_schema_rejected_before_dispatch')break;
  const command=await commands.next();
  if(command.done)break;
  const next=JSON.parse(command.value);
  if(next.stop===true)break;
  const file=next.replyFile?path.resolve(next.replyFile):null;
  if(file)assert.ok(file.startsWith(out+path.sep),'Offline replies must belong to this isolated proof');
  reply=file?JSON.parse(await fs.readFile(file,'utf8')):null;
  stop=false;prepared=null;step=report.steps.length+1;
  log={step,startEvent:state.events.at(-1).sequence,status:'started'};
  report.steps.push(log);report.status='running';
  }
}catch(error){log.status='failed';log.error={code:error.code,message:error.message,stack:error.stack?.split('\n').slice(0,6)};report.status='failed';process.exitCode=1;}
lines?.close();
await save();console.log(JSON.stringify({out,...log,providerCalls:report.providerCalls,nativeCalls:report.nativeCalls,productionWrites:report.productionWrites}));
