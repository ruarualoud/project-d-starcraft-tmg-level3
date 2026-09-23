import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Circle, G, Line } from "react-native-svg";

/**
 * Presentation-only battlefield threat overlay (Ticket 25 / Slice 262, v2
 * redesign 2026-09-23).
 *
 * Every circle, radius, spoke and coverage value rendered here comes verbatim
 * from the client-domain battle-workbench threat projection
 * (`battle-workbench-threat-v1`, composed by `battle-workbench-v1`) and from
 * projected base positions. This module never measures pixels, never derives
 * ranges, and never decides legality: overlap weights are a display-only count
 * of how many *projected* regions intersect, used solely to strengthen ring
 * edges. Unknown stays unknown and is never drawn as zero.
 *
 * v2 rendering doctrine (design doc §11, P2/R1): StarCraft-style wireframe
 * only — thin rings + edge glow + sparse dash texture. No highlight fill is
 * ever painted over map art or model glyphs, at any stack depth, so models
 * always stay clear. Overlap intensity reads from edge emphasis (ring weight,
 * opacity, glow), never from cumulative fill opacity.
 */

export type ThreatOverlayMode =
  | "stationary_fire"
  | "move_then_fire"
  | "charge_engagement"
  | "friendly_aggregate"
  | "enemy_aggregate";

/** Multi-model envelope semantics (design doc §11.3 S4). */
export type ThreatEnvelopeSemanticsV1 =
  | "per_model"
  | "unit_envelope"
  | "contributing_models";

export interface ThreatOverlayRegionV1 {
  geometryType?: string;
  unitId?: string;
  modelId?: string;
  sideKey?: string;
  mode?: string;
  weaponId?: string | null;
  centerXMilliInches?: number;
  centerYMilliInches?: number;
  radiusMilliInches?: number;
  coverage?: string;
}

export interface ThreatRelationSpokeV1 {
  direction: "outgoing" | "incoming";
  attackerUnitId?: string;
  targetUnitId?: string;
  fromXMilliInches?: number;
  fromYMilliInches?: number;
  toXMilliInches?: number;
  toYMilliInches?: number;
  stationaryWeaponCount?: number;
  moveThenFireWeaponCount?: number;
  chargeCandidate?: boolean;
  coverage?: string;
}

const SIDE_STROKE: Record<string, string> = {
  player1: "#38bdf8",
  player2: "#ef4444",
};

const CHARGE_STROKE = "#fbbf24";
const UNKNOWN_SPOKE_STROKE = "#64748b";

export function threatOverlaySideColor(sideKey: unknown): string {
  return SIDE_STROKE[String(sideKey || "")] || "#a78bfa";
}

export function threatOverlayModeLabel(
  mode: ThreatOverlayMode | string,
  zh: boolean,
): string {
  const labels: Record<string, [string, string]> = {
    stationary_fire: ["原地射击", "Stationary fire"],
    move_then_fire: ["走打", "Move + fire"],
    charge_engagement: ["冲锋", "Charge"],
    friendly_aggregate: ["我方叠加", "Friendly union"],
    enemy_aggregate: ["敌方叠加", "Enemy union"],
  };
  const entry = labels[String(mode)];
  return entry ? entry[zh ? 0 : 1] : String(mode);
}

export function threatOverlaySemanticsLabel(
  semantics: ThreatEnvelopeSemanticsV1 | string,
  zh: boolean,
): string {
  const labels: Record<string, [string, string]> = {
    per_model: ["各模型射程", "Per-model ranges"],
    unit_envelope: ["单位联合包络", "Unit envelope"],
    contributing_models: ["可贡献攻击模型", "Contributing models"],
  };
  const entry = labels[String(semantics)];
  return entry ? entry[zh ? 0 : 1] : String(semantics);
}

export function threatOverlayPrecisionLabel(
  coverage: unknown,
  zh: boolean,
): string {
  const value = String(coverage || "unknown");
  if (value === "exact") return zh ? "精确" : "exact";
  if (value === "partial") return zh ? "咨询性" : "advisory";
  return zh ? "未知" : "unknown";
}

function precisionDash(coverage: unknown): string | undefined {
  const value = String(coverage || "");
  if (value === "exact") return undefined;
  if (value === "unknown") return "120 140";
  return "420 260";
}

function regionIntersects(
  left: ThreatOverlayRegionV1,
  right: ThreatOverlayRegionV1,
): boolean {
  const lx = Number(left.centerXMilliInches);
  const ly = Number(left.centerYMilliInches);
  const lr = Number(left.radiusMilliInches);
  const rx = Number(right.centerXMilliInches);
  const ry = Number(right.centerYMilliInches);
  const rr = Number(right.radiusMilliInches);
  if (![lx, ly, lr, rx, ry, rr].every(Number.isFinite)) return false;
  return Math.hypot(lx - rx, ly - ry) <= lr + rr;
}

/**
 * Display-only overlap weight: how many other projected regions intersect each
 * region. Used only to scale ring edge emphasis so coincident threat reads as
 * more intense. It is not a probability, not a rules value, and never feeds
 * gameplay truth.
 */
export function projectThreatOverlapWeightsV1(
  regions: ReadonlyArray<ThreatOverlayRegionV1>,
): number[] {
  return regions.map((region, index) => {
    let weight = 0;
    for (let other = 0; other < regions.length; other += 1) {
      if (other !== index && regionIntersects(region, regions[other])) {
        weight += 1;
      }
    }
    return weight;
  });
}

/**
 * Wireframe threat rings (v2): every region renders as `fill="none"` strokes —
 * a soft outer glow ring plus a thin main ring whose weight/opacity scale with
 * the display-only overlap weight. Nothing here can occlude map art or model
 * glyphs. `semantics` restyles the same projected geometry: per-model keeps
 * each ring individually crisp; unit envelope merges the unit's rings into one
 * uniform band; contributing models brightens rings that own a projected
 * region in the current mode. All three are presentation groupings of the same
 * projection rows, never new gameplay truth.
 */
export function ThreatOverlayLayer({
  regions,
  idPrefix = "battlefield-authoritative-threat",
  glowIdPrefix = "battlefield-threat-outline-v1",
  semantics = "per_model",
  glow = true,
  muted = false,
}: {
  regions: ReadonlyArray<ThreatOverlayRegionV1>;
  idPrefix?: string;
  glowIdPrefix?: string;
  semantics?: ThreatEnvelopeSemanticsV1;
  glow?: boolean;
  muted?: boolean;
}) {
  const weights = projectThreatOverlapWeightsV1(regions);
  const envelopeBand = semantics === "unit_envelope";
  const contributing = semantics === "contributing_models";
  return (
    <G pointerEvents="none">
      {glow ? (
      <G pointerEvents="none">
        {regions.map((region, index) => {
          const cx = Number(region.centerXMilliInches);
          const cy = Number(region.centerYMilliInches);
          const radius = Number(region.radiusMilliInches);
          if (![cx, cy, radius].every(Number.isFinite) || radius <= 0) return null;
          const weight = weights[index] || 0;
          const stroke = region.mode === "charge_engagement"
            ? CHARGE_STROKE
            : threatOverlaySideColor(region.sideKey);
          const glowOpacity = envelopeBand
            ? 0.2
            : Math.min(0.22, 0.08 + weight * 0.02);
          return (
            <Circle
              key={`threat-glow:${region.mode}:${region.modelId}:${region.weaponId || "none"}:${index}`}
              id={`${glowIdPrefix}-${index}`}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={stroke}
              strokeOpacity={glowOpacity}
              strokeWidth={envelopeBand ? 720 : 340}
              pointerEvents="none"
            />
          );
        })}
      </G>
      ) : null}
      <G pointerEvents="none">
        {regions.map((region, index) => {
          const cx = Number(region.centerXMilliInches);
          const cy = Number(region.centerYMilliInches);
          const radius = Number(region.radiusMilliInches);
          if (![cx, cy, radius].every(Number.isFinite) || radius <= 0) return null;
          const weight = weights[index] || 0;
          const stroke = region.mode === "charge_engagement"
            ? CHARGE_STROKE
            : threatOverlaySideColor(region.sideKey);
          // Muted layers (army-wide aggregates) stay quiet background context:
          // lower opacity/width caps so dense formations cannot accumulate
          // into a mesh that competes with the map; the selected-unit
          // envelope keeps full emphasis. Overlap weight still scales within
          // the cap, so coincidence remains readable.
          const strokeOpacity = muted
            ? Math.min(0.55, 0.42 + Math.min(0.13, weight * 0.03))
            : contributing
              ? 1
              : envelopeBand
                ? 0.9
                : Math.min(1, 0.62 + Math.min(0.38, weight * 0.07));
          const strokeWidth = muted
            ? 90 + Math.min(40, weight * 4)
            : envelopeBand
              ? 130
              : 100 + Math.min(70, weight * 8);
          return (
            <Circle
              key={`threat:${region.mode}:${region.modelId}:${region.weaponId || "none"}:${index}`}
              id={`${idPrefix}-${index}`}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={stroke}
              strokeOpacity={strokeOpacity}
              strokeWidth={strokeWidth}
              strokeDasharray={precisionDash(region.coverage)}
              pointerEvents="none"
            />
          );
        })}
      </G>
    </G>
  );
}

/**
 * Muted hollow markers for projected models of the selected unit that own no
 * region in the current envelope mode ("not contributing"). Positions come
 * from the projected model bases; the marker is a display annotation, not a
 * rules fact. Rendered only in the contributing-models semantics.
 */
export function ThreatNonContributingMarkers({ positions, idPrefix = "battlefield-threat-noncontrib-v1" }: {
  positions: ReadonlyArray<{ modelId?: string; xMilliInches?: number; yMilliInches?: number }>;
  idPrefix?: string;
}) {
  return (
    <G pointerEvents="none">
      {positions.map((position, index) => {
        const cx = Number(position.xMilliInches);
        const cy = Number(position.yMilliInches);
        if (![cx, cy].every(Number.isFinite)) return null;
        return (
          <G key={`noncontrib:${position.modelId || index}`} pointerEvents="none">
            <Circle
              id={`${idPrefix}-${index}`}
              cx={cx}
              cy={cy}
              r={300}
              fill="none"
              stroke={UNKNOWN_SPOKE_STROKE}
              strokeOpacity={0.85}
              strokeWidth={90}
              strokeDasharray="120 120"
              pointerEvents="none"
            />
            <Line
              x1={cx - 210}
              y1={cy}
              x2={cx + 210}
              y2={cy}
              stroke={UNKNOWN_SPOKE_STROKE}
              strokeOpacity={0.85}
              strokeWidth={80}
              pointerEvents="none"
            />
          </G>
        );
      })}
    </G>
  );
}

function spokeStyle(spoke: ThreatRelationSpokeV1): {
  stroke: string;
  dash?: string;
} {
  if ((spoke.stationaryWeaponCount || 0) > 0) {
    return { stroke: "#22d3ee" };
  }
  if ((spoke.moveThenFireWeaponCount || 0) > 0) {
    return { stroke: "#38bdf8", dash: "420 260" };
  }
  if (spoke.chargeCandidate === true) {
    return { stroke: CHARGE_STROKE, dash: "420 260" };
  }
  return { stroke: UNKNOWN_SPOKE_STROKE, dash: "140 160" };
}

/**
 * Predicted-relation spokes (advanced layer, default off): straight lines
 * between the projected base positions of the selected unit and each
 * relationship counterparty, styled by the strongest projected reachability
 * class (stationary solid cyan / move+fire dashed sky / charge dashed amber /
 * unknown dotted gray). Outgoing spokes end in a dot at the target; incoming
 * spokes end in a ring at the attacker. Spokes connect projected base
 * positions only — they carry the projection's relationship class, never a
 * legality verdict, and distances stay in the panel receipts.
 */
export function ThreatRelationSpokes({ spokes, idPrefix = "battlefield-threat-relation" }: {
  spokes: ReadonlyArray<ThreatRelationSpokeV1>;
  idPrefix?: string;
}) {
  return (
    <G pointerEvents="none">
      {spokes.map((spoke, index) => {
        const x1 = Number(spoke.fromXMilliInches);
        const y1 = Number(spoke.fromYMilliInches);
        const x2 = Number(spoke.toXMilliInches);
        const y2 = Number(spoke.toYMilliInches);
        if (![x1, y1, x2, y2].every(Number.isFinite)) return null;
        const style = spokeStyle(spoke);
        const direction = spoke.direction === "incoming" ? "in" : "out";
        const endpointX = spoke.direction === "incoming" ? x1 : x2;
        const endpointY = spoke.direction === "incoming" ? y1 : y2;
        return (
          <G key={`relation:${direction}:${spoke.attackerUnitId}:${spoke.targetUnitId}:${index}`} pointerEvents="none">
            <Line
              id={`${idPrefix}-${direction}-v1-${index}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={style.stroke}
              strokeOpacity={0.9}
              strokeWidth={110}
              strokeDasharray={style.dash}
              pointerEvents="none"
            />
            <Circle
              cx={endpointX}
              cy={endpointY}
              r={spoke.direction === "incoming" ? 260 : 180}
              fill="none"
              stroke={style.stroke}
              strokeOpacity={0.9}
              strokeWidth={90}
              pointerEvents="none"
            />
          </G>
        );
      })}
    </G>
  );
}

export function ThreatOverlayLegend({
  zh,
  layerLabels,
  regionCount,
  emptyState,
  semanticsLabel,
  nonContributingCount = 0,
  relationsOn = false,
}: {
  zh: boolean;
  layerLabels: ReadonlyArray<string>;
  regionCount: number;
  emptyState: string | null;
  semanticsLabel?: string | null;
  nonContributingCount?: number;
  relationsOn?: boolean;
}) {
  return (
    <View style={styles.legendCard} accessibilityLiveRegion="polite">
      <Text style={styles.legendTitle}>
        {layerLabels.length === 1
          ? (zh ? "威胁图层" : "Threat layer")
          : (zh ? "威胁图层" : "Threat layers")}
        {": "}{layerLabels.join(" · ")}
        {" · "}
        {zh ? `${regionCount} 个投影区域` : `${regionCount} projected regions`}
      </Text>
      {semanticsLabel ? (
        <Text style={styles.legendItem}>
          {zh ? "包络语义" : "Envelope semantics"}
          {": "}{semanticsLabel}
          {nonContributingCount > 0
            ? (zh
              ? ` · ${nonContributingCount} 个模型在当前模式下不贡献（灰虚线标记）`
              : ` · ${nonContributingCount} models not contributing in this mode (gray dashed markers)`)
            : ""}
        </Text>
      ) : null}
      <View style={styles.legendRow}>
        <Text style={styles.legendItem}>
          <Text style={[styles.swatch, { color: SIDE_STROKE.player1 }]}>○</Text>
          {zh ? " P1 我方" : " P1 friendly"}
        </Text>
        <Text style={styles.legendItem}>
          <Text style={[styles.swatch, { color: SIDE_STROKE.player2 }]}>○</Text>
          {zh ? " P2 敌方" : " P2 enemy"}
        </Text>
        <Text style={styles.legendItem}>
          <Text style={[styles.swatch, { color: CHARGE_STROKE }]}>○</Text>
          {zh ? " 冲锋/近战接战包络" : " charge / melee engagement envelope"}
        </Text>
      </View>
      <View style={styles.legendRow}>
        <Text style={styles.legendItem}>{zh ? "实线=精确" : "solid = exact"}</Text>
        <Text style={styles.legendItem}>{zh ? "虚线=咨询性界" : "dashed = advisory bound"}</Text>
        <Text style={styles.legendItem}>{zh ? "点线=未知" : "dotted = unknown"}</Text>
      </View>
      {relationsOn ? (
        <View style={styles.legendRow}>
          <Text style={styles.legendItem}>
            <Text style={[styles.swatch, { color: "#22d3ee" }]}>─</Text>
            {zh ? " 原地可及" : " stationary reach"}
          </Text>
          <Text style={styles.legendItem}>
            <Text style={[styles.swatch, { color: SIDE_STROKE.player1 }]}>┄</Text>
            {zh ? " 走打可及" : " move+fire reach"}
          </Text>
          <Text style={styles.legendItem}>
            <Text style={[styles.swatch, { color: CHARGE_STROKE }]}>┄</Text>
            {zh ? " 冲锋候选" : " charge candidate"}
          </Text>
          <Text style={styles.legendItem}>
            <Text style={[styles.swatch, { color: UNKNOWN_SPOKE_STROKE }]}>…</Text>
            {zh ? " 未知/不可及" : " unknown / unreachable"}
          </Text>
        </View>
      ) : null}
      <Text style={styles.legendNote}>
        {zh
          ? "线框显示：只有描边、边缘辉光与稀疏虚线纹理，不涂实心色，地图与棋子始终清晰。边缘越亮越粗 = 越多投影来源重叠（仅为显示计数，不是概率、伤害或预期威胁）。"
          : "Wireframe display: strokes, edge glow and sparse dash texture only — no solid fills, so map and models always stay clear. Brighter/thicker edges = more projected sources overlap (display count only, not probability, damage, or expected threat)."}
      </Text>
      <Text style={styles.legendNote}>
        {zh
          ? "当前投影只发布武器射程与冲锋包络（咨询性界）；近战接战以冲锋包络表示，伤害技能未按技能发布威胁区域——未投影的如实标注，绝不画成零。精确合法性仍以权威 Preview 为准。"
          : "The current projection publishes weapon ranges and the charge envelope only (advisory bounds); melee engagement reads from the charge envelope and damage abilities have no per-ability threat regions — whatever is not projected is labelled honestly, never drawn as zero. Exact legality remains authoritative Preview."}
      </Text>
      {emptyState ? (
        <Text style={styles.legendEmpty} accessibilityRole="alert">
          {emptyState}
        </Text>
      ) : null}
      <Text style={styles.legendBoundary}>
        {zh
          ? "威胁图层只读，不掷骰、不测量像素、不证明动作合法或可应用。"
          : "Threat layers are read-only: no dice, no pixel measurement, and no proof that an action is legal or applied."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  legendCard: {
    borderRadius: 10,
    padding: 10,
    backgroundColor: "#07111f",
    borderWidth: 1,
    borderColor: "#164e63",
    gap: 6,
  },
  legendTitle: { color: "#e0f2fe", fontSize: 11, fontWeight: "900" },
  legendRow: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  legendItem: { color: "#cbd5e1", fontSize: 10, fontWeight: "700" },
  swatch: { fontSize: 10 },
  legendNote: { color: "#94a3b8", fontSize: 10, lineHeight: 15 },
  legendEmpty: { color: "#fbbf24", fontSize: 10, lineHeight: 15, fontWeight: "800" },
  legendBoundary: { color: "#64748b", fontSize: 10, lineHeight: 15 },
});
