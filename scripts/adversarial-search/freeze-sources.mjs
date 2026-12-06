import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../../',import.meta.url));
const output=new URL('../../build/adversarial-search-v4/source-closure.public.json',import.meta.url);
const queue=[new URL('./native-context.mjs',import.meta.url)],seen=new Set(),files=[];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
for(let i=0;i<queue.length;i++){
  const url=queue[i],file=fileURLToPath(url);if(seen.has(file))continue;seen.add(file);
  if(!file.startsWith(root)&&file!==path.resolve(root,'../scripts/starcraft-tmg-rules-v0.mjs'))throw Error('SOURCE_DEPENDENCY_OUTSIDE_AUTHORIZED_BOUNDARY:'+file);
  const bytes=fs.readFileSync(file);files.push({ref:path.relative(root,file),bytes:bytes.length,sha256:sha(bytes)});
  if(/\.(?:mjs|js)$/.test(file))for(const match of bytes.toString('utf8').matchAll(/(?:\bfrom\s*|\bimport\s*)['"](\.[^'"]+)['"]/g))queue.push(new URL(match[1],url));
}
files.sort((a,b)=>a.ref.localeCompare(b.ref));
const report={schema:'starcraft-search-static-source-closure/v1',baseline:'ea0e75fe872e8b5a7613dc2b0a6e74ee1ebc6fd2',
  files,digest:sha(JSON.stringify(files)),scope:'static local Native dependency closure; release data is additionally bound by manifest'};
fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log('Frozen Native source closure',files.length,report.digest);
