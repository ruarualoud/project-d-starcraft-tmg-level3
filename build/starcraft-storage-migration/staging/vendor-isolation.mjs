import assert from 'node:assert/strict';
import path from 'node:path';
import { readFile, writeFile, realpath, mkdir } from 'node:fs/promises';
import { createDisposableOsSkillRunnerV1 } from '../../../starcraft-tmg-level3/packages/skill-generation-runtime/disposable-os-runner-v1.mjs';
const fixture=await realpath(path.join(import.meta.dirname,'vendor-fixture'));
for(const protectedPath of ['packages/authoritative-engine/transition-v1.mjs','packages/room-runtime/in-memory-room-v1.mjs','packages/skill-generation-runtime/current-official-evidence-v1.mjs']){
 const file=path.join(fixture,protectedPath);await mkdir(path.dirname(file),{recursive:true});await writeFile(file,'fixture sentinel');
}
const receiptPath=path.resolve(import.meta.dirname,'../receipts/ai-new'), proof=JSON.parse(await readFile(path.join(receiptPath,'vendor-reuse.json')));
const sourceRoot=path.join(fixture,'vendor/dsh-execution-projections-v2',proof.identity);
const expectedManifestHash=proof.receipt.executionRuntimeTreeHash;
const runner=createDisposableOsSkillRunnerV1({repositoryRoot:fixture});const a=await runner.attest();
const entrySource=`import fs from 'node:fs/promises';import path from 'node:path';
const [input,output]=process.argv.slice(2),req=JSON.parse(await fs.readFile(input));const marker=path.join(process.env.TMPDIR,'same-name');
await fs.writeFile(marker,req.label,{flag:'wx'});const value=await fs.readFile(new URL('./vendor/src/entry.js',import.meta.url),'utf8');
let protectedRuntime=false;try{await fs.writeFile(new URL('./vendor/src/entry.js',import.meta.url),'changed');}catch(e){protectedRuntime=['EPERM','EACCES','EROFS'].includes(e.code)}
await fs.writeFile(output,JSON.stringify({value,marker:await fs.readFile(marker,'utf8'),protectedRuntime}));`;
const jobs=await Promise.all(['first','second'].map(label=>runner.run({jobId:'reuse-'+label,attestationHash:a.attestationHash,entrySource,runtimeTree:{sourceRoot,expectedManifestHash},stagedInput:{label,runtimeTreeHash:expectedManifestHash}})));
for(const [i,j] of jobs.entries()){assert.deepEqual(j.output,{value:'export default 42;',marker:['first','second'][i],protectedRuntime:true});assert(j.receipt.execution.cleanupVerified);}
await writeFile(path.join(receiptPath,'vendor-job-isolation.json'),JSON.stringify({jobs:jobs.map(j=>j.output),cleanupVerified:true,attestation:a.attestationHash}));
console.log('two production workers isolated and shared runtime writes denied');
