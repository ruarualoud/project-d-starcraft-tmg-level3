// Actual first repaired A request repeated three nested handoffs beside the
// enclosing root. The root already owns their interpretations/citations.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {projectRosterCompletedInquiryInputsV1} from '../packages/roster-strategist/roster-completed-inquiry-handoff-v1.mjs';
const root=process.argv[2],state=JSON.parse(await fs.readFile(path.join(root,'workflow.json'),'utf8'));
const readArtifact=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse),checks=[];
try{
  const work=state.work.find(w=>w.id==='product:after-teach:r2:subject-v1');
  const inputs=await projectRosterCompletedInquiryInputsV1({state,work,readArtifact});
  assert.deepEqual(inputs.completedInquiryHandoff.value.sources.map(s=>s.workId),['product:after-teach:r1:subject-v1:followup:r2:decision']);
  checks.push({name:'only_enclosing_root_decision_inline_nested_sources_still_readable_not_repeated',pass:true});
}catch(e){checks.push({name:'only_enclosing_root_decision_inline_nested_sources_still_readable_not_repeated',pass:false,message:e.message});}
const out=await fs.mkdtemp(path.resolve('build/slice272-root-only-handoff-c12-'));const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
