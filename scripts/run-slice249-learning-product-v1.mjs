import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
// The adapter module is a trusted Host composition (same instance used by Web),
// not a model-supplied path. No direct alternate model/Rules implementation here.
const [adapterFile,command,inputFile]=process.argv.slice(2);
if(!adapterFile||!['start','step','status','resume','rollback','selected','revise-wiki'].includes(command)||!inputFile)
  throw Error('Usage: node run-slice249-learning-product-v1.mjs HOST_ADAPTER.mjs start|step|status|resume|rollback|selected|revise-wiki INPUT.json');
const {createLearningProductHostV1}=await import(pathToFileURL(path.resolve(adapterFile)).href);
const host=await createLearningProductHostV1();
try {
  const input=JSON.parse(await fs.readFile(inputFile,'utf8')),p=host.product;
  const result=command==='start'?await p.start(input):command==='step'?await p.advance(input.id)
    :command==='resume'?await p.resume(input.id):command==='rollback'?await p.rollback(input)
    :command==='revise-wiki'?await p.reviseWikiCandidate(input):command==='selected'?await p.selected(input):await p.read(input.id);
  console.log(JSON.stringify(command==='selected'?result:p.status(result)));
}finally{await host.close?.();}
