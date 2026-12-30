import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {verifyOfficialReleaseManifestV2} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/source-data/official-release-context-v2.mjs'
import {readOfficialReviewedDeploymentGeometryV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/source-data/official-reviewed-deployment-geometry-v1.mjs'
import {createOfficialMissionDeploymentDraftDataBundleV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/source-data/official-mission-deployment-draft-data-bundle-v1.mjs'
import {completeOfficialRoomDraftV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/product-composition/official-standard-room-factory-v1.mjs'
import {createOfficialDeploymentGeometryDataBundleV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/source-data/official-deployment-geometry-data-bundle-v1.mjs'
import {createOfficialDeploymentGeometryBindingV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs'
import {createOfficialPremadeMapConfiguratorV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/product-composition/official-premade-map-configurator-v1.mjs'
import {getOfficialReleaseModelBaseGeometryBundleV2} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/source-data/official-model-base-geometry-data-bundle-v1.mjs'
import {createOfficialTerrainLosDataBundleV2} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/source-data/official-terrain-los-data-bundle-v1.mjs'
import {compileOfficialPremadeMapRoomSourceV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/product-composition/official-premade-map-room-source-v1.mjs'
import {certifyAndFreezeOfficialCompetitiveMapSemanticRoomV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs'

const meetingKey='faction_cards:f1fL4RiJ2zPOF4BeDlgl'
export function meetingProduct(product){
  const read=name=>JSON.parse(readFileSync(new URL('../../build/personal-server-JlLxcU/scripts/personal/'+name+'.json',import.meta.url)))
  const {releaseContext:base,dataset,snapshot}=product.release
  const manifest=verifyOfficialReleaseManifestV2(read('meeting-manifest'))
  const deploymentCardGeometry=read('reviewed-deployments')
  assert.deepEqual(manifest.source,base.manifest.source)
  assert.equal(manifest.releaseId,base.manifest.releaseId)
  assert.deepEqual({...manifest.components,deploymentCardGeometry:base.manifest.components.deploymentCardGeometry},base.manifest.components)
  assert.equal(manifest.components.deploymentCardGeometry.ref,'scripts/personal/reviewed-deployments.json')
  assert.deepEqual(deploymentCardGeometry.cards.slice(0,2),base.resources.deploymentCardGeometry.cards)
  assert.equal(deploymentCardGeometry.cards[2].recordKey,meetingKey)
  const resources={...base.resources,deploymentCardGeometry}
  const releaseContext={...base,manifest,resources}
  readOfficialReviewedDeploymentGeometryV1({dataset,releaseContext})
  return {...product,release:{releaseContext,dataset,snapshot},meeting:true,
    audit:(army,setup,side)=>product.audit(army,setup,side,releaseContext),
    setups:product.setups.filter(s=>s.scale==='Standard').map(s=>({...s,sourceHash:manifest.manifestHash}))}
}

export function tables({release,setups,meeting=false}){
  const draftSource=createOfficialMissionDeploymentDraftDataBundleV1(release)
  const geometry=createOfficialDeploymentGeometryDataBundleV1({...release,missionDeploymentDraftDataBundle:draftSource})
  const config=createOfficialPremadeMapConfiguratorV1()
  const maps=config.readMaps()
  const result=[]
  for(const setup of setups){
    const {scale,missionRecordKey}=setup
    const profiles=geometry.geometryProfiles.filter(d=>d.engagementScale===scale&&(!meeting||d.recordKey===meetingKey))
    const seeds=maps.filter(m=>m.engagementScale===scale).map(m=>m.seedId).sort()
    assert.equal(profiles.length,meeting?1:6)
    const small=scale==='Skirmish'
    assert.deepEqual(seeds,Array.from({length:small?3:6},(_,i)=>(small?'skirmish-d3-':'standard-d6-')+(i+1)))
    for(const [i,profile] of profiles.entries()){
      const deploymentRecordKey=profile.recordKey
      const draft=completeOfficialRoomDraftV1(draftSource,missionRecordKey,deploymentRecordKey,scale)
      const binding=createOfficialDeploymentGeometryBindingV1({deploymentGeometryDataBundle:geometry,
        missionDeploymentDraftDataBundle:draftSource,missionDeploymentDraftState:draft})
      assert.equal(binding.deploymentRecordKey,deploymentRecordKey)
      assert.equal(binding.colourByPlayer.player2,'blue')
      assert.ok(binding.geometryExecutionReady && binding.entryEdgesAssigned)
      for(const seedId of seeds){
        const code=(small?'S':'L')+(meeting?7:i+1)+'m'+seedId.at(-1)
        result.push({code,setup,seedId,profile,binding,deploymentRecordKey})
      }
    }
  }
  assert.equal(new Set(result.map(t=>t.code)).size,meeting?6:54)
  return {rows:result,geometry,config}
}

export function terrainInput(config,seedId){
  const {recommendedTerrainSetup:t}=config.preview({seedId})
  assert.deepEqual(t.pendingSurfaceInstanceIds,[])
  return {seedId,terrainSetup:{valuesByInstance:t.valuesByInstance}}
}

// Approximate extents of the actual configured terrain cells, in the same
// bottom-left coordinate system as deployment markers. Not a pathfinder.
export function terrainFacts(config,seedId){
  const v=config.preview(terrainInput(config,seedId))
  const groups=new Map()
  for(const piece of v.rulesTerrain){
    const {terrainGroupId:id,footprint:f,terrainKind,heightTier,blocksPlacement,size}=piece
    const row=groups.get(id)??[terrainKind,heightTier,size,+blocksPlacement,Infinity,Infinity,-Infinity,-Infinity]
    row[4]=Math.min(row[4],f.xMin)
    row[5]=Math.min(row[5],f.yMin)
    row[6]=Math.max(row[6],f.xMax)
    row[7]=Math.max(row[7],f.yMax)
    groups.set(id,row)
  }
  assert.ok(groups.size>0)
  return [...groups.values()].map(row=>row.map(x=>typeof x==='number'?+x.toFixed(1):x))
}

export function deploymentFacts({profile:p}){
  const edges=colour=>p.entryEdgesByColour[colour].segments.map(s=>[s.side,s.startInches,s.endInches,s.zoneOfInfluenceDepthInches])
  return {name:p.name,red:edges('red'),blue:edges('blue'),
    markers:p.missionMarkers.map(m=>[m.coordinate.x,m.coordinate.y,m.affinityColour])}
}

// Same map+deployment certificate as both Flow17 factories, without room provisioning.
export function prepareCertification({release:{dataset,releaseContext}},{config,geometry}){
  const modelGeometryBundle=getOfficialReleaseModelBaseGeometryBundleV2(releaseContext)
  const terrainLosDataBundle=createOfficialTerrainLosDataBundleV2({context:releaseContext})
  const sources=new Map()
  return ({seedId,binding})=>{
    const roomId='wave4-luna-map-'+seedId
    if(!sources.has(seedId)){
      const input=config.prepareRoomConfiguration(terrainInput(config,seedId),{roomId})
      sources.set(seedId,{...compileOfficialPremadeMapRoomSourceV1(input),semanticTerrain:input.semanticTerrain})
    }
    const {adapterCatalogue,compilation,semanticTerrain}=sources.get(seedId)
    assert.equal(compilation.engagementScale,binding.engagementScale)
    const {freeze}=certifyAndFreezeOfficialCompetitiveMapSemanticRoomV1({adapterCatalogue,compilation,semanticTerrain,
      roomId,dataset,modelGeometryBundle,terrainLosDataBundle,participantIds:['player1','player2'],
      deploymentGeometryBinding:binding,deploymentGeometryDataBundle:geometry})
    return freeze
  }
}
