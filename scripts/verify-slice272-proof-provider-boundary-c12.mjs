// Specific missing-boundary failure injection. No credential, Provider or game.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowProviderBoundaryV1} from '../packages/roster-planning-workspace/roster-workflow-provider-boundary-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),proof=path.join(root,'build/slice272-decision-test-proof-c12-HKuUk3');
const request=JSON.parse(await fs.readFile(proof+'/request-15.json','utf8')).request;
const rawText='{"action":'; // Injected malformed content, NOT the lost real reply.
const failure={type:'round_failed',code:'ROSTER_WORKSPACE_OUTPUT_UNPARSEABLE',paidProviderCall:true,
  roundKind:request.roundKind,roundIndex:request.roundIndex,usage:{inputUnits:2,outputUnits:1,totalUnits:3},latencyMs:1,
  failedOutputRecord:{schema:'starcraft_tmg_roster_failed_provider_output_v1',rawText,rawTextHash:hash(rawText),
    roundKind:request.roundKind,roundIndex:request.roundIndex,contextHash:request.contextHash,
    outputContractRef:request.responseFormat.outputContractRef}};
const factory={async createForRun({onEvent}={}){return {async deliberate(){await onEvent?.(structuredClone(failure));throw Error(failure.code);}};}};
const out=await fs.mkdtemp(path.join(root,'build/slice272-proof-provider-boundary-c12-'));
const report={status:'running',injected:true,realFailedReplyRecovered:false,providerCalls:0,nativeCalls:0};
try{
  const raw=await factory.createForRun();await assert.rejects(raw.deliberate(request),/OUTPUT_UNPARSEABLE/);
  report.originalEntryFailureReproduced=true;
  const events=[],port=await createRosterWorkflowProviderBoundaryV1({factory,onEvent:async e=>events.push(e)});
  const recovered=await port.deliberate(request);
  assert.equal(events.length,1);assert.deepEqual(events[0],failure);
  assert.equal(recovered.dispatchOutcome,'completed_invalid');assert.equal(recovered.output,null);
  assert.equal(recovered.providerFailure.rawText,rawText);assert.deepEqual(recovered.receipt.usage,failure.usage);
  assert.equal(recovered.receipt.contextHash,request.contextHash);
  const entry=await fs.readFile(path.join(root,'scripts/run-slice272-decision-test-proof-c12.mjs'),'utf8');
  assert.match(entry,/const provider=await createRosterWorkflowProviderBoundaryV1/);
  assert.doesNotMatch(entry,/const provider=await adapter\.factory\.createForRun/);
  assert.match(entry,/const artifactRef=await store\.put\(event\)/);
  report.status='passed';report.boundaryResult='Completed malformed content and known usage returned to existing role correction; not transport retry or accepted strategy';
}catch(e){report.status='failed';report.error=e.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
