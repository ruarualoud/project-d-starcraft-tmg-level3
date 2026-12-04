import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';

const seats=['player1','player2'];
function reject(code) { throw Object.assign(Error(code),{code,httpStatus:409}); }

// Both purposes must resolve by explicit identity before reading either seat's plan.
export async function resolveDualAuthoredMatchRelease({resolver,releaseId,simulation=false}) {
  if (!resolver || !releaseId) reject('DUAL_AUTHORED_EXPLICIT_RELEASE_REQUIRED');
  const planning=await resolver.resolve({releaseId,purpose:simulation?'simulation_planning':'planning'});
  const battle=await resolver.resolve({releaseId,purpose:simulation?'simulation_battle':'battle'});
  if (planning.manifest.releaseId!==releaseId || planning.manifest.manifestHash!==battle.manifest.manifestHash
    || (simulation ? battle.resources.simulationAdmission?.purpose!=='dual_authored_simulation' : battle.manifest.status!=='available') || planning.resources.strategySkills?.sourceBinding?.dataset!==battle.dataset.datasetHash)
    reject('DUAL_AUTHORED_RELEASE_BINDING_MISMATCH');
  return {releaseId,manifestHash:battle.manifest.manifestHash,datasetHash:battle.dataset.datasetHash,
    snapshotHash:battle.snapshot.snapshotHash};
}

export async function prepareDualAuthoredMatch({journey,workflowIds,revisions,release,mapConfiguration,matchInstanceId}) {
  if (matchInstanceId !== undefined && (typeof matchInstanceId !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(matchInstanceId)))
    reject("DUAL_AUTHORED_MATCH_INSTANCE_INVALID");
  if (!mapConfiguration?.seedId || !workflowIds.player1 || !workflowIds.player2 || workflowIds.player1===workflowIds.player2)
    reject('DUAL_AUTHORED_TWO_WORKFLOWS_REQUIRED');
  const [first,second]=await Promise.all(seats.map(seatKey=>journey.readAcceptedAuthoredSeat(workflowIds[seatKey],
    {seatKey,expectedRevision:revisions[seatKey]})));
  if (first.setup.factionRecordKey!==second.setup.opponentFactionRecordKey ||
    second.setup.factionRecordKey!==first.setup.opponentFactionRecordKey ||
    first.setup.engagementScale!==second.setup.engagementScale || first.setup.mineralBudget!==second.setup.mineralBudget ||
    !isDeepStrictEqual(first.setup.missionBinding,second.setup.missionBinding))
    reject('DUAL_AUTHORED_MATCHUP_BINDING_MISMATCH');
  const bundles={player1:first.accepted,player2:second.accepted};
  for (const seat of seats) {
    const bundle=bundles[seat],p=bundle.plan.provenance,s=bundle.sessionReceipt.workflowScope;
    if (s.releaseManifest!==release.manifestHash || p.normalizedDatasetHash!==release.datasetHash ||
      p.sourceSnapshotHash!==release.snapshotHash || p.missionBinding.status!=='frozen' ||
      p.missionBinding.mapTopologyHash!==first.setup.missionBinding.mapTopologyHash ||
      p.missionBinding.missionRecordKey!==first.setup.missionBinding.missionRecordKey ||
      p.missionBinding.deploymentRecordKey!==first.setup.missionBinding.deploymentRecordKey)
      reject('DUAL_AUTHORED_PLAN_RELEASE_MISMATCH');
  }
  const identity={planningSource:'dual_authored',matchMode:'agent_vs_agent',release,mapConfiguration,
    ...(matchInstanceId === undefined ? {} : {matchInstanceId}),
    seats:Object.fromEntries(seats.map(seat=>{const b=bundles[seat];return [seat,{workflowId:b.workflowId,
      draftRevision:b.draftRevision,planHash:b.plan.planHash,armyHash:b.sessionReceipt.candidateInputHash,
      receiptHash:b.sessionReceipt.receiptHash}]}))};
  return {bundles,identity,launchKey:hash(identity)};
}
