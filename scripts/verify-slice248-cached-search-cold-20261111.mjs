import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createInMemoryStarcraftTmgLiveDecisionStoreV1,createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createInMemoryStarcraftTmgPromptArtifactStoreV1} from '../packages/online-agent-session/prompt-artifact-store-v1.mjs';
const folder=process.argv[2];
const input=JSON.parse(await fs.readFile(folder+'/product-remaining-input.json'));
const record=JSON.parse(await fs.readFile(folder+'/successor-checkpoint.json'));
const store=createInMemoryStarcraftTmgLiveDecisionStoreV1();
assert((await store.commit(record.scope.scopeKey,null,record)).ok);
const forbidden=async()=>{throw Error('COLD_REPLAY_FORBIDDEN');};
const port=createStarcraftTmgLiveFlashDecisionPortV1({
 store,providerInteractionMode:record.providerInteractionMode,
 profileCandidates:[record.selectedProfile],
 providerSupervisor:{readState:forbidden,sendTurn:forbidden},
 promptArtifactStore:createInMemoryStarcraftTmgPromptArtifactStoreV1(),
 profileAvailabilityPort:{check:forbidden},strategySkillPort:{resolve:forbidden},
 spatialQueryPort:{query:forbidden},
});
const result=await port.decide(input);
assert(result.ok,result.reason);
assert.equal(result.proposal.actionKey,input.spatialActionSpace.finiteActions.find(
 a=>a.action.actionType==='decline_current_product_round_end_opportunity').candidateId);
assert.deepEqual(await store.load(record.scope.scopeKey),record);
await fs.writeFile(folder+'/cold-result.json',JSON.stringify({status:'passed',
 checks:['Completed outer decide cold recovery; zero extra Provider/query or state write.'],
 modelCalls:0,queries:0}));
