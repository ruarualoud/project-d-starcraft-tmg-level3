import {projectStarcraftTmgStateForViewerV3 as project} from '../../packages/room-runtime/in-memory-room-v1.mjs';
import {getOfficialModelBaseGeometryProfileV1} from '../../packages/source-data/official-model-base-geometry-data-bundle-v1.mjs';
import {createOfficialPhysicalFootprintV1, createOfficialTerrainCellFootprintsV1,
  doOfficialPhysicalFootprintsOverlapV1, isOfficialPhysicalFootprintInsideBoardV1,
  officialTerrainBlocksModelPlacementV1} from '../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';

function roundBase(objectId, center, diameter) {
  return createOfficialPhysicalFootprintV1({objectId, kind:'model', shape:'round', center,
    widthMilliInches:diameter, depthMilliInches:diameter});
}

// The native placement checks contact before it removes the source model.
// Only visible round bases and single rectangular placement blockers prune
// proposals here. The composed rules check every submitted coordinate.
export function *crowdedMorphPlacements(domain, state) {
  const visible = project(state,domain.sideKey);
  const {board} = visible;
  const visibleBases = visible.pieces.filter(piece => piece.isOnField && !piece.isDestroyed && piece.currentModels > 0)
    .flatMap(piece => (piece.models ?? []).filter(model => model.isOnField !== false && !model.isDestroyed && model.baseShape === 'round'
      && Number.isFinite(model.xInches) && Number.isFinite(model.yInches) && Number.isFinite(model.baseWidthInches) && model.baseWidthInches > 0)
      .map(model => roundBase(model.id,{xMilliInches:Math.round(model.xInches*1000), yMilliInches:Math.round(model.yInches*1000)},
        Math.round(model.baseWidthInches*1000))));
  const terrain = board.terrain.filter(row => !row.isRemoved && !row.isDestroyed && !row.footprintCells
    && row.footprint?.shape === 'axis_aligned_rectangle' && officialTerrainBlocksModelPlacementV1(row));
  const blockers = visibleBases.concat(terrain.flatMap(createOfficialTerrainCellFootprintsV1));
  const profile = getOfficialModelBaseGeometryProfileV1(state.officialModelBaseGeometryDataBundle,domain.constraints.createdUnitRecordKey);
  const diameter = profile.baseWidthMilliInches, radius = Math.round(diameter/2);
  const {sourceModelId,paymentCardInstanceIds} = domain.parameterSchema;
  const payments = paymentCardInstanceIds.enum;
  if (!payments.length) return;
  const sources = sourceModelId.enum.map(id => visibleBases.find(footprint => footprint.objectId === id)).filter(Boolean);
  const parents = sources.map(source => {
    const reach = source.radiusMilliInches + radius;
    const nearby = blockers.filter(other => other !== source && Math.hypot(
      other.center.xMilliInches-source.center.xMilliInches, other.center.yMilliInches-source.center.yMilliInches
    ) <= reach + radius + Math.hypot(other.widthMilliInches, other.depthMilliInches)/2 + 2);
    return {source,reach,nearby};
  });
  const bounds = {widthMilliInches:Math.round(board.widthInches*1000),heightMilliInches:Math.round(board.heightInches*1000)};
  const alternatives = [];
  for (let divisions=32; divisions<=1024; divisions*=2) {
    // Bisect the remaining arcs. Visit every parent before refining a heading.
    for (let i=divisions===32?0:1; i<divisions; i+=divisions===32?1:2) {
      const angle = 2*Math.PI*i/divisions;
      for (const {source,reach,nearby} of parents) {
        const coordinate = {xMilliInches:Math.round(source.center.xMilliInches+reach*Math.cos(angle)),
          yMilliInches:Math.round(source.center.yMilliInches+reach*Math.sin(angle))};
        const footprint = roundBase('morph-proposal',coordinate,diameter);
        if (!isOfficialPhysicalFootprintInsideBoardV1({...bounds,footprint})
          || nearby.some(other => doOfficialPhysicalFootprintsOverlapV1(footprint,other))) continue;
        const index = alternatives.length;
        const proposal = {activeUnitId:domain.pieceId,sourceModelId:source.objectId,coordinate};
        alternatives.push(proposal);
        yield {...proposal,paymentCardInstanceIds:payments[index%payments.length]};
      }
    }
  }
  for (let shift=1; shift<payments.length; shift++) {
    for (const [index,p] of alternatives.entries()) yield {...p,paymentCardInstanceIds:payments[(index+shift)%payments.length]};
  }
}
