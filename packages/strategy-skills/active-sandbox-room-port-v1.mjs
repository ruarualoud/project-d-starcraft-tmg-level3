// Credentials and compiled proposals stay on the Host. This first adapter
// exposes finite actions, Rules-enumerated casualty choices and shared current
// spatial facts and the shared fight parameter contract. Movement solving is
// still explicitly uncovered; this adapter never invents an executable option.
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {projectActiveSandboxActionWindowV1} from './active-sandbox-facts-v1.mjs';
import {projectActiveSandboxStateFactsV1} from './active-sandbox-evidence-v1.mjs';
import {createActiveSandboxSpatialQueryV1} from './active-sandbox-spatial-query-v1.mjs';
import {compileStarcraftTmgActionParameterContractV1,
  inspectStarcraftTmgActionParametersV1} from '../online-agent-session/action-parameter-contract-v1.mjs';
const check = result => { if (!result?.ok) throw new Error(result?.reason || 'ROOM_OPERATION_FAILED'); return result; };
function semanticContract(domain) {
  const c=compileStarcraftTmgActionParameterContractV1(domain);
  return Object.fromEntries(['requiredFields','conditionalRequiredFields',
    'additionalFieldsAllowed','fieldContracts','rulesInstantiationRequired',
    'doesNotProveProposalLegal'].map(k=>[k,c[k]]));
}
export function createActiveSandboxRoomPortV1({roomRuntime,rulesRuntime,bindings,sourceRoomIds=[]}) {
  const spatial=rulesRuntime?createActiveSandboxSpatialQueryV1({roomStore:roomRuntime.roomStore,rulesRuntime}):null;
  function binding(branchId,seat) {
    if(sourceRoomIds.includes(branchId) || !bindings[branchId]?.[seat])
      throw new Error('ISOLATED_BRANCH_BINDING_REQUIRED');
    return {roomId:branchId,seatToken:bindings[branchId][seat]};
  }
  async function observe(branchId,viewerSeat) {
    // Head is used only for dispatch; model input comes from its player view.
    if(sourceRoomIds.includes(branchId) || !bindings[branchId]) throw new Error('SOURCE_ROOM_FORBIDDEN');
    const aggregate = await roomRuntime.roomStore.loadRoom(branchId);
    const activeSeat = aggregate?.envelope?.state?.activeSideKey;
    const seat = viewerSeat || activeSeat;
    const scope = binding(branchId,seat);
    const {projection} = check(await roomRuntime.readRoom(scope));
    const legalSpace = seat===activeSeat
      ?check(await roomRuntime.legalSpace(scope)).legalSpace:{finiteActions:[],parameterDomains:[]};
    const proposals = [], choices = [], uncoveredDomains=[];
    for(const row of legalSpace.finiteActions || []) {
      const choice=`action-${proposals.length+1}`;
      proposals.push({choice,proposal:{kind:'finite',actionKey:row.actionKey}});
      choices.push({choice,action:row.action});
    }
    for(const d of legalSpace.parameterDomains || []) {
      if(d.parameterKind === 'official_selected_roster_fight_v1') {
        const choice=`action-${proposals.length+1}`;
        proposals.push({choice,domain:d});
        choices.push({choice,action:{actionType:d.actionType,pieceId:d.pieceId},
          parameterContract:semanticContract(d),nativeConstraints:d.constraints});
        continue;
      }
      if(d.parameterKind === 'official_selected_roster_finish_activation_v1') {
        const choice=`action-${proposals.length+1}`;
        proposals.push({choice,proposal:{kind:'parameterized',domainId:d.domainId,parameters:{}}});
        choices.push({choice,action:{actionType:d.actionType,pieceId:d.pieceId}});
        continue;
      }
      if(d.parameterKind !== 'official_selected_roster_melee_casualty_selection_v1') {
        uncoveredDomains.push({kind:d.parameterKind,actionType:d.actionType}); continue;
      }
      for(const s of d.constraints.legalSelections) {
        const choice=`action-${proposals.length+1}`;
        proposals.push({choice,proposal:{kind:'parameterized',domainId:d.domainId,
          parameters:{casualtySelectionHash:s.selectionHash}}});
        choices.push({choice,action:{actionType:'select_casualties',casualtyModelIds:s.casualtyModelIds}});
      }
    }
    return {branchId,seat,stateRevision:aggregate.stateRevision,stateHash:aggregate.envelope.stateHash,
      facts:{round:projection.state.round,phase:projection.state.phase,
        pieces:projection.state.pieces,players:projection.state.players,
        activeSideKey:activeSeat,actionWindow:projectActiveSandboxActionWindowV1(projection.state,seat)},projection,choices,uncoveredDomains,proposals,
      availableQueries:spatial?spatial.catalogue:[]};
  }
  async function queryFacts(observation,request){
    if(!spatial)throw Error('SANDBOX_SPATIAL_QUERY_NOT_CONNECTED');
    const scope=binding(observation.branchId,observation.seat);
    const aggregate=await roomRuntime.roomStore.loadRoom(observation.branchId);
    if(aggregate.stateRevision!==observation.stateRevision||aggregate.envelope.stateHash!==observation.stateHash)
      throw Error('SANDBOX_OBSERVATION_STALE');
    // Reading this seat's current public geometry does not require it to be the
    // actor. Action-domain probability still requires its own current menu.
    if(request?.kind==='attack_probability'&&aggregate.envelope.state.activeSideKey!==observation.seat)
      throw Error('SANDBOX_PROBABILITY_NOT_ACTOR');
    const {projection}=check(await roomRuntime.readRoom(scope));
    const {legalSpace}=check(await roomRuntime.legalSpace(scope));
    const receipt=await spatial.query({projection,legalSpace,request,proposals:observation.proposals});
    const current=await roomRuntime.roomStore.loadRoom(observation.branchId);
    if(current.stateRevision!==observation.stateRevision||current.envelope.stateHash!==observation.stateHash)
      throw Error('SANDBOX_OBSERVATION_STALE');
    return receipt;
  }
  async function prepare({branchId,observation,choice,parameters,operationId}) {
    if(branchId !== observation.branchId) throw new Error('SANDBOX_BRANCH_MISMATCH');
    const aggregate=await roomRuntime.roomStore.loadRoom(branchId);
    if(aggregate.stateRevision !== observation.stateRevision || aggregate.envelope.stateHash !== observation.stateHash)
      throw new Error('SANDBOX_OBSERVATION_STALE');
    const selected=observation.proposals.find(p=>p.choice === choice);
    if(!selected) throw new Error('CHOICE_NOT_IN_OBSERVED_MENU');
    let proposal=selected.proposal;
    if(selected.domain) {
      const inspection=inspectStarcraftTmgActionParametersV1(selected.domain,parameters);
      if(!inspection.valid)return {ok:false,feedback:{kind:'parameter_contract_invalid',
        choice,fieldIssues:inspection.fieldIssues,parameterContract:semanticContract(selected.domain),
        ruleStateUnchanged:true,doesNotProveActionImpossible:true}};
      proposal={kind:'parameterized',domainId:selected.domain.domainId,parameters};
    } else if(parameters!==undefined) {
      throw new Error('FINITE_CHOICE_DOES_NOT_ACCEPT_PARAMETERS');
    }
    const scope=binding(branchId,observation.seat);
    const {preview}=check(await roomRuntime.previewAction({...scope,proposal}));
    const {confirmation}=check(await roomRuntime.confirmPreview({...scope,
      previewId:preview.previewId,previewToken:preview.previewToken,
      previewContentHash:preview.previewSeal.contentHash}));
    const {controlLease}=check(await roomRuntime.claimControl({...scope,sessionId:`sandbox:${branchId}`}));
    return {branchId,seat:observation.seat,previewId:preview.previewId,
      executedAction:preview.core.action,
      confirmationId:confirmation.confirmationId,leaseId:controlLease.leaseId,
      leaseFence:controlLease.leaseFence,expectedStateRevision:preview.core.expectedStateRevision,
      idempotencyKey:operationId};
  }
  async function apply(compiled) {
    const {branchId,seat,executedAction,...parameters}=compiled;
    const scope=binding(branchId,seat);
    const result=check(await roomRuntime.applyAction({...scope,...parameters}));
    const replay=check(await roomRuntime.replayRoom(scope));
    const aggregate=await roomRuntime.roomStore.loadRoom(branchId);
    if(aggregate.envelope.stateHash!==result.receipt.postStateHash)throw Error('SANDBOX_APPLIED_OBSERVATION_NOT_CURRENT');
    const {projection}=check(await roomRuntime.readRoom(scope));
    const afterStateFacts=projectActiveSandboxStateFactsV1({...projection.state,
      actionWindow:projectActiveSandboxActionWindowV1(projection.state,seat)});
    return {ok:true,stateRevision:aggregate.stateRevision,stateHash:aggregate.envelope.stateHash,
      afterStateFacts,
      replayMatchesCurrent:replay.matchesCurrent,receipt:{
        journalHash:result.receipt.journalHash,events:result.receipt.events,
        preStateHash:result.receipt.preStateHash,postStateHash:result.receipt.postStateHash,
      },idempotentReplay:result.idempotentReplay === true,
      resultIdentity:hash(result.receipt),trainingTruth:false};
  }
  return Object.freeze({observe,queryFacts,prepare,apply});
}
