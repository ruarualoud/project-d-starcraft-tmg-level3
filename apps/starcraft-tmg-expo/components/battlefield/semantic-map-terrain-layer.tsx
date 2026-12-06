// Ticket 24 / Slices 254-R3–254-R5 — semantic map terrain layer.
//
// Renders the authored/reviewed semantic regions of one competitive map over
// its paired art asset. Every boundary follows the authored multipolygon/ring
// contours in the binding's shared normalized coordinate system — never
// axis-aligned rectangles and never runtime pixel inference. Boundaries are
// discoverable (legend, per-class on/off chips, master toggle, tap details);
// the art remains recognisable. Presentation only: no gameplay truth.

import React, { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle, Path, Polyline } from "react-native-svg";

import {
  SEMANTIC_CLASS_PRESENTATION,
  semanticClassLabel,
  semanticClassSemanticsText,
  semanticRegionAreaSquareInchesV1,
  semanticRingToSvgPoints,
  semanticThemeClassTokens,
  terrainThemeForSeedV1,
  type SemanticGeometryBindingV1,
  type SemanticGeometryRegionV1,
  type SemanticLang,
  type SemanticTerrainClassV1,
  type TerrainLibraryV1,
} from "../../lib/level3/semantic-map-terrain-v1";

function regionSvgPath(region: SemanticGeometryRegionV1): string {
  if (region.geometry.kind !== "polygon") return "";
  return region.geometry.rings.map((ring) => {
    const points = ring.map((point) => `${point.x},${1000 - point.y}`);
    return `M${points.join(" L")} Z`;
  }).join(" ");
}

export function SemanticMapTerrainLayer({
  binding,
  library,
  themeId,
  artSource = null,
  showArt = true,
  lang = "en",
  initialBoundariesVisible = true,
}: {
  binding: SemanticGeometryBindingV1;
  library: TerrainLibraryV1;
  themeId?: string;
  artSource?: number | { uri: string } | null;
  showArt?: boolean;
  lang?: SemanticLang;
  initialBoundariesVisible?: boolean;
}) {
  const zh = lang === "zh";
  const theme = themeId || terrainThemeForSeedV1(library, binding.seedId)
    || "brood_war_jungle";
  const tokens = semanticThemeClassTokens(library, theme);
  const [boundariesVisible, setBoundariesVisible] = useState(
    initialBoundariesVisible);
  const [hiddenClasses, setHiddenClasses] = useState<
    readonly SemanticTerrainClassV1[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);

  const classCounts = useMemo(() => {
    const counts = new Map<SemanticTerrainClassV1, number>();
    for (const region of binding.regions) {
      counts.set(region.semanticClass,
        (counts.get(region.semanticClass) || 0) + 1);
    }
    return [...counts.entries()].sort((left, right) => (
      SEMANTIC_CLASS_PRESENTATION[left[0]].legendOrder
        - SEMANTIC_CLASS_PRESENTATION[right[0]].legendOrder));
  }, [binding]);

  const selected = binding.regions.find((entry) => (
    entry.regionId === selectedRegionId)) || null;
  const visibleRegions = boundariesVisible
    ? binding.regions.filter((entry) => (
      !hiddenClasses.includes(entry.semanticClass)))
    : [];

  const toggleClass = (klass: SemanticTerrainClassV1) => {
    setHiddenClasses((current) => current.includes(klass)
      ? current.filter((entry) => entry !== klass)
      : [...current, klass]);
  };

  return (
    <View style={styles.shell} testID="semantic-map-terrain-layer">
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>SEMANTIC MAP · {binding.seedId}</Text>
          <Text style={styles.title}>
            {zh ? `${binding.displayName} · 语义地形边界`
              : `${binding.displayName} · semantic terrain boundaries`}
          </Text>
        </View>
        <Pressable accessibilityRole="button"
          accessibilityLabel={zh ? "切换全部边界" : "Toggle all boundaries"}
          testID="semantic-boundaries-toggle"
          onPress={() => setBoundariesVisible((value) => !value)}
          style={({ pressed }) => [styles.toggleButton,
            boundariesVisible && styles.toggleButtonActive,
            pressed && styles.pressed]}>
          <Text style={styles.toggleButtonText}>
            {boundariesVisible
              ? (zh ? "边界：开" : "Boundaries: on")
              : (zh ? "边界：关" : "Boundaries: off")}
          </Text>
        </Pressable>
      </View>
      <Text style={styles.copy}>{zh
        ? "每条边界都跟随美术轮廓的手工审定多边形；美术只是展示,边界在 Rules 集成前不具备规则权威。"
        : "Every boundary follows a reviewed hand-authored polygon of the art contour. The art is display-only and boundaries carry no Rules authority until integration."}</Text>

      <View style={[styles.boardFrame,
        { aspectRatio: binding.battlefield.widthInches
          / binding.battlefield.heightInches }]}
        testID="semantic-terrain-board">
        {showArt && artSource ? (
          <Image source={artSource} resizeMode="stretch"
            style={styles.boardArt}
            accessibilityLabel={zh ? "地图美术(仅展示)" : "Map art (display only)"} />
        ) : (
          <View style={[styles.boardArt, styles.boardArtPlaceholder]} />
        )}
        {showArt && binding.art.overlays?.map((overlay) => {
          const rect = overlay.rectangleNormalized;
          return (
            <Image key={overlay.overlayId}
              testID={`semantic-map-art-overlay-${overlay.overlayId}`}
              source={{ uri: overlay.assetPath }} resizeMode="stretch"
              style={{ position: "absolute",
                left: `${rect.xMin / 10}%`,
                top: `${(1000 - rect.yMax) / 10}%`,
                width: `${(rect.xMax - rect.xMin) / 10}%`,
                height: `${(rect.yMax - rect.yMin) / 10}%`,
                transform: overlay.flipX ? [{ scaleX: -1 }] : undefined,
                opacity: 0.82 }}
              accessibilityLabel={`${binding.displayName} ${overlay.overlayId}`} />
          );
        })}
        <Svg width="100%" height="100%" viewBox="0 0 1000 1000"
          // Shared normalized-to-screen mapping: the authored 0..1000 system
          // stretches per-axis onto the same board rectangle as the stretched
          // art (matching the editor's (x/1000)*width / (y/1000)*height
          // mapping). Default xMidYMid meet would horizontally letterbox the
          // 54x36 board — preserveAspectRatio="none" is the projection.
          preserveAspectRatio="none"
          style={styles.boardSvg} accessibilityLabel={zh
            ? "语义地形覆盖层" : "Semantic terrain overlay"}>
          {visibleRegions.map((region) => {
            const klass = region.semanticClass;
            const presentation = SEMANTIC_CLASS_PRESENTATION[klass];
            const token = tokens[klass]
              || { fill: "#334155", stroke: "#94a3b8" };
            const isSelected = region.regionId === selectedRegionId;
            const common = {
              stroke: isSelected ? "#ffffff" : token.stroke,
              strokeWidth: isSelected
                ? presentation.strokeWidth * 1.8 : presentation.strokeWidth,
              strokeDasharray: presentation.strokeDasharray,
              onPress: () => setSelectedRegionId(region.regionId),
            } as const;
            if (region.geometry.kind === "polygon") {
              return (
                <Path key={region.regionId}
                  id={`semantic-region-${region.regionId}`}
                  testID={`semantic-region-${region.regionId}`}
                  d={regionSvgPath(region)}
                  fill={token.fill}
                  fillOpacity={isSelected
                    ? Math.min(0.65, presentation.fillOpacity + 0.25)
                    : presentation.fillOpacity}
                  fillRule="evenodd"
                  accessibilityLabel={`${region.label} · ${semanticClassLabel(klass, lang)}`}
                  {...common} />
              );
            }
            if (region.geometry.kind === "connector") {
              const points = region.geometry.path.map((point) => (
                `${point.x},${1000 - point.y}`)).join(" ");
              const end = region.geometry.path.at(-1)!;
              return (
                <React.Fragment key={region.regionId}>
                  <Polyline id={`semantic-region-${region.regionId}`}
                    testID={`semantic-region-${region.regionId}`}
                    points={points} fill="none" strokeLinecap="round"
                    accessibilityLabel={`${region.label} · ${semanticClassLabel(klass, lang)}`}
                    {...common}
                    strokeWidth={isSelected
                      ? region.geometry.widthNormalized * 0.3
                      : region.geometry.widthNormalized * 0.16} />
                  <Circle cx={end.x} cy={1000 - end.y}
                    r={region.geometry.widthNormalized * 0.08}
                    fill={isSelected ? "#ffffff" : token.stroke} />
                </React.Fragment>
              );
            }
            const points = region.geometry.path.map((point) => (
              `${point.x},${1000 - point.y}`)).join(" ");
            return (
              <Polyline key={region.regionId}
                id={`semantic-region-${region.regionId}`}
                testID={`semantic-region-${region.regionId}`}
                points={points} fill="none" strokeLinecap="round"
                accessibilityLabel={`${region.label} · ${semanticClassLabel(klass, lang)}`}
                {...common} />
            );
          })}
        </Svg>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.legendRow} testID="semantic-legend">
        {classCounts.map(([klass, count]) => {
          const token = tokens[klass] || { fill: "#334155", stroke: "#94a3b8" };
          const hidden = hiddenClasses.includes(klass);
          return (
            <Pressable key={klass} accessibilityRole="button"
              accessibilityLabel={`${semanticClassLabel(klass, lang)} ${count}`}
              testID={`semantic-legend-${klass}`}
              onPress={() => toggleClass(klass)}
              style={({ pressed }) => [styles.legendChip,
                hidden && styles.legendChipHidden, pressed && styles.pressed]}>
              <View style={[styles.legendDot,
                { backgroundColor: hidden ? "#475569" : token.stroke }]} />
              <Text style={styles.legendText}>
                {`${semanticClassLabel(klass, lang)} ×${count}`}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {selected ? (
        <View style={styles.detailCard} testID="semantic-region-detail">
          <Text style={styles.detailTitle}>{selected.label}</Text>
          <Text style={styles.detailMeta}>
            {`${semanticClassLabel(selected.semanticClass, lang)} · ${
              semanticClassSemanticsText(selected.semanticClass, lang)}`}
          </Text>
          <Text style={styles.detailMeta}>
            {selected.geometry.kind === "polygon"
              ? (zh
                ? `面积 ${semanticRegionAreaSquareInchesV1(selected, binding)} 平方英寸 · ${selected.geometry.rings[0].length} 个顶点 · 容差 ±${binding.review.contourToleranceNormalized}`
                : `Area ${semanticRegionAreaSquareInchesV1(selected, binding)} in² · ${selected.geometry.rings[0].length} vertices · tolerance ±${binding.review.contourToleranceNormalized}`)
              : (zh
                ? `线性要素 · ${selected.geometry.path.length} 个点`
                : `Linear feature · ${selected.geometry.path.length} points`)}
          </Text>
          {selected.artEvidence ? (
            <Text style={styles.detailEvidence}>{selected.artEvidence}</Text>
          ) : null}
          {selected.reviewNote ? (
            <Text style={styles.detailNote}>{selected.reviewNote}</Text>
          ) : null}
          <Pressable accessibilityRole="button" onPress={() => (
            setSelectedRegionId(null))}
            style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}>
            <Text style={styles.smallButtonText}>{zh ? "关闭" : "Dismiss"}</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={styles.muted} testID="semantic-region-hint">{zh
          ? "点按任意着色边界查看其语义、面积与审定说明。"
          : "Tap any shaded boundary for its semantics, area and review note."}</Text>
      )}

      <View style={styles.ambiguityCard} testID="semantic-ambiguities">
        <Text style={styles.ambiguityTitle}>{zh
          ? "审定的未决歧义(如实记录)" : "Reviewed open ambiguities (recorded honestly)"}</Text>
        {binding.review.ambiguities.map((entry, index) => (
          <Text key={index} style={styles.ambiguityText}>• {entry}</Text>
        ))}
      </View>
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
  toggleButton: { minHeight: 38, justifyContent: "center", borderRadius: 8,
    paddingHorizontal: 14, borderWidth: 1, borderColor: "#475569",
    backgroundColor: "#172554" },
  toggleButtonActive: { borderColor: "#22d3ee", backgroundColor: "#164e63" },
  toggleButtonText: { color: "#e0f2fe", fontSize: 11, fontWeight: "800" },
  pressed: { opacity: 0.75 },
  boardFrame: { width: "100%", overflow: "hidden", borderRadius: 10,
    backgroundColor: "#020617", borderWidth: 1, borderColor: "#1e293b" },
  boardArt: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    width: "100%", height: "100%" },
  boardArtPlaceholder: { backgroundColor: "#082f49" },
  boardSvg: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  legendRow: { gap: 8, paddingVertical: 2 },
  legendChip: { flexDirection: "row", alignItems: "center", gap: 6,
    minHeight: 36, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1,
    borderColor: "#334155", backgroundColor: "#0f172a" },
  legendChipHidden: { opacity: 0.45 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: "#e2e8f0", fontSize: 10, fontWeight: "700" },
  detailCard: { borderRadius: 10, padding: 12, gap: 5,
    backgroundColor: "#083344", borderWidth: 1, borderColor: "#0e7490" },
  detailTitle: { color: "#f8fafc", fontSize: 14, fontWeight: "900" },
  detailMeta: { color: "#a5f3fc", fontSize: 11, lineHeight: 16 },
  detailEvidence: { color: "#67e8f9", fontSize: 10, fontFamily: "monospace" },
  detailNote: { color: "#fde68a", fontSize: 11, lineHeight: 16 },
  smallButton: { alignSelf: "flex-start", minHeight: 34, justifyContent: "center",
    borderRadius: 7, paddingHorizontal: 12, borderWidth: 1,
    borderColor: "#475569", backgroundColor: "#172554", marginTop: 4 },
  smallButtonText: { color: "#e0f2fe", fontSize: 10, fontWeight: "800" },
  muted: { color: "#64748b", fontSize: 11 },
  ambiguityCard: { borderRadius: 10, padding: 10, gap: 4,
    backgroundColor: "#0f172a", borderWidth: 1, borderColor: "#334155" },
  ambiguityTitle: { color: "#fcd34d", fontSize: 10, fontWeight: "900",
    letterSpacing: 0.6 },
  ambiguityText: { color: "#94a3b8", fontSize: 10, lineHeight: 15 },
});

export default SemanticMapTerrainLayer;
