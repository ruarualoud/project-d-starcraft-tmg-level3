const sides = ['player1', 'player2'];
const unknown = reason => ({status: 'unknown', reason});
const matches = (a, b) => a?.gameId === b.gameId && a.roomId === b.roomId &&
  a.matchBindingHash === b.matchBindingHash && a.seatKey === b.seatKey &&
  a.stateRevision === b.stateRevision && a.stateHash === b.stateHash &&
  a.spatialObservationHash === b.spatialObservationHash && a.legalSpaceHash === b.legalSpaceHash &&
  a.releaseBinding?.runtimeHash === b.releaseBinding.runtimeHash &&
  a.releaseBinding?.manifestHash === b.releaseBinding.manifestHash;

// A host-owned, preloaded cache. This function performs no I/O or rules search.
export function readAssaultPriorityEvidenceV1(input, cache) {
  if (!(cache instanceof Map)) return null;
  const {authority, finiteActions, parameterDomains} = input.spatialActionSpace;
  if (authority?.sceneScope?.kind !== 'live_room' || finiteActions.length !== 2 ||
      parameterDomains?.length !== 0 || !sides.every(side => finiteActions.some(({action}) =>
        action?.actionType === 'choose_first_actor' && action.sideKey === authority.seatKey &&
        action.phase === 'assault' && action.chosenFirstActorSideKey === side))) return null;

  const obs = input.spatialObservation;
  if (obs.viewer?.visibilityScope !== 'seat' || !obs.viewer.sourceWasExactViewerShape ||
      obs.viewer.seatKey !== authority.seatKey || authority.stateHash !== obs.stateHash ||
      authority.spatialObservationHash !== obs.observationHash) return unknown('scope_mismatch');
  const row = cache.get(authority.stateHash);
  if (!row) return unknown('no_prepared_evidence');
  if (!matches(row.authority, authority) || row.authority.sceneScope?.kind !== 'live_room' ||
      row.candidateIds?.length !== 2 || !finiteActions.every(c => row.candidateIds.includes(c.candidateId)))
    return unknown('scope_mismatch');

  const e = row.evidence;
  if (e?.status !== 'known' || e.scope !== 'immediate_visible_parameterized_ranged_attacks' ||
      e.branches?.length !== 2 || obs.units.length > 32) return unknown('incomplete_evidence');
  const visible = new Map(obs.units.map(u => [u.unitId, u.sideKey]));
  const branches = [];
  for (const c of finiteActions) {
    const side = c.action.chosenFirstActorSideKey;
    const b = e.branches.find(b => b.candidateId === c.candidateId && b.firstActor === side);
    if (!b || b.phase !== 'assault' || !sides.includes(b.markerHolder) ||
        !Array.isArray(b.shots) || b.shots.length > 32) return unknown('invalid_branch');
    const shots = [];
    let targetsCount = 0;
    for (const shot of b.shots) {
      if (visible.get(shot.shooter) !== side || typeof shot.weapon !== 'string' || shot.weapon.length > 160 ||
          !Array.isArray(shot.targets) || (targetsCount += shot.targets.length) > 128) return unknown('invalid_shot');
      const targets = [];
      for (const {unitId, hitDice} of shot.targets) {
        if (!visible.has(unitId) || visible.get(unitId) === side ||
            !(hitDice === null || (Number.isSafeInteger(hitDice) && hitDice >= 0))) return unknown('invalid_target');
        targets.push({unitId, hitDice});
      }
      shots.push({shooter: shot.shooter, weapon: shot.weapon, targets});
    }
    branches.push({candidateId: c.candidateId, firstActor: side, phase: b.phase, markerHolder: b.markerHolder, shots});
  }
  return {status: 'known', scope: e.scope,
    visibleUnits: obs.units.map(({unitId, unitName, sideKey}) => ({unitId, unitName, sideKey})), branches};
}

export function changedAssaultMatchupsV1(evidence, review) {
  if (evidence?.status !== 'known' || !Array.isArray(review?.facts)) return [];
  const units = new Map(evidence.visibleUnits.map(u => [u.unitId, u]));
  const pairs = [];
  for (const fact of review.facts.slice(0, 128)) {
    if (pairs.length >= 4) break;
    if (!fact.material || !['opponent_unit_appeared', 'opponent_position_changed'].includes(fact.kind)) continue;
    const enemy = units.get(fact.subject);
    const nearby = fact.nearestOwnVisibleUnits?.[0];
    const friendly = units.get(nearby?.unitId);
    if (!enemy || !friendly || enemy.sideKey === friendly.sideKey) continue;
    const firstActorOptions = evidence.branches.map(branch => {
      const [shooter, target] = branch.firstActor === enemy.sideKey ? [enemy, friendly] : [friendly, enemy];
      const weapons = [];
      for (const shot of branch.shots) {
        if (shot.shooter !== shooter.unitId) continue;
        const eligible = shot.targets.find(t => t.unitId === target.unitId);
        if (eligible) weapons.push({weapon: shot.weapon, hitDice: eligible.hitDice});
      }
      return {candidateId: branch.candidateId, firstActor: branch.firstActor,
        shooter: shooter.unitName, target: target.unitName, immediateRangedOption: weapons.length > 0, weapons};
    });
    pairs.push({changeFactId: fact.factId, changedUnit: enemy.unitName, changedUnitId: enemy.unitId,
      nearbyOwnUnit: friendly.unitName, nearbyOwnUnitId: friendly.unitId,
      baseGapMilliInches: nearby.straightRoundBaseGapMilliInches ?? null, firstActorOptions});
  }
  return pairs;
}
