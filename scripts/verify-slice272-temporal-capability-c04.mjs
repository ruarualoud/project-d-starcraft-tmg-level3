// Regression for TG06: a future arrival obligation previously had no callable
// bounded singleton operation. No Provider, original workflow or live room.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {describePregameWorkflowInputContractsV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
const output=await fs.mkdtemp(path.join(import.meta.dirname,'../build/slice272-c04-temporal-contract-'));
try {
  const contracts=describePregameWorkflowInputContractsV1();
  assert.ok(contracts.bounded_unit_temporal,'TG06: bounded singleton temporal operation is absent');
  const {verifyTemporalCases}=await import('./support/slice272-temporal-cases-v1.mjs');
  const result=await verifyTemporalCases();
  await fs.writeFile(path.join(output,'result.json'),JSON.stringify({status:'passed',...result},null,2));
  console.log(JSON.stringify({output,status:'passed',...result}));
} catch(error) {
  await fs.writeFile(path.join(output,'result.json'),JSON.stringify({status:'failed',message:error.message},null,2));
  console.error(JSON.stringify({output,status:'failed',message:error.message}));process.exitCode=1;
}
