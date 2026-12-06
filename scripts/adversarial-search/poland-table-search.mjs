import fs from 'node:fs';
import {setImmediate as yieldToTable} from 'node:timers/promises';
import {search} from '../../../portable-search-kit/lib/search.mjs';
import {terminalStateValues} from './poland-terminal-outcome.mjs';
import {goalOperators,rollKernel} from './poland-regress.mjs';
import {enumerateParameters} from './adapter.mjs';
import {fixedParams} from './poland-policy.mjs';
import {directory} from './poland-budget-root.mjs';
import {read} from './poland-runtime.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const unknown=['0/1','1/1'];
export function indexEvidence(match){
  const positions=new Map(),choices=new Map();
  for(const id of ['opening-01','round-five-01']){
    const file=new URL(id+'/report.public.json',directory);
    if(!fs.existsSync(file))continue;
    const r=JSON.parse(fs.readFileSync(file));if(r.binding.matchBinding!==match)continue;
    for(const [ref,p] of Object.entries(r.positions??{})){
      positions.set(ref,p.interval);
      for(const a of p.actions??[])choices.set(ref+'/'+a.action,a.interval);
    }
    for(const c of r.after.player1.rootChoices)choices.set(r.binding.root+'/'+c.action,c.interval);
  }
  const source=read('ending-key.json').env;
  if(source.matchBindingHash===match){
    const ending=read('kit-late.public.json'),late=read('late-analysis.public.json');
    if(ending.root!==source.stateHash||late.hash!==source.stateHash)throw Error('Late proof root changed');
    positions.set(ending.root,ending.interval);
    for(const a of ending.rootChoices)choices.set(ending.root+'/'+a.action,a.interval);
    for(const [ref,range] of Object.entries(late.provedStates??{})){
      if(range.length===2&&range.every(v=>v===0||v===1))positions.set(ref,range.map(v=>v+'/1'));
    }
  }
  return {state:ref=>positions.get(ref)??unknown,action:(ref,id)=>choices.get(ref+'/'+id)??unknown};
}

function continuations(ctx,env){
  const decision=ctx.menu(env),{space,side}=decision;
  const native=ctx.runtime.enumerate(env.state,{sideKey:side,matchBinding:env.matchBinding});
  let complete=native.legalSpaceComplete===true&&!native.unsupportedDiagnostics?.length;
  const proposals=space.finiteActions.map(f=>({kind:'finite',actionKey:f.actionKey}));
  for(const d of space.parameterDomains){
    const options=enumerateParameters(d.parameterSchema);
    if(!options.complete)complete=false;
    const params=options.values.length?options.values:[fixedParams(d.parameterSchema)].filter(Boolean);
    for(const parameters of params)proposals.push({kind:'parameterized',domainId:d.domainId,parameters});
  }
  return {decision,proposals,complete};
}
export async function analyzeAction(ctx,env,decision,proposal,evidence,budget){
  // The root is conditional on the one action the human is comparing. Descendants keep every missing action unknown.
  const graph=new Map(),frontier=[],receipts=[],wins=new Set(),values=new Map(),visited=new Set();
  const seat=decision.side,root=env.stateHash;
  const counter={edges:0,unlisted:0,unchartedDice:0};
  function known(e){
    const terminal=terminalStateValues(e.state);
    const v=terminal?terminal.player1:evidence.state(e.stateHash);
    return v[0]===v[1]&&['0/1','1/1'].includes(v[0])?Number(v[0]==='1/1'):null;
  }
  function take(e,d,p,node,discount){
    const {envelope:child,receipt:r}=ctx.commit(e,d,p,'table-analysis-'+hash([e.journalHeadHash,p]));
    const k=rollKernel(r);
    receipts.push(r);counter.edges++;
    node.actions.set(r.proposalHash,{kernel:k,child:child.stateHash,events:r.eventsHash});
    if(k.total>k.outcomes.length)counter.unchartedDice++;
    const v=known(child);
    if(v!==null){values.set(child.stateHash,v);if(v)wins.add(child.stateHash);}
    else if(!child.state.gameOver&&!visited.has(child.stateHash)){visited.add(child.stateHash);frontier.push({e:child,discount});}
    return r.proposalHash;
  }
  const initial={side:seat,complete:true,actions:new Map()};graph.set(root,initial);
  const id=take(env,decision,proposal,initial,0);
  for(let i=0;i<frontier.length&&counter.edges<budget;i++){
    const {e,discount}=frontier[i];if(discount>=6)continue;
    const {decision:d,proposals,complete}=continuations(ctx,e);
    const node={side:d.side,complete,actions:new Map()};graph.set(e.stateHash,node);
    for(let j=0;j<proposals.length;j++){
      if(counter.edges>=budget){node.complete=false;break;}
      await yieldToTable();
      if(proposals[j].kind==='parameterized'){
        const domain=d.space.parameterDomains.find(x=>x.domainId===proposals[j].domainId);
        try{ctx.runtime.instantiate(e.state,domain,proposals[j].parameters,{matchBinding:e.matchBinding});}
        catch{node.complete=false;continue;}
      }
      try{take(e,d,proposals[j],node,discount+1);}
      catch(err){if(!/preview .*PROPOSAL_INVALID|preview .*PARAMETER/.test(err.message))throw err;node.complete=false;}
    }
    if(!node.complete)counter.unlisted++;
  }
  const goal='player1-outright-win';
  const host={version:env.matchBindingHash,goal,perspective:'player1',opponent:'player2',openings:()=>[{id:'selected',state:{ref:root}}],
    terminal:s=>values.get(s.ref)??null,owner:s=>graph.get(s.ref)?.side??'player1',
    menu:s=>{const n=graph.get(s.ref);return {actions:n?[...n.actions.keys()]:[],complete:!!(n?.complete&&n.actions.size)};},
    chance:(s,a)=>graph.get(s.ref).actions.get(a).kernel,
    apply:(s,a)=>{const n=graph.get(s.ref).actions.get(a);return {state:{ref:n.child},event:n.events};},
    ...goalOperators(goal,wins,receipts)};
  const proof=search(()=>host,{depth:8,edgeBudget:budget+1,reverseBudget:budget*2+2});
  const prior=evidence.action(root,id);
  function cmp(x,y){const [a,b]=x.split('/').map(BigInt),[c,d]=y.split('/').map(BigInt);return a*d-c*b;}
  const interval=[cmp(prior[0],proof.interval[0])>0n?prior[0]:proof.interval[0],cmp(prior[1],proof.interval[1])<0n?prior[1]:proof.interval[1]];
  if(cmp(interval[0],interval[1])>0n)throw Error('Inconsistent proof intervals');
  const receiptByAction = new Map(receipts.map(r => [r.preStateHash + '/' + r.proposalHash, r]));
  const stateByNode = new Map();
  for (const step of proof.transitions) {
    const row = receipts.find(r => r.proposalHash === step.action && hash({ref:r.preStateHash}) === step.beforeHash);
    if (row) stateByNode.set(step.from, row.preStateHash);
  }
  const replies = proof.policy.flatMap(position => {
    if (position.owner === seat) return [];
    const pre = stateByNode.get(position.state);
    return position.actions.flatMap(choice => {
      const r = receiptByAction.get(pre + '/' + choice.action);
      return r ? [{pre, side:position.owner, action:choice.action, kind:r.action.actionType,
        unit:r.action.pieceId ?? null, interval:choice.interval}] : [];
    });
  });
  return {interval,replies,...counter,unresolved:[...new Set(proof.unresolved.map(x=>x.reason))]};
}
