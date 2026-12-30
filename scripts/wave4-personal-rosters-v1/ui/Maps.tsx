import React,{useEffect,useState} from 'react'
import {Image,Pressable,Text,View} from 'react-native'
import {Overlay,Legend,MissionCard,type Deployment,type Mission,type Cards} from './TableCards'
import {CardFace,depArt,depTitle,scenarioName} from './CardFace'
import {Button,ui} from './controls'

// The printed rulebook uses dice results. Descriptive aliases are local UI labels only.
const skirmish=['碎墙岔口','北墙营地','西侧神庙']
const standard=['双泉裂谷','对角壁垒','环形隘口','交错防线','中央神庙','双殿走廊']
export const layouts=[...skirmish,...standard].map((alias,i)=>{
 const small=i<3, n=small?i+1:i-2
 const id=(small?'skirmish-d3-':'standard-d6-')+n
 const die=(small?'D3':'D6')+' · '+n
 return {id,alias,die,label:alias+'　'+die,minerals:small?500:2000,page:small?121+n:115+n,aspect:small?1:1.5}
})
export const layoutName=(id?:string)=>layouts.find(m=>m.id===id)?.label??id
export function MapPreview({seed,deployment,mission,seat}:{seed:string;deployment?:Deployment;mission?:Mission;seat?:string}){
 const map=layouts.find(m=>m.id===seed)
 const [flip,reverse]=useState(false),[error,fail]=useState(false),[hide,toggle]=useState(false)
 const ratio=map?.aspect??(deployment?.battlefield?.widthInches===54?1.5:1)
 const layers=!!deployment||mission?.family==='divide_and_conquer'
 const diagram=!!map||!!deployment
 if(!diagram&&!mission)return null
 return <View style={{flexDirection:'row',flexWrap:'wrap',gap:12,alignItems:'flex-start'}}>
  {diagram&&<View testID={'preview-'+seed} style={{gap:8,padding:10,backgroundColor:'#071421',borderRadius:10,alignItems:'center',flexGrow:1,flexShrink:1,flexBasis:510,minWidth:0}}>
   {deployment&&<View style={ui.row}>
    <CardFace landscape id={depArt(deployment.name)} label={depTitle(deployment.name)} width={98}>
      <Text style={ui.label}>{deployment.name}</Text>
      <Legend deployment={deployment} mission={mission} seat={seat}/>
    </CardFace>
    <Text style={ui.label}>部署卡　{depTitle(deployment.name)}</Text>
   </View>}
   {map&&<Text style={ui.text}>{map.alias}　{map.die}　{ratio===1?'36 × 36″':'54 × 36″'}</Text>}
   <Pressable accessibilityRole="button" accessibilityLabel={'翻转地图预览 · '+(map?.alias??deployment?.name)}
     style={{width:'100%',maxWidth:ratio*390,aspectRatio:ratio,backgroundColor:'#173244',transform:[{rotate:flip?'180deg':'0deg'}]}} onPress={()=>reverse(!flip)}>
     {map&&!error&&<Image accessibilityLabel={map.alias} resizeMode="stretch" source={{uri:'/assets/field-v1/'+seed+'.webp'}}
       onError={()=>fail(true)} style={{width:'100%',height:'100%'}}/>}
     {layers&&!hide&&<Overlay deployment={deployment} mission={mission} flip={flip}/>}
   </Pressable>
   {error&&<Button label="地形加载失败，重新载入" click={()=>fail(false)}/>}
   {map&&<Text style={ui.hint}>规则书第 {map.page} 页 · 中文名为地形别名 · 点图翻转视角</Text>}
   {!map&&<Text style={ui.hint}>选择地图后，可在地形上查看部署。</Text>}
   {layers&&map&&<Button label={hide?'显示部署与目标':'只看地形'} click={()=>toggle(!hide)}/>}
   {deployment&&!hide&&<Legend deployment={deployment} mission={mission} seat={seat}/>}
  </View>}
  {mission&&<View style={{flexBasis:315,flexGrow:1,flexShrink:1,minWidth:0}}><MissionCard key={mission.family} card={mission}/></View>}
 </View>
}
type Catalogue=Cards&{minerals:number}
export function MapBrowser({bound,missionId,deploymentId}:{bound?:string|null;missionId?:string;deploymentId?:string}){
 const [catalogue,put]=useState<Catalogue[]>([])
 const [failed,fail]=useState(false),[attempt,retry]=useState(0)
 useEffect(()=>{
  let here=true
  fail(false)
  void fetch('/starcraft-tmg-level3/product/v1/catalogue').then(r=>r.json()).then(data=>{
    if(!data?.setups?.length)throw Error('NO_TABLES')
    if(here)put(data.setups)
  }).catch(()=>{if(here)fail(true)})
  return ()=>{here=false}
 },[attempt])
 const locked=layouts.find(m=>m.id===bound)
 const [id,choose]=useState(locked?.id??layouts[0].id)
 const [mission,select]=useState(missionId??''),[deployment,deploy]=useState(deploymentId??'')
 const config=catalogue.find(s=>s.minerals===layouts.find(m=>m.id===id)?.minerals)
 function pick(next:string){
  if(next===locked?.id||next.split('-')[0]!==id.split('-')[0]){
   select(next===locked?.id?missionId??'':'');deploy(next===locked?.id?deploymentId??'':'')
  }
  choose(next)
 }
 return <View style={ui.block} testID="personal-map-browser">
  <Text style={ui.label}>对战地图册</Text>
  <Text style={ui.hint}>{locked?'当前战桌已锁定 '+locked.label+'。浏览其他布局不会更改对局。':'浏览规则书的 9 张预设地图。回到战桌，在赛前准备中选择本局地图。'}</Text>
  {locked&&id!==locked.id&&<Button label="查看本局地图" click={()=>pick(locked.id)}/>}
  {[500,2000].map(n=><View key={n} style={{gap:6}}>
    <Text style={ui.text}>{n===500?'遭遇战 · 500':'标准战 · 2000'}</Text>
    <View style={ui.row}>{layouts.filter(m=>m.minerals===n).map(m=><Button key={m.id} id={'atlas-'+m.id} label={m.label} selected={id===m.id} click={()=>pick(m.id)}/>)}</View>
  </View>)}
  {failed&&<Button label="重新加载卡片" click={()=>retry(attempt+1)}/>}
  {config&&id!==locked?.id&&<>
    <Text style={ui.text}>预览任务与部署 · 不更改战桌</Text>
    <View style={ui.row}>{Object.entries(config.aiMissionCards??{}).map(([key,c])=>
     <Button key={key} selected={key===mission} label={scenarioName(c.name)} click={()=>select(mission===key?'':key)}/>)}</View>
    <View style={ui.row}>{Object.entries(config.aiDeployments??{}).map(([key,d])=>
     <Button key={key} selected={key===deployment} label={depTitle(d.name)} click={()=>deploy(deployment===key?'':key)}/>)}</View>
  </>}
  {id===locked?.id&&<Text style={ui.hint}>本局开场布局 · 任务点的实时位置和控制情况请看战桌。</Text>}
  <MapPreview key={id+mission+deployment} seed={id} deployment={config?.aiDeployments?.[deployment]} mission={config?.aiMissionCards?.[mission]}/>
 </View>
}
