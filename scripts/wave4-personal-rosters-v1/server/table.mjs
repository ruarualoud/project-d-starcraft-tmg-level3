import {requireValue} from './vault.mjs'

// Only these specific PvE pairings fail the recommended electronic terrain
// agreement. Keep source outlines, markers, deployment and placement policy.
export const lowWalls={
  'faction_cards:EyCV5SmTPXTrpqS6iy3e':{'skirmish-d3-3':['wall-1-south']},
  'faction_cards:xxcLAuwGbNzHzggnAGLW':{'skirmish-d3-2':['wall-6-west','wall-3-east']},
  'faction_cards:yQ2mHJMUvEaupcdRVwjm':{'skirmish-d3-2':['wall-6-west','wall-3-east']},
  'faction_cards:BRp1aN4Ebvu3Wuc8afJj':{'standard-d6-5':['wall-5-northeast']},
  'faction_cards:gWudxJ1dMPAF8vP6UghB':{'standard-d6-4':['wall-3-southeast'],'standard-d6-5':['wall-4-southwest']}
}
export function battleMap(config,seedId,deployment){
  const t=config.preview({seedId}).recommendedTerrainSetup
  requireValue(!t.pendingSurfaceInstanceIds.length,'PRODUCT_MAP_SURFACE_INPUT_REQUIRED')
  const valuesByInstance=structuredClone(t.valuesByInstance)
  for(const id of lowWalls[deployment]?.[seedId]??[]){
    const row=t.recommendations.find(r=>r.instanceId===id)
    const a=valuesByInstance[id]?.attributes
    requireValue(row?.sizeOrigin==='electronic_recommendation_not_official'&&a?.terrainKind==='ordinary'&&a.size===2,'TERRAIN_AGREEMENT_CHANGED')
    a.size=1
  }
  return {seedId,terrainSetup:{valuesByInstance}}
}
