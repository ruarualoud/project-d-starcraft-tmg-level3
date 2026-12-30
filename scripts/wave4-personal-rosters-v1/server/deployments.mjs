import {lowWalls} from './table.mjs'
import {verifyOfficialReleaseManifestV2} from '../../packages/source-data/official-release-context-v2.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createOfficialDeploymentGeometryDataBundleV1} from '../../packages/source-data/official-deployment-geometry-data-bundle-v1.mjs'

// Use the geometry accepted by this exact engineering release. The human draft's
// narrower card pool remains independent of the PvE table selection.
export function forBattle({dataset,snapshot,context},scale){
  const {geometryProfiles}=createOfficialDeploymentGeometryDataBundleV1({dataset,snapshot,releaseContext:context})
  const edges=g=>g.segments.map(s=>[s.side,s.startInches,s.endInches])
  return Object.fromEntries(geometryProfiles.filter(g=>g.engagementScale===scale).map(g=>[g.recordKey,{
    lowWalls:lowWalls[g.recordKey],name:g.name,coordinateSystem:g.coordinateSystem,battlefield:g.battlefield,
    entryEdgeLegend:'side, start and end in inches. Player 1 is red and player 2 is blue.',
    red:edges(g.entryEdgesByColour.red),blue:edges(g.entryEdgesByColour.blue),
    missionMarkers:g.missionMarkers.map(({number,coordinate,affinityColour})=>({number,...coordinate,affinityColour}))
  }]))
}
export const MEETING='faction_cards:f1fL4RiJ2zPOF4BeDlgl'
// The supplemental candidate is used only for this one unchanged card. Keep
// all source, scope, army and media bindings unchanged in every other room.
export function meetingCandidate(inputs) {
  const read=name=>JSON.parse(readFileSync(new URL('./'+name,import.meta.url)))
  const manifest=verifyOfficialReleaseManifestV2(read('meeting-manifest.json'))
  const base=inputs.context.manifest
  assert.deepEqual(manifest.source,base.source)
  assert.equal(manifest.releaseId,base.releaseId)
  const {deploymentCardGeometry,...other}=manifest.components
  assert.deepEqual({...other,deploymentCardGeometry:base.components.deploymentCardGeometry},base.components)
  assert.equal(deploymentCardGeometry.ref,'scripts/personal/reviewed-deployments.json')
  const resources={...inputs.context.resources,deploymentCardGeometry:read('reviewed-deployments.json')}
  const candidate={...inputs,context:{...inputs.context,manifest,resources}}
  const card=forBattle(candidate,'Standard')[MEETING]
  assert(card)
  return {candidate,card:{...card,releaseHash:manifest.manifestHash}}
}
