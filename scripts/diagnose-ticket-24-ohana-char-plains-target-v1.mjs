#!/usr/bin/env node

// Inspect a saved Ohana deployment/target failure (CHAR PLAINS by default).
// Inspect the SAME production task graph, not a new authoritative solver.
import assert from "node:assert/strict";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  evaluateSemanticMapLineOfSightV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  semanticReachabilityTerrainViewV1,
  SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { auditOfficialCompetitiveMapSpatialReachabilityV1 } from
  "../packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs";
import { createOfficialMissionDeploymentDraftDataBundleV1 } from
  "../packages/source-data/official-mission-deployment-draft-data-bundle-v1.mjs";
import { createOfficialDeploymentGeometryDataBundleV1 } from
  "../packages/source-data/official-deployment-geometry-data-bundle-v1.mjs";
import { createOfficialDeploymentGeometryBindingV1 } from
  "../packages/rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs";
import { completeOfficialRoomDraftV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";
import { hashStarcraftTmgContract } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argument = name => process.argv.slice(2).find(arg =>
  arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const deploymentName = argument("deployment-name") || "CHAR PLAINS";
const targetNumber = Number(argument("target-number") || 1);
assert.ok(Number.isInteger(targetNumber) && targetNumber > 0);
const outputArgument = process.argv.slice(2).find(arg => arg.startsWith("--output-dir="));
const output = path.resolve(ROOT, outputArgument?.slice("--output-dir=".length)
  || "build/ticket-24-ohana-char-plains-target-diagnostic-20261003-v1");
const sourceReportArgument = process.argv.slice(2).find(arg =>
  arg.startsWith("--source-report="));
const sourceReportPath = path.resolve(ROOT,
  sourceReportArgument?.slice("--source-report=".length)
  || "build/ticket-24-current-other19-shortest-clearance-20261003-v1/ramp-clearance-report.json");
const sourceReport = JSON.parse(await readFile(sourceReportPath, "utf8"));
const sourceRow = sourceReport.maps.find(row => row.slug === "ohana");
assert.ok(sourceRow?.sourceModule && sourceRow.bindingHash && sourceRow.overlayHash,
  "diagnose the exact source recorded by the current route report");
const sourceModule = await import(pathToFileURL(path.resolve(ROOT, sourceRow.sourceModule)));
const exportName = Object.keys(sourceModule).find(name => /_SEMANTIC_GEOMETRY_V\d+$/.test(name));
const raw = sourceModule[exportName];
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding, geometry,
  overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 });
assert.equal(binding.bindingHash, sourceRow.bindingHash);
assert.equal(overlay.receipt.overlayHash, sourceRow.overlayHash);
if(process.argv.includes("--verify-selected-ramp-routes")) {
  assert.ok(sourceRow.rampScope?.selectedRampIds?.length,
    "use a saved explicitly scoped report, not the entire historical corpus");
  const {createOfficialMarineChargeFixtureV2}=await import("./support/official-marine-charge-fixture-v2.mjs");
  const {createOfficialTerrainLosDataBundleV1}=await import("../packages/source-data/official-terrain-los-data-bundle-v1.mjs");
  const {getOfficialCurrentProductRecord}=await import("../packages/source-data/official-command-center-adapter-v1.mjs");
  const {certifyOfficialSpecialTerrainPlanV1}=await import("../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs");
  const {openOfficialSpecialTerrainRulesPendingV1,
    enumerateOfficialSpecialTerrainRulesV1,instantiateOfficialSpecialTerrainRulesV1,
    applyOfficialSpecialTerrainRulesV1}=await import("../packages/rule-atoms/official-special-terrain-rules-executor-v1.mjs");
  const fixture=await createOfficialMarineChargeFixtureV2({root:path.resolve(ROOT,"../.."),
    runtimeHash:hashStarcraftTmgContract({kind:"scoped-authored-ramp-rules",bindingHash:binding.bindingHash})});
  const terrainData=createOfficialTerrainLosDataBundleV1({dataset:fixture.dataset});
  const record=getOfficialCurrentProductRecord(fixture.dataset,"army_units:marine");
  const speed=/^(\d+)\/(\d+)$/u.exec(String(record.payload.stats?.speed||""));
  assert.ok(speed);const moveBudget=Number(speed[2])*1000;
  const results=[];
  for(const ramp of sourceRow.ramps) for(const direction of ["up","down"]) {
    const entry={accessPointId:ramp.accessPointId,direction};
    try {
      assert.ok(ramp.route?.rulesPlanPointDenominatorSupported,"full-base saved route required");
      const points=structuredClone(ramp.route.proposedPath);
      if(direction==="down")points.reverse();
      const first=points[0],last=points.at(-1);
      const state=fixture.battleState({activeSideKey:"player1",pieces:[{
        id:"scoped-ramp-marine",sideKey:"player1",positions:[{
          xInches:first.xMilliInches/1000,yInches:first.yMilliInches/1000}]}]});
      const actor=state.pieces[0],model=actor.models[0];
      assert.equal(Math.round(model.baseWidthInches*1000),1260);
      model.elevation=first.elevation;model.supportTerrainIds=[];
      state.phase="movement";state.rulesProcedureMode=true;
      state.officialTerrainLosDataBundle=terrainData;
      state.board={...state.board,widthInches:binding.battlefield.widthInches,
        heightInches:binding.battlefield.heightInches,terrain:structuredClone(overlay.rows),
        specialTerrainAgreement:overlay.agreement,
        accessPoints:overlay.agreement.terrainEntries.flatMap(terrain=>terrain.accessPoints.map(access=>({
          ...access,terrainId:terrain.terrainId,trainingTruth:false})))};
      const segmentIndex=points.findIndex((point,index)=>index+1<points.length
        && point.elevation!==points[index+1].elevation);
      assert.ok(segmentIndex>=0);
      const plan={planId:`scoped-${ramp.accessPointId}-${direction}`,movementType:"move",
        leadingModelId:model.id,maxDistanceMilliInches:moveBudget,
        placements:[{modelId:model.id,...last,supportTerrainIds:[]}],path:points,
        elevationTransitions:[{segmentIndex,accessPointId:ramp.accessPointId}],
        gapMouths:[],coherencyGapMouths:[]};
      const certified=certifyOfficialSpecialTerrainPlanV1({state,actor,plan,
        procedureKind:"special_terrain_movement_check",dataBundle:terrainData});
      entry.planCertified=true;
      const opened=openOfficialSpecialTerrainRulesPendingV1(state,{
        procedureKind:"special_terrain_movement_check",sideKey:"player1",actorUnitId:actor.id,
        candidatePlansComplete:true,rulesDenominatorComplete:true,candidatePlans:[plan]});
      const {parameterDomains}=enumerateOfficialSpecialTerrainRulesV1(opened.state,{});
      const domain=parameterDomains[0];
      const {action}=instantiateOfficialSpecialTerrainRulesV1(opened.state,domain,{
        choiceId:domain.constraints.choices[0].choiceId});
      const applied=applyOfficialSpecialTerrainRulesV1(opened.state,action);
      assert.equal(applied.ok,true);
      const finalModel=applied.state.pieces[0].models[0];
      assert.equal(finalModel.elevation,last.elevation);
      assert.equal(Math.round(finalModel.xInches*1000),last.xMilliInches);
      assert.equal(Math.round(finalModel.yInches*1000),last.yMilliInches);
      results.push({...entry,passed:true,planHash:certified.planHash,
        accessPointUses:certified.result.accessPointUses,start:first,end:last,
        pathPointCount:points.length,appliedElevation:finalModel.elevation});
    }catch(error){results.push({...entry,passed:false,error:String(error.message||error)});}
  }
  assert.equal(results.length,sourceRow.rampScope.selectedRampIds.length*2);
  const report={schema:"ticket24_scoped_authored_ramp_rules_probe_v1",bindingHash:binding.bindingHash,
    semanticRulesGeometryHash:geometry.semanticRulesGeometryHash,overlayHash:overlay.receipt.overlayHash,
    sourceReport:path.relative(ROOT,sourceReportPath),selectedRampIds:sourceRow.rampScope.selectedRampIds,
    printedSingleMarineMoveMilliInches:moveBudget,baseWidthMilliInches:1260,
    expectedDirectionCount:results.length,passedDirectionCount:results.filter(row=>row.passed).length,
    certifiedDirectionCount:results.filter(row=>row.planCertified).length,
    results,officialTerrainRulesExecuted:results.every(row=>row.passed),signedRoomCreated:false,legalRoomHistory:false,
    roomMutations:0,providerCalls:0,trainingTruth:false,
    caveat:"Actual official terrain kernel/executor in scoped constructed states, not initial legal deployment, activation lifecycle, signed Room Replay or whole-map acceptance."};
  await mkdir(output,{recursive:true});
  await writeFile(path.join(output,"selected-ramp-rules-probe.json"),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));process.exit(results.some(row=>!row.passed)?1:0);
}
if(process.argv.includes("--verify-legacy-default")) {
  const savedFile=path.resolve(ROOT,argument("saved-diagnostic")||"");
  assert.ok(savedFile.startsWith(path.join(ROOT,"build")+path.sep));
  const saved=JSON.parse(await readFile(savedFile,"utf8"));
  assert.equal(saved.bindingHash,binding.bindingHash);
  assert.equal(saved.overlayHash,overlay.receipt.overlayHash);
  const terrain=semanticReachabilityTerrainViewV1(geometry,saved.markerTargets,4.25,
    {exactMarkerSupport:true});
  const actual=auditOfficialCompetitiveMapSpatialReachabilityV1({
    seedId:binding.seedId,auditAuthority:"official_task_geometry",battlefield:binding.battlefield,
    baseProfiles:[{baseId:"round_32mm",shape:"round",widthMm:32,depthMm:32}],
    terrainPieces:terrain.pieces,entryEdgesBySide:saved.entryEdgesByPlayer,
    missionMarkers:saved.markerTargets,areaTargets:[],exactSemanticTargets:true,
    exactHighGroundRegions:geometry.regions.filter(r=>r.semanticClass==="standable_high_ground")
      .map(r=>({regionId:r.regionId,footprintCells:r.footprintCells,
        ...(r.cellResolutionMilliInches?{cellResolutionMilliInches:r.cellResolutionMilliInches}:{})})),
    elevationPortals:overlay.gateIndex.map(g=>({portalId:g.accessPointId,regionId:g.regionId,
      groundCoordinate:g.groundApproachPath[0],highCoordinate:{
        x:(g.gateFootprint.xMin+g.gateFootprint.xMax)/2,
        y:(g.gateFootprint.yMin+g.gateFootprint.yMax)/2},
      widthInches:g.gateWidthMilliInches/1000})),
  });
  assert.deepEqual(actual,saved.audit,"absent policy must preserve the entire old audit");
  const {verifyOfficialCompetitiveMapSpatialReachabilityV1}=await import(
    "../packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs");
  assert.equal(verifyOfficialCompetitiveMapSpatialReachabilityV1(saved.audit),true);
  const result={legacyDefaultExactlyEqual:true,auditVersion:actual.version,
    auditHash:actual.auditHash,sourceDiagnostic:path.relative(ROOT,savedFile),
    oldRoomReplayed:false,roomMutations:0,providerCalls:0,trainingTruth:false};
  await mkdir(output,{recursive:true});
  await writeFile(path.join(output,"legacy-default-compatibility-report.json"),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));process.exit(0);
}
if (process.argv.includes("--compare-ground-clearance")||process.argv.includes("--compare-high-clearance")) {
  if (argument("high-start") || argument("high-target") || argument("high-region")) {
    assert.ok(process.argv.includes("--compare-high-clearance")
      && !argument("saved-diagnostic") && !process.argv.includes("--high-source-contour"),
    "explicit high probes use current compiled geometry, not a relabeled saved graph");
    const parsePoint = name => {
      const values = String(argument(name) || "").split(",").map(Number);
      assert.ok(values.length === 2 && values.every(Number.isSafeInteger));
      assert.ok(values[0] > 0 && values[0] < binding.battlefield.widthInches * 1000
        && values[1] > 0 && values[1] < binding.battlefield.heightInches * 1000);
      return { x: values[0], y: values[1] };
    };
    const {compareSemanticGroundClearanceV1}=await import("./support/semantic-ground-clearance-diagnostic-v1.mjs");
    const comparison=compareSemanticGroundClearanceV1({binding,geometry,
      start:parsePoint("high-start"),target:parsePoint("high-target"),
      highRegionId:argument("high-region"),baseRadiusMilliInches:630});
    await mkdir(output,{recursive:true});
    await writeFile(path.join(output,"high-clearance-comparison.json"),JSON.stringify(comparison,null,2));
    console.log(JSON.stringify({output,explicitCurrentGeometryProbe:true,
      rows:comparison.rows.map(({route,...row})=>({...row,routePointCount:route.length})),
      officialRulesApplied:false,providerCalls:0}));
    process.exit(0);
  }
  const savedFile=path.resolve(ROOT,argument("saved-diagnostic")||"");
  assert.ok(savedFile.startsWith(path.join(ROOT,"build")+path.sep));
  const saved=JSON.parse(await readFile(savedFile,"utf8"));
  const {reportHash,...savedBody}=saved;
  assert.equal(reportHash,hashStarcraftTmgContract(savedBody));
  assert.equal(saved.bindingHash,binding.bindingHash);
  assert.equal(saved.overlayHash,overlay.receipt.overlayHash);
  const side=saved.sides.find(row=>row.sideId==="player1");
  const other=saved.sides.find(row=>row.sideId==="player2");
  const from=side.portals.find(row=>row.portalId==="semantic:ramp_pbr_northwest");
  const highMode=process.argv.includes("--compare-high-clearance");
  if(highMode)assert.ok(side.nearestReachableCentres[0]?.layer.startsWith("high:")
    &&side.nearestLocallyValidUnreachableCentres[0]);
  else assert.ok(from?.groundReached && other?.nearestReachableCentres[0]);
  const convert=p=>({x:Math.round(p.x*1000),y:Math.round(p.y*1000)});
  const {compareSemanticGroundClearanceV1}=await import("./support/semantic-ground-clearance-diagnostic-v1.mjs");
  const comparison=compareSemanticGroundClearanceV1({binding,geometry,
    start:convert(highMode?side.nearestReachableCentres[0].coordinate:from.groundSnappedCoordinate),
    target:convert(highMode?side.nearestLocallyValidUnreachableCentres[0].coordinate:other.nearestReachableCentres[0].coordinate),
    ...(highMode?{highRegionId:side.nearestReachableCentres[0].layer.slice("high:".length)}:{}),
    highSourceContour:highMode&&process.argv.includes("--high-source-contour"),
    baseRadiusMilliInches:630});
  await mkdir(output,{recursive:true});
  await writeFile(path.join(output,highMode?"high-clearance-comparison.json":"ground-clearance-comparison.json"),JSON.stringify(comparison,null,2));
  console.log(JSON.stringify({output,rows:comparison.rows.map(({route,...row})=>({...row,routePointCount:route.length})),
    officialRulesApplied:false,providerCalls:0}));
  process.exit(0);
}
if (process.argv.includes("--verify-ground-clearance-route")
  || process.argv.includes("--verify-high-clearance-route")) {
  const highProbe = process.argv.includes("--verify-high-clearance-route");
  assert.ok(!(highProbe && process.argv.includes("--verify-ground-clearance-route")));
  const filename=path.resolve(ROOT,argument("ground-route-report")||"");
  assert.ok(filename.startsWith(path.join(ROOT,"build")+path.sep));
  const comparison=JSON.parse(await readFile(filename,"utf8"));
  assert.equal(comparison.bindingHash,binding.bindingHash);
  assert.equal(comparison.semanticRulesGeometryHash,geometry.semanticRulesGeometryHash);
  const routeRow=comparison.rows.find(row=>row.shape==="round" && !row.widestProbe
    && row.stepMilliInches===(highProbe?125:250)
    && (highProbe?row.fullBaseHighRouteFound:row.fullBaseGroundRouteFound)===true);
  const route=routeRow?.route;
  assert.ok(route?.length>1);
  const {createOfficialMarineChargeFixtureV2}=await import("./support/official-marine-charge-fixture-v2.mjs");
  const {createOfficialTerrainLosDataBundleV1}=await import("../packages/source-data/official-terrain-los-data-bundle-v1.mjs");
  const {certifyOfficialSpecialTerrainPlanV1}=await import("../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs");
  const {getOfficialCurrentProductRecord}=await import("../packages/source-data/official-command-center-adapter-v1.mjs");
  const fixture=await createOfficialMarineChargeFixtureV2({root:path.resolve(ROOT,"../.."),
    runtimeHash:hashStarcraftTmgContract({kind:"ground-clearance-diagnostic",bindingHash:binding.bindingHash})});
  const terrainData=createOfficialTerrainLosDataBundleV1({dataset:fixture.dataset});
  const record=getOfficialCurrentProductRecord(fixture.dataset,"army_units:marine");
  const speed=/^(\d+)\/(\d+)$/u.exec(String(record.payload.stats?.speed||""));
  assert.ok(speed,"frozen printed Marine speed required");
  const moveBudget=Number(speed[2])*1000;
  // The diagnostic compresses collinear grid edges. Restore those exact
  // cardinal edges before splitting into printed-Speed plans, without a
  // diagonal shortcut or a larger synthetic movement budget.
  const expandedRoute=[route[0]];
  for(const end of route.slice(1)) {
    const start=expandedRoute.at(-1),dx=end.x-start.x,dy=end.y-start.y;
    assert.ok(dx===0||dy===0,"compressed ground route must remain cardinal");
    const distance=Math.abs(dx)+Math.abs(dy);
    for(let offset=routeRow.stepMilliInches;offset<distance;offset+=routeRow.stepMilliInches) expandedRoute.push({
      x:start.x+Math.sign(dx)*offset,y:start.y+Math.sign(dy)*offset});
    expandedRoute.push(end);
  }
  const chunks=[];let chunk=[expandedRoute[0]],length=0;
  for(const next of expandedRoute.slice(1)) {
    const prev=chunk.at(-1),segment=Math.hypot(next.x-prev.x,next.y-prev.y);
    assert.ok(segment<=moveBudget);
    if(length+segment>moveBudget || chunk.length===60){chunks.push(chunk);chunk=[prev];length=0;}
    chunk.push(next);length+=segment;
  }
  if(chunk.length>1)chunks.push(chunk);
  const receipts=[];let failure=null;
  for(const [index,points] of chunks.entries()) {
    const start=points[0],end=points.at(-1);
    const state=fixture.battleState({pieces:[{id:"ground-probe-marine",sideKey:"player1",
      positions:[{xInches:start.x/1000,yInches:start.y/1000}]}]});
    state.phase="movement";
    state.board={...state.board,widthInches:binding.battlefield.widthInches,
      heightInches:binding.battlefield.heightInches,terrain:overlay.rows,
      specialTerrainAgreement:overlay.agreement};
    const actor=state.pieces[0],model=actor.models[0];
    if(highProbe)model.elevation="high";
    assert.equal(Math.round(model.baseWidthInches*1000),1260);
    const plan={planId:`ground-route-chunk-${index}`,movementType:"move",leadingModelId:model.id,
      maxDistanceMilliInches:moveBudget,
      placements:[{modelId:model.id,xMilliInches:end.x,yMilliInches:end.y,elevation:highProbe?"high":"ground",supportTerrainIds:[]}],
      path:points.map(p=>({xMilliInches:p.x,yMilliInches:p.y,elevation:highProbe?"high":"ground"})),
      elevationTransitions:[],gapMouths:[],coherencyGapMouths:[]};
    try{
      const result=certifyOfficialSpecialTerrainPlanV1({state,actor,plan,
        procedureKind:"special_terrain_movement_check",dataBundle:terrainData});
      receipts.push({index,planHash:result.planHash,accessPointUses:result.result.accessPointUses,
        start,end,pathPointCount:points.length});
    }catch(error){failure={index,error:String(error.message||error),start,end};break;}
  }
  const report={schema:highProbe?"ticket24_high_route_rules_probe_v1":"ticket24_ground_route_rules_probe_v1",bindingHash:binding.bindingHash,
    overlayHash:overlay.receipt.overlayHash,sourceComparison:path.relative(ROOT,filename),
    baseWidthMilliInches:1260,maxDistanceMilliInchesPerPlan:moveBudget,
    ...(highProbe?{highRegionId:comparison.highRegionId,
      routeGridMilliInches:routeRow.stepMilliInches}:{}),
    expectedChunkCount:chunks.length,certifiedChunkCount:receipts.length,receipts,failure,
    officialRulesApplied:false,officialRulesPlanCertified:!failure,
    legalRoomHistory:false,roomMutations:0,providerCalls:0,trainingTruth:false,
    caveat:"Real Rules certify every contiguous terrain-only plan with printed single-Marine Move; no activation/lifecycle, signed Room, or initial legal deployment history is proved."};
  await mkdir(output,{recursive:true});
  await writeFile(path.join(output,highProbe?"high-route-rules-probe.json":"ground-route-rules-probe.json"),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
  process.exit(failure?1:0);
}
const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
  root: path.resolve(ROOT, "../..") });
const draftBundle = createOfficialMissionDeploymentDraftDataBundleV1({
  dataset: source.dataset });
const geometryBundle = createOfficialDeploymentGeometryDataBundleV1({
  dataset: source.dataset, missionDeploymentDraftDataBundle: draftBundle });
const deployment = geometryBundle.geometryProfiles.find(row =>
  row.name === deploymentName && row.engagementScale === "Skirmish");
assert.ok(deployment, `frozen Skirmish deployment required: ${deploymentName}`);
for (const dimension of ["widthInches", "heightInches"]) {
  assert.equal(deployment.battlefield[dimension], binding.battlefield[dimension]);
}
const mission = draftBundle.missionProfiles.find(row =>
  row.engagementScale === deployment.engagementScale);
const draft = completeOfficialRoomDraftV1(draftBundle, mission.recordKey,
  deployment.recordKey, deployment.engagementScale);
const deploymentBinding = createOfficialDeploymentGeometryBindingV1({
  deploymentGeometryDataBundle: geometryBundle,
  missionDeploymentDraftDataBundle: draftBundle,
  missionDeploymentDraftState: draft });
const terrainView = semanticReachabilityTerrainViewV1(geometry,
  deploymentBinding.markerTargets, 4.25, { exactMarkerSupport: true });
const diagnostics = [];
const audit = auditOfficialCompetitiveMapSpatialReachabilityV1({
  seedId: binding.seedId, auditAuthority: "official_task_geometry",
  battlefield: binding.battlefield,
  baseProfiles: [{ baseId: "round_32mm", shape: "round", widthMm: 32, depthMm: 32 }],
  terrainPieces: terrainView.pieces,
  entryEdgesBySide: deploymentBinding.entryEdgesByPlayer,
  missionMarkers: deploymentBinding.markerTargets,
  areaTargets: [], exactSemanticTargets: true,
  ...(argument("physical-clearance-policy") ? {
    physicalClearancePolicy: argument("physical-clearance-policy") } : {}),
  exactHighGroundRegions: geometry.regions.filter(row =>
    row.semanticClass === "standable_high_ground").map(row => ({
    regionId: row.regionId, footprintCells: row.footprintCells,
    ...(row.cellResolutionMilliInches ? {
      cellResolutionMilliInches: row.cellResolutionMilliInches } : {}) })),
  elevationPortals: overlay.gateIndex.map(gate => ({
    portalId: gate.accessPointId, regionId: gate.regionId,
    groundCoordinate: gate.groundApproachPath[0],
    highCoordinate: {
      x: (gate.gateFootprint.xMin + gate.gateFootprint.xMax) / 2,
      y: (gate.gateFootprint.yMin + gate.gateFootprint.yMax) / 2 },
    widthInches: gate.gateWidthMilliInches / 1000,
  })),
  diagnosticSink: value => diagnostics.push(value),
  includeDiagnosticGrid: true,
});
const marker = deploymentBinding.markerTargets.find(row => row.number === targetNumber);
assert.ok(marker, `frozen marker required: ${targetNumber}`);
const targetId = `mission-marker-${targetNumber}`;
const sides = diagnostics[0].sides.map(side => {
  const proximity = side.targetProximity.find(row => row.targetId === targetId);
  const sideAudit = audit.baseProfileAudits[0].sideAudits
    .find(row => row.sideId === side.sideId);
  const target = sideAudit.targetAudits.find(row => row.targetId === targetId);
  return { sideId: side.sideId, productionTaskResult: target,
    entrySegments: sideAudit.entrySegments,
    legalEntryWitnessCount: sideAudit.legalEntryWitnessCount,
    opponentEntryReachable: sideAudit.opponentEntryReachable,
    portals: side.portals,
    ...proximity,
    gridEvidence: side.gridEvidence,
    nearestCandidates: proximity.nearestCandidates.map(candidate => ({
      ...candidate,
      intersectedSemanticClasses: [...new Set(candidate.intersectedTerrainPieceIds
        .map(id => geometry.regions.find(region =>
          id.startsWith(`${region.regionId}:`))?.semanticClass))],
      semanticSightQuery: evaluateSemanticMapLineOfSightV1(geometry, {
        attacker: candidate.coordinate, target: marker.coordinate }),
    })) };
});
const body = { schema: "ticket24_ohana_official_deployment_target_diagnostic_v2",
  sourceModule: sourceRow.sourceModule,
  sourceReportHash: sourceReport.reportHash,
  bindingHash: binding.bindingHash, overlayHash: overlay.receipt.overlayHash,
  datasetHash: source.dataset.datasetHash,
  deploymentGeometryBindingHash: deploymentBinding.bindingHash,
  deploymentName, deploymentRecordKey: deployment.recordKey,
  targetNumber, markerTargets: deploymentBinding.markerTargets,
  entryEdgesByPlayer: deploymentBinding.entryEdgesByPlayer,
  // Planning context only: no second graph query or changed official card.
  allFrozenSkirmishDeployments: geometryBundle.geometryProfiles
    .filter(row => row.engagementScale === "Skirmish")
    .map(row => ({ name: row.name, recordKey: row.recordKey,
      entryEdgesByColour: row.entryEdgesByColour, missionMarkers: row.missionMarkers })),
  scope: "one_current_base_official_deployment_markers_without_quarter_probes",
  audit, sides, providerCalls: 0, signedRoomActions: 0,
  formalRoomAccepted: false, trainingTruth: false,
  caveat: "Reachable centres belong to the production conservative task graph. Semantic sight query is not an official Room control receipt; neither proves a swept legal unit movement." };
await mkdir(output, { recursive: true });
await writeFile(path.join(output, "target-diagnostic.json"),
  `${JSON.stringify({ ...body, reportHash: hashStarcraftTmgContract(body) }, null, 2)}\n`);
console.log(JSON.stringify({ output,
  sides: sides.map(side => ({ sideId: side.sideId,
    entrySegments: side.entrySegments,
    legalEntryWitnessCount: side.legalEntryWitnessCount,
    opponentEntryReachable: side.opponentEntryReachable,
    taskReachable: side.productionTaskResult.reachable,
    nearCentres: side.reachableCentreWithinControlRangeCount,
    closestReachable: side.nearestReachableCentres[0],
    localUnreachable: side.locallyValidUnreachableCentreCount,
    semanticVisibleNearCentres: side.nearestCandidates.filter(candidate =>
      candidate.semanticSightQuery.visible).length })),
  providerCalls: 0, trainingTruth: false }));
