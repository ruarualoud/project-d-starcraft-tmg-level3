import {fork} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes,randomUUID} from 'node:crypto'
import {readFileSync,existsSync,mkdtempSync,symlinkSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {temporaryVault} from './fixture.mjs'
import {createServer} from 'node:net'
const root=resolve(process.argv[2])
assert(root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-')))
assert(existsSync(join(root,'.personal-staging')))
const env={PATH:process.env.PATH,SC_VAULT:temporaryVault(root),PD_INVITATION:randomBytes(20).toString('hex')}
const data=mkdtempSync(join(root,'build/wave4-web/smoke-'))
const listener=createServer()
listener.listen(0,'127.0.0.1');await once(listener,'listening')
const free=listener.address().port
listener.close()
const origin='http://127.0.0.1:'+free
env.SC_ORIGIN=origin
const web=process.argv.find(v=>v.startsWith('--web='))?.slice(6)
if(web){
  const output=resolve(web)
  assert(output.startsWith(resolve(import.meta.dirname,'../../build/personal-web-'))&&existsSync(join(output,'release.json')))
  const dest=join(root,'served')
  if(!existsSync(dest))symlinkSync(join(output,'served'),dest,'dir')
}
const capacity=process.argv.includes('--capacity')
if(capacity)env.PD_BENCH='1'
const server=fork('scripts/serve-wave4-pvp-engineering-v1.mjs',[data,'build/wave4-web/bench','--current-release-only','--ephemeral-port'],
  {cwd:root,env,execArgv:[...(capacity?['--max-semi-space-size=8','--max-old-space-size=508']:[]),'--import',resolve(import.meta.dirname,'offline-reply.mjs')]})
let edge
try{
  const [{port}]=await Promise.race([once(server,'message'),once(server,'exit').then(()=>{throw Error('ENGINE_STOPPED')})])
  edge=fork('edgeFinal17.mjs',[],{cwd:root,env:{...env,SC_EDGE:String(free),SC_PORT:String(port),SC_ORIGIN:origin},execArgv:[]})
  const prefix='/starcraft-tmg-level3/product/v1/'
  let gate
  for(let n=0;n<100&&!gate;n++){
    await new Promise(y=>setTimeout(y,100))
    gate=await fetch(origin+'/_join',{method:'POST',headers:{origin},body:env.PD_INVITATION}).catch(()=>null)
  }
  assert.equal(gate?.status,204)
  let cookie=gate.headers.get('set-cookie').split(';')[0]
  async function post(route,body) {
    const r=await fetch(origin+prefix+route,{method:'POST',headers:{cookie,origin,'content-type':'application/json'},body:JSON.stringify(body)})
    const v=await r.json()
    assert.equal(r.status,200,route+' '+r.status+' '+v.reason)
    if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
    return v
  }
  const username='trial'+randomUUID().slice(0,12)
  const {identityKey}=await post('vault/claim',{username})
  const {user}=await post('vault/session',{})
  if(process.argv.includes('--grant')){
    const {grantStore}=await import(join(root,'scripts/personal/grant.mjs'))
    const store=grantStore(data)
    assert.equal((await post('preparation/benefits',{})).deepseek,false)
    store.provision(user.id,'ephemeral-fixture-only')
    assert(!store.read(randomUUID()))
    assert(!readFileSync(join(data,'admin-deepseek.sealed'),'utf8').includes('ephemeral-fixture-only'))
    assert.equal((await post('preparation/benefits',{})).deepseek,true)
    console.log('Account-only sealed credential OK')
  }
  if(web){
    const release=JSON.parse(readFileSync(resolve(web,'release.json')))
    for(const page of ['/match','/army','/room/example']){
      const doc=await fetch(origin+page,{headers:{cookie}})
      assert.equal(doc.status,200)
      assert((await doc.text()).includes(release.entry))
    }
    for(const file of [release.entry,release.pages]){
      const asset=await fetch(origin+'/_expo/static/js/web/'+file,{headers:{cookie,'accept-encoding':'br'}})
      assert.equal(asset.headers.get('content-encoding'),'br')
      assert.deepEqual(Buffer.from(await asset.arrayBuffer()),readFileSync(resolve(web,'served/_expo/static/js/web',file)))
    }
    console.log('Gateway match, army, recovery, Brotli entry and deferred pages OK')
  }
  const presets=JSON.parse(readFileSync(join(root,'scripts/personal/presets.json')))
  const army=presets[0].army
  await post('vault/save',{owner:user.id,nonce:randomUUID(),id:'one',revision:0,army})
  cookie=''
  await post('vault/login',{username,identityKey})
  assert.equal((await post('vault/list',{owner:user.id})).armies[0].name,army.name)
  console.log('Gateway registration, new browser login, personal roster OK')
  const {setups}=await(await fetch(origin+prefix+'catalogue',{headers:{cookie}})).json()
  const auth=process.argv.includes('--grant')?{accountKey:true,provider:'deepseek',consent:true,ceiling:200000}:{apiKey:'ephemeral-fixture-only',consent:true,ceiling:200000}
  if(capacity){
    const s=setups.find(x=>x.minerals===2000)
    const armyFor=id=>presets.find(x=>x.setupId===s.id&&x.army.factionCardId===id).army
    async function launch(){
      const start=await post('preparation/start',{...auth,id:randomUUID(),setupId:s.id,sourceHash:s.sourceHash,
        missionRecordKey:s.missionRecordKey,deploymentRecordKey:s.deploymentRecordKey,seedId:'standard-d6-2',
        acceptLowWalls:true,army:armyFor('terran_armed_forces'),mode:'specified',opponentArmy:armyFor('tal_darim')})
      const {job}=await post('preparation/next',{...auth,...start.job})
      assert.equal(job.state,'ready',job.problem)
      const {match}=await post('preparation/launch',{...auth,...job})
      const recoveryToken=new URLSearchParams(new URL(match.joinUrl).hash.slice(1)).get('recovery')
      const r=await fetch(origin+'/starcraft-tmg-level3/api/v1/rooms/'+match.roomId+'/recovery-exchange',
        {method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify({recoveryToken})})
      const token=(await r.json()).result?.credential?.seatToken
      assert(token,'seat exchange '+r.status)
      return async()=>{
        const res=await fetch(origin+prefix+'rooms/'+match.roomId+'/opponent',{headers:{origin,cookie,authorization:'Bearer '+token}})
        const check=await res.json()
        assert(check.ok&&check.configured&&check.revision===0)
        return check.stateHash
      }
    }
    const first=await launch(),original=await first()
    assert(original)
    console.log('First Standard room opened')
    const pair=await Promise.all([launch(),launch()])
    assert.equal(await first(),original)
    for(const read of pair)assert(await read())
    assert.equal(await first(),original)
    console.log('Concurrent Standard rooms, cold restores, unchanged state and temporary credentials OK')
  }else{
  for(const p of presets){
    const v=await post('armies/validate',{setupId:p.setupId,army:p.army})
    assert.equal(v.valid,true);console.log('Accepted',p.id)
  }
  console.log('Validated presets:',presets.length)
  const full=process.argv.includes('--matrix')
  const coverage=full?JSON.parse(readFileSync(join(root,'scripts/personal/coverage.json'))):[]
  const reached=new Set()
  for(const s of setups){
    assert.equal(Object.keys(s.aiMissions).length,7)
    assert.equal(Object.keys(s.aiMissionCards).length,7)
    const mine=presets.find(x=>x.setupId===s.id).army
    console.log(s.minerals,Object.values(s.aiDeployments).map(d=>d.name).join(', '),Object.values(s.aiMissions).join(' / '))
    const layout=Object.entries(s.aiDeployments)
    assert.equal(layout.length,s.minerals===2000?7:6)
    const deploymentRecordKey=s.minerals===2000?'faction_cards:gWudxJ1dMPAF8vP6UghB':'faction_cards:EyCV5SmTPXTrpqS6iy3e'
    assert(s.aiDeployments[deploymentRecordKey])
    const cfg={missionRecordKey:s.missionRecordKey,deploymentRecordKey,acceptLowWalls:true,setupId:s.id,sourceHash:s.sourceHash,seedId:s.minerals===500?'skirmish-d3-3':'standard-d6-4',army:{...mine,name:'never-send-player-name'}}
    if(process.argv.includes('--alternate')){
      cfg.missionRecordKey=Object.keys(s.aiMissions).find(k=>k.includes('fire_in_the_sky'))
      assert(cfg.missionRecordKey)
    }
    if(process.argv.includes('--drop'))cfg.missionRecordKey=Object.keys(s.aiMissions).find(k=>k.includes('supply_drop'))
    for(const missionRecordKey of Object.keys(s.aiMissions)){
      const start=await post('preparation/start',{...auth,...cfg,missionRecordKey,id:randomUUID(),mode:'specified',opponentArmy:mine})
      const {job}=await post('preparation/next',{...auth,...start.job})
      assert.equal(job.state,'ready',job.problem)
      assert.equal(job.missionRecordKey,missionRecordKey)
      console.log('Plan ready',s.minerals,missionRecordKey)
    }
    if(full){
      const races=['Terran','Protoss','Zerg']
      const seeds=s.minerals===2000?Object.keys(s.draftCards.maps):[1,2,3].map(n=>'skirmish-d3-'+n)
      for(const [key] of layout)for(const seedId of seeds)for(const race of races){
        const army=presets.find(x=>x.setupId===s.id&&x.army.faction===race&&x.seedId==='*').army
        const res=await post('preparation/recommend',{...cfg,seedId,army,deploymentRecordKey:key})
        const first=res.presets.slice(0,3).map(p=>{
          assert(p.specific)
          const row=coverage.find(r=>r.id===p.id)
          assert(row&&row.setupId===s.id&&row.seedId===seedId&&row.deploymentRecordKey===key&&row.opponentRace===race)
          assert.equal(row.army.factionCardId,p.faction)
          assert(!Object.hasOwn(p,'army'))
          reached.add(row.id)
          return row.army.faction
        })
        assert.deepEqual(first.sort(),[...races].sort())
      }
      console.log('Exact map/deployment/race results',s.scale,reached.size)
    }
    const recommended=(await post('preparation/recommend',cfg)).presets
    assert(recommended.length)
    const vsZerg=presets.find(x=>x.setupId===s.id && x.army.factionCardId===(s.minerals===500?'zerg_swarm':'kerrigan_s_swarm'))
    const ranked=(await post('preparation/recommend',{...cfg,seedId:s.seedId,deploymentRecordKey:s.deploymentRecordKey,army:vsZerg.army})).presets
    assert(ranked[0].specific)
    const otherMap=(await post('preparation/recommend',{...cfg,seedId:s.seedId.slice(0,-1)+'2',army:vsZerg.army})).presets
    assert(!otherMap.some(x=>x.specific&&ranked.some(y=>x.id===y.id)))
    if(s.minerals===2000){
      const body={...auth,...cfg,id:randomUUID(),mode:'personal',faction:'terran_armed_forces',dual:true}
      let {job}=await post('preparation/start',body)
      for(let n=0;n<2;n++)job=(await post('preparation/next',{...auth,...job})).job
      assert.equal(job.state,'preview',job.problem)
      await post('vault/pair',{owner:user.id,nonce:randomUUID(),armies:[job.first,job.army]})
      assert.equal((await post('vault/list',{owner:user.id})).armies.length,3)
      console.log('Dual army validation, preview and atomic save OK')
    }
    for(const mode of ['agent','specified','preset']){
      let {job}=await post('preparation/start',{...auth,...cfg,id:randomUUID(),mode,faction:'terran_armed_forces',
        opponentArmy:mine,preset:recommended[0].id})
      assert.equal(job.state,mode==='agent'?'army':'plan')
      if(job.state==='army')job=(await post('preparation/next',{...auth,...job})).job
      assert.equal(job.state,'plan',job.problem)
      job=(await post('preparation/next',{...auth,...job})).job
      assert.equal(job.state,'ready',job.problem)
      assert.equal(job.usage.total,mode==='agent'?280:140)
      if(mode==='preset'&&!process.argv.includes('--prepare-only')){
        const {match}=await post('preparation/launch',{...auth,...job})
        assert(match.joinUrl.includes('#recovery='));assert.equal(new URL(match.joinUrl).origin,origin)
        const {usage}=await post('preparation/usage',{roomId:match.roomId})
        assert.equal(usage.total,140)
        const snap=JSON.parse(readFileSync(join(data,'rooms',match.roomId,'lineup-source.json')))
        assert.equal(snap.aiPlan.body.objective,'Hold primary')
        assert.equal(snap.aiPlan.context.deployment,deploymentRecordKey)
        assert.equal(snap.aiDeployment,deploymentRecordKey)
        assert.equal(snap.aiMission,cfg.missionRecordKey)
        assert.equal(snap.aiPlan.context.mission,cfg.missionRecordKey)
        assert(!JSON.stringify(snap).includes("ephemeral-fixture-only"))
        console.log(s.scale,'cold-readable roster + plan binding OK')
      }
      console.log(s.scale,mode,'OK')
    }
  }
  if(full){assert.equal(reached.size,540);assert.equal(coverage.length,reached.size)}
  }
}finally{
  edge?.kill('SIGTERM')
  if(server.connected)server.disconnect()
  server.kill('SIGTERM')
}
