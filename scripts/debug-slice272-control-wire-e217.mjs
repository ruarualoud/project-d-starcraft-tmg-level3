import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {projectRosterStrategyRepairOutputV1 as project} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
const out=process.argv[2],phase=process.argv[3],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json'),a=c.base+'/workspace/decision-workflows/'+c.id+'/artifacts/';
const q=await read(a+c.requestRef+'.json'),r=await read(a+c.replyRef+'.json'),report={phase,checks:[],providerCalls:0,nativeCalls:0};
try{const mapped=project({request:q,output:r.output});report.errors=mapped.errors;assert.deepEqual(mapped.errors,[],'The selected no-edit closure must be compiled before owner-criterion validation');if(phase==='red')throw Error('Bug not reproduced');
 const d=mapped.output.decisions[0];assert.equal(d.comparisonClosureRequest.kind,'retain_scoped');assert.equal(d.mutation,null);assert.deepEqual(d.strategicChanges,[]);
 assert.equal(d.comparisonClosureRequest.decisionBasis,r.output.operation.request.decisionBasis);assert.deepEqual(d.comparisonClosureRequest.evidenceNumbers,r.output.operation.request.evidenceNumbers);
 assert(mapped.projection.some(p=>p.rule==='schema_owned_child_field_relocation_v1'));assert(mapped.projection.some(p=>p.rule==='comparison_explicit_no_edit_envelope_v1'));
 assert.equal(mapped.wireOutput.operation.mutation,null);assert.deepEqual(mapped.wireOutput.operation.strategicChanges,[]);assert(!Object.hasOwn(mapped.wireOutput,'strategicChanges'));
 report.checks.push('original paid choice/reasons/sources preserved; only unique field placement and explicit no-edit envelope compiled');
 const conflict=structuredClone(r.output);conflict.operation.strategicChanges=['conflicting edit'];assert(project({request:q,output:conflict}).errors.length);
 const revise=structuredClone(r.output);revise.operation.kind='revise_strategy';assert(project({request:q,output:revise}).errors.length);
 const unknown=structuredClone(r.output);delete unknown.operation.kind;assert(project({request:q,output:unknown}).errors.length);
 const edit=structuredClone(r.output);edit.strategicChanges=['real edit requires mutation'];assert(project({request:q,output:edit}).errors.length);
 report.checks.push('conflicting edits, missing decision and missing nonempty mutation remain invalid');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/'+phase+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
