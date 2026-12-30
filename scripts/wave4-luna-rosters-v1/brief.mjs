import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mapFacts,keyId} from './product.mjs'

// Public scenarios only. A batch name selects constant jobs. No player or room input.
export const races={
  Terran:['terran_armed_forces','raynor_s_raiders','nova_covert_ops'],
  Zerg:['zerg_swarm','kerrigan_s_swarm','zagara_s_swarm','stukov_s_forces'],
  Protoss:['daelaam','khalai','nerazim','templar_caste','tal_darim']
}
const counters={Terran:['Zerg','kerrigan_s_swarm'],Zerg:['Protoss','tal_darim'],Protoss:['Terran','raynor_s_raiders']}
export const initial=Object.keys(races).flatMap(r=>[r,r+'-factions'])
export const batches=[...initial,...initial.map(b=>b+'-fix')]
export function jobsFor(product,batch){
  assert.ok(batches.includes(batch),'UNKNOWN_PUBLIC_BATCH')
  const [race,extended]=batch.replace(/-fix$/,'').split('-')
  const [first,...others]=races[race]
  const [enemy,enemyFaction]=counters[race]
  const jobs=[]
  for(const setup of product.setups){
    const minerals=setup.minerals
    for(const factionCardId of extended?others:[first]){
      const id='luna-'+minerals+'-'+factionCardId
      jobs.push({id,factionCardId,minerals,style:'balanced',opponentRace:'*',seedId:'*'})
      if(!extended){
        const specific=minerals===2000
        jobs.push({id:id+'-vs-'+(specific?enemyFaction:enemy),factionCardId,minerals,
          style:specific?'control':'aggressive',opponentRace:enemy,
          ...(specific?{opponentFactionId:enemyFaction}:{}),seedId:setup.seedId})
      }
    }
  }
  return jobs
}

const string={type:'string'}
const array=items=>({type:'array',items})
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const option=values=>({...string,enum:values})
export const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')

function catalogue({cat,builder},jobs){
  const rule=builder.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle
  const ids=new Set()
  const cardFacts=({id,name,cost,slots,resource,resourceType,boosts,isUnique})=>({
    id,name,gas:cost,slots,resource,resourceType,isUnique,abilities:boosts?.map(b=>b.description)})
  const factions=[...new Set(jobs.map(j=>j.factionCardId))].map(id=>{
    const card=cat.cards.find(c=>c.id===id && c.isFactionCard)
    const allowed=rule.eligibilityMatrix.filter(r=>r.eligible&&r.factionRecordKey==='tactical_cards:'+id)
    allowed.forEach(r=>ids.add(r.candidateRecordKey))
    const select=(prefix,rows)=>rows.filter(c=>allowed.some(r=>r.candidateRecordKey===prefix+':'+c.id)).map(c=>c.id)
    return {...cardFacts(card),race:card.faction,units:select('army_units',cat.units),tactics:select('tactical_cards',cat.cards)}
  })
  const constraints=rule.armyBuildingConstraints.filter(c=>c.factionRecordKey?
    factions.some(f=>f.id===keyId(c.factionRecordKey)):c.recordKeys.some(k=>ids.has(k)))
    .map(c=>({kind:c.kind,forFaction:c.factionRecordKey&&keyId(c.factionRecordKey),ids:c.recordKeys.map(keyId)}))
  const tactics=cat.cards.filter(c=>ids.has('tactical_cards:'+c.id)).map(cardFacts)
  const units=cat.units.filter(u=>ids.has('army_units:'+u.id)).map(u=>{
    const recordKey='army_units:'+u.id
    const profiles=builder.unitCompositionProfiles.find(p=>p.recordKey===recordKey).compositionOptions
    const upgrades=builder.purchasableUpgradeProfiles.filter(p=>p.recordKey===recordKey)
    return {id:u.id,slot:u.unitType,unique:u.isUnique,tags:u.tags,stats:u.printedStats,
      sizes:profiles.map(p=>({size:p.compositionKind,models:p.startingModels,supply:p.startingSupply,minerals:p.mineralCost})),
      abilities:u.upgrades.map(({name,description,costS,costL,activation})=>{
        const entry=upgrades.find(p=>p.upgradeName===name)
        return {name,description,activation,...(entry?{buy:[costS,costL],specialist:entry.specialistAssignmentRequired}:{})}
      })}
  })
  return {factions,constraints,tactics,units}
}

// A failed selection remains Luna's to revise. Supply a shortlist of slot
// repairs, never apply a card, change a unit or delete an upgrade here.
function slotFeedback({choice,error},job,{factions,tactics,units,constraints}){
  const faction=factions.find(f=>f.id===job.factionCardId)
  const used={},invalidUpgrades=[]
  let knownMinerals=0
  for(const row of choice.units){
    const unit=units.find(u=>u.id===row.unitId)
    const size=unit?.sizes.find(s=>s.size===row.size)
    if(!size)return {choice,error,unavailableUnitOrSize:row.unitId,
      instruction:'Rebuild with the specified faction only. Replace every unit or tactic absent from its lists. Check slots and cost again.'}
    used[unit.slot]=(used[unit.slot]||0)+size.supply
    knownMinerals+=size.minerals
    for(const name of row.upgrades){
      const price=unit.abilities.find(a=>a.name===name)?.buy
      if(price)knownMinerals+=price[row.size==='small'?0:1]
      else invalidUpgrades.push({unitId:row.unitId,name})
    }
  }
  const required=constraints.filter(c=>c.forFaction===faction.id&&c.kind==='exactly_one_tactical_group')
  const options=tactics.filter(t=>faction.tactics.includes(t.id))
  const valid=cards=>required.every(g=>cards.filter(c=>g.ids.includes(c.id)).length===1)
  const gasLimit=job.minerals/10
  const possible=[]
  function search(start,cards,gas,slots){
    if(valid(cards)&&Object.keys(used).every(k=>(slots[k]||0)>=used[k])){
      const ids=cards.map(c=>c.id)
      const prior=[...choice.tacticalCardIds]
      let edits=0
      for(const id of ids)prior.includes(id)?prior.splice(prior.indexOf(id),1):edits++
      possible.push({ids,gas,edits:edits+prior.length})
      return
    }
    for(let i=start;i<options.length;i++){
      const c=options[i]
      if(gas+c.gas>gasLimit||(!c.isUnique&&!c.gas))continue
      if(required.some(g=>g.ids.includes(c.id)&&cards.some(t=>g.ids.includes(t.id))))continue
      const more={...slots}
      for(const [k,v] of Object.entries(c.slots))more[k]=(more[k]||0)+v
      search(i+Number(c.isUnique||!c.gas),[...cards,c],gas+c.gas,more)
    }
  }
  search(0,[],0,faction.slots)
  const slotOptions=possible.sort((a,b)=>a.edits-b.edits||a.gas-b.gas).slice(0,8)
  return {choice,error,knownMinerals,invalidUpgrades,used,slotOptions}
}

export function requestFor(product,batch,failures){
  const jobs=jobsFor(product,batch).filter(j=>!failures||failures.some(r=>r.choice.id===j.id))
  assert.ok(jobs.length,'NO_REJECTED_JOBS')
  const {factions,constraints,tactics,units}=catalogue(product,jobs)
  const maps=[...new Set(jobs.map(j=>j.seedId))].filter(id=>id!=='*').map(mapFacts)
  const scales=product.setups.map(s=>{
    const {name,startingSupply,extraSupply,scoringConditions,gameLength}=product.cat.gameCards.find(c=>c.id===keyId(s.missionRecordKey))
    return {minerals:s.minerals,gas:s.minerals/10,mission:name,startingSupply,extraSupply,scoringConditions,gameLength,deployment:s.deployment}
  })
  const facts={jobs,scales,maps,factions,constraints,tactics,units}
  if(failures)facts.revisions=failures.map(r=>slotFeedback(r,jobs.find(j=>j.id===r.choice.id),facts))
  const improved=failures||batch.endsWith('-factions')
  if(improved){
    facts.prices=units.map(u=>({unit:u.id,slot:u.slot,
      sizes:u.sizes.map(s=>[s.size,s.minerals,s.supply]),
      purchasableOnly:u.abilities.filter(a=>a.buy).map(a=>[a.name,...a.buy])}))
    facts.cardSlots=[...factions,...tactics].map(t=>[t.id,t.gas,Object.fromEntries(Object.entries(t.slots).filter(([,n])=>n))])
  }
  const upgradeName=improved?option([...new Set(units.flatMap(u=>u.abilities.filter(a=>a.buy).map(a=>a.name)))]):string
  const row=object({id:option(jobs.map(j=>j.id)),label:string,tacticalCardIds:array(option(tactics.map(t=>t.id))),
    units:array(object({unitId:option(units.map(u=>u.id)),size:option(['small','large']),upgrades:array(upgradeName)}))})
  const tool={name:'write_rosters',description:'Submit one distinct complete legal force for every job. All selections are your own.',
    strict:true,parameters:object({rosters:array(row)})}
  const request={schemaVersion:'starcraft_tmg_direct_provider_request_v1',intent:'chat',
    promptPack:'wave4_luna_public_rosters_v1',promptNodes:[{nodeId:'public-roster-options',nodeType:'situation',content:facts}],
    userMessage:[
      'Design competitive StarCraft TMG Wave4 armies. Call write_rosters once. Exactly one roster per job ID. Give each a short unique Chinese tactical label using only Chinese characters (4–12).',
      'Use only the job faction, its allowed units and tactics. * means versatile across unknown opponents or maps. Never assume a specific enemy roster. Specific jobs should deliberately differ in unit mix or upgrades to exploit the indicated style, public enemy, terrain and Hold Position scoring.',
      '500 MUST spend exactly 500 minerals, gas at most 50. 2000 aim for 2000, at most 2000, gas at most 200. Unspent resources are lost. Plan reserves separately from initial supply. Each unit consumes its supply in slots of its type. Sum the faction and chosen tactical cards for available slots. Include the faction implicitly, never in tacticalCardIds.',
      'Use an array entry per unit or card, repeat only nonunique ones. Apply constraints including exactly one indicated group member per relevant Zerg faction. Each unit needs one listed size. Only abilities marked buy are purchasable, costs [small,large] minerals. Copy exact upgrade names case sensitively. Other abilities are intrinsic, omit them. No duplicate upgrade on one unit. Each specialist needs a different model.',
      'Check all costs and slot totals independently. Prioritize useful synergies and effective scoring. Give no reasoning or other commentary.',
      ...(improved?['Use prices at the end: sizes=[size,minerals,occupied slots]. purchasableOnly=[name,small price,large price]. cardSlots=[id,gas,added slots]. Small units can still take multiple slots. Check every slot class separately.']:[]),
      ...(failures?['Revise only rejected jobs from revisions. Your earlier choice, actual error, cost excluding invalid upgrades and some alternative tactical card sets meeting slot and gas constraints for the original units are shown. Choose your own complete corrected roster. If preserving the unit sizes, choose a suitable slotOptions.ids array, supplement within gas if useful, and ensure all upgrades are purchasable.']:[])
    ].join(' '),
    responseContract:{allowedChannels:['roster'],decisionCandidateSource:'public_faction_options_only'},
    agentLoop:{mode:'native_tools',tools:[{type:'function',function:tool}],toolChoice:'required',continuationMessages:[]},
    maxOutputUnits:jobs.length>4?16384:12288}
  return {...request,requestId:'wave4-luna-'+batch+'-'+sha(request).slice(0,24)}
}
