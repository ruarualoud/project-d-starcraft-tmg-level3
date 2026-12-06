// Replayed opening transitions are Rules history, not fresh model decisions.
// Never manufacture a bot trace to fill a known, receipt-bound fork prefix.
export function inspectTerminalActionAccountingV1({roomId,actions,seatActionCounts,decisionHistory}){
  const fail=message=>{throw Object.assign(new Error(message),{code:'SLICE248_ACTION_DENOMINATOR_MISMATCH'});};
  if(!decisionHistory?.complete||decisionHistory.roomId!==roomId
    ||decisionHistory.stateRevision!==actions.length)fail('Final action history has not been verified for this room');
  const expectedBySeat={player1:0,player2:0};let prefixWithoutDecisionCount=0;
  const seen=new Set();
  for(const action of actions){
    const revision=action.postStateRevision-1,origin=decisionHistory.decisionOriginsByRevision?.[revision];
    if(!Number.isSafeInteger(revision)||revision<0||revision>=actions.length||seen.has(revision)||!origin)fail('Missing or duplicate final action provenance');
    seen.add(revision);
    if(origin.modelDecisionIncluded===true){
      if(!Object.hasOwn(expectedBySeat,action.sideKey))fail('Decision action has no valid seat');
      expectedBySeat[action.sideKey]++;
    }else{
      if(origin.kind!=='replayed_prefix'||origin.branchJournalHash!==action.receiptHash
        ||action.forkPrefix!==true||action.replayedWithoutProvider!==true)fail('Unbound non-decision prefix');
      prefixWithoutDecisionCount++;
    }
  }
  for(const seat of Object.keys(expectedBySeat))if(seatActionCounts[seat]!==expectedBySeat[seat])fail('Seat count differs from verified decision actions');
  const decisionActionCount=expectedBySeat.player1+expectedBySeat.player2;
  if(decisionActionCount!==decisionHistory.decisionCount
    ||decisionActionCount+prefixWithoutDecisionCount!==actions.length)fail('Decision and prefix counts do not cover the trajectory');
  return {schemaVersion:'terminal_action_accounting_v1',recordedTransitionCount:actions.length,
    decisionActionCount,decisionActionsBySeat:expectedBySeat,prefixWithoutDecisionCount,
    verifiedPrefixCount:decisionHistory.replayedPrefixCount,syntheticModelTraces:0};
}

export function inspectTerminalDecisionHistoryV1({roomId,stateRevision,
  decisionBindings,publicJournal,fork}) {
  const fail=(message,details={})=>{throw Object.assign(new Error(message),{
    code:'TERMINAL_EXPORT_DECISION_HISTORY_INCOMPLETE',severity:'High',details});};
  if(!Number.isSafeInteger(stateRevision)||stateRevision<0)fail('Invalid terminal revision');
  const receipts=new Map();
  for(const item of publicJournal){
    const event=item.event||item;
    if(event.type!=='accepted_transition')continue;
    const receipt=event.payload,r=receipt?.preStateRevision;
    if(receipt?.roomId!==roomId||!Number.isSafeInteger(r)||r<0||r>=stateRevision
      ||receipt.postStateRevision!==r+1||receipts.has(r))fail('Invalid public transition history',{revision:r});
    receipts.set(r,receipt);
  }
  if(receipts.size!==stateRevision)fail('Rules transition history is incomplete');
  const traces=new Map();
  for(const trace of decisionBindings){
    const r=trace.stateRevision,receipt=receipts.get(r);
    if(trace.roomId!==roomId||!receipt||traces.has(r))fail('Invalid or duplicate bot trace',{revision:r});
    for(const [field,source] of [['stateHash','preStateHash'],['postStateHash','postStateHash'],
      ['applyReceiptHash','journalHash'],['legalSpaceHash','legalSpaceHash']]){
      if(trace[field]&&trace[field]!==receipt[source])fail('Bot trace differs from Rules receipt',{revision:r,field});
    }
    traces.set(r,trace);
  }
  const prefix=new Map();
  if(fork){
    const n=fork.throughStateRevision;
    if(fork.schema!=='ticket25_slice265_high_strategy_fork_v1'||!fork.sourceRoomId
      ||!fork.sourceRunId||!Number.isSafeInteger(n)||n<0||n>stateRevision
      ||fork.replayedTransitions?.length!==n)fail('Unbound fork history');
    for(const [index,entry] of fork.replayedTransitions.entries()){
      const r=index,receipt=receipts.get(r);
      if(entry.branchStateRevision!==r+1||entry.branchJournalHash!==receipt?.journalHash
        ||entry.branchStateHash!==receipt?.postStateHash||entry.actionType!==receipt?.action?.actionType
        ||entry.sideKey!==receipt?.action?.sideKey||!entry.sourceJournalHash
        ||!Number.isSafeInteger(entry.sourceStateRevision))fail('Fork prefix differs from Rules history',{revision:r});
      prefix.set(r,{kind:'replayed_prefix',sourceRoomId:fork.sourceRoomId,
        sourceRunId:fork.sourceRunId,sourceStateRevision:entry.sourceStateRevision,
        sourceJournalHash:entry.sourceJournalHash,branchJournalHash:entry.branchJournalHash,
        modelDecisionIncluded:traces.has(r),freshModelDecision:false,
        eligibleForFreshPolicyEvaluation:false});
    }
  }
  const missing=[...receipts.keys()].filter(r=>!traces.has(r)&&!prefix.has(r));
  if(missing.length)fail('Complete durable decision history is required outside the verified fork prefix',{missingRevisions:missing});
  return {schemaVersion:'starcraft_terminal_decision_history_v1',roomId,stateRevision,
    complete:true,decisionCount:traces.size,replayedPrefixCount:prefix.size,
    decisionOriginsByRevision:Object.fromEntries([...receipts.keys()].map(r=>[r,
      prefix.get(r)||{kind:'current_room_agent',modelDecisionIncluded:true,
        freshModelDecision:true,eligibleForFreshPolicyEvaluation:true}])),
    syntheticModelTraces:0,trainingTruth:false};
}
