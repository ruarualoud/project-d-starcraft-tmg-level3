import {isDeepStrictEqual as same} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

export function endingOptions(menu){
  const options=menu.finite.map(({actionKey,kind,piece})=>({proposal:{kind:'finite',actionKey},kind,piece}));
  for(const d of menu.domains){
    const schema=d.schema;
    let parameters;
    if(d.kind==='finish_activation'&&d.parameterKind==='official_selected_roster_finish_activation_v1'&&
       d.truth==='official_selected_roster_finish_activation_domain'&&same(schema,{type:'object',required:[]})&&
       d.executor==='starcraft-tmg-official-selected-roster-ability-runtime-v1'&&d.version==='1.3.2'){
      parameters=[{}];
    }else if(d.kind==='pass_reaction_family_window'&&d.parameterKind==='official_reaction_family_choice_v1'&&
       d.truth==='official_current_product_reaction_pass_domain'&&same(schema,{type:'object',required:[]})&&
       d.executor==='official-reaction-family-adapter-v1'&&d.version==='1.0.0'){
      // This executor canonicalizes every accepted pass to the empty parameter object.
      parameters=[{}];
    }else if((d.fixedPhotonPayment||d.fixedInfantryPayment)&&d.kind==='resolve_reaction_family_ability'&&
       d.parameterKind==='official_reaction_family_choice_v1'&&d.truth==='official_current_product_reaction_parameter_domain'&&
       d.executor==='official-reaction-family-adapter-v1'&&d.version==='1.0.0'&&
       same(schema,{type:'object',required:['paymentCardInstanceIds'],paymentCardInstanceIds:{const:[]},followupTargetUnitId:null})){
      // This component rejects keys outside required. The adapter accepts one normalized payment for this source.
      parameters=[{paymentCardInstanceIds:[]}];
    }else if(d.kind==='resolve_characteristic_status_ability'&&d.parameterKind==='official_characteristic_status_family_plan_v1'&&
       d.truth==='official_current_product_characteristic_status_parameter_domain'&&
       d.executor==='official-characteristic-status-family-adapter-v1'&&d.version==='1.1.0'&&
       schema.type==='object'&&same(schema.required,['activeUnitId','paymentCardInstanceIds'])&&
       Object.keys(schema).every(k=>['type','required','activeUnitId','paymentCardInstanceIds'].includes(k)||k==='targetUnitId'&&schema[k]===null)&&
       schema.activeUnitId?.const===d.piece&&Array.isArray(schema.paymentCardInstanceIds?.enum)&&
       schema.paymentCardInstanceIds.enum.every(cards=>Array.isArray(cards)&&cards.every(c=>typeof c==='string'))){
      parameters=schema.paymentCardInstanceIds.enum.map(cards=>({activeUnitId:d.piece,paymentCardInstanceIds:cards}));
    }else if(d.kind==='choose_ranged_tough_armour'&&d.parameterKind==='official_ranged_tough_selection_v1'&&
      d.executor==='starcraft-tmg-ranged-precision-choice-v1'&&d.version==='3.0.0'){
      const pick=schema.convertedFailedArmourDieIndices,indices=pick?.items?.enum;
      if(!Array.isArray(indices)||!indices.length||!indices.every(i=>Number.isSafeInteger(i)&&i>=0)||
        new Set(indices).size!==indices.length||!same(schema,{type:'object',required:['convertedFailedArmourDieIndices'],
          convertedFailedArmourDieIndices:{type:'array',uniqueItems:true,maxItems:1,items:{enum:indices}}}))return null;
      parameters=[{convertedFailedArmourDieIndices:[]},...indices.map(i=>({convertedFailedArmourDieIndices:[i]}))];
    }else if(d.kind==='ranged_attack'&&d.truth==='official_defender_owned_ranged_casualty_selection'&&
      d.parameterKind==='official_selected_roster_ranged_casualty_selection_v1'&&
      d.executor==='starcraft-tmg-official-selected-roster-ranged-action-runtime-v1'&&d.version==='1.9.0'&&
      schema.type==='object'&&same(schema.required,['casualtySelectionHash'])&&
      same(Object.keys(schema).sort(),['casualtySelectionHash','required','type'])&&
      same(Object.keys(schema.casualtySelectionHash??{}),['enum'])){
      const choices=schema.casualtySelectionHash.enum;
      if(!Array.isArray(choices)||!choices.length||choices.some(value=>typeof value!=='string'||!/^[a-f0-9]{64}$/.test(value))||
        new Set(choices).size!==choices.length)return null;
      parameters=choices.map(casualtySelectionHash=>({casualtySelectionHash}));
    }else return null;
    for(const p of parameters)options.push({proposal:{kind:'parameterized',domainId:d.id,parameters:p},kind:d.kind,piece:d.piece,ability:d.ability});
  }
  return options;
}

export function endingEntries(space,{originalPhotonPayment=true,originalInfantryPayment=true}={}){
  const finite=space.finiteActions.map(a=>({actionKey:a.actionKey,kind:a.action.actionType,piece:a.action.pieceId??null}));
  const domains=space.parameterDomains.map(d=>{
    let inner=d;while(inner.sourceDomain)inner=inner.sourceDomain;
    const wrapper=d.sourceDomain;
    const strictPhoton=d.definitionId==='card:overcharged_nexus/photon-overcharge-any@1'&&d.effectKind==='reserve_entry_hits'&&
      d.executorId==='starcraft-tmg-official-current-product-match-runtime-v1'&&d.executorVersion==='1.2.0'&&
      d.sourceRuntimeKind==='release_native'&&wrapper?.executorId==='starcraft-tmg-characteristic-status-component-v2'&&
      (wrapper.executorVersion==='3.286.0'||originalPhotonPayment&&wrapper.executorVersion==='3.219.0')&&
      wrapper.sourceRuntimeKind==='reaction'&&wrapper.sourceDomain===inner&&
      inner.definitionId===d.definitionId&&wrapper.definitionId===d.definitionId&&same(inner.parameterSchema,d.parameterSchema);
    const infantry=originalInfantryPayment&&d.definitionId==='card:engineering_bay/infantry-armor-any@2'&&
      d.executorId==='starcraft-tmg-official-current-product-match-runtime-v1'&&d.executorVersion==='1.2.0'&&d.sourceRuntimeKind==='release_native'&&
      wrapper?.executorId==='starcraft-tmg-characteristic-status-component-v2'&&wrapper.executorVersion==='3.219.0'&&wrapper.sourceRuntimeKind==='precision'&&
      wrapper.sourceDomain===inner&&[d,wrapper,inner].every(v=>v.definitionId===d.definitionId&&
        v.sourceFeatureHash==='1fba699a9521ce84d26b29801521f60f60503dcdbe8cfb8b2dc96f5c17f964ec'&&
        v.effectKind==='armour_tough'&&v.constraints?.triggerKind==='before_armour_roll'&&same(v.parameterSchema,d.parameterSchema));
    return {...(strictPhoton?{fixedPhotonPayment:true}:{}),...(infantry?{fixedInfantryPayment:true}:{}),id:d.domainId,kind:d.actionType,piece:d.pieceId,ability:d.abilityName,parameterKind:d.parameterKind,
      truth:d.rulesTruth,schema:d.parameterSchema,executor:inner.executorId,version:inner.executorVersion};
  });
  return {finite,domains};
}

export function authorityCore(space){
  const {legalSpaceHash,searchSuggestions,disabledDiagnostics,candidates,disabledCount,searchAndStrategyExcludedFromAuthority,...core}=space;
  if(hash(core)!==legalSpaceHash)throw Error('Unrecognized native legal-space signature');
  return core;
}

const roomSeats=new WeakMap();
function spaceForOtherSeat(study,env,side){
  let grants=roomSeats.get(study.engine);
  if(!grants){grants=new Map();roomSeats.set(study.engine,grants);}
  const id=env.matchBindingHash+'/'+side;
  if(!grants.has(id))grants.set(id,study.engine.issueSeatAuthority({roomId:env.roomId,matchBindingHash:env.matchBindingHash,
    seatKey:side,grantId:'ending-menu-'+side,roleMode:'player',principalType:'human',capabilities:['read_legal_space']}));
  return study.engine.legalSpace(env,{seatAuthority:grants.get(id)});
}

export function finitePreviewFailure(study,env,side,proposal){
  const menus={},failures=[];
  for(const seat of ['player1','player2']){
    const authority=study.auth[seat],space=study.engine.legalSpace(env,{seatAuthority:authority});
    menus[seat]={hash:space.legalSpaceHash,finite:space.finiteActions.length,domains:space.parameterDomains.length};
    if(space.parameterDomains.length||seat!==side&&space.finiteActions.length)return null;
    if(seat!==side)continue;
    if(proposal.kind!=='finite'||!space.finiteActions.some(f=>f.actionKey===proposal.actionKey))return null;
    const preview=candidate=>study.engine.preview({envelope:env,seatAuthority:authority,proposal:candidate,
      expectedStateHash:env.stateHash,expectedStateRevision:env.stateRevision,
      expectedMatchBindingHash:env.matchBindingHash,expectedLegalSpaceHash:space.legalSpaceHash});
    const selected=preview(proposal);
    if(selected.ok||selected.reason!=='PROPOSAL_INVALID')return null;
    for(const f of space.finiteActions){
      const candidate={kind:'finite',actionKey:f.actionKey},v=f.actionKey===proposal.actionKey?selected:preview(candidate);
      if(v.ok)return {alternative:candidate,preview:v.preview};
      if(v.reason!=='PROPOSAL_INVALID'||typeof v.message!=='string')return null;
      failures.push({proposal:candidate,action:f.action.actionType,reason:v.reason,detail:v.message});
    }
  }
  if(!failures.length)return null;
  return {binding:env.matchBindingHash,journal:env.journalHeadHash,state:env.stateHash,revision:env.stateRevision,
    seat:side,menus,failures,terminal:false};
}
export function endingMenu(study,env,decision){
  const {side,space}=decision;
  const native=seat=>study.runtime.enumerate(env.state,{sideKey:seat,matchBinding:env.matchBinding});
  const active=native(side),other=native(side==='player1'?'player2':'player1');
  const {finite,domains}=endingEntries(space);
  const covered=env.matchBinding.rulesRuntimeBinding?.legalSpaceComplete===true&&
    [active,other].every(m=>m.legalSpaceComplete===true&&!m.unsupportedDiagnostics?.length)&&
    other.candidates.length+other.parameterDomains.length===0&&active.candidates.length===finite.length&&
    same(active.parameterDomains.map(d=>d.domainId).sort(),domains.map(d=>d.id).sort());
  const menu={journal:env.journalHeadHash,state:env.stateHash,side,binding:env.matchBindingHash,legalSpace:space.legalSpaceHash,
    covered,finite,domains};
  const opposite=side==='player1'?'player2':'player1';
  const otherSpace=spaceForOtherSeat(study,env,opposite);
  const spaces={active:authorityCore(space),other:authorityCore(otherSpace)};
  menu.otherLegalSpace=otherSpace.legalSpaceHash;
  const proposals=endingOptions(menu);
  return {menu,proposals,spaces,signature:hash(menu)};
}
