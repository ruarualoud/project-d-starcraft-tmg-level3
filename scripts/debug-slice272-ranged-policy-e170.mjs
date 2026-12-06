// DS37 real failure: casualties invalidate the fourth declared shot. Shape gate
// also covers DS25/K318 repeating a single explicit target across all profiles.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import * as contract from '../packages/online-agent-session/ranged-activation-query-contract-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const work=JSON.parse(await fs.readFile(root+'/build/slice272-native-failure-context-e167-y5RwZM/native-work.json','utf8'));
const old=work.inputs.request.value.args.queryArguments,compact=structuredClone(old);
compact.weaponSequence={targetUnitId:old.steps[0].parameters.targetUnitId,profileKeys:old.steps.map(s=>s.profileKey)};delete compact.steps;
compact.finishPolicy='finish_after_list_or_lost_target';
const out=await fs.mkdtemp(root+'/build/slice272-ranged-policy-e170-'),report={out,mode:process.argv[2],realProviderCalls:0,nativeQueries:0};
try{
 const issue=contract.inspectRangedActivationQueryArgumentsV1(compact);report.oldIssue=issue;
 assert.equal(issue,null,'Shared query contract cannot express one explicit target plus observed weapon order');
 assert.equal(process.argv[2],'green');
 const result=contract.normalizeRangedActivationQueryArgumentsV1(compact);assert.deepEqual(result.steps,old.steps);assert(!Object.hasOwn(result,'weaponSequence'));
 assert.deepEqual(contract.normalizeRangedActivationQueryArgumentsV1(old),old);
 assert.throws(()=>contract.normalizeRangedActivationQueryArgumentsV1({...compact,steps:old.steps}),/SEQUENCE_CHOICE/);
 assert.throws(()=>contract.normalizeRangedActivationQueryArgumentsV1({...compact,weaponSequence:{...compact.weaponSequence,targetUnitId:''}}),/SEQUENCE_CHOICE/);
 assert.throws(()=>contract.normalizeRangedActivationQueryArgumentsV1({...compact,weaponSequence:{...compact.weaponSequence,profileKeys:[old.steps[0].profileKey,old.steps[0].profileKey]}}),/UNIQUE_PROFILE_SEQUENCE/);
 assert(contract.inspectRangedActivationQueryArgumentsV1({...compact,weaponSequence:{...compact.weaponSequence,computedDamage:10}}));
 assert(contract.RANGED_ACTIVATION_QUERY_ARGUMENTS_V1.finishPolicy.includes(compact.finishPolicy));
 report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
