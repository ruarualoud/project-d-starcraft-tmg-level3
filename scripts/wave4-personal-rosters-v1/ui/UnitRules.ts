import data from './unit-book.json'
import {upgrades} from './UpgradeZh'
import {translated,abilityZh} from './AbilityZh'

export function printed(piece:any){
  const c=(data as Record<string,any>)[piece?.officialUnitRecordKey]
  if(!c||c.hash!==piece.sourceRecordHash||c.payload!==piece.officialPayloadHash)return
  const size=piece.compositionKind==='large'?'costL':'costS'
  const names:string[]=piece.selectedUpgradeNames??[]
  const removed=new Set((piece.selectedUpgrades??[]).map((r:any)=>r.replacementTargetName?.toLowerCase()).filter(Boolean))
  const paid=names.map(name=>c.upgrades.find((u:any)=>u.name===name)??{name,description:'此升级没有匹配的说明。'})
  const fixed=c.upgrades.filter((u:any)=>u[size]===0&&!names.includes(u.name)&&!removed.has(u.name.toLowerCase()))
  const equipped=new Set((piece.equipment??[]).map((e:any)=>e.equipmentName?.toLowerCase()))
  const weapons=fixed.filter((a:any)=>a.weapon)
  const carries=(a:any)=>equipped.has(a.name.toLowerCase())
  return {...c,paid,skills:fixed.filter((a:any)=>!a.weapon),
    weapons:weapons.filter(carries),reference:weapons.filter((a:any)=>!carries(a))}
}

export function startKey(menu:any,state:any,room:any,seat:string){
  if(!room?.roomId?.startsWith('product-wave4-pvp-')||!seat||menu?.roomId!==room.roomId||menu.sideKey!==seat||
    menu.stateRevision!==room.stateRevision||menu.terminal||menu.finiteActions?.length!==1||menu.parameterDomains?.length!==0||
    state.phase!=='start_of_round'||state.stage!=='mission_start_of_round')return
  const {action,actionKey,disabled}=menu.finiteActions[0]
  const src=action?.sourceAction,r=src?.payload?.resolution
  if(disabled||action?.actionType!=='resolve_mission_start_of_round'||action.sideKey!==seat||src?.actionType!==action.actionType||
    src.sideKey!==seat||r?.round!==state.round||!Array.isArray(r.effects)||
    r.effects.some((v:any)=>v.kind!=='activate_specific_marker'||v.chanceReveal!=null))return
  return actionKey
}

// Localized player aids. Original structured descriptions remain available alongside translations.
export const labels:Record<string,string>={
  ...Object.fromEntries(Object.entries(abilityZh).map(([name,[zh]])=>[name,zh])),
  ...Object.fromEntries(Object.entries(upgrades).map(([name,[zh]])=>[name,zh])),
  Commander:'指挥官','Freedom Fighters':'自由战士',Orders:'命令','Commando Rifle':'突击步枪','C-14 Rifle':'C-14 步枪','“Justice” Revolver':'「正义」左轮手枪',Bayonet:'刺刀',
  'Shield Overcharge':'护盾过载','Improved Barrier':'强化屏障','Fury Unyielding':'不屈之怒','For the Ancients':'为了先祖',
  'Left Phase Disruptor':'左侧相位干扰炮','Right Phase Disruptor':'右侧相位干扰炮',
  'Left Photon Disruptor':'左侧光子干扰炮','Right Photon Disruptor':'右侧光子干扰炮',
  'Highlord of the Tal\'darim':'塔达林高阶领主',Sacrifice:'牺牲','Wrath of the Highlord':'高阶领主之怒','Destruction Wave':'毁灭波','Empower Me':'力量强化',
  Squadron:'小队','Devastating Charge':'毁灭冲锋','Path of Shadows':'暗影之路','Fury of the Nerazim':'奈拉齐姆之怒',Blink:'闪现',
  'My Life for Aiur':'为了艾尔','Leg Enhancements':'腿部强化',Charge:'冲锋','Zealous Round':'狂热回合','We Stand as One':'团结一心',
  'Resonating Glaives':'共振之刃',Guidance:'制导','Combat Shield':'战斗盾牌',Stimpack:'兴奋剂',Structure:'建筑','Warp Conduit':'折跃通道',
  'Bloodshard Monument':'血晶纪念碑',Overwatch:'警戒',Indomitable:'不屈'
}
const help:Record<string,string>={
  Commander:'控制或争夺任务点、完成目标、做脱离检定时，本单位的人口按 +1 计算。',
  'Freedom Fighters':'争夺任务点和完成目标时，8″ 范围内所有友方单位的人口最低为 1。',
  Orders:'可重复。选择 8″ 内另一友方生物单位，支付指挥点并选一项。\n1 点 · 该单位首先使用的武器获得暴击（2）。\n1 点 · 该单位本轮剩余时间忽略脱离惩罚。\n2 点 · 移除该单位的激活标记。',
  'Shield Overcharge':'本单位掷护甲骰前，若有护盾状态，本次检定获得坚韧（2）。',
  'Improved Barrier':'成为攻击目标时，若本单位有护盾状态，本次攻击的武器伤害最高视为 1。',
  'Fury Unyielding':'本单位与敌方目标都在同一任务点 3″ 内时，本单位的远程武器获得暴击（1）。',
  'For the Ancients':'远程攻击距离超过 8″ 的单位时，本次攻击的武器获得精准（1）。',
  Indomitable:'交战时仍可与未交战的敌方单位互相选为目标。两种情况下防守方均可闪避。',
  'Highlord of the Tal\'darim':'累加所有友军损失的人口。达到 2 时额外投 3 枚冲击骰，达到 4 时武器获得 INSTANT，达到 6 时技能获得强化。',
  Sacrifice:'受到伤害时，可令 8″ 内另一友方生物单位承受 2 点伤害，自身减伤 2 点，强化时减伤 3 点。',
  'Wrath of the Highlord':'令 8″ 内另一友方生物单位承受 2 点伤害，本单位奔跑 4″，强化时奔跑 6″。',
  'Destruction Wave':'令 8″ 内另一友方生物单位承受 2 点伤害，再令本单位 8″ 内一支敌军承受 4 次命中，每次 1 伤。强化时改为 6 次。',
  'Empower Me':'令 8″ 内另一友方生物单位承受 2 点伤害，本单位灾厄之刃攻击次数 +4，强化时 +6。',
  'Path of Shadows':'获得隐藏状态，持续到本单位执行另一项行动。',
  'Fury of the Nerazim':'攻击本阶段已经激活过的敌方单位时，粒子干扰炮在本次攻击中获得 INSTANT。',
  Blink:'放置（6）。放置后的模型不能位于任何敌方单位的交战范围内。',
  'My Life for Aiur':'结算冲击时，每个符合条件的模型额外产生 1 枚冲击骰。',
  'Leg Enhancements':'移动 2″，不计入行动次数上限。',
  Charge:'决定冲锋距离时投 2D6，取较高的点数加到速度上。',
  'Zealous Round':'尚未激活时受到伤害，可翻转激活标记，视为本阶段已激活，以减少 2 点总伤害。',
  'We Stand as One':'近战攻击时，若目标正与至少一支其他友军交战，本单位近战武器获得精准（2）。',
  'Resonating Glaives':'刃炮攻击次数 +1。',Guidance:'刃炮获得反闪避（2）。',
  Structure:'不能激活或行动，人口视为 0，不能控制或争夺任务点。除非另有说明，不能成为技能目标。',
  'Warp Conduit':'每轮一次，可将此塔底座作为入场边，从预备队部署一个地面单位。随后结束激活。',
  'Bloodshard Monument':'8″ 内一个单位当前人口减少时，将一张非独有、已横置的战术卡恢复就绪。',
  Overwatch:'敌人在 8″ 内结束激活时，立即对其进行远程攻击。'
}
export function timing(a:any){
  return [a.phase,a.activation].filter(Boolean).join(' · ').replace(/\s+/g,' ').replace('Any Phase','任意阶段').replace('Movement Phase','移动阶段').replace('Assault Phase','突击阶段').replace('Combat Phase','战斗阶段').replace('<Active>','主动').replace('<Passive>','被动').replace('<Reaction>','反应').replace(/Command Points?/g,'指挥点').replace('Psionic Energy','灵能').replace('Biomass','生物质')
}
export function effect(a:any){
  const d=a.description||''
  if(!a.weapon){
    const hit=d.match(/successful Charge, resolve the IMPACT \((\d+)\) (\d\+) effect/)
    if(hit)return '成功冲锋后立即结算冲击（'+hit[1]+'）'+hit[2]+'。'
    if(a.name==='Shield Overcharge'&&d.includes('first Armour Roll each Round'))return '每轮首次护甲检定获得坚韧（2）。'
    if(a.name==='Stimpack'){
      const weapon=d.includes('Quad K12')?'四联装 K12':d.includes('C-14')?'C-14 步枪':'炼狱喷火器'
      return '承受 2 点非致命伤害，速度 +3。'+weapon+' 和所有近战武器获得精准（'+(d.includes('PRECISION (2)')?2:3)+'）。'
    }
    return upgrades[a.name]?.[1]??help[a.name]??translated(a.name,d)??d
  }
  const w=a.weapon
  const tags=(s:string)=>s.replace(/Armoured/ig,'重甲').replace(/Light/ig,'轻甲').replace(/Ground/ig,'地面').replace(/All/ig,'全部').replace(/Air/ig,'空中')
  const result=['射程 '+(w.range==='E'?'近战':w.range+'″')+' · '+tags(w.target)+' · 攻击 '+w.roa+' · 命中 '+w.hit+' · 伤害 '+w.dmg]
  if(w.surge&&w.surge!=='-')result.push('激涌 · '+tags(w.surge))
  // The normalized keywords field can omit e.g. BULKY. Preserve the full public behavior line.
  const extra=d.split('\n').filter((s:string)=>s.trim()&&!/^(RANGE:|SURGE:)/i.test(s)).join(', ')||w.keywords||''
  for(const line of extra.split(/,\s*/)){
    if(!line||line==='-')continue
    const n=line.match(/\((\d+)\)/)?.[1]
    const hint=line.startsWith('PIERCE ')?'穿透 · 对'+tags(line.split(' ')[1])+'目标的伤害视为 '+n:
      line.startsWith('BURST FIRE')?'连射 · '+line.split(' ')[2]+' 内攻击次数 +'+n:
      line.startsWith('ANTI-EVADE')?'反闪避 · 目标闪避骰 −'+n:
      line.startsWith('LONG RANGE')?'远射 · 可延长到标注距离，超过通常射程命中 −1':
      line.startsWith('CRITICAL HIT')?'暴击 · 将 '+n+' 枚护甲骰直接移入伤害池':
      line.startsWith('CONCENTRATED FIRE')?'集中火力 · 最多移除 '+n+' 个模型':
      line.startsWith('LOCKED IN')?'锁定 · 目标本轮未移动时攻击次数 +'+n:
      ({BULKY:'笨重 · 交战中不能使用',PINPOINT:'精确瞄准 · 可射击交战中的敌人，仍须满足射程、视线和目标限制',SIDEARM:'副武器 · 可在常规武器之外单独使用','INDIRECT FIRE':'间接射击 · 可选择不可见目标，对方可闪避',SPECIALIST:'专家武器 · 按携带模型结算',INSTANT:'瞬发'} as Record<string,string>)[line]
    result.push(hint?hint+' 〔'+line+'〕':line)
  }
  return result.join('\n')
}
