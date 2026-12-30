import React,{useEffect,useRef,useState} from 'react'
import {Text,View,ActivityIndicator} from 'react-native'
import {useData} from '@/lib/data-context'
import {post,explain,messages,type Army} from './library'
import {Button,Field,ui,UsagePanel,type Usage} from './controls'
import {layouts,MapPreview} from './Maps'
import {scenarioName} from './CardFace'
import {title} from './command-zh'
import type {Cards} from './TableCards'
type Pick={id:string;label:string;style?:string;faction?:string;specific?:boolean}
const styles:Record<string,string>={balanced:'均衡',control:'控场',aggressive:'进攻'}
type Setup=Cards&{aiMissions?:Record<string,string>;missionRecordKey?:string;id:string;sourceHash:string;officialDatasetHash:string;seedId:string;mission:string;deployment:string;deploymentRecordKey?:string;minerals:number;aiPresets?:Pick[];draftCards?:{maps:Record<string,string>}}
type Provider="deepseek"|"luna"
const models={deepseek:"DeepSeek Flash",luna:"Luna · GPT-5.6"}
type Job={missionRecordKey?:string;accountKey?:boolean;seedId?:string;deploymentRecordKey?:string;provider?:Provider;first?:Army;source:string;dual?:boolean;second?:boolean;baseId?:string;baseRevision?:number;id:string;state:string;usage:Usage;version:number;problem?:string;attempt:number;army?:Army;roomId?:string}
const stages:Record<string,string>={army:'Agent 正在写表',plan:'正在生成对抗 Plan',ready:'军表和计划已就绪',launching:'正在准备战桌',launched:'已绑定本局计划',failed:'准备已暂停',cancelled:'已取消',sending:'核对模型回复',unknown:'上次请求结果待确认',preview:'已通过组军规则校验'}
const send=(op:string,body:object)=>post('preparation/'+op,body)
function compare(a?:Army,b?:Army){
  const rows=(a?:Army)=>a?[a.factionCardId||'',...a.tacticalCardIds,...a.roster.map(u=>u.name+' · '+(u.size==='small'?'小队':'大队')+' · '+u.supply+' 人口 '+u.activeUpgrades.map(i=>u.availableUpgrades[i]?.name).join('/'))]:[]
  const left=rows(a),right=rows(b)
  for(let i=left.length-1;i>=0;i--){const n=right.indexOf(left[i]);if(n>=0){left.splice(i,1);right.splice(n,1)}}
  return [...left.map(v=>'− '+v),...right.map(v=>'+ '+v)].join('\n')||'无编制变化'
}
export function Preparation({setup,enter,personal=false}:{setup:Setup;enter?:(match:any)=>Promise<void>;personal?:boolean}){
  const {armyLists,library,saveArmy}=useData()
  const lists=armyLists.filter(a=>a.officialDatasetHash===setup.officialDatasetHash&&a.mineralsLimit===setup.minerals)
  const starters=setup.aiPresets??[]
  const maps=Object.fromEntries(layouts.filter(m=>m.minerals===setup.minerals).map(m=>[m.id,m.label]))
  const missions=setup.aiMissions??{}
  const options=lists.map(a=>({id:a.id,label:a.name}))
  const initial=lists.find(a=>library.data.defaults.some(v=>v.id===a.id))?.id||lists[0]?.id||starters[0]?.id||''
  const [own,setOwn]=useState(personal?'':initial),[source,setSource]=useState(personal?'personal':'preset')
  const [other,setOther]=useState(''),[seed,setSeed]=useState(''),[mission,setMission]=useState('')
  const [deployment,setDeployment]=useState('')
  const deployments=setup.aiDeployments??{}
  const tableReady=!!(maps[seed]&&missions[mission]&&deployments[deployment])
  const lowWalls=deployments[deployment??'']?.lowWalls?.[seed]
  const [acceptLowWalls,setAcceptLowWalls]=useState(false)
  useEffect(()=>setAcceptLowWalls(false),[seed,deployment,setup.id])
  const [provider,setProvider]=useState<Provider>('deepseek')
  function changeProvider(p:Provider){
    if(p===provider)return
    setProvider(p);setKey('');setConsent(false);setRemember(false)
  }
  const [key,setKey]=useState(''),[limit,setLimit]=useState(personal?'180000':'1500000')
  const [dual,setDual]=useState(false)
  const [remember,setRemember]=useState(false),[consent,setConsent]=useState(false)
  const [factions,setFactions]=useState<Pick[]>([]),[faction,setFaction]=useState('')
  const [suggesting,setSuggesting]=useState(false)
  const [presets,setPresets]=useState<Pick[]>([]),[style,setStyle]=useState('')
  const [required,requireItems]=useState(''),[excluded,excludeItems]=useState('')
  const [job,update]=useState<Job>(),[status,setStatus]=useState(''),[error,setError]=useState('')
  const [waiting,setWaiting]=useState(false),[elapsed,setElapsed]=useState(0)
  const alive=useRef(true),stopped=useRef(false),current=useRef<Job|undefined>(undefined)
  const storage='pd-job-'+(library.user?.id||'guest')+'-'+setup.id+'-'+String(personal)
  const base=lists.find(x=>x.id===(job&&personal?job.baseId:own)) as Army|undefined
  const [benefit,setBenefit]=useState('')
  const uid=library.user?.id
  const linked=(job?.provider??provider)==='deepseek'&&(job?!!job.accountKey:!!uid&&benefit===uid)
  useEffect(()=>{
    let live=true
    setBenefit('');setKey('');setRemember(false);setConsent(false)
    if(uid)void send('benefits',{}).then(r=>{if(live&&r.deepseek)setBenefit(uid)}).catch(()=>{})
    return ()=>{live=false}
  },[uid])
  useEffect(()=>{setConsent(false);setKey('');setRemember(false)},[linked])
  const config={setupId:setup.id,sourceHash:setup.sourceHash,seedId:seed,missionRecordKey:mission,deploymentRecordKey:deployment,army:base,ownPreset:base?undefined:own}
  function rememberJob(j:Job){current.current=j;update(j);sessionStorage.setItem(storage,j.id)}
  const notify=(e:unknown)=>setError(explain(e))
  async function refresh(){
    const id=sessionStorage.getItem(storage)
    if(id){const r=await send('status',{id});if(alive.current){changeProvider(r.job.provider??'deepseek');rememberJob(r.job)}}
  }
  useEffect(()=>{
    alive.current=true
    void refresh().catch(notify)
    return ()=>{alive.current=false;stopped.current=true}
  },[storage])
  useEffect(()=>{
    if(!waiting)return
    const start=Date.now();setElapsed(0)
    const timer=setInterval(()=>setElapsed(Math.floor((Date.now()-start)/1000)),1000)
    return ()=>clearInterval(timer)
  },[waiting])
  useEffect(()=>{
    let mounted=true
    if(tableReady&&source==='preset'&&own&&!job){
      setPresets([]);setOther('');setError('');setSuggesting(true)
      void send('recommend',config).then(r=>{if(mounted){setPresets(r.presets);setOther(r.presets[0]?.id||starters[1]?.id||starters[0]?.id||'')}})
        .catch(e=>{if(mounted)notify(e)}).finally(()=>{if(mounted)setSuggesting(false)})
    }
    return ()=>{mounted=false}
  },[tableReady,seed,mission,deployment,own,source,!!job,setup.id,base?.revision,base?.updatedAt])
  useEffect(()=>{
    if(source==='specified')return
    let mounted=true
    void fetch('/starcraft-tmg-level3/roster-planning/v1/match-setup',{headers:{'x-starcraft-match-setup':setup.id}})
      .then(r=>r.json()).then(v=>{if(mounted){
        const f=v.catalogue.cards.filter((c:any)=>c.isFactionCard).map((c:any)=>({id:c.id,label:title(c.id,c.name)}))
        setFactions(f);setFaction(personal&&base?.factionCardId||f[0]?.id||'')
      }}).catch(e=>{if(mounted)notify(e)})
    return ()=>{mounted=false}
  },[source,setup.id,own])
  async function run(){
    if(waiting||(!tableReady&&!job)||!consent||(!personal&&source==='preset'&&!job&&suggesting))return
    stopped.current=false;setWaiting(true);setError('')
    const auth=linked?{accountKey:true,provider:"deepseek",consent,remember:false}:{apiKey:key.trim(),consent,remember,provider:job?.provider??provider}
    let step=current.current
    try{
      if(!step){
        const id=crypto.randomUUID()
        setStatus('正在校验本场规则与军表')
        const split=(v:string)=>v.split(/[,，]/).map(s=>s.trim()).filter(Boolean)
        const req=personal?{setupId:setup.id,seedId:seed,missionRecordKey:mission,deploymentRecordKey:deployment,sourceHash:setup.sourceHash,base,dual,preference:style,required:split(required),excluded:split(excluded)}:
          {...config,preset:other,opponentArmy:lists.find(a=>a.id===other)}
        const r=await send('start',{...req,acceptLowWalls,id,...auth,mode:source,faction,ceiling:Number(limit)})
        step=r.job as Job
        if(stopped.current||!alive.current){await send('cancel',{id:step.id,version:step.version});return}
        rememberJob(step)
      }
      if(step.state==='failed'&&step.problem==='PLAN_INVALID'){
        setStatus('正在重新核对已有计划，不发起模型请求')
        step=(await send('recover',{id:step.id,version:step.version})).job as Job
        rememberJob(step)
      }
      if(['unknown','failed'].includes(step.state)){
        if(!window.confirm('再次请求可能产生额外费用，确认只重试这一步？'))return
        step=(await send('retry',{...auth,id:step.id,version:step.version,confirmRetry:true})).job as Job
        rememberJob(step)
      }
      while(alive.current&&!stopped.current&&['army','plan','ready','launching','launched','sending'].includes(step.state)){
        setStatus((step.state==='ready'?'正在准备战桌 · ':'')+(step.dual?(step.second?'B 表 · ':'A 表 · '):'')+stages[step.state]+(step.state==='army'?' · 第 '+(step.attempt+1)+' 次候选':''))
        const cmd=step.state==='sending'?'recover':['army','plan'].includes(step.state)?'next':'launch'
        if(cmd==='launch')void (globalThis as any).__pdLoadCode?.("pages").catch(()=>{})
        const res=await send(cmd,{...auth,id:step.id,version:step.version})
        if(!alive.current||stopped.current)break
        step=res.job as Job;rememberJob(step)
        if(res.match&&enter){
          setStatus('正在进入战场');await enter(res.match)
          sessionStorage.removeItem(storage)
          break
        }
      }
    }catch(e){notify(e);await refresh().catch(()=>{})}
    finally{setWaiting(false);setStatus('');setKey('');setConsent(false)}
  }
  async function cancel(){
    stopped.current=true
    const j=current.current
    if(j&&!['launching','launched','cancelled'].includes(j.state)){
      const r=await send('status',{id:j.id})
      if(!['launching','launched'].includes(r.job.state))await send('cancel',{id:j.id,version:r.job.version})
    }
    update(undefined);current.current=undefined;sessionStorage.removeItem(storage);setKey('');setConsent(false);setError('')
  }
  const choices=(items:Pick[],value:string,onPick:(id:string)=>void)=><View style={ui.row}>
    {items.map(p=><Button key={p.id} label={(p.specific?'本图对抗 · ':'')+p.label+(p.style?' · '+(styles[p.style]||p.style):'')+(p.faction?' · '+(factions.find(f=>f.id===p.faction)?.label||p.faction):'')} selected={p.id===value} click={()=>onPick(p.id)}/>)}
  </View>
  function choose(set:(v:string)=>void,value:string,old:string){
    if(value===old)return
    set(value);setOther('');setPresets([]);setConsent(false);setError('')
  }
  const preview=job?.army
  const original=base&&job?.baseId===base.id&&job.baseRevision===(base.revision??base.updatedAt)?base:undefined
  async function savePair(){
    if(!preview||!job?.first||!window.confirm('把 A、B 表都另存到个人军表库？原表保留。'))return
    await library.action('pair',{armies:[job.first,preview]})
    await library.read();await cancel()
  }
  return <View style={ui.block}>
    <Text style={ui.label}>{personal?'AI 写表与调整':'人机对战 · 赛前准备'}　{setup.minerals}</Text>
    {(tableReady||job)&&<Text style={ui.hint}>{scenarioName(missions[job?.missionRecordKey??mission]??setup.mission)} · {maps[job?.seedId??seed]} · {scenarioName(deployments[job?.deploymentRecordKey??deployment]?.name??setup.deployment)}</Text>}
    {!waiting&&!job&&<>
      <Text style={ui.text}>1　地图</Text>
      {choices(Object.entries(maps).map(([id,label])=>({id,label})),seed,v=>choose(setSeed,v,seed))}
      <Text style={ui.text}>2　任务</Text>
      {choices(Object.entries(missions).map(([id,label])=>({id,label:scenarioName(label)})),mission,v=>choose(setMission,v,mission))}
      <Text style={ui.text}>3　部署</Text>
      {choices(Object.entries(deployments).map(([id,d])=>({id,label:scenarioName(d.name)})),deployment,v=>choose(setDeployment,v,deployment))}
      <MapPreview key={seed+'/'+deployment+'/'+mission} seed={seed} deployment={deployments[deployment]} mission={setup.aiMissionCards?.[mission]} seat="red"/>
      {!tableReady?<Text style={ui.hint}>请先选定地图、任务和部署，再选择军表或让 Agent 写表。</Text>:<>
      {!!lowWalls?.length&&<>
        <Text style={ui.warning}>默认墙体会挡住任务点。此组合需约定以下墙体为 Size 1，其余地形与任务点不变。也可改选其他地图或部署。</Text>
        <Text style={ui.hint}>{lowWalls.join(' · ')}</Text>
        <Button label={(acceptLowWalls?'✓ ':'')+'同意本局使用低墙'} selected={acceptLowWalls} click={()=>setAcceptLowWalls(!acceptLowWalls)}/>
      </>}
      <Text style={ui.text}>{personal?'选择原表或从零创建':'我的军表'}</Text>
      {choices(personal?[{id:'',label:'从零创建'},...options]:[...options,...starters],own,setOwn)}
      {!personal&&<>
        <Text style={ui.text}>电脑军表来源</Text>
        {choices([{id:'specified',label:'我来指定'},{id:'preset',label:'推荐预设'},{id:'agent',label:'Agent 现场写表'}],source,v=>{if(v!==source){setSource(v);setOther('')}})}
        {source==='specified'&&(options.length?choices(options,other,setOther):<Text style={ui.warning}>请先保存本场配置的军表。</Text>)}
        {source==='preset'&&<>
          {suggesting&&<Text style={ui.hint}>正在核对地图、任务、部署和对抗预设…</Text>}
          {!!presets.length&&choices(presets,other,setOther)}
          <Text style={ui.hint}>{presets.some(p=>p.specific)?'优先显示匹配地图、部署和对手种族的军表，其余为通用表。也可选择入门编队。':'本局暂无专属对抗表，可选通用表或入门编队。'}</Text>
          <Text style={ui.hint}>预设编制可跨任务复用。本局按所选任务另写 Plan，如需按任务重组，请选「Agent 现场写表」。</Text>
          {choices(starters,other,setOther)}
        </>}
        <Text style={ui.hint}>电脑赛前只知道你的势力。双方锁表、计划完成后按默认公开表开局。</Text>
      </>}
      {(personal||source==='agent')&&<><Text style={ui.text}>选择{personal?'':'电脑'}势力</Text>{choices(factions,faction,setFaction)}</>}
      {personal&&<>
        {setup.minerals===2000&&library.user&&<Button selected={dual} label={dual?'✓ 双表 · 同族互补，逐表校验':'生成同族双表'} click={()=>setDual(!dual)}/>}
        <Field placeholder="希望采用的打法、对手和调整要求" value={style} set={setStyle}/>
        <Field placeholder="必须保留 · 单位或卡 ID、升级原名，逗号分隔" value={required} set={requireItems}/>
        <Field placeholder="排除 · 单位或卡 ID、升级原名，逗号分隔" value={excluded} set={excludeItems}/>
      </>}
      <Text style={ui.hint}>Token 授权上限 · 请求前预留输入和输出额度</Text>
      <Field value={limit} set={setLimit} placeholder="本次 Token 上限"/>
      </>}
    </>}
    {waiting?<View style={ui.row}><ActivityIndicator color="#72dffe"/><Text style={ui.text}>{status} · {elapsed} 秒</Text></View>:
      job&&<Text style={ui.label}>{stages[job.state]}　{job.attempt?'写表 '+job.attempt+' 次':''}</Text>}
    {!!job?.problem&&<Text style={ui.warning}>{messages[job.problem]||job.problem}</Text>}
    <UsagePanel usage={job?.usage}/>
    {!!error&&<Text accessibilityRole="alert" style={ui.warning}>{error}</Text>}
    {preview?<>{!!job?.baseId&&!original&&<Text style={ui.warning}>原表已更新或不可用，仅可另存。</Text>}
      {job?.first?<><Text style={ui.text}>A 表{'\n'}{compare(original,job.first)}</Text>
        <Text style={ui.text}>B 表{'\n'}{compare(original,preview)}</Text>
        <Text style={ui.hint}>两表将独立保存。进入双表赛后，在选牌界面分别选择任务和部署。</Text>
        <Button label="确认另存两份军表" click={()=>void savePair().catch(notify)}/></>:<>
      <Text style={ui.text}>{compare(original,preview)}</Text>
      <Button label="确认为新军表" click={()=>void saveArmy(preview).then(cancel).catch(notify)}/>
      {original&&<Button label="覆盖原军表" click={()=>{if(window.confirm('确认替换这份军表？'))void saveArmy({...original,...preview,id:original.id,name:original.name}).then(cancel).catch(notify)}}/>}
      </>}
    </>:!waiting&&(tableReady||!!job)&&<>
      {!job?<><Text style={ui.label}>选择模型</Text>
        <View style={ui.row}>{(['deepseek','luna'] as const).map(p=><Button key={p} id={'model-'+p} selected={provider===p} label={models[p]} click={()=>changeProvider(p)}/>)}</View>
        <Text style={ui.hint}>{personal?'本次写表使用所选模型。':'本局写表、Plan、对战和副官使用同一模型。开局后不可切换。'}{provider==='luna'?'请确保你的 OpenAI 密钥有 Luna 模型权限。':''}</Text></>:
        <Text style={ui.text}>已锁定模型 · {models[job.provider??'deepseek']}</Text>}
      {linked?<Text style={ui.hint}>已关联账号 DeepSeek · 项目付费 · 仅限当前账号，需确认本次授权</Text>:<>
      <Field value={key} set={setKey} secret placeholder={((job?.provider??provider)==='luna'?'OpenAI · Luna':'DeepSeek')+' API Key · 请勿填身份 Key'}/>
      {!personal&&<Button label={(remember?'✓ ':'')+'在本房加密保存 API Key'} selected={remember} click={()=>setRemember(!remember)}/>}
      </>}
      <Button label={(consent?'✓ ':'')+(personal?((job?.dual??dual)?'授权双表，每份最多三轮候选':'授权本次写表，最多三轮候选'):'授权本场 '+((job?.source??source)==='agent'?'写表（最多三轮）、':'')+'Plan、对战及副官按量计费')} selected={consent} click={()=>setConsent(!consent)}/>
      <Button id="product-start-match" selected label={job?'继续本次准备':personal?'生成并预览':'开始赛前准备'} click={()=>void run()}
        disabled={!consent||(!job&&!!lowWalls?.length&&!acceptLowWalls)||(!personal&&source==='preset'&&!job&&suggesting)||(!linked&&key.trim().length<8)||(!job&&((!personal&&!own)||((personal||source==='agent')?!faction:!other)))}/>
    </>}
    {(waiting||job)&&<View style={ui.row}>
      <Button label="刷新进度" click={()=>void refresh().catch(notify)}/>
      <Button label={job?.state==='launched'?'关闭':'取消后续请求'} click={()=>void cancel().catch(notify)}/>
    </View>}
  </View>
}
