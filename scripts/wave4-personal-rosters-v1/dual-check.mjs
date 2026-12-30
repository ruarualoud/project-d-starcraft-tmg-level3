// Loopback only. Two isolated seats, official army audits and the real deferred room factory.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,mkdtempSync,readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {temporaryVault} from './fixture.mjs'
const root=resolve(process.argv[2])
assert(root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-'))&&existsSync(join(root,'.personal-staging')))
const data=mkdtempSync(join(root,'build/wave4-web/dual-'))
const env={PATH:process.env.PATH,SC_VAULT:temporaryVault(root)}
const presets=JSON.parse(readFileSync(join(root,'scripts/personal/presets.json'))).filter(x=>x.setupId.endsWith('standard'))
let server,base
async function boot(){
 server=fork('scripts/serve-wave4-pvp-engineering-v1.mjs',[data,'build/wave4-web/bench','--current-release-only','--ephemeral-port'],{cwd:root,env,execArgv:process.argv.includes('--debug')?['--import',resolve(import.meta.dirname,'dual-debug.mjs')]:[]})
 const [{port}]=await Promise.race([once(server,'message'),once(server,'exit').then(()=>{throw Error('ENGINE_STOPPED')})])
 base='http://127.0.0.1:'+port+'/starcraft-tmg-level3/product/v1/'
}
const cookies={}
async function call(side,path,body,reason){
 const r=await fetch(base+path,{method:body?'POST':'GET',headers:{connection:'close',cookie:cookies[side]??'','content-type':'application/json'},body:JSON.stringify(body)}).catch(e=>{throw Error((body?.op||path.split('/').at(-1))+' '+e.cause?.code)})
 const v=await r.json()
 if(reason){assert.equal(v.reason,reason);assert(!r.ok);return}
 assert(r.ok,path.split('/').at(-1)+' '+r.status+' '+v.reason)
 if(r.headers.has('set-cookie'))cookies[side]=r.headers.get('set-cookie').split(';')[0]
 return v
}
const p='player1',q='player2'
try{
 await boot()
 const {setups}=await call(p,'catalogue')
 const std=setups.find(s=>s.minerals===2000)
 assert(!setups.find(s=>s.minerals===500).draftCards)
 const {maps,missions,deployments}=std.draftCards
 assert.equal(Object.keys(maps).length,6)
 const m=Object.keys(missions),d=Object.keys(deployments)
 assert.equal(m.length,7);assert.equal(d.length,7)
 assert.deepEqual(new Set(m),new Set(Object.keys(std.aiMissionCards)))
 assert.deepEqual(new Set(d),new Set(Object.keys(std.aiDeployments)))
 const meeting=d.find(x=>std.aiDeployments[x].releaseHash)
 const rest=d.filter(id=>id!==meeting)
 const pairs=[meeting,...rest].map((id,i)=>[m[(i+6)%7],id])
 const offset=Number(process.argv.find(a=>a.startsWith('--from='))?.slice(7)??0)
 const trials=pairs.slice(offset,process.argv.includes('--all')?undefined:offset+Number(process.argv.find(a=>a.startsWith('--count='))?.slice(8)??2))
 console.log('Verified Standard pool',Object.values(deployments))
 const joined=[]
 for(const [mission,dep] of trials){
  const wall=std.aiDeployments[dep].lowWalls
  const seedId=wall?Object.keys(wall)[0]:Object.keys(maps)[(offset+joined.length)%6]
  console.log('Opening',seedId,missions[mission],deployments[dep])
  cookies[p]=cookies[q]=''
  const {lineup:h}=await call(p,'lineups',{setupId:std.id,dual:true,seedId})
  const path='lineups/'+h.id
  await call(q,path+'/join',{invite:h.invite})
  const get=async side=>(await call(side,path)).lineup
  let draft=(await get(q)).draft
  const act=async(side,value,fields={},reason)=>{
   const v=await call(side,path+'/draft',{op:draft.step,version:draft.version,value,...fields},reason)
   if(!reason)draft=v.lineup.draft
  }
  const offer=(i)=>[i,i+1].map(n=>({army:presets[n].army,missions:[mission,m.find(k=>k!==mission&&k.includes(i?'artefact':'fire_in'))??m.find(k=>k!==mission)],
   deployments:[dep,i&&dep!==meeting?meeting:rest.find(k=>k!==dep)]}))
  const invalid=offer(0)
  invalid[0].missions=[mission,mission]
  await act(p,null,{candidates:invalid},'DRAFT_TWO_OF_EACH')
  await act(p,null,{candidates:offer(0)})
  assert(!(await get(q)).draft.offers[p])
  await act(q,null,{candidates:offer(7)})
  await act(p,0)
  assert(!(await get(q)).draft.picks)
  await act(q,1)
  await act(draft.actor,'red')
  await act(draft.actor,'missions')
  for(const key of ['missions','deployments']){
   assert.equal(draft.choices[0].kind,key)
   await act(draft.actor,['player1-1','player2-1'])
   await act(draft.actor,'player2-0')
  }
  const expected={missions:mission,deployments:dep}
  assert.deepEqual(draft.selected,expected)
  if(wall)await act(p,null,expected,'DRAFT_WALL_AGREEMENT_REQUIRED')
  await act(p,null,{...expected,acceptLowWalls:!!wall})
  await act(q,null,{...expected,acceptLowWalls:!!wall})
  let ready=false
  for(let i=0;i<160;i++){
   await wait(250)
   const lobby=await get(q)
   assert(!lobby.draft.openingIssue,'deferred opening '+lobby.draft.openingIssue)
   if(lobby.ready){ready=true;break}
  }
  assert(ready)
  const enter=async side=>(await call(side,path+'/enter',{})).joinUrl
  const a=await enter(p),b=await enter(q)
  assert(a.includes('#recovery=')&&a!==b&&a.split('#')[0]===b.split('#')[0])
  const roomId=new URL(a).pathname.split('/').at(-1)
  const {draft:saved}=JSON.parse(readFileSync(join(data,'rooms',roomId,'lineup-source.json')))
  assert.deepEqual(saved.selected,expected)
  assert.deepEqual(saved.agreedLowWalls,wall?.[seedId])
  joined.push(path)
  console.log('Both entrants OK',missions[mission],deployments[dep],wall?.[seedId]??[])
  if(dep===meeting||mission.includes('artefact_hunt')){
   server.kill();await once(server,'exit');await boot()
   await enter(p);await enter(q)
   console.log('Reopen OK')
  }
 }
 console.log('Real two-seat rooms:',joined.length)
}finally{server?.kill()}
