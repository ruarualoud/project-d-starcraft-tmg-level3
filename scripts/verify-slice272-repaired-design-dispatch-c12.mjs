// Actual186 is a validated current redesign from the product :repair child.
// The comparison scheduler still inspects its rejected parent's decision.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=process.cwd(),dir=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const raw=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(raw);
const cache=new Map(),get=async ref=>{if(!cache.has(ref))cache.set(ref,JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8')));return cache.get(ref);};
const draft=await get(state.draftRef),calls=[];
const run={readArtifact:get,requestDecision:async a=>calls.push({kind:'decision',a}),
  requestStrategicComparisonDesignReview:async a=>calls.push({kind:'review',a}),
  requestStrategicComparisonDesign:async a=>calls.push({kind:'design',a})};
const out=await fs.mkdtemp(root+'/build/slice272-repaired-design-dispatch-c12-');
const report={sourceReply:186,providerCalls:0,nativeCalls:0,originalWrites:0,checks:[]};
try{
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get});
  const resolved=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:get});
  assert(resolved?.authorWorkId.endsWith(':actual-plan-delta:decision:repair'));
  const next=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
  assert.equal(calls[0]?.kind,'design','valid completed repair must reach design instead of waiting forever on rejected parent');
  assert.equal(calls.length,1);assert.equal(calls[0].a.authorWorkId,resolved.authorWorkId);
  assert.deepEqual(next.scheduled,[calls[0].a.id]);
  report.checks.push('actual186 source-bound correction schedules one design, not another author/review');
  const child=state.work.find(w=>w.id===resolved.authorWorkId);
  const pending=structuredClone(state);Object.assign(pending.work.find(w=>w.id===child.id),{status:'ready',resultRef:null,draftOutcomeRef:null});
  const waiting=await progressRosterProductComparisonV1({run,state:pending,draft,
    cycle:await assessRosterProductHypothesisCycleV1({state:pending,draft,readArtifact:get}),allowDecision:true});
  assert.deepEqual(waiting.scheduled,[]);assert.equal(calls.length,1);
  report.checks.push('unfinished child does not authorize design or create duplicate work');
  const denied=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:false});
  assert.deepEqual(denied.scheduled,[]);assert.equal(calls.length,1);
  report.checks.push('caller decision permission remains required');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),raw);report.status='passed';
}catch(error){report.status='failed';report.error=error.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
