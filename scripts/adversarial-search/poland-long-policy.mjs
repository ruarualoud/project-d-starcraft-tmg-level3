import {enumerateParameters} from './adapter.mjs';
import {select,fixedParams} from './poland-policy.mjs';
import {chooseBudgetAction} from './poland-budget-policy.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

export function describe(decision,proposal){
  const {space,side}=decision;
  const entry=proposal.kind==='finite'?space.finiteActions.find(f=>f.actionKey===proposal.actionKey)?.action:
    space.parameterDomains.find(d=>d.domainId===proposal.domainId);
  if(!entry)throw Error('Proposal does not belong to this decision');
  const p=proposal.parameters??{},target=p.path?.at(-1);
  return {side,kind:entry.actionType,unit:entry.pieceId??null,point:target?[target.xMilliInches/1000,target.yMilliInches/1000]:null,
    target:p.targetUnitId??null,first:entry.chosenFirstActorSideKey??null,hash:hash(proposal),members:1+(p.placements?.length??0)};
}

const lanes=[{marker:2,response:'contest',formation:'wedge'},{marker:4,response:'contest',formation:'screen'},
  {marker:2,response:'hold',formation:'screen'},{marker:4,response:'hold',formation:'wedge'}];

export function proposalsFor(ctx,env,decision,history,prioritizeReplies){
  const proposals=new Map(),gaps=[];
  function add(proposal){if(proposal)proposals.set(hash(proposal),proposal);}
  const primary=select(ctx,env,decision,history);
  add(primary);
  // These are suggested positions to adjudicate. The two scoring obligations do not limit LegalSpace.
  if(prioritizeReplies){
    for(const lane of lanes){
      const candidate=chooseBudgetAction(ctx,env,decision,lane,history,'player1');
      add(candidate.proposal);
    }
  }
  for(const a of decision.space.finiteActions)add({kind:'finite',actionKey:a.actionKey});
  for(const domain of decision.space.parameterDomains){
    const result=enumerateParameters(domain.parameterSchema);
    if(!result.complete)gaps.push({id:domain.domainId,type:domain.actionType,unit:domain.pieceId??null});
    const candidates=result.values.length?result.values:[fixedParams(domain.parameterSchema)].filter(Boolean);
    for(const parameters of candidates)add({kind:'parameterized',domainId:domain.domainId,parameters});
  }
  const native=ctx.runtime.enumerate(env.state,{sideKey:decision.side,matchBinding:env.matchBinding});
  return {proposals:[...proposals.values()],gaps,complete:native.legalSpaceComplete===true&&!native.unsupportedDiagnostics?.length&&!gaps.length,
    diagnostics:(native.unsupportedDiagnostics??[]).length};
}

export function seedDeployments(ctx,env,decision){
  const baseline=select(ctx,env,decision,[]);
  if(describe(decision,baseline).kind!=='deploy')throw Error('Not a first-deployment decision');
  const results=new Map([[hash(baseline),baseline]]);
  for(const lane of lanes){
    const {proposal}=chooseBudgetAction(ctx,env,decision,lane,[],'player1');
    if(describe(decision,proposal).kind==='deploy')results.set(hash(proposal),proposal);
  }
  return [...results.values()];
}
