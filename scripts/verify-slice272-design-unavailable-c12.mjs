// Reproduce the actual design prompt/finish contradiction with injected replies.
// These are CONTROL fixtures, not model decisions, observations or paid receipts.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {ROSTER_WORKFLOW_COMPARISON_DESIGN_CONTRACT_V1,createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {rosterComparisonRedesignContractV1,resolveRosterComparisonDesignRequestV1,projectRosterComparisonDesignHandoffV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const base=root+'/build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(base+'/workflow.json','utf8'),original=JSON.parse(bytes),memory=new Map();
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(base+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;};
const prior=original.work.findLast(w=>w.strategyComparisonDesignCycleId&&w.resultRef);
const paid=await get(prior.operationState.calls.at(-1).requestRef);
const assignment=await get(prior.inputRef);assignment.inputs=copy(paid.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs);
const source=assignment.evidenceDirectory.find(e=>e.id===assignment.inputs.originalTeach.evidenceId);
assert.ok(source,'use an actual delivered source, not a fabricated evidence identity');
const sourceNumber=assignment.evidenceDirectory.indexOf(source)+1;
const returned={disposition:'capability_gap',decisionQuestion:'Does slowing this enemy improve the specific charge-prevention choice?',
  attemptedHypothesis:'Speed reduction changes charge success in the chosen local scene.',
  obstacle:'The proposed scenario measurement cannot produce charge success or IMPACT loss. This injected return asserts no game outcome.',
  requiredChange:'Owner must select a genuinely relevant supported comparison or request the missing deterministic measurement.',
  evidenceNumbers:[sourceNumber]};
const output={action:'finish',publicReason:'Injected honest design return; no experiment can be authorized by this reply.',
  reads:[],catalogueQueries:[],proposals:[],comparisonDesignReturn:returned};
const out=await fs.mkdtemp(root+'/build/slice272-design-unavailable-c12-'),report={checks:[],providerCalls:0,injectedReplies:0,nativeCalls:0,productionWrites:0};
try{
  const checked=validate(ROSTER_WORKFLOW_COMPARISON_DESIGN_CONTRACT_V1.providerSchema,output);
  assert.equal(checked.ok,true,'prompt permits missing-capability return but actual finish contract forbids it: '+JSON.stringify(checked.issues));
  let state=copy(original),operation=null;
  state.work=state.work.filter(w=>!w.strategyComparisonDesignCycleId&&!w.strategyComparisonDesignReviewCycleId&&!w.strategyComparisonCycleId);
  const work={...copy(prior),status:'ready',resultRef:null,operationState:{}};state.work.push(work);
  const control={get operationState(){return copy(operation);},checkpointOperation:async v=>{operation=copy(v);},
    readEvidence:async()=>{throw Error('unexpected read; fixture source is already delivered');},
    publishContext:async(value,metadata={})=>{const artifactRef=await put(value),id='injected-context:'+artifactRef;
      let index=assignment.evidenceDirectory.findIndex(e=>e.id===id);
      if(index<0){index=assignment.evidenceDirectory.length;assignment.evidenceDirectory.push({id,artifactRef,title:metadata.title??'Injected context',
        kind:metadata.kind??'interpretation',validity:'current',bindings:copy(assignment.scope),conditions:[],availability:'available',readPaths:[]});}
      return {...assignment.evidenceDirectory[index],evidenceNumber:index+1,...(metadata.includeDirectory?{evidenceDirectory:copy(assignment.evidenceDirectory)}:{})};}};
  const execute=createRosterWorkflowReadRoleExecutorV1({store:{get,put,load:async()=>copy(state)},sessionId:paid.sessionId,
    deliberation:{deliberate:async request=>{report.injectedReplies++;return {output:copy(output),receipt:{
      contextHash:request.contextHash,roundKind:request.roundKind,roundIndex:request.roundIndex,sessionId:request.sessionId,
      outputHash:hash(output),outputContractRef:request.responseFormat.outputContractRef,usage:{inputTokens:0,outputTokens:0,totalTokens:0}}};}}});
  const result=await execute(assignment,control);
  assert.equal(result.continuation,undefined,JSON.stringify(result.value));
  assert.equal(result.value.comparisonDesignReturn.report.disposition,'capability_gap');
  assert.equal(result.value.comparisonDesignReturn.experimentAuthorized,false);
  assert.equal(result.value.comparisonDesignReturn.strategyImprovementProven,false);
  assert.deepEqual(result.value.proposals,[]);
  work.resultRef=await put(result);work.status='evidence_ready';work.operationState=copy(operation);
  state.evidence=state.evidence.filter(e=>e.id!=='role:'+work.id);
  state.evidence.push({id:'role:'+work.id,artifactRef:work.resultRef,kind:'proposal',bindings:copy(work.bindings),validity:'current',title:'Injected design return',conditions:[]});
  report.checks.push('actual read-role accepts typed return, persists sources, produces no design or experiment authorization');
  const draft=await get(state.draftRef),cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get});
  assert.equal(cycle.comparisonDesignReturn?.report.disposition,'capability_gap');
  assert.equal(cycle.comparisonPurposeReady,false);assert.equal(cycle.comparisonResolved,false);assert.equal(cycle.strategyImprovementProven,false);
  const calls=[],run={readArtifact:get,requestDecision:async job=>{calls.push(job);state.work.push({...job,status:'ready',role:'roster_workflow_strategy_decision'});},
    requestExperiment:async()=>{throw Error('unavailable design MUST NOT execute');},requestStrategicComparisonDesignReview:async()=>{throw Error('not a proposed experiment');}};
  await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:false});assert.equal(calls.length,0);
  await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});assert.equal(calls.length,1);
  await progressRosterProductComparisonV1({run,state,draft,cycle:await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get}),allowDecision:true});
  assert.equal(calls.length,1,'cold progress cannot keep scheduling the same return');
  assert.equal(calls[0].inputs.comparisonDesignReturn.id,'role:'+work.id);
  report.checks.push('production cycle hands off once at writer boundary; cold progress preserves unresolved comparison and never executes Native');
  const contract=rosterComparisonRedesignContractV1({role:'roster_workflow_strategy_decision',inputs:{strategicHypothesisChallenge:{value:{comparisonMemory:{
    cycleId:cycle.id,status:cycle.status,comparisonResolved:false,design:{workId:work.id,resultRef:work.resultRef,revision:cycle.comparisonDesignRevision}}}}}});
  assert.ok(contract);
  const decision={disposition:'retain',mutation:null,strategicChanges:[],nextInvestigation:null,workflowBlocker:null,comparisonClosureRequest:null,
    evidenceNumbers:[1],comparisonDesignRequest:{reason:'Explicit injected owner choice after reading return',proposedChange:'Test a different meaningful observable',decisionToEnable:'Same choice with a valid metric',evidenceNumbers:[1]}};
  const owner=state.work.find(w=>w.id===calls[0].id);owner.draftRevision=state.draftRevision;owner.bindings=copy(state.scope);owner.status='evidence_ready';
  const replyRef=await put({injected:true,decision}),requestRef=await put({promptNodes:[contract,{kind:'workflow_role_assignment',workId:owner.id,scope:state.scope,
    inputs:{wholeDraft:{value:draft}}}]});
  owner.operationState={calls:[{requestRef,replyRef}]};owner.resultRef=await put({value:{decisions:[decision],originalReplyRef:replyRef,
    comparisonDesignHandoff:projectRosterComparisonDesignHandoffV1({contract,decision,replyRef})}});
  owner.draftOutcomeRef=await put({applied:false,status:'retain',acceptanceGranted:false});
  const redesign=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:get});
  assert.equal(redesign?.authorWorkId,owner.id,'explicit owner redesign must also work when prior result contains no purpose');
  assert.equal(redesign.designRevision,cycle.comparisonDesignRevision+1);
  const busy=copy(state);busy.work.push({id:'inflight',status:'running'});
  assert.equal(await resolveRosterComparisonDesignRequestV1({state:busy,cycle,readArtifact:get}),null);
  report.checks.push('explicit owner request can replace returned design; pending writer still prevents rescheduling; no counter reset');
  assert.equal(await fs.readFile(base+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
