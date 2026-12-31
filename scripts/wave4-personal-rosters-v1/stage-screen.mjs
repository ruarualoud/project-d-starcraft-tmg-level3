export function stageScreen(change){
 change('components/battlefield/threat-overlay-v1.tsx',[
  ['strokeWidth={region.mode === "stationary_fire" ? 90 : 110}', 'strokeWidth={region.mode === "stationary_fire" ? 145 : 155}'],
  ['0.55 + Math.min(0.45, weight * 0.08)','0.82 + Math.min(0.18, weight * 0.08)']
 ])
 change('components/battlefield/table-aids.tsx',[
  ['摆位辅助 · Aura / 视野','摆位辅助 · 光环'],
  [/      <View style=\{row\}>\{\["关闭平面底色"[^\n]*\n      \{!!mode&&[^\n]*/,'']
 ])
 change('components/battlefield/table-survey.tsx',[
  ['import type {Point}',"import {Contact,Field,Explanation,describe} from '@/personal/Visibility'\nimport type {Point}"],
  ['type Options={','type Options={\n w?:number;h?:number;sizes?:Record<string,number>;close?:()=>void;line?:any'],
  ['const [mode,setMode]', 'const [goal,aim]=useState(2)\n const [mode,setMode]'],
  ['const saved=useReport', [
    'const line=o.line',
    ' const extra=useReport({...o,current:line?.a},!!(line?.a&&line?.b),false,line?.b?.id)',
    ' const saved=useReport'].join('\n')],
  ['if(!o.enabled||!m)return inactive',[
   'if(line?.a&&line?.b){',
   '  const {a,b,exact}=line',
   '  const p=extra.report?.pairs.find(v=>v.id===b.id&&v.sourceId===a.id)',
   '  const pair=p?.visible===exact?.visible?p:undefined',
   '  return {...inactive,panel:<Explanation {...{a,b,pair,exact,names:o.names}}/>,markers:<Contact {...{a,b,pair,exact,terrain:o.terrain,scale:o.scale}}/>}',
   ' }',
   ' if(!o.enabled||!m)return inactive'].join('\n')],
  ['setMode(i);if(!i)clear()', 'if(i)setMode(i);else{clear();setMode(1);o.close?.()}'],
  ['{focus?<View style={styles.row}>',[
   '<View style={styles.row}>',
   '   <Text style={styles.text}>地面视域估算</Text>',
   '   {[0,1,2,3,4,5].map(i=>button("field-"+i,i?"S"+i:"关",goal===i,()=>aim(i)))}',
   '   <Text style={styles.text}>高台、贴墙及开口看模型 ✓ / ×　? 待核</Text>',
   '  </View>',
   '  {focus?<View style={styles.row}>'].join('\n')],
  [/<Text style=\{styles.text\} testID="sight-reason">.*?<\/Text>/,
   '<Text style={[styles.text,cover&&{color:selected?gold:red}]} testID="sight-reason">{describe(pair)||(!pending?"当前站位无法核实":"")}</Text>'],
  ['{turret&&focus&&<View',[
    '{!!foes.length&&<View style={styles.row}><Text style={styles.text}>锁定目标</Text>',
    '   {foes.map(x=>button("lock-"+x.id,name(x)+(decision(x)===true?" ✓":decision(x)===false?" ×":" ?"),lock===x.id,()=>{peek("");pin(x.id)}))}',
    '  </View>}',
    '  {turret&&focus&&<View'].join('\n')],
  ['悬停试看，点目标锁定，Esc 退出。','悬停试看，点棋子切换观察者，点目标名锁定。'],
  ['id="table-survey">','id="table-survey">\n   <Field {...{o,sources,report,mode,goal}}/>'],
  ['id="sight-markers">','id="sight-markers">\n   {focus&&<Contact a={m} b={focus} pair={pair} scale={scale} terrain={o.terrain}/>}']
 ])
}
