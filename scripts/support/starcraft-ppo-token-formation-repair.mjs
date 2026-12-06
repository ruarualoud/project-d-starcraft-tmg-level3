import {projectStarcraftTmgStateForViewerV3 as project} from '../../packages/room-runtime/in-memory-room-v1.mjs';
import {getOfficialGroundSizeClearanceDiameterV13, hasOfficialModelGapTransitPolicyV13}
  from '../../packages/rule-atoms/official-movement-clearance-contract-v13.mjs';
import {createOfficialModelBaseFootprintV1, createOfficialPhysicalFootprintV1, doOfficialPhysicalFootprintsOverlapV1,
  isOfficialPhysicalFootprintInsideBoardV1} from '../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';


const activePiece = piece => piece.isOnField === true && !piece.isDestroyed && piece.currentModels > 0;
const liveModels = piece => (piece.models ?? []).filter(model => model.isOnField !== false && !model.isDestroyed);

// Every native coherency link from the burrow sweeps the clearance disk along a
// segment starting at the token center. A friendly model already inside that
// disk blocks every endpoint; friendly models cannot get the engaged-enemy exemption.
export function proveBlockedBurrowOrigin(domain, state) {
  if (domain.parameterKind !== 'official_psionic_transfer_round_end_choice_v1'
    || domain.definitionId !== 'unit:ravager/deep-tunnel-movement-phase@1') return null;
  const visible = project(state, domain.sideKey);
  if (!hasOfficialModelGapTransitPolicyV13(visible) || visible.officialModelGapTransitPolicy.version !== '2.0.0') return null;
  const actor = visible.pieces.find(piece => piece.id === domain.pieceId && piece.sideKey === domain.sideKey);
  if (!actor || !activePiece(actor) || actor.officialUnitRecordKey !== 'army_units:ravager'
    || actor.combatTags?.some(tag => String(tag).toLowerCase() === 'flying')
    || liveModels(actor).some(model => !['ground','ground_level'].includes(model.elevation))) return null;
  const token = visible.board.tokens.find(row => row.tokenId === domain.constraints.tokenId && row.createdByPieceId === actor.id
    && row.tokenKind === 'ravager_burrow' && !row.isRemoved && !row.isDestroyed);
  if (!token) return null;
  const diameter = getOfficialGroundSizeClearanceDiameterV13(actor);
  const center = {xMilliInches: Math.round(token.coordinate.x * 1000), yMilliInches: Math.round(token.coordinate.y * 1000)};
  const origin = createOfficialPhysicalFootprintV1({objectId: token.tokenId, kind: 'coherency_sweep_origin', shape: 'round',
    center, widthMilliInches: diameter, depthMilliInches: diameter});
  for (const piece of visible.pieces.filter(piece => piece.id !== actor.id && piece.sideKey === actor.sideKey && activePiece(piece))) {
    for (const model of liveModels(piece)) {
      if (model.baseShape !== 'round') continue;
      const blocker = createOfficialModelBaseFootprintV1({piece, model, dataBundle: state.officialModelBaseGeometryDataBundle});
      if (doOfficialPhysicalFootprintsOverlapV1(origin, blocker)) {
        return {choice: 'place', reason: 'friendly_model_blocks_every_burrow_coherency_link', tokenId: token.tokenId,
          origin: center, clearanceDiameterMilliInches: diameter, blockingModelId: model.id,
          blockingCenter: blocker.center, blockingRadiusMilliInches: blocker.radiusMilliInches};
      }
    }
  }
  return null;
}

// The original ring search selects slots using the board edges. When that menu
// is exhausted, repack the rings around the other bases the acting seat can see.
export function *packVisibleTokenFormation(domain, state) {
  const {board, pieces} = project(state, domain.sideKey);
  const actor = pieces.find(piece => piece.id === domain.pieceId && piece.sideKey === domain.sideKey);
  const token = board.tokens.find(row => row.tokenId === domain.constraints.tokenId && row.createdByPieceId === actor?.id);
  if (!actor || !token) return;
  const models = domain.parameterSchema.placementPlan.exactModelIds.map(id => actor.models.find(model => model.id === id));
  if (!models.length || models.some(model => !model)) return;

  const dataBundle = state.officialModelBaseGeometryDataBundle;
  const obstacles = pieces.filter(piece => piece.id !== actor.id && activePiece(piece))
    .flatMap(piece => (piece.models ?? []).filter(model => model.isOnField && !model.isDestroyed && model.baseShape === 'round'
      && Number.isFinite(model.xInches) && Number.isFinite(model.yInches))
      .map(model => createOfficialModelBaseFootprintV1({piece, model, dataBundle})));
  const bounds = {widthMilliInches: Math.round(board.widthInches * 1000), heightMilliInches: Math.round(board.heightInches * 1000)};
  const pitch = Math.ceil(1000 * Math.max(...models.map(model => Math.max(model.baseWidthInches, model.baseDepthInches)))) + 100;
  const spacing = Math.max(pitch, Math.ceil((token.baseDiameterInches * 1000 + pitch) / 2));
  const seen = new Set();
  for (let tilt = 0; tilt < 60; tilt += 5) {
    const slots = [];
    for (const [radius, offset] of [[spacing, 0], [Math.sqrt(3) * spacing, 30], [2 * spacing, 0]]) {
      for (let spoke = 0; spoke < 6; spoke++) {
        const angle = (tilt + offset + 60 * spoke) * Math.PI / 180;
        slots.push({xMilliInches: Math.round(token.coordinate.x * 1000 + radius * Math.cos(angle)),
          yMilliInches: Math.round(token.coordinate.y * 1000 + radius * Math.sin(angle))});
      }
    }
    const usable = models.map(model => slots.map(position => {
      const footprint = createOfficialModelBaseFootprintV1({piece: actor, model, dataBundle, position});
      return isOfficialPhysicalFootprintInsideBoardV1({...bounds, footprint})
        && !obstacles.some(other => doOfficialPhysicalFootprintsOverlapV1(footprint, other));
    }));
    for (let first = 0; first < slots.length; first++) {
      const order = slots.map((_, index) => (first + index) % slots.length);
      const placements = [];
      for (const [index, model] of models.entries()) {
        const next = order.findIndex(slot => usable[index][slot]);
        if (next < 0) break;
        const [slot] = order.splice(next, 1);
        placements.push({modelId: model.id, ...slots[slot]});
      }
      if (placements.length !== models.length) continue;
      const key = JSON.stringify(placements);
      if (seen.has(key)) continue;
      seen.add(key);
      yield {choice: 'place', placementPlan: {leadingModelId: models[0].id, placements}};
    }
  }
}
