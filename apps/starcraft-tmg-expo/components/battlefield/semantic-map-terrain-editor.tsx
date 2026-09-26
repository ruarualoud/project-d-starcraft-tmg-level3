// Ticket 24 / Slices 254-R3–254-R5 — semantic-map tabletop terrain editor.
//
// Deterministic seeded layout generation plus manual editing (add, drag,
// nudge, rotate, change type/style, disable, remove) over the official-
// guideline terrain library. A live audit panel exposes spacing, count
// targets, complete-base transit, mission reachability and a certification
// PREVIEW badge. The preview is editor-only and never claims Rules authority;
// room-bound certification stays with the backend contracts this slice does
// not call. Theme tokens are presentation-only: switching themes restyles
// pieces and underlay without touching geometry or terrain semantics.

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, { G, Line, Path, Rect } from "react-native-svg";

import {
  SEMANTIC_CLASS_PRESENTATION,
  SEMANTIC_THEME_IDS,
  applyOfficialCompetitiveMapTerrainEditorOperationV1,
  auditOfficialCompetitiveMapTerrainLayoutV1,
  generateSeededTerrainLayoutV1,
  semanticThemeClassTokens,
  terrainThemeForSeedV1,
  type SemanticGeometryBindingV1,
  type SemanticLang,
  type TerrainLibraryV1,
} from "../../lib/level3/semantic-map-terrain-v1";

type LayoutV1 = ReturnType<typeof generateSeededTerrainLayoutV1>;
type PieceV1 = LayoutV1["pieces"][number];
type OperationV1 = Parameters<
  typeof applyOfficialCompetitiveMapTerrainEditorOperationV1>[2];
type AuditV1 = ReturnType<typeof auditOfficialCompetitiveMapTerrainLayoutV1>;

export interface SemanticMapTerrainEditorTestApi {
  applyOperation: (operation: OperationV1) => void;
  getLayout: () => LayoutV1 | null;
  getAudit: () => AuditV1 | null;
}

const BOARD_SCALE = 10; // svg units per inch

function pieceThemeTokens(piece: PieceV1, tokens: Record<string, {
  fill: string; stroke: string;
}>): { fill: string; stroke: string } {
  const fallback = { fill: "#334155", stroke: "#94a3b8" };
  if (piece.terrainKind === "grass") return tokens.grass_sight || fallback;
  if (piece.terrainKind === "impassable") {
    return tokens.impassable_void || tokens.impassable_water || fallback;
  }
  if (piece.standableHorizontalSurface) {
    return tokens.standable_high_ground || fallback;
  }
  return tokens.ordinary_cover || fallback;
}

function bindingRegionSvgPath(
  region: SemanticGeometryBindingV1["regions"][number],
  widthInches: number,
  heightInches: number,
): string {
  if (region.geometry.kind !== "polygon") return "";
  return region.geometry.rings.map((ring) => ring.map((point, index) => {
    const x = (point.x / 1000) * widthInches * BOARD_SCALE;
    const y = (1 - point.y / 1000) * heightInches * BOARD_SCALE;
    return `${index === 0 ? "M" : "L"}${x},${y}`;
  }).join(" ") + " Z").join(" ");
}

function PieceHandle({
  piece,
  centre,
  boardWidthInches,
  boardHeightInches,
  boardPixels,
  selected,
  onSelect,
  onDrag,
  onDrop,
}: {
  piece: PieceV1;
  centre: { x: number; y: number };
  boardWidthInches: number;
  boardHeightInches: number;
  boardPixels: { current: { width: number; height: number } };
  selected: boolean;
  onSelect: () => void;
  onDrag: (dxInches: number, dyInches: number) => void;
  onDrop: (dxInches: number, dyInches: number) => void;
}) {
  const toInches = (dxPx: number, dyPx: number) => {
    const size = boardPixels.current;
    if (!size.width || !size.height) return { dx: 0, dy: 0 };
    return {
      dx: (dxPx / size.width) * boardWidthInches,
      dy: -(dyPx / size.height) * boardHeightInches,
    };
  };
  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_event, gesture) => (
      Math.abs(gesture.dx) + Math.abs(gesture.dy) > 2),
    onPanResponderGrant: onSelect,
    onPanResponderMove: (_event, gesture) => {
      const delta = toInches(gesture.dx, gesture.dy);
      onDrag(delta.dx, delta.dy);
    },
    onPanResponderRelease: (_event, gesture) => {
      const delta = toInches(gesture.dx, gesture.dy);
      if (Math.abs(delta.dx) < 0.05 && Math.abs(delta.dy) < 0.05) onSelect();
      else onDrop(delta.dx, delta.dy);
    },
    onPanResponderTerminate: () => onDrop(0, 0),
  })).current;

  const footprintWidth = Math.max(0.1,
    piece.footprintInches.xMax - piece.footprintInches.xMin);
  const footprintHeight = Math.max(0.1,
    piece.footprintInches.yMax - piece.footprintInches.yMin);
  return (
    <View
      {...panResponder.panHandlers}
      testID={`terrain-piece-handle-${piece.pieceId}`}
      accessibilityRole="button"
      accessibilityLabel={`Terrain piece ${piece.pieceId}`}
      style={[styles.pieceHandle, {
        left: `${(centre.x / boardWidthInches) * 100}%`,
        top: `${(1 - centre.y / boardHeightInches) * 100}%`,
        width: `${(footprintWidth / boardWidthInches) * 100}%`,
        height: `${(footprintHeight / boardHeightInches) * 100}%`,
      }, selected && styles.pieceHandleSelected]} />
  );
}

export function SemanticMapTerrainEditor({
  library,
  binding = null,
  engagementScale = "Standard",
  initialThemeId = null,
  initialSeedText = "lost-temple-standard-a",
  artSource = null,
  lang = "en",
  registerTestApi = null,
}: {
  library: TerrainLibraryV1;
  binding?: SemanticGeometryBindingV1 | null;
  engagementScale?: string;
  initialThemeId?: string | null;
  initialSeedText?: string;
  artSource?: number | { uri: string } | null;
  lang?: SemanticLang;
  registerTestApi?: ((api: SemanticMapTerrainEditorTestApi) => void) | null;
}) {
  const zh = lang === "zh";
  const [themeId, setThemeId] = useState<string>(() => initialThemeId
    || (binding ? terrainThemeForSeedV1(library, binding.seedId) : null)
    || "brood_war_jungle");
  const [seedText, setSeedText] = useState(initialSeedText);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [layout, setLayout] = useState<LayoutV1 | null>(() => {
    try {
      return generateSeededTerrainLayoutV1(library, {
        engagementScale, seedText: initialSeedText,
        semanticBinding: binding || undefined,
      });
    } catch {
      return null;
    }
  });
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [underlayVisible, setUnderlayVisible] = useState(true);
  const [dragPreview, setDragPreview] = useState<{
    pieceId: string; dxInches: number; dyInches: number;
  } | null>(null);
  const boardPixels = useRef({ width: 0, height: 0 });

  const generate = (seed: string) => {
    try {
      const next = generateSeededTerrainLayoutV1(library, {
        engagementScale, seedText: seed,
        semanticBinding: binding || undefined,
      });
      setGenerationError(null);
      setLayout(next);
      setSelectedPieceId(null);
      setDragPreview(null);
    } catch (error) {
      // Honest failure: keep the current layout and surface the engine reason.
      setGenerationError(error instanceof Error ? error.message : String(error));
    }
  };

  const apply = (operation: OperationV1) => {
    setLayout((current) => {
      if (!current) return current;
      try {
        setOperationError(null);
        return applyOfficialCompetitiveMapTerrainEditorOperationV1(
          library, current, operation);
      } catch (error) {
        setOperationError(error instanceof Error
          ? error.message : String(error));
        return current;
      }
    });
  };

  const audit = useMemo(() => (layout
    ? auditOfficialCompetitiveMapTerrainLayoutV1(library, layout,
      binding ? { semanticBinding: binding } : undefined)
    : null), [library, layout, binding]);

  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const auditRef = useRef(audit);
  auditRef.current = audit;
  useEffect(() => {
    registerTestApi?.({
      applyOperation: apply,
      getLayout: () => layoutRef.current,
      getAudit: () => auditRef.current,
    });
  });

  const tokens = semanticThemeClassTokens(library, themeId);
  const theme = library.contract.themes[themeId];
  const gridStep = library.contract.editorPreview.gridStepInches;
  const rotationStep = library.contract.rotationStepDegrees;
  const pieceTypes = library.contract.pieceTypes;

  const battlefield = layout?.battlefield
    || (binding ? binding.battlefield : null)
    || library.contract.engagementScales.find((entry) => (
      entry.engagementScale === engagementScale))?.battlefield
    || { widthInches: 54, heightInches: 36 };
  const boardW = battlefield.widthInches;
  const boardH = battlefield.heightInches;

  const pieces = layout?.pieces || [];
  const selected = pieces.find((entry) => entry.pieceId === selectedPieceId)
    || null;

  const centreFor = (piece: PieceV1) => (
    dragPreview && dragPreview.pieceId === piece.pieceId
      ? {
        x: piece.centreInches.x + dragPreview.dxInches,
        y: piece.centreInches.y + dragPreview.dyInches,
      }
      : piece.centreInches);

  const typeLabel = (typeId: string) => typeId.replace(/_/gu, " ");
  const nextTypeId = (currentTypeId: string) => {
    const index = pieceTypes.findIndex((entry) => (
      entry.typeId === currentTypeId));
    return pieceTypes[(index + 1 + pieceTypes.length) % pieceTypes.length]
      .typeId;
  };
  const nextStyleId = (piece: PieceV1) => {
    const stylesForType = theme?.pieceStyles?.[piece.typeId] || [];
    if (!stylesForType.length) return null;
    const index = stylesForType.indexOf(piece.styleId || "");
    return stylesForType[(index + 1) % stylesForType.length];
  };

  const certification = audit?.certificationPreview || null;
  const passing = certification?.status === "passing_preview";
  const countChecks = audit?.countChecks || {};
  const transit = audit?.completeBaseTransit || null;
  const reachability = audit?.missionReachability || null;

  return (
    <View style={styles.shell} testID="semantic-map-terrain-editor">
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>TABLETOP TERRAIN · {engagementScale}</Text>
          <Text style={styles.title}>{zh
            ? "桌面地形编辑器(官方准则推导)"
            : "Tabletop terrain editor (official-guideline derived)"}</Text>
        </View>
        {certification ? (
          <View testID="terrain-certification-badge"
            style={[styles.badge, passing ? styles.badgePass : styles.badgeFail]}>
            <Text style={styles.badgeText}>{passing
              ? (zh ? "预览:通过" : "Preview: passing")
              : (zh
                ? `预览:未通过 · ${certification.failures.length} 项`
                : `Preview: FAILING · ${certification.failures.length} issue(s)`)}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.copy}>{zh
        ? "类别/数量/尺寸选择由现有官方数据契约推导;布局为确定性种子随机。认证仅为编辑器预览,不具备 Rules 权威。"
        : "Category, count and size choices are derived from the existing official data contracts; layouts are deterministic seeded random. Certification here is an editor preview only and carries no Rules authority."}</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow} testID="terrain-theme-row">
        {SEMANTIC_THEME_IDS.map((id) => (
          <Pressable key={id} accessibilityRole="button"
            testID={`terrain-theme-${id}`}
            accessibilityLabel={`Theme ${id.replace(/_/gu, " ")}`}
            onPress={() => setThemeId(id)}
            style={({ pressed }) => [styles.chip,
              themeId === id && styles.chipActive, pressed && styles.pressed]}>
            <Text style={styles.chipText}>{id.replace(/_/gu, " ")}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.seedRow}>
        <TextInput
          testID="terrain-seed-input"
          accessibilityLabel={zh ? "随机种子文本" : "Random seed text"}
          value={seedText}
          onChangeText={setSeedText}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.seedInput}
          placeholder="seed text"
          placeholderTextColor="#475569" />
        <Pressable accessibilityRole="button"
          testID="terrain-generate-button"
          accessibilityLabel={zh ? "生成种子布局" : "Generate seeded layout"}
          onPress={() => generate(seedText)}
          style={({ pressed }) => [styles.primaryButton,
            pressed && styles.pressed]}>
          <Text style={styles.primaryButtonText}>{zh
            ? "生成布局" : "Generate layout"}</Text>
        </Pressable>
        {binding ? (
          <Pressable accessibilityRole="button"
            testID="terrain-underlay-toggle"
            accessibilityLabel={zh ? "切换语义底图" : "Toggle semantic underlay"}
            onPress={() => setUnderlayVisible((value) => !value)}
            style={({ pressed }) => [styles.toggleButton,
              underlayVisible && styles.toggleButtonActive,
              pressed && styles.pressed]}>
            <Text style={styles.toggleButtonText}>{underlayVisible
              ? (zh ? "语义底图:开" : "Underlay: on")
              : (zh ? "语义底图:关" : "Underlay: off")}</Text>
          </Pressable>
        ) : null}
      </View>
      {generationError ? (
        <Text style={styles.errorText} testID="terrain-generation-error">{zh
          ? `生成失败(保留当前布局): ${generationError}`
          : `Generation failed (current layout kept): ${generationError}`}</Text>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow} testID="terrain-add-row">
        {pieceTypes.map((pieceType) => (
          <Pressable key={pieceType.typeId} accessibilityRole="button"
            testID={`terrain-add-${pieceType.typeId}`}
            accessibilityLabel={`Add ${typeLabel(pieceType.typeId)}`}
            onPress={() => {
              apply({ kind: "add", typeId: pieceType.typeId });
              setSelectedPieceId(null);
            }}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
            <Text style={styles.chipText}>{`+ ${typeLabel(pieceType.typeId)}`}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={[styles.boardFrame, { aspectRatio: boardW / boardH }]}
        testID="terrain-editor-board"
        onLayout={(event) => {
          boardPixels.current = {
            width: event.nativeEvent.layout.width,
            height: event.nativeEvent.layout.height,
          };
        }}>
        {artSource ? (
          <Image source={artSource} resizeMode="stretch"
            style={styles.boardArt}
            accessibilityLabel={zh ? "地图美术(仅展示)" : "Map art (display only)"} />
        ) : null}
        <Svg width="100%" height="100%"
          viewBox={`0 0 ${boardW * BOARD_SCALE} ${boardH * BOARD_SCALE}`}
          style={styles.boardSvg}
          accessibilityLabel={zh ? "地形编辑棋盘" : "Terrain editor board"}>
          {binding && underlayVisible
            ? binding.regions.filter((region) => (
              region.geometry.kind === "polygon")).map((region) => {
              const token = tokens[region.semanticClass]
                || { fill: "#334155", stroke: "#94a3b8" };
              return (
                <Path key={region.regionId}
                  d={bindingRegionSvgPath(region, boardW, boardH)}
                  fill={token.fill}
                  fillOpacity={Math.min(0.22,
                    SEMANTIC_CLASS_PRESENTATION[region.semanticClass]
                      .fillOpacity)}
                  stroke={token.stroke}
                  strokeOpacity={0.5}
                  strokeWidth={2}
                  fillRule="evenodd" />
              );
            })
            : null}
          {pieces.map((piece) => {
            const centre = centreFor(piece);
            const token = pieceThemeTokens(piece, tokens);
            const type = pieceTypes.find((entry) => (
              entry.typeId === piece.typeId));
            const width = (type?.defaultFootprintInches.width || 1)
              * BOARD_SCALE;
            const height = (type?.defaultFootprintInches.height || 1)
              * BOARD_SCALE;
            const isSelected = piece.pieceId === selectedPieceId;
            return (
              <G key={piece.pieceId}
                transform={`translate(${centre.x * BOARD_SCALE} ${
                  (boardH - centre.y) * BOARD_SCALE}) rotate(${
                  -piece.rotationDegrees})`}>
                <Rect
                  x={-width / 2}
                  y={-height / 2}
                  width={width}
                  height={height}
                  rx={BOARD_SCALE * 0.15}
                  fill={token.fill}
                  fillOpacity={piece.disabled ? 0.15 : 0.55}
                  stroke={isSelected ? "#ffffff" : token.stroke}
                  strokeWidth={isSelected ? 5 : 3}
                  strokeDasharray={piece.disabled ? "6 4" : undefined} />
                <Line
                  x1={0}
                  y1={0}
                  x2={0}
                  y2={-height / 2}
                  stroke={isSelected ? "#ffffff" : token.stroke}
                  strokeWidth={2.4} />
              </G>
            );
          })}
        </Svg>
        {pieces.map((piece) => (
          <PieceHandle key={`handle-${piece.pieceId}`}
            piece={piece}
            centre={centreFor(piece)}
            boardWidthInches={boardW}
            boardHeightInches={boardH}
            boardPixels={boardPixels}
            selected={piece.pieceId === selectedPieceId}
            onSelect={() => setSelectedPieceId(piece.pieceId)}
            onDrag={(dxInches, dyInches) => setDragPreview(
              { pieceId: piece.pieceId, dxInches, dyInches })}
            onDrop={(dxInches, dyInches) => {
              setDragPreview(null);
              if (Math.abs(dxInches) >= 0.05 || Math.abs(dyInches) >= 0.05) {
                apply({ kind: "translate", pieceId: piece.pieceId,
                  dxInches: Math.round(dxInches * 2) / 2,
                  dyInches: Math.round(dyInches * 2) / 2 });
              }
            }} />
        ))}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow} testID="terrain-piece-list">
        {pieces.map((piece) => (
          <Pressable key={piece.pieceId} accessibilityRole="button"
            testID={`terrain-piece-chip-${piece.pieceId}`}
            accessibilityLabel={`Select ${piece.pieceId}`}
            onPress={() => setSelectedPieceId(piece.pieceId)}
            style={({ pressed }) => [styles.chip,
              piece.pieceId === selectedPieceId && styles.chipActive,
              piece.disabled && styles.chipDisabled,
              pressed && styles.pressed]}>
            <Text style={styles.chipText}>{piece.pieceId}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {selected ? (
        <View style={styles.selectedPanel} testID="terrain-selected-panel">
          <Text style={styles.selectedTitle}>{selected.pieceId}</Text>
          <Text style={styles.selectedMeta} testID="terrain-selected-position">
            {`${typeLabel(selected.typeId)} · ${zh ? "中心" : "centre"} (${
              selected.centreInches.x.toFixed(1)}, ${
              selected.centreInches.y.toFixed(1)}) in · ${zh ? "旋转" : "rotation"
              } ${selected.rotationDegrees}°${
              selected.styleId ? ` · style ${selected.styleId}` : ""}${
              selected.disabled ? (zh ? " · 已禁用" : " · disabled") : ""}`}
          </Text>
          <View style={styles.buttonGrid}>
            {([
              ["terrain-nudge-left", zh ? "← 左移" : "← nudge",
                { kind: "translate", pieceId: selected.pieceId,
                  dxInches: -gridStep }],
              ["terrain-nudge-right", zh ? "右移 →" : "nudge →",
                { kind: "translate", pieceId: selected.pieceId,
                  dxInches: gridStep }],
              ["terrain-nudge-up", zh ? "↑ 上移" : "↑ nudge",
                { kind: "translate", pieceId: selected.pieceId,
                  dyInches: gridStep }],
              ["terrain-nudge-down", zh ? "↓ 下移" : "↓ nudge",
                { kind: "translate", pieceId: selected.pieceId,
                  dyInches: -gridStep }],
              ["terrain-rotate-ccw", zh ? `逆时针 ${rotationStep}°` : `⟲ ${rotationStep}°`,
                { kind: "rotate", pieceId: selected.pieceId,
                  deltaDegrees: rotationStep }],
              ["terrain-rotate-cw", zh ? `顺时针 ${rotationStep}°` : `⟳ ${rotationStep}°`,
                { kind: "rotate", pieceId: selected.pieceId,
                  deltaDegrees: -rotationStep }],
            ] as const).map(([testID, label, operation]) => (
              <Pressable key={testID} accessibilityRole="button" testID={testID}
                accessibilityLabel={typeof label === "string" ? label : ""}
                onPress={() => apply(operation)}
                style={({ pressed }) => [styles.smallButton,
                  pressed && styles.pressed]}>
                <Text style={styles.smallButtonText}>{label}</Text>
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" testID="terrain-change-type"
              accessibilityLabel={zh ? "更换类型" : "Change type"}
              onPress={() => apply({ kind: "changeType",
                pieceId: selected.pieceId, typeId: nextTypeId(selected.typeId) })}
              style={({ pressed }) => [styles.smallButton,
                pressed && styles.pressed]}>
              <Text style={styles.smallButtonText}>{zh
                ? `类型 → ${typeLabel(nextTypeId(selected.typeId))}`
                : `type → ${typeLabel(nextTypeId(selected.typeId))}`}</Text>
            </Pressable>
            {nextStyleId(selected) ? (
              <Pressable accessibilityRole="button" testID="terrain-change-style"
                accessibilityLabel={zh ? "更换风格" : "Change style"}
                onPress={() => apply({ kind: "changeStyle",
                  pieceId: selected.pieceId,
                  styleId: nextStyleId(selected) as string, themeId })}
                style={({ pressed }) => [styles.smallButton,
                  pressed && styles.pressed]}>
                <Text style={styles.smallButtonText}>{zh
                  ? `风格 → ${nextStyleId(selected)}`
                  : `style → ${nextStyleId(selected)}`}</Text>
              </Pressable>
            ) : null}
            <Pressable accessibilityRole="button" testID="terrain-toggle-disabled"
              accessibilityLabel={selected.disabled
                ? (zh ? "启用" : "Enable") : (zh ? "禁用" : "Disable")}
              onPress={() => apply({
                kind: selected.disabled ? "enable" : "disable",
                pieceId: selected.pieceId })}
              style={({ pressed }) => [styles.smallButton,
                pressed && styles.pressed]}>
              <Text style={styles.smallButtonText}>{selected.disabled
                ? (zh ? "启用" : "Enable") : (zh ? "禁用" : "Disable")}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" testID="terrain-remove-piece"
              accessibilityLabel={zh ? "移除" : "Remove"}
              onPress={() => {
                apply({ kind: "remove", pieceId: selected.pieceId });
                setSelectedPieceId(null);
              }}
              style={({ pressed }) => [styles.smallButton, styles.dangerButton,
                pressed && styles.pressed]}>
              <Text style={styles.smallButtonText}>{zh ? "移除" : "Remove"}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Text style={styles.muted} testID="terrain-select-hint">{zh
          ? "拖动棋子或使用下方列表选择;微调/旋转按钮支持键盘操作。"
          : "Drag a piece or pick one from the list; nudge/rotate buttons are keyboard-operable."}</Text>
      )}
      {operationError ? (
        <Text style={styles.errorText} testID="terrain-operation-error">{zh
          ? `操作被拒绝: ${operationError}`
          : `Operation rejected: ${operationError}`}</Text>
      ) : null}

      {audit ? (
        <View style={styles.validationPanel} testID="terrain-validation-panel">
          <Text style={styles.validationTitle}>{zh
            ? "实时校验(仅编辑器预览)"
            : "Live validation (editor preview only)"}</Text>
          <Text style={styles.validationRow} testID="terrain-counts-row">
            {Object.entries(countChecks).map(([key, check]) => (
              `${key} ${check.actual}/${check.target}${check.ok ? "" : " ✗"}`
            )).join(" · ")}
          </Text>
          <Text style={styles.validationRow} testID="terrain-spacing-row">
            {(zh ? "主要间距下限 " : "Min major separation ")
              + (audit.spacing.minimumMajorSeparationInches == null
                ? (zh ? "无" : "n/a")
                : `${audit.spacing.minimumMajorSeparationInches.toFixed(1)} in`)
              + ` (required ≥ ${audit.spacing.requiredMajorSeparationInches.toFixed(1)} in)`
              + (audit.spacing.violations.length
                ? ` · ${audit.spacing.violations.length} violation(s)` : "")}
          </Text>
          {transit ? (
            <Text style={styles.validationRow} testID="terrain-transit-row">
              {(zh ? "完整底座通行 " : "Complete-base transit ")
                + `${transit.profiles.filter((entry) => entry.transits).length}/${transit.profiles.length}: `
                + transit.profiles.map((entry) => (
                  `${entry.baseId} ${entry.transits ? "ok" : "blocked"}`)).join(", ")}
            </Text>
          ) : null}
          {reachability ? (
            <Text style={styles.validationRow} testID="terrain-reachability-row">
              {(zh ? "任务可达性 " : "Mission reachability ")
                + `${reachability.targets.filter((entry) => (
                  entry.reachableByAtLeastOneCurrentBaseFromBothSides
                )).length}/${reachability.targets.length}`
                + (zh ? " 个目标两侧可达" : " targets reachable from both sides")}
            </Text>
          ) : null}
          {certification && certification.failures.length ? (
            <View testID="terrain-failure-list">
              {certification.failures.map((failure, index) => (
                <Text key={index} style={styles.failureText}>• {failure}</Text>
              ))}
            </View>
          ) : null}
          <Text style={styles.hashRow} testID="terrain-layout-hash">
            {`Layout hash ${layout?.layoutHash.slice(0, 16) || "—"}… · `}
            {certification?.authority
              || "editor_preview_only_not_rules_certification"}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { borderRadius: 16, padding: 14, gap: 10, backgroundColor: "#07111f",
    borderWidth: 1, borderColor: "#155e75" },
  headerRow: { flexDirection: "row", flexWrap: "wrap", gap: 10,
    alignItems: "center", justifyContent: "space-between" },
  headerCopy: { flexGrow: 1, flexBasis: 240, gap: 2 },
  eyebrow: { color: "#22d3ee", fontSize: 10, fontWeight: "900",
    letterSpacing: 1.1 },
  title: { color: "#f8fafc", fontSize: 17, fontWeight: "900" },
  copy: { color: "#94a3b8", fontSize: 11, lineHeight: 16 },
  badge: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1 },
  badgePass: { backgroundColor: "#052e16", borderColor: "#22c55e" },
  badgeFail: { backgroundColor: "#450a0a", borderColor: "#ef4444" },
  badgeText: { color: "#f8fafc", fontSize: 11, fontWeight: "900" },
  chipRow: { gap: 8, paddingVertical: 2, alignItems: "center" },
  chip: { minHeight: 36, justifyContent: "center", borderRadius: 999,
    paddingHorizontal: 12, borderWidth: 1, borderColor: "#334155",
    backgroundColor: "#0f172a" },
  chipActive: { borderColor: "#22d3ee", backgroundColor: "#164e63" },
  chipDisabled: { opacity: 0.45 },
  chipText: { color: "#e2e8f0", fontSize: 10, fontWeight: "700" },
  seedRow: { flexDirection: "row", flexWrap: "wrap", gap: 8,
    alignItems: "center" },
  seedInput: { flexGrow: 1, flexBasis: 180, minHeight: 38, borderRadius: 8,
    borderWidth: 1, borderColor: "#334155", backgroundColor: "#0f172a",
    color: "#e2e8f0", paddingHorizontal: 10, fontSize: 12 },
  primaryButton: { minHeight: 38, justifyContent: "center", borderRadius: 8,
    paddingHorizontal: 14, borderWidth: 1, borderColor: "#22d3ee",
    backgroundColor: "#164e63" },
  primaryButtonText: { color: "#f0fdff", fontSize: 11, fontWeight: "900" },
  toggleButton: { minHeight: 38, justifyContent: "center", borderRadius: 8,
    paddingHorizontal: 14, borderWidth: 1, borderColor: "#475569",
    backgroundColor: "#172554" },
  toggleButtonActive: { borderColor: "#22d3ee", backgroundColor: "#164e63" },
  toggleButtonText: { color: "#e0f2fe", fontSize: 11, fontWeight: "800" },
  errorText: { color: "#fca5a5", fontSize: 11, lineHeight: 16 },
  boardFrame: { width: "100%", overflow: "hidden", borderRadius: 10,
    backgroundColor: "#020617", borderWidth: 1, borderColor: "#1e293b" },
  boardArt: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    width: "100%", height: "100%", opacity: 0.85 },
  boardSvg: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  pieceHandle: { position: "absolute", minWidth: 30, minHeight: 30,
    transform: [{ translateX: "-50%" }, { translateY: "-50%" }],
    borderRadius: 6, borderWidth: 1, borderColor: "transparent" },
  pieceHandleSelected: { borderColor: "rgba(255,255,255,0.45)" },
  selectedPanel: { borderRadius: 10, padding: 12, gap: 6,
    backgroundColor: "#083344", borderWidth: 1, borderColor: "#0e7490" },
  selectedTitle: { color: "#f8fafc", fontSize: 14, fontWeight: "900" },
  selectedMeta: { color: "#a5f3fc", fontSize: 11, lineHeight: 16 },
  buttonGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  smallButton: { minHeight: 34, justifyContent: "center", borderRadius: 7,
    paddingHorizontal: 12, borderWidth: 1, borderColor: "#475569",
    backgroundColor: "#172554" },
  dangerButton: { borderColor: "#b91c1c", backgroundColor: "#450a0a" },
  smallButtonText: { color: "#e0f2fe", fontSize: 10, fontWeight: "800" },
  muted: { color: "#64748b", fontSize: 11 },
  validationPanel: { borderRadius: 10, padding: 12, gap: 5,
    backgroundColor: "#0f172a", borderWidth: 1, borderColor: "#334155" },
  validationTitle: { color: "#22d3ee", fontSize: 10, fontWeight: "900",
    letterSpacing: 0.8 },
  validationRow: { color: "#cbd5f5", fontSize: 11, lineHeight: 16 },
  failureText: { color: "#fca5a5", fontSize: 10, lineHeight: 15 },
  hashRow: { color: "#64748b", fontSize: 10, fontFamily: "monospace" },
  pressed: { opacity: 0.75 },
});

export default SemanticMapTerrainEditor;
