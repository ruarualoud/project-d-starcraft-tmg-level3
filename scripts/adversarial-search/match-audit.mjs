import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {makeMatchHost} from './match-host.mjs';
import {evaluateWarmachineExactOwnerChanceDagV1 as evaluate} from '../../../portable-search-kit/reference/src/search/exact-owner-chance-dag-value-v1.mjs';
const base=fileURLToPath(new URL('../../build/adversarial-full-match-v1/',import.meta.url));
const allNames=process.argv.slice(2);
const holdNames=allNames.filter(n=>n.startsWith('hold-'));
const names=allNames.filter(n=>!holdNames.includes(n));
assert.ok(holdNames.length===2 && holdNames.every(n=>path.basename(n)===n));
assert.ok(names.length && names.every(n=>n && path.basename(n)===n));
const dirs=names.map(n=>path.join(base,n));
const get=(dir,file)=>JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));
const runs=dirs.map(dir=>get(dir,'result.json'));
const factory=runs.filter(r=>!r.parent);
assert.equal(new Set(factory.map(r=>r.root)).size,1);
const root=factory[0].root;
const refDigest=ref=>createHash('sha256').update(JSON.stringify({ref})).digest('hex');
const nodes=new Map(), terminals=new Map(), facts=[];
const outcomesByAction=new Map();
function addFact(e){
  if(e.result){
    if(terminals.has(e.to))assert.deepEqual(terminals.get(e.to),e.result);
    terminals.set(e.to,e.result);
  }
  const k=e.from+'|'+e.id;
  if(!outcomesByAction.has(k))outcomesByAction.set(k,new Map());
  const outcomes=outcomesByAction.get(k);
  if(outcomes.has(e.outcome)){
    const previous=outcomes.get(e.outcome);
    for(const key of ['to','owner','total','eventHash','revision'])assert.equal(previous[key],e[key]);
  }else {outcomes.set(e.outcome,e);facts.push(e);}
}
for(const [i,dir] of dirs.entries()){
  const run=runs[i], search=get(dir,'search.json'), refs=new Map([[search.root,run.root]]);
  assert.equal(search.binding.host,run.version);
  if(run.parent){
    const parent=runs[names.indexOf(run.parent.run)];
    assert.ok(parent && parent.endingRef===run.root && parent.root===root);
  }
  const start=run.parent?get(path.join(base,run.parent.run),'ending.json'):undefined;
  const fresh=makeMatchHost({plan:run.plan,start});
  assert.equal(fresh.version,run.version);
  assert.equal(fresh.openings()[0].state.ref,run.root);
  const journal=fs.readFileSync(path.join(dir,'edges.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(journal.length,search.transitions.length);
  for(const [j,e] of journal.entries()){
    const step=search.transitions[j];
    assert.ok(e.id===step.action && e.owner===step.owner && e.outcome===step.outcome && e.eventHash===step.eventHash);
    assert.equal(refDigest(e.from),step.beforeHash);
    assert.equal(refDigest(e.to),step.afterHash);
    assert.equal(String(e.total),step.probability.denominator);
    assert.equal(step.probability.numerator,'1');
    for(const [key,ref] of [[step.from,e.from],[step.to,e.to]]){
      if(key==='@unknown') continue;
      assert.ok(!refs.has(key)||refs.get(key)===ref);refs.set(key,ref);
    }
    addFact(e);
  }
  for(const row of search.policy){
    const ref=refs.get(row.state);
    assert.ok(ref);
    const old=nodes.get(ref)??{ref,owner:row.owner,complete:false,actions:new Set()};
    assert.equal(old.owner,row.owner);
    old.complete ||= !row.actions.some(a=>a.action==='@unlisted');
    for(const a of row.actions)if(a.action!=='@unlisted')old.actions.add(a.action);
    nodes.set(ref,old);
  }
}
const holds=holdNames.map(n=>{
  const dir=path.join(base,n), record=get(dir,'policy.json'), replay=get(dir,'replay.json');
  assert.equal(replay.status,'replayed');
  assert.equal(replay.hostVersion,record.hostVersion);
  assert.equal(replay.steps,record.rows.length);
  assert.equal(replay.root,record.root);
  assert.deepEqual(replay.result,record.result);
  return record;
});
assert.equal(new Set(holds.map(h=>h.plan)).size,2);
assert.equal(new Set(factory.map(f=>f.plan)).size,2);
for(const hold of holds){
  assert.equal(hold.root,root);
  assert.equal(hold.hostVersion,factory.find(f=>f.plan===hold.plan).version);
  let current=root;
  for(const e of hold.rows){
    assert.equal(current,e.from);current=e.to;
    const node=nodes.get(e.from)??{ref:e.from,owner:e.owner,complete:false,actions:new Set()};
    assert.equal(node.owner,e.owner);
    node.complete ||= e.menuComplete && e.actionCount===1;
    node.actions.add(e.id);nodes.set(e.from,node);addFact(e);
  }
  assert.deepEqual(hold.rows.at(-1).result,hold.result);
}
const unknown='@unknown';
const edges=[],add=(from,key,to,n=1,d=1)=>edges.push({fromStateHash:from,toStateHash:to,actionKey:key,probability:{numerator:String(n),denominator:String(d)}});
for(const node of nodes.values()){
  if(!node.complete)add(node.ref,'@unlisted',unknown);
  for(const action of node.actions){
    const known=[...(outcomesByAction.get(node.ref+'|'+action)?.values()??[])];
    if(!known.length){add(node.ref,action,unknown);continue;}
    const total=known[0].total;
    assert.ok(known.length<=total && known.every(e=>e.total===total));
    for(const e of known)add(node.ref,action,nodes.has(e.to)||terminals.has(e.to)?e.to:unknown,1,total);
    if(known.length<total)add(node.ref,action,unknown,total-known.length,total);
  }
}
const metrics=new Map([[unknown,{winLow:0,winHigh:1,pointsLow:0,pointsHigh:2}]]);
for(const [ref,t] of terminals){
  const pts={player1:2,draw:1,player2:0}[t.result];
  assert.ok(Number.isInteger(pts) && !nodes.has(ref));
  metrics.set(ref,{winLow:t.value,winHigh:t.value,pointsLow:pts,pointsHigh:pts});
}
const graph={nodes:[...nodes.values()].map(n=>({stateHash:n.ref,decisionKind:'owned_choice',decisionOwnerSideKey:n.owner})),edges};
function evaluateFrom(ref){
  assert.ok(nodes.has(ref)||terminals.has(ref),'Requested position is outside the observed graph');
  const keys=['winLow','winHigh','pointsLow','pointsHigh'];
  const r=evaluate({...graph,rootBranches:[{actionKey:'entry',successors:[{stateHash:ref,probability:{numerator:'1',denominator:'1'}}]}]},
    {perspectiveSideKey:'player1',terminalMetricByStateHash:metrics,objectives:keys.map(k=>({objectiveKey:k,dimensionKeys:[k]}))});
  assert.ok(r.exactComplete,r.issues.join(','));
  const values=r.objectives.map((o,i)=>{const {numerator,denominator}=o.bestRootValue[keys[i]];return numerator+'/'+denominator;});
  return {ref,winProbability:values.slice(0,2),matchPointsOutOfTwo:values.slice(2),backupHash:r.valueReportHash};
}
const results=dirs.flatMap((dir,i)=>{
  if(runs[i].parent)return [];
  const replay=get(dir,'replay.json');
  assert.equal(replay.hostVersion,runs[i].version);
  return [{plan:runs[i].plan,...replay}];
});
assert.ok(results.every(r=>r.root===root && r.status==='replayed') && new Set(results.map(r=>r.plan)).size===2);
const fixedOrder=[...results].sort((a,b)=>({player1:2,draw:1,player2:0}[a.result.result]-{player1:2,draw:1,player2:0}[b.result.result]));
const points={player1:2,draw:1,player2:0};
const rowNames=['advance','hold'],colNames=['baseline','challenge'];
const matrix=[results,holds].map(rows=>colNames.map(col=>rows.find(r=>r.plan===col).result));
const maxMin=Math.max(...matrix.map(row=>Math.min(...row.map(r=>points[r.result]))));
const minMax=Math.min(...colNames.map((_,i)=>Math.max(...matrix.map(row=>points[row[i].result]))));
// With the two policies fixed, the replayed first variation is a cylinder of
// known probability under the real dice kernel. Leave every other outcome free.
const portfolioDiceBounds=[results,holds].map((group,i)=>colNames.map(col=>{
  const entry=group.find(r=>r.plan===col);
  const runPath=dirs[runs.findIndex(r=>!r.parent && r.plan===col)];
  const rows=i===1?entry.rows:fs.readFileSync(path.join(runPath,'edges.jsonl'),'utf8')
    .trim().split('\n').slice(0,entry.steps).map(JSON.parse);
  assert.deepEqual(rows.at(-1).result,entry.result);
  const denominator=rows.reduce((v,r)=>v*BigInt(r.total),1n);
  const earned=BigInt(points[entry.result.result]);
  return {rawPathProbability:'1/'+denominator,
    normalizedScoreBounds:[earned+'/'+(2n*denominator),(2n*(denominator-1n)+earned)+'/'+(2n*denominator)]};
}));
const frontier={};
for(const e of facts){
  for(const type of e.omitted){
    (frontier[type]??=new Set()).add(e.from);
  }
}
const binding=JSON.parse(fs.readFileSync(path.join(base,'..','adversarial-search-v4','acceptance.public.json'))).binding;
const report={runs:allNames,rules:{runtime:binding.runtimeHash,manifest:binding.manifestHash,nativeSourceClosure:binding.nativeSourceClosure},
  root:evaluateFrom(root),endings:[...new Set(factory.map(r=>r.endingRef))].map(evaluateFrom),
  uniqueNativeEdges:facts.length,nativeTerminals:terminals.size,unclosedMenus:[...nodes.values()].filter(n=>!n.complete).length,
  incompleteParameterDomains:Object.fromEntries(Object.entries(frontier).map(([key,refs])=>[key,refs.size])),
  sampledDice:facts.filter(e=>e.total>1).map(e=>e.total).filter((n,i,a)=>a.indexOf(n)===i),
  firstBranches:results,minimumForFixedOpponentPortfolio:fixedOrder[0].result,
  bestTestedPolicies:fixedOrder.filter(r=>r.result.result===fixedOrder[0].result.result).map(r=>r.plan),
  restrictedPortfolio:{rowNames,colNames,matrix,points,maxMin,minMax,pureSaddle:maxMin===minMax,
    perPairNaturalDiceBounds:portfolioDiceBounds,
    chance:'fixed first raw vector per action, no frequency inference'},
  modelCalls:0,trainingTruth:false,eligibleForTraining:false};
const dir=fs.mkdtempSync(path.join(base,'audit-'));
fs.writeFileSync(path.join(dir,'audit.public.json'),JSON.stringify(report,null,2));
console.log(dir,JSON.stringify(report));

