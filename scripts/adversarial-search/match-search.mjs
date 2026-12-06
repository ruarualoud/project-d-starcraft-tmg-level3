import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {search} from '../../../portable-search-kit/lib/search.mjs';
import {makeMatchHost} from './match-host.mjs';

const base=fileURLToPath(new URL('../../build/adversarial-full-match-v1/',import.meta.url));
const [plan='challenge',budget='108',fromRun]=process.argv.slice(2);
assert.ok(['baseline','challenge'].includes(plan));
const edgeBudget=Number(budget);
assert.ok(Number.isSafeInteger(edgeBudget) && edgeBudget>0);
const read=(name)=>JSON.parse(fs.readFileSync(name,'utf8'));
let start,parent;
if(fromRun){
  assert.ok(path.basename(fromRun)===fromRun);
  const source=path.join(base,fromRun), receipt=read(path.join(source,'result.json'));
  start=read(path.join(source,'ending.json'));
  parent={run:fromRun,ref:createHash('sha256').update(JSON.stringify(start)).digest('hex'),root:receipt.root};
  assert.ok(receipt.endingRef===parent.ref);
}
fs.mkdirSync(base,{recursive:true});
const dir=fs.mkdtempSync(path.join(base,(start?'ending-':'factory-')+plan+'-'));
const edges=[],begin=performance.now();
let endingRef;
function observe(row,after){
  edges.push(row);
  fs.appendFileSync(path.join(dir,'edges.jsonl'),JSON.stringify(row)+'\n');
  if(!start && !endingRef && after.round===5 && after.phase==='combat' && !after.gameOver){
    fs.writeFileSync(path.join(dir,'ending.json'),JSON.stringify(after));endingRef=row.to;
  }
  if(edges.length%10===0 || row.result)console.log(edges.length,row.round,row.phase,row.actionType,row.result?.result??'');
}
const host=makeMatchHost({plan,start,observe});
const limits={depth:start?24:128,edgeBudget,reverseBudget:0};
const report=search(()=>host,limits);
fs.writeFileSync(path.join(dir,'search.json'),JSON.stringify(report));
const root=host.openings()[0].state.ref;
const result={root,version:host.version,parent,plan,limits,interval:report.interval,known:report.knownValue,
  uniqueStates:new Set([root,...edges.map(e=>e.to)]).size,edges:edges.length,
  choices:report.rootChoices,gaps:Object.fromEntries([...new Set(report.unresolved.map(g=>g.reason))].map(reason=>[reason,report.unresolved.filter(g=>g.reason===reason).length])),
  terminals:edges.filter(e=>e.result).map(e=>({ref:e.to,revision:e.revision,...e.result})),endingRef,
  elapsedSeconds:(performance.now()-begin)/1000,peakRSSKiB:process.resourceUsage().maxRSS,
  trainingTruth:false,eligibleForTraining:false,modelCalls:0};
fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify(result,null,2)+'\n');
console.log(dir,JSON.stringify({interval:result.interval,edges:edges.length,terminals:result.terminals.length,gaps:result.gaps}));

