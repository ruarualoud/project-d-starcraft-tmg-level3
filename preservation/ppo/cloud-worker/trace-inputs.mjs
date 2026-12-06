import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {registerHooks,syncBuiltinESMExports} from 'node:module';
import assert from 'node:assert/strict';
const [root, output]=process.argv.slice(2);
const parent=path.dirname(root);
const files=new Set();
function track(value) {
  const filename=path.resolve(value instanceof URL ? fileURLToPath(value) : value);
  if (filename.startsWith(root+'/') || filename.startsWith(parent+'/scripts/')) files.add(filename);
}
registerHooks({resolve(name,context,next){
  const result=next(name,context);
  if (result.url.startsWith('file:')) track(new URL(result.url));
  return result;
}});
const originalRead=fsp.readFile.bind(fsp);
fsp.readFile=async function(filename,...options){const bytes=await originalRead(filename,...options);track(filename);return bytes;};
syncBuiltinESMExports();
const fromRoot=rel=>import(pathToFileURL(path.join(root,rel)));
for (const entry of ['scripts/run-starcraft-ppo-v31.mjs','scripts/verify-starcraft-ppo-collection-v1.mjs']){
  const file=path.join(root,entry);
  const contents=await fsp.readFile(file,'utf8');
  for (const match of contents.matchAll(/(?:\bfrom\s*|^import\s*)['"](\.[^'"]+)['"]/gm))
    await import(pathToFileURL(path.resolve(path.dirname(file),match[1])));
}
const {loadPpoV31Inputs}=await fromRoot('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_VERSION:spatial}=await fromRoot('packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs');
const {inputs,setup}=await loadPpoV31Inputs(root);
await inputs.read(inputs.context.manifest.source.sourceRevisionRef);
assert.equal(inputs.dataset.datasetHash,'66a15120a2f995707e3b5271753c754b581050ec14665a2eb4245f2651e1ae25');
const filesInPackage=[...files].map(file=>path.relative(parent,file)).sort();
fs.writeFileSync(output,JSON.stringify({files:filesInPackage,datasetHash:inputs.dataset.datasetHash,release:inputs.context.manifest.releaseId,spatial,setup:setup.id},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({fileCount:files.size,release:inputs.context.manifest.releaseId,spatial}));

