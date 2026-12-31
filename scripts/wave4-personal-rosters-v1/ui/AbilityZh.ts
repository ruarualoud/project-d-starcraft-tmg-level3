// Player aids for the remaining unit rows in the frozen catalogue. Preserve variant values.
const rows = `Phase Prism|相位棱镜|阿塔尼斯从预备队部署时，可从另一支友军放置（0）。该友军返回预备队，阿塔尼斯结束激活。
Hierarch’s Stand|大主教的坚守|8″ 内另一支友军被指定为射击目标且本单位也是合法目标时，改由本单位承受攻击，可进行闪避。持续至当前激活结束。
Lightning Dash|闪电突进|成功冲锋后可对另一敌军再冲锋一次，忽略交战限制。毁灭冲锋不会再次触发。
Timed Life|限时存在|本轮结束时移除本单位。
Biological Structure|生物建筑|不能潜地或返回预备队，免疫冲击。
Source of Creep|菌毯源|6″ 内双方虫族地面单位均视为在菌毯上。
Detection|侦测|距离本单位 {范围}″ 内的敌军失去隐藏状态。
Bombard|轰击|在 24″ 内放胆汁炸弹标记。本轮以该武器射击时可忽略通常射程，改选标记 3″ 内的敌军，忽略视线与隐藏。攻击结算完移除标记，移除前与其底座相接放一个菌毯瘤。炸弹标记具有位移。
Burrow|潜地|未交战时获得或移除潜地状态。
Roachling Infestation|幼蟑感染|每局一次，召唤幼蟑。
Regeneration|再生|激活时若处于潜地状态，治疗（2）。
Consume|吞噬|结算消耗生物质的特殊能力时，可从 4″ 内一支友军移除一个模型，为该能力支付 1 生物质。
Gestate Dark Swarm|孕育黑暗虫群|在 4″ 内视线可及的空位放置黑暗虫群标记，该标记具有位移。
Dark Swarm|黑暗虫群|可重复。友方黑暗虫群标记 4″ 内的友军成为攻击目标时，若本单位也在同一标记 4″ 内，目标可闪避这次攻击。体型 1 的目标此次闪避 +1。
Fire it Up|火力全开|用地狱烈焰喷射器射击时，可让 1 个模型用喷火模板代替通常攻击次数。当前人口为 2 时最多选 2 个模型。
Target Lock|目标锁定|选 12″ 内一支敌军。友方歌利亚用自动炮攻击它时，该武器对轻甲和重甲获得激涌，激涌骰为 D3+1。
Our Minds as One|心灵合一|当前人口为 2 时，本单位每轮首次特殊能力的灵能消耗减 1，最低 0。灵能风暴掷骰 +1。
Feedback|反馈|选 8″ 内一支敌方机械或灵能单位。至本轮结束，它每次结算主动或反应技能后受到 3 点非致命伤害，战术牌和阵营牌赋予的技能除外。
Lethal Hologram|致命幻象|友军以本单位 4″ 内敌军为目标时，所有武器获得精准（1）。
Decoy|诱饵|始终不交战，不能使敌方进入交战，也不能冲锋。除非另有说明，不能成为技能目标。不能控制或争夺任务点。
Surprise!|突袭现身|轮末可将友方隐身或突击模式的诺娃放到与本单位保持队形的位置。
Lunge|突进|10″ 内另一友军遭射击后，若本单位未交战，可在攻击结算完毕后径直向攻击者执行移动。
Live for the Swarm!|为虫群而生|攻击受感染或处于任一菌毯源、菌毯瘤 6″ 内的敌军时，感染型 C-14 步枪和所有近战攻击获得精准（2）。
Detonation|引爆|本单位有模型即将被摧毁时，每个将被摧毁的模型使 2″ 内每支敌军受到命中 1（{伤害}）。
Infestation|感染|已感染敌军人口降至 0 或被摧毁时，可感染其 8″ 内另一支敌军。此效果视为减益。
Ocular Overwatch|对空监视|敌方飞行单位在 14″ 内结束激活时，立即向其射击。
Large|巨型|领队不能穿过宽度不足 3″ 的间隙。移动时若领队路径穿过，或任一模型停在体型 0 或 1 的不可通行地形上，立即移除该地形，标记除外。
Heavy Plating|重型装甲|未处于攻城模式时，护甲检定获得坚韧（1）。
Point Blank|近距离限制|攻城模式下不能以正在与本单位交战的敌军为目标。
Aftershock Rounds|余震弹|攻城模式下，伤害等于当前目标的体型，最低 1。
Spread Infestation|传播感染|使 8″ 内一支敌军获得感染状态。此效果视为减益。
Crushing Grip|粉碎之握|选 12″ 内一支敌军，将其视为本阶段已激活并放置激活标记。
Mutating Carapace|突变甲壳|选 18″ 内一支敌军。本单位可对它的所有攻击闪避，闪避掷骰 +2。
Leaping Strike|跳跃突袭|未交战时，放置（6）。
Raptor Strain|猛禽变种|可穿过体型 4 或以下的不可通行地形，改变高度无需出入口。
Leap|跳跃|确定冲锋距离时加 2。
Adrenal Overload|肾上腺过载|全部冲击命中骰 +1。
Concussive Shells|震撼弹|敌军对 8″ 内的友军宣告冲锋时，使该敌军获得速度减益（2）。
Life Support|生命维持|4″ 内另一友方生物单位受到伤害时，分配前每有一个本单位模型在伤者 4″ 内，总伤害减 1。
Restoration|恢复|4″ 内友军获得减益时，移除其所有减益。
Medpack|医疗包|选 4″ 内另一友方生物单位。每有一个本单位模型在目标 4″ 内，为其治疗 1 点。
Optical Flare|致盲闪光|选 12″ 内一支敌军。至轮末其远程武器获得射程减益（4），且不能受益于远射。
Nerazim Farsight|奈拉齐姆远视|本单位投影标记 6″ 内的敌军失去隐藏。
Battle Preparation|战前准备|组军时不能同时包含突击模式与隐身模式的诺娃。
Ghost Visor|幽灵目镜|6″ 内的敌军失去隐藏。
Holo Decoy|全息诱饵|召唤全息诱饵。随后诱饵可以立即移动一次。
Super Stimpack|超级兴奋剂|获得速度增益（2），所有武器获得精准（2）。
Phase Reactor Suit|相位反应装甲|未交战时，放置（6）。
Tactical Stealth Suit|战术隐身服|每次行动完全结算后获得隐藏。
Operational Efficiency|行动效率|用 C-20A 霰弹步枪完成射击后，若目标被摧毁或当前人口降低，可恢复一张已横置的非独有战术牌。
Head Shot|爆头|每局一次。未交战且静止时，使用 C-20A 霰弹步枪射击，伤害视为 3，并获得集中火力（1）。
Omega Network|欧米伽网络|欧米伽虫的底座视为入场边，友军每轮可由此部署合计不超过 2 人口。友方领队移动、脱离或奔跑后若与虫底座相接，可让该单位返回预备队。
Nimble|敏捷|对攻击和特殊能力始终可以进行闪避检定。
Proximity Detonation|近接引爆|敌方地面单位在 2″ 内结束激活时，立即对其近战攻击，结算后移除本单位。
Explosive Charge|爆破冲锋|成功冲锋后立即近战攻击其中一个冲锋目标。结算完毕后移除本单位。
Point Defense Laser|点防御激光|4″ 内另一友军被不带即时关键词的射击选中时，从攻击池移除最多 2 枚骰，随后移除本单位。
Gliding|滑翔|该模型具有位移。
Titan Killers|巨兽杀手|近战攻击体型 3 或更大的目标时，武器伤害视为 2。
Precognition|预知|可对所有以本单位为目标的攻击进行闪避检定。
Khalai Ingenuity|卡莱巧思|每轮一次，水晶塔 4″ 内友军使用消耗灵能的特殊能力时，费用减 1。
Spawn Creep Tumor|生成菌毯瘤|放置一个与本单位底座相接的菌毯瘤标记。
Transfusion|输血|4″ 内另一友方生物单位受到伤害时，分配前总伤害减 2。建筑也可受益。
Psionic Link|灵能链接|每轮一次，若本单位 6″ 内至少有 7 个友方模型，可将特殊能力的生物质消耗减 1。
Metabolic Boost|代谢加速|计算冲锋距离时掷 2D6 取较高结果加到速度上。
Corrosive Bile|腐蚀胆汁|每个模型在自身 14″ 内放一个胆汁标记。本单位被摧毁也保留标记。突击阶段结束时，每支单位每处于一个此类标记 1″ 内，受到命中 5（1），随后移除这些标记。多重效果按规则 8.9.4 排序。
Deep Tunnel|深层隧道|将潜地标记完全放在本单位任一模型 12″ 内。轮末可将标记视为领队，按队形放置本单位全部模型。标记具有位移。
Deploy Auto-Turret|部署自动炮塔|在 6″ 内放置友方自动炮塔，须处于所有敌方单位交战范围外。
Anti-Armour Missile|反装甲导弹|对 12″ 内一支敌军施加护甲减益（1）。
Limited Artificial Intelligence|有限智能|本单位若仍有召唤物在场，不能再次召唤。
Microfactory|微型工厂|即使本轮已用过金甲虫技能，也可再次使用。
Scarab|金甲虫|每局一次，召唤金甲虫，随后它可以立即移动一次。
Siege Triangulation|攻城三角定位|将本单位生成的一只普通、太阳能或相位金甲虫移动最多 5″。
Underdeveloped Claws|未发育的利爪|不能获得潜地状态。
Have a Nice Day|祝你愉快|突击阶段结束时，3″ 内每支单位受到命中 5（1），包括建筑。有建筑技能的单位额外受到一次命中 5（1）。
Force Field|力场|在 8″ 内空位放置力场。体型 2 及以下不能穿越，体型 3 及以上的模型越过后移除力场。
Guardian Shield|守护之盾|射击 4″ 内友军时，攻击池少 1 枚骰。保护无需视线。
Seek Bloodshed|嗜血追击|12″ 内另一友军当前人口下降时，本单位若未交战，可径直向该友军移动一次。
Bloodshard Blink|血石闪现|结算放置前可指定一支敌军。对其攻击时本单位武器获得攻击次数增益（1），但须径直向该敌军放置。
Spec Ops Armour|特战装甲|获得隐藏，持续至执行另一行动。
Commando Stimpack|突击队兴奋剂|获得速度增益（3），四联装 K12 与所有近战武器获得精准（2）。
Magrail Munitions|磁轨弹药|本局首次用四联装 K12 攻击时获得对重甲穿透（3）。
Suppression Shells|压制弹|敌军对 8″ 内友军宣告冲锋时，该敌军获得速度减益（3）。
Plague Warden|瘟疫守望者|控制或争夺任务点、完成目标时，6″ 内已感染的敌军人口视为减 1，最低 0。
Admiral of the Infested|感染者上将|选 8″ 内已感染的敌军，放激活标记使其本阶段视为已激活，并移除感染。可移除该敌军 8″ 内一支非独有感染者友军的激活标记。
Bio-Kill Switch|生物灭杀开关|战场上每支已感染敌军受到 2 点伤害。结算后立即移除受伤单位的感染状态。
Corrode Armor|腐蚀装甲|对敌军的射击结算后，立即对目标施加护甲减益（1）。
Zergling Reconstitution|跳虫重生|重生（2）。若单位在菌毯上，改为重生（3）。
Force Wall|力场墙|在 8″ 内的空位完整放入两个力场墙标记。体型 2 及以下不能穿越，体型 3 及以上模型越过后移除。
Executor's Will|执行官意志|无需视线，指定两支敌军，各放一个阵营指示物。下一突击阶段中，任一目标带标记结束激活时，你可连续激活两支友军。该阶段任一敌军完成激活后，移除两个标记。
Khala's Gift|卡拉之赐|选 12″ 内另一友方生物单位。至轮末，该单位首次特殊能力的消耗减 1，最低 0。
Telekinetic Push|念力推动|将每个友方力场墙标记完全放在其原位置的 6″ 内。
Psi Lightning|灵能闪电|在一个或更多友方力场墙标记 2″ 内的每支单位受到 1 点伤害。
Bound by the Khala|卡拉联结|8″ 内另一友军当前人口下降时，将一张横置的非独有战术牌恢复就绪。
Warp-In|折跃入场|执行放置（6）。
Psionic Gale|灵能风暴场|在 10″ 内视线可及处放置灵能风暴标记，施法者被摧毁时保留。每个阶段结束时以标记为中心放置爆炸模板。每支有底座被覆盖的单位投 3 枚骰，每个至少部分覆盖的模型再加 1 枚。每个 4+ 在移动阶段造成 1 点非致命伤害，在突击阶段造成 1 点伤害。多重结算按规则 8.9.4 排序。
Debilitating Saliva|衰弱唾液|8″ 内敌军宣告射击时，对其每件远程武器施加命中减益（1）。
Debilitating Claws|衰弱之爪|本单位使敌军受到伤害后，对其每件武器施加命中减益（1）。
Broodmother|虫群之母|无需视线，选一项作用于所有友军，不能重复上一轮的选择。体型 1 的冲击骰 +1，或体型 2 的所有武器获得暴击（1），或体型 3 及以上获得坚韧（1）。
Infested Drop|感染空投|扎加拉的底座视为入场边，每轮可从这里部署合计 1 人口的友军。
One With the Shadows|融入暗影|完整结算一次行动后获得隐藏。
Prophetic Vision|预知幻象|可重复。成为攻击目标时，本次攻击的闪避视为 4+，不能修正。
Sentenced to Death|死刑宣判|指定战场上一支敌军。泽拉图对该单位近战攻击时，武器获得暴击（2）。
Void Prison|虚空囚牢|在 8″ 内放置阵营指示物。指示物 2″ 内的敌军获得速度减益（2）。
Void Blink|虚空闪现|未交战时，放置（6）。
Shadow Strike|暗影打击|与本单位交战的所有敌军受到命中 4（1）。`
export const abilityZh:Record<string,[string,string]>=Object.fromEntries(rows.split('\n').map(line=>{
 const [name,title,body]=line.split('|')
 return [name,[title,body] as [string,string]]
}))
export function translated(name:string,original:string){
 const body=abilityZh[name]?.[1]
 if(!body)return
 if(name==='Detection'){
  const n=original.match(/Within (6|8)"/)?.[1]
  return n?body.replace('{范围}',n):undefined
 }
 if(name==='Detonation'){
  const n=original.match(/HITS 1 \(([12])\)/)?.[1]
  return n?body.replace('{伤害}',n):undefined
 }
 return body
}
