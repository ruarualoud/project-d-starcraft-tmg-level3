import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {rosterRequestCitationErrorsV1} from '../packages/roster-strategist/roster-source-citation-delivery-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const nav=JSON.parse(await fs.readFile(root+'build/e127-live-current.json'));
const read=async ref=>JSON.parse(await fs.readFile(nav.workflowDirectory+'/artifacts/'+ref+'.json'));
const state=JSON.parse(await fs.readFile(nav.workflowDirectory+'/workflow.json'));
const work=state.work.find(w=>w.id===nav.activeWorkId);
const request=await read(nav.latestRequestRef),saved=work.operationState.deliveredReads?.[0];
assert.ok(saved,'Fixture requires an actual previously delivered read, not merely a fetched source');
const delivered=await read(saved.resultRef),number=request.roleCommunication.evidenceNumbers.find(e=>e.id===delivered.evidenceId)?.number;
assert.ok(Number.isSafeInteger(number));assert.equal(delivered.status,'read');
const errors=await rosterRequestCitationErrorsV1({request:{...request,promptNodes:[]},
 directory:state.evidence,findings:[{evidenceNumbers:[number]}],readArtifact:read,
 deliveredReads:[delivered],assignmentInputs:{}});
const result={pass:errors.length===0,number,sourcePointer:delivered.pointer,
 sourceRecordRef:saved.resultRef,errors,providerCalls:0,nativeCalls:0};
await fs.writeFile(root+'build/e128-citation-compatibility-'+(result.pass?'green':'red')+'.json',JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
assert.equal(errors.length,0,'Existing completed read ledger must not become unread merely because a new alias path was added');
