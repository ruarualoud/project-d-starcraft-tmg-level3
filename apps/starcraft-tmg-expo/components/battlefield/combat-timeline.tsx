import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

type Label = [string, string];
type Pool = "hit" | "surge" | "armour" | "evade" | "revealed";
type Stage = "declared" | "hit" | "armour" | "allocation" | "settled" | "finished" | "skipped"
  | "reaction" | "conversion" | "payment" | "effect" | "correction";

type DieEvidence = { threshold: number | null; thresholds: number[] | null; successes: number | null;
  verdicts: ("success" | "failed" | "converted" | null)[]; converted: number[];
  remainingArmourFailures?: {min: number; max: number} };
type Explanation = { event: string; trigger: string | null; sideKey: string | null; ability: string | null;
  source: string | null; duration: string | null; resource: string | null; cost: number | null;
  cards: string[]; modifiers: Record<string, number | boolean>; converted: number[] | null;
  correction?: {kind?: string; reason?: string; pieceId?: string; before?: number | {x: number; y: number};
    after?: number | {x: number; y: number}} };
type Resolution = { damageDice: number | null; damagePerDie: number | null; bypassedArmour: number | null;
  attackDiceBefore: number | null; attackDiceAfter: number | null; dodge: number | null;
  surgeMatched: boolean; surgeCapacity: number | null; pierceMatched: boolean; pierceDamage: number | null; burstFire: boolean; lockedIn: boolean; antiEvade: number | null };

const stageLabels: Record<Stage, Label> = {
  declared: ["宣告射击", "Shot declared"],
  hit: ["命中已掷", "Hit dice rolled"],
  armour: ["护甲已掷", "Armour dice rolled"],
  allocation: ["等待守方分伤", "Awaiting defender allocation"],
  settled: ["武器批已结算", "Weapon batch settled"],
  finished: ["射击序列结束", "Shooting sequence closed"],
  skipped: ["跳过武器批", "Weapon batch skipped"],
  reaction: ["反应", "Reaction"], conversion: ["调整骰子", "Dice adjusted"],
  payment: ["支付资源", "Paid resources"], effect: ["技能效果生效", "Ability effect applied"], correction: ["人工纠错", "Manual correction"],
};
const poolLabels: Record<Pool, Label> = {
  hit: ["命中", "Hit"], surge: ["涌能", "Surge"], armour: ["护甲", "Armour"],
  evade: ["规避", "Evade"], revealed: ["已公开骰值", "Revealed dice"],
};

const triggerLabels: Record<string, Label> = {
  attack_target_selected: ["选择目标后", "After target selection"],
  ranged_attack_declared: ["宣告射击后", "After shot declaration"],
  before_armour_roll: ["掷护甲前", "Before armour"],
  before_evade_roll: ["掷规避前", "Before evade"],
  damage_received: ["承受伤害时", "On damage received"],
  after_ranged_attack_resolved: ["射击结算后", "After the attack"],
  after_place: ["放置后", "After placement"], charge_declared: ["宣告冲锋后", "After charge declaration"],
};
const reactionLabels: Record<string, Label> = {
  fire_wall_triggered_before_movement: ["移动触发火墙", "Movement triggered Fire Wall"],
  automatic_hits_armour_prepared: ["自动命中，准备护甲骰", "Automatic hits, prepare armour"],
  automatic_hits_armour_pool_rolled: ["自动命中护甲掷骰", "Automatic hits armour roll"],
  automatic_hits_saved_pools_resumed: ["继续结算自动命中", "Resume automatic hits"],
  automatic_hits_damage: ["自动命中伤害", "Automatic hits damage"],
  automatic_hits_complete: ["自动命中结算完成", "Automatic hits completed"],
  fire_wall_movement_resumed: ["火墙结算后继续移动", "Movement resumed after Fire Wall"],
  reaction_window_opened: ["打开反应窗口", "Reaction window opened"],
  reaction_priority_advanced: ["交给下一席", "Priority advanced"],
  reaction_priority_passed: ["跳过本次反应", "Reaction declined"],
  reaction_ability_resolved: ["反应已生效", "Reaction applied"],
  reaction_resource_paid: ["支付反应资源", "Reaction paid"],
  reaction_source_card_exhausted: ["反应牌横置", "Reaction card exhausted"],
  reaction_window_closed: ["关闭反应窗口", "Reaction window closed"],
  battle_correction_proposed: ["提出纠错", "Correction proposed"],
  battle_correction_applied: ["双方确认纠错", "Correction accepted"],
  battle_correction_declined: ["纠错被拒绝", "Correction declined"],
};
const effectLabels: Record<string, Label> = {
  tough: ["坚韧 Tough", "Tough"], dodge: ["闪躲 Dodge", "Dodge"],
  damageReduction: ["伤害减少", "Damage reduced"], chargeDistanceModifier: ["冲锋距离修正", "Charge distance adjustment"],
  maximumWeaponDamage: ["单骰伤害上限", "Damage per die cap"], evadeThreshold: ["规避门槛", "Evade threshold"],
  damagePerHit: ["每次命中伤害", "Damage per hit"], automaticHits: ["自动命中", "Automatic hits"],
  weaponDamage: ["武器伤害", "Weapon damage"], evadeModifier: ["规避修正", "Evade modifier"],
  hitModifier: ["命中修正", "Hit modifier"], speedModifier: ["速度修正", "Speed modifier"],
  evadeEligible: ["可掷规避", "Evade permitted"], pinpoint: ["精准射击 Pinpoint", "Pinpoint"],
  lockedIn: ["锁定 Locked In", "Locked In"], speedBuff: ["速度加成", "Speed bonus"],
  precision: ["精准 Precision", "Precision"],
};
const sideName = (key?: string | null) => key === "player1" ? "P1" : key === "player2" ? "P2" : null;

export type CombatTimelineEntry = {
  id: string; revision: number; kind: Stage; attackKind: "ranged" | "melee" | "impact" | null;
  attackerId: string | null; targetId: string | null; weapon: string | null;
  batchIndex: number | null; dice: { pool: Pool; faces: number[]; evidence?: DieEvidence }[];
  damage: number | null; remainingDamage: number | null; casualtyCount: number | null;
  defenderSideKey: string | null; removedModelIds: string[]; completedBatchCount: number | null;
  explanation?: Explanation; resolution?: Resolution | null;
};
export type CombatTimeline = {
  roomId: string; stateRevision: number; stateHash: string;
  entries: CombatTimelineEntry[]; sequenceOpen: boolean;
  openReaction?: {trigger: string; sideKey: string} | null;
};

export function CombatTimelinePanel({ zh, snapshot, loading, activeSide, names, actions }: {
  zh: boolean;
  snapshot: CombatTimeline | null;
  loading: boolean;
  activeSide?: string;
  names: Record<string, string>;
  actions?: React.ReactNode;
}) {
  const locale = zh ? 0 : 1;
  const rows = snapshot?.entries ?? [];
  const current = rows.at(-1);
  const seat = sideName(activeSide);
  const displayReaction = snapshot?.openReaction;
  const label = (id: string | null) => id ? names[id] ?? id : null;
  const stage = (entry: CombatTimelineEntry) => {
    if (entry.attackKind === "melee" && entry.kind === "declared") return zh ? "宣告近战" : "Melee declared";
    if (entry.attackKind === "melee" && entry.kind === "finished") return zh ? "近战序列结束" : "Melee sequence closed";
    return reactionLabels[entry.explanation?.event ?? ""]?.[locale] ?? stageLabels[entry.kind][locale];
  };
  const route = (entry: CombatTimelineEntry) => [
    label(entry.attackerId), entry.weapon, label(entry.targetId),
  ].filter(Boolean).join(" → ");
  function explanationRows(entry: CombatTimelineEntry) {
    const explanation = entry.explanation;
    const result = entry.resolution;
    const lines: string[] = [];
    if (explanation) {
      const trigger = explanation.trigger && triggerLabels[explanation.trigger]?.[locale];
      const title = [sideName(explanation.sideKey), trigger, explanation.ability].filter(Boolean).join(" · ");
      if (title) lines.push(title);
      const modifiers = Object.entries(explanation.modifiers).map(([key, value]) => [
        effectLabels[key]?.[locale] ?? key, typeof value === "number" ? value : value ? "" : (zh ? "否" : "No"),
      ].join(" ").trim());
      if (modifiers.length) lines.push(modifiers.join(" · ") + (explanation.duration === "this_roll"
        ? (zh ? " · 仅本次掷骰" : " · this roll only") : ""));
      if (explanation.cost !== null) lines.push(zh ? `支付 ${explanation.cost} ${explanation.resource ?? ""}`
        : `Paid ${explanation.cost} ${explanation.resource ?? ""}`);
      if (explanation.cards.length) lines.push((zh ? "已横置 " : "Exhausted ") + explanation.cards.join("、"));
      if (explanation.converted) lines.push(explanation.converted.length
        ? (zh ? "改为成功的骰子 " : "Converted dice ") + explanation.converted.map(index => index + 1).join("、")
        : (zh ? "选择不转换任何骰子" : "No dice converted"));
      const patch = explanation.correction;
      if (patch) {
        const show = (value: typeof patch.before) => typeof value === "object" ? `(${value.x}, ${value.y})″` : String(value ?? "—");
        lines.push([label(patch.pieceId ?? null), show(patch.before) + " → " + show(patch.after), patch.reason].filter(Boolean).join(" · "));
      }
    }
    if (result) {
      const skills = [result.surgeMatched && (result.surgeCapacity === null ? "Surge" : "Surge " + result.surgeCapacity),
        result.pierceMatched && (result.pierceDamage === null ? "Pierce" : (zh ? `Pierce 每骰 ${result.pierceDamage}` : `Pierce ${result.pierceDamage} per die`)),
        result.burstFire && "Burst Fire", result.lockedIn && "Locked In",
        result.dodge && `Dodge ${result.dodge}`, result.antiEvade && `Anti-Evade ${result.antiEvade}`].filter(Boolean);
      if (skills.length) lines.push(skills.join(" · "));
      if (result.attackDiceBefore !== null && result.attackDiceAfter !== null && result.attackDiceBefore > result.attackDiceAfter) {
        lines.push(zh ? `攻击骰池 ${result.attackDiceBefore} → ${result.attackDiceAfter} 颗`
          : `Attack pool ${result.attackDiceBefore} → ${result.attackDiceAfter} dice`);
      }
      if (result.bypassedArmour) lines.push(zh ? `${result.bypassedArmour} 颗骰跳过护甲`
        : `${result.bypassedArmour} dice bypassed armour`);
      if (result.damageDice !== null && result.damagePerDie !== null && entry.damage !== null) {
        const total = result.damageDice * result.damagePerDie;
        lines.push(zh ? `伤害池 ${result.damageDice} 骰 × ${result.damagePerDie} = ${total}`
          : `Damage pool ${result.damageDice} × ${result.damagePerDie} = ${total}`);
      }
    }
    return lines;
  }
  return (
    <View style={styles.card} testID="combat-timeline">
      <View style={styles.heading}>
        <Text style={styles.title}>{zh ? "结算时间线" : "Combat timeline"}</Text>
        {seat && <Text style={styles.sub}>{zh ? `轮到 ${seat}` : `${seat} to act`}</Text>}
      </View>
      {displayReaction && <Text style={styles.step} testID="combat-reaction-priority">
        {triggerLabels[displayReaction.trigger]?.[locale] ?? stageLabels.reaction[locale]} · {zh
          ? `等待 ${sideName(displayReaction.sideKey) ?? "—"} 选择反应`
          : `Waiting for ${sideName(displayReaction.sideKey) ?? "—"} to react`}
      </Text>}
      {current ? <View style={styles.current} accessibilityLiveRegion="polite" testID="combat-timeline-current">
        <Text style={styles.step}>{stage(current)}{current.batchIndex != null
          ? (zh ? ` · 第 ${current.batchIndex + 1} 批` : ` · Batch ${current.batchIndex + 1}`) : ""}</Text>
        {route(current) ? <Text style={styles.text}>{route(current)}</Text> : null}
        {snapshot?.sequenceOpen && current.kind === "settled" && (
          <Text style={styles.sub}>{zh ? "可选择下一件合法武器和目标，或结束本次攻击。" : "Choose the next eligible weapon and target, or end this attack."}</Text>
        )}
      </View> : <Text style={styles.sub}>{loading ? (zh ? "读取结算…" : "Loading combat…") : snapshot
        ? (zh ? "近期还没有已确认的攻击。" : "No recently confirmed attacks.")
        : (zh ? "暂时无法读取结算记录。" : "Combat history is temporarily unavailable.")}</Text>}
      {loading && current && <Text style={styles.sub}>{zh ? "同步最新结算…" : "Syncing the latest result…"}</Text>}
      {actions}
      {rows.length > 0 && <ScrollView nestedScrollEnabled style={styles.history}
        contentContainerStyle={styles.historyContent} testID="combat-timeline-history">
        {[...rows].reverse().map(row => (
          <View key={row.id} style={styles.row}>
            <Text style={styles.step}>r{row.revision} · {row.batchIndex != null
              ? (zh ? `第 ${row.batchIndex + 1} 批 · ` : `Batch ${row.batchIndex + 1} · `) : ""}{stage(row)}</Text>
            {route(row) ? <Text style={styles.text}>{route(row)}</Text> : null}
            {row.dice.map(({ pool, faces, evidence }) => (
              <View key={pool} style={styles.diceRow}>
                <Text style={styles.sub}>{[poolLabels[pool][locale], evidence?.threshold && `${evidence.threshold}+`,
                  evidence?.successes != null && (zh ? `成功 ${evidence.successes}/${faces.length}` : `Successes ${evidence.successes}/${faces.length}`)]
                  .filter(Boolean).join(" · ")}</Text>
                <Text style={styles.dice}>{faces.map((face, index) => {
                  const verdict = evidence?.verdicts[index];
                  const badge = verdict === "success" ? "✓" : verdict === "failed" ? "×" : verdict === "converted" ? "→✓" : "";
                  const threshold = evidence?.thresholds?.[index];
                  return `${face}${badge}${threshold ? ` [${threshold}+]` : ""}`;
                }).join(" · ")}</Text>
                {evidence?.remainingArmourFailures && <Text style={styles.sub}>{zh
                  ? `按当前 Tough 选择，未挡下的护甲骰剩 ${evidence.remainingArmourFailures.min}–${evidence.remainingArmourFailures.max} 颗`
                  : `With the current Tough choice, ${evidence.remainingArmourFailures.min}–${evidence.remainingArmourFailures.max} armour dice remain unsaved`}</Text>}
              </View>
            ))}
            {explanationRows(row).map((line, index) => <Text key={index} style={styles.text}>{line}</Text>)}
            {row.damage != null && <Text style={styles.text}>{zh ? `本批伤害 ${row.damage}` : `Batch damage ${row.damage}`}</Text>}
            {row.casualtyCount != null && <Text style={styles.text}>{zh
              ? `守方需分配 ${row.casualtyCount} 个伤亡` : `Defender must select ${row.casualtyCount} casualties`}</Text>}
            {row.removedModelIds.length > 0 && <Text style={styles.removed}>
              {zh ? "已移除 " : "Removed "}{row.removedModelIds.map(id => label(id)).join(zh ? "、" : ", ")}
            </Text>}
            {row.remainingDamage != null && <Text style={styles.sub}>{zh
              ? `目标剩余伤害标记 ${row.remainingDamage}` : `Damage remaining on target ${row.remainingDamage}`}</Text>}
            {row.completedBatchCount != null && <Text style={styles.sub}>{zh
              ? `共结算 ${row.completedBatchCount} 批` : `${row.completedBatchCount} batches settled`}</Text>}
          </View>
        ))}
      </ScrollView>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#0b1927", borderWidth: 1, borderColor: "#26465d", borderRadius: 10, padding: 12, gap: 9 },
  heading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 6 },
  title: { color: "#e6f4ff", fontSize: 16, fontWeight: "700" },
  current: { gap: 3, paddingLeft: 8, borderLeftWidth: 2, borderLeftColor: "#67e8f9" },
  history: { maxHeight: 220 },
  historyContent: { gap: 8 },
  row: { padding: 8, gap: 3, backgroundColor: "#102336", borderRadius: 6 },
  step: { color: "#afe7ff", fontSize: 12, fontWeight: "700" },
  text: { color: "#e6f4ff", fontSize: 12, lineHeight: 17 },
  sub: { color: "#a9becd", fontSize: 12, lineHeight: 17 },
  diceRow: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  dice: { color: "#e6f4ff", flexShrink: 1, fontVariant: ["tabular-nums"], fontSize: 12, lineHeight: 17 },
  removed: { color: "#fda4af", fontSize: 12, fontWeight: "700" },
});
