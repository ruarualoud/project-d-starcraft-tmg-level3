import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {readFileSync} from 'node:fs'
const server=resolve(process.argv[2]),web=resolve(process.argv[3]),app=resolve(web,'../../apps/starcraft-tmg-expo')
const {seatCompanion}=await import(join(server,'scripts/personal/seat-companion.mjs'))
const {createProductCompanionProviderSettingsV1}=await import(join(server,'packages/secure-provider-runtime/product-companion-provider-settings-v1.mjs'))
const keys=createProductCompanionProviderSettingsV1({
  providers:['deepseek','openai'].map(type=>({type,profile:{provider:type,model:'mock'}})),
  defaultProviderType:'deepseek',choiceStore:{async read(){return null},async write(){}}
})
await keys.restore()
const ai=seatCompanion({keys,grant:{read:id=>id==='authorized'?'mock-only-no-provider':null}})
const p='player1', owner={'x-pd-library-owner':'authorized'}
const consent={...owner,'x-pd-companion-billing':'deepseek-project'}
const guest={'x-pd-library-owner':'another','x-pd-companion-billing':'deepseek-project'}
const display=headers=>ai.status(p,headers,keys.status(p))
assert.equal(display(owner).accountGrant,true)
assert.equal(display(guest).configured,false)
assert(!JSON.stringify(display(owner)).includes('mock-only'))
let count=0,closed=0,after
function request(h,path='/turns'){
  return ai.run(h,path,async()=>{
    await Promise.resolve()
    return ai.use(p,'companion',(get,s)=>{
      assert.equal(s.type,'deepseek')
      after=get
      return {async close(){closed++},async run(){
        const {credentialBytes}=await get()
        assert.equal(credentialBytes.toString(),'mock-only-no-provider')
        credentialBytes.fill(0)
        count++;return {ok:true}
      }}
    },p=>p.run())
  })
}
assert.deepEqual((await Promise.all([request(consent),request(guest),request(owner),request(consent,'/continue'),request(consent,'/read')])).map(v=>v.ok),[true,false,false,true,false])
assert.equal(count,2);assert.equal(closed,2)
await assert.rejects(after)
assert.equal(keys.status(p).configured,false)
await keys.select(p,'openai')
assert.equal(display(owner).accountGrant,undefined)
assert.equal((await request(consent)).ok,false)
await keys.select(p,'deepseek')
await keys.replace(p,'personal-only',{providerType:'deepseek'})
assert.equal(display(owner).accountGrant,undefined)
assert.equal((await request(consent)).ok,false)
await keys.close()
console.log('Companion request isolation, ownership, consent, provider and cleanup OK')
const dep=createRequire(join(app,'package.json')),ts=dep('typescript')
const code=ts.transpileModule(readFileSync(join(app,'personal/UnitRules.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText
const mod={}
const dictionary={}
new Function('exports',ts.transpileModule(readFileSync(join(app,'personal/UpgradeZh.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(dictionary)
const abilities={}
new Function('exports',ts.transpileModule(readFileSync(join(app,'personal/AbilityZh.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(abilities)
new Function('require','exports',code)(p=>p==='./AbilityZh'?abilities:p==='./UpgradeZh'?dictionary:dep('./personal/'+p),mod)
const {startKey,printed,effect}=mod
const b=dep('./personal/unit-book.json')
let total=0
for(const [key,c] of Object.entries(b)){
  for(const u of c.upgrades){
    assert(effect(u),key+' '+u.name)
    if(u.costS>0||u.costL>0)assert(/[一-龥]/u.test(effect(u)),key+' '+u.name)
    total++
  }
}
function piece(id){
  const key='army_units:'+id
  return {officialUnitRecordKey:key,sourceRecordHash:b[key].hash,officialPayloadHash:b[key].payload,compositionKind:'small'}
}
const jim={...piece('jim_raynor'),equipment:['Commando Rifle','“Justice” Revolver','Bayonet'].map(equipmentName=>({equipmentName}))},card=printed(jim)
assert.equal(card.skills.length,3)
assert.equal(card.weapons.length,3)
assert.deepEqual(card.reference.map(x=>x.name),['C-14 Rifle'])
assert(effect(card.skills.find(v=>v.name==='Orders')).includes('移除该单位的激活标记'))
const texts=[...card.weapons,...card.reference].map(effect).join('\n')
for(const keyword of ['BULKY','PIERCE','BURST FIRE','ANTI-EVADE','SIDEARM','PINPOINT'])assert(texts.includes(keyword))
assert(!printed({...jim,sourceRecordHash:'unknown'}))
const upgraded=printed({...piece('immortal'),selectedUpgradeNames:['Left Phase Disruptor'],selectedUpgrades:[{replacementTargetName:'Left Photon Disruptor'}]})
assert(!upgraded.weapons.some(v=>v.name==='Left Photon Disruptor'))
assert(!upgraded.reference.some(v=>v.name==='Left Photon Disruptor'))
assert.equal(upgraded.paid[0].name,'Left Phase Disruptor')
const state={phase:'start_of_round',stage:'mission_start_of_round',round:2}
const room={roomId:'product-wave4-pvp-test',stateRevision:4}
const type='resolve_mission_start_of_round',r={round:2,effects:[]}
const sourceAction={actionType:type,sideKey:p,payload:{resolution:r}}
const item={action:{actionType:type,sideKey:p,sourceAction},actionKey:'ready'}
const menu={...room,sideKey:p,finiteActions:[item],parameterDomains:[]}
const run=patch=>startKey({...menu,...patch},state,room,p)
assert.equal(run({}),'ready')
for(const patch of [{stateRevision:5},{sideKey:'player2'},{parameterDomains:[{}]},{terminal:true},{finiteActions:[item,item]},{finiteActions:[{...item,action:{...item.action,actionType:'choose_first_actor'}}]}])assert(!run(patch))
r.effects.push({kind:'activate_random_eligible_marker'})
assert(!run({}))
console.log('Round guards, unit records, equipment, Raynor weapons and skills OK',Object.keys(b).length,total)
