import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const db=new DatabaseSync('build/ticket-23-slice-249-learning-utility-20261111/vista-product/review.sqlite',{readOnly:true});
const rows=db.prepare("SELECT record_json FROM sc_postgame_review_v2").all();db.close();
const records=rows.map(r=>JSON.parse(r.record_json));const execution=records.find(r=>r.reviewId.endsWith(':candidate')&&r.result?.status==='completed');
const report={source:execution?.reviewId,status:'running',realModelCalls:0,nativeActions:0};
try{assert(execution);assert(execution.boundaryFrames?.before?.stateHash&&execution.boundaryFrames?.after?.stateHash,'active Native experiment does not return before/after state-bound PNGs');report.status='passed'}catch(e){report.status='failed';report.error=e.message;process.exitCode=1}await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
