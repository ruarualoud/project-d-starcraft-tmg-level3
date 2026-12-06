import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {assessRosterComparisonDesignSubmissionV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),report={checks:[],modelCalls:0};
try{
 const gate=await read(out+'/gate.json');assert.equal(gate.status,'passed');
 const dir=out+'/workspace/decision-workflows/e233-hypothesis',original=out+'/workspace/decision-workflows/'+gate.workflowId;
 const state=await read(dir+'/workflow.json'),root=await read(original+'/workflow.json');
 // Reuse exact public menu artifacts already produced by HTTP initialization;
 // no new query or synthetic facts. Only the role assignment is injected.
 state.evidence.push(...root.evidence.filter(e=>['product:builder-menu','product:opponent-public-menu'].includes(e.id)));
 const artifact=async ref=>read(dir+'/artifacts/'+ref+'.json').catch(e=>e.code==='ENOENT'?read(original+'/artifacts/'+ref+'.json'):Promise.reject(e));
 const source=state.evidence.findLast(e=>e.id.startsWith('participant-source:'));
 const work={id:'e233:injected-design',bindings:state.scope,inputs:{frozenParticipantSource:{source:'evidence',id:source.id,pointer:''}}};
 const result=await artifact(state.work.find(w=>w.id==='e233:candidate').resultRef),r=result.value.receipt;
 const participants=[...r.candidateInput.units,...r.opponentCandidateInput.units];
 const purpose={participantConfigurationsByArm:{current:participants,alternative:structuredClone(participants)}};
 const check=await assessRosterComparisonDesignSubmissionV1({state,work,purpose,readArtifact:artifact,requireDecisionTest:false});
 assert.equal(check.status,'matched',JSON.stringify(check));assert.equal(check.hypotheticalEnemyNativeAuditRequired,true);
 assert(check.arms.every(a=>a.opponentIsHypothesis&&a.opponentLegalityChecked===false));
 report.checks.push('real public catalogue accepts declared hypothesis without presenting it as a known opponent or prior Native proof');
 const bad=structuredClone(purpose);bad.participantConfigurationsByArm.current[0].compositionKind='not_a_composition';
 const rejected=await assessRosterComparisonDesignSubmissionV1({state,work,purpose:bad,readArtifact:artifact,requireDecisionTest:false});
 assert.equal(rejected.status,'mismatch');report.checks.push('current own-army mismatch still rejected');
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/preflight-gate.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
