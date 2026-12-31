import React from 'react'
import {View,Text,Pressable,Modal} from 'react-native'
import {G,Circle,Line,Rect,Polygon,Ellipse,Text as Glyph} from 'react-native-svg'
import index from './skill-book.json'
import units from './unit-book.json'
import {textById} from './command-zh'
import {effect,timing,labels} from './UnitRules'

const red='#ff8190',ice='#8af5ff',gold='#ffdc83'
const skills=index as Record<string,(string|number)[]>
const finite=Number.isFinite
export function source(raw:any){
 let d=raw
 for(let i=0;d&&i<12;i++){
  const next=d.sourceDomain??d.sourceAction??d.constraints?.delegateDomain
  if(!next||typeof next!=='object')break
  d=next
 }
 return d
}
export function info(raw:any){
 const d=source(raw)
 const id=d?.definitionId??d?.abilityDefinitionId??d?.payload?.definitionId??raw?.definitionId
 const row=Object.prototype.hasOwnProperty.call(skills,id)?skills[id]:null
 if(!row)return
 const [key,i,name]=row as [string,number,string]
 if(key.startsWith('tactical_cards:')){
  const card=textById[key.slice(15)]
  if(!card?.[i+1])return
  const text=card[i+1],pos=text.indexOf('：')
  return {title:card[0]+' · '+(pos>0&&pos<20?text.slice(0,pos):name),body:pos>0&&pos<20?text.slice(pos+1):text,when:''}
 }
 const unit=(units as Record<string,any>)[key],ability=unit?.upgrades[i]
 if(!ability||ability.name!==name)return
 return {title:unit.name+' · '+(labels[name]||name),body:effect(ability),when:timing(ability)}
}
export function Summary({raw}:any){
 const detail=info(raw)
 if(!detail)return null
 return <View testID="pd-skill-summary" style={{padding:8,gap:4,backgroundColor:'#112c3b',borderRadius:7}}>
  <Text style={{fontSize:13,color:ice,fontWeight:'700'}}>{detail.title}</Text>
  {detail.when?<Text style={{color:gold,fontSize:12}}>{detail.when}</Text>:null}
  <Text style={{color:'#e2edf7',fontSize:13,lineHeight:19}}>{detail.body}</Text>
 </View>
}
export function gap(raw:any){
 const c=source(raw)?.constraints
 const g=c?.geometry?.minimumEnemyGapInches
 if(finite(g)&&g>0)return g*1000
 return c?.minimumEnemyGapMilliInchesExclusive>0?c.minimumEnemyGapMilliInchesExclusive:0
}
export function projectAim(raw:any,base:any,components:any){
 const d=source(raw),c=d?.constraints??{}
 if(c.placementRangeMilliInches>0&&c.areaEffect?.rangeMilliInches>0){
  return {...base,range:c.placementRangeMilliInches,effect:c.areaEffect.rangeMilliInches}
 }
 const wall=c.fireWall??c.forceWall??(c.forceWallPush&&components?.force_wall)
 if(c.forceWallPush||wall)return {...base,wall,range:c.forceWallPush?0:c.fireWall?.rangeMilliInches??c.forceWall?.whollyWithinMilliInches??base.range,
   wholeBase:!!c.forceWall,marker:0}
 if(d?.effectKind==='direct_place'&&c.maxDistanceMilliInches>0)
  return {...base,centerMove:true,range:c.maxDistanceMilliInches}
 return base
}
export function origin(aim:any,d:any,member:any,m:any){
 if(m.kind!=='model'||m.destroyed||m.pieceId!==d.pieceId)return false
 return !aim.centerMove||!member?.leading||member.leading===m.id
}
export function limit(aim:any,r:number,native:(a:any,r:number)=>number){
 return aim.centerMove?aim.range:native(aim,r)
}
// Finite and parameterless skills have no form of their own. Pause them before sending an intent.
export function immediate(menu:any,intent:any,active:string|null){
 const finite=intent.type==='preview_finite'
 if(!finite&&(!intent.domainId||intent.domainId===active))return
 const raw=finite?menu?.finiteActions?.find((a:any)=>a.actionKey===intent.actionKey)?.action:
   menu?.parameterDomains?.find((a:any)=>a.domainId===intent.domainId)
 const d=source(raw)
 if(!d||!info(raw)||!d.abilityName&&/attack|fight|weapon/.test(d.actionType||''))return
 return raw
}
export function Quick({item,close,apply,names}:any){
 if(!item)return null
 const d=source(item.raw)
 const who=names[d.pieceId]||names[item.raw.pieceId]
 const target=names[d.targetUnitId]||names[d.targetPieceId]||names[d.payload?.targetUnitId]
 return <Modal transparent animationType="none" visible onRequestClose={close}>
  <View style={{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:'#03091299'}}>
   <View testID="pd-quick-preview" style={{width:'94%',maxWidth:430,gap:12,borderRadius:14,borderColor:'#3e7386',borderWidth:1,padding:16,backgroundColor:'#081727'}}>
    <Text style={{color:'#f2faff',fontSize:16,fontWeight:'700'}}>技能预览</Text>
    <Summary raw={item.raw}/>
    {!!(who||target)&&<Text style={{color:ice}}>{[who,target].filter(Boolean).join(' → ')}</Text>}
    <View style={{flexDirection:'row',gap:12,justifyContent:'flex-end'}}>
     <Pressable accessibilityRole="button" onPress={close} style={{padding:10}}><Text style={{color:'#e8ecf5'}}>返回</Text></Pressable>
     <Pressable accessibilityRole="button" onPress={apply} style={{padding:10,backgroundColor:'#175776',borderRadius:7}}>
      <Text style={{color:'white',fontWeight:'700'}}>确认发动</Text>
     </Pressable>
    </View>
   </View>
  </View>
 </Modal>
}
type Point={xMilliInches:number;yMilliInches:number}
type Shape={id:string,x:number,y:number,r:number,points:number[][]}
const xy=(p:Point)=>[p.xMilliInches,p.yMilliInches]
export function shape(m:any,outline:(m:any)=>Point[]|undefined):Shape|undefined{
 const [x,y]=xy(m),w=m.baseWidthMilliInches/2,h=m.baseDepthMilliInches/2
 if(!(w>0&&h>0&&[x,y,w,h].every(finite)))return
 const id=m.id
 if(m.baseShape==='round'||m.baseShape==='circle')return {id,x,y,r:w,points:[]}
 const a=(m.baseRotationDegrees||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 const rotate=(u:number,v:number)=>[x+u*c-v*s,y+u*s+v*c]
 const points=m.baseShape==='rectangle'?[rotate(-w,-h),rotate(w,-h),rotate(w,h),rotate(-w,h)]:
   m.baseShape==='oval'?Array.from({length:96},(_,i)=>rotate(w*Math.cos(Math.PI*i/48),h*Math.sin(Math.PI*i/48))):outline(m)?.map(xy)
 if(points&&points.length>=3)return {id,x,y,r:0,points}
}
export function nearest(p:Point,b:Shape){
 const [x,y]=xy(p),{points:v}=b
 if(!v.length){
  const d=Math.hypot(x-b.x,y-b.y)
  const k=d>0?Math.min(b.r/d,1):0
  return {x:b.x+(x-b.x)*k,y:b.y+(y-b.y)*k,d:Math.max(0,d-b.r)}
 }
 let inside=false,best={x,y,d:Infinity}
 for(let i=0,j=v.length-1;i<v.length;j=i++){
  const [u,t]=v[i],[q,r]=v[j],dx=q-u,dy=r-t
  if((t>y)!==(r>y)&&x<u+(y-t)*dx/dy)inside=!inside
  const f=Math.max(0,Math.min(1,((x-u)*dx+(y-t)*dy)/(dx*dx+dy*dy||1)))
  const a=u+dx*f,z=t+dy*f,d=Math.hypot(x-a,y-z)
  if(d<best.d)best={x:a,y:z,d}
 }
 return inside?{x,y,d:0}:best
}
const inches=(n:number)=>Number((n/1000).toFixed(3))+'″'
export function aimHint(raw:any){
 const g=gap(raw)
 return g?'红区禁放，距敌方底座须 > '+inches(g):''
}
export function Aim({raw,models,seat,point,locked,scale,ui,aim,outline,member,emitters,limit}:any){
 const d=source(raw)
 if(!d||d.abilityName==='Proxy Pylon')return null
 const g=gap(raw),ownRadius=d.constraints?.minimumEnemyGapMilliInchesExclusive?member?.radius||0:0
 const foes=g?models.filter((m:any)=>m.sideKey&&m.sideKey!==seat&&!m.destroyed&&m.kind==='model'):[]
 const shapes:Shape[]=foes.map((m:any)=>shape(m,outline)).filter(Boolean)
 const p=point,[x,y]=p?xy(p):[0,0]
 const closest=p?shapes.map(b=>nearest(p,b)).sort((a,b)=>a.d-b.d)[0]:null
 const r=member?.radius||aim.marker||0
 const wall=aim.wall,angle=Number(member?.rotation||0)
 const rx=wall?wall.baseWidthMm*500/25.4:0,ry=wall?wall.baseDepthMm*500/25.4:0
 const theta=angle*Math.PI/180
 const rw=rx?Math.hypot(rx*Math.cos(theta),ry*Math.sin(theta)):r
 const rh=ry?Math.hypot(ry*Math.cos(theta),rx*Math.sin(theta)):r
 const out=x-rw<0||y-rh<0||x+rw>ui.widthMilliInches||y+rh>ui.heightMilliInches
 const follower=aim.centerMove&&member?.id&&member?.leading&&member.leading!==member.id
 const far=!wall&&!follower&&aim.range>0&&emitters.length>0&&emitters.every((m:any)=>
   Math.hypot(m.xMilliInches-x,m.yMilliInches-y)>limit(aim,Math.max(m.baseWidthMilliInches,m.baseDepthMilliInches)/2)+1)
 const separation=closest?Math.max(0,closest.d-ownRadius):Infinity
 const tight=closest&&Math.round(separation)<=g
 const caution=out||tight||far
 const color=caution?red:locked?gold:ice
 const title=out?'超出桌边':tight?'距敌约 '+inches(separation)+' · 须 > '+inches(g):
   far?'超出参考距离':closest?'最近敌方约 '+inches(separation):foes.length>shapes.length?'底座待核':
   wall?(d.constraints?.fireWall?'火墙':'力场墙')+' '+angle+'°':
   member?.id?'模型 '+(member.index+1):g?'阵营指示物':aim.effect?'范围效果':aim.marker?'底座':'目标点'
 const label=title+(caution?'':locked?' · 已锁定':' · 试放')
 const width=Math.min(300,label.length*12+22)
 const offset=Math.max(width/2+3-x/scale,Math.min(0,(ui.widthMilliInches-x)/scale-width/2-3))
 const dy=rh/scale+24
 return <G id="pd-skill-preview" pointerEvents="none">
  {shapes.map(b=>b.r?<Circle key={b.id} cx={b.x} cy={b.y} r={g+b.r+ownRadius} stroke={red} strokeDasharray="220 130"
    strokeWidth={1.5*scale} fill={red} fillOpacity={.045}/>:
   <Polygon key={b.id} points={b.points.map(v=>v.join(',')).join(' ')} stroke={red} strokeWidth={2*(g+ownRadius)}
    strokeLinejoin="round" fill={red} opacity={.105}/>)}
  {d.constraints?.forceWallPush&&Object.entries(d.constraints.forceWallPush.originByTokenId??{}).map(([key,v]:[string,any])=>{
   const a=v.coordinate
   return (!member?.token||member.token===key)&&finite(a?.x)&&finite(a?.y)?
    <Circle key={key} cx={a.x*1000} cy={a.y*1000} r={d.constraints.forceWallPush.whollyWithinMilliInches}
      stroke={ice} fill="none" strokeDasharray="200 110" strokeWidth={scale*1.5}/>:null
  })}
  {p&&<G id={locked?'pd-skill-locked':'pd-skill-hover'}>
   {rx>0&&ry>0&&<Ellipse transform={'translate('+x+' '+y+') rotate('+angle+')'} rx={rx} ry={ry}
    fill={color} fillOpacity={.22} stroke={color} strokeWidth={scale*2}/>}
   {closest&&<Line x1={closest.x} y1={closest.y} x2={x} y2={y} stroke={color} strokeWidth={scale*1.7} strokeDasharray="180 90"/>}
   {r>0&&<Circle cx={x} cy={y} r={r} fill={color} fillOpacity={.13} stroke={color} strokeWidth={scale*1.8}/>}
   <G transform={'translate('+x+' '+y+') scale('+scale+' '+(-scale)+')'}>
    <Circle r={10} fill="#061728" fillOpacity={.65} stroke={color} strokeWidth={2}/>
    <Circle r={3} fill={color}/>
    <G transform={'translate('+offset+' '+((ui.heightMilliInches-y)/scale>dy+12?-dy:dy)+')'}>
     <Rect x={-width/2} y={-11} width={width} height={22} rx={5} fill="#061728" stroke={color}/>
     <Glyph y={4} textAnchor="middle" fill={color} fontWeight="bold" fontSize={12}>{label}</Glyph>
    </G>
   </G>
  </G>}
 </G>
}
