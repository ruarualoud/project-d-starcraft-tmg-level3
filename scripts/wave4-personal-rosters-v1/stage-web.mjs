import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import path from 'node:path'
import assert from 'node:assert/strict'
import {unitEdits,copyEdits} from './stage-roster.mjs'
import {stageScreen} from './stage-screen.mjs'
import staticClone from './static-clone.cjs'
import {openProduct} from '../wave4-luna-rosters-v1/product.mjs'
const here=import.meta.dirname, root=path.resolve(here,'../..')
const from=path.join(root,'build/expo-parity-1230-nZiSYY/committed')
const again=process.argv[2]
if(again)assert(/^personal-web-[a-zA-Z0-9]{6}$/.test(again)&&fs.existsSync(path.join(root,'build',again,'.personal-staging')))
const out=again?path.join(root,'build',again):fs.mkdtempSync(path.join(root,'build/personal-web-'))
const app='apps/starcraft-tmg-expo/'
if(!again){
fs.writeFileSync(path.join(out,'.personal-staging'),'local')
for(const dir of ['apps','assets','content','packages','scripts','package.json']){
  fs.cpSync(path.join(from,dir),path.join(out,dir),{mode:fs.constants.COPYFILE_FICLONE,recursive:true,filter:p=>!['node_modules','.npmrc','.env'].includes(path.basename(p))})
}
fs.symlinkSync(fs.realpathSync(path.join(from,app,'node_modules')),path.join(out,app,'node_modules'),'dir')
}
// Keep the live Web optimizations on top of the isolated d6326f8b material.
const live='e2df5a7c484540ea4b7bfb27210fb2b08b6361cf'
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:16*1024*1024})
for(const f of git('diff','--name-only','d6326f8b',live,'--','scripts/build-public-expo',app).toString().trim().split('\n')){
  assert(f.startsWith(app)||f.startsWith('scripts/build-public-expo/'))
  fs.mkdirSync(path.dirname(path.join(out,f)),{recursive:true})
  fs.writeFileSync(path.join(out,f),git('show',live+':'+f))
}
// These existing assets are present only in the isolated trial, outside its committed source subset.
fs.cpSync(path.join(from,'../trial/assets/characters'),path.join(out,'assets/characters'),{recursive:true,force:false})
for(const name of ['official-faq-f3-movement-battlefield-deployment-binding-v1.mjs','official-faq-f4-ability-tactical-keyword-binding-v1.mjs']){
  fs.copyFileSync(path.join(from,'../trial/content',name),path.join(out,'content',name))
}
fs.cpSync(path.join(here,'ui'),path.join(out,app,'personal'),{recursive:true})
// Only public printed cards, keyed to the *same* frozen record as the visible piece.
const {cat,release}=await openProduct()
const book=Object.fromEntries(cat.units.map(({id,name,upgrades,printedStats})=>{
  const key='army_units:'+id, unit=release.dataset.recordsByKey[key]
  assert(unit.sourceRecordHash&&unit.payloadHash&&upgrades)
  return [key,{hash:unit.sourceRecordHash,payload:unit.payloadHash,name,upgrades,printedStats}]
}))
assert.equal(book['army_units:jim_raynor'].upgrades.filter(u=>!u.weapon).length,3)
fs.writeFileSync(path.join(out,app,'personal/unit-book.json'),JSON.stringify(book))
// Map each ability to its printed row. Identical names on different cards can have different effects.
const {abilityIdentities,armyBuilder}=release.releaseContext.resources
const allowed=new Set(armyBuilder.catalogueSelection.selectedRecordKeys)
const skills={}
for(const d of abilityIdentities.definitions){
  if(!allowed.has(d.recordKey)||!(/^(tactical_cards|army_units):/.test(d.recordKey)))continue
  const record=release.dataset.recordsByKey[d.recordKey].payload
  const row=(record.boosts??record.upgrades)[d.sourceIndex]
  assert(row?.name&&!skills[d.definitionId],d.definitionId)
  if(book[d.recordKey])assert.equal(book[d.recordKey].upgrades[d.sourceIndex]?.name,row.name,d.definitionId)
  skills[d.definitionId]=[d.recordKey,d.sourceIndex,row.name]
}
fs.writeFileSync(path.join(out,app,'personal/skill-book.json'),JSON.stringify(skills))
function change(name,edits,to=name){
  let src=fs.readFileSync(path.join(name.startsWith('../../')||name==='app/prepare.tsx'?out:from,app,name),'utf8')
  for(const [before,after] of edits){
    if(before instanceof RegExp)assert(before.test(src),name+' / '+before)
    else assert.equal(src.split(before).length,2,name+' / '+before)
    src=src.replace(before,()=>after)
  }
  fs.writeFileSync(path.join(out,app,to),src)
}
change('lib/data-context.tsx',[
  ['interface DataContextType {',"import {useLibrary,explain,type Library} from '@/personal/library'\ninterface DataContextType {\n  library: Library;"],
  ['const [armyLists, setArmyLists]', 'const library=useLibrary();\n  const [armyLists, setArmyLists]'],
  [/  const saveArmy = useCallback[\s\S]*?  const units = normalizedOfficialCatalogue/, [
    '  const saveArmy = async (army: ArmyList) => {',
    '    try{',
    '      if(!library.ready)throw Error("请等待账号载入")',
    '      if(library.user)return await library.write("save",army)',
    '      await productStorage.saveArmyList(army);setArmyLists(await productStorage.getArmyLists())',
    '    }catch(e){library.setNotice(explain(e));if(typeof window!=="undefined")window.alert(explain(e));throw e}',
    '  };',
    '  const deleteArmy = async(id:string)=>{',
    '    if(!library.ready)return;',
    '    if(library.user){const a=library.data.armies.find(a=>a.id===id);if(a)await library.write("delete",a).catch(e=>library.setNotice(explain(e)));return}',
    '    await productStorage.deleteArmyList(id);setArmyLists(await productStorage.getArmyLists())',
    '  };',
    '  const units = normalizedOfficialCatalogue'].join('\n')],
  ['      armyLists,','      library,armyLists:!library.ready?[]:library.user?library.data.armies:armyLists,']
])
change('app/(tabs)/army.tsx',[
  ...unitEdits,
  ['const [showCardDetails, setShowCardDetails] = useState(false);',''],
  [/<Pressable\s+onPress=\{\(\) => setShowCardDetails[\s\S]*?<\/Pressable>/, '<Text style={s.cardToolsMeta}>点图看详情 · 效果已展开</Text>'],
  ['selectedFactionCard ? selectedFactionCard.name', 'selectedFactionCard ? title(selectedFactionCard.id,selectedFactionCard.name)'],
  [/\{factionCards\.map\(fc => \{[\s\S]*?\}\)\}\s*<\/SectionDisclosure>/,
    ['<View style={{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between"}}>{factionCards.map(fc=><CommandCard key={fc.id} card={fc} count={Number(army.factionCardId===fc.id)} adjust={delta=>{',
     '    if((army.tacticalCardIds.length||army.roster.length)&&!window.confirm("更换或移除阵营会清空当前军表的战术卡和单位，继续吗？"))return',
     '    onUpdate({...army,factionCardId:delta>0?fc.id:null,tacticalCardIds:[],roster:[]})',
     '    setOpenSections(s=>({...s,faction:delta<0,tactical:delta>0}))',
     '  }}/>)}</View></SectionDisclosure>'].join('\n')],
  [/return \(\s*<View key=\{tc\.id\} style=\{\[s\.cardRow[\s\S]*?\n                \);(?=\s*\}\))/,
    ['return <CommandCard key={tc.id} card={tc} count={selectedCount} virus={viruses.includes(tc.id)} adjust={delta=>{',
     '                  const ids=army.tacticalCardIds.slice()',
     '                  if(delta>0){if(tc.isUnique&&ids.includes(tc.id))return;ids.push(tc.id)}',
     '                  else {const i=ids.lastIndexOf(tc.id);if(i<0)return;ids.splice(i,1)}',
     '                  onUpdate({...army,tacticalCardIds:ids})',
     '                }}/>;'].join('\n')],
  ['            {!army.factionCardId ? (\n              <Text style={s.hint}>','            <View style={{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between"}}>{!army.factionCardId ? (\n              <Text style={s.hint}>'],
  ['            )}\n            </SectionDisclosure>\n\n            {!pinnedSetup && <>','            )}</View>\n            </SectionDisclosure>\n\n            {!pinnedSetup && <>'],
  ['{tc.name}{uiText(lang,','{title(tc.id,tc.name)}{uiText(lang,'],
  ['function ArmyEditor(', "import {Account} from '@/personal/Account'\nimport {CommandCard} from '@/personal/CommandCard'\nimport {title} from '@/personal/command-zh'\nimport {Preparation} from '@/personal/Preparation'\nfunction ArmyEditor("],
  ['  const planningClient=useMatchPlanningClient();','  const [ai,setAI]=React.useState(false);const {library}=useData();\n  const planningClient=useMatchPlanningClient();'],
  ['        <ScrollView style={{ flex: 1 }}>',['        <ScrollView style={{ flex: 1 }}>',
    '          <Account armies={armyLists} setupId={pinnedSetup?.id}/>',
    '          {pinnedSetup&&!lineupId&&<><Pressable style={s.planEntryBtn} onPress={()=>setAI(!ai)}>',
    '            <Text style={s.planEntryText}>{ai?"收起 AI 写表":"AI 写表 / 调整"}</Text></Pressable>',
    '            {ai&&<Preparation personal setup={pinnedSetup as any} key={pinnedSetup.id+(library.user?.id??"guest")}/>}</>}'].join('\n')]
])
change('components/character/tactical-adjutant-dock.tsx',[
  ['  return <ScopedTacticalAdjutantDock', '  if (!connection.roomId || projection?.room?.roomId!==connection.roomId || !projection?.viewer?.seatKey || !projection?.viewer?.capabilities?.includes("apply")) return null;\n  return <ScopedTacticalAdjutantDock']
])
change('components/battlefield/map-card-library.tsx',[
  [/export function MapCard[\s\S]*?export function MapLibrary/,"import {MapPreview,layoutName} from '@/personal/Maps'\nexport function MapCard({seed}:{seed:string}){return <MapPreview key={seed} seed={seed}/>}\nexport function MapLibrary"],
  ['tab(id,name,','tab(id,layoutName(id)??name,'],['"★ "+maps[id]','"★ "+layoutName(id)']
])
change('app/prepare.tsx',[
  ["import {DualDraftPanel,", "import {MapPreview,layoutName} from '@/personal/Maps'\nimport type {Cards} from '@/personal/TableCards'\nimport {DualDraftPanel,"],
  ["type Setup = {deployment?", "type Setup = Cards & {deploymentRecordKey?:string;missionRecordKey?:string;deployment?"],
  ["setup.deployment,setup.seedId]", "setup.deployment,layoutName(setup.seedId)]"],
  ['      {state.releaseSelection&&<Text style={s.text} testID="lineup-release-selection">',[
    '      {!state.draft&&setup.seedId&&<MapPreview seed={setup.seedId} deployment={setup.aiDeployments?.[setup.deploymentRecordKey??""]} mission={setup.aiMissionCards?.[setup.missionRecordKey??""]}/>}',
    '      {state.releaseSelection&&<Text style={s.text} testID="lineup-release-selection">'].join('\n')],
  ['<DualDraftPanel pinned={pinned}', '<DualDraftPanel table={setup} pinned={pinned}']
])
change('components/battlefield/draft-cards.tsx',[
  ['<View style={s.row}>{offers.map((o,k)=><View style={[s.col,s.card]} key={k}>','<View style={[s.row,{flexWrap:"wrap"}]}>{offers.map((o,k)=><View style={[s.card,{flexBasis:308,flexGrow:1,flexShrink:1}]} key={k}>'],
  [/<Text style=\{s.hint\}>战术卡[\s\S]*?\{o.deployments.map[^\n]+/,
   ['<Text style={s.hint}>第 {k+1} 表 · 指挥卡{diff?"差异":""}</Text>',
    '   <Text style={s.txt}>{[...o.missions,...o.deployments].map(a=>scenarioName(d.cards.missions[a]||d.cards.deployments[a])).join(" / ")}</Text>',
    '   <ComparedCards cards={p?.cards} ids={[...(!diff||o.factionRecordKey!==offers[1-k].factionRecordKey?[o.factionRecordKey]:[]),...pool(k).filter((v,i,a)=>!diff||a.slice(0,i+1).filter(x=>x===v).length>pool(1-k).filter(x=>x===v).length)]}/>'].join('\n')],
  ['import Svg,{Rect,Line,Circle,Text as Label} from "react-native-svg"', "import {GameCard} from '@/personal/DraftPreview'\nimport {ComparedCards} from '@/personal/CommandCard'\nimport {scenarioName} from '@/personal/CardFace'\nexport {GameCard}"],
  [/const missions:Record[\s\S]+?function groups\(/,'function groups('],
  ['<GameCard key={a} name=', '<GameCard key={a} id={a} name=']
])
change('components/battlefield/dual-draft-panel.tsx',[
  ...copyEdits,
  ['button(a.id+key,name,', 'button(a.id+key,values(a.id,pool).includes(key)?"移除":"选入",'],
  ['d.selected?.[p]?d.cards[p][d.selected[p]]:', 'd.selected?.[p]?scenarioName(d.cards[p][d.selected[p]]):'],
  ['seat(c.seat)+" · "+d.cards[c.kind][c.value]', 'seat(c.seat)+" · "+(d.step==="ban"?(ban.includes(c.id)?"取消排除":"标记排除"):"选定")'],
  ['const me=d.actor===side', 'const me=d.actor===side\n  const walls=d.cards.meetingHash&&d.seedId&&table?.aiDeployments?.[d.selected?.deployments??""]?.lowWalls?.[d.seedId]'],
  ['cards:Record<Pool,Record<string,string>>;', 'cards:Record<Pool,Record<string,string>>&{meetingHash?:string};'],
  ['return <View style={s.box} testID="dual-draft">','return <DraftData.Provider value={{table,seed:d.seedId,mission:d.selected?.missions}}><View style={s.box} testID="dual-draft">'],
  ['  </View>\n}', '  </View></DraftData.Provider>\n}'],
  ['{d.seedId||map}', '{layoutName(d.seedId||map)}'],
  ['Object.keys(d.cards[p]).slice(0,2)','[]'],
  ['每表带两张任务和两张部署。','每表从 {Object.keys(d.cards.missions).length} 张任务和 {Object.keys(d.cards.deployments).length} 张部署中各选 2 张。选满后，点已选项可取消。'],
  ['<GameCard key={key} name=', '<GameCard key={key} id={key} name='],
  ['values(a.id,pool).includes(key))}</GameCard>', 'values(a.id,pool).includes(key),values(a.id,pool).length===2&&!values(a.id,pool).includes(key))}</GameCard>'],
  ['<GameCard name={d.cards[c.kind][c.value]}','<GameCard id={c.value} name={d.cards[c.kind][c.value]}'],
  ['{button(c.kind+c.id,seat(c.seat)', '{!me?<Text style={s.t}>{seat(c.seat)} 带入</Text>:button(c.kind+c.id,seat(c.seat)'],
  ['<GameCard key={k} name=', '<GameCard key={k} id={d.selected[k]} name='],
  ['{d.step==="approve"&&', '{!!walls&&<Text style={[s.t,{color:"#ffcf83"}]}>地形约定 · 为使任务点可达，将 {walls.join("、")} 从尺寸 2 调为尺寸 1，位置不变。须双方同意。</Text>}\n    {d.step==="approve"&&'],
  ['button("approve","核对任务、部署与地图，准备进房",()=>post(null,d.selected)', 'button("approve",walls?"同意低墙约定并准备进房":"核对任务、部署与地图，准备进房",()=>post(null,{...d.selected,acceptLowWalls:!!walls})'],
  ['import {MapCard} from "./map-card-library"', "import {MapPreview,layoutName} from '@/personal/Maps'\nimport {DraftData} from '@/personal/DraftPreview'\nimport {scenarioName} from '@/personal/CardFace'\nimport type {Cards} from '@/personal/TableCards'"],
  ['{room,pinned,draft:d,','{table,room,pinned,draft:d,'],
  ['submit}:{room:string;', 'submit}:{table?:Cards;room:string;'],
  ['<MapCard seed={d.seedId}/>', '<MapPreview key={d.seedId+JSON.stringify(d.selected)} seed={d.seedId} seat={d.colour?.[side]} mission={table?.aiMissionCards?.[d.selected?.missions??""]} deployment={table?.aiDeployments?.[d.selected?.deployments??""]}/>']
])
stageScreen(change)
fs.writeFileSync(path.join(out,app,'personal/desk-style.ts'),'export default '+JSON.stringify(fs.readFileSync(path.join(here,'desk.css'),'utf8')+'\n'))
change('app/(tabs)/match.tsx',[
  ['import { LearningConsolePanel } from "@/components/battlefield/learning-console-panel";',"import '@/personal/TableScreen'\nimport '@/personal/BattleTools'\nimport {MatchReview} from '@/personal/MatchReview'"],
  ['<View style={shortWeb && { flexDirection:', '<View testID="pd-heading" style={shortWeb && { flexDirection:'],
  ['<View style={styles.headerCopy}>','<View testID="pd-copy" style={styles.headerCopy}>'],
  ['{finished && <View style={styles.heroCard}', '</View>\n            {finished && <View style={styles.heroCard}'],
  ['{["agent_vs_agent", "agent_agent_development", "agent_agent_live_evidence"].includes(room.surfaceMode) && <AgentAgentMatchControl />}', '<View testID="pd-host">{["agent_vs_agent", "agent_agent_development", "agent_agent_live_evidence"].includes(room.surfaceMode) && <AgentAgentMatchControl />}'],
  ['&& <HostedOpponentOperationsPanel roomId={connection.roomId} />}','&& <HostedOpponentOperationsPanel roomId={connection.roomId} />}</View>'],
  [' | "learning";',';'],
  ['const [showLobby, setShowLobby]', 'useEffect(()=>{if(!connection.roomId&&surface==="room")setSurface("battle")},[connection.roomId,surface]);\n  const [showLobby, setShowLobby]'],
  [/            \{ key: "room", label: .*\n            \{ key: "learning", label: .*/, '            ...(connection.roomId?[{key:"room" as const,label:zh?"房间与规则":"Room & rules"}]:[]),'],
  [/        \{surface === "learning" && \([\s\S]*?\n        \)\}/,''],
  ['        {surface === "room" && (\n          <>','        {surface === "room" && connection.roomId && (\n          <>\n        <MatchReview key={connection.roomId} zh={zh}/>'],
  [/import \{ CompetitiveMapConfigurator \} from\s+"[^"]+";/,"import {MapBrowser} from '@/personal/Maps'"],
  ['const [surface, setSurface]', 'const viewport=useRef<ScrollView>(null);\n  const [surface, setSurface]'],
  ['onSelect={setSurface}', 'onSelect={value=>{setSurface(value);viewport.current?.scrollTo({y:0,animated:false})}}'],
  ['<ScrollView testID="battlefield-map-viewport"', '<ScrollView ref={viewport} testID="battlefield-map-viewport"'],
  ['&& <ProductMatchLobby onEntered', '&& <View style={surface==="battle"?undefined:{display:"none"}}><ProductMatchLobby onEntered'],
  ['}} />}\n        {connection.roomId && <Pressable', '}} /></View>}\n        {surface==="battle" && connection.roomId && <Pressable'],
  ['<CompetitiveMapConfigurator boundMapSeedId={boundMapSeedId} />','<MapBrowser key={boundMapSeedId??"lobby"} bound={boundMapSeedId} missionId={(battle as any)?.officialMissionRuntimeState?.missionRecordKey??(battle as any)?.mission?.recordKey} deploymentId={(battle as any)?.board?.deploymentId??(battle as any)?.board?.scenarioMapId??(battle as any)?.officialDeploymentGeometryBinding?.deploymentRecordKey}/>'],
  ['import { ProductRoomProviderPanel }',"import {RoomUsage} from '@/personal/controls'\nimport { ProductRoomProviderPanel }"],
  ['            {connection.roomId.startsWith(\'product-\') && capabilities.has(\'apply\') &&',
   '            <View testID="pd-provider">\n            {viewer.seatKey==="player1"&&capabilities.has("apply")&&<RoomUsage key={connection.roomId} roomId={connection.roomId} revision={projection.room?.stateRevision}/>}\n            {connection.roomId.startsWith(\'product-\') && capabilities.has(\'apply\') &&']
])
const lobby='components/battlefield/product-match-lobby'
change(lobby+'.tsx',[
  ['draftCards?:{maps:Record<string,string>}', 'draftCards?:{maps:Record<string,string>;missions:Record<string,string>;deployments:Record<string,string>}'],
  ["'双表赛 · 互看、锁选与任务部署选牌'", "'双表赛 · '+Object.keys(setup.draftCards.missions).length+' 张任务 · '+Object.keys(setup.draftCards.deployments).length+' 张部署 · 每表各选 2 张'"],
  ['{item.mission}',"{mode==='user_vs_agent'?'选择地图、任务与部署':item.draftCards?'双表赛自由选牌 / 单表固定配置':item.mission}"],
  ['{item.deployment} · {item.seedId}',"{mode==='user_vs_agent'?((item.minerals===500?3:6)+' 张地图 · '+Object.keys((item as any).aiMissions??{}).length+' 项任务'):(item.draftCards?'单表 · '+item.mission+' · ':'')+item.deployment+' · '+layoutName(item.seedId)}"],
  ['import {MapLibrary}',"import {layoutName} from '@/personal/Maps'\nimport {Account} from '@/personal/Account'\nimport {Preparation} from '@/personal/Preparation'\nimport {MapLibrary}"],
  ['const value = await response.json();',[
    'const value=await response.json().catch(()=>null);',
    '  if(response.status===429)throw Error("请求过于频繁，请稍后再试。"+(response.headers.get("Retry-After")||""));',
    '  if(response.status===401||response.status===403)throw Error("请重新登录。");',
    '  if(!value)throw Error(body?"未收到操作确认，请先核对房间状态。":"读取失败。");'].join('\n')],
  ['const { armyLists, saveArmy, catalogueSource } = useData();','const {library}=useData();'],
  ['const { ingestRoomUrl } = useLevel3ClientDomain();','const {ingestRoomUrl,tabRooms,returnToSeat}=useLevel3ClientDomain() as any;const tabs=tabRooms?.()||[];const here=React.useRef(true);'],
  [">('human_vs_human');",">(()=>(globalThis as any).__pdBoot?.mode==='user_vs_agent'?'user_vs_agent':'human_vs_human');"],
  [/  const \[own, setOwn\][\s\S]+?  const \[catalogue,/, '  const [catalogue,'],
  [/    let alive = true;[\s\S]+?return \(\) => \{ alive = false; \};/,[
    '    let alive=true;here.current=true;',
    '    const boot=(globalThis as any).__pdBoot;if(boot)delete (globalThis as any).__pdBoot;',
    '    const cached=boot&&performance.now()-boot.start<45000?(boot.consume?boot.consume():boot.catalogue):null;',
    "    Promise.resolve(cached).then(c=>c||product('/catalogue')).then(c=>{if(alive){setCatalogue(c);if(c.setups[0])selectSetup(c.setups.find((row:MatchSetup)=>row.id===boot?.setupId)||c.setups[0]);if(c.modes&&!c.modes.includes(mode))setMode(c.modes[0])}}).catch(e=>{if(alive)setError(e.message)});",
    "    product('/rooms').then(r=>{if(alive)setRooms(r.rooms)}).catch(()=>{if(alive)setError('未读取到房间列表，可使用邀请链接加入。')});",
    '    return ()=>{alive=false;here.current=false}'].join('\n')],
  ['await ingestRoomUrl(match.joinUrl)','await ingestRoomUrl(match.joinUrl,mode)'],
  ['const supportsLegacySetup = catalogue?.supportsLegacySetup !== false;', 'const supportsLegacySetup=!!catalogue&&catalogue.supportsLegacySetup!==false;'],
  [/  const expectedHash = [\s\S]+?  return <View style=\{s.shell\}/, "  function selectSetup(value?:MatchSetup){setSetupId(value?.id??'legacy-standard')}\n  return <View style={s.shell}"],
  ['    <Text style={s.eyebrow}>', '    <Account/>\n    <Text style={s.eyebrow}>'],
  ["    {(mode === 'human_vs_human'||!!setups.length)",[
    '    {!!tabs.length&&<View testID="tab-room-list" style={s.row}>{tabs.map((item:any)=><Pressable key={item.roomId} testID={"tab-return-"+item.roomId} disabled={busy} style={s.choice}',
    '      onPress={()=>void run(async()=>{const result=await returnToSeat(item.roomId,()=>here.current);if(result==="ok")onEntered?.();else if(result!=="cancelled")throw Error(result==="pending"?"请先完成当前操作。":"请重新核对本标签页席位。")})}>',
    '      <Text style={s.buttonText}>返回{item.mode==="user_vs_agent"?"人机":"人人"} · {item.roomId.slice(-6)}</Text></Pressable>)}</View>}',
    "    {(mode==='human_vs_human'||!!setups.length)"].join('\n')],
  [/    <\/View> : <>\s+<Text style=\{s.body\}>\{zh\?'AI 使用[\s\S]+?    <\/>\}/,
   '    </View> : picked&&library.ready?<><Pressable style={s.button} onPress={()=>router.push({pathname:"/army",params:{matchSetupId:picked.id}})}><Text style={s.buttonText}>进入军表编辑</Text></Pressable><Preparation setup={picked} key={picked.id+(library.user?.id??"guest")} enter={enter}/></>:null}']
],lobby+'.web.tsx')
change('../../scripts/build-public-expo/quick-lobby.html',[
  ["s.scale+' '+s.minerals+' · '+s.mission+'\\n'+s.deployment","s.scale+' '+s.minerals+' · 选择对战规模'"]
])
change('../../scripts/build-public-expo/assemble.cjs',[
  [/^  if\(!chunks\[lobby\].*launchWarmup.*$/m,`  assert([...main].some(i=>chunks[i].includes('id:"product-start-match"')&&chunks[i].includes('__pdLoadCode?.("pages")')),'Verify direct launch warmup');`],
  [/^  edit\(lobby,'M\(data\);if\(data\.setups\.some'.*$/m,'  // Early setup selection is handled by product-match-lobby.web.tsx']
])
const folder=path.join(out,'scripts/build-public-expo')
fs.writeFileSync(path.join(folder,'assemble.cjs'),staticClone.install(folder))
const manifest=JSON.parse(fs.readFileSync(path.join(folder,'web.json')))
// The Web app exposes replay within a verified room. No study console module is bundled.
delete manifest['learning-product-panel']
const board='authoritative-battle-workspace'
assert.equal(manifest[board].output,'62f5e9678e78fd8fa9518fb8367fb0d4a3dde3a79c0982e8048ead3e0f4cb95a')
const verbs=[
 ['resolve_current_product_mission_marker_activation','激活空投任务点','Activate supply drop','由裁判按本轮规则确定任务点。'],
 ['perform_mission_gather_action','采集资源','Gather resources','用采集替代标准行动，获得 1 VP。'],
 ['perform_mission_sabotage_action','调整破坏等级','Sabotage','将所选任务点的等级提高或降低一级。'],
 ['claim_artefact_hunt_marker','拾取神器','Claim artefact','将任务点交给所选单位携带。'],
 ['finish_artefact_hunt_claims','结束拾取','Finish claims','结束本次拾取机会。'],
 ['place_artefact_hunt_marker','放置掉落的神器','Place dropped artefact','在规则允许的位置放置该任务点。']
]
const guide=verbs.map(([key,title,en,why])=>'+      '+key+': { title: ["'+title+'", "'+en+'"], why: ["'+why+'", "'+en+'"] },').join('\n')
change('../../scripts/build-public-expo/web/'+board+'.patch',[
  ['       resolve_mission_start_of_round: {',guide+'\n       resolve_mission_start_of_round: {']
])
manifest[board].output='b3beb47d25b5147999771c13205d05705b17703152266880e469c05898346f6d'
const spec=path.join(here,'lobby.json')
if(fs.existsSync(spec)){
  manifest['product-match-lobby']=JSON.parse(fs.readFileSync(spec))
  fs.writeFileSync(path.join(folder,'web.json'),JSON.stringify(manifest,null,2))
  fs.writeFileSync(path.join(folder,'web/product-match-lobby.patch'),'--- a/lobby\n+++ b/lobby\n@@ -1,1 +1,1 @@\n '+manifest['product-match-lobby'].firstLine+'\n')
}
// Retain the original Metro factory validation before applying the table controls.
fs.copyFileSync(path.join(here,'web-screen.cjs'),path.join(folder,'web-screen.cjs'))
fs.copyFileSync(path.join(here,'web-table.cjs'),path.join(folder,'web-table.cjs'))
for(const file of ['web-conditions.cjs','reaction-pass.cjs'])
  fs.copyFileSync(path.join(here,file),path.join(folder,file))
fs.copyFileSync(path.join(here,'web-autoplay.cjs'),path.join(folder,'web-autoplay.cjs'))
for(const file of ['apply-web.cjs','companion-entry.cjs']){
  const f='scripts/build-public-expo/'+file
  fs.writeFileSync(path.join(out,f),git('show',live+':'+f))
}
change('../../scripts/build-public-expo/apply-web.cjs',[
  ['const updated = applyDiff(formatted, edits);','let updated = applyDiff(formatted, edits);'],
  ['assert.equal(sha(updated), spec.output, name);',"assert.equal(sha(updated), spec.output, name);\n    updated=require('./web-table.cjs')(name,updated);"],
  ['normalized:spec.output','normalized:sha(updated)']
])
change('../../scripts/build-public-expo/companion-entry.cjs',[
  ['return {dock,panel,dependencies};',[
    "edit(panel,'Ue.configured?0===Ue.remainingDispatches','Ue.configured?Ue.accountGrant?\"已关联账号 DeepSeek · 每次发送或继续前确认项目付费\":0===Ue.remainingDispatches');",
    'return {dock,panel,dependencies};'].join('\n')]
])
console.log(out)
