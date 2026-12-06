import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {collectRosterWorkflowAppliedDecisionsV1} from '../packages/roster-strategist/roster-workflow-decision-records-v1.mjs';
import * as readinessModule from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const out=process.argv[2],label=process.argv[3],read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const c=await read(out+'/case.json'),base=c.base+'/workspace/decision-workflows/'+c.id;
const readArtifact=ref=>read(base+'/artifacts/'+ref+'.json'),state=await read(base+'/workflow.json');
const draft=await readArtifact(state.draftRef),verdict=await readArtifact(draft.builderVerdictRef);
const collected=await collectRosterWorkflowAppliedDecisionsV1({state,readArtifact});
const readiness=readinessModule.assessRosterWorkflowReadinessV1({state,draft,verdict,...collected});
const work=state.work.find(w=>w.id===c.reviewId),source=await readArtifact(state.work.find(w=>w.id===c.authorId).resultRef);
const four=source.value.decisions[0].dataQuestions.filter(q=>q.classification==='future_condition').map(q=>q.question);
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
 assert.equal(four.length,4);assert(readiness.mechanicalReady);
 for(const q of four)assert(readiness.strategyQuestions.filter(r=>r.question===q).every(r=>r.currentDisposition?.classification==='future_condition'),'Recorded current classification must replace the old task authority');
 report.checks.push('four real current conditions have exact committed author provenance');
 const inputs=readinessModule.withRosterCurrentQuestionHistoryV1(work.inputs,{state,readiness});
 assert.equal(inputs.review.value.carriedQuestionResolutionVersion,3);
 for(const q of four){assert(!inputs.review.value.obligations.some(o=>o.question===q));assert(inputs.carriedQuestionHistory.value.entries.some(r=>r.question===q&&r.reviewDisposition==='current_domain_condition'));}
 assert.equal(inputs.carriedQuestionHistory.value.factsApproved,false);
 assert(inputs.review.value.obligations.some(o=>o.checkId==='plan_continuity'));
 report.checks.push('new contract preserves unproven history without recreating old necessary work');
 const copy=structuredClone(collected);for(const row of copy.acceptedDecisions)row.currentDraftDecisionRecorded=false;
 const oldScope=readinessModule.assessRosterWorkflowReadinessV1({state,draft,verdict,...copy});
 const unresolved=readinessModule.withRosterCurrentQuestionHistoryV1(work.inputs,{state,readiness:oldScope});
 for(const q of four)assert(unresolved.review.value.obligations.some(o=>o.question===q));
 const explicit=structuredClone(readiness);for(const r of explicit.strategyQuestions)if(four.includes(r.question))r.currentDisposition={...r.currentDisposition,classification:'necessary_fact'};
 const necessary=readinessModule.withRosterCurrentQuestionHistoryV1(work.inputs,{state,readiness:explicit});for(const q of four)assert(necessary.review.value.obligations.some(o=>o.question===q));
 report.checks.push('unqualified/currently necessary questions still require review');
 const legacy=readinessModule.createRosterWorkflowReviewAssignmentsV1({state,readiness}).find(w=>w.reviewDomain==='plan_continuity');
 assert.equal(legacy.id,'final-review:r31:plan_continuity:round4');assert.equal(legacy.inputs.review.value.carriedQuestionResolutionVersion,2);
 report.checks.push('old paid round4 remains immutable and is not silently approved or upgraded');
 await fs.writeFile(out+'/'+label+'-new-inputs.json',JSON.stringify(inputs));report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/'+label+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
