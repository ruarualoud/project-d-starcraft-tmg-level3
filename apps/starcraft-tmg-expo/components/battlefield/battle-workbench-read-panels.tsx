import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { threatOverlayModeLabel, threatOverlaySemanticsLabel, type ThreatEnvelopeSemanticsV1 } from "./threat-overlay-v1";

type Panel = "unit" | "threat" | "status" | "markers";
export type WorkbenchThreatMode =
  | "stationary_fire" | "move_then_fire" | "charge_engagement"
  | "friendly_aggregate" | "enemy_aggregate";

export interface PendingPreviewSummary {
  previewId: string | null;
  actionType: string | null;
  eventCount: number;
  chancePending: boolean;
}

function value(input: unknown, fallback = "—") {
  if (input === null || input === undefined || input === "") return fallback;
  return typeof input === "object" ? JSON.stringify(input) : String(input);
}

function StatusPill({ status }: { status: string }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillText}>{status}</Text>
    </View>
  );
}

function Placeholder({ title, snapshot, section }: {
  title: string;
  snapshot: Record<string, any> | null;
  section: "threat" | "tokenMarkerActions";
}) {
  const payload = snapshot?.[section];
  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{title}</Text>
        <StatusPill status={value(payload?.coverage, "not_loaded")} />
      </View>
      <Text style={styles.copy}>{value(payload?.reason, "Authoritative section unavailable.")}</Text>
      <Text style={styles.boundary}>This panel never estimates or mutates rules on the client.</Text>
    </View>
  );
}

export function BattleWorkbenchReadPanel({
  panel,
  snapshot,
  selectedPieceId,
  zh,
  threatMode = "stationary_fire",
  threatEnvelopeOn = true,
  friendlyUnionOn = false,
  enemyUnionOn = false,
  threatFocusSolo = false,
  envelopeSemantics = "per_model",
  predictedRelationsOn = false,
  selectedThreatWeaponId = null,
  pendingPreviewSummary = null,
  onThreatMode,
  onToggleUnion,
  onHideAllThreat,
  onToggleFocusSolo,
  onEnvelopeSemantics,
  onTogglePredictedRelations,
  onThreatWeapon,
  onOpenActions,
  onOpenRules,
  onPreviewFinite,
  canPreview = false,
}: {
  panel: Panel;
  snapshot: Record<string, any> | null;
  selectedPieceId: string | null;
  zh: boolean;
  threatMode?: WorkbenchThreatMode;
  threatEnvelopeOn?: boolean;
  friendlyUnionOn?: boolean;
  enemyUnionOn?: boolean;
  threatFocusSolo?: boolean;
  envelopeSemantics?: ThreatEnvelopeSemanticsV1;
  predictedRelationsOn?: boolean;
  selectedThreatWeaponId?: string | null;
  pendingPreviewSummary?: PendingPreviewSummary | null;
  onThreatMode?: (mode: WorkbenchThreatMode | null) => void;
  onToggleUnion?: (side: "friendly" | "enemy") => void;
  onHideAllThreat?: () => void;
  onToggleFocusSolo?: () => void;
  onEnvelopeSemantics?: (semantics: ThreatEnvelopeSemanticsV1) => void;
  onTogglePredictedRelations?: () => void;
  onThreatWeapon?: (weaponId: string | null) => void;
  onOpenActions?: () => void;
  onOpenRules?: () => void;
  onPreviewFinite?: (actionKey: string) => void;
  canPreview?: boolean;
}) {
  const [probabilityOpen, setProbabilityOpen] = React.useState(false);
  const [predictedOpen, setPredictedOpen] = React.useState(false);
  if (!snapshot) {
    return <Text style={styles.empty}>{zh ? "正在读取当前修订的作战工作台…" : "Loading the current-revision battle workbench…"}</Text>;
  }
  if (panel === "threat") {
    const threat = snapshot.threat;
    if (!threat || threat.coverage === "not_loaded") {
      return <Placeholder title={zh ? "威胁图层" : "Threat layers"} snapshot={snapshot} section="threat" />;
    }
    const selectedUnit = threat.perUnit?.find((entry: any) => (
      entry.unitId === selectedPieceId
      || snapshot.units?.find((unit: any) => unit.id === entry.unitId)
        ?.models?.some((model: any) => model.id === selectedPieceId)
    ));
    const probabilityRows = snapshot.probability?.rows?.filter((entry: any) => entry.attackerUnitId === selectedUnit?.unitId) || [];
    const envelopeModes: WorkbenchThreatMode[] = [
      "stationary_fire",
      "move_then_fire",
      "charge_engagement",
    ];
    const visibleWeapons = (selectedUnit?.weapons || [])
      .filter((weapon: any) => !selectedThreatWeaponId || weapon.weaponId === selectedThreatWeaponId);
    return (
      <ScrollView style={styles.scroll} nestedScrollEnabled>
        <View style={styles.card}>
          <View style={styles.titleRow}><Text style={styles.title}>{zh ? "威胁图层" : "Threat layers"}</Text><StatusPill status={threat.coverage} /></View>
          <Text style={styles.meta}>{zh
            ? "选中单位包络（单选；再点当前项关闭）。叠加层是独立开关，可与包络同时显示。"
            : "Selected-unit envelope (choose one; tap the active chip to clear). Union layers are independent toggles and can render together with the envelope."}</Text>
          <View style={styles.grid}>{envelopeModes.map((mode) => (
            <Pressable
              key={mode}
              accessibilityRole="button"
              accessibilityState={{ selected: threatEnvelopeOn && threatMode === mode }}
              onPress={() => onThreatMode?.(threatEnvelopeOn && threatMode === mode ? null : mode)}
              style={[styles.choice, threatEnvelopeOn && threatMode === mode && styles.choiceActive]}
            >
              <Text style={styles.choiceText}>{threatOverlayModeLabel(mode, zh)}</Text>
            </Pressable>
          ))}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: threatFocusSolo }}
              onPress={() => onToggleFocusSolo?.()}
              style={[styles.choice, threatFocusSolo && styles.choiceActive]}
            >
              <Text style={styles.choiceText}>{zh ? "只看该单位" : "Only this unit"}</Text>
            </Pressable>
          </View>
          <Text style={styles.meta}>{zh
            ? "包络语义（多模型单位）：各模型射程 / 单位联合包络 / 当前可贡献攻击模型——同一投影行的三种展示分组。"
            : "Envelope semantics (multi-model units): per-model ranges / unit envelope / currently contributing attack models — three presentation groupings of the same projection rows."}</Text>
          <View style={styles.grid}>
            {(["per_model", "unit_envelope", "contributing_models"] as ThreatEnvelopeSemanticsV1[])
              .map((semantics) => (
                <Pressable
                  key={semantics}
                  accessibilityRole="button"
                  accessibilityState={{ selected: envelopeSemantics === semantics }}
                  onPress={() => onEnvelopeSemantics?.(semantics)}
                  style={[styles.choice, envelopeSemantics === semantics && styles.choiceActive]}
                >
                  <Text style={styles.choiceText}>{threatOverlaySemanticsLabel(semantics, zh)}</Text>
                </Pressable>
              ))}
          </View>
          <Text style={styles.meta}>{zh
            ? "高级图层（默认关闭，独立开关；「只看该单位」会暂时遮蔽它们）。"
            : "Advanced layers (default off, independent; “Only this unit” masks them while active)."}</Text>
          <View style={styles.grid}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onHideAllThreat?.()}
              style={styles.choice}
            >
              <Text style={styles.choiceText}>{zh ? "隐藏全部威胁" : "Hide all threat"}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: friendlyUnionOn, disabled: threatFocusSolo }}
              disabled={threatFocusSolo}
              onPress={() => onToggleUnion?.("friendly")}
              style={[styles.choice, friendlyUnionOn && styles.choiceActive, threatFocusSolo && styles.disabled]}
            >
              <Text style={styles.choiceText}>{threatOverlayModeLabel("friendly_aggregate", zh)}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: enemyUnionOn, disabled: threatFocusSolo }}
              disabled={threatFocusSolo}
              onPress={() => onToggleUnion?.("enemy")}
              style={[styles.choice, enemyUnionOn && styles.choiceActive, threatFocusSolo && styles.disabled]}
            >
              <Text style={styles.choiceText}>{threatOverlayModeLabel("enemy_aggregate", zh)}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: predictedRelationsOn, disabled: threatFocusSolo }}
              disabled={threatFocusSolo}
              onPress={() => onTogglePredictedRelations?.()}
              style={[styles.choice, predictedRelationsOn && styles.choiceActive, threatFocusSolo && styles.disabled]}
            >
              <Text style={styles.choiceText}>{zh ? "预测关系（一对多/多对一）" : "Predicted relations (1→many / many→1)"}</Text>
            </Pressable>
          </View>
          <Text style={styles.boundary}>{threat.coverageReason}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.subtitle}>{zh ? "精度图例" : "Precision legend"}</Text>
          <Text style={styles.row}>{zh ? "实线 = 精确 · 虚线 = 咨询性界 · 点线 = 未知" : "solid = exact · dashed = advisory bound · dotted = unknown"}</Text>
          <Text style={styles.meta}>{zh
            ? "线框显示（无实心填充）：边缘越亮越粗 = 越多投影来源重叠（仅显示计数）。当前投影只发布咨询性界（partial）；冲锋骰不掷、视线与地形按目标另查。未知永不画成零。"
            : "Wireframe display (no solid fills): brighter/thicker edges = more projected sources overlap (display count only). The current projection publishes advisory bounds (partial) only; the charge die is not rolled and line-of-sight/terrain stay target-specific. Unknown is never drawn as zero."}</Text>
          <Text style={styles.meta}>{zh
            ? "近战接战以冲锋包络（琥珀虚线）表示；伤害技能未按技能发布威胁区域——未投影的如实标注，不画零。"
            : "Melee engagement reads from the charge envelope (amber dashes); damage abilities have no per-ability threat regions — whatever is not projected is labelled honestly, never drawn as zero."}</Text>
        </View>
        {selectedUnit && threatEnvelopeOn && (
          <View style={styles.card}>
            <Text style={styles.subtitle}>{zh ? "武器图层" : "Weapon layer"}</Text>
            <View style={styles.grid}>
              <Pressable accessibilityRole="button" accessibilityState={{ selected: selectedThreatWeaponId === null }} onPress={() => onThreatWeapon?.(null)} style={[styles.choice, selectedThreatWeaponId === null && styles.choiceActive]}><Text style={styles.choiceText}>All</Text></Pressable>
              {(selectedUnit.weapons || []).map((weapon: any) => (
                <Pressable key={weapon.weaponId} accessibilityRole="button" accessibilityState={{ selected: selectedThreatWeaponId === weapon.weaponId }} onPress={() => onThreatWeapon?.(weapon.weaponId)} style={[styles.choice, selectedThreatWeaponId === weapon.weaponId && styles.choiceActive]}>
                  <Text style={styles.choiceText}>{weapon.weaponName}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.meta}>speed {selectedUnit.speed?.printed} → {selectedUnit.speed?.speedInches} in ({selectedUnit.speed?.branch}) · models {selectedUnit.currentModels}</Text>
          </View>
        )}
        {selectedUnit && threatEnvelopeOn && visibleWeapons.map((weapon: any) => (
          <View key={weapon.weaponId} style={styles.card}>
            <View style={styles.titleRow}><Text style={styles.subtitle}>{weapon.weaponName}</Text><StatusPill status={weapon.coverage || "unknown"} /></View>
            <Text style={styles.row}>
              {`range ${value(weapon.printedRangeInches)}${weapon.longRangeChoice ? ` → ${value(weapon.maximumRangeInches)} in (LONG RANGE choice)` : " in"} · stationary ${value(weapon.stationaryRadiusInches)} in · move+fire ${weapon.moveThenAttackRadiusInches === null ? (zh ? "未知（速度未投影）" : "unknown (speed unprojected)") : `${weapon.moveThenAttackRadiusInches} in`}`}
            </Text>
            <Text style={styles.meta}>
              {zh ? "贡献模型" : "contributing models"}: {(weapon.stationaryRegions || []).length} · {(weapon.stationaryRegions || []).map((region: any) => region.modelId).join(", ") || "—"}
            </Text>
            {(weapon.unresolved || []).map((entry: any) => (
              <Text key={String(entry)} style={styles.meta}>• {zh ? "未决" : "unresolved"}: {String(entry)}</Text>
            ))}
          </View>
        ))}
        {selectedUnit && threatEnvelopeOn && threatMode === "charge_engagement" && (
          <View style={styles.card}>
            <View style={styles.titleRow}><Text style={styles.subtitle}>{zh ? "冲锋包络" : "Charge envelope"}</Text><StatusPill status={selectedUnit.charge?.coverage || "unknown"} /></View>
            <Text style={styles.row}>
              {selectedUnit.charge?.minimumRadiusInches === null || selectedUnit.charge?.minimumRadiusInches === undefined
                ? (zh ? "包络未知（速度未投影）" : "Envelope unknown (speed unprojected)")
                : `${selectedUnit.charge.minimumRadiusInches}–${selectedUnit.charge.maximumRadiusInches} in`}
              {" · "}{zh ? "贡献模型" : "contributing models"}: {(selectedUnit.charge?.regions || []).length}
            </Text>
            <Text style={styles.meta}>{value(selectedUnit.charge?.chance, "d6 charge distance not rolled by read query")}</Text>
            {(selectedUnit.charge?.unresolved || []).map((entry: any) => (
              <Text key={String(entry)} style={styles.meta}>• {zh ? "未决" : "unresolved"}: {String(entry)}</Text>
            ))}
            <Text style={styles.boundary}>{zh
              ? "包络只是投影范围；冲锋是否合法只能由权威 Preview 判定。"
              : "The envelope is a projected bound only; only an authoritative Preview decides whether a charge is legal."}</Text>
          </View>
        )}
        {([["friendly", friendlyUnionOn], ["enemy", enemyUnionOn]] as const)
          .filter(([, on]) => on)
          .map(([side]) => {
            const aggregate = threat.aggregates?.[side];
            if (!aggregate) return null;
            return (
              <View key={side} style={styles.card}>
                <View style={styles.titleRow}>
                  <Text style={styles.subtitle}>{side === "friendly" ? (zh ? "我方叠加层" : "Friendly union") : (zh ? "敌方叠加层" : "Enemy union")}</Text>
                  <StatusPill status={aggregate.coverage || "unknown"} />
                </View>
                <Text style={styles.row}>
                  {(aggregate.unitIds || []).length} {zh ? "单位" : "units"} · {(aggregate.regions || []).length} {zh ? "投影区域" : "projected regions"}
                </Text>
                <Text style={styles.meta}>{(aggregate.unitIds || []).join(", ") || "—"}</Text>
                <Text style={styles.boundary}>{zh
                  ? "叠加层（高级图层，默认关闭）把各单位的原地/走打/冲锋投影区域并列显示；边缘越亮越粗代表越多投影来源重叠（仅为显示计数）。覆盖计数不是概率、伤害或预期威胁。"
                  : "The union (advanced layer, default off) draws each unit's stationary / move+fire / charge projected regions together; brighter/thicker edges mean more projected sources overlap (display count only). Coverage count is not probability, damage, or expected threat."}</Text>
              </View>
            );
          })}
        <View style={styles.card}>
          <Text style={styles.subtitle}>{zh ? "覆盖依赖" : "Coverage dependencies"}</Text>
          {Object.entries(threat.dependencies || {}).map(([key, entry]) => <Text key={key} style={styles.row}>• {key}: {value(entry)}</Text>)}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: predictedOpen }}
          onPress={() => setPredictedOpen((current) => !current)}
          style={styles.sheetButton}
        >
          <Text style={styles.choiceText}>{zh ? "预测交互对比" : "Predicted interactions"}</Text>
        </Pressable>
        {predictedOpen && (
          <PredictedInteractionCard
            snapshot={snapshot}
            threat={threat}
            unitId={selectedUnit?.unitId || null}
            probabilityRows={probabilityRows}
            pendingPreviewSummary={pendingPreviewSummary}
            zh={zh}
          />
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: probabilityOpen }}
          onPress={() => setProbabilityOpen((current) => !current)}
          style={styles.sheetButton}
        >
          <Text style={styles.choiceText}>{zh ? "对抗概率" : "Matchup probability"}</Text>
        </Pressable>
        {probabilityOpen && <ProbabilitySheet rows={probabilityRows} snapshot={snapshot} zh={zh} />}
      </ScrollView>
    );
  }
  if (panel === "markers") {
    const palette = snapshot.tokenMarkerActions;
    if (!palette || palette.coverage === "not_loaded") {
      return <Placeholder title={zh ? "Token / Marker" : "Token / Marker"} snapshot={snapshot} section="tokenMarkerActions" />;
    }
    const denominator = palette.ruleGraphIndex || {};
    const current = palette.currentLegalSpace || {};
    return (
      <ScrollView style={styles.scroll} nestedScrollEnabled>
        <View style={styles.card}>
          <View style={styles.titleRow}><Text style={styles.title}>Token / Marker</Text><StatusPill status={palette.coverage} /></View>
          <Text style={styles.meta}>FAQ graph {denominator.nodeCount || 0} nodes / {denominator.edgeCount || 0} edges · base graph {denominator.referencedBaseNodeCount || 0} / {denominator.referencedBaseEdgeCount || 0}</Text>
          <Text style={styles.row}>{denominator.faqTokenMarkerEntryCount || 0} FAQ entries / {denominator.faqTokenMarkerAtomCount || 0} FAQ atoms · {denominator.directlyNamedTokenMarkerAtomCount || 0} base named atoms · {denominator.genericTokenMarkerPrimitiveAtomCount || 0} base primitives</Text>
          <Text style={styles.meta}>{zh ? "这些规则集合会重叠，不会相加当作可点击动作。" : "These overlapping rule sets are not summed as clickable actions."}</Text>
          <Text style={styles.row}>{zh ? "当前局面" : "Current position"}: {current.classifiedCount || 0} {zh ? "可分类" : "classified"} · {current.enabledForProposalCount || 0} {zh ? "可发起" : "enabled"} · {current.unclassifiedCount || 0} {zh ? "未分类/禁用" : "unclassified/disabled"} · {current.nonTokenMarkerEntryCount || 0} {zh ? "其他合法动作" : "other legal actions"}</Text>
          <Text style={styles.boundary}>{palette.coverageReason} · {denominator.binding?.status || "unknown binding"}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.subtitle}>{zh ? "完整生命周期动作类型" : "Complete lifecycle verbs"}</Text>
          {(palette.lifecycle || []).map((entry: any) => <Text key={entry.verb} style={styles.row}>• {entry.verb} — {entry.description}</Text>)}
        </View>
        {(palette.actions || []).map((entry: any) => (
          <View key={entry.entryId} style={styles.card}>
            <View style={styles.titleRow}><Text style={styles.subtitle}>{entry.verb} · {entry.type}</Text><StatusPill status={entry.coverage} /></View>
            <Text style={styles.row}>{entry.label}</Text>
            <Text style={styles.meta}>source {value(entry.source?.ability || entry.source?.cardId || entry.source?.unitId || entry.source?.pieceId || entry.source?.executorId, "rules")}</Text>
            <Text style={styles.meta}>controller {value(entry.controller)} · duration {value(entry.duration, "not projected")} · stack {value(entry.stackPolicy, entry.unique === true ? "unique" : "not projected")}</Text>
            <Text style={styles.meta}>trigger {value(entry.trigger, "not projected")} · cleanup {value(entry.cleanupTiming, "not projected")}</Text>
            <Pressable
              disabled={entry.enabledForProposal !== true
                || (entry.entryKind === "finite" && !canPreview)}
              onPress={() => entry.entryKind === "finite" ? onPreviewFinite?.(entry.actionKey) : onOpenActions?.()}
              style={[styles.sheetButton, (entry.enabledForProposal !== true
                || (entry.entryKind === "finite" && !canPreview)) && styles.disabled]}
            >
              <Text style={styles.choiceText}>{entry.entryKind === "finite" ? (zh ? "生成权威 Preview" : "Authoritative Preview") : (zh ? "在 Actions 编辑参数" : "Edit parameters in Actions")}</Text>
            </Pressable>
            <Text style={styles.meta}>{entry.bindingStatus} · {entry.enabledForProposal ? "proposal enabled" : "display only"}</Text>
          </View>
        ))}
        {(palette.unsupported || []).map((entry: any) => (
          <View key={entry.entryId} style={styles.unsupported}>
            <Text style={styles.row}>{entry.actionType || entry.entryId}</Text>
            <Text style={styles.meta}>{zh ? "缺少" : "Missing"}: {(entry.missingFields || []).join(", ")}; fail-closed</Text>
          </View>
        ))}
        {!(palette.actions || []).length && !(palette.unsupported || []).length && (
          <Text style={styles.empty}>{zh ? "当前修订没有 Token/Marker 合法动作；规则生命周期类型仍完整列于上方。" : "No Token/Marker action is legal at this revision; the complete lifecycle verb set remains listed above."}</Text>
        )}
        <WriteSheetCard snapshot={snapshot} zh={zh} onOpenActions={onOpenActions} />
      </ScrollView>
    );
  }
  if (panel === "unit") {
    const unit = snapshot.units?.find((entry: any) => (
      entry.id === selectedPieceId || entry.models?.some((model: any) => model.id === selectedPieceId)
    )) || null;
    if (!unit) return <Text style={styles.empty}>{zh ? "在战场上选择一个单位查看资料。" : "Select a battlefield unit to inspect it."}</Text>;
    return (
      <ScrollView style={styles.scroll} nestedScrollEnabled>
        <View style={styles.card}>
          <View style={styles.titleRow}><Text style={styles.title}>{unit.name}</Text><StatusPill status={unit.inspectionCoverage} /></View>
          <Text style={styles.meta}>{unit.faction || "unknown faction"} · {unit.location} · {unit.currentModels}/{unit.maxModels} models</Text>
          <View style={styles.grid}>
            <Text style={styles.fact}>HP/model {value(unit.hpPerModel)}</Text>
            <Text style={styles.fact}>Shield/model {value(unit.shieldPerModel)}</Text>
            <Text style={styles.fact}>Damage {value(unit.damage)}</Text>
            <Text style={styles.fact}>Remaining {value(unit.remainingDurability)}</Text>
            <Text style={styles.fact}>Supply {value(unit.currentSupply)}</Text>
            <Text style={styles.fact}>Minerals {value(unit.mineralCost)}</Text>
          </View>
        </View>
        <View style={styles.card}>
          <Text style={styles.subtitle}>{zh ? "已装升级" : "Installed upgrades"}</Text>
          {(unit.upgrades || []).filter((entry: any) => entry.selected).map((entry: any) => (
            <Text key={entry.id} style={styles.row}>• {entry.name}{entry.description ? ` — ${entry.description}` : ""}</Text>
          ))}
          {!(unit.upgrades || []).some((entry: any) => entry.selected) && <Text style={styles.muted}>None projected</Text>}
        </View>
        <View style={styles.card}>
          <Text style={styles.subtitle}>{zh ? "武器与能力" : "Weapons & abilities"}</Text>
          {(unit.weapons || []).map((entry: any) => <Text key={entry.id} style={styles.row}>• {entry.name} · range {value(entry.range)} · hit {value(entry.hit)} · dmg {value(entry.dmg)}</Text>)}
          {(unit.abilities || []).map((entry: any, index: number) => <Text key={entry.id || index} style={styles.row}>• {value(entry.name || entry.id || entry.effect)}</Text>)}
        </View>
        <Pressable onPress={() => setProbabilityOpen((value) => !value)} style={styles.sheetButton}>
          <Text style={styles.choiceText}>{zh ? "打开对抗概率" : "Open matchup probability"}</Text>
        </Pressable>
        {probabilityOpen && (
          <ProbabilitySheet
            rows={(snapshot.probability?.rows || []).filter((entry: any) => entry.attackerUnitId === unit.id)}
            snapshot={snapshot}
            zh={zh}
          />
        )}
        <RulesQuickViewCard snapshot={snapshot} selectedPieceId={selectedPieceId}
          zh={zh} onOpenRules={onOpenRules} />
        <WriteSheetCard snapshot={snapshot} zh={zh} onOpenActions={onOpenActions} />
        <Text style={styles.boundary}>Viewer-scoped authoritative projection · r{value(snapshot.stateRevision)} · client mutation disabled</Text>
      </ScrollView>
    );
  }

  const scenario = snapshot.scenario || {};
  const deployment = snapshot.deployment || {};
  return (
    <ScrollView style={styles.scroll} nestedScrollEnabled>
      <View style={styles.card}>
        <View style={styles.titleRow}><Text style={styles.title}>{zh ? "战局状态" : "Battle status"}</Text><StatusPill status={value(snapshot.coverage?.score?.status, "unknown")} /></View>
        <Text style={styles.meta}>Round {value(scenario.round)} · {value(scenario.phase)} · active {value(scenario.activeSideKey)}</Text>
        {(snapshot.scoreboard || []).map((entry: any) => <Text key={entry.sideKey} style={styles.score}>{entry.playerName}: {entry.score}</Text>)}
      </View>
      <View style={styles.card}>
        <Text style={styles.subtitle}>{zh ? "Scenario" : "Scenario"}</Text>
        <Text style={styles.row}>{value(scenario.mission?.name || scenario.mission?.id, "Mission not projected")}</Text>
        <Text style={styles.row}>{value(scenario.deployment?.name || scenario.deployment?.id, "Deployment not projected")}</Text>
        <Text style={styles.meta}>{scenario.map?.widthInches || "?"} × {scenario.map?.heightInches || "?"} in · {scenario.map?.terrainCount || 0} terrain · {scenario.map?.markerCount || 0} markers</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.subtitle}>{zh ? "部署 / 预备队" : "Deployment / reserves"}</Text>
        <Text style={styles.row}>Battlefield: {(deployment.battlefield || []).join(", ") || "—"}</Text>
        <Text style={styles.row}>Reserve: {(deployment.reserve || []).join(", ") || "—"}</Text>
        <Text style={styles.row}>Undeployed: {(deployment.undeployed || []).join(", ") || "—"}</Text>
        <Text style={styles.row}>Destroyed: {(deployment.destroyed || []).join(", ") || "—"}</Text>
      </View>
      <ScoreForecastCard snapshot={snapshot} zh={zh} onOpenActions={onOpenActions}
        onPreviewFinite={onPreviewFinite} canPreview={canPreview} />
      <RulesQuickViewCard snapshot={snapshot} selectedPieceId={selectedPieceId}
        zh={zh} onOpenRules={onOpenRules} />
      <WriteSheetCard snapshot={snapshot} zh={zh} onOpenActions={onOpenActions} />
      <Text style={styles.boundary}>Server-owned forecast and exact room-pinned rules · no client scoring calculation or compatibility fallback</Text>
    </ScrollView>
  );
}

function ScoreForecastCard({ snapshot, zh, onOpenActions, onPreviewFinite, canPreview }: {
  snapshot: Record<string, any>;
  zh: boolean;
  onOpenActions?: () => void;
  onPreviewFinite?: (actionKey: string) => void;
  canPreview: boolean;
}) {
  const forecast = snapshot.scoreForecast;
  if (!forecast || forecast.coverage === "not_loaded") return null;
  const projected = forecast.projectedScores || {};
  const entry = forecast.scoreWriteEntry;
  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.subtitle}>{zh ? "若现在结束本回合" : "If the round ended now"}</Text>
        <StatusPill status={`${forecast.forecastMode} / ${forecast.coverage}`} />
      </View>
      {(forecast.currentScores || []).map((score: any) => (
        <Text key={score.sideKey} style={styles.score}>
          {score.sideKey}: {score.score} → {value(projected[score.sideKey], "?")}
        </Text>
      ))}
      {(forecast.branches || []).slice(0, 2).map((branch: any) => (
        <Text key={branch.branchId} style={styles.row}>• {branch.classification}: {branch.label}</Text>
      ))}
      {!!forecast.unresolved?.length && (
        <Text style={styles.meta}>{zh ? "未决" : "Unresolved"}: {forecast.unresolved.join(", ")}</Text>
      )}
      <Text style={styles.boundary}>{zh
        ? "预测只读，不掷骰、不推进阶段；分数变更必须由当前 LegalSpace 动作写回。"
        : "Forecast is read-only: it rolls no dice and advances no phase. Score changes require the current LegalSpace action."}</Text>
      {entry && (
        <Pressable
          disabled={entry.entryKind === "finite"
            ? entry.enabledForProposal !== true || !canPreview : false}
          onPress={() => entry.entryKind === "finite"
            ? onPreviewFinite?.(entry.actionKey) : onOpenActions?.()}
          style={[styles.sheetButton, entry.entryKind === "finite"
            && (entry.enabledForProposal !== true || !canPreview) && styles.disabled]}
        >
          <Text style={styles.choiceText}>{entry.entryKind === "finite"
            ? (zh ? "生成计分 Preview" : "Preview scoring action")
            : (zh ? "在 Actions 填写计分参数" : "Edit scoring action")}</Text>
        </Pressable>
      )}
    </View>
  );
}

function RulesQuickViewCard({ snapshot, selectedPieceId, zh, onOpenRules }: {
  snapshot: Record<string, any>;
  selectedPieceId: string | null;
  zh: boolean;
  onOpenRules?: () => void;
}) {
  const quick = snapshot.rulesQuickView;
  if (!quick || quick.coverage === "not_loaded") return null;
  const unit = (quick.unitContexts || []).find((entry: any) => (
    entry.pieceId === selectedPieceId || entry.unitId === selectedPieceId
      || snapshot.units?.find((candidate: any) => candidate.id === entry.pieceId)
        ?.models?.some((model: any) => model.id === selectedPieceId)
  ));
  const rows = unit?.actionRefs || quick.actionContexts || [];
  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.subtitle}>{zh ? "上下文规则速览" : "Contextual rules quick view"}</Text>
        <StatusPill status={quick.coverage} />
      </View>
      <Text style={styles.row}>{unit?.name || (zh ? "当前局面" : "Current position")} · {rows.length} {zh ? "个合法动作关联" : "legal action links"}</Text>
      {rows.slice(0, 4).map((entry: any) => (
        <Text key={entry.entryId} style={styles.meta}>• {entry.actionType || entry.entryId} · {entry.ruleAtomIds?.length || 0} atoms</Text>
      ))}
      {(unit?.keywords || []).slice(0, 5).map((entry: any) => (
        <Text key={entry.name} style={styles.meta}>• {entry.name}: {entry.coverage}</Text>
      ))}
      <Text style={styles.boundary}>{quick.coverageReason} · {quick.binding?.status}</Text>
      <Pressable disabled={!quick.rulesIdentity?.rulesDisplayRef || !onOpenRules}
        onPress={onOpenRules}
        style={[styles.sheetButton, (!quick.rulesIdentity?.rulesDisplayRef || !onOpenRules)
          && styles.disabled]}>
        <Text style={styles.choiceText}>{zh ? "打开房间锁定规则" : "Open room-pinned rules"}</Text>
      </Pressable>
    </View>
  );
}

function WriteSheetCard({ snapshot, zh, onOpenActions }: {
  snapshot: Record<string, any>;
  zh: boolean;
  onOpenActions?: () => void;
}) {
  const sheet = snapshot.writeSheet;
  if (!sheet || sheet.coverage === "not_loaded") return null;
  const fields = Object.values(sheet.fields || {}) as any[];
  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.subtitle}>{zh ? "权威对战写表" : "Authoritative battle sheet"}</Text>
        <StatusPill status="LegalSpace" />
      </View>
      <View style={styles.grid}>
        {fields.map((entry) => (
          <View key={entry.field} style={styles.writeCell}>
            <Text style={styles.fact}>{entry.field}</Text>
            <Text style={styles.meta}>{entry.currentLegalActionCount} current actions</Text>
          </View>
        ))}
      </View>
      <Text style={styles.boundary}>{zh ? "伤害、护盾、伤亡、状态、部署、计分和 Token/Marker 都由规则动作写回；禁止直接改数字。" : "Damage, shields, casualties, status, deployment, score and Token/Marker are written by rules actions; direct number edits are disabled."}</Text>
      <Pressable disabled={sheet.coverage === "quarantined"} onPress={onOpenActions}
        style={[styles.sheetButton, sheet.coverage === "quarantined" && styles.disabled]}>
        <Text style={styles.choiceText}>{zh ? "打开权威 Actions" : "Open authoritative Actions"}</Text>
      </Pressable>
    </View>
  );
}

function PredictedInteractionCard({ snapshot, threat, unitId, probabilityRows, pendingPreviewSummary, zh }: {
  snapshot: Record<string, any>;
  threat: Record<string, any>;
  unitId: string | null;
  probabilityRows: any[];
  pendingPreviewSummary: PendingPreviewSummary | null;
  zh: boolean;
}) {
  const unitNames = new Map((snapshot.units || []).map((unit: any) => [unit.id, unit.name]));
  const relationships = (threat.relationships || [])
    .filter((entry: any) => entry.attackerUnitId === unitId);
  const incoming = (threat.relationships || [])
    .filter((entry: any) => entry.targetUnitId === unitId
      && entry.attackerUnitId !== unitId);
  const probabilityByTarget = new Map<string, any[]>();
  for (const row of probabilityRows) {
    const list = probabilityByTarget.get(row.targetUnitId) || [];
    list.push(row);
    probabilityByTarget.set(row.targetUnitId, list);
  }
  const sourceActionRefs = Array.isArray(threat.sourceActionRefs)
    ? threat.sourceActionRefs : [];
  return (
    <View style={styles.sheet}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{zh ? "预测交互对比" : "Predicted interactions"}</Text>
        <StatusPill status={value(snapshot.probability?.coverage, "not_loaded")} />
      </View>
      {!unitId ? (
        <Text style={styles.muted}>{zh
          ? "选择一个场上单位后与每个敌方单位对比。"
          : "Select a battlefield unit to compare against each enemy unit."}</Text>
      ) : relationships.length === 0 ? (
        <Text style={styles.muted}>{zh
          ? "没有投影到对立的场上单位；预测交互为未知（不是零）。"
          : "No opposing battlefield units are projected; predicted interactions are unknown (not zero)."}</Text>
      ) : (
        <Text style={styles.subtitle}>{zh
          ? `对出去向（一对多）：${value(unitNames.get(unitId), unitId)} → 每个敌方单位`
          : `Outgoing (one → many): ${value(unitNames.get(unitId), unitId)} → each enemy unit`}</Text>
      )}
      {!unitId || relationships.length === 0 ? null : relationships.map((relation: any) => {
        const rows = probabilityByTarget.get(relation.targetUnitId) || [];
        const targetName = value(unitNames.get(relation.targetUnitId), relation.targetUnitId);
        const distance = Number(relation.baseEdgeDistanceMilliInches);
        return (
          <View key={relation.targetUnitId} style={styles.probabilityRow}>
            <View style={styles.titleRow}>
              <Text style={styles.row}>→ {targetName}</Text>
              <StatusPill status={relation.coverage || "unknown"} />
            </View>
            <Text style={styles.meta}>
              {zh ? "基座边缘距离" : "base edge"} {Number.isFinite(distance) ? `${(distance / 1000).toFixed(1)} in` : "unknown"}
              {" · "}{zh ? "原地可及武器" : "stationary weapons"}: {(relation.stationaryWeaponIds || []).length}
              {" · "}{zh ? "走打可及武器" : "move+fire weapons"}: {(relation.moveThenFireWeaponIds || []).length}
              {" · "}{zh ? "冲锋" : "charge"}: {relation.chargeCandidate === true
                ? (zh ? "在包络内（候选）" : "inside envelope (candidate)")
                : (zh ? "包络外/未知" : "outside envelope / unknown")}
            </Text>
            {rows.map((row: any) => (
              <Text key={row.queryId} style={styles.meta}>
                • {row.weaponName}: E[dmg] {Number(row.result?.expectedDamage ?? 0).toFixed(2)}
                {" · "}P(≥1) {(100 * Number(row.result?.probabilityAtLeastOneDamage ?? 0)).toFixed(1)}%
                {" · "}{zh ? "减员" : "casualty"} {row.result?.casualtyProbability === null
                  || row.result?.casualtyProbability === undefined
                  ? (zh ? "未知（多模型分配）" : "unknown (multi-model allocation)")
                  : `${(100 * Number(row.result.casualtyProbability)).toFixed(1)}%`}
                {" · "}{row.coverage}
              </Text>
            ))}
            {!rows.length && (
              <Text style={styles.meta}>{zh
                ? "该目标没有兼容的攻击概率行（not_loaded/不兼容）。"
                : "No compatible attack-probability row for this target (not_loaded/incompatible)."}</Text>
            )}
            {(relation.unresolved || []).length > 0 && (
              <Text style={styles.meta}>{zh ? "未决" : "unresolved"}: {(relation.unresolved || []).join(", ")}</Text>
            )}
          </View>
        );
      })}
      {unitId ? (
        <View style={styles.probabilityRow}>
          <Text style={styles.subtitle}>{zh
            ? `来袭关系（多对一）：每个敌方攻击者 → ${value(unitNames.get(unitId), unitId)}`
            : `Incoming (many → one): each enemy attacker → ${value(unitNames.get(unitId), unitId)}`}</Text>
          {incoming.length === 0 ? (
            <Text style={styles.muted}>{zh
              ? "当前投影没有以来袭方向指向所选单位的关系；未知（不是零）。"
              : "No projected relation targets the selected unit; incoming threat is unknown (not zero)."}</Text>
          ) : incoming.map((relation: any) => {
            const distance = Number(relation.baseEdgeDistanceMilliInches);
            return (
              <Text key={`incoming:${relation.attackerUnitId}`} style={styles.meta}>
                ← {value(unitNames.get(relation.attackerUnitId), relation.attackerUnitId)}
                {" · "}{zh ? "基座边缘距离" : "base edge"} {Number.isFinite(distance) ? `${(distance / 1000).toFixed(1)} in` : "unknown"}
                {" · "}{zh ? "原地可及武器" : "stationary weapons"}: {(relation.stationaryWeaponIds || []).length}
                {" · "}{zh ? "走打可及武器" : "move+fire weapons"}: {(relation.moveThenFireWeaponIds || []).length}
                {" · "}{zh ? "冲锋" : "charge"}: {relation.chargeCandidate === true
                  ? (zh ? "在包络内（候选）" : "inside envelope (candidate)")
                  : (zh ? "包络外/未知" : "outside envelope / unknown")}
                {" · "}{relation.coverage || "unknown"}
              </Text>
            );
          })}
        </View>
      ) : null}
      <Text style={styles.meta}>
        {zh ? "LegalSpace 动作引用" : "LegalSpace action refs"}: {sourceActionRefs.length}
        {" · "}r{value(snapshot.stateRevision)}
      </Text>
      <Text style={styles.meta}>
        {pendingPreviewSummary
          ? (zh
            ? `当前密封 Preview：${value(pendingPreviewSummary.actionType)} · ${pendingPreviewSummary.eventCount} 事件 · 待随机：${pendingPreviewSummary.chancePending ? "是" : "否"} —— 预测不等于确认；只有 Apply 写入状态。`
            : `Current sealed Preview: ${value(pendingPreviewSummary.actionType)} · ${pendingPreviewSummary.eventCount} events · chance pending: ${pendingPreviewSummary.chancePending ? "yes" : "no"} — prediction is not confirmation; only Apply writes state.`)
          : (zh
            ? "本客户端当前没有密封 Preview；预测只引用已加载修订。"
            : "No sealed Preview on this client; predictions reference only the loaded revision.")}
      </Text>
      <Text style={styles.boundary}>
        {zh
          ? "火力区交换（原地/走打输出交换对比）：当前客户端投影未暴露该估计（仅 Agent 侧 combat-estimation 拥有 fire_zone_exchange）；此处如实显示未知，绝不当零。"
          : "Fire-zone exchange (stationary vs move+fire output trade): not exposed by the current client projection (only the agent-side combat-estimation runtime owns fire_zone_exchange); shown honestly as unknown, never zero."}
      </Text>
      <Text style={styles.boundary}>
        {zh
          ? "对比只读：距离与可及武器来自威胁关系收据，伤害分布来自攻击概率收据；不掷骰、不补算、不暗示动作合法。"
          : "Read-only comparison: distances and reachable weapons come from threat relationship receipts, damage distributions from attack-probability receipts; no dice, no recomputation, no implied legality."}
      </Text>
    </View>
  );
}

function ProbabilitySheet({ rows, snapshot, zh }: { rows: any[]; snapshot: Record<string, any>; zh: boolean }) {
  const unitNames = new Map((snapshot.units || []).map((unit: any) => [unit.id, unit.name]));
  return (
    <View style={styles.sheet}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{zh ? "当前规则概率" : "Current-rules probability"}</Text>
        <StatusPill status={value(snapshot.probability?.coverage, "not_loaded")} />
      </View>
      {rows.slice(0, 16).map((entry: any) => (
        <View key={entry.queryId} style={styles.probabilityRow}>
          <Text style={styles.row}>{entry.weaponName} → {value(unitNames.get(entry.targetUnitId), entry.targetUnitId)}</Text>
          <Text style={styles.meta}>E[dmg] {Number(entry.result.expectedDamage || 0).toFixed(2)} · P(dmg) {(100 * Number(entry.result.probabilityAtLeastOneDamage || 0)).toFixed(1)}% · casualty {entry.result.casualtyProbability === null ? "conditional" : `${(100 * entry.result.casualtyProbability).toFixed(1)}%`} · {entry.coverage}</Text>
        </View>
      ))}
      {!rows.length && <Text style={styles.muted}>{zh ? "当前选择没有兼容目标/武器分布。" : "No compatible target/weapon distribution for this selection."}</Text>}
      <Text style={styles.boundary}>Exact finite D6 math under listed assumptions; unresolved effects remain partial. No dice are rolled.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { maxHeight: 610 },
  card: { borderRadius: 10, padding: 11, marginBottom: 8, backgroundColor: "#0f172a", borderWidth: 1, borderColor: "#334155", gap: 7 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { flex: 1, color: "#e2e8f0", fontSize: 13, fontWeight: "900" },
  subtitle: { color: "#cbd5e1", fontSize: 11, fontWeight: "900" },
  meta: { color: "#64748b", fontSize: 10, lineHeight: 15, fontFamily: "monospace" },
  row: { color: "#cbd5e1", fontSize: 11, lineHeight: 17 },
  copy: { color: "#cbd5e1", fontSize: 12, lineHeight: 18 },
  muted: { color: "#64748b", fontSize: 11 },
  empty: { color: "#64748b", fontSize: 12, lineHeight: 18, paddingVertical: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  fact: { color: "#cbd5e1", fontSize: 10, minWidth: 96, padding: 6, backgroundColor: "#020617", borderRadius: 6 },
  score: { color: "#67e8f9", fontSize: 15, fontWeight: "900" },
  pill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: "#22d3ee" },
  pillText: { color: "#67e8f9", fontSize: 9, fontWeight: "900" },
  choice: { minHeight: 40, justifyContent: "center", paddingHorizontal: 9, borderRadius: 7, borderWidth: 1, borderColor: "#475569", backgroundColor: "#172554" },
  choiceActive: { borderColor: "#22d3ee", backgroundColor: "#164e63" },
  choiceText: { color: "#f8fafc", fontSize: 10, fontWeight: "800" },
  sheetButton: { minHeight: 44, justifyContent: "center", alignItems: "center", marginBottom: 8, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: "#a78bfa", backgroundColor: "#312e81" },
  sheet: { borderRadius: 10, padding: 11, marginBottom: 8, backgroundColor: "#1e1b4b", borderWidth: 1, borderColor: "#a78bfa", gap: 7 },
  probabilityRow: { borderTopWidth: 1, borderTopColor: "#3730a3", paddingTop: 7, gap: 3 },
  writeCell: { minWidth: 100, padding: 6, borderRadius: 6, backgroundColor: "#020617" },
  unsupported: { borderRadius: 10, padding: 11, marginBottom: 8, borderWidth: 1, borderColor: "#ef4444", backgroundColor: "#450a0a", gap: 5 },
  disabled: { opacity: 0.45 },
  boundary: { color: "#94a3b8", fontSize: 10, lineHeight: 16 },
});
