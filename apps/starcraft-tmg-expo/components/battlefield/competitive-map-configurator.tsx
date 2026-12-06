import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, { Circle, Path, Polyline, Rect } from "react-native-svg";

import { useI18n } from "@/lib/i18n";
import { useLevel3ClientDomain } from "@/lib/level3/client-domain-provider";

const API_PREFIX = "/starcraft-tmg-level3/api/v1";

type EraFilter = "all" | "official_tmg" | "brood_war" | "starcraft_2";

function cycle<T>(values: readonly T[], current: T): T {
  const index = values.indexOf(current);
  return values[(index + 1) % values.length];
}

function TinyButton({ active = false, disabled = false, label, onPress }: {
  active?: boolean;
  disabled?: boolean;
  label: string;
  onPress(): void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.tinyButton, active && styles.tinyButtonActive,
        pressed && styles.pressed, disabled && { opacity: 0.4 }]}
    >
      <Text style={styles.tinyButtonText}>{label}</Text>
    </Pressable>
  );
}

function topologyPreview(map: any, preview: any, current: boolean, selectedInstanceId: string | null) {
  const width = Number(map?.battlefield?.widthInches || 54);
  const height = Number(map?.battlefield?.heightInches || 36);
  const elements = Array.isArray(map?.elements) ? map.elements : [];
  const lanes = Array.isArray(map?.passages) ? map.passages : [];
  const zones = Array.isArray(map?.zones) ? map.zones : [];
  const rulesTerrain = current && Array.isArray(preview?.rulesTerrain)
    ? preview.rulesTerrain : [];
  return (
    <View style={[styles.topologyFrame, { aspectRatio: width / height }]}
      testID="competitive-map-topology-preview">
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
        <Rect x={0} y={0} width={width} height={height} fill="#071521"
          stroke="#38bdf8" strokeWidth={0.18} />
        {(preview?.sourceOutlines || []).flatMap((outline: any) => (
          outline.sourcePixelGeometry.map((component: any, index: number) => (
            <Path key={`source:${outline.instanceId}:${index}`}
              d={component.rings.map((ring: number[][]) => ring.map(([x, y], vertex: number) => (
                `${vertex ? "L" : "M"}${x / map.artAsset.pixelSize.width * width},${y / map.artAsset.pixelSize.height * height}`
              )).join(" ") + " Z").join(" ")}
              fill={outline.instanceId === selectedInstanceId ? "#38bdf844" : "#22d3ee10"}
              fillRule="evenodd" stroke={outline.instanceId === selectedInstanceId ? "#e0f2fe" : "#67c3d4"}
              strokeWidth={outline.instanceId === selectedInstanceId ? 0.12 : 0.06} />
          ))
        ))}
        {elements.map((element: any) => {
          const footprint = element.artFootprint || {};
          const centre = footprint.centre || {};
          return <Rect key={`art:${element.elementId}`}
            x={Number(centre.xInches || 0) - Number(footprint.widthInches || 0) / 2}
            y={height - Number(centre.yInches || 0) - Number(footprint.heightInches || 0) / 2}
            width={Number(footprint.widthInches || 0)}
            height={Number(footprint.heightInches || 0)}
            fill="#64748b22" stroke="#64748b" strokeWidth={0.1} />;
        })}
        {lanes.map((lane: any) => (
          <Polyline key={`lane:${lane.laneId}`}
            points={(lane.centreline || []).map((point: any) => (
              `${Number(point.xInches || 0)},${height - Number(point.yInches || 0)}`
            )).join(" ")}
            fill="none" stroke="#22d3ee" strokeWidth={0.22} />
        ))}
        {zones.map((zone: any) => (
          <Circle key={`zone:${zone.zoneId}`}
            cx={Number(zone.centre?.xInches || 0)}
            cy={height - Number(zone.centre?.yInches || 0)}
            r={0.55} fill={zone.role === "deployment" ? "#34d399" : "#fbbf24"} />
        ))}
        {rulesTerrain.map((piece: any) => {
          const footprint = piece.footprint || {};
          return <Rect key={`rules:${piece.terrainPieceId}`}
            x={Number(footprint.xMin || 0)}
            y={height - Number(footprint.yMax || 0)}
            width={Number(footprint.xMax || 0) - Number(footprint.xMin || 0)}
            height={Number(footprint.yMax || 0) - Number(footprint.yMin || 0)}
            fill="#f59e0b25" stroke="none" />;
        })}
      </Svg>
    </View>
  );
}

export function CompetitiveMapConfigurator({ boundMapSeedId = null, onRoomCreated }: {
  boundMapSeedId?: string | null;
  onRoomCreated?(): void;
}) {
  const { lang } = useI18n();
  const zh = lang === "zh";
  const baseUrl = process.env.EXPO_PUBLIC_STARCRAFT_TMG_API_ORIGIN || "";
  const { dispatch } = useLevel3ClientDomain();
  const [catalogue, setCatalogue] = useState<any>(null);
  const [selectedSeedId, setSelectedSeedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [era, setEra] = useState<EraFilter>("all");
  const [elementSelections, setElementSelections] = useState<Record<string, any>>({});
  const [passageSelections, setPassageSelections] = useState<Record<string, any>>({});
  const [preview, setPreview] = useState<any>(null);
  const [previewCurrent, setPreviewCurrent] = useState(false);
  const [nativeDraft, setNativeDraft] = useState<any>(null);
  const [setupEdits, setSetupEdits] = useState<Record<string, any>>({});
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [setupProfiles, setSetupProfiles] = useState<any[]>([]);
  const [selectedSetupId, setSelectedSetupId] = useState<string | null>(null);
  const [createdRoomId, setCreatedRoomId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`${baseUrl}${API_PREFIX}/map-configurator`, {
        headers: { accept: "application/json" },
      });
      const body = await response.json();
      const next = body?.result?.catalogue;
      if (!response.ok || !next || !Array.isArray(next.maps)) {
        throw new Error(body?.result?.reason || "MAP_CONFIGURATOR_READ_FAILED");
      }
      setCatalogue(next);
      setSelectedSeedId((current) => current || boundMapSeedId
        || next.maps[0]?.seedId || null);
      const setupsResponse = await fetch(`${baseUrl}${API_PREFIX}/room-setups`, {
        headers: { accept: "application/json" },
      });
      const setupsBody = await setupsResponse.json();
      if (!setupsResponse.ok || !Array.isArray(setupsBody?.result?.catalogue?.profiles)) {
        throw new Error(setupsBody?.result?.reason || "ROOM_SETUP_CATALOGUE_UNAVAILABLE");
      }
      setSetupProfiles(setupsBody.result.catalogue.profiles);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  }, [baseUrl, boundMapSeedId]);

  useEffect(() => { void load(); }, [load]);

  const maps = useMemo(() => (catalogue?.maps || []).filter((map: any) => {
    if (era !== "all" && map.gameEra !== era) return false;
    const search = query.trim().toLowerCase();
    return !search || `${map.displayName} ${map.seedId} ${map.engagementScale}`
      .toLowerCase().includes(search);
  }), [catalogue?.maps, era, query]);
  const selectedMap = (catalogue?.maps || []).find((map: any) => (
    map.seedId === selectedSeedId)) || null;
  const officialPremade = selectedMap?.mapSourceFamily === "official_tmg_premade";
  const compatibleProfiles = setupProfiles.filter((profile: any) => (
    profile.scale === selectedMap?.engagementScale
    && profile.battlefield.widthInches === selectedMap?.battlefield.widthInches
    && profile.battlefield.heightInches === selectedMap?.battlefield.heightInches
  ));
  const selectedProfile = compatibleProfiles.find((profile: any) => profile.setupId === selectedSetupId);
  const useClassicArtVariant = Boolean(selectedMap?.classicArtVariant
    && selectedMap.classicArtVariant.sourceRestrictedLaneIds.some((laneId: string) => (
      passageSelections[laneId]?.passageMode === "preserve_source_clearance")));
  const selectedArtPath = useClassicArtVariant
    ? selectedMap.classicArtVariant.path : selectedMap?.artAsset?.path;

  useEffect(() => {
    if (!selectedMap) return;
    setPreview(null);
    setPreviewCurrent(false);
    setNativeDraft(null);
    setSetupEdits({});
    setSelectedInstanceId(null);
    setSelectedSetupId(null);
    setCreatedRoomId(null);
    setElementSelections(Object.fromEntries(selectedMap.elements.map((entry: any) => [
      entry.elementId,
      { elementId: entry.elementId,
        artDisposition: entry.artRetainByDefault ? "retain" : "hide",
        rulesDisposition: "auto", rulesMode: entry.recommendedRulesMode },
    ])));
    setPassageSelections(Object.fromEntries(selectedMap.passages.map((entry: any) => [
      entry.laneId,
      { laneId: entry.laneId, passageMode: entry.defaultPassageMode },
    ])));
  }, [selectedMap?.seedId]);

  const compilePreview = async () => {
    if (!selectedMap || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(
        `${baseUrl}${API_PREFIX}/map-configurator/preview`, {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({ seedId: selectedMap.seedId,
            elementSelections: Object.values(elementSelections),
            passageSelections: Object.values(passageSelections),
            ...(officialPremade ? { terrainSetup: { valuesByInstance: setupEdits } } : {}) }),
        });
      const body = await response.json();
      if (!response.ok || !body?.result?.preview) {
        throw new Error(body?.result?.message || body?.result?.reason
          || "MAP_CONFIGURATOR_PREVIEW_REJECTED");
      }
      setPreview(body.result.preview);
      setPreviewCurrent(true);
      if (body.result.preview.terrainAgreementDraft) setNativeDraft(body.result.preview.terrainAgreementDraft);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  };

  const editTerrain = (instanceId: string, field: string, value: unknown) => {
    setSetupEdits(current => ({ ...current, [instanceId]: field === "terrainGroupId"
      ? { ...current[instanceId], terrainGroupId: value }
      : { ...current[instanceId], attributes: { ...current[instanceId]?.attributes, [field]: value } } }));
    setPreviewCurrent(false);
  };
  const createRoom = async () => {
    if (busy || createdRoomId || !selectedProfile || !previewCurrent
      || nativeDraft?.counts.completeDefinitions !== nativeDraft?.counts.instances) return;
    setBusy(true);
    setError(null);
    try {
      const result = await dispatch({ type: "create_room", setupId: selectedProfile.setupId,
        scenarioRef: selectedProfile.scenarioRef, rosterRefs: selectedProfile.rosterRefs,
        mapConfiguration: { seedId: selectedMap.seedId, terrainSetup: { valuesByInstance: setupEdits } },
        surface: Platform.OS === "web" ? "expo_web" : "expo_native", locale: zh ? "zh" : "en" });
      if (result.roomCreated === true && typeof result.roomId === "string") setCreatedRoomId(result.roomId);
      if (!result.ok) throw new Error(result.rejection?.code || "ROOM_CREATION_FAILED");
      onRoomCreated?.();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally { setBusy(false); }
  };

  if (!catalogue) {
    return <View style={styles.shell}><Text style={styles.muted}>
      {error || (zh ? "正在读取 SC1 / SC2 地图库…" : "Loading SC1 / SC2 map gallery…")}
    </Text><TinyButton label={zh ? "重试" : "Retry"} onPress={() => void load()} /></View>;
  }

  return (
    <View style={styles.shell} testID="competitive-map-configurator">
      <Text style={styles.eyebrow}>TMG + SC1 + SC2 · TWO-LAYER MAP CONFIGURATOR</Text>
      <Text style={styles.title}>{zh ? "官方布局与经典地图" : "Official layouts and classic maps"}</Text>
      <Text style={styles.copy}>{zh
        ? "地图图像只负责展示；黄色规则地形、任务可达性和完整底盘边界由编译器独立计算。预览不会改变当前房间。"
        : "Map art is display-only. The yellow Rules terrain, task reachability and complete-base boundary are compiled independently. Preview never mutates the current room."}</Text>
      {boundMapSeedId && <Text style={styles.locked} testID="bound-map-lock">
        {zh ? `当前房间已冻结：${boundMapSeedId}；下面的选择只用于新房间预览。`
          : `Current room is frozen to ${boundMapSeedId}; selections below preview a new room only.`}
      </Text>}
      <View style={styles.filters}>
        <TextInput value={query} onChangeText={setQuery}
          placeholder={zh ? "搜索地图 / 规模" : "Search map / scale"}
          placeholderTextColor="#64748b" style={styles.search} />
        {(["all", "official_tmg", "brood_war", "starcraft_2"] as const).map((value) => (
          <TinyButton key={value} active={era === value}
            label={value === "all" ? (zh ? "全部" : "All")
              : value === "official_tmg" ? (zh ? "官方 TMG" : "Official TMG")
              : value === "brood_war" ? "SC1" : "SC2"}
            onPress={() => setEra(value)} />
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.mapList}>
        {maps.map((map: any) => (
          <Pressable key={map.seedId} disabled={busy} onPress={() => setSelectedSeedId(map.seedId)}
            style={[styles.mapCard, map.seedId === selectedSeedId && styles.mapCardActive]}>
            <Image source={{ uri: `${baseUrl}${map.artAsset.path}` }}
              resizeMode="cover" style={styles.mapThumb} />
            <Text style={styles.mapName}>{map.displayName}</Text>
            <Text style={styles.mapMeta}>{map.gameEra === "official_tmg" ? "TMG"
              : map.gameEra === "brood_war" ? "SC1" : "SC2"} · {map.engagementScale} · {map.battlefield.widthInches}×{map.battlefield.heightInches}in</Text>
            <Text style={map.formalTaskRoomEligible ? styles.ready : styles.previewOnly}>
              {map.formalTaskRoomEligible
                ? (zh ? "任务几何可认证" : "Task geometry certified")
                : map.mapSourceFamily === "official_tmg_premade"
                  ? (zh ? "属性与房间待验收" : "Setup and Room admission pending")
                  : (zh ? "仅拓扑预览" : "Topology preview only")}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      {selectedMap && <>
        <View style={styles.previewGrid}>
          <View style={styles.previewPane}>
            <Image source={{ uri: `${baseUrl}${selectedArtPath}` }}
              resizeMode="contain"
              style={[styles.mapArt, { aspectRatio:
                selectedMap.battlefield.widthInches / selectedMap.battlefield.heightInches }]} />
            <Text style={styles.layerCaption}>{zh ? "展示层 · 无规则权威" : "ART LAYER · NO RULES AUTHORITY"}</Text>
          </View>
          <View style={styles.previewPane}>
            {topologyPreview(selectedMap, preview, previewCurrent, selectedInstanceId)}
            <Text style={styles.layerCaption}>{officialPremade
              ? (zh ? "原轮廓候选 · 配置完整前不生效" : "NATIVE CONTOUR CANDIDATE · INACTIVE UNTIL SETUP")
              : (zh ? "拓扑 + 编译规则层" : "TOPOLOGY + COMPILED RULES LAYER")}</Text>
          </View>
        </View>
        <View style={styles.contract}>
          <Text style={styles.contractText}>{selectedMap.seedId} · {selectedMap.elements.length} elements · {selectedMap.passages.length} passages</Text>
          <Text style={styles.contractText}>{selectedMap.taskGeometryStatus} · {selectedMap.baseProfilesAudited.join(", ")}</Text>
          {useClassicArtVariant && <Text style={styles.contractText}>
            {selectedMap.classicArtVariant.userFacingRestriction}
          </Text>}
          {preview && <Text style={styles.contractText} testID="map-preview-receipt">
            {preview.actualCounts.total} terrain · {preview.compensatingTerrainPieceIds.length} compensation · {preview.roomCertificationEligible ? "room ready" : "preview only"} · {preview.compilationHash}
          </Text>}
          {preview?.terrainAgreementDraft && <Text style={styles.contractText}>
            {zh ? "完整地形定义" : "Complete terrain definitions"}: {preview.terrainAgreementDraft.counts.completeDefinitions}/{preview.terrainAgreementDraft.counts.instances}
            {" · "}{zh ? "Size 待配置" : "Unconfigured Size"}: {preview.terrainAgreementDraft.counts.unknownSizes}
          </Text>}
          {!previewCurrent && preview && <Text style={styles.previewOnly}>{zh
            ? "属性已改动，旧编译层已隐藏；重新预览后才能提交。"
            : "Setup changed; old compiled layer hidden. Preview again before creating."}</Text>}
        </View>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{officialPremade
            ? (zh ? "官方原图：轮廓与属性分开" : "Official source: contours and attributes are separate")
            : (zh ? "地图元素：美术与规则独立" : "Map elements: art and Rules are independent")}</Text>
          <TinyButton label={busy ? (zh ? "编译中…" : "Compiling…")
            : officialPremade ? nativeDraft ? (zh ? "更新规则预览" : "Update setup preview")
              : (zh ? "查看源轮廓" : "Preview native contours")
              : (zh ? "编译权威预览" : "Compile authoritative preview")}
            disabled={busy} onPress={() => void compilePreview()} />
        </View>
        {officialPremade && nativeDraft && <>
          {preview?.recommendedTerrainSetup && <>
            <Text style={styles.copy}>{zh
              ? "推荐电子约定并非官方逐件属性：已知官方 Size 保留，其余数值可修改。默认草丛用 Grass（固定 Size2），直立物件不推断可站顶部。坡台需单独配置真实表面和入口。"
              : "Electronic recommendations are not official per-piece attributes. Known official Sizes are retained; other values are editable. Shrubs use Grass (fixed Size2); upright pieces do not infer walkable tops. Temple surfaces and ports still need authoring."}</Text>
            <TinyButton disabled={busy} label={zh ? "填入推荐预设（保留手动修改）" : "Apply recommendations (keep manual edits)"}
              onPress={() => {
                const values = preview.recommendedTerrainSetup.valuesByInstance;
                setSetupEdits(current => ({ ...current, ...Object.fromEntries(Object.entries(values).map(([id, row]: [string, any]) => (
                  [id, { ...row, ...current[id], attributes: { ...row.attributes, ...current[id]?.attributes } }]
                ))) }));
                setPreviewCurrent(false);
              }} />
            {!!preview.recommendedTerrainSetup.pendingSurfaceInstanceIds.length && <Text style={styles.previewOnly}>
              {zh ? "待单独配置表面/入口：" : "Surface/access authoring required: "}
              {preview.recommendedTerrainSetup.pendingSurfaceInstanceIds.join(", ")}
            </Text>}
          </>}
          <Text style={styles.copy}>{zh
            ? "逐件约定属性；未填写保持未知。同一实物的组件可共用分组 ID，不按碰撞矩形重复计数。Size 不是英寸，界面缩放不会改变实物尺寸。选择一件可高亮原轮廓。"
            : "Agree attributes per physical piece; blanks remain unknown. Components of one piece may share a group ID. Size is not inches; zoom never changes physical dimensions. Select a piece to highlight its source contour."}</Text>
          <View style={styles.controlList}>
            {nativeDraft.entries.map((entry: any) => {
              const edit = setupEdits[entry.instanceId] || {};
              const attributes = { ...entry.attributes, ...edit.attributes };
              const fields = [
                { key: "terrainKind", label: zh ? "类型" : "Kind", values: [null, "ordinary", "grass", "impassable", "ramp"] },
                { key: "heightTier", label: zh ? "高度" : "Height", values: [null, "ground_level", "mid_ground", "high_ground"] },
                { key: "standableHorizontalSurface", label: zh ? "可站表面" : "Standable", values: [null, false, true] },
                { key: "blocksPlacement", label: zh ? "阻止摆放" : "Blocks placement", values: [null, false, true] },
                { key: "openingsPolicy", label: zh ? "开口约定" : "Openings", values: [null, "no_openings_agreed", "explicit_openings_agreed"] },
              ];
              return <View key={entry.instanceId} style={styles.controlRow}>
                <View style={styles.controlCopy}>
                  <TinyButton active={selectedInstanceId === entry.instanceId} label={entry.instanceId}
                    disabled={busy} onPress={() => setSelectedInstanceId(entry.instanceId)} />
                  <Text style={styles.controlMeta}>{entry.pieceCandidates.join(" / ")}</Text>
                  <TextInput style={styles.search} editable={!busy}
                    accessibilityLabel={`${entry.instanceId} terrain group`}
                    placeholder={zh ? "实物分组 ID（必填）" : "Physical group ID (required)"}
                    placeholderTextColor="#64748b"
                    value={edit.terrainGroupId ?? entry.terrainGroupId ?? ""}
                    onChangeText={value => editTerrain(entry.instanceId, "terrainGroupId", value)} />
                </View>
                <TextInput style={[styles.search, { minWidth: 70, flexGrow: 0 }]} editable={!busy}
                  accessibilityLabel={`${entry.instanceId} Size`}
                  placeholder="Size 0–9" placeholderTextColor="#64748b" keyboardType="number-pad"
                  value={attributes.size === null ? "" : String(attributes.size)}
                  onChangeText={value => { if (/^[0-9]?$/.test(value)) editTerrain(entry.instanceId, "size", value === "" ? null : Number(value)); }} />
                {fields.map(field => <TinyButton key={field.key} disabled={busy}
                  label={`${field.label}: ${attributes[field.key] === null ? (zh ? "待定" : "unknown")
                    : attributes[field.key] === true ? (zh ? "是" : "yes")
                      : attributes[field.key] === false ? (zh ? "否" : "no") : attributes[field.key]}`}
                  onPress={() => editTerrain(entry.instanceId, field.key, cycle(field.values, attributes[field.key]))} />)}
              </View>;
            })}
          </View>
          <Text style={styles.sectionTitle}>{zh ? "新房间：明确选择规模、任务与军表" : "New room: choose scale, scenario and armies"}</Text>
          <Text style={styles.copy}>{zh
            ? "只列与原布局规模和实际桌面尺寸一致的配置。现有 500/2000 分是示例预算，不是规模的全部能力；没有官方 Grand 布局，不跨档拉伸。新房自动 AI 挂席尚未接通。"
            : "Only matching source scale and physical board profiles are listed. 500/2000 are example budgets, not all supported scale limits. No official Grand layout is invented or stretched. Automatic AI seats in new rooms are not yet connected."}</Text>
          {compatibleProfiles.map((profile: any) => <View key={profile.setupId} style={styles.controlRow}>
            <TinyButton disabled={busy || Boolean(createdRoomId)} active={selectedSetupId === profile.setupId}
              label={`${profile.scale} · ${profile.mineralBudget} · ${profile.battlefield.widthInches}×${profile.battlefield.heightInches}in`}
              onPress={() => setSelectedSetupId(profile.setupId)} />
            <View style={styles.controlCopy}>
              <Text style={styles.controlMeta}>{profile.scenarioRef}</Text>
              <Text style={styles.controlMeta}>P1 {profile.rosterRefs.player1} · P2 {profile.rosterRefs.player2}</Text>
            </View>
          </View>)}
          {!compatibleProfiles.length && <Text style={styles.previewOnly}>{zh ? "当前宿主没有此规模的工厂配置。" : "No factory profile for this scale on this host."}</Text>}
          <TinyButton disabled={busy || Boolean(createdRoomId) || !selectedProfile || !previewCurrent
            || nativeDraft.counts.completeDefinitions !== nativeDraft.counts.instances}
            label={zh ? "确认上述配置，新建并进入房间" : "Confirm this setup; create and enter room"}
            onPress={() => void createRoom()} />
          {createdRoomId && <Text selectable style={styles.ready}>{zh ? "已创建（不会重复创建）" : "Created (will not create again)"}: {createdRoomId}</Text>}
        </>}
        <View style={styles.controlList}>
          {selectedMap.elements.map((entry: any) => {
            const value = elementSelections[entry.elementId];
            if (!value) return null;
            return <View key={entry.elementId} style={styles.controlRow}>
              <View style={styles.controlCopy}>
                <Text style={styles.controlName}>{entry.sourceFeature}</Text>
                <Text style={styles.controlMeta}>{entry.elementId} · {entry.clearanceResolution}</Text>
              </View>
              <TinyButton label={`art: ${value.artDisposition}`}
                onPress={() => setElementSelections((current) => ({ ...current,
                  [entry.elementId]: { ...value,
                    artDisposition: value.artDisposition === "retain" ? "hide" : "retain" } }))} />
              <TinyButton label={`rules: ${value.rulesDisposition}`}
                onPress={() => setElementSelections((current) => ({ ...current,
                  [entry.elementId]: { ...value, rulesDisposition: cycle(
                    ["auto", "enabled", "disabled"], value.rulesDisposition) } }))} />
              <TinyButton label={`mode: ${value.rulesMode}`}
                onPress={() => setElementSelections((current) => ({ ...current,
                  [entry.elementId]: { ...value, rulesMode: cycle(
                    entry.allowedRulesModes, value.rulesMode) } }))} />
            </View>;
          })}
        </View>
        {!officialPremade && <Text style={styles.sectionTitle}>{zh ? "通道展示模式" : "Passage display modes"}</Text>}
        <Text style={styles.copy}>{officialPremade ? (zh
          ? "原生轮廓不是已批准的规则地形。未配置属性保留待定；完整显式配置可通过同一服务预览，正式房间还须绑定任务与军表。"
          : "Native contours are not approved Rules terrain. Unconfigured attributes stay pending; explicit complete setup previews use the same service. Room admission still needs tasks and rosters.") : zh
          ? "窄道选项会列出无法直线通过的底盘；它只改变展示/披露，不会偷偷改变规则几何。"
          : "A narrow option lists bases that cannot transit straight. It changes display/disclosure only and never silently changes Rules geometry."}</Text>
        <View style={styles.controlList}>
          {selectedMap.passages.map((entry: any) => {
            const value = passageSelections[entry.laneId];
            if (!value) return null;
            return <View key={entry.laneId} style={styles.controlRow}>
              <View style={styles.controlCopy}>
                <Text style={styles.controlName}>{entry.laneId}</Text>
                <Text style={styles.controlMeta}>source blocked: {entry.sourceBlockedBaseProfiles.join(", ") || "none"}</Text>
              </View>
              <TinyButton label={value.passageMode}
                onPress={() => setPassageSelections((current) => ({ ...current,
                  [entry.laneId]: { ...value, passageMode: cycle(
                    entry.availablePassageModes, value.passageMode) } }))} />
            </View>;
          })}
        </View>
      </>}
      {error && <Text selectable style={styles.error}>error: {error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { borderRadius: 16, padding: 16, gap: 12, backgroundColor: "#07111f",
    borderWidth: 1, borderColor: "#155e75" },
  eyebrow: { color: "#22d3ee", fontSize: 10, fontWeight: "900", letterSpacing: 1.1 },
  title: { color: "#f8fafc", fontSize: 20, fontWeight: "900" },
  copy: { color: "#94a3b8", fontSize: 12, lineHeight: 18 },
  locked: { color: "#fde68a", backgroundColor: "#422006", borderRadius: 8,
    padding: 10, fontSize: 12, lineHeight: 18 },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  search: { minWidth: 210, flexGrow: 1, minHeight: 42, borderWidth: 1,
    borderColor: "#334155", borderRadius: 8, paddingHorizontal: 12,
    backgroundColor: "#020617", color: "#f8fafc" },
  tinyButton: { minHeight: 36, justifyContent: "center", borderRadius: 7,
    paddingHorizontal: 10, borderWidth: 1, borderColor: "#475569",
    backgroundColor: "#172554" },
  tinyButtonActive: { borderColor: "#22d3ee", backgroundColor: "#164e63" },
  tinyButtonText: { color: "#e0f2fe", fontSize: 10, fontWeight: "800" },
  pressed: { opacity: 0.75 },
  mapList: { gap: 10, paddingVertical: 4 },
  mapCard: { width: 190, padding: 8, gap: 5, borderRadius: 10,
    backgroundColor: "#0f172a", borderWidth: 1, borderColor: "#334155" },
  mapCardActive: { borderColor: "#22d3ee", backgroundColor: "#083344" },
  mapThumb: { width: "100%", height: 86, borderRadius: 6, backgroundColor: "#020617" },
  mapName: { color: "#f8fafc", fontSize: 13, fontWeight: "900" },
  mapMeta: { color: "#94a3b8", fontSize: 10 },
  ready: { color: "#86efac", fontSize: 10, fontWeight: "800" },
  previewOnly: { color: "#fcd34d", fontSize: 10, fontWeight: "800" },
  previewGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  previewPane: { flexGrow: 1, flexBasis: 320, gap: 5 },
  mapArt: { width: "100%", maxHeight: 360, borderRadius: 9,
    backgroundColor: "#020617" },
  topologyFrame: { width: "100%", overflow: "hidden", borderRadius: 9,
    backgroundColor: "#020617" },
  layerCaption: { color: "#67e8f9", fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  contract: { borderRadius: 9, padding: 10, gap: 4, backgroundColor: "#083344",
    borderWidth: 1, borderColor: "#0e7490" },
  contractText: { color: "#a5f3fc", fontFamily: "monospace", fontSize: 10,
    lineHeight: 15 },
  sectionHeader: { flexDirection: "row", flexWrap: "wrap", gap: 10,
    alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { color: "#f8fafc", fontSize: 13, fontWeight: "900" },
  controlList: { gap: 7 },
  controlRow: { flexDirection: "row", flexWrap: "wrap", gap: 7,
    alignItems: "center", padding: 9, borderRadius: 8, backgroundColor: "#0f172a",
    borderWidth: 1, borderColor: "#334155" },
  controlCopy: { flexGrow: 1, flexBasis: 220 },
  controlName: { color: "#e2e8f0", fontSize: 11, fontWeight: "800" },
  controlMeta: { color: "#64748b", fontSize: 9, marginTop: 2 },
  muted: { color: "#94a3b8", fontSize: 12 },
  error: { color: "#fca5a5", fontFamily: "monospace", fontSize: 10 },
});
