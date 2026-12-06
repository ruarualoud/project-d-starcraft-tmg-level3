import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {deflateSync,inflateSync} from 'node:zlib';
import {search} from '../../../portable-search-kit/lib/search.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {context,read,save} from './poland-runtime.mjs';
import {adjudicate} from './match-host.mjs';
import {enumerateParameters} from './adapter.mjs';
import {goalOperators,rollKernel as spec,reverseEvidence} from './poland-regress.mjs';

const mode=process.argv[2]??'deployment';
assert.ok(['deployment','attack','late'].includes(mode));
const ctx=context({reuse:false});
const root=read((mode==='late'?'ending':mode)+'-key.json').env;
const journal=read(mode+'-branch-journal.json');
const edgesByState=new Map(),nodes=new Map(),references=new Map();
for(const receipt of journal){
  if(!edgesByState.has(receipt.preStateHash))edgesByState.set(receipt.preStateHash,new Map());
  edgesByState.get(receipt.preStateHash).set(receipt.proposalHash,receipt);
  references.set(receipt.previousJournalHash,(references.get(receipt.previousJournalHash)||0)+1);
}
// All graph edges come from a referee receipt replayed below. Missing choices and dice
// stay explicit in the portable solver. A win on the filmed board is never a label.
function describe(env){
  const id=env.stateHash;
  if(nodes.has(id))return;
  const terminal=adjudicate(env.state),value=terminal?.value??null;
  if(value!==null){nodes.set(id,{value,outcome:terminal.result});return;}
  const d=ctx.menu(env),edges=edgesByState.get(id)||new Map();
  let complete=false;
  if(edges.size){
    const native=ctx.runtime.enumerate(env.state,{sideKey:d.side,matchBinding:env.matchBinding});
    complete=native.legalSpaceComplete===true&&!native.unsupportedDiagnostics?.length;
    for(const f of d.space.finiteActions){
      if(!edges.has(hash({kind:'finite',actionKey:f.actionKey})))complete=false;
    }
    for(const domain of d.space.parameterDomains){
      const p=enumerateParameters(domain.parameterSchema);
      if(!p.complete||!p.values.every(parameters=>edges.has(hash({kind:'parameterized',domainId:domain.domainId,parameters}))))complete=false;
    }
  }
  nodes.set(id,{value,owner:d.side,complete});
}
const packed=new Map();
function remember(env){
  if(references.has(env.journalHeadHash)){
    packed.set(env.journalHeadHash,deflateSync(Buffer.from(JSON.stringify(env)),{level:1}));
  }
}
describe(root);
remember(root);
for(const [i,r] of journal.entries()){
  assert.ok(packed.has(r.previousJournalHash),'Missing signed branch parent '+i);
  const before=JSON.parse(inflateSync(packed.get(r.previousJournalHash)));
  assert.equal(before.stateHash,r.preStateHash);
  const result=ctx.engine.replay({initialEnvelope:before,journal:[r]});
  assert.ok(result.ok,JSON.stringify(result.error));
  assert.equal(result.envelope.stateHash,r.postStateHash);
  describe(result.envelope);
  remember(result.envelope);
  references.set(r.previousJournalHash,references.get(r.previousJournalHash)-1);
  if(!references.get(r.previousJournalHash))packed.delete(r.previousJournalHash);
}
const goal='player1-outright-match-win';
const winning=side=>new Set([...nodes.entries()].filter(([,n])=>n.outcome===side).map(([ref])=>ref));
const host={goal,perspective:'player1',opponent:'player2',version:hash([root.matchBindingHash,root.stateHash,journal.map(r=>r.journalHash)]),
  openings:()=>[{id:mode,state:{ref:root.stateHash}}],terminal:s=>nodes.get(s.ref).value,
  owner:s=>nodes.get(s.ref).owner,
  menu:s=>({actions:[...(edgesByState.get(s.ref)?.keys()||[])],complete:nodes.get(s.ref).complete}),
  chance:(s,a)=>spec(edgesByState.get(s.ref).get(a)),
  apply:(s,a,outcome)=>{const receipt=edgesByState.get(s.ref).get(a);
    assert.ok(spec(receipt).outcomes.some(o=>o.id===outcome));
    return {state:{ref:receipt.postStateHash},event:receipt.eventsHash};},
  ...goalOperators(goal,winning('player1'),journal)};
const limits={depth:24,edgeBudget:Math.max(1,journal.length*2),reverseBudget:Math.max(1,journal.length*2)};
const result=search(()=>host,limits);
let opposingInterval=null,opposingReverse=null;
if(mode==='late'){
  const opposingGoal='player2-outright-match-win';
  const terminal=s=>{const n=nodes.get(s.ref);return n.value===null?null:Number(n.outcome==='player2');};
  const other={...host,version:hash([host.version,opposingGoal]),goal:opposingGoal,perspective:'player2',opponent:'player1',
    terminal,...goalOperators(opposingGoal,winning('player2'),journal)};
  const opposing=search(()=>({...other}),limits);
  opposingInterval=opposing.interval;
  opposingReverse=reverseEvidence(opposing);
}
const digest=createHash('sha256').update(JSON.stringify(journal.map(r=>r.journalHash))).digest('hex');
save('kit-'+mode+'.public.json',{root:root.stateHash,rev:root.stateRevision,limits,verifiedReceipts:journal.length,
  journalDigest:digest,states:nodes.size,interval:result.interval,exact:result.knownValue,
  rootChoices:result.rootChoices,opposingInterval,reverse:reverseEvidence(result),opposingReverse,
  terminalResults:[...new Set([...nodes.values()].map(n=>n.outcome).filter(Boolean))],
  missing:Object.fromEntries([...new Set(result.unresolved.map(x=>x.reason))].map(k=>[k,result.unresolved.filter(x=>x.reason===k).length])),
  traversed:result.transitions.length,trainingTruth:false});
console.log(mode,result.interval,'verified',journal.length,'receipts');
