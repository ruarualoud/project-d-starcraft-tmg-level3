import React,{createContext,useContext,useState} from 'react'
import {View,Text,Pressable} from 'react-native'
import {MissionCard,Legend,rules,type Cards} from './TableCards'
import {CardFace,missionArt,depArt,scenarioName} from './CardFace'
import {MapPreview} from './Maps'
import {ui} from './controls'

export const DraftData=createContext<{table?:Cards;seed?:string;mission?:string}>({})
export function GameCard({id,name,colour,children}:{id:string;name:string;colour?:string;children?:React.ReactNode}){
 const {table,seed,mission}=useContext(DraftData)
 const [expanded,toggle]=useState(false)
 const m=table?.aiMissionCards?.[id],d=table?.aiDeployments?.[id]
 const walls=seed&&d?.lowWalls?.[seed]
 return <View testID={'game-card-'+name} style={{gap:6,minWidth:0,flexGrow:1,flexBasis:expanded?425:230,maxWidth:expanded?'100%':365,
   borderWidth:1,borderRadius:9,borderColor:'#34526a',backgroundColor:'#0c1c2b',padding:9}}>
  {(m||d)&&<View style={{alignItems:'flex-start'}}>
   <CardFace id={m?missionArt(m):depArt(name)} label={scenarioName(name)} landscape={!!d} width={m?66:142}>
    <Text style={ui.label}>{name}</Text>
    {m&&<><Text style={ui.text}>{rules(m)}</Text><Text selectable style={ui.hint}>{[m.missionParams,m.scoringConditions,m.additionalConditions].filter(Boolean).join('\n\n')}</Text></>}
    {d&&<Legend deployment={d} seat={colour}/>}
   </CardFace>
  </View>}
  <Pressable accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>toggle(!expanded)} disabled={!m&&!d}>
   <Text style={ui.label}>{m?'任务':d?'部署':'选牌'} · {scenarioName(name)}</Text>
   {m&&!expanded&&<Text style={ui.text}>{rules(m)}</Text>}
   {d&&!expanded&&<Text style={ui.hint}>红方 {d.red.length} 段入场边 · 蓝方 {d.blue.length} 段入场边 · {d.missionMarkers.length} 个任务点</Text>}
   {!!walls&&<Text style={ui.warning}>本图需双方同意低墙 · {walls.join('、')}</Text>}
   {(m||d)&&<Text style={{marginTop:5,color:'#79e3d2'}}>{expanded?'收起':m?'查看完整任务卡':'在地图上查看部署'}</Text>}
  </Pressable>
  {expanded&&m&&<MissionCard card={m}/>}
  {expanded&&d&&<MapPreview seed={seed??''} deployment={d} mission={table?.aiMissionCards?.[mission??'']} seat={colour}/>}
  {children}
 </View>
}
