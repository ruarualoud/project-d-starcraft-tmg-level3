import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
const out=process.argv[2],mode=process.argv[3],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json'),dir=c.base+'/workspace/decision-workflows/'+c.id+'/artifacts/';
const request=await read(dir+c.requestRef+'.json'),reply=await read(dir+c.replyRef+'.json');
const report={checks:[],realProviderCalls:0,nativeCalls:0};
try{
 const mapped=projectRosterStrategyRepairOutputV1({request,output:reply.output});assert.deepEqual(mapped.errors,[],'the existing inactive-field handling must precede every wrapper');
 assert(mapped.projection.some(p=>p.rule==='inactive_command_field_null_v1'&&p.field==='replacementDecision'));
 assert.equal(mapped.output.decisions[0].disposition,'investigate');assert.equal(mapped.output.decisions[0].mutation,null);
 assert.deepEqual(mapped.output.decisions[0].nextInvestigation.questionNumbers,reply.output.inquiryAuthorization.questionNumbers);
 assert.equal(Object.hasOwn(reply.output,'replacementDecision'),false);
 report.checks.push('actual-inquiry-noop-field-before-owner-wrapper');
 const conflict=structuredClone(reply.output);conflict.replacementDecision={disposition:'revise'};assert(projectRosterStrategyRepairOutputV1({request,output:conflict}).errors.length);
 const missing=structuredClone(reply.output);delete missing.inquiryAuthorization;assert(projectRosterStrategyRepairOutputV1({request,output:missing}).errors.length);
 report.checks.push('conflicting-and-required-active-fields-still-rejected');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/'+mode+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
