import {connect as connectTLS} from 'node:tls'
import {grantStore} from './grant.mjs'
import {requireValue} from './vault.mjs'
import {battleMap} from './table.mjs'
import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {existsSync,readFileSync} from 'node:fs'
import {createPreparation} from './preparation.mjs'
import {assertPlan} from './generator.mjs'
import {createStarcraftTmgProviderEgressWorkerPortV1} from '../../packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs'
import {createStarcraftTmgProviderProfileRegistryV1} from '../../packages/secure-provider-runtime/provider-profile-registry-v1.mjs'
import {battleProfile,lunaPort} from './models.mjs'
import {containsStarcraftTmgOnlineCredentialMaterialV1 as unsafe} from '../../packages/online-agent-session/portable-credential-material-v1.mjs'
import {newOwnedId} from '../support/pd-partitions.mjs'
import {example,aiPresets} from '../support/pd-rooms.mjs'

import {createOfficialPremadeMapConfiguratorV1} from '../../packages/product-composition/official-premade-map-configurator-v1.mjs'
const mapFactsBySeed=new Map()
function mapFacts(seedId,key){
  const cacheKey=seedId+'/'+key
  if(mapFactsBySeed.has(cacheKey))return mapFactsBySeed.get(cacheKey)
  const config=createOfficialPremadeMapConfiguratorV1()
  const map=config.preview(battleMap(config,seedId,key))
  const groups=new Map()
  for(const {terrainGroupId:id,terrainKind,heightTier,blocksPlacement,size,footprint:f} of map.rulesTerrain){
    const row=groups.get(id)??[id,terrainKind,heightTier,blocksPlacement,Infinity,Infinity,-Infinity,-Infinity,size]
    row[4]=Math.min(row[4],f.xMin);row[5]=Math.min(row[5],f.yMin)
    row[6]=Math.max(row[6],f.xMax);row[7]=Math.max(row[7],f.yMax)
    groups.set(id,row)
  }
  const terrain=[...groups.values()].map(row=>row.map(x=>typeof x==='number'?+x.toFixed(1):x))
  const facts={seedId,...map.battlefield,terrainLegend:'name,kind,height,blocksPlacement,approximate x1 y1 x2 y2 in inches from bottom left, size. Not exact movement or LOS.',terrain}
  mapFactsBySeed.set(cacheKey,facts)
  return facts
}

// Before the job exists, verify the fixed endpoint without HTTP, a credential or a prompt.
// Share a short-lived result across this worker. Never infer billing from this check.
let reachability,expires=0
export async function checkLunaReachability(){
  if(!reachability||Date.now()>=expires){
    const host=new URL(battleProfile('luna').baseUrl).hostname
    expires=Date.now()+15000
    reachability=new Promise(resolve=>{
      const socket=connectTLS({host,port:443,servername:host,rejectUnauthorized:true})
      const timer=setTimeout(()=>finish(false),7000)
      function finish(ok){clearTimeout(timer);socket.destroy();resolve(ok)}
      socket.once('secureConnect',()=>finish(socket.authorized))
      socket.once('error',()=>finish(false))
      socket.once('close',()=>{clearTimeout(timer);resolve(false)})
    }).catch(()=>false)
  }
  requireValue(await reachability,'测试服暂时无法连接 Luna。未发送本次模型请求，可稍后重试或改选 DeepSeek。',422)
}

export async function paidRequest(key,request,meter,type='deepseek') {
  const profile=battleProfile(type)
  if(unsafe(request))throw Error('SENSITIVE_REQUEST')
  const registry=type==='luna'?null:createStarcraftTmgProviderProfileRegistryV1({entries:[{providerProfile:profile,completionPath:'/chat/completions'}],allowedProviders:[profile.provider]})
  const port=type==='luna'?lunaPort():createStarcraftTmgProviderEgressWorkerPortV1({providerProfileRegistry:registry,maxWorkers:1,maxOutputBytes:1024*1024,handshakeTimeoutMs:15000,shutdownGraceMs:1500})
  const bytes=Buffer.from(key)
  try{
    const ref=await port.attachCredential({attachmentId:'preparation-'+randomUUID(),providerProfile:profile,credentialBytes:bytes})
    bytes.fill(0)
    if(!ref.ok)throw Error('ATTACH_FAILED')
    return await meter(()=>port.complete({workerRef:ref.workerRef,providerRequest:request}))
  }finally{bytes.fill(0);await port.close()}
}
export function wirePreparation({directory,setupFor,compileArmy,catalogueFor,withRoom,origin,send=paidRequest}){
  const file=new URL('./presets.json',import.meta.url)
  const presets=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[]
  const coverage=new URL('./coverage.json',import.meta.url)
  if(existsSync(coverage)){
    const keys=new Set(presets.map(p=>p.id))
    for(const row of JSON.parse(readFileSync(coverage,'utf8'))){
      const s=setupFor(row.setupId)
      if(!s||keys.has(row.id)||!Object.hasOwn(s.aiDeployments,row.deploymentRecordKey)||
        row.deploymentRecordKey!=='faction_cards:'+row.army.deploymentId||row.seedId==='*'||row.opponentRace==='*')
        throw Error('INVALID_COVERAGE:'+row.id)
      keys.add(row.id);presets.push(row)
    }
  }
  return createPreparation({
    grant:grantStore(directory),
    preflight:send===paidRequest?checkLunaReachability:undefined,
    file:join(directory,'preparation.sqlite'),setupFor,compileArmy,catalogueFor,send,presets,mapFacts,
    newRoomId:()=> 'product-wave4-pvp-'+newOwnedId(),
    starter(s,id,cat){
      const i=aiPresets(s).findIndex(x=>x.id===id)
      return i>=0?example(s,i,cat):null
    },
    async launch({job,setup,apiKey,remember}){
      const p=job.payload, roomId=job.room
      const record={ai:true,aiProvider:p.provider??'deepseek',setupId:setup.id,sourceHash:setup.sourceHash,abilityScope:setup.releaseSelection.abilityScope,
        recipes:{player1:p.own,player2:p.recipe},infestationRestrictions:true,playerRepairs:true,
        rosterImpactRoutes:true,rosterSourceVersion:7,aiSeed:p.context.map,aiMission:p.context.mission,aiDeployment:p.context.deployment,aiJob:job.id,aiPlan:p.plan}
      assertPlan(p.plan,setup,record)
      const exists=existsSync(join(directory,'rooms',roomId,'lineup-source.json'))
      return withRoom(roomId,async({native,seats,extras})=>{
        const seatToken=seats.player1.seatToken
        const view=await native.room.readRoom({roomId,seatToken})
        if(!view.ok||!extras||!view.projection?.room?.matchBindingHash)throw Error('BINDING_MISSING')
        await extras.attachForPreparation(job.id,apiKey,remember,view.projection.room.matchBindingHash)
        const res=await native.room.issueSeatRecovery({roomId,seatToken})
        if(!res.ok)throw Error('AI_SEAT_ERROR')
        return {roomId,matchMode:'user_vs_agent',joinUrl:origin()+'/room/'+roomId+'#recovery='+encodeURIComponent(res.recovery.recoveryToken)}
      },exists?undefined:record)
    }
  })
}
