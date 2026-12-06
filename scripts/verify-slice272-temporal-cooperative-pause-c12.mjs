// Reproduce the live product's stop flag not reaching its long read-only search.
// Actual Journey + tool executor + temporal evaluator; injected Native ports.
// No Provider, real Rules calls, existing workflow writes or accepted Plan.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {evaluateSingleUnitTemporal} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
import {isReusableRosterQueryReceiptV1} from '../packages/roster-strategist/roster-experiment-progress-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const out=await fs.mkdtemp(path.join(root,'build/slice272-temporal-cooperative-pause-c12-'));
const source='a'.repeat(64),rules='b'.repeat(64),scope={source,rules,army:'c'.repeat(64),map:'d'.repeat(64),plan:'e'.repeat(64)};
const query={seatKey:'player1',unitId:'u',markerId:'m',start:{kind:'current_snapshot'},throughRound:2,
  maximumStates:20,maximumUnitActionsPerPath:3,phaseFirstActorSideKey:'player1',
  opponentAssumption:'no_actions_except_legal_pass_and_phase_choices',
  formationIntent:{preferredAnchor:{xMilliInches:1000,yMilliInches:1000},maximumOptions:1}};
const report={status:'running',providerCalls:0,nativeCalls:0,productionWrites:0,injectedNativePorts:true,checks:[]};
let journey,receipt,operation={},calls=[],enter,release;
const reached=new Promise(resolve=>{enter=resolve;}),resume=new Promise(resolve=>{release=resolve;});
const key=base=>base?.branchStateHash??source;
const wrap=(id,kind,result)=>({sourceStateHash:source,baseStateHash:id,seatKey:'player1',queryKind:kind,
  queryReceipt:{ok:true,status:'exact',queryKind:kind,authority:{stateHash:id,seatKey:'player1'},result}});
const ports={
  inspect:async(base,seatKey)=>{const id=key(base);return {baseStateHash:id,sourceStateHash:source,round:1,phase:'movement',
    availableUnits:[{unitId:'u',sideKey:'player1',onTable:true}],board:{missionMarkers:[{id:'m'}]},
    actionSpace:{finiteActions:[],parameterDomains:id!=='goal'&&seatKey==='player1'
      ?[{domainId:'move-'+id,actionType:'move',pieceId:'u',sideKey:'player1'}]:[]}};},
  control:async base=>{const id=key(base);return wrap(id,'mission_marker_control',{allCompetingUnitsIncluded:true,
    markerResults:[{markerId:'m',nextControlSideKey:id==='goal'?'player1':null,
      contestingUnitsBySide:{player1:id==='goal'?[{unitId:'u'}]:[],player2:[]}}]});},
  formations:async(base,side,domain)=>wrap(key(base),'space.solve_formation',{formationOptions:[{
    domainId:domain.domainId,rulesAuthority:true,completeFormationPlacementChecked:true,canonicalParameters:{},actionHash:'option'}]}),
  apply:async(base,selected)=>{const from=key(base),to=from===source?'middle':'goal';calls.push({from,to});
    if(calls.length===1){enter();await resume;}
    return {base:{kind:'branch',branchStateHash:to},stateHash:to,round:1,phase:'movement',nativeAction:{actionType:'move'},nativeEvents:[]};},
};
const state={schema:'roster_decision_workflow_v1',scope,draftRevision:1,draftRef:'f'.repeat(64),
  work:[],evidence:[{id:'product:builder-menu'}],events:[]};
const draft={revision:1,mode:'editable',plan:null,candidateInput:{units:[],mineralBudget:2000,scaleId:'Standard'}};
const artifacts=new Map();
const store={load:async()=>structuredClone(state),get:async ref=>structuredClone(artifacts.get(ref)),
  put:async value=>{const ref=hash(value);artifacts.set(ref,structuredClone(value));return ref;}};
try{
  journey=await createRosterDecisionProductJourneyV1({directory:path.join(out,'journeys'),liveAvailable:()=>true,
    prepareSeed:async()=>({mode:'editable',setup:{factionRecordKey:'test',opponentFactionRecordKey:'test'},candidateInput:draft.candidateInput}),
    openWorkflow:async options=>{
      const lab={labDescriptor:()=>({sourceStateHash:source,rulesRuntimeHash:rules}),
        querySingleUnitTemporal:async(args,control)=>{
          const result=await evaluateSingleUnitTemporal({query:args,ports,shouldStop:control?.shouldStop});
          return {...result,sourceStateHash:source,rulesRuntimeHash:rules};
        }};
      const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:lab,store,shouldStopReadQuery:options.shouldStopReadQuery});
      return {inspect:async()=>structuredClone(state),currentDraft:async()=>structuredClone(draft),initializeDraft:async()=>{},
        prepareStrategyResources:async()=>{},prepareContext:async()=>{},
        readiness:async()=>({activeWork:['test-read'],mechanicalReady:false,mechanicalBlockers:[]}),
        reconsiderParticipantConfiguration:async()=>({scheduled:[]}),readArtifact:store.get,
        finalAssessment:async()=>({readyForRelease:false,stoppedReviewDomains:[]}),
        advance:async()=>{
          const result=await executor.execute({workId:'pause-query',scope,inputs:{request:{value:{
            operation:'bounded_unit_temporal',args:query,bindings:[],guards:[]}}}},
            {operationState:operation,checkpointOperation:async value=>{operation=structuredClone(value);}});
          receipt=result.value.receipt;report.returnedResult=result;
          return {state:structuredClone(state),ran:['pause-query']};
        }};
    }});
  const created=await journey.create({});await journey.start(created.workflowId);await reached;
  await journey.pause(created.workflowId);release();await journey.close();
  report.calls=calls;report.receipt=receipt;report.operation=operation;
  assert.equal(calls.length,1,'Pause must reach the read search before its next Native transition');
  assert.equal(receipt.outcome,'search_interrupted');
  assert.equal(receipt.resultStatus,'unknown');
  assert.equal(receipt.nativeTransitions.length,1,'Keep completed actual transitions');
  assert.ok(receipt.observations.length,'Keep completed observations');
  assert.equal(receipt.search.negativeReachabilityProven,false);
  assert.equal(receipt.randomness.conditionalWitnessPolicyComplete,false);
  assert.equal(receipt.randomness.overallArrivalProbability,null);
  assert.equal(isReusableRosterQueryReceiptV1('bounded_unit_temporal',receipt),false,'Interrupted evidence is not a completed cached search');
  assert.equal(operation.pending,null,'Persist partial receipt before leaving the product operation');
  assert.ok(operation.completedRef);
  assert.equal((await journey.read(created.workflowId)).status,'paused');
  report.checks.push('Product pause -> actual tool executor -> temporal search stops after current Native boundary',
    'Partial evidence is persisted as unresolved, never unreachable, accepted or a strategy result');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
finally{release();if(journey)await journey.close();}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({out,status:report.status,error:report.error,checks:report.checks,calls}));
