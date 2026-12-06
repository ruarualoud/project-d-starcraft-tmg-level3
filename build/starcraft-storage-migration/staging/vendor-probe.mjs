import path from 'node:path';
import { mkdir, writeFile, realpath } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const repositoryRoot=await realpath(process.argv[2]), moduleRoot=await realpath(process.argv[3]);
const sourceRoot=path.join(repositoryRoot,'vendor','pinned');
if(process.argv.includes('--init')){
 await mkdir(path.join(sourceRoot,'src'),{recursive:true,mode:0o755});
 for(const [file,body] of [['src/entry.js','export default 42;'],['src/entry.d.ts','declare const value: number;'],['package.json','{"type":"module"}']])
  await writeFile(path.join(sourceRoot,file),body,{mode:0o644});
}
const {inspectDisposableRuntimeTreeV1:inspect}=await import(pathToFileURL(path.join(moduleRoot,'packages/skill-generation-runtime/disposable-os-runner-v1.mjs')));
const {prepareExecutionProjection:prepare}=await import(pathToFileURL(path.join(moduleRoot,'packages/skill-production/runtime-projection.mjs')));
const {manifestHash}=await inspect({repositoryRoot,sourceRoot});
const run=()=>prepare(repositoryRoot,{runtimeRoot:sourceRoot,receipt:{runtimeTreeHash:manifestHash}});
const out=await Promise.all(process.argv.includes('--pair')?[run(),run()]:[run()]);
console.log(JSON.stringify(out));
