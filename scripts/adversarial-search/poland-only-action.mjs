import {isDeepStrictEqual} from 'node:util';

export function canonicalReactionPass(core){
  const native=core.action?.sourceAction?.sourceAction,plan=native?.reactionPlan;
  return core.proposal?.kind==='parameterized'&&core.action?.actionType==='pass_reaction_family_window'
    &&native?.executorId==='official-reaction-family-adapter-v1'&&native.executorVersion==='1.0.0'
    &&native.actionType===core.action.actionType&&plan?.effectKind==='pass'
    &&plan.schema==='starcraft_tmg_official_reaction_family_plan_v1'&&plan.actionType===native.actionType
    &&isDeepStrictEqual(plan.canonicalParameters,{})&&isDeepStrictEqual(core.proposal.parameters,{});
}

export function canonicalFinishActivation(core){
  const native=core.action?.sourceAction?.sourceAction;
  return core.proposal?.kind==='parameterized'&&isDeepStrictEqual(core.proposal.parameters,{})&&
    core.action.actionType==='finish_activation'&&native?.actionType===core.action.actionType&&
    native.executorId==='starcraft-tmg-official-selected-roster-ability-runtime-v1'&&native.executorVersion==='1.3.2'&&
    native.pieceId===core.action.pieceId&&native.sideKey===core.action.sideKey&&native.phase===core.action.phase;
}

function finishDomainMatches(core,domain){
  if(!canonicalFinishActivation(core)||domain.rulesTruth!=='official_selected_roster_finish_activation_domain'||
    domain.parameterKind!=='official_selected_roster_finish_activation_v1')return false;
  let original=domain;
  while(original.sourceDomain)original=original.sourceDomain;
  const action=core.action.sourceAction.sourceAction;
  return original.domainId===action.domainId&&original.executorId===action.executorId&&
    original.executorVersion===action.executorVersion&&original.pieceId===action.pieceId&&
    original.sideKey===action.sideKey&&isDeepStrictEqual(original.parameterSchema,{type:'object',required:[]});
}

// A compulsory choice has zero impact even if its absolute value is open.
export function certifyOnlyAction(study,env,decision,core){
  const {space,side}=decision;
  const finite=space.finiteActions.length,domains=space.parameterDomains.length;
  if(finite+domains!==1||core.preStateHash!==env.stateHash)return null;
  if(finite&&(core.proposal.kind!=='finite'||core.proposal.actionKey!==space.finiteActions[0].actionKey))return null;
  let singleton;
  if(domains){
    const domain=space.parameterDomains[0];
    if(domain.domainId!==core.proposal?.domainId||domain.sideKey!==side)return null;
    if(canonicalReactionPass(core)){
      const plan=core.action.sourceAction.sourceAction.reactionPlan;
      if(domain.rulesTruth!=='official_current_product_reaction_pass_domain'||
        domain.actionType!==plan.actionType||domain.windowHash!==plan.windowHash)return null;
      singleton='official_reaction_pass_v1';
    }else if(finishDomainMatches(core,domain)){
      singleton='official_finish_activation_v1';
    }else return null;
  }
  if(env.matchBinding.rulesRuntimeBinding?.legalSpaceComplete!==true)return null;
  const menu=seat=>study.runtime.enumerate(env.state,{sideKey:seat,matchBinding:env.matchBinding});
  const active=menu(side),other=menu(side==='player1'?'player2':'player1');
  if([active,other].some(m=>m.legalSpaceComplete!==true||m.unsupportedDiagnostics?.length))return null;
  if(active.candidates.length!==finite||active.parameterDomains.length!==domains||other.candidates.length||other.parameterDomains.length)return null;
  if(domains&&active.parameterDomains[0].domainId!==core.proposal.domainId)return null;
  return {state:env.stateHash,binding:env.matchBindingHash,legalSpace:space.legalSpaceHash,side,proposal:core.proposalHash,
    action:core.action.actionType,finiteActions:finite,parameterDomains:domains,otherSeatActions:0,impactPoints:[0,0],
    ...(domains?{nativeSingleton:singleton,domain:core.proposal.domainId}: {})};
}
