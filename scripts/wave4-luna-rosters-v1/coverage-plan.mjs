import assert from 'node:assert/strict'
import {sha} from './brief.mjs'
import {deploymentFacts,terrainFacts} from './coverage-tables.mjs'

export const coverageGroups={
  'coverage-small':['S1','S2','S3','S4','S5','S6'],
  'coverage-large-a':['L1','L2','L3'],
  'coverage-large-b':['L4','L5','L6'],
  'coverage-meeting':['L7']
}
export const coverageBatches=Object.keys(coverageGroups)
const terrainCache=new WeakMap()
export const raceOrder=['Terran','Zerg','Protoss']
const styles={B:'balanced',A:'aggressive',C:'control'}

function scenarios(product,batch){
  const {t,candidates}=product.coverage
  const rows=t.rows.filter(row=>coverageGroups[batch].includes(row.code.split('m')[0]))
  assert.equal(rows.length,batch==='coverage-meeting'?6:18)
  const jobs=[]
  for(const row of rows){
    for(const race of raceOrder){
      const options=candidates.filter(p=>p.setupId===row.setup.id && p.army.faction===race)
      assert.ok(options.length>=2 && options.length<=9)
      jobs.push({key:row.code+race[0],race,row,options})
    }
  }
  return jobs
}

export function coverageRequest(product,batch){
  const jobs=scenarios(product,batch)
  const {config}=product.coverage.t
  if(!terrainCache.has(config))terrainCache.set(config,new Map())
  const cache=terrainCache.get(config)
  const {setup}=jobs[0].row
  const mission=product.cat.gameCards.find(c=>'faction_cards:'+c.id===setup.missionRecordKey)
  const properties={},maps={},deployments={},candidates={}
  for(const {row,key,race,options} of jobs){
    const [d,m]=row.code.split('m')
    deployments[d]??=deploymentFacts(row)
    if(!cache.has(row.seedId))cache.set(row.seedId,terrainFacts(config,row.seedId))
    maps['m'+m]??={seedId:row.seedId,terrain:cache.get(row.seedId)}
    candidates[race]??=options.map(({army},idx)=>({pick:idx+1,faction:army.factionCardId,
      cards:army.tacticalCardIds,units:army.roster.map(u=>[u.unitId,u.size,u.supply,...u.activeUpgrades.map(i=>u.availableUpgrades[i].name)])}))
    const codes=options.flatMap((_,idx)=>Object.keys(styles).map(s=>String(idx+1)+s))
    properties[key]={type:'array',items:{type:'string',enum:codes},minItems:3,maxItems:3}
  }
  const facts={minerals:setup.minerals,mission:mission.name,scoring:mission.scoringConditions,
    startingSupply:mission.startingSupply,extraSupply:mission.extraSupply,
    dimensions:jobs[0].row.profile.battlefield,deployments,maps,candidates}
  const tool={name:'choose_matchups',strict:true,
    description:'Each key is deployment + map + AI race initial. Three tokens per key, vs Terran, Zerg, Protoss respectively.',
    parameters:{type:'object',properties,required:Object.keys(properties),additionalProperties:false}}
  const request={schemaVersion:'starcraft_tmg_direct_provider_request_v1',intent:'chat',promptPack:'wave4_public_matchups_v1',
    promptNodes:[{nodeId:'public-table-candidates',nodeType:'situation',content:facts}],
    userMessage:[
      'You are Luna selecting StarCraft TMG Wave4 armies for AI side blue. Use choose_matchups once.',
      'Every candidate is a legal AI army. A unit tuple is id,size,supply,then purchased upgrades. No human list is available. Do not assume a known enemy faction, lineup or private information.',
      'Coordinates are inches from bottom left. Deployment segments give side,start,end,zone depth. Markers give x,y,affinity. Terrain tuples give kind,height,size,blocks placement,approx bounds xMin,yMin,xMax,yMax. They do not prove exact sight lines or paths.',
      'For every deployment × map × AI race initial T/Z/P, choose a candidate and play style separately versus each enemy race including mirrors. Compare entry lanes, midfield vs flank scoring, objective mobility, terrain and plausible broad race threats. Select for competitive scoring. Reuse where warranted, avoid arbitrary rotation or uniform defaults.',
      'Each required key has exactly THREE selections, enemy Terran first, Zerg second, Protoss third. Each string is your AI candidate number within that AI race plus B balanced, A aggressive tempo, or C area control. Choose the style for this board and matchup. No commentary.'
    ].join(' '),
    responseContract:{allowedChannels:['roster'],decisionCandidateSource:'public_ai_candidates_only'},
    agentLoop:{mode:'native_tools',tools:[{type:'function',function:tool}],toolChoice:'required',continuationMessages:[]},
    maxOutputUnits:16384}
  return {...request,requestId:'wave4-luna-'+batch+'-'+sha(request).slice(0,24)}
}

export function bindSelections(product,batch,choices){
  const jobs=scenarios(product,batch)
  assert.deepEqual(Object.keys(choices).sort(),jobs.map(j=>j.key).sort())
  const results=[]
  for(const {row,race,key,options} of jobs){
    const picks=choices[key]
    assert.ok(Array.isArray(picks)&&picks.length===3,key)
    for(const [i,opponentRace] of raceOrder.entries()){
      const token=picks[i]
      assert.match(token,/^[1-9][BAC]$/)
      const source=options[Number(token[0])-1]
      assert.ok(source && source.army.faction===race,key)
      const {setup,seedId,deploymentRecordKey}=row
      const id='luna-'+row.code+'-'+race[0]+'-'+opponentRace[0]
      const army={...source.army,id,deploymentId:deploymentRecordKey.split(':')[1]}
      const preset={id,label:source.label,style:styles[token[1]],setupId:setup.id,seedId,deploymentRecordKey,opponentRace,army}
      results.push({preset,sourceId:source.id,token,key})
    }
  }
  return results
}
