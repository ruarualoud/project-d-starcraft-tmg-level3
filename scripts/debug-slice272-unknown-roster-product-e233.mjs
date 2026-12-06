import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const root=process.cwd(),out=process.argv[2],report={checks:[],modelCalls:0,status:'running'};
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
let product,request;
try {
 const config=await read(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
 const recipes=structuredClone(OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1);
 recipes.player2.units.forEach((u,i)=>u.unitInstanceId='hidden-roster-canary-'+i);
 const input={root,fixtureRoot:config.fixtureRoot,dataDirectory:out+'/workspace',mapConfiguration:await read(config.mapConfigurationFile),referenceArmyRecipes:recipes,
  deliberationFactory:{availability:()=>({available:true,modelVersion:'injected-engineering',paidProvider:false}),createForRun:async()=>({deliberate:async value=>{request=value;await fs.writeFile(out+'/first-request.json',JSON.stringify(value,null,2));throw new RosterWorkflowDispatchPause('unknown_roster_engineering_boundary');}})}};
 product=await createRosterPlanningProductModuleV1(input);
 const http=async(method,suffix,body)=>{const r=await product.handle({method,pathname:prefix+suffix,...(body?{body}:{})});assert.equal(r.response?.ok,true,JSON.stringify(r));return r.response;};
 const setup={sideKey:'player1',factionRecordKey:'tactical_cards:terran_armed_forces',opponentFactionRecordKey:'tactical_cards:kerrigan_s_swarm',engagementScale:'Standard',mineralBudget:2000,opponentInformationBoundary:'unknown_roster'};
 const created=await http('POST','/workflows',{mode:'editable',setup});report.workflowId=created.workflow.workflowId;
 assert.equal(created.workflow.draft.candidateInput.units.length,0);
 await http('POST','/workflows/'+report.workflowId+'/run');
 const started=Date.now();while(!request&&Date.now()-started<90000){await new Promise(r=>setTimeout(r,250));const w=await http('GET','/workflows/'+report.workflowId);if(!w.workflow.running)throw Error('NO_INITIAL_REQUEST:'+JSON.stringify(w.workflow.lastFailure??w.workflow.status));}
 assert(request,'product must reach actual initial model request');await product.closeDecisionWorkflows();
 const text=JSON.stringify(request);assert(!text.includes('hidden-roster-canary-'),'unknown roster leaked actual enemy selections to initial request');
 report.checks.push('HTTP empty roster creation reaches initial role without actual enemy selections');
 const state=await read(out+'/workspace/decision-workflows/'+report.workflowId+'/workflow.json');
 const artifactNames=await fs.readdir(out+'/workspace/decision-workflows/'+report.workflowId+'/artifacts');
 for(const name of artifactNames){const body=await fs.readFile(out+'/workspace/decision-workflows/'+report.workflowId+'/artifacts/'+name,'utf8');assert(!body.includes('hidden-roster-canary-'),'hidden actual roster leaked into queryable artifact '+name);}
 report.checks.push('no actual enemy identifiers in persisted/queryable workflow artifacts');
 await product.closeDecisionWorkflows();product=null;
 product=await createRosterPlanningProductModuleV1({...input,deliberationFactory:null});
 const cold=await product.handle({method:'GET',pathname:prefix+'/workflows/'+report.workflowId});
 assert.equal(cold.response.workflow.setup.opponentInformationBoundary,'unknown_roster');assert.equal(cold.response.workflow.draftRevision,state.draftRevision);
 report.checks.push('product cold restore preserves unknown policy and original empty draft');
 // Explicitly injected hypothetical selections exercise the SAME Product/Native
 // tool compiler and store; no real enemy is inferred and no live model runs.
 const meta=await read(out+'/workspace/decision-product-journeys/'+report.workflowId+'/journey.json');
 const candidate=(side)=>({sideKey:side,factionRecordKey:OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1[side].factionRecordKey,scaleId:'Standard',mineralBudget:2000,
  tacticalCardRecordKeys:OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1[side].tacticalCardRecordKeys,
  units:OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1[side].units.map((u,i)=>({unitInstanceId:'hypothesis-'+side+'-'+i,recordKey:u.recordKey,compositionKind:u.compositionKind,upgrades:u.upgradeNames.map(upgradeName=>({upgradeName}))}))});
 const own=candidate('player1'),enemy=candidate('player2'),id='e233-hypothesis';
 let run=await product.openDecisionWorkflow({runId:id,setup,candidateInput:own});
 await run.initializeDraft({candidateInput:own,plan:null,provenance:meta.seed.provenance,mode:'editable',planId:id+'-plan'});
 const before=await run.inspect();
 const order={orderId:'explicit-enemy-test',purpose:'Injected scenario hypothesis transport, not strategy or actual enemy knowledge',
  experimentScope:{kind:'rules_resource_check',decisionQuestion:'Can an explicit hypothetical opponent be audited and restored without changing actual roster knowledge?',decisionImpact:'Validate this new product capability before live calls',participantUnitIds:[],scenarioDescription:'Isolated candidate creation only; no combat or game',stopPredicate:'Return one candidate source',collectScenarioExperience:false,hypothesisTest:null},
  scenarioAssumptions:['Opponent selection explicitly injected for engineering only; not observed enemy truth'],stopAndReturnToModelWhen:'Candidate source returned',
  steps:[{stepId:'candidate',operation:'candidate_context',argumentsJson:JSON.stringify({candidateInput:own,opponentCandidateInput:enemy}),bindings:[],guards:[],publicReason:'Exercise the model-selected hypothesis contract'}]};
 const jobs=compileRosterWorkflowExperimentV1({scope:before.scope,namespace:'e233',order});
 await run.enqueue(jobs);await run.advance({concurrency:1});
 const after=await run.inspect(),work=after.work.find(w=>w.id==='e233:candidate');
 assert.equal(work?.status,'evidence_ready',JSON.stringify(work));
 const result=await run.readArtifact(work.resultRef),receipt=result.value?.receipt;
 assert.deepEqual(receipt.opponentCandidateInput,enemy);assert(receipt.evidenceScope.includes('hypothetical'));
 assert.deepEqual((await run.readArtifact(after.draftRef)).candidateInput,own);
 report.checks.push('Product tool executes explicit hypothetical enemy through Native and retains choice without formal army mutation');
 run=await product.openDecisionWorkflow({runId:id,setup,candidateInput:own});
 const restored=await run.inspect();assert.equal(restored.work.find(w=>w.id===work.id).resultRef,work.resultRef);
 report.checks.push('cold Product reconstructs hypothetical candidate with identical receipt identity');
 report.status='passed';
} catch(e){report.status='failed';report.error={message:e.message,code:e.code,stack:e.stack};process.exitCode=1;}
finally{if(product)await product.closeDecisionWorkflows();await fs.writeFile(out+'/gate.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
