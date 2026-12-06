import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {projectRosterBuilderAuthorFailureV1} from '../packages/roster-strategist/roster-builder-inquiry-v1.mjs';
import {createRosterWorkflowToolReturnWorkV1} from '../packages/roster-strategist/roster-workflow-tool-return-v1.mjs';
import {createRosterWorkOrderCapabilityReturnV1,projectRosterQueuedEnvironmentReturnV1} from '../packages/roster-strategist/roster-workflow-order-failure-v1.mjs';
import * as menuApi from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const D=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const B=root+'build/slice272-resource-author-c28-FQEHDv/workspace/decision-workflows/resource-author-slice272-resource-author-c28-FQEHDv';
const read=(dir,ref)=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const out=await fs.mkdtemp(root+'build/slice272-candidate-ownership-c30-'),report={checks:[],failures:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const db=await fs.readFile(D+'/workflow.json','utf8'),d=JSON.parse(db),bb=await fs.readFile(B+'/workflow.json','utf8'),b=JSON.parse(bb);
try{
  const source=d.work.find(w=>w.resultRef==='5333c7d44af3961c9a52e0592587a335f45aeaa867b09ad1d16979ebc17fa265');
  const failure=(await read(D,source.resultRef)).value,request=source.inputs.request.value;
  assert.equal(failure.queryRepair.baselineAudit.constraintDiagnostics.availableArmySlots.Core,5);
  assert.equal(failure.queryRepair.baselineAudit.constraintDiagnostics.usedArmySlots.Core,6);
  const repair=projectRosterBuilderAuthorFailureV1({request,failure});
  assert.equal(repair?.failureClass,'author_candidate_baseline_illegal','Native illegal author baseline must not be sent to parameter repair');
  assert.equal(repair.nativeAuditExecuted,true);assert.equal(repair.branchSearchExecuted,false);
  const fresh={...d,work:d.work.filter(w=>w.id!==source.id+':input-repair')};
  // Replay the fresh-return boundary only in memory; the retained source has
  // already returned to its former owner. The cold path below uses it unchanged.
  const freshSource={...source,status:'needs_model_choice',branchReturnRef:null};
  const job=createRosterWorkflowToolReturnWorkV1({state:fresh,work:freshSource,failure,queryRepair:failure.queryRepair,toolDescriptor:{},sourceInputs:{}});
  assert(job.inputs.orderFailureReturn);
  const directory=d.evidence.map((e,i)=>({...e,number:i+1,validity:'current'}));
  const returned=createRosterWorkOrderCapabilityReturnV1({assignment:{...job,workId:job.id},directory});
  assert.equal(returned.value.experimentConclusion.status,'strategy_required');
  assert.deepEqual(returned.value.workOrders,[]);
  const queued=d.work.find(w=>w.status==='ready'&&w.orderRepairOf&&w.id.includes('branch-page-on-legal-baseline:input-repair'));
  assert(queued,'actual queued legacy repair required');
  const cold=await projectRosterQueuedEnvironmentReturnV1({assignment:{...queued,workId:queued.id},state:d,directory,readArtifact:r=>read(D,r)});
  assert.equal(cold?.value.experimentConclusion.status,'strategy_required');
  const altered=structuredClone(failure);altered.submittedArguments.candidateEdits.tacticalCardEdits.add=[];
  assert.equal(projectRosterBuilderAuthorFailureV1({request,failure:altered}),null);
  const missing=structuredClone(failure);missing.queryRepair.baselineAudit=null;
  assert.equal(projectRosterBuilderAuthorFailureV1({request,failure:missing}),null);
  report.checks.push('Actual Core6/5 rejection routes to author, fresh and queued; no replacement/Native retry; mismatched or missing source rejected');
}catch(e){report.failures.push({scope:'D',message:e.message,stack:e.stack});}
try{
  const draft=await read(B,b.draftRef),verdict=await read(B,draft.builderVerdictRef);
  const menuEntry=b.evidence.find(e=>e.id==='product:builder-menu'),menu=await read(B,menuEntry.artifactRef);
  assert.equal(typeof menuApi.projectArmyBuilderResourceOptionsV1,'function','No deterministic selected/unselected gas option projection reaches the resource decision');
  const options=menuApi.projectArmyBuilderResourceOptionsV1({menu,candidateInput:draft.candidateInput,
    amounts:{limit:200,spent:150,unspent:50},menuSource:{id:menuEntry.id,artifactRef:menuEntry.artifactRef}});
  assert(options.unselectedWithinGasBudget.some(c=>c.recordKey==='tactical_cards:dropship'&&c.vespeneGasCost===40));
  assert(!options.unselectedWithinGasBudget.some(c=>c.recordKey==='tactical_cards:supply_depot'));
  assert.equal(options.legalityApproved,false);assert.equal(options.strategyRanked,false);
  assert.equal(menuApi.projectArmyBuilderResourceOptionsV1({menu,candidateInput:{...draft.candidateInput,factionRecordKey:'wrong'},amounts:{limit:200,spent:150,unspent:50}}),null);
  assert.equal(verdict.summary.vespeneSpent,150);
  report.checks.push('Actual B has unselected Dropship40 within50, already-selected SupplyDepot excluded; bound fact projection does not choose or approve purchase');
}catch(e){report.failures.push({scope:'B',message:e.message,stack:e.stack});}
assert.equal(await fs.readFile(D+'/workflow.json','utf8'),db);assert.equal(await fs.readFile(B+'/workflow.json','utf8'),bb);
report.status=report.failures.length?'failed':'passed';if(report.failures.length)process.exitCode=1;
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
