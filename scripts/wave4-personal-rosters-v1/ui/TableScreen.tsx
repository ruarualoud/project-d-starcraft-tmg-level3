import React,{useState,useEffect} from 'react'
import {Pressable,Text,View} from 'react-native'
import {G,Ellipse,Line,Circle,Polygon,Text as Glyph,Rect} from 'react-native-svg'
import {Contact,inspect,terrainAt} from './Visibility'
import {distance} from '@/components/battlefield/table-geometry'
import css from './desk-style'
import * as Skill from './SkillPreview'

const ice='#86eef2',gold='#ffdb84',red='#ff798a'
function Menu({menu,setMenu,ht,mo,survey,setSurvey}:any){
 const choice=(name:string,on:boolean,press:()=>void)=><Pressable key={name} accessibilityRole="button" accessibilityState={{selected:on}}
   onPress={press} style={{backgroundColor:on?'#145677':'#142e45',borderWidth:1,borderColor:on?ice:'#35536a',borderRadius:7,paddingVertical:6,paddingHorizontal:8}}>
   <Text style={{color:on?ice:'#dcedff',fontSize:13,fontWeight:'700'}}>{name}</Text>
 </Pressable>
 useEffect(()=>{
  if(typeof document==='undefined'||document.getElementById('pd-style'))return
  const tag=document.createElement('style')
  tag.id='pd-style';tag.textContent=css;document.head.appendChild(tag)
 },[])
 return <>
  {choice('视野',survey,()=>{if(ht)mo(ht);setSurvey(!survey);setMenu('')})}
  {choice('地形',ht==='terrain',()=>mo('terrain'))}
  {[['zoom','图层与缩放'],['models','模型与语音'],['info','战况'],['room','房间设置']].map(([id,label])=>choice(label,menu===id,()=>setMenu(menu===id?'':id)))}
 </>
}
function Notice({text,color=gold}:any){
 return <Text accessibilityLiveRegion="polite" style={{fontSize:12,lineHeight:17,color,fontWeight:'700',flexShrink:1}}>{text}</Text>
}
function Threat({m,mode,names,regions,empty,children}:any){
 return <View testID="pd-threat">
   <Notice color={regions.length?ice:gold} text={(mode.includes('aggregate')?'叠加':names[m?.pieceId]||m?.label||'请选择模型')+' · '+(regions.length?regions.length+' 个威胁区域':empty||'正在核对射程')}/>
   {children}
 </View>
}
function Failure({ready,errors,range,far,moved,max,draft,unit,entry,deploy}:any){
 if(!unit||!draft||ready&&typeof draft.mode!=='object')return null
 const left=unit.modelIds.length-1-draft.placements.length
 const advice=errors.map((s:string)=>s.replace('越过桌沿','底盘越过桌沿，请往内移')
   .replace('底盘未完整入圈','整个底盘须在距领队底盘 '+range/1000+'″ 内，请向领队靠近')
   .replace('队内底盘重叠','底盘重叠，点选该模型后移开')).join('　')
 const msg=deploy&&entry==null?'先在高亮边线选择入场点':!draft.path.length?'在地图上选择领队落点':
   far?'领队移动 '+moved.toFixed(2)+'″，上限 '+max/1000+'″，请缩短路径':advice||
   (left>0?'还差 '+left+' 名队员，点地图逐个放置或选择紧凑队形':'请先完成当前选点，再提交')
 return <View testID="pd-failure"><Notice color={far||advice?red:gold} text={msg}/></View>
}
const radius=(m:any)=>Math.max(m.baseWidthMilliInches||0,m.baseDepthMilliInches||0)/2
function Ghost({model,outline,color,scale,text,solid}:any){
 const {xMilliInches:x,yMilliInches:y,baseWidthMilliInches:w,baseDepthMilliInches:h}=model
 if(!w||!h||!Number.isFinite(x)||!Number.isFinite(y))return null
 const poly=model.baseShape!=='round'&&outline(model)
 const edge={stroke:color,strokeWidth:scale*2,fill:color,fillOpacity:.17,strokeDasharray:solid?undefined:scale*5+' '+scale*2}
 const length=Math.max(56,Math.min(252,text.length*12+20))
 return <G pointerEvents="none" id={solid?'pd-placed-'+model.modelId:'pd-ghost'}>
  {poly?<Polygon points={poly} {...edge}/>:<Ellipse cx={x} cy={y} rx={w/2} ry={h/2} {...edge}/>}
  <G transform={'translate('+x+' '+y+') scale('+scale+' '+(-scale)+')'}>
   <Line x1={-6} x2={6} stroke={color} strokeWidth={2}/>
   <Line y1={-6} y2={6} stroke={color} strokeWidth={2}/>
   {!!text&&<G transform={'translate(0 '+(-h/(2*scale)-14)+')'}>
    <Rect x={-length/2} y={-10} width={length} height={20} rx={6} fill="#081828" stroke={color}/>
    <Glyph y={4} textAnchor="middle" fill={color} fontWeight="bold" fontSize={12}>{text}</Glyph>
   </G>}
  </G>
 </G>
}

function Preview(props:any){
 const {domain,draft,next,drag,anchor,project,scale,flags,geometry,ui,seat,names,models,placed,outline,pylon,chosen,range}=props
 const tower=(pylon?.raw?.sourceAction??pylon?.raw)?.abilityName==='Proxy Pylon'
 const id=drag?.modelId??(draft?.mode==='placements'?next:draft?.leadingModelId)
 const base=tower?Object.values(geometry?.profiles??{}).find((p:any)=>p.recordKey==='army_units:tal_darim_pylon'):
  domain?.modelProfiles?.find((p:any)=>p.modelId===id)
 const [cursor,setCursor]=useState<any>()
 useEffect(()=>{
  const node=anchor.current
  if(!node||!base)return
  let frame=0
  const clear=()=>{cancelAnimationFrame(frame);setCursor(null)}
  const track=(e:PointerEvent)=>{
   cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>{
    const r=node.querySelector('svg')?.getBoundingClientRect()
    if(r)setCursor(project.current({x:e.clientX-r.left,y:e.clientY-r.top,width:r.width,height:r.height}))
   })
  }
  node.addEventListener('pointermove',track)
  node.addEventListener('pointerdown',track)
  node.addEventListener('pointerleave',clear)
  return ()=>{cancelAnimationFrame(frame);node.removeEventListener('pointermove',track);node.removeEventListener('pointerleave',clear);node.removeEventListener('pointerdown',track)}
 },[anchor,project,id,tower,!!base])
 if(!tower&&!draft)return null
 const at=drag??cursor
 const guide=placed[0]
 const r=radius(base||{})
 const others=models.filter((m:any)=>m.id!==id&&radius(m)>0)
 const enemies=tower?others.filter((m:any)=>m.sideKey!==seat):[]
 const hint=(p:any,solid:boolean)=>{
  if(!p||!base||!r)return null
  const m={...base,...p,modelId:tower?'tower':id,baseRotationDegrees:0}
  const near=enemies.map((e:any)=>({e,gap:distance(p,e)-r-radius(e)})).sort((a:any,b:any)=>a.gap-b.gap)[0]
  const overlap=others.find((o:any)=>distance(o,p)<r+radius(o)-1)
  const out=p.xMilliInches<r||p.yMilliInches<r||p.xMilliInches+r>ui.widthMilliInches||p.yMilliInches+r>ui.heightMilliInches
  const far=!tower&&guide&&id!==draft?.leadingModelId&&distance(p,guide)+r>range+radius(guide)+1
  const fail=out?'底盘越界 · 往内移':overlap?'可能重叠 · 请移开':tower&&near?.gap<=10000?'距敌约 '+(near.gap/1000).toFixed(2)+'″ · 须 > 10″':
    far?'请移至领队 '+range/1000+'″ 内':tower&&terrainAt(ui.terrain,p)?.elevationSurface?'高台 · 请选择地面层':''
  const mark=tower?'水晶塔':id===draft?.leadingModelId?'领队':'队员 '+(domain.modelIds.filter((x:string)=>x!==draft.leadingModelId).indexOf(id)+1)
  return <Ghost {...{model:m,outline,scale,solid}} color={fail?red:solid?gold:ice} text={fail||mark+(solid?' · 已锁定':' · 试放')}/>
 }
 return <G id="pd-placement" pointerEvents="none">
  {enemies.map((e:any)=><Circle key={e.id} cx={e.xMilliInches} cy={e.yMilliInches} r={10000+r+radius(e)}
    fill="none" stroke={red} strokeWidth={scale} strokeDasharray="230 140" opacity={.65}/>)}
  {placed.map((m:any,i:number)=><Ghost key={m.modelId} {...{model:m,outline,scale}} solid color={flags.get(m.modelId)||ice}
    text={flags.has(m.modelId)?(i?'队员 '+i:'领队')+' · 调整':''}/>)}
  {tower&&hint(chosen,true)}
  {(!tower||!chosen||at&&distance(at,chosen)>r*.2)&&hint(at,false)}
 </G>
}
;(globalThis as any).__pdScreen={Menu,Contact,Threat,Preview,Failure,Notice,inspect,Skill}
