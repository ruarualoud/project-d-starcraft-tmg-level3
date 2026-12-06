import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

export async function run({D,rt,scene,src,legal,bound,unpack}) {
  const {request,receipt:original}=await unpack(path.join(D,'state/alternative-receipt.private.gz'));
  const url=pathToFileURL(path.join(rt,'packages/online-agent-session/spatial-action-query-runtime-v1.mjs'));
  url.searchParams.set('regression','complete-menu');
  const {createStarcraftTmgSpatialActionQueryRuntimeV1:createRuntime}=await import(url.href);
  let calls=0;
  const runtime=createRuntime({seatKey:'player2',rulesRuntime:bound,rulesQuery:input=>{
    calls++;
    return scene.rulesQueryAdapter.query(input);
  },assertCurrentAuthority:scene.rulesQueryAdapter.assertCurrentAuthority});
  const compact=await runtime.query({...src,request});
  assert.equal(compact.reason,'CURRENT_ACTION_QUERY_FULL_MENU_REQUIRED');
  assert.equal(compact.rulesEvaluationAttempted,false);
  assert.equal(calls,0);
  const full=await runtime.query({...src,legalSpace:legal,request});
  assert.equal(full.status,'exact');
  assert.equal(full.result.formationOptions[0].actionHash,original.result.formationOptions[0].actionHash);
  assert.equal(calls,1);
  const reused=await runtime.query({...src,request});
  assert.equal(reused.queryReceiptHash,full.queryReceiptHash);
  assert.equal(calls,1);
  await fs.writeFile(path.join(D,'cache-regression.public.json'),JSON.stringify({compact:compact.reason,full:full.status,reused:reused.queryReceiptHash,nativeCalls:calls},null,2));
  console.log('cache regression passed');
  return 'wait';
}
