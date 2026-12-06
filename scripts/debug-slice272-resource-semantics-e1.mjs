// Concrete B r8 defect: native granted Support2 was interpreted as a purchase
// requirement. This gate proves directional facts reach both product roles;
// it does not claim that an injected/captured turn proves model comprehension.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectArmyBuilderResourceOptionsV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {assessRosterWorkflowReadinessV1,createRosterWorkflowReviewAssignmentsV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv';
const out=await fs.mkdtemp(root+'build/slice272-resource-semantics-e1-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,
  gateScope:'source_projection_and_actual_role_request_only',modelComprehensionProven:false,liveReleaseGranted:false};
const get=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const bytes=await fs.readFile(dir+'/workflow.json','utf8');
try{
  const saved=JSON.parse(bytes),failed=await get('b8cbd489f22ec5d8a0f961fbcf7884358fb8c54e29595839fa9d28882c8b8261');
  assert(JSON.stringify(failed.value).includes('需Support槽2'),'retain the actual semantic counterexample');
  const menuEntry=saved.evidence.find(e=>e.id==='product:builder-menu'),menu=await get(menuEntry.artifactRef);
  const draft=await get(saved.draftRef),verdict=await get(draft.builderVerdictRef);
  const source={id:menuEntry.id,artifactRef:menuEntry.artifactRef};
  const args={menu,candidateInput:draft.candidateInput,amounts:{limit:200,spent:150,unspent:50},menuSource:source};
  const options=projectArmyBuilderResourceOptionsV1(args);
  const index=menu.tacticalCandidates.findIndex(c=>c.recordKey==='tactical_cards:academy');
  const actual=menu.tacticalCandidates[index];
  assert.equal(actual.armySlotsAdded.Support,2);
  const checkFacts=options=>{
    const academy=options.unselectedWithinGasBudget.find(c=>c.recordKey==='tactical_cards:academy');
    assert.deepEqual(academy.slotCapacityGranted,actual.armySlotsAdded,
      'The product summary drops Native granted capacity; a raw slots read can be reinterpreted as a requirement');
    assert.deepEqual(academy.factSources.slotCapacityGranted,{...source,pointer:`/tacticalCandidates/${index}/armySlotsAdded`});
    assert.deepEqual(academy.purchaseCost,{amount:35,unit:'vespene_gas'});
    assert.equal(academy.factCoverage.abilityUseCost,'not_provided_by_menu');
    assert.equal(academy.factCoverage.purchaseRequirements,'requires_candidate_audit');
    assert.equal(options.legalityApproved,false);assert.equal(options.strategyRanked,false);
  };
  checkFacts(options);
  report.checks.push('Actual Academy35 / granted Support2 retains exact native menu fields, source pointer and capability boundaries');
  const old=saved.work.find(w=>w.id==='resource-source-c30:B:r7');
  const author=await get(old.inputRef);
  const authorDraftEntry=saved.evidence.find(e=>e.id===author.inputs.draft.evidenceId);
  assert(authorDraftEntry,'actual r7 author draft must remain addressable');
  const authorState={...saved,scope:author.scope,draftRevision:old.draftRevision,
    draftRef:authorDraftEntry.artifactRef,work:[old]};
  const reviewState={...saved,work:[]};
  const readiness=assessRosterWorkflowReadinessV1({draft,verdict,state:reviewState});
  const reviewJob=createRosterWorkflowReviewAssignmentsV1({state:reviewState,readiness}).find(w=>w.reviewDomain==='component_choices');
  reviewState.work=[reviewJob];
  const reviewer={workId:reviewJob.id,role:reviewJob.role,scope:reviewJob.bindings,inputs:structuredClone(reviewJob.inputs),
    evidenceDirectory:saved.evidence.map((e,i)=>({...e,number:i+1,validity:'current',access:'available_unread'}))};
  for(const [label,assignment,state] of [['author',author,authorState],['reviewer',reviewer,reviewState]]){
    const memory=new Map();let request;
    const store={load:async()=>state,get:async ref=>memory.has(ref)?memory.get(ref):get(ref),
      put:async value=>{const ref='e1-memory-'+memory.size;memory.set(ref,structuredClone(value));return ref;}};
    const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'e1-'+label,
      deliberation:{deliberate(){assert.fail('Live Provider is prohibited in this engineering gate');}},
      onRequest:async value=>{request=value;throw Error('E1_CAPTURED_BEFORE_PROVIDER');}});
    await assert.rejects(()=>execute(assignment,{checkpointOperation:async()=>{},
      readEvidence:async()=>{throw Error('UNEXPECTED_IMPLICIT_READ');}}),/E1_CAPTURED_BEFORE_PROVIDER/);
    const delivered=request.promptNodes.find(n=>n.kind==='builder_unselected_card_budget_facts');
    assert(delivered,label+' must use the shared fact producer');checkFacts(delivered);
    await fs.writeFile(out+'/'+label+'-fact-delivery.json',JSON.stringify({role:assignment.role,workId:assignment.workId,facts:delivered},null,2));
    report.checks.push(label+': actual product role request contains the same native directional facts');
  }
  // Concrete missing-field variant: absent source capacity must never become 0.
  const missing=structuredClone(menu);delete missing.tacticalCandidates[index].armySlotsAdded;
  const absent=projectArmyBuilderResourceOptionsV1({...args,menu:missing}).unselectedWithinGasBudget.find(c=>c.recordKey==='tactical_cards:academy');
  assert.equal(absent.slotCapacityGranted,null);assert.equal(absent.factCoverage.slotCapacity,'missing_source_field');
  assert.equal(absent.factSources.slotCapacityGranted,null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('Missing grant stays unknown, not zero; saved workflow unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
