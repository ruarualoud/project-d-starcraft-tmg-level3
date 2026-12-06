import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {canonicalWarmachineSearchJson} from '../../../portable-search-kit/reference/src/storage/content-address-v1.mjs';
import {createHost} from './adapter.mjs';
import {read,write,directory} from './native-context.mjs';
const gcd=(a,b)=>b?gcd(b,a%b):a;
const rat=(n,d=1n)=>{const g=gcd(n<0n?-n:n,d);return {n:n/g,d:d/g};};
const parse=s=>{const [n,d]=s.split('/').map(BigInt);return rat(n,d);};
const add=(a,b)=>rat(a.n*b.d+b.n*a.d,a.d*b.d);
const subtract=(a,b)=>rat(a.n*b.d-b.n*a.d,a.d*b.d);
const multiply=(a,b)=>rat(a.n*b.n,a.d*b.d);
const format=a=>a.n+'/'+a.d;
const digest=v=>createHash('sha256').update(canonicalWarmachineSearchJson(v)).digest('hex');

export function auditChanceOmission(){
  const full=read('search.json'),cold=read('independent-replay.public.json');
  assert.equal(full.exploredWithoutGaps,true);assert.equal(cold.status,'passed');assert.equal(cold.hostVersion,full.binding.host);
  const h=createHost({hideChance:true});assert.equal(h.version,full.binding.host);
  if(fs.existsSync(new URL('hidden-chance.json',directory))){
    const saved=read('hidden-chance.json');assert.equal(saved.binding.host,h.version);return saved;
  }
  const root=h.openings()[0].state,pass=h.entries(root).entries.find(e=>e.action.actionType==='pass_reaction_family_window');
  const passEdge=full.transitions.find(e=>e.from===full.root&&e.action===pass.id);
  assert.deepEqual(passEdge.probability,{numerator:'1',denominator:'1'});
  // One fresh Native prefix transition verifies the conditional state's exact identity.
  const after=h.apply(root,pass.id,'deterministic').state;assert.equal(digest(after),passEdge.afterHash);
  const node=full.policy.find(row=>row.state===passEdge.to);
  assert.equal(node.owner,h.perspective);assert.equal(node.actions.length,1);
  const action=node.actions[0];assert.equal(action.interval[0],action.interval[1]);
  const packet=h.chance(after,action.action),original=full.transitions.filter(e=>e.from===node.state&&e.action===action.action);
  assert.equal(original.length,36);assert.equal(packet.total,36);assert.equal(packet.outcomes.length,35);
  for(const outcome of packet.outcomes){
    const edge=original.find(e=>e.outcome===outcome.id);assert.ok(edge);
    assert.equal(format(parse(edge.probability.numerator+'/'+edge.probability.denominator)),format(rat(BigInt(outcome.weight),BigInt(packet.total))));
  }
  const omitted=original.filter(e=>!packet.outcomes.some(o=>o.id===e.outcome));assert.equal(omitted.length,1);
  const missing=omitted[0],continuation=full.policy.find(row=>row.state===missing.to);
  assert.equal(continuation.actions.length,1);assert.equal(continuation.actions[0].interval[0],'1/1');
  assert.equal(continuation.actions[0].interval[1],'1/1');
  // This is the same class as the independently replayed successful Native witness.
  assert.ok(full.verifiedWitness.some(e=>e.from===missing.from&&e.action===missing.action&&e.outcome===missing.outcome));
  const mass=parse(missing.probability.numerator+'/'+missing.probability.denominator),value=parse(action.interval[0]);
  const known=subtract(value,multiply(mass,parse(continuation.actions[0].interval[0]))),upper=add(known,mass);
  const interval=[format(known),format(upper)];assert.deepEqual(interval,['17/36','1/2']);
  const report={schema:'starcraft-native-graph-omission-audit/v1',binding:{...full.binding,opening:'raynor-immortal-after-pass-v1',
    depth:full.binding.depth-1,initialHash:digest(after)},root:node.state,interval,knownValue:false,exploredWithoutGaps:false,
    rootChoices:[{action:action.action,interval}],unresolved:[{key:node.state,action:action.action,reason:'unexpanded_mass',mass:missing.probability}],
    transitions:[],proof:{method:'exact value reuse from the complete same-version Native DAG; no retained Native edge re-executed',
      sourceReport:'search.json',sourceReportSha256:createHash('sha256').update(fs.readFileSync(new URL('search.json',directory))).digest('hex'),
      sourceNativeEdges:full.transitions.length,retainedChanceEdges:packet.outcomes.length,removedOutcome:missing.outcome,
      originalExactValue:action.interval[0],removedClassExactValue:'1/1',removedClassIndependentReplay:true,
      nativeConditionalPrefixReplayed:1,remainingHorizonPreserved:full.binding.depth-1},modelCalls:0};
  write('hidden-chance.json',report);console.log('hidden-chance exact Native graph audit',interval);return report;
}
