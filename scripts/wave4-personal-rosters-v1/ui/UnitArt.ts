import type {SquadProfile} from '@/lib/types'

// Existing same-origin Wave3 portraits and cards. Keep variants separate and
// never synthesize a media path from player input or a translated unit name.
const illustrated = new Set([
  'adept','artanis','auto_turret','bile_launcher','corpser__roach_','defiler','goliath',
  'high_templar','holo_decoy','hydralisk','immortal','jim_raynor','kerrigan',
  'kerrigan_swarm_raptor__zergling_','marauder','marine','medic','nerazim_watchers__adept_',
  'nova_assault_mode','nova_stealth_mode','omega_worm','point_defense_drone',
  'praetor_guard__zealot_','pylon','queen','raptor__zergling_','ravager','raven',
  'raynor_s_raider__marine_','roach','roachling','sabotage_drone','sentry','siege_tank',
  'spec_ops_marauder__marauder_','stalker','swarmling__zergling_','tassadar',
  'twilight_templar__high_templar_','vile__roach_','vileling__zergling_','zagara',
  'zealot','zeratul','zergling'
])
export function unitArt(id:string){
  if(!illustrated.has(id))return
  const base='/assets/client/battlefield/wave3/units/'+id
  return {portrait:base+'.webp',card:base+'-card.webp'}
}

export function profileLabel(p:SquadProfile,zh:boolean){
  const value=p.supply??'?'
  return zh ? p.models+' 模型 · '+p.cost+' 矿 · '+value+' 人口'
    : p.models+' models · '+p.cost+' M · '+value+' supply'
}
