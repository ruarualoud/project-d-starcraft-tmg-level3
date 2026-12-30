import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

// The simulated player imports the hand-composed example. Both opponents use
// an already issued Luna list. The selected provider can only Plan and play.
export function roundFixture(root,s,provider){
  const pool=JSON.parse(readFileSync(join(root,'scripts/personal/presets.json')))
  const a=pool.find(p=>p.id==='luna-2000-terran_armed_forces').army
  const choice={"tactics":["academy","barracks__reactor_","engineering_bay","factory__tech_lab_","supply_depot"],"units":[{"unitId":"jim_raynor","size":"small","upgrades":[]},{"unitId":"marine","size":"large","upgrades":["Rocket Launcher"]},{"unitId":"marine","size":"large","upgrades":["Combat Shield"]},{"unitId":"marauder","size":"large","upgrades":[]},{"unitId":"firebat","size":"small","upgrades":[]},{"unitId":"goliath","size":"small","upgrades":["Scatter Missiles"]},{"unitId":"siege_tank","size":"small","upgrades":["Mode Transformation","Shaped Blast","Smart Shells"]},{"unitId":"medic","size":"small","upgrades":[]},{"unitId":"raven","size":"small","upgrades":[]}]}
  const army={...a,name:'雷诺中线火力网',tacticalCardIds:choice.tactics,roster:choice.units.map((row,i)=>{
    const u=a.roster[i]
    assert.equal(row.unitId,u.unitId);assert.equal(row.size,u.size)
    return {...u,activeUpgrades:row.upgrades.map(v=>{
      const n=u.availableUpgrades.findIndex(x=>x.name===v)
      assert(n>=0)
      return n
    })}
  })}
  const selected=pool.find(p=>p.id==='luna-2000-daelaam')
  const deploymentRecordKey='faction_cards:2NdngLtIeZAprsWr25hM'
  return {army,deploymentRecordKey,mode:provider==='luna'?'preset':'specified',
    ...(provider==='luna'?{preset:selected.id}:{opponentArmy:selected.army})}
}

export async function readForRound(provider){
  if(provider==='luna'){
    const {readWave4DevelopmentCredential}=await import('../../../../../build/wave4-machine-sync-v31-254edb44bc80/candidate/scripts/support/wave4-development-keychain.mjs')
    return readWave4DevelopmentCredential()
  }
  assert.equal(provider,'deepseek')
  const {readStarcraftTmgDeepSeekCredentialFromKeychainV1}=await import('../../packages/secure-provider-runtime/keychain-credential-ingress-v1.mjs')
  return (await readStarcraftTmgDeepSeekCredentialFromKeychainV1()).credentialBytes
}
