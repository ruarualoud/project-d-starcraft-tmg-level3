const assert=require('node:assert/strict')
const onlyReactionPass=require('./reaction-pass.cjs')
const fs=require('node:fs'),path=require('node:path')

// Use the translation from the actual command card and printed row.
function catalogue(folder){
 const read=name=>fs.readFileSync(path.join(folder,name),'utf8')
 const cards=Object.fromEntries([...read('command-zh.ts').matchAll(/^  (\w+): (\[.*\]),?$/gm)]
   .map(([,id,row])=>[id,JSON.parse(row)]))
 const names={}
 function put(en,zh){
   if(zh&&/[\u3400-\u9fff]/.test(zh))names[en.toLowerCase().trim().replace(/[\s-]+/g,'_')]=zh
 }
 for(const [id,i,en] of Object.values(JSON.parse(read('skill-book.json')))){
   if(!id.startsWith('tactical_cards:'))continue
   const text=cards[id.slice(15)]?.[i+1]
   if(text?.includes('：'))put(en,text.split('：')[0])
 }
 for(const line of read('AbilityZh.ts').split('\x60')[1].split('\n')){
   const [en,zh]=line.split('|')
   put(en,zh)
 }
 for(const [,en,zh] of read('UpgradeZh.ts').matchAll(/^\s*"([^"]+)":\s*\["([^"]+)"/gm))put(en,zh)
 assert.equal(names.advanced_training,'高级训练')
 assert.equal(names.poisonous_essence,'毒性精华')
 const scenarios=read('CardFace.tsx').split('const deploymentNames:')[1].split('export const scenarioName')[0]
 for(const [,a,b,zh] of scenarios.matchAll(/(?:'([^']+)'|([A-Z_]+)):\s*'([^']+)'/g))put(a||b,zh)
 assert.equal(names.hold_position,'坚守阵地')
 assert.equal(names.one_bridge_too_close,'近桥交锋')
 return names
}

// Keep the rules names in the room and the workbench. Localize only at render.
function statusChinese(catalogueNames={}){
 const names={
  ...catalogueNames,
  pinned:'压制',regenerate:'再生',regeneration:'再生',shield_regen:'护盾恢复',custom:'自定义状态',
  disengaged_limited:'脱离后行动受限',tactical_mass_disengage:'战术集体脱离',
  hidden:'隐藏',shielded:'护盾',burrowed:'潜地',infestation:'感染',infested:'已感染',
  siege_mode:'攻城模式',stationary:'静止',engaged:'交战',stunned:'眩晕',activated:'已激活',
  blinded:'致盲',flying:'飞行',immobilized:'无法移动',exhausted:'已横置',ready:'就绪',
  stimpack:'兴奋剂',super_stimpack:'超级兴奋剂',on_creep:'菌毯上',structure:'建筑',
  cloaked:'隐形',detected:'已被侦测',slowed:'减速',poisoned:'中毒',plague:'瘟疫',
  one_with_the_shadows:'融入暗影',tactical_stealth_suit:'战术隐身服',
  poisonous_essence:'毒性精华',mark_for_death:'死亡标记',sentenced_to_death:'死刑宣判',
  target_lock:'目标锁定',empower_me:'力量强化',advanced_training:'高级训练',
  ancestral_wisdom:'先祖智慧',coordinated_strike:'协同打击',guardian_shield:'守护之盾',
  force_field:'力场',feedback:'反馈',optical_flare:'致盲闪光',corrode:'腐蚀',
  broodmother_army_buff:'虫母增益',broodmother:'虫母',frenzy:'狂暴',poison:'毒素',
  evasive:'闪避',evade_eligibility:'可闪避',precision:'精准',critical_hit:'暴击',
  tough:'坚韧',impact:'冲击',indomitable:'不屈',overwatch:'警戒',surge:'激涌',
  range:'射程',speed:'速度',armour:'护甲',armor:'护甲',evade:'闪避',hit:'命中',
  roa:'攻击次数',rate_of_attack:'攻击次数',attacks:'攻击次数',damage:'伤害',
  range_buff:'射程增益',speed_buff:'速度增益',speed_debuff:'速度减益',
  armour_debuff:'护甲减益',modifier:'修正',effect:'效果',status:'状态',buff:'增益',debuff:'减益',
  speed_modifier:'速度修正',weapon_characteristic_buff:'武器属性增益',
  weapon_keyword:'武器关键词',resource_cost_discount:'费用减免',detection_aura:'侦测光环',
  hidden_after_action:'行动后隐藏',this_payment:'本次支付',immediate:'立即结算',
  hidden_until_action:'下次行动前隐藏',marked_target_first_weapon:'首件武器标记加成',
  targeted_melee_critical:'近战暴击加成',raven_anti_armour_missile:'反装甲导弹',
  damage_inflicted_weapon_hit_debuff:'武器命中减益',impact_hit_modifier:'冲击命中修正',
  farsight_evade_eligibility:'远视闪避',ranged_attack_hit_debuff:'远程命中减益',
  marker_speed_debuff:'标记速度减益',charge_speed_debuff:'冲锋速度减益',
  activation_end:'激活结束',phase_end:'阶段结束',turn_end:'回合结束',round_end:'本轮结束',
  end_of_phase:'本阶段结束',end_of_activation:'本次激活结束',end_of_round:'本轮结束',
  end_of_assault_phase:'突击阶段结束',end_of_movement_phase:'移动阶段结束',
  cleanup_and_refresh:'本轮清理与刷新时',action_performed:'下次执行行动时',
  this_attack:'本次攻击',this_roll:'本次掷骰',this_activation:'本次激活',this_phase:'本阶段',
  this_damage_allocation:'本次分配伤害',first_weapon_keyword:'首把武器',permanent:'永久',
  movement:'移动阶段',assault:'突击阶段',combat:'战斗阶段',cleanup:'清理阶段',
  start_of_round:'回合开始',setup:'准备阶段',end_of_round_phase:'本轮结束',any:'任意阶段',
  player1:'玩家一',player2:'玩家二',protoss:'星灵',zerg:'异虫',terran:'人类',
  exact:'已核实',partial:'部分可用',unknown:'未知',blocked:'不可用',not_loaded:'未加载',
  unavailable:'暂不可用',quarantined:'已隔离',current_native_runtime:'当前裁判版本',
  room_rule_binding_is_unknown_or_mixed:'房间规则版本待核对',
  room_pinned_rules_display_artifact_missing:'缺少本局规则资料',
  rules_artifact_is_exact_but_viewer_has_no_legal_space_capability:'规则已核实，当前席位没有可查行动',
  exact_historical_room_rules_retained_read_only:'本局使用历史规则，只读',
  current_room_rules_exact_but_some_context_has_no_explicit_legal_space_lineage:'本局规则已核实，部分条目未关联行动',
  exact_current_room_rules_and_legal_space_lineage:'本局规则与行动已核实',
  mission_not_projected:'尚无任务信息',deployment_not_projected:'尚无部署信息'
 }
 const key=s=>s.toLowerCase().trim().replace(/[\s-]+/g,'_')
 function label(text){
  if(!text)return ''
  const s=String(text).trim(),id=key(s)
  if(Object.hasOwn(names,id))return names[id]
  const hit=/^(debuff|buff)[ _]+(.+?)(?:\s*\(([+-]?\d+)\))?$/i.exec(s)
  if(hit&&Object.hasOwn(names,key(hit[2]))){
    const suffix=hit[1].toLowerCase()==='buff'?'增益':'减益'
    return names[key(hit[2])]+suffix+(hit[3]?'（'+hit[3]+'）':'')
  }
  return s
 }
 function details(row){
  const items=String(row.detail||'').split(' · ').flatMap(part=>{
    if(!part||/^(?:status|effect|buff|debuff)$/i.test(part))return []
    const source=part.startsWith('来源 ')
    return [source?'来源 '+label(part.slice(3)):label(part)]
  })
  return {...row,name:label(row.name),duration:label(row.duration),detail:[...new Set(items)].join(' · ')}
 }
 function effects(map){
  return new Map([...map].map(([id,rows])=>[id,rows.map(details)]))
 }
 // Public unit names distinguish deployments. Keep the original roster
 // number for multiple copies and do not infer undisclosed reserve names.
 const unitNames={
  adept:'使徒',alarak:'阿拉纳克',artanis:'阿塔尼斯',auto_turret:'自动炮塔',bile_launcher:'胆汁发射器',
  'corpser_(roach)':'腐尸蟑螂',defiler:'蝎虫',firebat:'火蝠',goliath:'歌利亚',high_templar:'高阶圣堂武士',
  holo_decoy:'全息诱饵',hydralisk:'刺蛇',immortal:'不朽者',infested_goliath:'受感染的歌利亚',
  infested_marine:'受感染的陆战队员',infested_missile_turret:'受感染的导弹塔',infested_siege_tank:'受感染的攻城坦克',
  infested_trooper:'受感染的士兵',jim_raynor:'吉姆·雷诺',kerrigan:'凯瑞甘',
  'kerrigan_swarm_raptor_(zergling)':'凯瑞甘虫群跳虫',marauder:'劫掠者',marine:'陆战队员',medic:'医疗兵',
  'nerazim_watchers_(adept)':'奈拉齐姆守望者',nova_assault_mode:'诺娃（突击模式）',nova_stealth_mode:'诺娃（隐形模式）',
  omega_worm:'欧米伽虫',phasing_scarab:'相位甲虫',point_defense_drone:'定点防御无人机',
  'praetor_guard_(zealot)':'执行官卫队',pylon:'水晶塔',queen:'虫后','raptor_(zergling)':'猛禽跳虫',
  ravager:'破坏者',raven:'铁鸦',"raynor's_raider_(marine)":'雷诺突击队',reaver:'金甲虫',roach:'蟑螂',
  roachling:'小蟑螂',sabotage_drone:'破坏无人机',scarab:'甲虫',sentry:'哨兵',siege_tank:'攻城坦克',
  'slayer_(stalker)':'杀戮者',solarite_scarab:'太阳能甲虫','spec_ops_marauder_(marauder)':'特战劫掠者',
  stalker:'追猎者',stukov:'斯托科夫','swarmling_(zergling)':'群聚跳虫',"tal'darim_pylon":'塔达林水晶塔',
  tassadar:'塔萨达尔','twilight_templar_(high_templar)':'暮光圣堂武士','vile_(roach)':'恶毒蟑螂',
  'vileling_(zergling)':'恶毒跳虫',zagara:'扎加拉',zealot:'狂热者',zeratul:'泽拉图',zergling:'跳虫'
 }
 const unitName=name=>name&&unitNames[key(name)]||name
 function group(ids,units){
  if(!ids?.length)return '—'
  const rows=new Map()
  for(const id of ids){
   const item=units?.find(v=>v.id===id)
   const match=/^(player[12])-unit-(\d+)$/.exec(id)
   const side=label(item?.sideKey||match?.[1])||'其他'
   const name=item?.name!==id&&unitName(item?.name)||(/:auto_turret$/.test(id)?'自动炮塔':/:tal_darim_pylon:/.test(id)?'塔达林水晶塔':'')
   if(!rows.has(side))rows.set(side,[])
   rows.get(side).push((match?'#'+match[2]+' ':'')+(name||'单位'))
  }
  return [...rows].map(([s,units])=>s+'　'+units.join('、')).join('\n')
 }
 return {label,effects,group,unitName}
}

// The visible list may be filtered by a previously selected card. Use the
// unfiltered signed menu, bind it to this viewer and cancel on any change.
function useReactionPass(React,menu,room,seat,ready,submit){
 const domainId=ready&&menu?.stateHash===room?.stateHash&&onlyReactionPass(menu,room.roomId,room.stateRevision,seat)
 const key=domainId&&[room.roomId,seat,room.stateRevision,menu.legalSpaceHash,domainId].join('/')
 const sent=React.useRef(''),latest=React.useRef(null)
 React.useEffect(()=>{latest.current=submit})
 React.useEffect(()=>{
  if(!key||sent.current===key)return
  const timer=setTimeout(()=>{
   if(document.visibilityState!=='visible'||!navigator.onLine||sent.current===key)return
   sent.current=key
   latest.current(domainId)
  },320)
  return ()=>clearTimeout(timer)
 },[key,domainId])
}

function applyConditions(name,one){
 if(!['authoritative-battle-workspace','battle-workbench-read-panels'].includes(name))return
 const strict='  "use strict";'
 const workspace=name==='authoritative-battle-workspace'
 const names=catalogue(path.resolve(__dirname,'../../apps/starcraft-tmg-expo/personal'))
 one(strict,[strict,'const statusZh=('+statusChinese.toString()+')('+JSON.stringify(names)+');',
   workspace?onlyReactionPass.toString()+'\n'+useReactionPass.toString():''].join('\n'))
 if(workspace){
   one('Ln = (0, g.usePieceEffects)(tn, Xi),',
     'rawEffects = (0, g.usePieceEffects)(tn, Xi), Ln=_.useMemo(()=>n?statusZh.effects(rawEffects):rawEffects,[n,rawEffects]),')
   one('liveUnit: Hl,','liveUnit: Hl, visibleEffects: Ln, effectRevision: Ui.stateRevision,')
   const head='const Hs = async e => {'
   one(head,[
    'useReactionPass(_,Ee.legalSpace,Gi.room,pn.seatKey,Boolean(Yi && Vn && !na && !xa && !jt && !Qn && !ta && !Et && !quick &&',
    ' !Ee.pendingPreview && Cn && Dn && "referee"!==di && De.visible && De.online && "ready"===Ee.phase &&',
    ' (!Wn?.openReaction || Wn.openReaction.sideKey===pn.seatKey)),',
    ' id=>Ks({type:"preview_parameterized",domainId:id,parameters:{}},false,true));',head
   ].join('\n'))
   // Keep the alternate reaction visible even if a different tactical card was selected.
   one('ra && (!In || e.actionType?.startsWith("pass_")','ra && (!In || e.actionType==="resolve_reaction_family_ability" || e.actionType?.startsWith("pass_")')
 }else{
   const both='[...(M.statuses ?? []), ...(I?.statuses ?? [])]'
   one('const u = (0, t.c)(371),','const currentEffects=e.effectRevision===e.snapshot?.stateRevision?e.visibleEffects:null;const u = (0, t.c)(371),')
   one(both,both+'.map(s=>H?statusZh.label(s):s).concat(currentEffects?.get(M.id)?.map(v=>v.name)??[])')
   const local=(key,zh,flag='H')=>one(key,flag+'?'+zh+':'+key)
   one('[M.faction, M.unitType,','[H?statusZh.label(M.faction):M.faction, M.unitType,')
   one('I.id, null == I.remainingWounds','H?"第 "+(M.models.indexOf(I)+1)+" 个模型":I.id, null == I.remainingWounds')
   for(const key of ['M.inspectionCoverage','xe','f.coverage']){
    one('status: '+key,'status: '+(key==='f.coverage'?'c':'H')+'?statusZh.label('+key+'):'+key)
   }
   local('["Viewer-scoped authoritative projection \\xb7 r", G, " \\xb7 client mutation disabled"]',
     '["本席可见 · 裁判记录第 ",G," 步 · 只读"]')
   local('["Round ", we, " \\xb7 ", Ie, " \\xb7 active ", Re]',
     '["第 ",we," 轮 · ",statusZh.label(Ie)," · 当前行动方 ",statusZh.label(Re)]')
   one('Se.map(w)','Se.map(row=>w(row,H))')
   one('function w(e) {','function w(e,zh) {')
   local('[e.playerName, ": ", e.score]','[statusZh.label(e.playerName),"　",e.score," 分"]','zh')
   local('"Scenario"','"任务与部署"')
   one('children: Me\n','children: H?"任务 · "+statusZh.label(Me):Me\n')
   one('children: We\n','children: H?"部署 · "+statusZh.label(We):We\n')
   local('[Ue, " \\xd7 ", De, " in \\xb7 ", Be, " terrain \\xb7 ", Ee, " markers"]',
     '[Ue," × ",De," 英寸 · 地形 ",Be," · 标记 ",Ee]')
   for(const [id,en,zh] of [['qe','Battlefield','在场'],['Qe','Reserve','预备队'],['Je','Undeployed','未部署'],['Ye','Destroyed','已离场']]){
    local('["'+en+': ", '+id+']','["'+zh+'　",statusZh.group(pe.'+en.toLowerCase()+',F.units)]')
   }
   local('[f.coverageReason, " \\xb7 ", k]','[statusZh.label(f.coverageReason)," · ",statusZh.label(k)]','c')
   local('"Server-owned forecast and exact room-pinned rules \\xb7 no client scoring calculation or compatibility fallback"',
     '"计分和预测以裁判及本局锁定的规则为准。"')
 }
}
module.exports={applyConditions,statusChinese,useReactionPass,catalogue}
