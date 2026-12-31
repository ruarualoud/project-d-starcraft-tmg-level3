import React,{useMemo} from 'react'
import {Text} from 'react-native'
import {G,Rect,Line,Text as Glyph,Polygon,ClipPath,Defs} from 'react-native-svg'
import {firstSight,sightWalls,type Point} from '@/components/battlefield/table-geometry'

const gold='#ffcb66',red='#ff806a',cyan='#6befdd'
const kinds:Record<string,string>={grass:'草丛',wall:'墙体',door:'建筑开口',platform:'高台'}
const reason:Record<string,string>={dead_zone:'高台下方死角',full:'地形不低于两端，完全遮挡',
 source_near:'观察者距直接掩护 ≤ 1″',target_near:'目标距直接掩护 ≤ 1″',blocked:'地形遮挡',
 close:'双方靠近边缘，满足近距离例外',opening:'经约定开口通视',flight:'飞行通视，已检查直接掩护'}
const size=(v:any)=>v==='fly'?'飞行':typeof v==='number'?'S'+v:'待核'
const kind=(t:any)=>kinds[t.kind]||kinds[t.terrainKind]||(t.elevationSurface?'高台':'地形')
export function terrainAt(terrain:any[],p?:Point){
 if(!p)return
 return terrain.find(t=>firstSight(p,0,0,sightWalls([{...t,blocksSight:true,blocksLineOfSight:true}]),1)===0)
}
export function inspect(terrain:any[],p?:Point){
 if(!p)return '点地图查看地形，再点「地形」退出'
 const t=terrainAt(terrain,p)
 return t?kind(t)+' '+size(t.terrainSize)+(t.elevationSurface?' · 有高台表面':'')+' · 用视线核对两端遮挡':'此处无规则地形'
}
export function describe(pair:any){
 if(!pair||pair.visible==null)return ''
 const {cover:c,from:a,to:b}=pair
 const height=c?.effective??c?.size
 const taller=typeof height==='number'&&typeof a==='number'&&typeof b==='number'&&height<Math.max(a,b)
 const why=reason[pair.reason]||(c&&taller&&pair.visible?
   '低于'+(a===b?'两端':a>b?'观察者':'目标')+'，未完全遮挡，也未触发直接掩护':pair.visible?'有通视路径':'被挡')
 return [size(a),c?kind(c)+' '+size(height):'',size(b)].filter(Boolean).join(' → ')+' · '+why
}
export function Explanation({pair,exact,a,b,names}:any){
 const label=(v:any)=>v&&(names[v.pieceId]||v.label||'模型')+' #'+(v.id.match(/(\d+)$/)?.[1]||'1')
 return <Text testID="pd-los-result" style={{fontWeight:'700',fontSize:13,color:exact?.visible===false?red:pair?.cover?gold:cyan}}>
  {label(a)} → {label(b)}　{exact?.visible===pair?.visible?describe(pair):''}
 </Text>
}
// The host returns the decisive terrain id for blocked AND unblocked sight.
// Locate the callout along the ray, leaving the verdict to the host.
export function Contact({pair,a,b,terrain,scale,point,exact}:any){
 const id=pair?.cover?.id??exact?.blockingTerrainIds?.[0]
 const t=point?terrainAt(terrain,point):id&&terrain.find((v:any)=>v.id===id)
 if(!t)return null
 const visible=exact?exact.visible:pair?.visible
 if(!point&&typeof visible!=='boolean')return null
 const color=point?cyan:visible?gold:red
 const label=kind(pair?.cover||t)+' '+size(pair?.cover?.effective??t.terrainSize)+(point?'':visible?'  ✓ 通视':'  × 遮挡')
 const rect=(x:number,y:number,w:number,h:number,k:number)=><Rect key={k} x={x} y={y} width={w} height={h}
   fill={color} fillOpacity={.32} stroke={color} strokeWidth={scale*2}/>
 const dx=b?.xMilliInches-a?.xMilliInches,dy=b?.yMilliInches-a?.yMilliInches
 const u=point?1:firstSight(a,dx,dy,sightWalls([t]),1)
 const x=point?.xMilliInches??(u<1?a.xMilliInches+dx*u:t.xMilliInches)
 const y=point?.yMilliInches??(u<1?a.yMilliInches+dy*u:t.yMilliInches)
 return <G pointerEvents="none" id={point?'pd-terrain':visible?'pd-passed':'pd-blocked'}>
  {t.footprintCells?.length?t.footprintCells.map((c:any,i:number)=>rect(c.minXMilliInches,c.minYMilliInches,
   c.maxXMilliInches-c.minXMilliInches,c.maxYMilliInches-c.minYMilliInches,i)):
   <G transform={'translate('+t.xMilliInches+' '+t.yMilliInches+') rotate('+(t.rotationDegrees||0)+')'}>
   {rect(-t.widthMilliInches/2,-t.depthMilliInches/2,t.widthMilliInches,t.depthMilliInches,0)}</G>}
  <G transform={'translate('+x+' '+y+') scale('+scale+' '+(-scale)+')'}>
   <Line x1={0} x2={0} y1={0} y2={-21} stroke={color} strokeWidth={2}/>
   <Rect x={-51} y={-40} width={102} height={21} rx={5} fill="#101d29" stroke={color} strokeWidth={1.5}/>
   <Glyph y={-26} textAnchor="middle" fontWeight="bold" fontSize={12} fill={color}>{label}</Glyph>
  </G>
 </G>
}

// Empty ground has no target base. Sample only the terrain silhouette for a
// chosen ground size. Elevation, aperture and near-cover exceptions stay with
// the server's per-base verdicts, which are drawn above the ground layer.
export function Field({o,sources,report,mode,goal}:any){
 const {w,h,terrain}=o
 const stamp=JSON.stringify(sources.map((m:any)=>[m.id,m.xMilliInches,m.yMilliInches]))
 const polys=useMemo(()=>{
  if(!goal||!w||!h)return []
  return sources.flatMap((m:any)=>{
   const s=report?.pairs?.find((p:any)=>p.sourceId===m.id)?.from??o.sizes?.[m.pieceId]
   if(typeof s!=='number'&&s!=='fly')return []
   const walls=sightWalls(terrain.filter((t:any)=>s!=='fly'&&t.terrainSize>=Math.max(s,goal)&&!t.elevationSurface
     ||s!=='fly'&&t.elevationSurface&&t.terrainSize>=Math.max(s,goal)&&!terrainAt([t],m)))
   const points=[]
   for(let i=0;i<540;i++){
    const angle=i*Math.PI/270,dx=Math.cos(angle),dy=Math.sin(angle)
    const r=firstSight(m,dx,dy,walls,Math.hypot(w,h))
    points.push(Math.round(m.xMilliInches+r*dx)+','+Math.round(m.yMilliInches+r*dy))
   }
   return [points.join(' ')]
  })
 },[w,h,goal,terrain,stamp,report,o.revision])
 if(!polys.length||mode===3&&polys.length!==sources.length)return null
 const paint=<Rect x={0} y={0} width={w} height={h} fill={cyan}/>
 return <G id="pd-field" pointerEvents="none" opacity={.21}>
   <Defs>{polys.map((p:string,i:number)=><ClipPath key={i} id={'pd-field-'+i}><Polygon points={p}/></ClipPath>)}</Defs>
   {mode===3?polys.reduce((inside:any,_:string,i:number)=><G clipPath={'url(#pd-field-'+i+')'}>{inside}</G>,paint):
     polys.map((_:string,i:number)=><G key={i} clipPath={'url(#pd-field-'+i+')'}>{paint}</G>)}
 </G>
}
