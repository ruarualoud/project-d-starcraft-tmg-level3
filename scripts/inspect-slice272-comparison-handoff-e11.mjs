// Read-only, exact saved C boundary. No Provider, Native, work or draft writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {resolveRosterComparisonDesignRequestV1,projectRosterComparisonDesignHandoffV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {assessRosterComparisonValueReviewV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const read=ref=>fs.readFile(base+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const state=JSON.parse(await fs.readFile(base+'/workflow.json','utf8')),draft=await read(state.draftRef);
const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:read});
const work=state.work.findLast(w=>w.id.startsWith(cycle.id+':question:decision')&&w.status==='evidence_ready');
const result=await read(work.resultRef),call=work.operationState.calls.find(c=>c.replyRef===result.value.originalReplyRef);
const request=await read(call.requestRef),contract=request.promptNodes.find(n=>n.kind==='comparison_redesign_contract');
const expected=projectRosterComparisonDesignHandoffV1({contract,decision:result.value.decisions[0],replyRef:call.replyRef});
const source=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:read});
const value=source?await assessRosterComparisonValueReviewV1({state,draft,source,readArtifact:read}):null;
const scheduled=[];
const run=new Proxy({readArtifact:read},{get:(target,key)=>target[key]??(async input=>{
  scheduled.push({method:key,input});return {scheduled:[input.id??key]};
})});
const progress=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
console.log(JSON.stringify({schema:'slice272_comparison_handoff_e11_v1',source:base,
  revision:state.draftRevision,workId:work.id,handoffMatches:isDeepStrictEqual(expected,result.value.comparisonDesignHandoff),
  resolvedAuthor:source?.authorWorkId??null,valueStatus:value?.status??null,value,progress,scheduled,
  providerCalls:0,nativeCalls:0,productionWrites:0}));
