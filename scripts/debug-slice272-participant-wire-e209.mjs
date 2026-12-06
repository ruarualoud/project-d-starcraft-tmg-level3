import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {projectRosterParticipantOptionalFieldsV1} from '../packages/roster-strategist/roster-participant-wire-v1.mjs';
import {projectRosterCommandEnvelopeRecoveryV1} from '../packages/roster-strategist/roster-decision-envelope-v1.mjs';
import {normalizeRosterParticipantSelectionV1,validateRosterParticipantConfigurationsV1} from '../packages/roster-strategist/roster-participant-configuration-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json');
const dir=c.base+'/workspace/decision-workflows/'+c.id,readArtifact=ref=>read(dir+'/artifacts/'+ref+'.json');
const report={status:'running',checks:[],realProviderCalls:0,nativeCalls:0};
try{
 for(let i=0;i<c.requests.length;i++){
  const request=await readArtifact(c.requests[i]),reply=await readArtifact(c.replies[i]),raw=JSON.stringify(reply);
  const mapped=projectRosterStrategyRepairOutputV1({request,output:reply.output});
  await fs.writeFile(out+'/compiled-'+i+'.json',JSON.stringify(mapped));
  assert.deepEqual(mapped.errors,[]);
  const source=reply.output.command.workOrders[0].experimentScope.participantConfigurations;
  const result=mapped.output.workOrders[0].experimentScope.participantConfigurations;
  assert.deepEqual(result.map(normalizeRosterParticipantSelectionV1),source.map(normalizeRosterParticipantSelectionV1));
  assert.equal(mapped.projection.filter(p=>p.rule==='native_optional_participant_field_v1').length,3);
  assert.equal(JSON.stringify(reply),raw);report.checks.push('actual-reply-'+i+'-native-selection-unchanged');
 }
 const request=await readArtifact(c.requests.at(-1)),reply=await readArtifact(c.replies.at(-1));
 const absent=structuredClone(reply.output);delete absent.command.workOrders[0].experimentScope.participantConfigurations[0].compositionKind;
 const projected=projectRosterParticipantOptionalFieldsV1({request,output:absent});
 assert.throws(()=>validateRosterParticipantConfigurationsV1(projected.output.command.workOrders[0].experimentScope.participantConfigurations));
 report.checks.push('missing-semantic-composition-still-rejected');
 const explicit=structuredClone(reply.output);explicit.command.workOrders[0].experimentScope.participantConfigurations[0].compositionProfileId='explicit-unresolved-profile';
 const kept=projectRosterParticipantOptionalFieldsV1({request,output:explicit});
 assert.equal(kept.output.command.workOrders[0].experimentScope.participantConfigurations[0].compositionProfileId,'explicit-unresolved-profile');
 report.checks.push('explicit-profile-not-overwritten');
 const state=await read(dir+'/workflow.json'),work=state.work.find(w=>w.id===c.target);
 const recovery=await projectRosterCommandEnvelopeRecoveryV1({state,work,readArtifact});
 await fs.writeFile(out+'/recovery-plan.json',JSON.stringify(recovery));
 assert.equal(recovery.originalReplyRef,c.replies.at(-1));assert.equal(recovery.repairKind,'native_optional_participant_fields_v1');
 report.checks.push('exact-saved-reply-recoverable-without-new-correction');
 const pending=structuredClone(work);pending.operationState.pending={phase:'provider_entered'};
 assert.equal(await projectRosterCommandEnvelopeRecoveryV1({state,work:pending,readArtifact}),null);
 const semantic=structuredClone(work);semantic.operationState.correction.errors.push({code:'unsupported_strategy'});
 assert.equal(await projectRosterCommandEnvelopeRecoveryV1({state,work:semantic,readArtifact}),null);
 report.checks.push('unknown-dispatch-and-semantic-error-not-waived');report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/green.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
