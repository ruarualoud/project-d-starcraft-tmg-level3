import {createLedger} from './meter.mjs'
import {valueFor,setupForDeployment,contextFor,menu,fromChoice,promptFor,bindPlan} from './generator.mjs'
import {requireValue,hasSecret,prefix,failure,digest} from './vault.mjs'

const base=prefix+'/preparation/'
const credential=b=>{
  requireValue(b.consent===true && /^[!-~]{8,512}$/.test(b.apiKey||'') && !b.apiKey.startsWith('PD-'),'MODEL_CONSENT_REQUIRED',403)
}
const composition=a=>JSON.stringify([a.factionCardId,[...a.tacticalCardIds].sort(),a.roster.map(u=>
  JSON.stringify([u.unitId,u.size,[...u.activeUpgrades].sort()])).sort()])
const choiceOf=a=>({tactics:a.tacticalCardIds,units:a.roster.map(u=>({unitId:u.unitId,size:u.size,
  upgrades:u.activeUpgrades.map(i=>u.availableUpgrades[i]?.name)}))})
function checkConstraints(army,constraints) {
  const chosen=new Set([army.factionCardId,...army.tacticalCardIds,...army.roster.flatMap(u=>[u.unitId,...u.activeUpgrades.map(i=>u.availableUpgrades[i].name)])])
  requireValue(constraints.required.every(k=>chosen.has(k))&&constraints.excluded.every(k=>!chosen.has(k)),'CONSTRAINTS_UNMET')
}
export function createPreparation({file,preflight,grant,mapFacts=()=>undefined,setupFor,catalogueFor,compileArmy,presets=[],starter,send,launch,newRoomId}) {
  const ledger=createLedger(file)
  const reply=(body,status=200)=>({status,response:body,headers:{'cache-control':'no-store'}})
  function examine(army,side,s){
    try{return compileArmy(s.id,side,{army},s)}
    catch(e){requireValue(false,/^(FACTION_|ARMY_|STANDARD_ROOM_|PRODUCT_ROSTER_)/.test(e.message)?e.message.slice(0,140):'ARMY_INVALID')}
  }
  function checkSetup(b){
    const raw=setupFor(b.setupId)
    requireValue(raw&&b.sourceHash===raw.sourceHash,'RELEASE_CHANGED',409)
    if(raw.aiMissions)requireValue(b.missionRecordKey&&b.deploymentRecordKey&&b.seedId,'TABLE_REQUIRED')
    const s=setupForDeployment(raw,b.deploymentRecordKey,b.missionRecordKey)
    const seed=b.seedId??s.seedId
    requireValue(typeof seed==='string'&&(seed===s.seedId||s.scale==='Skirmish'&&/^skirmish-d3-[123]$/.test(seed)||s.scale==='Standard'&&Object.hasOwn(s.draftCards?.maps??{},seed)),'MAP_UNAVAILABLE')
    return {s,seed,cat:catalogueFor(s)}
  }
  const available=new Map()
  function matches(s,seed,own) {
    return presets.filter(x=>x.setupId===s.id&&[seed,'*'].includes(x.seedId)&&
      (x.seedId==='*'||(x.deploymentRecordKey??'faction_cards:'+x.army.deploymentId)===s.deploymentRecordKey)&&
      [own.race,'*'].includes(x.opponentRace)&&(!x.opponentFactionId||'tactical_cards:'+x.opponentFactionId===own.recipe.factionRecordKey))
      .filter(x=>{
        const key=s.sourceHash+'/'+s.deploymentRecordKey+'/'+x.id
        if(!available.has(key)){
          try{examine(x.army,'player2',s);available.set(key,true)}catch{available.set(key,false)}
        }
        return available.get(key)
      })
      .sort((a,b)=>score(b)-score(a))
    function score(p){return (p.deploymentRecordKey?8:0)+(p.seedId===seed?4:0)+(p.opponentFactionId?2:p.opponentRace!=='*'?1:0)}
  }
  const view=j=>({id:j.id,missionRecordKey:j.payload.context.mission,accountKey:!!j.payload.accountKey,seedId:j.payload.context.map,deploymentRecordKey:j.payload.context.deployment,provider:j.payload.provider??'deepseek',version:j.version,state:j.state,updated:j.changed,problem:j.payload.problem,
    dual:j.payload.dual,second:!!j.payload.first,source:j.payload.source,baseId:j.payload.baseId,baseRevision:j.payload.baseRevision,attempt:j.payload.attempt,usage:ledger.meter(j.id).summary(),personal:j.payload.personal,
    ...(j.state==='preview'?{army:j.payload.army,first:j.payload.first}:{}),...(j.room?{roomId:j.room}:{})})
  async function begin(b,owner,recommend=false) {
    const {s,seed,cat}=checkSetup(b)
    const personal=b.mode==='personal'
    const own=personal?null:examine(b.ownPreset?starter(s,b.ownPreset,cat):b.army,'player1',s)
    if(recommend){
      requireValue(own,'ARMY_REQUIRED')
      return {presets:matches(s,seed,own).map(({id,label,style,seedId,army})=>({id,label,style,faction:army.factionCardId,specific:seedId!=='*'}))}
    }
    credential(b)
    requireValue(Number.isSafeInteger(b.ceiling)&&b.ceiling>=8192&&b.ceiling<=10000000,'BUDGET_INVALID')
    requireValue(['specified','preset','agent','personal'].includes(b.mode),'SOURCE_REQUIRED')
    const context=contextFor(s,seed,own?.recipe)
    if(context.lowWalls)requireValue(b.acceptLowWalls===true,'TERRAIN_AGREEMENT_REQUIRED')
    const provider=b.provider??'deepseek'
    requireValue(['deepseek','luna'].includes(provider),'MODEL_LOCKED')
    if(provider==='luna')context.provider=provider
    const payload={...(b.accountKey===true?{accountKey:true}:{}),provider,personal,context,deployment:s.aiDeployments?.[context.deployment],map:mapFacts(seed,context.deployment),own:own?.recipe,attempt:0,source:b.mode,remember:b.remember===true}
    if(personal||b.mode==='agent'){
      if(personal&&b.dual){
        requireValue(s.scale==='Standard'&&s.minerals===2000,'PAIR_INVALID')
        payload.dual=true
      }
      menu(cat,b.faction)
      payload.faction=b.faction
      // Free-form text and any original list are only permitted for personal editing.
      payload.preference=personal?String(b.preference||'').slice(0,600):''
      requireValue(!payload.preference.includes(b.apiKey),'SENSITIVE_INPUT')
      if(personal&&b.base){
        payload.base=choiceOf(b.base)
        payload.baseId=b.base.id
        payload.baseRevision=b.base.revision??b.base.updatedAt
        requireValue(!JSON.stringify(payload.base).includes(b.apiKey),'SENSITIVE_INPUT')
      }
      payload.constraints={required:[],excluded:[]}
      for(const k of ['required','excluded'])if(personal&&b[k]!==undefined){
        requireValue(Array.isArray(b[k])&&b[k].length<60&&b[k].every(x=>typeof x==='string'&&x.length<120&&!x.includes(b.apiKey)))
        payload.constraints[k]=b[k]
      }
      requireValue(!payload.constraints.required.some(x=>payload.constraints.excluded.includes(x)),'CONSTRAINTS_UNMET')
    }else{
      const selected=b.mode==='specified'?b.opponentArmy:
        matches(s,seed,own).find(p=>p.id===b.preset)?.army??starter(s,b.preset,cat)
      requireValue(selected,'PRESET_UNAVAILABLE')
      payload.recipe=examine(selected,'player2',s).recipe
    }
    requireValue(!hasSecret(payload)&&!JSON.stringify(payload).includes(b.apiKey),'SENSITIVE_INPUT')
    payload.requestHash=digest(JSON.stringify([payload,b.ceiling]))
    if(provider==='luna')await preflight?.(provider)
    const j=ledger.create(b.id,owner,payload.recipe?'plan':'army',payload,b.ceiling)
    requireValue(j.payload.requestHash===payload.requestHash,'REQUEST_CHANGED',409)
    return {job:view(j)}
  }
  function consume(j,output,s,cat){
    const p=j.payload, phase=p.phase
    try{
      if(phase==='army'){
        const army=fromChoice(valueFor(output,'army'),cat,s,p.faction)
        checkConstraints(army,p.constraints)
        const verified=examine(army,'player2',s)
        p.recipe=verified.recipe
        if(p.personal)p.army={...army,faction:verified.race}
        if(p.dual){
          if(!p.first){
            p.first={...p.army,name:p.army.name+' A'}
            p.complement=choiceOf(p.first)
            p.attempt=0;p.previous=null;p.problem=null
            return ledger.advance(j,'army',p)
          }
          requireValue(p.army.faction===p.first.faction&&composition(p.army)!==composition(p.first),'PAIR_INVALID')
          p.army.name+=' B'
        }
        p.problem=null
        return ledger.advance(j,p.personal?'preview':'plan',p)
      }
      p.plan=bindPlan(valueFor(output,'plan'),p.context,p.recipe)
      p.problem=null
      return ledger.advance(j,'ready',p)
    }catch(e){
      p.problem=e.reason||'MODEL_OUTPUT_INVALID'
      if(phase==='army'&&p.attempt<3){
        const choice=valueFor(output,'army')
        p.previous=choice&&JSON.stringify(choice).length<12000?choice:null
        return ledger.advance(j,'army',p)
      }
      return ledger.advance(j,'failed',p)
    }
  }
  async function command(op,b,owner){
    requireValue(typeof owner==='string'&&owner.length>=16,'LOGIN_REQUIRED',401)
    if(op==='benefits')return {deepseek:!!grant?.read(owner)}
    if(op==='recommend')return begin(b,owner,true)
    if(op==='usage')return {usage:ledger.byRoom(String(b.roomId),owner)}
    requireValue(typeof b.id==='string'&&/^[a-f0-9-]{36}$/.test(b.id),'JOB_ID_REQUIRED')
    if(b.accountKey===true&&['start','next','retry','launch'].includes(op)){
      requireValue(b.provider==='deepseek'&&b.consent===true&&!b.remember&&!b.apiKey,'ACCOUNT_KEY_DENIED',403)
      const apiKey=grant?.read(owner)
      requireValue(apiKey,'ACCOUNT_KEY_DENIED',403)
      b={...b,apiKey,remember:false}
    }
    if(op==='start')return begin(b,owner)
    let j=ledger.read(b.id,owner)
    if(op==='status')return {job:view(j)}
    requireValue(j.version===b.version,'JOB_CHANGED',409)
    const p=j.payload, raw=setupFor(p.context.setupId)
    if(op==='cancel'){
      requireValue(!['launching','launched'].includes(j.state),'ROOM_ALREADY_BOUND',409)
      return {job:view(ledger.advance(j,'cancelled'))}
    }
    requireValue(raw&&raw.sourceHash===p.context.sourceHash,'RELEASE_CHANGED',409)
    const s=setupForDeployment(raw,p.context.deployment,p.context.mission)
    const cat=catalogueFor(s)
    if(op==='recover'&&j.state==='failed'&&p.phase==='plan'&&p.problem==='PLAN_INVALID'){
      const row=ledger.saved(j.id,p.request)
      requireValue(row?.status==='settled'&&row.reply,'USAGE_UNCONFIRMED',409)
      return {job:view(consume(j,JSON.parse(row.reply),s,cat))}
    }
    if(op==='recover'&&j.state==='sending'){
      const row=ledger.saved(j.id,p.request)
      if(row?.reply)return {job:view(consume(j,JSON.parse(row.reply),s,cat))}
      if(row&&Date.now()-j.changed>300000){p.problem='USAGE_UNCONFIRMED';return {job:view(ledger.advance(j,'unknown',p))}}
      requireValue(!row&&Date.now()-j.changed>30000,'USAGE_UNCONFIRMED',409)
      return {job:view(ledger.advance(j,p.phase))}
    }
    requireValue(!!p.accountKey===(b.accountKey===true),'ACCOUNT_KEY_DENIED',403)
    credential(b)
    requireValue((p.provider??'deepseek')===(b.provider??'deepseek'),'MODEL_LOCKED',409)
    if(op==='launch'){
      requireValue(['ready','launching','launched'].includes(j.state)&&p.plan&&!p.personal,'PLAN_REQUIRED',409)
      if(j.state==='ready')j=ledger.advance(j,'launching',p,newRoomId())
      else if(j.state==='launched')requireValue(Date.now()-j.changed<300000,'USE_SEAT_RECOVERY',409)
      const match=await launch({job:j,setup:s,apiKey:b.apiKey,remember:p.remember&&b.remember===true})
      if(j.state==='launching')j=ledger.advance(j,'launched')
      return {match,job:view(j)}
    }
    if(op==='retry'){
      requireValue(['unknown','failed'].includes(j.state)&&b.confirmRetry===true,'CONFIRM_RETRY_REQUIRED',409)
      if(p.provider==='luna')await preflight?.(p.provider)
      p.problem=null
      return {job:view(ledger.advance(j,p.phase))}
    }
    requireValue(op==='next'&&['army','plan'].includes(j.state),'STATE_CHANGED',409)
    const phase=j.state
    if(phase==='army')p.attempt++
    const request=promptFor(phase,p,cat)
    requireValue(!JSON.stringify(request).includes(b.apiKey),'SENSITIVE_INPUT')
    p.phase=phase;p.request=request.requestId
    j=ledger.advance(j,'sending',p)
    let output
    try{
      const response=await send(b.apiKey,request,invoke=>ledger.meter(j.id).submit(phase,request,invoke),p.provider??'deepseek')
      output=response.output
    }catch(e){
      const saved=ledger.saved(j.id,p.request)
      if(saved?.reply)output=JSON.parse(saved.reply)
      else{
        p.problem=saved?'USAGE_UNCONFIRMED':e.reason||'MODEL_UNAVAILABLE'
        return {job:view(ledger.advance(j,saved?'unknown':'failed',p))}
      }
    }
    return {job:view(consume(j,output,s,cat))}
  }
  return {ledger,command,async route(r){
    if(!r.pathname.startsWith(base))return null
    try{
      requireValue(r.method==='POST','POST_REQUIRED',405)
      return reply({ok:true,...await command(r.pathname.slice(base.length),r.body??{},r.headers['x-pd-library-owner'])})
    }catch(e){const {body,status}=failure(e);return reply(body,status)}
  }}
}
