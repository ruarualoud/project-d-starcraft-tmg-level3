import {Worker} from 'node:worker_threads';
import {performance} from 'node:perf_hooks';

export const changedPairKind = 'assault.inspect_changed_pair';

export function pendingChangedRangedPair(input, review) {
  const units = new Map(input.spatialObservation.units.map(u => [u.unitId, u]));
  const candidates = review.facts.filter(f => f.material && ['opponent_unit_appeared','opponent_position_changed'].includes(f.kind)
    && units.get(f.subject)?.sideRelation === 'opponent'
    && units.get(f.nearestOwnVisibleUnits?.[0]?.unitId)?.sideKey === input.scope.seatKey);
  const log = input.roomProjection?.state?.log || [];
  const latest = log.findLast(row => (['deploy','move','normal_move','run','disengage','relocate'].includes(row.action?.actionType)
      || row.action?.spatialPlan?.finalModelPositions?.length > 0)
    && units.get(row.action.pieceId)?.sideRelation === 'opponent');
  const fact = latest ? candidates.find(f => f.subject === latest.action.pieceId) :
    candidates.length === 1 ? candidates[0] : null;
  if (!fact) return null;
  return {enemyUnitId:fact.subject, ownUnitId:fact.nearestOwnVisibleUnits[0].unitId, changeFactId:fact.factId,
    status:'not_checked', scope:'ordinary_direct_shot', stateHash:input.spatialObservation.stateHash};
}


export async function queryChangedRangedPair(state, authority, args, deadlineMs = 30000) {
  return inspectInWorker(state,authority,args,deadlineMs,'current');
}

export async function inspectConditionalRunForPair(state,authority,args,current,deadlineMs=30000) {
  const own = current.directions?.find(d=>d.shooterId===args.ownUnitId);
  if (current.status!=='checked' || current.directions?.length!==2 || !own?.weapons?.length ||
      !current.directions.every(d=>d.relation==='cannot_target')) {
    return {status:'not_requested',reason:'current_pair_does_not_trigger_run_check',elapsedMs:0};
  }
  return inspectInWorker(state,authority,args,deadlineMs,'conditional_run');
}

async function inspectInWorker(state, authority, args, deadlineMs, inspection) {
  const start = performance.now();
  const unknown = reason => ({status:'unknown', reason, elapsedMs:Math.round(performance.now()-start)});
  if (!Number.isSafeInteger(deadlineMs) || deadlineMs <= 0 || deadlineMs > 30000) return unknown('invalid_budget');
  if (state.phase !== 'assault' || state.activeSideKey !== authority.seatKey || !Array.isArray(state.pieces) ||
      state.pieces.length > 64 || state.pieces.reduce((n,p) => n + (p.models?.length || 0), 0) > 256)
    return unknown('unsupported_state');
  const worker = new Worker(new URL('./changed-ranged-pair-worker-v1.mjs', import.meta.url));
  try {
    return await new Promise(resolve => {
      const done = result => {clearTimeout(timer);resolve({...result,elapsedMs:Math.round(performance.now()-start)});};
      const timer = setTimeout(() => done(unknown('deadline')), Math.max(0,deadlineMs-(performance.now()-start)));
      worker.once('error', () => done(unknown('worker_unavailable')));
      worker.once('exit', () => done(unknown('worker_exited')));
      worker.once('message', result => done(performance.now()-start > deadlineMs ? unknown('deadline') : result));
      worker.postMessage({state, stateHash:authority.stateHash, seat:authority.seatKey, args, inspection});
    });
  } finally { await worker.terminate(); }
}

export function firstActorPerspectiveRows(input) {
  const seat = input.scope?.seatKey;
  const actions = input.spatialActionSpace?.finiteActions || [];
  const sides = ['player1','player2'];
  if (!sides.includes(seat) || actions.length !== 2 || !sides.every(side => actions.some(c =>
      c.action?.actionType === 'choose_first_actor' && c.action.sideKey === seat &&
      c.action.chosenFirstActorSideKey === side))) return null;
  return actions.map(c => ({candidateId:c.candidateId, firstActor:c.action.chosenFirstActorSideKey,
    opensFor:c.action.chosenFirstActorSideKey === seat ? 'self' : 'opponent'}));
}

export function firstActorPerspectiveIssue(rows, comparisons) {
  if (!rows) return null;
  for (const row of rows) {
    const comparison = comparisons.find(c => c.candidateId === row.candidateId);
    if (comparison?.opensFor !== row.opensFor) {
      return {candidateId:row.candidateId, firstActor:row.firstActor, expected:row.opensFor,
        claimed:comparison?.opensFor ?? null};
    }
  }
  return null;
}

export const firstActorFactWeights = ['supports_choice','counts_against','limited_weight','unresolved'];

export function firstActorPairReceipt(choice) {
  const receipts = choice.queryReceipts || [];
  if (choice.changedRangedPrefetch) {
    return receipts.find(r => r.queryKind === changedPairKind && r.queryReceiptHash === choice.changedRangedPrefetch.receiptHash);
  }
  if (choice.comparisonPolicy !== 'consequences' || !choice.changedRangedPair) return null;
  const {ownUnitId,enemyUnitId}=choice.changedRangedPair;
  return receipts.find(r=>r.queryKind===changedPairKind && r.status==='exact' &&
    r.result?.directions?.some(d=>d.shooterId===ownUnitId && d.targetId===enemyUnitId) &&
    r.result.directions.some(d=>d.shooterId===enemyUnitId && d.targetId===ownUnitId));
}

export function firstActorOptionEvidence(input, choice) {
  if (!choice?.bindFirstActorEvidence || !choice.firstActorPerspectives) return null;
  const receipt = firstActorPairReceipt(choice);
  if (receipt?.status !== 'exact' || receipt.result?.status !== 'checked') return null;
  const authority = input.spatialActionSpace?.authority;
  if (!receipt || !authority || !['roomId','seatKey','stateRevision','stateHash','legalSpaceHash','matchBindingHash']
    .every(k => authority[k] !== undefined && authority[k] === receipt.authority?.[k])) return null;
  const perspectives = firstActorPerspectiveRows(input);
  if (!perspectives || !perspectives.every(p => choice.firstActorPerspectives.some(row =>
    row.candidateId === p.candidateId && row.firstActor === p.firstActor))) return null;
  const check = receipt.result;
  const pair = choice.changedRangedPair;
  if (!pair || pair.stateHash !== authority.stateHash) return null;
  const names = new Map(input.spatialObservation.units.map(u => [u.unitId,u.unitName]));
  if (!names.has(pair.ownUnitId) || !names.has(pair.enemyUnitId)) return null;
  const rows = [];
  for (const p of perspectives) {
    const [shooter,target] = p.opensFor==='self' ? [pair.ownUnitId,pair.enemyUnitId] : [pair.enemyUnitId,pair.ownUnitId];
    const direction = check.directions?.find(d => d.firstActor===p.firstActor &&
      d.shooterId===shooter && d.targetId===target);
    if (!direction) return null;
    const row = {...p, evidenceRef:p.firstActor+'-'+receipt.queryReceiptHash.slice(0,16),
      currentShot:{shooter:names.get(shooter),target:names.get(target),relation:direction.relation,
        weapons:direction.weapons?.filter(w=>w.relation==='geometry_allows').map(w=>w.weapon)||[]}};
    if (p.opensFor === 'opponent') {
      const run = check.conditionalRun;
      if (run?.status==='witness' && run.opener===p.firstActor && run.runner===shooter &&
          run.shooter===target && run.target===shooter && run.ownActivationUnspent===true) {
        row.responseAfterRun = {status:'conditional',runner:names.get(shooter),runMilliInches:run.runMilliInches,
          responder:names.get(target),weapon:run.weapon,target:names.get(shooter),condition:run.condition,
          otherRoutes:run.otherRoutes,hitOrDamage:run.hitOrDamage};
      } else if (choice.comparisonPolicy === 'consequences' && run?.sampledResponse==='cannot_target' &&
          run.opener===p.firstActor && run.runner===shooter && run.shooter===target && run.target===shooter && run.ownActivationUnspent===true) {
        row.responseAfterRun = {status:'checked',relation:'cannot_target',runner:names.get(shooter),runMilliInches:run.runMilliInches,
          endpointMilliInches:run.endpointMilliInches,responder:names.get(target),target:names.get(shooter),otherRoutes:run.otherRoutes};
      } else {
        row.responseAfterRun = {status:'unknown',queryStatus:run?.status||'not_checked'};
      }
    }
    rows.push(row);
  }
  return rows;
}

export function firstActorOptionEvidenceIssue(rows, comparisons) {
  if (!rows) return null;
  for (const row of rows) {
    const comparison = comparisons.find(c=>c.candidateId===row.candidateId);
    if (comparison?.evidenceRef!==row.evidenceRef || !firstActorFactWeights.includes(comparison?.weight)) {
      return {candidateId:row.candidateId,expectedEvidenceRef:row.evidenceRef};
    }
  }
  return null;
}
