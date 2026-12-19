import {InteractionSurface, MapInteraction, VisibleInteractions, useInteraction, useGuidedLocation} from "@/lib/level3/table-interactions";
import {controls} from "../../../../packages/client-domain/table-interactions-v1.mjs";
import {FirstRoundTeacher, type LessonMode} from "./first-round-teacher";
import {guideStep, practicePoint} from "../../../../packages/client-domain/first-round-guide-v1.mjs";
import {BOARD_CASUALTY_KINDS, seatCasualtyDomain} from '../../../../packages/client-domain/seat-casualty-domain-v1.mjs';
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from "react-native";
import { Image as ExpoImage } from "expo-image";
import { battlefieldSoundtrack } from "../../../../packages/client-domain/battlefield-soundtrack-v1.mjs";
import { nativePlaguePaymentSummaryV1 } from "../../../../packages/client-domain/native-action-form-v1.mjs";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import * as DocumentPicker from "expo-document-picker";
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  Polygon,
  Polyline,
  Path,
  Rect,
  Image as SvgImage,
  Text as SvgText,
} from "react-native-svg";

import { useI18n } from "@/lib/i18n";
import { useLevel3ClientDomain } from "@/lib/level3/client-domain-provider";
import {
  projectModelBaseOutlineV1,
  projectStarcraftTmgBattlefieldPresentationV1,
  projectStarcraftTmgBattlefieldViewportV1,
  usesBattlefieldBaseOutlineV1,
  type BattlefieldActionV1,
  type BattlefieldAreaV1,
  type BattlefieldEntrySegmentV1,
  type BattlefieldModelV1,
  type BattlefieldParameterDomainV1,
  type BattlefieldPlacementV1,
  type BattlefieldPointV1,
} from "@/lib/level3/battlefield-presentation-v1";
import {
  STARCRAFT_TMG_BATTLEFIELD_MAP_SOURCE,
  mediaUri,
  randomStarcraftTmgPresentationMediaEntryV1,
  readStarcraftTmgReleaseUnitMediaV1,
  starcraftTmgReleaseUnitVoiceV1,
  starcraftTmgBattlefieldMapOverlaySourceV1,
  starcraftTmgBattlefieldMapSourceV2,
  starcraftTmgBattlefieldUnitMediaAssetsV1,
} from "@/lib/level3/battlefield-media-assets-v1";
import {
  BattleWorkbenchReadPanel,
  type WorkbenchThreatMode,
} from "./battle-workbench-read-panels";
import {
  ThreatOverlayLayer,
  ThreatOverlayLegend,
  threatOverlayModeLabel,
} from "./threat-overlay-v1";
import { BROODMOTHER_EFFECT_LABELS, NativeActionForm } from './native-action-form';
import { CombatTimelinePanel, type CombatTimeline } from "./combat-timeline";
import { BattleResourcesPanel, type BattleResourceCard } from "./battle-resources-panel";
import { UnitCommunicationPortrait } from "./unit-communication-portrait";
import { baseCenterBounds, constrainPointerLanding, type PointerLanding } from "./battlefield-pointer-placement";
import { inspectBoardCasualtySelection } from "./battlefield-casualty-selection";
import { measureBattlefieldDistance, measureBoardEdges, movementPathInches } from "./battlefield-movement-measurement";
import { useBattlefieldPointerDrag } from "./use-battlefield-pointer-drag";
import { deploymentEntryOrigin, isDeploymentEdge, pickDeploymentEdge, pointOnDeploymentEdge, suggestDeploymentFormation } from "./battlefield-deployment-draft";

type TableTool = "measure" | "los";
type TableToolPoint = BattlefieldPointV1 & { modelId?: string };
type ModelLineOfSight = {
  roomId: string;
  stateRevision: number;
  visible: boolean | null;
  distanceMilliInches: number | null;
  blockingTerrainIds: string[];
};

const ACTION_GUIDE: Record<string, { title: [string, string]; why: [string, string] }> = {
  pass: { title: ["跳过本阶段", "Pass this phase"],
    why: ["结束本席在当前阶段的行动机会。", "Give up your remaining activations this phase."] },
  ranged_attack: { title: ["射击", "Ranged attack"],
    why: ["选一件规则允许开火的武器，再选该武器的合法目标。", "Choose an eligible weapon and one of its legal targets."] },
  fight: { title: ["近战攻击", "Close combat"],
    why: ["先选武器与是否整队，再把骰子分配给具备战斗列或支援列资格的目标。", "Choose a weapon and whether to Close Ranks, then allocate dice to targets eligible by rank."] },
  roll_melee_attack_hit_pool: { title: ["掷近战命中骰", "Roll melee hit dice"],
    why: ["近战分骰已锁定，确认后掷当前目标的命中骰。", "The allocation is locked. Confirm to roll hits against the current target."] },
  roll_melee_attack_armour_pool: { title: ["掷近战护甲骰", "Roll melee armour dice"],
    why: ["命中已确定，按当前目标的护甲结算。", "Hits are known. Roll the current target’s armour."] },
  resolve_melee_attack_evade_pool: { title: ["结算近战规避与伤害", "Resolve melee evade and damage"],
    why: ["处理当前目标可用的规避，并继续结算伤害。", "Resolve any eligible evade and continue with damage."] },
  roll_ranged_attack_hit_pool: { title: ["掷命中骰", "Roll hit dice"],
    why: ["武器和目标已锁定。确认后掷本批命中骰。", "Weapon and target are set. Confirm to roll this batch's hit dice."] },
  resolve_ranged_attack_defence_pool: { title: ["掷防御骰并结算", "Roll defence and resolve"],
    why: ["命中已确定。先结算本批护甲，再处理规避和伤害。", "Hits are known. Resolve armour before evade and damage."] },
  choose_ranged_precision_hits: { title: ["选择精确命中", "Choose precision hits"],
    why: ["命中骰已掷。本席可按武器的精确规则调整命中。", "Hit dice are rolled. Apply the weapon's precision choice."] },
  choose_ranged_casualties: { title: ["分配伤害与移除模型", "Allocate damage and casualties"],
    why: ["本批伤害已确定，由守方选择合法的承伤和伤亡模型。", "The batch damage is known. The defender chooses a legal allocation."] },
  finish_ranged_attack_sequence: { title: ["结束本次射击", "Finish shooting"],
    why: ["确认结束这个单位本次射击的武器批结算。", "Close this unit's current shooting sequence."] },
  finish_activation: { title: ["结束本单位激活", "End unit activation"],
    why: ["本单位结束行动，游戏按规则继续。", "Close this unit's activation and continue."] },
  pass_reaction_family_window: { title: ["跳过本次反应", "Decline this reaction"],
    why: ["当前正在询问反应。跳过会继续原来的行动。", "A reaction window is open. Decline to resume the original action."] },
  resolve_ranged_attack_evade_pool: { title: ["结算规避与伤害", "Resolve evade and damage"],
    why: ["按本批结果处理规避，并继续分配伤害。", "Resolve any evade and continue with damage allocation."] },
  choose_melee_tough_armour: { title: ["选择坚韧护甲骰", "Choose Tough armour dice"],
    why: ["护甲骰已掷，由守方点选要改为成功的失败骰。", "Armour is rolled. The defender chooses which failed dice to turn into saves."] },
  choose_ranged_tough_armour: { title: ["选择坚韧护甲骰", "Choose Tough armour dice"],
    why: ["护甲骰已掷，由守方选择规则允许调整的骰子。", "Armour is rolled. The defender chooses eligible dice to adjust."] },
  deploy: { title: ["部署", "Deploy"],
    why: ["从后备队中选一个符合当前补给和入口条件的编队。", "Select a reserve group eligible under the current supply and entry rules."] },
  charge: { title: ["宣告冲锋", "Declare charge"],
    why: ["选择规则允许的冲锋目标，结算后再移动。", "Choose an eligible charge target before resolving movement."] },
};

const PHASE_NAMES: Record<string, [string, string]> = {
  movement: ["移动", "Movement"], assault: ["突击", "Assault"], combat: ["战斗", "Combat"],
  command: ["指挥", "Command"], end: ["结束", "End"],
};

const ACTION_UNAVAILABLE: Record<string, [string, string]> = {
  BATTLE_CORRECTION_INPUT_INVALID: ["请选择单位并填写纠错理由。", "Choose a unit and enter a reason."],
  BATTLE_CORRECTION_COORDINATE_INVALID: ["请选择不同的有效落点。", "Choose a different valid position."],
  BATTLE_CORRECTION_OUTSIDE_TABLE: ["修正后有模型中心在桌外。请调整落点。", "Some model centres would be outside the table. Adjust the position."],
  BATTLE_CORRECTION_DAMAGE_REQUIRES_LIVING_MODEL: ["请输入低于当前存活模型承伤上限的新伤害标记。", "Enter a new damage marker below the surviving model's damage capacity."],
  BATTLE_CORRECTION_ACTION_STALE: ["战桌已更新，请重新读取纠错选项。", "The table has changed. Load the correction options again."],
  BATTLE_CORRECTION_REVIEW_REQUIRED: ["请先由另一席审阅纠错。", "The other seat must review the correction first."],
  NOT_ACTIVE_SIDE: ["当前由另一席行动。", "The other seat has priority."],
  COMBAT_PASS_ENGAGED_UNIT_REMAINS: ["本席还有交战单位必须先完成近战。", "Your engaged units must finish their combat first."],
  SELECTED_MELEE_TARGET_RANK_ALLOCATION_INVALID: ["分给目标的骰子超过可参战模型的上限，请调整分配。", "This allocation exceeds the dice available against a target."],
  SIDE_PASSED: ["本席已跳过当前阶段。", "Your seat has passed this phase."],
  SELECTED_RANGED_BATCH_MODELS_INVALID: ["有模型无法用这件武器攻击所选目标，请重选本批参战模型。", "Re-select the models that can use this weapon against the chosen target."],
  SELECTED_RANGED_NO_TARGET: ["没有已部署的合法敌方目标。", "There is no eligible enemy target on the table."],
  SELECTED_RANGED_NO_VISIBLE_TARGET_IN_RANGE: ["没有同时在射程内且可见的目标模型。", "No target model is both visible and in range."],
  SELECTED_RANGED_UNIT_ALREADY_ACTIVATED: ["该单位在这一阶段已完成激活。", "This unit has already activated in this phase."],
  SELECTED_RANGED_ENGAGEMENT_TARGET_PROHIBITED: ["当前交战状态不允许攻击该类目标。", "The current engagement prevents targeting this unit."],
  SELECTED_RANGED_POST_DISENGAGE_PROHIBITED: ["这个单位脱离交战后受到射击限制。", "This unit has a shooting restriction after disengaging."],
  SELECTED_RANGED_BURROWED_ATTACK_PROHIBITED: ["这个单位在潜地状态下不能射击。", "This unit cannot shoot while burrowed."],
  SELECTED_RANGED_PENDING_SEQUENCE_ROUTE_INVALID: ["当前射击序列须由原单位续射或结束。", "The current shooting unit must continue or finish its sequence."],
  OFFICIAL_TEMPLATE_DAMAGE_RUNTIME_REQUIRED: ["当前规则版本尚不能结算此模板武器的伤害。", "This rules version cannot resolve damage for this template weapon."],
  OFFICIAL_TEMPLATE_GEOMETRY_AND_RUNTIME_REQUIRED: ["当前规则版本尚不能校验或结算此模板武器。", "This rules version cannot validate or resolve this template weapon."],
};

function previewRejectionText(result: any, zh: boolean, tableEdgeDeployment = false) {
  const code = result.rejection?.details?.rulesReason || result.rejection?.code || 'PREVIEW_REJECTED';
  const displacement: Record<string, [string, string]> = {
    PSIONIC_DISPLACEMENT_PLACEMENTS_REQUIRED: [
      "领队在终点压住了标记。请为每个重叠的标记指定落点，再次预览。",
      "The leader ends on a token. Choose a destination for each overlapping token and preview again.",
    ],
    PSIONIC_DISPLACEMENT_UNEXPECTED_TOKEN_CHOICE: [
      "领队终点没有需要移位的标记。请撤销标记落点，再次预览。",
      "The leader ends clear of tokens that require displacement. Undo the token destinations and preview again.",
    ],
    PSIONIC_DISPLACEMENT_COORDINATE_NOT_RULE_LEGAL: [
      "这个落点不符合位移规则。请选择能贴住领队底盘的位置；无法贴住时选最近的合法位置。",
      "Choose a legal position in base contact with the leader, or the closest legal position if contact is impossible.",
    ],
    PSIONIC_DISPLACEMENT_NEAREST_PROOF_INCOMPLETE: [
      "规则器尚未证实该落点是最近的合法位置。可以另选能贴住领队底盘的落点，再次预览。",
      "The rules have not established this is the closest legal position. Try a position in base contact with the leader and preview again.",
    ],
  };
  if (Object.hasOwn(displacement, code)) return displacement[code][zh ? 0 : 1];
  if (Object.hasOwn(ACTION_UNAVAILABLE, code)) return ACTION_UNAVAILABLE[code][zh ? 0 : 1];
  if (code === "SELECTED_SPATIAL_PATH_EXCEEDS_SPEED" && tableEdgeDeployment) {
    return zh ? "桌边进场的移动从领队底盘在桌外贴边时开始计算。请缩短路径，或调整沿桌边的进入位置。"
      : "Entry movement starts with the leader’s base outside and touching the table edge. Shorten the path or change the entry point along the edge.";
  }
  const messages: Record<string, [string, string]> = {
    SELECTED_SPATIAL_PATH_EXCEEDS_SPEED: ["路径超过本次行动的移动距离。请缩短路径。", "This path exceeds the movement allowance. Shorten the path."],
    SELECTED_SPATIAL_ENTRY_POINT_INVALID: ["进场位置必须让整个底盘宽度落在允许的边段内。", "Choose an entry point where the full width of the base fits along the allowed edge."],
    SELECTED_SPATIAL_DEPLOY_PATH_NOT_INWARD: ["进场路径必须从所选边缘进入战场。", "Start the entry path at the selected edge and move onto the battlefield."],
    MODEL_BASE_GEOMETRY_PLACEMENT_OVERLAP: ["底盘发生重叠。换一个落点，或调整队形后重试。", "Bases overlap. Change the landing point or adjust the formation."],
  };
  return Object.hasOwn(messages, code) ? messages[code][zh ? 0 : 1] : code;
}

// A successful fallback only means the old room snapshot was readable.
// It proves nothing about a preview, a write, or a replay.
function fromCache(result: {outcome?:string; offline?:unknown}) {
  return result.offline === true || result.outcome === 'cached_projection_recovered';
}

type PendingOperation = "legal" | "preview" | "apply" | "replay" | null;
type DraftMode = "entry" | "landing" | "path" | "placements" | { tokenId: string };
type WorkspaceDetailPanel = "unit" | "actions" | "threat" | "status" | "markers" | "referee";

interface StandardMoveDraft {
  domainId: string;
  leadingModelId: string | null;
  entrySegmentId: string | null;
  entryOffsetInches: string;
  path: BattlefieldPointV1[];
  placements: Array<BattlefieldPointV1 & { modelId: string }>;
  tokenDisplacements: Array<{ tokenId: string; coordinate: BattlefieldPointV1 }>;
  mode: DraftMode;
}

type DragPosition = { x: number; y: number; width: number; height: number };
type ModelDrag = {
  revision: number;
  roomId: string;
  domainId: string;
  modelId: string;
  startsAt: BattlefieldPointV1;
  pointerAt: BattlefieldPointV1;
  replaceEndpoint: boolean;
  follower: boolean;
};

const MOVEMENT_LABELS: Record<string, [string, string, string]> = {
  move: ["移动", "Move", "#38bdf8"],
  run: ["奔跑", "Run", "#fbbf24"],
  disengage: ["脱离", "Disengage", "#c084fc"],
  resolve_charge: ["冲锋", "Charge", "#fb7185"],
};

interface ViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
  worldX: number;
  worldY: number;
}

const SIDE_COLORS: Record<string, string> = {
  player1: "#38bdf8",
  player2: "#ef4444",
};

function sideColor(sideKey: string) {
  return SIDE_COLORS[sideKey] || "#a78bfa";
}

function actionText(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function formatBoardPoint(point: BattlefieldPointV1) {
  return `(${point.xMilliInches / 1000}, ${point.yMilliInches / 1000})`;
}

function boardTokenLabel(token: BattlefieldAreaV1, zh: boolean) {
  const name = zh && token.label === "creep_tumor" ? "菌毯瘤" : token.label;
  return `${name} ${formatBoardPoint(token)}`;
}

function defaultEntryOffset(segment?: BattlefieldEntrySegmentV1) {
  if (!segment) return "";
  if (segment.kind === "unit_base_perimeter") return "0";
  return String(Math.round((segment.startInches + segment.endInches) * 500) / 1000);
}

function entrySegmentLabel(segment: BattlefieldEntrySegmentV1, names: Record<string, string>, zh: boolean) {
  if (segment.kind === "unit_base_perimeter") {
    const name = names[segment.sourcePieceId] || segment.sourcePieceId;
    const { xMilliInches, yMilliInches } = segment.center;
    const ability = segment.segmentId.startsWith("infested-drop:") ? "Infested Drop · " : "";
    return zh
      ? `${name} · ${ability}底盘周界（${xMilliInches / 1000}, ${yMilliInches / 1000}）`
      : `${name} · ${ability}base perimeter (${xMilliInches / 1000}, ${yMilliInches / 1000})`;
  }
  const sides = { top: "上边", bottom: "下边", left: "左边", right: "右边" };
  return `${zh ? sides[segment.side] : segment.side} · ${segment.startInches}–${segment.endInches} in`;
}

function entryOffsetMilliInches(value: string, segment?: BattlefieldEntrySegmentV1) {
  const input = value.trim();
  if (!segment || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input)) return null;
  const offset = Math.round(Number(input) * 1000);
  if (!Number.isSafeInteger(offset)) return null;
  if (segment.kind === "unit_base_perimeter") return offset <= segment.maximumAlongEdgeMilliInches ? offset : null;
  return offset >= Math.round(segment.startInches * 1000) && offset <= Math.round(segment.endInches * 1000) ? offset : null;
}

function sceneViewBox(
  width: number,
  height: number,
  zoom: number,
  panX: number,
  panY: number,
): ViewBox {
  const visibleWidth = width / zoom;
  const visibleHeight = height / zoom;
  const centerX = clamp((width / 2) + panX, visibleWidth / 2, width - (visibleWidth / 2));
  const centerY = clamp((height / 2) + panY, visibleHeight / 2, height - (visibleHeight / 2));
  const worldX = centerX - (visibleWidth / 2);
  const worldY = centerY - (visibleHeight / 2);
  return {
    x: worldX,
    // SVG owns one bottom-left-world to top-left-display flip. Its viewBox is
    // therefore expressed in display coordinates while taps use worldX/Y.
    y: height - (worldY + visibleHeight),
    width: visibleWidth,
    height: visibleHeight,
    worldX,
    worldY,
  };
}

function areaGlyph(area: BattlefieldAreaV1, denseTerrain = false) {
  if (!area.geometryRenderable || !area.shape
    || !area.widthMilliInches || !area.depthMilliInches) {
    if (area.kind === "marker") {
      return (
        <G key={`${area.kind}:${area.id}`} id={`battlefield-${area.kind}-${area.id}`}>
          <Circle cx={area.xMilliInches} cy={area.yMilliInches} r={area.visualMarker ? 430 : 300} fill="#fbbf2422" stroke="#fbbf24" strokeWidth={90} strokeDasharray="140 100" />
          <Line x1={area.xMilliInches - 210} y1={area.yMilliInches} x2={area.xMilliInches + 210} y2={area.yMilliInches} stroke="#fbbf24" strokeWidth={70} />
          <Line x1={area.xMilliInches} y1={area.yMilliInches - 210} x2={area.xMilliInches} y2={area.yMilliInches + 210} stroke="#fbbf24" strokeWidth={70} />
        </G>
      );
    }
    return null;
  }
  const terrainStyle = area.elevationSurface
    ? { fill: "#f59e0b99", stroke: "#fde68a", strokeDasharray: undefined }
    : area.terrainKind === "grass"
      ? { fill: "#15803d99", stroke: "#86efac", strokeDasharray: "260 140" }
      : area.terrainSize === 1
        ? { fill: "#7e22ce99", stroke: "#e9d5ff", strokeDasharray: "180 120" }
        : { fill: "#475569cc", stroke: "#e2e8f0", strokeDasharray: undefined };
  const common = area.kind === "terrain"
    ? { ...terrainStyle,
        fillOpacity: denseTerrain ? 0.14 : 1,
        strokeOpacity: denseTerrain ? 0.28 : 1,
        strokeWidth: denseTerrain ? 55 : 150 }
    : {
        fill: area.kind === "marker" ? "#fbbf2433" : "#22d3ee33",
        stroke: area.kind === "marker" ? "#fbbf24" : "#22d3ee",
        strokeWidth: 100,
      };
  const terrainLabel = area.kind === "terrain" && !denseTerrain
    ? `${area.label} · S${area.terrainSize ?? "?"}${area.elevationSurface ? " · HIGH" : ""}`
    : null;
  if (area.footprintCells?.length) {
    // Cells are already expressed in board coordinates. A shared edge inside
    // the union has no rules effect, so only fill the occupied surface.
    const path = area.footprintCells.map(cell =>
      `M ${cell.minXMilliInches} ${cell.minYMilliInches} H ${cell.maxXMilliInches} V ${cell.maxYMilliInches} H ${cell.minXMilliInches} Z`).join(" ");
    return (
      <G key={`${area.kind}:${area.id}`}>
        <Path id={`battlefield-${area.kind}-${area.id}`} d={path} {...common} stroke="none" />
        {terrainLabel && (
          <G transform={`translate(${area.xMilliInches} ${area.yMilliInches}) scale(1 -1)`}>
            <SvgText id={`battlefield-terrain-label-${area.id}`} x={0} y={90} textAnchor="middle" fill="#ffffff" stroke="#020617" strokeWidth={35} fontSize={420} fontWeight="700">
              {terrainLabel}
            </SvgText>
          </G>
        )}
      </G>
    );
  }
  if (area.shape === "rectangle") {
    return (
      <G key={`${area.kind}:${area.id}`}>
        <Rect
          id={`battlefield-${area.kind}-${area.id}`}
          x={area.xMilliInches - (area.widthMilliInches / 2)}
          y={area.yMilliInches - (area.depthMilliInches / 2)}
          width={area.widthMilliInches}
          height={area.depthMilliInches}
          transform={`rotate(${area.rotationDegrees} ${area.xMilliInches} ${area.yMilliInches})`}
          {...common}
        />
        {terrainLabel && (
          <G transform={`translate(${area.xMilliInches} ${area.yMilliInches}) scale(1 -1)`}>
            <SvgText id={`battlefield-terrain-label-${area.id}`} x={0} y={90} textAnchor="middle" fill="#ffffff" stroke="#020617" strokeWidth={35} fontSize={420} fontWeight="700">
              {terrainLabel}
            </SvgText>
          </G>
        )}
      </G>
    );
  }
  return (
    <G key={`${area.kind}:${area.id}`}>
      <Ellipse
        id={`battlefield-${area.kind}-${area.id}`}
        cx={area.xMilliInches}
        cy={area.yMilliInches}
        rx={area.widthMilliInches / 2}
        ry={area.depthMilliInches / 2}
        transform={`rotate(${area.rotationDegrees} ${area.xMilliInches} ${area.yMilliInches})`}
        {...common}
      />
      {terrainLabel && (
        <G transform={`translate(${area.xMilliInches} ${area.yMilliInches}) scale(1 -1)`}>
          <SvgText id={`battlefield-terrain-label-${area.id}`} x={0} y={90} textAnchor="middle" fill="#ffffff" stroke="#020617" strokeWidth={35} fontSize={420} fontWeight="700">
            {terrainLabel}
          </SvgText>
        </G>
      )}
    </G>
  );
}

function basePolygonPoints(base: BattlefieldModelV1 | BattlefieldPlacementV1) {
  return projectModelBaseOutlineV1(base)?.map(point => point.xMilliInches + "," + point.yMilliInches).join(" ");
}

const WAVE4_MODEL_MARKS: Readonly<Record<string, string>> = {
  'army_units:alarak': 'AL',
  'army_units:firebat': 'FB',
  'army_units:infested_goliath': 'IG',
  'army_units:infested_marine': 'IM',
  'army_units:infested_missile_turret': 'MT',
  'army_units:infested_siege_tank': 'IS',
  'army_units:infested_trooper': 'IT',
  'army_units:phasing_scarab': 'PS',
  'army_units:reaver': 'RV',
  'army_units:scarab': 'SC',
  'army_units:slayer__stalker_': 'SL',
  'army_units:solarite_scarab': 'SS',
  'army_units:stukov': 'SK',
  'army_units:tal_darim_pylon': 'TP',
};

const GAME_EFFECT_LABELS = {
  scarab_impact: ["试听 Scarab 爆炸", "Preview Scarab impact"],
  goliath_cannon: ["试听歌利亚机炮", "Preview Goliath cannon"],
  turret_select: ["试听人族导弹塔选中音", "Preview Terran turret selection"],
  siege_cannon: ["试听人族坦克炮", "Preview Terran tank cannon"],
} as const;

function modelGlyph(
  model: BattlefieldModelV1,
  zoom: number,
  boardHeightMilliInches: number,
  media: ReturnType<typeof starcraftTmgBattlefieldUnitMediaAssetsV1>,
  onSelect?: (model: BattlefieldModelV1) => void,
  casualtyMark?: "eligible" | "selected",
) {
  const color = sideColor(model.sideKey);
  const polygon = basePolygonPoints(model);
  if (!model.geometryRenderable || !model.baseShape
    || !model.baseWidthMilliInches || !model.baseDepthMilliInches
    || (usesBattlefieldBaseOutlineV1(model.baseShape) && !polygon)) {
    return (
      <G
        key={model.id}
        onPress={onSelect ? (event: any) => {
          event?.stopPropagation?.();
          onSelect(model);
        } : undefined}
      >
        <Line x1={model.xMilliInches - 350} y1={model.yMilliInches - 350} x2={model.xMilliInches + 350} y2={model.yMilliInches + 350} stroke="#f59e0b" strokeWidth={120} />
        <Line x1={model.xMilliInches + 350} y1={model.yMilliInches - 350} x2={model.xMilliInches - 350} y2={model.yMilliInches + 350} stroke="#f59e0b" strokeWidth={120} />
      </G>
    );
  }
  const fill = model.destroyed ? "#450a0a" : `${color}77`;
  const hasGameCounterpart = media?.gameCounterpart === true;
  const unitMark = (!media || hasGameCounterpart) && model.officialUnitRecordKey ? WAVE4_MODEL_MARKS[model.officialUnitRecordKey] : undefined;
  const portraitWidth = model.baseWidthMilliInches * 0.84;
  const portraitDepth = model.baseDepthMilliInches * 0.84;
  const portraitClipId = `battlefield-portrait-clip-${model.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const cx = model.xMilliInches, cy = model.yMilliInches;
  const width = model.baseWidthMilliInches, depth = model.baseDepthMilliInches;
  const rotation = `rotate(${model.baseRotationDegrees} ${cx} ${cy})`;
  const contour = (fillColor: string, strokeColor: string, lineWidth: number) => {
    const paint = {fill: fillColor, stroke: strokeColor, strokeWidth: lineWidth,
      vectorEffect: "non-scaling-stroke" as const};
    if (polygon) return <Polygon points={polygon} {...paint} />;
    if (model.baseShape === "rectangle") return <Rect x={cx - width / 2} y={cy - depth / 2}
      width={width} height={depth} rx={Math.min(width, depth) * 0.08} transform={rotation} {...paint} />;
    return <Ellipse cx={cx} cy={cy} rx={width / 2} ry={depth / 2} transform={rotation} {...paint} />;
  };
  const showOverviewLabel = zoom <= 1.5 && /-model-1$/u.test(model.id);
  const labelWidth = unitMark ? Math.max(3000, model.label.length * 325 + 400) : 3000;
  const overviewLabelOffset = model.yMilliInches > boardHeightMilliInches / 2
    ? (model.baseDepthMilliInches / 2) + 760
    : -((model.baseDepthMilliInches / 2) + 760);
  return (
    <G
      key={model.id}
      id={`${model.withinBoard ? "battlefield-model" : "battlefield-invalid-base-model"}-${model.id}`}
      onPress={onSelect ? (event: any) => {
        event?.stopPropagation?.();
        onSelect(model);
      } : undefined}
    >
      {contour(fill, color, 1.25)}
      {casualtyMark && <G pointerEvents="none">
        {contour("none", casualtyMark === "selected" ? "#fda4af" : "#fbbf24", 3)}
      </G>}
      {model.selected && <G id={`battlefield-selection-${model.id}`} pointerEvents="none"
        transform={`translate(${cx} ${cy}) scale(1.08) translate(${-cx} ${-cy})`}>
        {contour("none", "#55ed63", 1.75)}
      </G>}
      {media && (
        <>
          <Defs>
            <ClipPath id={portraitClipId}>
              {polygon ? <Polygon points={polygon} /> : model.baseShape === "rectangle" ? (
                <Rect
                  x={model.xMilliInches - (portraitWidth / 2)}
                  y={model.yMilliInches - (portraitDepth / 2)}
                  width={portraitWidth}
                  height={portraitDepth}
                  rx={Math.min(portraitWidth, portraitDepth) * 0.08}
                  transform={`rotate(${model.baseRotationDegrees} ${model.xMilliInches} ${model.yMilliInches})`}
                />
              ) : (
                <Ellipse
                  cx={model.xMilliInches}
                  cy={model.yMilliInches}
                  rx={portraitWidth / 2}
                  ry={portraitDepth / 2}
                  transform={`rotate(${model.baseRotationDegrees} ${model.xMilliInches} ${model.yMilliInches})`}
                />
              )}
            </ClipPath>
          </Defs>
          <SvgImage
            id={`battlefield-model-portrait-${model.id}`}
            href={(media.sharedCommunication || media.portraitPresentation?.source === "sc2_art") && media.identityPortrait
              ? media.identityPortrait : model.selected ? media.activePortrait : media.neutralPortrait}
            x={model.xMilliInches - (portraitWidth / 2)}
            y={model.yMilliInches - (portraitDepth / 2)}
            width={portraitWidth}
            height={portraitDepth}
            preserveAspectRatio="xMidYMid slice"
            opacity={model.destroyed ? 0.35 : 0.92}
            transform={`translate(0 ${2 * model.yMilliInches}) scale(1 -1)`}
            clipPath={`url(#${portraitClipId})`}
          />
          {media.sharedCommunication && (
            <SvgImage href={media.activePortrait}
              x={model.xMilliInches - portraitWidth * 0.04}
              y={model.yMilliInches - portraitDepth * 0.33}
              width={portraitWidth * 0.40} height={portraitDepth * 0.40}
              preserveAspectRatio="xMidYMid slice"
              transform={`translate(0 ${2 * model.yMilliInches}) scale(1 -1)`}
              clipPath={`url(#${portraitClipId})`} />
          )}
        </>
      )}
      {unitMark ? (
        <SvgText id={`battlefield-model-mark-${model.id}`} x={0} y={Math.min(width, depth) * (hasGameCounterpart ? 0.37 : 0.12)}
          transform={`translate(${cx} ${cy}) scale(1 -1)`} textAnchor="middle" fill="#f8fafc"
          stroke="#020617" strokeWidth={30} fontSize={Math.min(width, depth) * 0.36} fontWeight="800"
          pointerEvents="none">{unitMark}</SvgText>
      ) : <Circle cx={model.xMilliInches} cy={model.yMilliInches} r={90} fill={color} />}
      {showOverviewLabel && (
        <G transform={`translate(${model.xMilliInches} ${model.yMilliInches}) scale(1 -1)`}>
          <Line
            x1={0}
            y1={0}
            x2={0}
            y2={overviewLabelOffset > 0 ? overviewLabelOffset - 300 : overviewLabelOffset + 300}
            stroke={color}
            strokeWidth={100}
            strokeDasharray="180 120"
          />
          <Rect
            x={-labelWidth / 2}
            y={overviewLabelOffset - 360}
            width={labelWidth}
            height={720}
            rx={220}
            fill="#020617dd"
            stroke={color}
            strokeWidth={100}
          />
          <SvgText
            x={0}
            y={overviewLabelOffset + 190}
            textAnchor="middle"
            fill="#f8fafc"
            fontSize={560}
            fontWeight="800"
          >
            {model.label}
          </SvgText>
        </G>
      )}
    </G>
  );
}

function placementGlyph(
  placement: BattlefieldPlacementV1,
  kind: "draft" | "sealed" | "drag" | "invalid",
) {
  const color = { draft: "#fbbf24", sealed: "#22d3ee", drag: "#6ee7b7", invalid: "#fb7185" }[kind];
  const polygon = basePolygonPoints(placement);
  if (!placement.geometryRenderable || !placement.baseShape
    || !placement.baseWidthMilliInches || !placement.baseDepthMilliInches
    || (usesBattlefieldBaseOutlineV1(placement.baseShape) && !polygon)) {
    return (
      <G key={`${kind}:${placement.modelId}`}>
        <Line x1={placement.xMilliInches - 300} y1={placement.yMilliInches - 300} x2={placement.xMilliInches + 300} y2={placement.yMilliInches + 300} stroke={color} strokeWidth={100} />
        <Line x1={placement.xMilliInches + 300} y1={placement.yMilliInches - 300} x2={placement.xMilliInches - 300} y2={placement.yMilliInches + 300} stroke={color} strokeWidth={100} />
      </G>
    );
  }
  const outlineWidth = kind === "drag" || kind === "invalid" ? 240 : kind === "sealed" ? 170 : 120;
  const fill = color + (kind === "drag" ? "60" : "38");
  const dash = kind === "draft" || kind === "invalid" ? "240 140" : undefined;
  const shape = polygon ? (
    <Polygon points={polygon} fill={fill} stroke={color} strokeWidth={outlineWidth} strokeDasharray={dash} />
  ) : placement.baseShape === "rectangle" ? (
    <>
      <Rect
        x={placement.xMilliInches - (placement.baseWidthMilliInches / 2)}
        y={placement.yMilliInches - (placement.baseDepthMilliInches / 2)}
        width={placement.baseWidthMilliInches}
        height={placement.baseDepthMilliInches}
        transform={`rotate(${placement.baseRotationDegrees} ${placement.xMilliInches} ${placement.yMilliInches})`}
        fill={fill}
        stroke="none"
      />
      <Rect
        x={placement.xMilliInches - (placement.baseWidthMilliInches / 2) + (outlineWidth / 2)}
        y={placement.yMilliInches - (placement.baseDepthMilliInches / 2) + (outlineWidth / 2)}
        width={Math.max(0, placement.baseWidthMilliInches - outlineWidth)}
        height={Math.max(0, placement.baseDepthMilliInches - outlineWidth)}
        transform={`rotate(${placement.baseRotationDegrees} ${placement.xMilliInches} ${placement.yMilliInches})`}
        fill="none"
        stroke={color}
        strokeWidth={outlineWidth}
        strokeDasharray={dash}
      />
    </>
  ) : (
    <>
      <Ellipse
        cx={placement.xMilliInches}
        cy={placement.yMilliInches}
        rx={placement.baseWidthMilliInches / 2}
        ry={placement.baseDepthMilliInches / 2}
        transform={`rotate(${placement.baseRotationDegrees} ${placement.xMilliInches} ${placement.yMilliInches})`}
        fill={fill}
        stroke="none"
      />
      <Ellipse
        cx={placement.xMilliInches}
        cy={placement.yMilliInches}
        rx={Math.max(0, (placement.baseWidthMilliInches - outlineWidth) / 2)}
        ry={Math.max(0, (placement.baseDepthMilliInches - outlineWidth) / 2)}
        transform={`rotate(${placement.baseRotationDegrees} ${placement.xMilliInches} ${placement.yMilliInches})`}
        fill="none"
        stroke={color}
        strokeWidth={outlineWidth}
        strokeDasharray={dash}
      />
    </>
  );
  return <G key={`${kind}:${placement.modelId}`}>{shape}</G>;
}

function buttonForAction(type:string,domain:BattlefieldParameterDomainV1|undefined,zh:boolean) {
  if (domain && type==='pass_reaction_family_window') return zh?controls['decline'].label:'Preview decline';
  if (domain && domain.support!=='parameterless') {
    if(domain.isDeployment) return zh?controls['deploy'].label:'Configure deployment';
    return domain.support==='unsupported' ? (zh?controls['configure'].label:'Configure action') : (zh?controls['edit'].label:'Edit parameters');
  }
  if (type==='finish_activation') return zh?controls['finish'].label:'End unit activation';
  if (type==='pass') return zh?controls['pass'].label:'Pass this phase';
  return zh?controls['preview'].label:'Preview';
}

function Button({
  guideKey,
  label,
  icon,
  onPress,
  disabled = false,
  active = false,
  compact = false,
}: {
  guideKey?: string;
  label: string;
  icon?: React.ReactNode;
  onPress: () => void | Promise<void>;
  disabled?: boolean;
  active?: boolean;
  compact?: boolean;
}) {
  const dynamic=guideKey?.startsWith('actor:')?'unit':guideKey==='entry'?'edge':undefined;
  const guided=useInteraction(guideKey,label,disabled,dynamic);
  const location=useGuidedLocation(guided);
  return (
    <Pressable
      ref={location} testID={guided?'teacher-focus':undefined}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        Boolean(icon) && styles.buttonWithIcon,
        compact && styles.compactButton,
        active && styles.buttonActive,
        guided && { borderWidth: 2, borderColor:"#79fff0", backgroundColor:"#154b52" },
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
    >
      {icon}
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

export function AuthoritativeBattleWorkspace({ onOpenRoomRules }: {
  onOpenRoomRules?: () => void;
} = {}) {
  const { lang } = useI18n();
  const zh = lang === "zh";
  const [teaching,setTeaching]=useState<{scope:string;mode:LessonMode}|null>(null);
  const { width: windowWidth } = useWindowDimensions();
  const { view, connection, dispatch } = useLevel3ClientDomain();
  const nativeTargetPicker = useRef<{ allowed: string[]; select: (pieceId: string) => void } | null>(null);
  const [resourceCardFilter, setResourceCardFilter] = useState<string | null>(null);
  const [combatTimeline, setCombatTimeline] = useState<CombatTimeline | null>(null);
  const [combatTimelineLoading, setCombatTimelineLoading] = useState(false);
  const [casualtyDraft, setCasualtyDraft] = useState<{ key: string; ids: string[] } | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [releaseUnitMedia, setReleaseUnitMedia] = useState<{
    key: string; media: Awaited<ReturnType<typeof readStarcraftTmgReleaseUnitMediaV1>>;
  } | null>(null);
  const [selectedDomainId, setSelectedDomainId] = useState<string | null>(null);
  const [nativeDomainId, setNativeDomainId] = useState<string | null>(null);
  const nativePointPicker = useRef<((point: BattlefieldPointV1) => void) | null>(null);
  const [draft, setDraft] = useState<StandardMoveDraft | null>(null);
  const boardRef = useRef<React.ElementRef<typeof Pressable>>(null);
  const modelDrag = useRef<ModelDrag | null>(null);
  const deploymentDrag = useRef<{ roomId: string; revision: number; domainId: string; pointerAt: BattlefieldPointV1 } | null>(null);
  const [dragPosition, setDragPosition] = useState<BattlefieldPlacementV1 | null>(null);
  const [dragFeedback, setDragFeedback] = useState<PointerLanding | null>(null);
  const [showMeasurements, setShowMeasurements] = useState(true);
  const [tableTool, setTableTool] = useState<TableTool | null>(null);
  const [toolPoints, setToolPoints] = useState<TableToolPoint[]>([]);
  const [lineResult, setLineOfSight] = useState<ModelLineOfSight | "unavailable" | null>(null);
  const [toolMessage, setToolMessage] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [layout, setLayout] = useState({ width: 1, height: 1 });
  const [pending, setPending] = useState<PendingOperation>(null);
  const [unverifiedScope,setUnverifiedScope]=useState<string | null>(null);
  const [lastReplayVerifiedRevision, setLastReplayVerifiedRevision] =
    useState<number | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastTurnApply, setLastTurnApply] = useState<{ roomId: string | null; revision: number; round: number; phase: string } | null>(null);
  const [dismissedPreviewId, setDismissedPreviewId] = useState<string | null>(null);
  const [coordinateInput, setCoordinateInput] = useState({ xInches: "", yInches: "" });
  const [showThreatReference, setShowThreatReference] = useState(false);
  const [voicesEnabled, setVoicesEnabled] = useState(false);
  const [bgmLoaded, setBgmLoaded] = useState(false);
  const [bgmTitle, setBgmTitle] = useState("");
  const [bgmLoops, setBgmLoops] = useState(true);
  const [soundtrackChoices, setSoundtrackChoices] = useState(false);
  const [installedTracks, setInstalledTracks] = useState<string[]>([]);
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [mediaVolume, setMediaVolume] = useState(0.45);
  const [showBattlefieldBackground, setShowBattlefieldBackground] = useState(true);
  const [showAuthoritativeTerrain, setShowAuthoritativeTerrain] = useState(true);
  const [detailPanel, setDetailPanel] = useState<WorkspaceDetailPanel>("unit");
  const [actionActor, setActionActor] = useState<{ roomId: string; pieceId: string } | null>(null);
  const [deploymentListOpen, setDeploymentListOpen] = useState(true);
  const [deploymentDetailsOpen, setDeploymentDetailsOpen] = useState(false);
  const [threatMode, setThreatMode] = useState<WorkbenchThreatMode>("stationary_fire");
  const [selectedThreatWeaponId, setSelectedThreatWeaponId] = useState<string | null>(null);
  const lastPlayedCueBatchHash = useRef<string | null>(null);
  const requestedWorkbenchKey = useRef<string | null>(null);
  const [workbenchRetry, setWorkbenchRetry] = useState(0);
  const [workbenchFailure, setWorkbenchFailure] = useState<{ scope: string; code: string } | null>(null);
  const voicePlayer = useAudioPlayer(null, { updateInterval: 1000 });
  const bgmPlayer = useAudioPlayer(null, { updateInterval: 1000 });
  useEffect(() => {
    const listener = bgmPlayer.addListener("playbackStatusUpdate", status => {
      if (status.didJustFinish && !bgmPlayer.loop) setBgmPlaying(false);
    });
    return () => listener.remove();
  }, [bgmPlayer]);

  const scene = useMemo(() => projectStarcraftTmgBattlefieldPresentationV1({
    roomProjection: view.roomProjection,
    legalSpace: view.legalSpace,
    pendingPreview: view.pendingPreview,
    selectedModelId,
  }), [view.roomProjection, view.legalSpace, view.pendingPreview, selectedModelId]);
  const projection = view.roomProjection || {};
  const releaseId = projection.matchBinding?.releaseBinding?.releaseId;
  const releaseDatasetHash = projection.matchBinding?.releaseBinding?.normalizedDatasetHash;
  const wave4Pvp = typeof releaseId === "string" && releaseId.startsWith("wave4-");
  const mediaBindingKey = wave4Pvp
    && typeof releaseId === "string" && typeof releaseDatasetHash === "string"
    ? `${releaseId}:${releaseDatasetHash}` : null;
  useEffect(() => {
    if (!mediaBindingKey || !connection.online) return;
    const controller = new AbortController();
    void readStarcraftTmgReleaseUnitMediaV1(releaseId, releaseDatasetHash, controller.signal)
      .then(media => {
        if (!controller.signal.aborted) setReleaseUnitMedia({ key: mediaBindingKey, media });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [connection.online, mediaBindingKey, releaseId, releaseDatasetHash]);
  useEffect(() => {
    // A compiler-backed map can contain thousands of exact collision cells.
    // Keep its art legible at first view; the Rules terrain button still
    // exposes those authoritative cells on demand.
    setShowAuthoritativeTerrain(scene.terrain.length <= 100);
  }, [projection.room?.roomId, scene.board.mapSeedId]);
  const productState = projection.state || {};
  const boundMedia = mediaBindingKey && releaseUnitMedia?.key === mediaBindingKey ? releaseUnitMedia.media : null;
  const gameMediaFor = (recordKey?: string | null) => recordKey ? boundMedia?.gameMedia[recordKey] : undefined;
  const mediaForUnit = (recordKey: string | null | undefined, unitId: unknown) => (
    starcraftTmgBattlefieldUnitMediaAssetsV1(recordKey ?? unitId, gameMediaFor(recordKey))
  );
  const armyBudgets = productState.armyResourceBudgetsBySide || {};
  const roomPieces = Array.isArray(productState.pieces) ? productState.pieces : [];
  const unitNames: Record<string, string> = Object.fromEntries(roomPieces.map((piece: any) => [piece.id, piece.name || piece.unitName || piece.id]));
  const unitIcon = (pieceId?: string | null, action?: any) => {
    const source = action?.sourceAction;
    const keys = [pieceId, action?.actingPieceId, action?.actorPieceId, action?.attackerPieceId,
      action?.sourcePieceId, source?.pieceId, source?.actorPieceId, source?.sourcePieceId].filter(Boolean);
    const unit = roomPieces.find((piece: any) => keys.includes(piece.id));
    if (!unit) return undefined;
    const media = mediaForUnit(unit.officialUnitRecordKey, unit.unitId);
    return media ? (
      <ExpoImage testID="battlefield-action-unit-icon" style={styles.actionUnitIcon}
        source={media.identityPortrait ?? media.neutralPortrait} contentFit="cover" />
    ) : <View style={styles.actionUnitIcon}>
      <Text style={styles.actionUnitInitial}>{unitNames[unit.id]?.slice(0, 2)}</Text>
    </View>;
  };
  const actionLabel = (label: string, actionType: string, pieceId?: string | null, weapon?: unknown) => {
    const name = ACTION_GUIDE[actionType]?.title[zh ? 0 : 1] ?? MOVEMENT_LABELS[actionType]?.[zh ? 0 : 1];
    const unit = pieceId ? unitNames[pieceId] : null;
    if (name) return [name, unit, typeof weapon === "string" ? weapon : null].filter(Boolean).join(" · ");
    return unit && pieceId ? label.replace(pieceId, unit) : label;
  };
  const combatNames = Object.fromEntries(roomPieces.flatMap((piece: any) => {
    const label = unitNames[piece.id];
    const models = Array.isArray(piece.models) ? piece.models : [];
    return [[piece.id, label], ...models.map((model: { id: string }, index: number) =>
      [model.id, models.length > 1 ? `${label} ${index + 1}` : label])];
  }));
  const reserveCount = roomPieces.filter((piece: any) => (
    piece?.isInReserves === true || piece?.deploymentStatus === "reserve"
  )).length;
  const terrainCount = Array.isArray(productState.board?.terrain)
    ? productState.board.terrain.length : 0;
  const activeVisualPresetId = scene.board.mapSeedId
    || scene.board.visualPresetId || "lost_temple_inspired_v1";
  const activeMapSource = starcraftTmgBattlefieldMapSourceV2(
    activeVisualPresetId, scene.board.mapArtAssetPath);
  const playerResourceText = (sideKey: "player1" | "player2") => {
    const budget = armyBudgets[sideKey] || {};
    return `${sideKey === "player1" ? "P1" : "P2"} ${actionText(budget.mineralSpent)} Minerals / ${actionText(budget.vespeneSpent)} Vespene`;
  };
  const viewer = projection.viewer || {};
  const cards: BattleResourceCard[] = productState.cardResources?.[viewer.seatKey] ?? [];
  const publicPaymentCards = Object.values(productState.publicRosterDisclosureBySide || {})
    .flatMap((roster: any) => Array.isArray(roster?.publicCards) ? roster.publicCards : []);
  const cardNames = Object.fromEntries([...publicPaymentCards, ...cards].flatMap(card => {
    const id = card?.cardInstanceId ?? card?.id;
    return typeof id === "string" && typeof card?.cardName === "string" && card.cardName ? [[id, card.cardName]] : [];
  }));
  const cardFilter = resourceCardFilter ? cards.find(card => card.cardInstanceId === resourceCardFilter) : undefined;
  const abilityBlocks: {sourceId: string; abilityName: string; reason: string; paidCardInstanceIds?: string[]}[] =
    productState.battleAbilityBlocks ?? [];
  const visibleAbilityBlocks = cardFilter ? abilityBlocks.filter(row => row.sourceId === cardFilter.cardInstanceId
    || row.paidCardInstanceIds?.includes(cardFilter.cardInstanceId)) : abilityBlocks;
  const ownReserveModelIds = new Map<string, string[]>(roomPieces.flatMap((piece: any) =>
    piece.sideKey === viewer.seatKey && piece.isInReserves === true && Array.isArray(piece.models)
      ? [[piece.id, piece.models.filter((model: any) => !model.isDestroyed).map((model: any) => model.id)] as [string, string[]]]
      : []));
  const capabilities = new Set<string>(
    Array.isArray(viewer.capabilities) ? viewer.capabilities.map(String) : [],
  );
  const fenced = view.control?.status === "fenced";
  const scope = JSON.stringify([scene.roomId, viewer.seatKey]);
  const mode = teaching?.scope === scope && zh ? teaching.mode : null;
  const uncertain = unverifiedScope===scope || connection.outcomeUncertain === true;
  const integrityBlocked = view.integrity?.replayBlocked === true || uncertain;
  const operational = connection.canRequestAuthoritativeIntent
    && connection.visible
    && connection.online
    && !fenced
    && !integrityBlocked
    && pending === null;
  const canRecoverIntegrity = connection.canRequestAuthoritativeIntent
    && connection.visible
    && connection.online
    && !fenced
    && pending === null;
  const canLoadLegal = operational && capabilities.has("read_legal_space");
  const canPreview = operational && capabilities.has("preview");
  const canApply = operational
    && capabilities.has("confirm")
    && capabilities.has("apply");
  const timelineRoom = projection.room;
  const timeline = combatTimeline?.roomId === timelineRoom?.roomId ? combatTimeline : null;
  const currentTimeline = timeline?.stateRevision === timelineRoom?.stateRevision ? timeline : null;
  useEffect(() => {
    if (!timelineRoom?.roomId || !connection.canRequestAuthoritativeIntent || !connection.visible || !connection.online) return;
    let live = true;
    let retry: ReturnType<typeof setTimeout>;
    setCombatTimelineLoading(true);
    const readTimeline = (attempt: number) => {
      void dispatch({ type: "read_combat_timeline" }).then(result => {
        if (!live) return;
        if (result.ok) {
          setCombatTimeline(result.timeline as CombatTimeline);
          setCombatTimelineLoading(false);
        } else if (attempt === 0) {
          retry = setTimeout(() => readTimeline(1), 900);
        } else setCombatTimelineLoading(false);
      }, () => { if (live) setCombatTimelineLoading(false); });
    };
    readTimeline(0);
    return () => { live = false; clearTimeout(retry); };
  }, [timelineRoom?.roomId, timelineRoom?.stateRevision, connection.canRequestAuthoritativeIntent,
    connection.visible, connection.online, dispatch]);
  const hasCurrentLegalSpace = Boolean(view.legalSpace
    && view.legalSpace.stateRevision === projection.room?.stateRevision);
  const deploymentDomains = hasCurrentLegalSpace
    ? scene.parameterDomains.filter((entry) => entry.isDeployment)
    : [];
  function domainDetails(raw: Record<string, any>) {
    let cursor = raw;
    while (cursor.sourceDomain && typeof cursor.sourceDomain === "object") cursor = cursor.sourceDomain;
    return cursor;
  }
  const usesCard = (raw: Record<string, any>, id: string) => {
    const detail = domainDetails(raw);
    const schema = detail.parameterSchema;
    const payment = schema?.properties?.paymentCardInstanceIds ?? schema?.paymentCardInstanceIds;
    const choices = Object.values(schema?.paymentCardInstanceIdsByChoice ?? {}).flat(2);
    return detail.sourceInstanceId === id || detail.sourceCardInstanceId === id
      || (Array.isArray(payment?.const) && payment.const.includes(id))
      || (Array.isArray(payment?.enum) && payment.enum.flat().includes(id)) || choices.includes(id);
  };
  const correctionDomains = scene.parameterDomains.filter(entry => entry.parameterKind === "battle_correction_v1");
  const pendingCorrection = productState.pendingBattleCorrection;
  const correctionEnabled = productState.officialBattleCorrectionVersion === 1;
  const formatCorrection = (correction?: { pieceId: string; before: number | { x: number; y: number };
    after: number | { x: number; y: number }; reason: string }) => {
    if (!correction) return "";
    const format = (value: typeof correction.before) =>
      typeof value === "number" ? String(value) : `(${value.x}, ${value.y})″`;
    return [unitNames[correction.pieceId] ?? correction.pieceId,
      format(correction.before) + " → " + format(correction.after), correction.reason].join(" · ");
  };
  const casualtyDomain = seatCasualtyDomain(scene.parameterDomains, viewer.seatKey, hasCurrentLegalSpace);
  const waitingSide = !casualtyDomain && ["player1", "player2"].includes(productState.activeSideKey)
    && viewer.seatKey && productState.activeSideKey !== viewer.seatKey
    ? (productState.activeSideKey === "player1" ? "P1" : "P2") : null;
  const actionEntries: Array<{
    finite?: BattlefieldActionV1;
    domain?: BattlefieldParameterDomainV1;
    raw: Record<string, any>;
    pieceId: string | null;
  }> = hasCurrentLegalSpace && !waitingSide ? [
    ...scene.finiteActions.filter(() => !casualtyDomain).map(finite => ({
      finite,
      raw: view.legalSpace?.finiteActions?.find((row: any) => row.actionKey === finite.actionKey)?.action ?? {},
      pieceId: finite.pieceId,
    })),
    ...scene.parameterDomains.filter(domain => domain.parameterKind !== "battle_correction_v1" && (!casualtyDomain || casualtyDomain.domainId === domain.domainId))
      .map(domain => ({ domain, raw: domainDetails(domain.raw), pieceId: domain.pieceId })),
  ] : [];
  const availableActions = actionEntries.map(row => {
    const raw = row.raw;
    const source = raw.sourceAction ?? raw;
    const actorId = raw.parameterSchema?.activeUnitId?.const ?? row.pieceId ?? source.actorPieceId ?? source.actingPieceId;
    const actor = roomPieces.find((piece: any) => piece.id === actorId);
    return { ...row,
      actorId: actor && actor.sideKey === viewer.seatKey ? actor.id as string : null,
      actionType: raw.actionType,
      isDeployment: row.domain?.isDeployment ?? row.finite?.isDeployment,
      cardEffect: source.sourceKind === "card_feature" || (source.sourceKind !== "unit_feature"
        && Boolean(source.sourceCardInstanceId || source.constraints?.sourceCardInstanceId || cardNames[source.sourceInstanceId])),
      ability: Boolean(source.abilityName || source.sourceKind === "unit_feature"),
    };
  });
  const continuingAction = availableActions.some(({ raw, actionType }) =>
    Boolean(raw.resolutionStage || raw.windowHash || raw.attackSequenceId)
      || /^(?:pass_reaction|resolve_reaction|(?:roll|choose|resolve|finish)_(?:ranged|melee)_|resolve_(?:charge|automatic_hits|impact)$|roll_declared_charge$)/.test(actionType ?? ""));
  const continuing = !waitingSide && Boolean(continuingAction || currentTimeline?.sequenceOpen
    || currentTimeline?.openReaction || productState.pendingAction || productState.pendingAttack
    || productState.pendingRangedAttackSequence || productState.pendingLifeSupportReaction
    || productState.pendingRestorationReaction);
  const activation = !continuing && availableActions.find(row => row.actorId && row.actionType === "finish_activation"
    && row.raw.constraints?.windowStage && row.raw.constraints?.beforeActionFinishCountsAsHold !== false);
  const actorIds = [...new Set(availableActions.flatMap(row => row.actorId ? [row.actorId] : []))];
  const actorId = activation ? activation.actorId : !continuing && actionActor?.roomId === scene.roomId
    && actorIds.includes(actionActor.pieceId) ? actionActor.pieceId : null;
  const actorLabel = (id: string) => {
    const name = unitNames[id] || id;
    const copies = roomPieces.filter((piece: any) => piece.sideKey === viewer.seatKey && unitNames[piece.id] === name);
    const ordinal = copies.findIndex((piece: any) => piece.id === id);
    return copies.length > 1 && ordinal >= 0 ? `${name} · ${ordinal + 1}` : name;
  };
  const actionGroups = {
    steps: { title: zh ? "当前结算步骤" : "Current resolution step", rows: availableActions.filter(row => continuing
      && (!cardFilter || row.actionType?.startsWith("pass_") || !row.ability || usesCard(row.raw, cardFilter.cardInstanceId))) },
    actions: { title: zh ? "单位动作" : "Unit actions", rows: availableActions.filter(row => !continuing && row.actorId
      && row.actorId === actorId && !row.isDeployment && !row.cardEffect && !row.ability
      && (!cardFilter || row.actionType === "finish_activation")) },
    deployment: { title: zh ? "进场方式" : "Deployment options", rows: availableActions.filter(row => !continuing
      && row.actorId === actorId && row.isDeployment && (!cardFilter || usesCard(row.raw, cardFilter.cardInstanceId))) },
    abilities: { title: zh ? "单位技能" : "Unit abilities", rows: availableActions.filter(row => !continuing
      && (!row.actorId || row.actorId === actorId) && !row.isDeployment && !row.cardEffect && row.ability
      && (!cardFilter || usesCard(row.raw, cardFilter.cardInstanceId))) },
    cards: { title: zh ? "卡牌效果" : "Card effects", rows: availableActions.filter(row => !continuing && row.cardEffect
      && !row.isDeployment && (!row.actorId || row.actorId === actorId)
      && (!cardFilter || usesCard(row.raw, cardFilter.cardInstanceId))) },
    phase: { title: zh ? "阶段操作" : "Phase actions", rows: availableActions.filter(row => !continuing
      && !row.actorId && !row.cardEffect && !row.ability && !row.isDeployment && (!cardFilter || row.actionType === "pass")) },
  };
  const selectedDomain = hasCurrentLegalSpace
    ? scene.parameterDomains.find(entry => entry.domainId === selectedDomainId) ?? null : null;
  const deploymentEditor = Boolean(selectedDomain?.isDeployment);
  const deploymentName = (domain: BattlefieldParameterDomainV1) => {
    const title = unitNames[domain.pieceId || ""] || domain.label;
    const copies = [...new Set(deploymentDomains.filter((entry) => unitNames[entry.pieceId || ""] === title)
      .map(entry => entry.pieceId))];
    const ordinal = copies.indexOf(domain.pieceId);
    const group = copies.length > 1 && ordinal >= 0
      ? (zh ? `${title} · 第 ${ordinal + 1} 队` : `${title} · Group ${ordinal + 1}`)
      : title;
    const ability = domainDetails(domain.raw).abilityName;
    return domain.actionType !== "deploy" && typeof ability === "string" ? `${group} · ${ability}` : group;
  };
  const visiblePreview = scene.previewId && scene.previewId !== dismissedPreviewId
    ? view.pendingPreview
    : null;
  const previewAction = visiblePreview?.core?.action;
  const respondingSeat = casualtyDomain ? viewer.seatKey : productState.activeSideKey;
  const nextSide = respondingSeat === "player1" ? "P1" : respondingSeat === "player2" ? "P2" : null;
  const lastApplyInView = lastTurnApply && lastTurnApply.roomId === scene.roomId
    && lastTurnApply.revision === scene.stateRevision ? lastTurnApply : null;
  const phaseChanged = lastApplyInView && (lastApplyInView.round !== productState.round || lastApplyInView.phase !== productState.phase);
  const turnFeedback = phaseChanged
    ? (zh ? `已进入第 ${productState.round} 轮 · ${PHASE_NAMES[productState.phase]?.[0] ?? productState.phase}`
      : `Round ${productState.round} · ${PHASE_NAMES[productState.phase]?.[1] ?? productState.phase}`)
    : lastApplyInView && nextSide
      ? (zh ? `已确认 · ${waitingSide ? `交给 ${nextSide}` : "仍轮到你"}`
        : `Confirmed · ${waitingSide ? `handed over to ${nextSide}` : "still your turn"}`)
      : nextSide
        ? (zh ? `当前行动方 ${nextSide}${!waitingSide && viewer.seatKey ? "（你）" : ""}`
          : `Acting now: ${nextSide}${!waitingSide && viewer.seatKey ? " (you)" : ""}`)
        : null;
  const casualtyPreview = previewAction?.resolutionStage === "defender_casualty_selection"
    || previewAction?.sourceAction?.resolutionStage === "defender_casualty_selection"
    || previewAction?.sourceAction?.sourceAction?.resolutionStage === "defender_casualty_selection"
    || (Boolean(previewAction) && scene.parameterDomains.some(domain => domain.domainId === nativeDomainId
      && BOARD_CASUALTY_KINDS.has(domain.parameterKind || "")));
  const casualtyKey = casualtyDomain && `${timelineRoom?.roomId}:${timelineRoom?.stateRevision}:${casualtyDomain.domainId}`;
  const casualtyIds = casualtyDraft && casualtyDraft.key === casualtyKey ? casualtyDraft.ids : [];
  const casualtyChoices = casualtyDomain?.pieceId
    ? inspectBoardCasualtySelection(casualtyDomain.raw, casualtyDomain.pieceId, casualtyIds) : null;
  const boardCasualties = Boolean(casualtyChoices);
  const allocationWaiting = currentTimeline?.entries.findLast(row => !row.explanation)?.kind === "allocation";
  useEffect(() => {
    if (casualtyKey) setTableTool(null);
  }, [casualtyKey]);
  const assaultRestriction = scene.preview?.disengageAssaultRestriction;
  const viewBox = sceneViewBox(
    scene.widthMilliInches,
    scene.heightMilliInches,
    zoom,
    pan.x,
    pan.y,
  );
  const boardHeight = windowWidth >= 980
    ? 560
    : clamp((windowWidth - 56) * (scene.heightMilliInches / scene.widthMilliInches), 260, 430);
  const desktop = windowWidth >= 980;
  const pathPoints = selectedDomain ? draft?.path || [] : [];
  const placementPoints = selectedDomain ? draft?.placements || [] : [];
  const modelsById = useMemo(
    () => new Map(scene.models.map((model) => [model.id, model])),
    [scene.models],
  );
  const selectedModel = selectedModelId ? modelsById.get(selectedModelId) || null : null;
  const selectedPiece = selectedModel && roomPieces.find((piece: any) => piece.id === selectedModel.pieceId);
  const selectedHasAction = selectedModel && [
    ...scene.parameterDomains, ...scene.finiteActions,
  ].some(action => action.pieceId === selectedModel.pieceId);
  const disabledDiagnostics = hasCurrentLegalSpace && Array.isArray(view.legalSpace?.disabledDiagnostics)
    ? view.legalSpace.disabledDiagnostics.filter((row: any) =>
      row.action && (!row.action.pieceId || row.action.pieceId === (actorId ?? selectedModel?.pieceId)))
    : [];
  const unavailableHint = waitingSide
    ? (zh ? `等待 ${waitingSide} 提交当前步骤。` : `Waiting for ${waitingSide} to submit this step.`)
    : !capabilities.has("preview") ? (zh ? "此席位只能查看战桌。" : "This seat can only observe.")
    : visiblePreview ? (zh ? "先确认或取消当前预览，再换动作。" : "Confirm or dismiss the current preview before choosing another action.")
    : selectedModel?.destroyed ? (zh ? "该模型已离场。" : "This model has left the table.")
    : selectedModel && selectedModel.sideKey !== viewer.seatKey
      ? (zh ? "这是对方的模型，本席不能操作。" : "This model belongs to the other seat.")
      : selectedPiece?.activatedPhases?.[productState.phase] === true && !selectedHasAction
        ? (zh ? "该单位在当前阶段已经激活。" : "This unit has already activated in this phase.")
        : selectedModel && hasCurrentLegalSpace && !selectedHasAction && !disabledDiagnostics.length
          ? (zh ? "规则器在当前步骤没有给这支编队提供动作。" : "The rules offer no action for this unit in the current step.")
          : null;
  const lineOfSight = lineResult === "unavailable" || (lineResult?.roomId === projection.room?.roomId
    && lineResult?.stateRevision === projection.room?.stateRevision) ? lineResult : null;
  const toolModel = (point: TableToolPoint) => point.modelId ? modelsById.get(point.modelId) : null;
  const toolLine = toolPoints.map(point => toolModel(point) || point);
  const [toolStart, toolEnd] = toolLine;
  const sourceModelId = toolPoints[0]?.modelId;
  const targetModelId = toolPoints[1]?.modelId;
  const losPairOnTable = toolLine.length === 2 && toolPoints.every((point) => {
    const model = toolModel(point);
    return model?.kind === "model" && !model.destroyed;
  });
  const measuredInches = toolStart && toolEnd ? (
    "kind" in toolStart && toolStart.kind === "model" && "kind" in toolEnd && toolEnd.kind === "model"
      ? measureBattlefieldDistance(toolStart, toolEnd, toolStart)
      : movementPathInches(toolStart, [toolEnd])
  ) : null;
  useEffect(() => {
    setToolPoints([]);
    setToolMessage(null);
  }, [projection.room?.roomId]);
  useEffect(() => {
    setLineOfSight(null);
    if (tableTool !== "los" || !sourceModelId || !targetModelId || !losPairOnTable) return;
    let current = true;
    void dispatch({ type: "read_model_los", sourceModelId, targetModelId }).then(result => {
      if (current) setLineOfSight(result.ok ? result.lineOfSight as ModelLineOfSight : "unavailable");
    }).catch(() => {
      if (current) setLineOfSight("unavailable");
    });
    return () => { current = false; };
  }, [tableTool, sourceModelId, targetModelId, losPairOnTable, projection.room?.roomId, projection.room?.stateRevision, dispatch]);
  const movingDomain = selectedDomain?.support === "official_standard_move" ? selectedDomain : null;
  const movementOptions = hasCurrentLegalSpace && selectedModel && !selectedModel.destroyed
    && selectedModel.sideKey === viewer.seatKey ? scene.parameterDomains.filter((domain) => (
      domain.pieceId === selectedModel.pieceId
      && (domain.support === "official_standard_move" || domain.actionType === "resolve_charge")
    )) : [];
  const directMove = movementOptions.find((domain) => domain.support === "official_standard_move"
    && domain.actionType === "move")
    || movementOptions.find((domain) => domain.support === "official_standard_move");
  const selectedEntry = selectedDomain?.entrySegments.find(segment => segment.segmentId === draft?.entrySegmentId);
  const deploymentEdges = deploymentEditor ? (selectedDomain?.entrySegments ?? []).filter(isDeploymentEdge) : [];
  const along = entryOffsetMilliInches(draft?.entryOffsetInches ?? "", selectedEntry);
  const entryPoint = selectedEntry && isDeploymentEdge(selectedEntry) && along !== null
    ? pointOnDeploymentEdge(selectedEntry, along, scene) : null;
  const deploymentLeader = selectedDomain?.modelProfiles.find(model => model.modelId === draft?.leadingModelId);
  const deploymentOrigin = selectedEntry && isDeploymentEdge(selectedEntry) && along !== null
    ? deploymentEntryOrigin(selectedEntry, along, scene, deploymentLeader) : null;
  const deploymentLimit = deploymentOrigin ? selectedDomain?.maxDistanceMilliInches : null;
  const leaderGeometry = deploymentLeader ? { id: deploymentLeader.modelId, ...deploymentLeader,
    xMilliInches: 0, yMilliInches: 0, baseRotationDegrees: 0, kind: "model", destroyed: false,
    geometryRenderable: Boolean(deploymentLeader.baseShape && deploymentLeader.baseWidthMilliInches && deploymentLeader.baseDepthMilliInches),
  } as const : null;
  const deploymentBounds = leaderGeometry && deploymentOrigin ? baseCenterBounds(leaderGeometry, scene) : null;
  const tableEntry = selectedEntry && isDeploymentEdge(selectedEntry) ? selectedEntry : null;
  const fixedEntryLine = tableEntry && along !== null && selectedDomain?.parameterKind !== "official_selected_roster_spatial_path_v1"
    ? { axis: ["top", "bottom"].includes(tableEntry.side) ? "x" as const : "y" as const, coordinate: along } : undefined;
  const clearance = deploymentBounds && tableEntry ? {
    left: { x: 0, y: 0, width: deploymentBounds.minX, height: scene.heightMilliInches },
    right: { x: deploymentBounds.maxX, y: 0, width: scene.widthMilliInches - deploymentBounds.maxX, height: scene.heightMilliInches },
    bottom: { x: 0, y: 0, width: scene.widthMilliInches, height: deploymentBounds.minY },
    top: { x: 0, y: deploymentBounds.maxY, width: scene.widthMilliInches, height: scene.heightMilliInches - deploymentBounds.maxY },
  }[tableEntry.side] : null;
  const clearanceDepth = clearance && tableEntry
    ? (tableEntry.side === "left" || tableEntry.side === "right" ? clearance.width : clearance.height) / 1000 : null;
  const measureModel = dragPosition
    ? (deploymentDrag.current ? leaderGeometry : modelsById.get(dragPosition.modelId)) : selectedModel;
  const measureLabel = deploymentDrag.current ? (zh ? "部署领队" : "Deploying leader") : selectedModel?.label;
  const edgeDistances = measureModel && dragPosition
    ? measureBoardEdges(measureModel, dragPosition, scene.widthMilliInches, scene.heightMilliInches) : null;

  const moveEndpoint = movingDomain && draft?.leadingModelId === measureModel?.id
    ? draft?.path.at(-1) : undefined;
  const measurePoint = dragPosition || moveEndpoint || measureModel;
  const measurements = measureModel?.kind === "model" && !measureModel.destroyed && measurePoint && showMeasurements
    ? scene.models.filter((other) => other.kind === "model" && !other.destroyed && other.id !== measureModel.id)
      .map((other) => {
        const planned = movingDomain && (draft?.leadingModelId === other.id
          ? draft?.path.at(-1) : draft?.placements.find(row => row.modelId === other.id));
        const model = planned ? { ...other, xMilliInches: planned.xMilliInches, yMilliInches: planned.yMilliInches } : other;
        return { model, distance: measureBattlefieldDistance(measureModel, model, measurePoint) };
      })
      .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
    : [];
  const liveLeaderPoint = dragPosition?.modelId === draft?.leadingModelId ? dragPosition : null;
  const leaderOrigin = movingDomain && draft?.leadingModelId
    ? movingDomain.modelStartPoints[draft.leadingModelId] || modelsById.get(draft.leadingModelId)
    : null;
  const movePath = liveLeaderPoint
    ? (deploymentDrag.current ? [liveLeaderPoint]
      : [...(modelDrag.current?.replaceEndpoint ? pathPoints.slice(0, -1) : pathPoints), liveLeaderPoint])
    : pathPoints;
  const pathStart = leaderOrigin || deploymentOrigin;
  const movementUsed = pathStart && movePath.length ? movementPathInches(pathStart, movePath) : null;
  const movementMaximum = movingDomain?.maxDistanceMilliInches ?? deploymentLimit;
  const draftOutsideRange = movementUsed !== null && movementMaximum != null && movementUsed * 1000 > movementMaximum;
  const selectedMedia = selectedModel
    ? mediaForUnit(selectedModel.officialUnitRecordKey, selectedModel.unitId) : null;
  const selectedGameMedia = gameMediaFor(selectedModel?.officialUnitRecordKey);
  const selectedGameEffect = selectedGameMedia?.effect;
  const availableGamePreview = selectedGameEffect?.path || selectedGameMedia?.voice.selected[0];
  const selectedReleaseMedia = selectedModel?.officialUnitRecordKey
    ? boundMedia?.units[selectedModel.officialUnitRecordKey] : null;
  const selectedProductPhoto = selectedReleaseMedia?.status === "reviewed_product_photo"
    ? mediaUri(selectedReleaseMedia.path) : null;
  const selectedPieceId = selectedModel?.pieceId || roomPieces.find((piece: any) =>
    Array.isArray(piece.models) && piece.models.some((model: any) => model.id === selectedModelId))?.id || selectedModelId;
  const selectedRoomPiece = roomPieces.find((piece: any) => piece.id === selectedPieceId);
  const inspectedLiveModel = Array.isArray(selectedRoomPiece?.models)
    ? selectedRoomPiece.models.find((model: any) => model.id === selectedModelId) : null;
  const liveUnitPreview = selectedRoomPiece ? {
    name: unitNames[selectedPieceId ?? ""] || selectedPieceId || "",
    remainingWounds: Number.isFinite(inspectedLiveModel?.remainingWounds) ? inspectedLiveModel.remainingWounds : null,
  } : undefined;
  const selectedUnitThreat = view.battleWorkbench?.threat?.perUnit?.find((entry: any) => (
    entry.unitId === selectedPieceId
  ));
  const threatRegions: any[] = !showThreatReference ? []
    : threatMode === "friendly_aggregate"
      ? (view.battleWorkbench?.threat?.aggregates?.friendly?.regions || [])
      : threatMode === "enemy_aggregate"
        ? (view.battleWorkbench?.threat?.aggregates?.enemy?.regions || [])
        : threatMode === "charge_engagement"
          ? (selectedUnitThreat?.charge?.regions || [])
          : (selectedUnitThreat?.weapons || [])
            .filter((weapon: any) => !selectedThreatWeaponId || weapon.weaponId === selectedThreatWeaponId)
            .flatMap((weapon: any) => threatMode === "stationary_fire"
              ? weapon.stationaryRegions : weapon.moveThenAttackRegions);

  const threatModes: WorkbenchThreatMode[] = [
    "stationary_fire",
    "move_then_fire",
    "charge_engagement",
    "friendly_aggregate",
    "enemy_aggregate",
  ];
  const threatSection = view.battleWorkbench?.threat || null;
  const threatEmptyState = !showThreatReference ? null
    : !view.battleWorkbench
      ? (zh
        ? "作战工作台尚未加载到当前修订。"
        : "Battle workbench is not loaded for the current revision yet.")
    : !threatSection || threatSection.coverage === "not_loaded"
      ? (zh
        ? "威胁投影未加载（not_loaded）；未知不会画成零。"
        : "Threat projection is not_loaded for this revision; unknown is never drawn as zero.")
    : threatMode.includes("aggregate")
      ? threatRegions.length === 0
        ? (zh
          ? "该方当前没有场上单位，叠加层为空（未知，不当作零）。"
          : "This side has no on-field units; the aggregate layer is empty (unknown, never zero).")
        : null
    : !selectedModel
      ? (zh
        ? "在战场上选择一个单位以查看其威胁层。"
        : "Select a battlefield unit to inspect its threat layer.")
    : threatRegions.length === 0
      ? (zh
        ? "所选单位在此模式下没有投影区域（单位不在场上或投影未知）；不显示为零。"
        : "No projected regions for this selection in this mode (unit off the battlefield or coverage unknown); nothing is shown as zero.")
      : null;

  const workbenchRoom = view.roomProjection?.room;
  const workbenchScope = workbenchRoom && Number.isSafeInteger(workbenchRoom.stateRevision)
    ? JSON.stringify([workbenchRoom.roomId, workbenchRoom.stateRevision, workbenchRoom.stateHash, viewer.seatKey])
    : null;
  const currentWorkbench = workbenchScope !== null
    && view.battleWorkbench?.stateRevision === workbenchRoom?.stateRevision
    && (!view.battleWorkbench?.stateHash || view.battleWorkbench.stateHash === workbenchRoom?.stateHash);
  const scoresReady = currentWorkbench && ['player1','player2'].every(side=>
    view.battleWorkbench?.scoreboard?.some((entry:any)=>entry.sideKey===side &&
      Number.isFinite(entry.score) && entry.score===productState.scores?.[side]));
  const scoreMismatch = mode==='table' && detailPanel==='status' && currentWorkbench && !scoresReady
    && (productState.round>1 || productState.terminal===true || productState.gameOver===true);
  const workbenchReady = currentWorkbench && !scoreMismatch;
  const workbenchError = scoreMismatch ? "SCORE_MISMATCH"
    : workbenchFailure?.scope===workbenchScope ? workbenchFailure?.code : undefined;
  // Action controls and the combat timeline use their own authenticated reads.
  // The reference overlay and detail panels still need the current workbench.
  const needsWorkbench = showThreatReference || ["unit", "threat", "status", "markers"].includes(detailPanel);
  const lastWorkbenchSync = view.recovery?.lastSynchronizedAt;
  useEffect(() => {
    if (!needsWorkbench || !workbenchScope || !connection.visible || !connection.online || view.phase !== "ready" || workbenchReady) {
      requestedWorkbenchKey.current = null;
      return;
    }
    if (pending !== null) return;
    const key = JSON.stringify([workbenchScope, lastWorkbenchSync, workbenchRetry]);
    if (requestedWorkbenchKey.current === key) return;
    requestedWorkbenchKey.current = key;
    setWorkbenchFailure(null);
    const failed = (code: string) => {
      if (requestedWorkbenchKey.current === key) setWorkbenchFailure({ scope: workbenchScope, code });
    };
    void dispatch({ type: "load_battle_workbench" }).then(result => {
      if (!result.ok) failed(result.rejection?.code || "BATTLE_WORKBENCH_REJECTED");
    }).catch(() => failed("BATTLE_WORKBENCH_UNAVAILABLE"));
  }, [connection.online, connection.visible, dispatch, pending, view.phase, workbenchScope,
    needsWorkbench, lastWorkbenchSync, workbenchReady, workbenchRetry]);

  useEffect(() => {
    bgmPlayer.loop = bgmLoops;
    bgmPlayer.volume = mediaVolume;
    voicePlayer.volume = Math.min(1, mediaVolume + 0.25);
  }, [bgmPlayer, bgmLoops, mediaVolume, voicePlayer]);

  const playUnitAudio = async (source: string) => {
    voicePlayer.pause();
    voicePlayer.replace(source);
    await voicePlayer.seekTo(0);
    voicePlayer.play();
  };
  const playUnitVoice = async (
    model: BattlefieldModelV1 | null | undefined,
    intent: "selected" | "confirm" | "damaged" | "destroyed",
    allowWhileEnabling = false,
  ) => {
    if ((!voicesEnabled && !allowWhileEnabling) || !model) return;
    const gameVoice = starcraftTmgReleaseUnitVoiceV1(gameMediaFor(model.officialUnitRecordKey));
    const media = mediaForUnit(model.officialUnitRecordKey, model.unitId);
    const sources = (gameVoice ?? media?.voice)?.[intent] || [];
    if (!sources.length) return;
    const source = randomStarcraftTmgPresentationMediaEntryV1(sources);
    if (!source) return;
    await playUnitAudio(source);
  };

  const previewSelectedGameAudio = async () => {
    const source = availableGamePreview && mediaUri(availableGamePreview);
    if (!source) return;
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: "mixWithOthers",
      shouldPlayInBackground: false,
    });
    await playUnitAudio(source);
  };

  const selectModel = (model: BattlefieldModelV1, panel: WorkspaceDetailPanel = "unit") => {
    if (detailPanel === "actions" && panel === "unit" && model.sideKey === viewer.seatKey
      && actorIds.includes(model.pieceId) && !continuing && !activation && !visiblePreview) {
      chooseActor(model.pieceId);
      setSelectedModelId(model.id);
      void playUnitVoice(model, "selected");
      return;
    }
    setSelectedModelId(model.id);
    setSelectedThreatWeaponId(null);
    setDetailPanel(panel);
    if (panel === "unit" && model.kind === "model" && !model.destroyed
      && model.sideKey === viewer.seatKey && productState.activeSideKey === viewer.seatKey
      && !hasCurrentLegalSpace) void loadLegal();
    void playUnitVoice(model, "selected");
  };

  const roomIdentity = view.roomProjection?.room?.roomId ?? null;
  const rememberedPieces = useRef<{ roomId: string | null; models: Map<string, BattlefieldModelV1> }>({
    roomId: null, models: new Map(),
  });
  useEffect(() => {
    if (rememberedPieces.current.roomId !== roomIdentity) {
      rememberedPieces.current = {roomId: roomIdentity, models: new Map()};
    }
    for (const model of scene.models) rememberedPieces.current.models.set(model.pieceId, model);
  }, [roomIdentity, scene.models]);

  const cueBatch = view.lastReceipt?.presentationCueBatch;
  useEffect(() => {
    const cueBatchHash = typeof cueBatch?.cueBatchHash === "string"
      ? cueBatch.cueBatchHash
      : null;
    if (!cueBatchHash || cueBatchHash === lastPlayedCueBatchHash.current) return;
    lastPlayedCueBatchHash.current = cueBatchHash;
    if (!voicesEnabled) return;
    const cues = Array.isArray(cueBatch.cues) ? cueBatch.cues : [];
    const cue = [...cues].reverse().find((entry) => (
      entry && ["confirm", "damaged", "destroyed"].includes(entry.voiceIntent)
    ));
    if (!cue) return;
    const pieceId = cue.voiceIntent === "confirm"
      ? cue.actorPieceId
      : cue.targetPieceId;
    const model = rememberedPieces.current.models.get(pieceId);
    void playUnitVoice(model, cue.voiceIntent);
  }, [cueBatch, scene.models, voicesEnabled]);

  const toggleVoices = async () => {
    const next = !voicesEnabled;
    if (next) {
      await setAudioModeAsync({
        playsInSilentMode: true,
        interruptionMode: "mixWithOthers",
        shouldPlayInBackground: false,
      });
    } else {
      voicePlayer.pause();
    }
    setVoicesEnabled(next);
    if (next) void playUnitVoice(selectedModel, "selected", true);
  };

  const showSoundtracks = async () => {
    setSoundtrackChoices(!soundtrackChoices);
    if (soundtrackChoices) return;
    const url = mediaUri("/assets/soundtrack/catalog.json");
    if (!url) return;
    try {
      const response = await fetch(url);
      if (!response.ok) return;
      const { tracks } = await response.json();
      setInstalledTracks(tracks.filter((t: { installed: boolean }) => t.installed)
        .map((t: { id: string }) => t.id));
    } catch { setInstalledTracks([]); }
  };
  const loadBgm = (uri: string, title: string, loop: boolean) => {
    bgmPlayer.pause();
    bgmPlayer.replace(uri);
    bgmPlayer.loop = loop;
    bgmPlayer.volume = mediaVolume;
    setBgmLoops(loop);
    setBgmTitle(title);
    setBgmLoaded(true);
    setBgmPlaying(false);
  };
  const chooseBgm = async () => {
    const picked = await DocumentPicker.getDocumentAsync({
      type: "audio/*",
      copyToCacheDirectory: true,
      multiple: false,
      base64: false,
    });
    const asset = picked.canceled ? null : picked.assets[0];
    if (!asset) return;
    loadBgm(asset.uri, asset.name, true);
    setSoundtrackChoices(false);
  };

  const toggleBgm = async () => {
    if (!bgmLoaded) return;
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: "mixWithOthers",
      shouldPlayInBackground: false,
    });
    if (bgmPlaying) bgmPlayer.pause();
    else bgmPlayer.play();
    setBgmPlaying(!bgmPlaying);
  };
  const deploymentLanding = selectedDomain?.support === "official_standard_deploy" && !visiblePreview
    && draft?.leadingModelId && pathPoints.at(-1);
  const draftBases = deploymentLanding && draft?.leadingModelId
    ? [{ ...deploymentLanding, modelId: draft.leadingModelId }, ...placementPoints] : placementPoints;
  const draftPlacementGeometries: BattlefieldPlacementV1[] = draftBases.map((point) => {
    const model = modelsById.get(point.modelId);
    const profile = selectedDomain?.modelProfiles.find((entry) => (
      entry.modelId === point.modelId
    ));
    return {
      modelId: point.modelId,
      xMilliInches: point.xMilliInches,
      yMilliInches: point.yMilliInches,
      baseShape: model?.baseShape ?? profile?.baseShape ?? null,
      baseWidthMilliInches: model?.baseWidthMilliInches
        ?? profile?.baseWidthMilliInches ?? null,
      baseDepthMilliInches: model?.baseDepthMilliInches
        ?? profile?.baseDepthMilliInches ?? null,
      horizontalArmDepthMilliInches: model?.horizontalArmDepthMilliInches ?? profile?.horizontalArmDepthMilliInches,
      verticalArmWidthMilliInches: model?.verticalArmWidthMilliInches ?? profile?.verticalArmWidthMilliInches,
      localVerticesMilliInches: model?.localVerticesMilliInches ?? profile?.localVerticesMilliInches,
      baseRotationDegrees: model?.baseRotationDegrees
        ?? profile?.baseRotationDegrees ?? 0,
      geometryRenderable: model?.geometryRenderable === true
        || Boolean(profile?.baseShape && profile.baseWidthMilliInches
          && profile.baseDepthMilliInches),
    };
  });

  useEffect(() => {
    nativePointPicker.current = null;
    nativeTargetPicker.current = null;
    setNativeDomainId(null);
    setSelectedDomainId(null);
    setDraft(null);
    setDismissedPreviewId(null);
    setErrorCode(null);
    setDeploymentListOpen(true);
    setCoordinateInput({ xInches: "", yInches: "" });
  }, [scene.roomId, scene.stateRevision]);

  useEffect(() => {
    if (scene.previewId) setDismissedPreviewId(null);
  }, [scene.previewId]);

  useEffect(() => {
    setActionActor(null);
    setResourceCardFilter(null);
  }, [scene.roomId, viewer.seatKey, productState.activeSideKey, productState.phase]);

  const resetView = (clearInteraction = false) => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    if (clearInteraction) {
      setSelectedModelId(null);
      setSelectedDomainId(null);
      setDraft(null);
    }
  };

  const loadLegal = async () => {
    if (!canLoadLegal) return;
    setPending("legal");
    setErrorCode(null);
    setNotice(null);
    try {
      const result = await dispatch({ type: "load_legal_space" });
      if (!result.ok || fromCache(result)) setErrorCode(result.rejection?.code || "LEGAL_SPACE_REJECTED");

    } finally {
      setPending(null);
    }
  };

  const autoLegalProjection = useRef<string | null>(null);
  const lastRoomSync = view.recovery?.lastSynchronizedAt;
  useEffect(() => {
    // Backgrounding clears LegalSpace even when the public room revision stays put.
    if (!connection.visible || !connection.online || hasCurrentLegalSpace) {
      autoLegalProjection.current = null;
      return;
    }
    // Review uses the current scoreboard, not next round's legal menu.
    if (mode==='table' && productState.round===2 && productState.phase==='start_of_round'
      && detailPanel !== "referee" && !allocationWaiting) return;
    if ((!["actions", "unit"].includes(detailPanel) && !(detailPanel === "referee" && correctionEnabled) && !allocationWaiting)
      || !canLoadLegal || !viewer.seatKey || !projection.room) return;
    const identity = JSON.stringify([projection.room.roomId, projection.room.stateRevision, viewer.seatKey, lastRoomSync]);
    if (autoLegalProjection.current === identity) return;
    autoLegalProjection.current = identity;
    void loadLegal();
  }, [mode, productState.round, productState.phase, detailPanel, allocationWaiting, correctionEnabled, hasCurrentLegalSpace, canLoadLegal, productState.activeSideKey, viewer.seatKey,
    projection.room?.roomId, projection.room?.stateRevision, connection.visible, connection.online, lastRoomSync]);

  useEffect(() => {
    if (pendingCorrection?.reviewer && pendingCorrection.reviewer === viewer.seatKey) setDetailPanel("referee");
    else if (continuing && productState.activeSideKey === viewer.seatKey) setDetailPanel("actions");
  }, [pendingCorrection?.reviewer, continuing, productState.activeSideKey, viewer.seatKey, scene.stateRevision]);

  const clearActionDraft = () => {
    nativePointPicker.current = null;
    nativeTargetPicker.current = null;
    setNativeDomainId(null);
    setSelectedDomainId(null);
    setDraft(null);
    setErrorCode(null);
    setNotice(null);
    setDeploymentListOpen(true);
    setDeploymentDetailsOpen(false);
  };

  const chooseActor = (id: string) => {
    if (!scene.roomId || !actorIds.includes(id) || continuing || visiblePreview || pending
      || (activation && activation.actorId !== id)) return;
    if (actorId !== id) clearActionDraft();
    setActionActor({ roomId: scene.roomId, pieceId: id });
    setSelectedModelId(scene.models.find(model => model.pieceId === id && !model.destroyed)?.id ?? null);
    setDetailPanel("actions");
  };

  const previewUnavailable = zh ? "预览尚未返回。同步后请刷新行动，重新预览。"
    : "Preview unavailable. Refresh actions after reconnecting.";
  const previewFinite = async (actionKey: string) => {
    if (!canPreview) return;
    setPending("preview");
    setErrorCode(null);
    setNotice(null);
    try {
      const result = await dispatch({ type: "preview_finite", actionKey });
      if (fromCache(result)) setErrorCode(previewUnavailable);
      else if (!result.ok) setErrorCode(previewRejectionText(result, zh));
      else setNotice(zh ? "权威 Preview 已生成，尚未改变房间状态。" : "Authoritative Preview ready; room state is unchanged.");
    } finally {
      setPending(null);
    }
  };

  const chooseDomain = (domain: BattlefieldParameterDomainV1) => {
    const entrySegment = domain.entrySegments[0];
    const deployment = domain.support === "official_standard_deploy";
    const tableEntry = deployment && domain.entrySegments.some(isDeploymentEdge);
    const defaultLeader = deployment ? domain.modelIds[0] ?? null : null;
    if (deployment) {
      setDeploymentListOpen(false);
      setDeploymentDetailsOpen(false);
    }
    nativePointPicker.current = null;
    nativeTargetPicker.current = null;
    setNativeDomainId(null);
    setSelectedDomainId(domain.domainId);
    if (defaultLeader) setSelectedModelId(defaultLeader);
    setErrorCode(null);
    setNotice(null);
    setDraft({
      domainId: domain.domainId,
      leadingModelId: defaultLeader,
      entrySegmentId: tableEntry ? null : entrySegment?.segmentId || null,
      entryOffsetInches: tableEntry ? "" : defaultEntryOffset(entrySegment),
      path: [],
      placements: [],
      tokenDisplacements: [],
      mode: tableEntry ? "entry" : "path",
    });
    setCoordinateInput({ xInches: "", yInches: "" });
  };

  const beginMovement = (domain: BattlefieldParameterDomainV1, leader: BattlefieldModelV1) => {
    if (!canPreview || visiblePreview || domain.pieceId !== leader.pieceId) return;
    chooseActor(leader.pieceId);
    chooseDomain(domain);
    setSelectedModelId(leader.id);
    setDraft((previous) => previous && { ...previous, leadingModelId: leader.id });
    setDetailPanel("actions");
  };

  const selectLeadingModel = (modelId: string) => {
    if (!selectedDomain || !["official_standard_move", "official_standard_deploy"]
      .includes(selectedDomain.support)) return;
    const model = modelsById.get(modelId);
    if (model) selectModel(model, "actions");
    else setSelectedModelId(modelId);
    setDraft({
      domainId: selectedDomain.domainId,
      leadingModelId: modelId,
      entrySegmentId: draft?.entrySegmentId || null,
      entryOffsetInches: draft?.entryOffsetInches ?? "",
      path: [],
      placements: [],
      tokenDisplacements: [],
      mode: draft?.mode === "entry" || draft?.mode === "landing" ? draft.mode : "path",
    });
    setCoordinateInput({ xInches: "", yInches: "" });
  };

  const activeRemainingModelIds = useMemo(() => {
    if (!selectedDomain || !draft?.leadingModelId) return [];
    return selectedDomain.modelIds.filter((id) => id !== draft.leadingModelId);
  }, [selectedDomain, draft?.leadingModelId]);
  const nextPlacementModelId = activeRemainingModelIds.find((modelId) => (
    !draft?.placements.some((entry) => entry.modelId === modelId)
  )) || null;

  const worldPoint = ({ x, y, width, height }: DragPosition, allowOutside = false): BattlefieldPointV1 | null => {
    if (!Number.isFinite(x) || !Number.isFinite(y) || width <= 0 || height <= 0) return null;
    const viewport = projectStarcraftTmgBattlefieldViewportV1({
      boardWidthMilliInches: viewBox.width,
      boardHeightMilliInches: viewBox.height,
      viewportWidthPixels: width,
      viewportHeightPixels: height,
    });
    const local = viewport.viewportToWorld({ xPixels: x, yPixels: y });
    const point = {
      xMilliInches: Math.round(viewBox.worldX + local.xMilliInches),
      yMilliInches: Math.round(viewBox.worldY + local.yMilliInches),
    };
    if (!allowOutside && (point.xMilliInches < 0 || point.yMilliInches < 0
      || point.xMilliInches > scene.widthMilliInches
      || point.yMilliInches > scene.heightMilliInches)) return null;
    return point;
  };

  const nearestModel = (point: BattlefieldPointV1) => {
    const pixelsPerWorld = Math.min(
      layout.width / viewBox.width,
      layout.height / viewBox.height,
    );
    const minimumRadius = 22 / pixelsPerWorld;
    const candidates = scene.models.map((model) => {
      const physicalRadius = Math.max(
        model.baseWidthMilliInches || 0,
        model.baseDepthMilliInches || 0,
      ) / 2;
      const distance = Math.hypot(
        model.xMilliInches - point.xMilliInches,
        model.yMilliInches - point.yMilliInches,
      );
      return { model, distance, hitRadius: Math.max(physicalRadius, minimumRadius) };
    }).filter((entry) => entry.distance <= entry.hitRadius)
      .sort((left, right) => left.distance - right.distance);
    return candidates[0]?.model;
  };

  const appendDraftPoint = (point: BattlefieldPointV1, snapNotice?: string) => {
    if (nativePointPicker.current) {
      nativePointPicker.current(point);
      nativePointPicker.current = null;
      setNotice(zh ? '已填入所选位置；请继续预览。' : 'Position selected; preview to validate.');
      return;
    }
    if (!selectedDomain || !draft) {
      const model = nearestModel(point);
      if (model) selectModel(model);
      return;
    }
    if (selectedDomain.support === "unsupported" || visiblePreview) return;
    if (selectedDomain.support === "official_standard_deploy" && draft.mode === "entry") {
      setErrorCode(zh ? "先点地图上高亮的进场边段。" : "First select one of the highlighted entry edges.");
      return;
    }
    if (selectedDomain.support === "official_standard_deploy" && draft.mode === "landing") {
      if (!canPreview || visiblePreview || !draft.leadingModelId) return;
      if (rejectDeploymentPath([point])) return;
      const gaps = leaderGeometry && measureBoardEdges(leaderGeometry, point, scene.widthMilliInches, scene.heightMilliInches);
      if (gaps && Object.values(gaps).some(distance => distance < 0)) {
        setErrorCode(zh ? "领队底盘有一部分还在桌外。请把整块底盘放进桌内。"
          : "Part of the leader’s base is still off the table. Place the entire base inside.");
        return;
      }
      setErrorCode(null);
      const placements = suggestDeploymentFormation(selectedDomain, draft.leadingModelId, point, scene, scene.models);
      const next: StandardMoveDraft = { ...draft, path: [point], placements: placements ?? [],
        tokenDisplacements: [], mode: placements ? "landing" : "placements" };
      setDraft(next);
      if (placements) void previewParameterized(next, snapNotice);
      else {
        setDeploymentDetailsOpen(true);
        setNotice([snapNotice, zh ? "领队落点已选。请摆放其余模型，再预览。"
          : "Leader destination set. Place the remaining models, then preview."].filter(Boolean).join(" "));
      }
      return;
    }
    if (["official_standard_move", "official_standard_deploy"]
      .includes(selectedDomain.support) && !draft.leadingModelId) {
      setErrorCode("LEADING_MODEL_SELECTION_REQUIRED");
      return;
    }
    if (typeof draft.mode === "object") {
      const { tokenId } = draft.mode;
      if (!selectedDomain.supportsTokenDisplacements
        || !scene.tokens.some(token => token.sourceTokenId === tokenId)) return;
      const replacement = { tokenId, coordinate: point };
      const choices = draft.tokenDisplacements.some(choice => choice.tokenId === tokenId)
        ? draft.tokenDisplacements.map(choice => choice.tokenId === tokenId ? replacement : choice)
        : [...draft.tokenDisplacements, replacement];
      setDraft({ ...draft, tokenDisplacements: choices, mode: "path" });
      return;
    }
    if (draft.mode === "path") {
      if (selectedDomain.support === "official_standard_deploy"
        && selectedDomain.parameterKind !== "official_selected_roster_spatial_path_v1") {
        setDraft({ ...draft, path: [point], placements: [], tokenDisplacements: [] });
        return;
      }
      if (selectedDomain.maxPathPoints !== null
        && draft.path.length >= selectedDomain.maxPathPoints) {
        setErrorCode("PATH_POINT_LIMIT_REACHED");
        return;
      }
      if (selectedDomain.support === "official_standard_deploy" && rejectDeploymentPath([...draft.path, point])) return;
      setErrorCode(null);
      setDraft({ ...draft, path: [...draft.path, point], placements: [], tokenDisplacements: [] });
      return;
    }
    if (["official_standard_move", "official_standard_deploy"]
      .includes(selectedDomain.support) && nextPlacementModelId) {
      setDraft({
        ...draft,
        placements: [...draft.placements, { modelId: nextPlacementModelId, ...point }],
        tokenDisplacements: [],
      });
    }
  };

  const rejectDeploymentPath = (path: BattlefieldPointV1[]) => {
    if (!selectedEntry || !isDeploymentEdge(selectedEntry)) return false;
    if (!deploymentOrigin) {
      setErrorCode(zh ? "底盘放不进这个边段。请重新点选入口。" : "The base does not fit along this entry segment. Pick a new entry point.");
      return true;
    }
    const used = movementPathInches(deploymentOrigin, path);
    if (deploymentLimit != null && Math.round(used * 1000) > deploymentLimit) {
      const allowance = deploymentLimit / 1000;
      setErrorCode(zh ? `该落点需走 ${used.toFixed(2)}″，超过 ${allowance}″ 进场额度。从桌外贴边处起算，请点金色范围内。`
        : `This path needs ${used.toFixed(2)}″ of the ${allowance}″ entry allowance, measured from outside the edge. Choose a point in the shaded area.`);
      return true;
    }
    return false;
  };

  const chooseDeploymentEntry = (segment: BattlefieldEntrySegmentV1, offset = defaultEntryOffset(segment)) => {
    if (!draft || !canPreview || visiblePreview) return;
    setShowMeasurements(true);
    if (segment.kind === "unit_base_perimeter") setDeploymentDetailsOpen(true);
    setDraft({ ...draft, entrySegmentId: segment.segmentId, entryOffsetInches: offset,
      path: [], placements: [], tokenDisplacements: [], mode: isDeploymentEdge(segment) ? "landing" : "path" });
    setErrorCode(null);
    setNotice(null);
  };

  const selectToolPoint = (point: BattlefieldPointV1, model?: BattlefieldModelV1) => {
    const onField = model?.kind === "model" && !model.destroyed ? model : null;
    if (tableTool === "los" && !onField) {
      setToolMessage(zh ? "请点一个仍在场的模型。" : "Select a living model on the table.");
      return;
    }
    const picked = onField ? { xMilliInches: onField.xMilliInches,
      yMilliInches: onField.yMilliInches, modelId: onField.id } : point;
    setToolMessage(null);
    if (toolPoints.length === 1 && onField && sourceModelId === onField.id && tableTool === "los") {
      setToolMessage(zh ? "请选择另一个模型作为目标。" : "Choose a different model as the target.");
      return;
    }
    setLineOfSight(null);
    setToolPoints(toolPoints.length === 1 ? [toolPoints[0], picked] : [picked]);
  };
  const toggleTableTool = (tool: TableTool) => {
    const next = tableTool === tool ? null : tool;
    setTableTool(next);
    setLineOfSight(null);
    setToolMessage(null);
    setToolPoints(next === "los" && selectedModel?.kind === "model" && !selectedModel.destroyed
      ? [{ xMilliInches: selectedModel.xMilliInches, yMilliInches: selectedModel.yMilliInches, modelId: selectedModel.id }]
      : []);
  };

  const pickCasualty = (model: BattlefieldModelV1 | undefined) => {
    if (!casualtyKey || !casualtyChoices || !canPreview || visiblePreview) return;
    if (!model || model.kind !== "model" || model.destroyed) {
      setErrorCode(zh ? "请点棋盘上高亮的在场模型。" : "Choose a highlighted model on the table.");
      return;
    }
    const selectedIndex = casualtyIds.indexOf(model.id);
    if (selectedIndex >= 0) {
      setCasualtyDraft({ key: casualtyKey, ids: casualtyIds.slice(0, selectedIndex) });
    } else if (casualtyChoices.next.includes(model.id)) {
      setCasualtyDraft({ key: casualtyKey, ids: [...casualtyIds, model.id] });
    } else {
      setErrorCode(casualtyChoices.parameters
        ? (zh ? "本批所需模型已选齐。点已选模型可以撤回。" : "Selection complete. Tap a selected model to undo.")
        : model.pieceId === casualtyDomain?.pieceId
          ? (zh ? "按当前伤亡顺序，这个模型现在不能移除。" : "This model cannot be removed at this step.")
          : (zh ? "这个模型不属于本批承伤编队。" : "This model is outside the unit taking damage."));
      return;
    }
    setErrorCode(null);
  };

  const selectNativeAttackTarget = (model?: BattlefieldModelV1) => {
    const picker = nativeTargetPicker.current;
    if (!picker) return;
    if (!model || model.destroyed || !picker.allowed.includes(model.pieceId)) {
      setErrorCode(zh ? "这个模型不属于本批的合法目标。请点可用目标编队。" : "Choose a model from an eligible target unit.");
      return;
    }
    nativeTargetPicker.current = null;
    picker.select(model.pieceId);
    setErrorCode(null);
    setNotice(zh ? "已选目标。核对本批分配后预览。" : "Target selected. Review this batch and preview.");
  };
  const onBoardPress = (event: GestureResponderEvent) => {
    const { locationX, locationY, pageX, pageY } = event.nativeEvent;
    const svg = Platform.OS === "web" ? (boardRef.current as unknown as HTMLElement | null)?.querySelector("svg") : null;
    const bounds = svg?.getBoundingClientRect();
    const position = bounds && Number.isFinite(pageX) && Number.isFinite(pageY)
      ? { x: pageX - bounds.left - window.scrollX, y: pageY - bounds.top - window.scrollY,
        width: bounds.width, height: bounds.height }
      : { x: Number(locationX), y: Number(locationY), width: layout.width, height: layout.height };
    if (tableTool) {
      const point = worldPoint(position);
      if (point) selectToolPoint(point, nearestModel(point));
      return;
    }
    if (boardCasualties || nativeTargetPicker.current) {
      const point = worldPoint(position);
      if (point) {
        const model = nearestModel(point);
        if (boardCasualties) pickCasualty(model);
        else selectNativeAttackTarget(model);
      }
      return;
    }
    if (selectedDomain?.support === "official_standard_deploy" && draft
      && draft.mode !== "placements" && typeof draft.mode !== "object" && !visiblePreview && canPreview) {
      const at = worldPoint(position, true);
      const scale = Math.min(position.width / viewBox.width, position.height / viewBox.height);
      const edge = at && pickDeploymentEdge(selectedDomain.entrySegments.filter(isDeploymentEdge), at,
        scene, selectedDomain.modelProfiles.find(model => model.modelId === draft.leadingModelId),
        (draft.mode === "entry" ? 12 : 4) / scale);
      if (edge) {
        chooseDeploymentEntry(edge.edge, String(edge.offset / 1000));
        return;
      }
    }
    const point = worldPoint(position);
    if (point) appendDraftPoint(point);
    else if (deploymentOrigin && draft?.mode === "landing") {
      setErrorCode(zh ? "落点在桌外。请把模型放在金色范围内。" : "The destination is off the table. Choose a point inside the shaded area.");
    }
  };

  const canDragModel = Boolean(canPreview && !visiblePreview && selectedModel && directMove
    && (!selectedDomain || movingDomain) && !deploymentEditor && typeof draft?.mode !== "object");
  const canDragDeployment = Boolean(canPreview && !visiblePreview && draft?.mode === "landing"
    && entryPoint && deploymentOrigin && deploymentLeader);
  const startModelDrag = (position: DragPosition) => {
    if (canDragDeployment && entryPoint && selectedDomain && !nativePointPicker.current) {
      const pointer = worldPoint(position, true);
      const scale = Math.min(position.width / viewBox.width, position.height / viewBox.height);
      const grabAt = draft?.path.at(-1) ?? entryPoint;
      if (pointer && movementPathInches(grabAt, [pointer]) * 1000 <= 24 / scale && leaderGeometry) {
        deploymentDrag.current = { roomId: projection.room.roomId,
          revision: projection.room.stateRevision, domainId: selectedDomain.domainId, pointerAt: pointer };
        setDragFeedback(null);
        setDragPosition(movementGhost(leaderGeometry, draft?.path.at(-1) ?? deploymentOrigin ?? entryPoint));
        return true;
      }
    }
    if (!canDragModel || !selectedModel || !directMove || nativePointPicker.current) return false;
    const pointer = worldPoint(position);
    if (!pointer) return false;
    const domain = movingDomain || directMove;
    if (domain.pieceId !== selectedModel.pieceId) return false;
    const ready = movingDomain && draft?.domainId === domain.domainId ? draft : null;
    const leader = ready?.leadingModelId || selectedModel.id;
    const candidates = ready?.path.length
      ? scene.models.filter((model) => model.pieceId === selectedModel.pieceId && !model.destroyed)
      : [selectedModel];
    const pixelsPerWorld = Math.min(position.width / viewBox.width, position.height / viewBox.height);
    const hit = candidates.map((model) => {
      const endpoint = model.id === leader ? ready?.path.at(-1) : ready?.placements.find(p => p.modelId === model.id);
      const startsAt = endpoint || model;
      const range = Math.max((model.baseWidthMilliInches ?? 0) / 2,
        (model.baseDepthMilliInches ?? 0) / 2, 14 / pixelsPerWorld);
      return { model, startsAt, range, replaceEndpoint: model.id === leader && Boolean(endpoint),
        offset: Math.hypot(startsAt.xMilliInches - pointer.xMilliInches, startsAt.yMilliInches - pointer.yMilliInches) };
    }).filter((row) => row.offset <= row.range).sort((a, b) => a.offset - b.offset)[0];
    if (!hit) return false;
    if (!ready) beginMovement(domain, selectedModel);
    modelDrag.current = {
      revision: projection.room.stateRevision, roomId: projection.room.roomId,
      domainId: domain.domainId, modelId: hit.model.id, startsAt: hit.startsAt,
      pointerAt: pointer, replaceEndpoint: hit.replaceEndpoint, follower: hit.model.id !== leader,
    };
    setDragFeedback(null);
    setDragPosition(movementGhost(hit.model, hit.startsAt));
    return true;
  };

  const dragDestination = (drag: ModelDrag, position: DragPosition): BattlefieldPointV1 | null => {
    const pointer = worldPoint(position, true);
    if (!pointer) return null;
    const x = drag.startsAt.xMilliInches + pointer.xMilliInches - drag.pointerAt.xMilliInches;
    const y = drag.startsAt.yMilliInches + pointer.yMilliInches - drag.pointerAt.yMilliInches;
    return { xMilliInches: x, yMilliInches: y };
  };

  const movementGhost = (model: Pick<BattlefieldModelV1, "id" | "baseShape" | "baseWidthMilliInches" | "baseDepthMilliInches"
    | "baseRotationDegrees" | "localVerticesMilliInches" | "geometryRenderable">,
    at: BattlefieldPointV1): BattlefieldPlacementV1 => ({
    modelId: model.id, ...at, baseShape: model.baseShape,
    baseWidthMilliInches: model.baseWidthMilliInches, baseDepthMilliInches: model.baseDepthMilliInches,
    baseRotationDegrees: model.baseRotationDegrees, localVerticesMilliInches: model.localVerticesMilliInches,
    geometryRenderable: model.geometryRenderable,
  });

  const deploymentPointer = (at: BattlefieldPointV1): PointerLanding => deploymentBounds && deploymentOrigin
    ? constrainPointerLanding(at, deploymentBounds,
      deploymentLimit != null ? { origin: deploymentOrigin, maximum: deploymentLimit } : undefined, fixedEntryLine)
    : { raw: at, landing: null, issues: ["board"] };

  const movePointer = (drag: ModelDrag, model: Parameters<typeof measureBoardEdges>[0], at: BattlefieldPointV1): PointerLanding => {
    const bounds = baseCenterBounds(model, scene);
    if (!bounds) return { raw: at, landing: null, issues: ["board"] };
    const domain = movingDomain || directMove;
    const start = domain?.modelStartPoints[drag.modelId] ?? model;
    const prior = drag.replaceEndpoint ? pathPoints.slice(0, -1) : pathPoints;
    const budget = domain?.maxDistanceMilliInches;
    const reach = !drag.follower && budget != null ? {
      origin: prior.at(-1) ?? start,
      maximum: budget - movementPathInches(start, prior) * 1000,
    } : undefined;
    return constrainPointerLanding(at, bounds, reach);
  };

  const pointerIssueText = (result: PointerLanding) => result.issues.map(issue => ({
    board: zh ? "底盘越出桌边" : "Base crosses the table edge",
    range: zh ? "超过移动额度" : "Beyond the movement allowance",
    entry_line: zh ? "该入口要求垂直进场" : "This entry requires a perpendicular path",
  })[issue]).join(zh ? "、" : ", ");

  const pointerNotice = (result: PointerLanding) => {
    if (!result.issues.length) return undefined;
    const issue = pointerIssueText(result);
    return result.landing
      ? (zh ? `${issue}，已吸附到最近的边界内位置。` : `${issue}. Snapped within the landing bounds.`)
      : (zh ? `${issue}，当前入口或路径没有可放点。` : `${issue}. No landing point for this entry or path.`);
  };

  const updateModelDrag = (position: DragPosition) => {
    const drag = modelDrag.current;
    const deploying = Boolean(deploymentDrag.current);
    const model = deploying ? leaderGeometry : drag && modelsById.get(drag.modelId);
    const at = deploying ? worldPoint(position, true) : drag && dragDestination(drag, position);
    if (!model || !at) return;
    const result = deploying ? deploymentPointer(at) : drag && movePointer(drag, model, at);
    if (!result) return;
    setDragFeedback(result);
    setDragPosition(movementGhost(model, result.landing ?? at));
  };

  const endModelDrag = (position: DragPosition | null) => {
    setDragFeedback(null);
    const entryDrag = deploymentDrag.current;
    if (entryDrag) {
      deploymentDrag.current = null;
      setDragPosition(null);
      if (!position || !canDragDeployment || entryDrag.revision !== projection.room.stateRevision
        || entryDrag.roomId !== projection.room.roomId || entryDrag.domainId !== selectedDomain?.domainId) return;
      const at = worldPoint(position, true);
      if (!at || movementPathInches(entryDrag.pointerAt, [at]) < 0.05) return;
      const checked = deploymentPointer(at);
      if (checked.landing) appendDraftPoint(checked.landing, pointerNotice(checked));
      else setErrorCode(pointerNotice(checked) ?? null);
      return;
    }
    const drag = modelDrag.current;
    modelDrag.current = null;
    setDragPosition(null);
    if (!drag || !position || !canPreview || visiblePreview
      || drag.revision !== projection.room?.stateRevision || drag.roomId !== projection.room?.roomId) return;
    const requested = dragDestination(drag, position);
    const model = modelsById.get(drag.modelId);
    if (!requested || !model || movementPathInches(drag.startsAt, [requested]) < 0.05) return;
    const checked = movePointer(drag, model, requested);
    const point = checked.landing;
    if (!point) {
      setErrorCode(pointerNotice(checked) ?? null);
      return;
    }
    setDraft((current) => {
      if (!current || current.domainId !== drag.domainId) return current;
      if (drag.follower) {
        return { ...current, placements: [
          ...current.placements.filter((row) => row.modelId !== drag.modelId),
          { ...point, modelId: drag.modelId },
        ], tokenDisplacements: [] };
      }
      const path = drag.replaceEndpoint ? current.path.slice(0, -1) : current.path;
      return { ...current, path: [...path, point], placements: [], tokenDisplacements: [], mode: "path" };
    });
    setErrorCode(null);
    setNotice([pointerNotice(checked), zh ? "移动草稿已记录。预览将校验地形、路径和落点。"
      : "Movement drafted. Preview checks terrain, path and landing."].filter(Boolean).join(" "));
  };
  useBattlefieldPointerDrag(boardRef, !boardCasualties && !tableTool && (canDragModel || canDragDeployment) && layout.width > 1,
    { start: startModelDrag, move: updateModelDrag, end: endModelDrag });

  const addCoordinateInput = () => {
    const xInches = Number(coordinateInput.xInches);
    const yInches = Number(coordinateInput.yInches);
    if (!Number.isFinite(xInches) || !Number.isFinite(yInches)) {
      setErrorCode("COORDINATE_INPUT_INVALID");
      return;
    }
    const point = {
      xMilliInches: Math.round(xInches * 1000),
      yMilliInches: Math.round(yInches * 1000),
    };
    if (point.xMilliInches < 0 || point.yMilliInches < 0
      || point.xMilliInches > scene.widthMilliInches
      || point.yMilliInches > scene.heightMilliInches) {
      setErrorCode("COORDINATE_OUTSIDE_BOARD");
      return;
    }
    setErrorCode(null);
    appendDraftPoint(point);
    setCoordinateInput({ xInches: "", yInches: "" });
  };

  const draftReady = (candidate: StandardMoveDraft | null) => {
    if (!selectedDomain || !candidate || candidate.domainId !== selectedDomain.domainId || !candidate.path.length) return false;
    if (selectedDomain.support === "legacy_path_only") return true;
    if (!candidate.leadingModelId || candidate.placements.length !== selectedDomain.modelIds.length - 1) return false;
    const entry = selectedDomain.entrySegments.find(segment => segment.segmentId === candidate.entrySegmentId);
    return selectedDomain.support === "official_standard_move" || (selectedDomain.support === "official_standard_deploy"
      && entryOffsetMilliInches(candidate.entryOffsetInches, entry) !== null);
  };
  const parameterDraftReady = draftReady(draft);
  const showInlineDeploymentError = deploymentEdges.length > 0 && Boolean(draft) && !visiblePreview;

  const previewParameterized = async (candidate = draft, snapNotice?: string) => {
    if (!canPreview || visiblePreview || !selectedDomain || !candidate || !draftReady(candidate)
      || typeof candidate.mode === "object") return;
    const entry = selectedDomain.entrySegments.find(segment => segment.segmentId === candidate.entrySegmentId);
    const selectedRosterSpatial = selectedDomain.parameterKind
      === "official_selected_roster_spatial_path_v1";
    const parameters = selectedDomain.support === "legacy_path_only"
      ? { path: candidate.path }
      : selectedDomain.support === "official_standard_deploy"
        ? {
          leadingModelId: candidate.leadingModelId,
          entrySegmentId: candidate.entrySegmentId,
          entryAlongEdgeMilliInches: entryOffsetMilliInches(candidate.entryOffsetInches, entry),
          ...(selectedRosterSpatial
            ? { path: candidate.path }
            : { endpoint: candidate.path.at(-1) }),
          placements: candidate.placements,
        }
        : {
          leadingModelId: candidate.leadingModelId,
          path: candidate.path,
          placements: candidate.placements,
        };
    setPending("preview");
    setErrorCode(null);
    try {
      const result = await dispatch({
        type: "preview_parameterized",
        domainId: selectedDomain.domainId,
        parameters: selectedDomain.supportsTokenDisplacements && candidate.tokenDisplacements.length > 0
          ? { ...parameters, tokenDisplacements: candidate.tokenDisplacements } : parameters,
      });
      if (fromCache(result)) setErrorCode(previewUnavailable);
      else if (!result.ok) setErrorCode(previewRejectionText(result, zh,
        selectedDomain.support === "official_standard_deploy" && entry !== undefined && isDeploymentEdge(entry)));
      else setNotice([snapNotice, zh ? "服务器已校验参数并密封 Preview。"
        : "The server validated the parameters and sealed the Preview."].filter(Boolean).join(" "));
    } finally {
      setPending(null);
    }
  };

  const previewParameterless = async (domainId: string) => {
    if (!canPreview) return;
    setPending("preview");
    setErrorCode(null);
    setNotice(null);
    try {
      const result = await dispatch({
        type: "preview_parameterized",
        domainId,
        parameters: {},
      });
      if (fromCache(result)) setErrorCode(previewUnavailable);
      else if (!result.ok) setErrorCode(previewRejectionText(result, zh));
      else setNotice(zh ? "权威 Preview 已生成，尚未改变房间状态。" : "Authoritative Preview ready; room state is unchanged.");
    } finally {
      setPending(null);
    }
  };

  const previewNativeForm = async (domainId: string, parameters: Record<string, unknown>) => {
    if (!canPreview) return;
    setNativeDomainId(domainId);
    setPending('preview'); setErrorCode(null); setNotice(null);
    try {
      const result = await dispatch({ type: 'preview_parameterized', domainId, parameters });
      if (fromCache(result)) setErrorCode(previewUnavailable);
      else if (!result.ok) setErrorCode(previewRejectionText(result, zh));
      else setNotice(zh ? '服务器已校验行动，等待确认。' : 'Action validated; ready to confirm.');
    } finally { setPending(null); }
  };

  const confirmAndApply = async () => {
    if (!canApply || !scene.previewId) return;
    setPending("apply");
    setErrorCode(null);
    setNotice(null);
    setLastReplayVerifiedRevision(null);
    try {
      const applied = await dispatch({
        type: "confirm_and_apply_preview",
        previewId: scene.previewId,
      });
      if (fromCache(applied) || applied.view?.recovery?.authoritativeOutcomeUncertain ||
          applied.rejection?.details?.authoritativeOutcomeUncertain === true) {
        setUnverifiedScope(scope);
        return;
      }
      if (!applied.ok) {
        setDismissedPreviewId(scene.previewId);
        setErrorCode(applied.rejection?.code || "APPLY_REJECTED");
        return;
      }
      setLastTurnApply({ roomId: scene.roomId, revision: Number(scene.stateRevision) + 1,
        round: productState.round, phase: productState.phase });
      setPending("replay");
      const replayed = await dispatch({ type: "read_replay" });
      if (!replayed.ok || fromCache(replayed)) {
        setErrorCode(replayed.rejection?.code || "REPLAY_REJECTED");
      } else {
        setLastReplayVerifiedRevision(Number((replayed.replay as {
          stateRevision?: unknown;
        } | undefined)?.stateRevision));
        setNotice(zh ? "动作已应用，重放链与当前状态一致。" : "Action applied; replay chain matches current authority.");
      }
      setDraft(null);
      setSelectedDomainId(null);
    } finally {
      setPending(null);
    }
  };

  const verifyReplay = async () => {
    if (!operational) return;
    setPending("replay");
    setErrorCode(null);
    try {
      const result = await dispatch({ type: "read_replay" });
      if (!result.ok || fromCache(result)) {
        setErrorCode(result.rejection?.code || "REPLAY_REJECTED");
      } else {
        setLastReplayVerifiedRevision(Number((result.replay as {
          stateRevision?: unknown;
        } | undefined)?.stateRevision));
        setNotice(zh ? "Replay 与当前权威投影一致。" : "Replay matches the current authoritative projection.");
      }
    } finally {
      setPending(null);
    }
  };

  const revalidateAuthority = async () => {
    if (!canRecoverIntegrity) return;
    setPending("replay");
    setErrorCode(null);
    setNotice(null);
    try {
      const revalidated = await dispatch({ type: "revalidate_authority" });
      if (!revalidated.ok || fromCache(revalidated)) {
        setErrorCode(revalidated.rejection?.code || "REPLAY_REVALIDATION_REJECTED");
        return;
      }
      setUnverifiedScope(current=>current===scope?null:current);
      setDraft(null);
      setSelectedDomainId(null);
      setNotice(zh
        ? "权威投影已刷新，Replay 重新验证通过，写入已恢复。"
        : "Authority refreshed and Replay revalidated; writes are enabled again.");
    } finally {
      setPending(null);
    }
  };

  const panStepX = scene.widthMilliInches / zoom / 5;
  const panStepY = scene.heightMilliInches / zoom / 5;
  const updateLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setLayout({ width, height });
  };
  const draftPath = pathStart
    ? [pathStart, ...movePath]
    : selectedDomain?.support === "legacy_path_only" && selectedDomain.start
      ? [selectedDomain.start, ...pathPoints]
      : pathPoints;
  const leaderDraftGhost = movingDomain && draft?.leadingModelId && pathPoints.length && !visiblePreview
    ? modelsById.get(draft.leadingModelId) : null;

  // Board-adjacent extras (communication portrait/audio and the accessible
  // model list). On desktop they stay under the board in the left pane; on
  // touch-first column layouts they render after the detail side panel so the
  // Unit/Actions/Threat panels are reachable without scrolling past them.
  // Narrow battle-table focus: informational copy (flow subtitle, match
  // contract card, map contract line) renders below the board on touch-first
  // layouts so the battlefield itself stays inside the first viewport; the
  // threat mode strip also moves below the board there so enabling a layer
  // never pushes the table down. Nothing is removed — only reordered.
  const flowSubtitleLine = (
    <Text style={styles.subtitle}>
      {zh
        ? "所有底座、坐标和动作来自观察者投影；点按只编辑提案，不直接移动棋子。"
        : "Bases, coordinates, and actions come from the viewer projection. Taps edit a proposal and never move state directly."}
    </Text>
  );
  const mapContractLine = (
    <Text style={styles.mapContractText} testID="battlefield-map-contract-v1">
      {`${scene.board.mapDisplayName || scene.board.visualPresetName || activeVisualPresetId} · ${scene.board.engagementScale || "legacy scale"} · ${scene.board.terrainPresetId || "terrain preset pending"} · seed ${scene.board.mapSeedId || scene.board.terrainSeed || "legacy"} · ${terrainCount} authoritative terrain · ${scene.board.mapRoomFreezeHash ? "room frozen" : "legacy room"} · background has no Rules authority`}
    </Text>
  );
  const threatModeStrip = showThreatReference ? (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={zh ? "威胁图层模式" : "Threat layer modes"}
      style={styles.threatModeRow}
    >
      {threatModes.map((mode) => (
        <Button
          key={mode}
          compact
          active={threatMode === mode}
          label={threatOverlayModeLabel(mode, zh)}
          onPress={() => setThreatMode(mode)}
        />
      ))}
    </View>
  ) : null;
  const matchContractCard = (
    <View style={styles.matchContract} testID="standard-match-contract">
      <Text style={styles.matchContractTitle}>
        {actionText(productState.engagementScale)} · {scene.widthMilliInches / 1000}×{scene.heightMilliInches / 1000} in
      </Text>
      <View style={styles.matchContractMetrics}>
        <Text style={styles.matchContractMetric}>{playerResourceText("player1")}</Text>
        <Text style={styles.matchContractMetric}>{playerResourceText("player2")}</Text>
        <Text style={styles.matchContractMetric}>{roomPieces.length} units</Text>
        <Text style={styles.matchContractMetric}>{reserveCount} reserve</Text>
        <Text style={styles.matchContractMetric}>{terrainCount} terrain</Text>
      </View>
      <Text style={styles.matchContractNote}>
        {zh
          ? "资源、模型底座、部署域、骰池和结算结果均由权威 Rules 投影；客户端与 Agent 不补算。"
          : "Resources, base geometry, deployment domains, dice pools, and outcomes are authoritative Rules projections; neither client nor Agent fills them in."}
      </Text>
    </View>
  );
  const boardExtras = (
    <>
      <View style={styles.mediaCard}>
        {selectedModel && selectedMedia && (
          <UnitCommunicationPortrait
            key={selectedMedia.unitKey}
            label={selectedModel.label}
            media={selectedMedia}
            visible={Boolean(connection.visible)}
            zh={zh}
          />
        )}
        {selectedModel && selectedProductPhoto && (
          <ExpoImage
            source={{ uri: selectedProductPhoto }}
            contentFit="contain"
            style={styles.commPortrait}
            accessibilityLabel={zh ? `${selectedModel.label} 官方商品照` : `${selectedModel.label} official product photo`}
          />
        )}
        <View style={styles.mediaCopy}>
          <Text style={styles.panelTitle}>{selectedModel?.label || (zh ? "未选择单位" : "No unit selected")}</Text>
          {selectedGameMedia && (
            <Text style={styles.metaText} testID="battlefield-game-media-source">
              {selectedGameMedia.game} · {selectedGameMedia.portraitDerivation === "tabletop_icon"
                ? (zh ? "区别图标 · 战桌动效" : "Variant icon · tabletop motion")
                : selectedGameMedia.portraitDerivation === "tabletop_photo"
                  ? (zh ? "单位照片 · 战桌动效" : "Unit photo · tabletop motion")
                : selectedGameMedia.portraitDerivation === "tabletop_loop"
                  ? (zh ? "游戏原图 · 自制动图" : "In-game still · custom animation")
                : selectedGameMedia.animated && selectedGameMedia.visualKind === "unit_sprite"
                ? (zh ? "游戏单位动画" : "In-game unit animation")
                : selectedGameMedia.animated ? (zh ? "游戏动态头像" : "In-game animated portrait")
                : selectedGameMedia.portraitPath ? (zh ? "游戏原图 · 战桌动效" : "In-game still · tabletop motion")
                  : (zh ? "游戏音频" : "In-game audio")}
              {selectedGameMedia.match === "game_variant" ? (zh ? " · 游戏原型" : " · Game counterpart") : ""}
            </Text>
          )}
          {selectedGameMedia?.selectedAudioSource && (
            <Text style={styles.metaText} testID="battlefield-game-selection-audio-source">
              {zh ? "点选音来源" : "Selection audio source"} · {selectedGameMedia.selectedAudioSource}
            </Text>
          )}
          {selectedMedia?.portraitPresentation?.source === "sc2_art" && (
            <Text style={styles.metaText}>{zh ? "星际争霸 II 原图 · 战桌动效" : "StarCraft II artwork · tabletop motion"}</Text>
          )}
          {selectedMedia?.portraitPresentation?.source === "unit_card_art" && (
            <Text style={styles.metaText}>{zh ? "单位卡原图 · 战桌动效" : "Unit card artwork · tabletop motion"}</Text>
          )}
          {selectedReleaseMedia && (
            <Text style={styles.metaText} testID="battlefield-release-unit-media">
              {selectedReleaseMedia.status === "reviewed_product_photo"
                ? (zh ? "官方商品照 · 卡图未提供" : "Official product photo · card image unavailable")
                : (zh ? "官方卡图未提供" : "Official card image unavailable")}
            </Text>
          )}
          {selectedMedia?.sharedCommunication && (
            <Text style={styles.metaText}>{zh ? "共用通讯形象" : "Shared comms"} · {selectedMedia.communicationChannel?.replace(/_/g, " ")}</Text>
          )}
          <Text style={styles.metaText}>
            {zh
              ? `${voicesEnabled ? "语音开启" : "语音静音"} · ${bgmLoaded ? (bgmPlaying ? "BGM 播放中" : "BGM 已暂停") : "BGM 未载入"}`
              : `${voicesEnabled ? "Voices enabled" : "Voices muted"} · ${bgmLoaded ? (bgmPlaying ? "BGM playing" : "BGM paused") : "BGM not loaded"}`}
          </Text>
          <Text style={styles.boundaryText}>
            {zh ? "声音只由本地操作或已验签 Apply 事件触发，不进入规则状态或训练数据。" : "Audio is triggered only by local selection or validated Apply events and never enters rules or training state."}
          </Text>
        </View>
        <View style={styles.mediaControls}>
          <Button compact label={voicesEnabled ? (zh ? "关闭语音" : "Mute voice") : (zh ? "开启语音" : "Enable voice")} onPress={toggleVoices} />
          {availableGamePreview && (
            <Button compact label={selectedGameEffect
              ? GAME_EFFECT_LABELS[selectedGameEffect.kind][zh ? 0 : 1]
              : (zh ? "试听点选音" : "Preview selection audio")}
              onPress={previewSelectedGameAudio} />
          )}
          <Button compact label={zh ? "游戏原声" : "Game soundtrack"} onPress={showSoundtracks} />
          {soundtrackChoices && battlefieldSoundtrack.map(track => {
            const installed = installedTracks.includes(track.id);
            const label = installed ? track.name : track.name + (zh ? " · 试听" : " · preview");
            return <Button compact key={track.id} label={label} onPress={() => {
              loadBgm(installed ? mediaUri(track.localPath)! : track.previewUrl, label, installed);
              setSoundtrackChoices(false);
            }} />;
          })}
          {bgmTitle && <Text style={styles.metaText}>{bgmTitle}</Text>}
          <Button compact label={zh ? "选择 BGM" : "Choose BGM"} onPress={chooseBgm} />
          <Button compact label={bgmPlaying ? (zh ? "暂停 BGM" : "Pause BGM") : (zh ? "播放 BGM" : "Play BGM")} disabled={!bgmLoaded} onPress={toggleBgm} />
          <Button compact label="Vol −" disabled={mediaVolume <= 0} onPress={() => setMediaVolume((value) => Math.max(0, value - 0.1))} />
          <Text style={styles.zoomText}>{Math.round(mediaVolume * 100)}%</Text>
          <Button compact label="Vol +" disabled={mediaVolume >= 1} onPress={() => setMediaVolume((value) => Math.min(1, value + 0.1))} />
        </View>
      </View>

      <View style={styles.accessibleList}>
        <Text style={styles.panelTitle}>{zh ? "可访问模型列表（44dp）" : "Accessible model list (44dp)"}</Text>
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator>
          <View style={styles.horizontalModelRow}>
          {scene.models.map((model) => (
            <Button
              key={model.id}
              compact
              active={selectedModelId === model.id}
              label={`${model.label} · ${model.sideKey}`}
              onPress={() => tableTool ? selectToolPoint(model, model) : boardCasualties ? pickCasualty(model) : selectModel(model)}
            />
          ))}
          {scene.unitAnchors.map((anchor) => (
            <Button
              key={anchor.id}
              compact
              active={selectedModelId === anchor.id}
              label={`${anchor.label} · ${actionText(anchor.currentModels)} models`}
              onPress={() => setSelectedModelId(anchor.id)}
            />
          ))}
          </View>
        </ScrollView>
      </View>
    </>
  );

  // Read only the same seat-visible rows used below. A new revision invalidates
  // the previous selection, hint and highlight together.
  const dot = mode === 'table' && draft?.mode === "landing" && !visiblePreview && !tableTool
    ? practicePoint(deploymentOrigin, deploymentBounds, deploymentLimit, tableEntry?.side) : null;
  const canTeach = Boolean(zh && scene.roomId && viewer.seatKey && capabilities.has("apply"));
  const guideRows = canTeach ? new Set(Object.values(actionGroups).flatMap(group=>group.rows)) : null;
  const step = canTeach ? guideStep({
    seat: viewer.seatKey, round: productState.round, phase: productState.phase,
    terminal: productState.terminal === true || productState.gameOver === true,
    score: productState.scores ? 'P1 '+productState.scores.player1+' ∶ '+productState.scores.player2+' P2。' : '',
    ready: operational || Boolean(pending), pending, waiting: waitingSide,
    integrityBlocked, canRecoverIntegrity, uncertain,
    scoresReady, detailsFailed: !workbenchReady && Boolean(workbenchError),
    needsControl: fenced || (projection.control?.visible === true
      && projection.control.hasActiveLease === true && projection.control.ownedByViewer !== true),
    panel: detailPanel, filtered: Boolean(cardFilter), legal: hasCurrentLegalSpace,
    tool: tableTool, points: toolPoints.length, preview: visiblePreview && (previewAction?.actionType || 'preview'),
    casualties: casualtyChoices && {ready: Boolean(casualtyChoices.parameters), count:casualtyIds.length,
      remaining:casualtyChoices.count-casualtyIds.length},
    draft: selectedDomain && draft && {mode:draft.mode,ready:parameterDraftReady}, error:errorCode,
    native: scene.parameterDomains.find(d=>d.domainId===nativeDomainId && d.support==='unsupported'
      && d.actionType!=='pass_reaction_family_window')?.actionType,
    actor:actorId, continuing, expanded:deploymentListOpen,
    onField:roomPieces.some((p:any)=>p.sideKey===viewer.seatKey && p.isOnField && !p.isDestroyed),
    rows:availableActions.map(row=>{
      const {domain,finite,raw}=row;
      const type=domain?.actionType ?? finite?.actionType ?? raw.actionType;
      return {type,first:raw.chosenFirstActorSideKey,actor:row.actorId,
        visible:guideRows?.has(row),
        key:domain?.domainId || finite?.actionKey,after:raw.constraints?.windowStage==='after_action',
        deploy:row.isDeployment, standard:domain?.support==='official_standard_deploy', models:domain?.modelIds?.length ?? 99};
    }),
  }) : {id:'',focus:'',text:'',label:'',rule:''};
  return (
    <InteractionSurface scope={scope} revision={Number(scene.stateRevision)} enabled={canTeach}
      goal={step} highlight={mode==='table'} result={errorCode || toolMessage || notice || ''}>
    <View style={styles.shell}>
      <View style={styles.titleRow}>
        <View style={styles.titleCopy}>
          <Text style={styles.eyebrow}>LEGALSPACE → PREVIEW → CONFIRM → APPLY → REPLAY</Text>
          <Text style={styles.title}>{zh ? "权威战场" : "Authoritative Battlefield"}</Text>
          {desktop ? flowSubtitleLine : null}
        </View>
        <View
          accessibilityLabel={`${zh ? "状态修订" : "State revision"} ${actionText(scene.stateRevision)}`}
          style={styles.revisionPill}
        >
          <Text style={styles.revisionText}>r{actionText(scene.stateRevision)}</Text>
        </View>
      </View>

      {desktop ? matchContractCard : null}

      {!operational && (
        <View accessibilityRole="alert" style={styles.warning}>
          <Text style={styles.warningTitle}>
            {integrityBlocked
              ? (zh ? "完整性阻断：战场只读" : "Integrity blocked: battlefield is read-only")
              : (zh ? "只读战场" : "Read-only battlefield")}
          </Text>
          <Text style={styles.warningText}>
            {uncertain
              ? (zh ? "上次提交的结果不确定。请勿重复提交，连接恢复后先校验战局。" : "Submission outcome unknown. Revalidate before retrying.")
              : integrityBlocked
              ? (zh
                  ? "Replay 与当前权威投影不一致或无法验证。必须刷新权威投影并重新验证 Replay 后才能继续写入。"
                  : "Replay did not match or could not verify. Refresh authority and revalidate Replay before any further write.")
              : fenced
              ? (zh ? "本设备的控制 fence 已过期。" : "This device has been fenced by newer control.")
              : (zh ? "离线、后台或连接未就绪时禁止提交。" : "Writes are disabled while offline, backgrounded, or not ready.")}
          </Text>
          {integrityBlocked && (
            <Button guideKey="revalidate"
              label={pending === "replay"
                ? (zh ? "重新校验中…" : "Revalidating…")
                : (zh ? controls['revalidate'].label : "Refresh authority and revalidate")}
              disabled={!canRecoverIntegrity}
              onPress={revalidateAuthority}
            />
          )}
        </View>
      )}

      {canTeach && (
        <FirstRoundTeacher key={scope} scope={scope} mode={mode} step={step}
          setMode={next=>setTeaching({scope,mode:next})} revision={Number(scene.stateRevision)}
          round={productState.round} phase={productState.phase} pieceId={actorId || selectedPieceId || undefined}
          mission={productState.officialMissionRuntimeState?.missionRecordKey}
          models={toolPoints.flatMap(point=>point.modelId?[point.modelId]:[])}/>
      )}
      <View style={[styles.workspace, desktop && styles.workspaceDesktop]}>
        <View style={[styles.boardPane, desktop && styles.boardPaneDesktop]}>
          <View style={styles.viewportControls}>
            <Button compact label="−" disabled={zoom <= 1} onPress={() => setZoom((value) => Math.max(1, value - 0.5))} />
            <Text style={styles.zoomText}>{Math.round(zoom * 100)}%</Text>
            <Button compact label="+" disabled={zoom >= 6} onPress={() => setZoom((value) => Math.min(6, value + 0.5))} />
            <Button compact label="Fit" onPress={() => resetView(false)} />
            <Button compact label="Reset" onPress={() => resetView(true)} />
            {(desktop || zoom > 1) && (
              <>
                <Button compact label="←" disabled={zoom <= 1} onPress={() => setPan((value) => ({ ...value, x: value.x - panStepX }))} />
                <Button compact label="→" disabled={zoom <= 1} onPress={() => setPan((value) => ({ ...value, x: value.x + panStepX }))} />
                <Button compact label="↑" disabled={zoom <= 1} onPress={() => setPan((value) => ({ ...value, y: value.y + panStepY }))} />
                <Button compact label="↓" disabled={zoom <= 1} onPress={() => setPan((value) => ({ ...value, y: value.y - panStepY }))} />
              </>
            )}
          </View>
          <View style={styles.displayControls}>
            <Text style={styles.displayGroupLabel}>{zh ? "显示图层" : "Display layers"}</Text>
            <Button
              compact
              active={showBattlefieldBackground}
              label={zh ? "地图背景" : "Map art"}
              onPress={() => setShowBattlefieldBackground((value) => !value)}
            />
            <Button
              compact
              active={showAuthoritativeTerrain}
              label={zh ? `规则地形 ${terrainCount}` : `Rules terrain ${terrainCount}`}
              onPress={() => setShowAuthoritativeTerrain((value) => !value)}
            />
            <Button
              compact
              active={showThreatReference}
              label={showThreatReference ? (zh ? "隐藏威胁" : "Hide threat") : (zh ? "显示威胁" : "Show threat")}
              onPress={() => setShowThreatReference((value) => !value)}
            />
          </View>
          <View style={styles.wrapRow} testID="battlefield-table-tools">
            <Button guideKey="measure" compact active={tableTool === "measure"} label={zh ? controls['measure'].label : "Ruler"}
              onPress={() => toggleTableTool("measure")} />
            <Button guideKey="los" compact active={tableTool === "los"} label={zh ? controls['los'].label : "Model LOS"}
              onPress={() => toggleTableTool("los")} />
            {tableTool && toolPoints.length > 0 && <Button compact label={zh ? "清空" : "Clear"}
              onPress={() => { setToolPoints([]); setToolMessage(null); setLineOfSight(null); }} />}
            {tableTool && <Text accessibilityLiveRegion="polite" style={styles.metaText} testID="battlefield-tool-result">
              {toolMessage || (tableTool === "measure"
                ? measuredInches === null
                  ? (zh ? "点两个位置或模型。两个模型按底盘量。" : "Pick two points or models. Two models measure base-to-base.")
                  : `${measuredInches.toFixed(2)}″`
                : toolPoints.length === 0
                  ? (zh ? "点选观察模型。" : "Select the source model.")
                  : toolPoints.length === 1
                    ? (zh ? `从 ${toolModel(toolPoints[0])?.label ?? sourceModelId} 看，点选目标模型。`
                      : `From ${toolModel(toolPoints[0])?.label ?? sourceModelId}. Select a target model.`)
                    : !losPairOnTable || lineOfSight === "unavailable" || lineOfSight?.visible === null
                      ? (zh ? "这对模型的视线暂无法核实。" : "Line of sight could not be verified.")
                      : !lineOfSight ? (zh ? "正在核实视线…" : "Checking line of sight…")
                        : [
                          lineOfSight.visible ? (zh ? "视线可见" : "Visible") : (zh ? "视线被挡" : "Blocked"),
                          lineOfSight.distanceMilliInches === null ? null : `${(lineOfSight.distanceMilliInches / 1000).toFixed(2)}″`,
                          lineOfSight.blockingTerrainIds.length ? (zh ? `阻挡地形 ${lineOfSight.blockingTerrainIds.length} 处`
                            : `${lineOfSight.blockingTerrainIds.length} terrain blockers`) : null,
                        ].filter(Boolean).join(" · "))}
            </Text>}
          </View>
          {desktop ? threatModeStrip : null}
          {desktop ? mapContractLine : null}
          <MapInteraction anchor={boardRef} disabled={!tableTool && (!canPreview || Boolean(visiblePreview))}
            id={tableTool==='measure'?(toolPoints.length?'measureEnd':'measureStart')
              :tableTool==='los'?(toolPoints.length?'losEnd':'losStart')
              :boardCasualties?'damage':nativeTargetPicker.current?'target':nativePointPicker.current?'point'
              :draft?.mode==='landing'?(dot?'ring':canDragDeployment && Platform.OS==='web'?'drag':'landing')
              :draft?.mode==='placements' || typeof draft?.mode==='object'?'formation':draft?.mode==='path'?'path':undefined} />
          <Pressable
            accessibilityRole="imagebutton"
            ref={boardRef}
            accessibilityLabel={zh ? "战场；点选模型，拖动本席选中的模型或点按添加路径"
              : "Battlefield; select a model, drag your selected model, or tap to add a waypoint"}
            onLayout={updateLayout}
            onPress={onBoardPress}
            style={[styles.boardFrame, { height: boardHeight }]}
          >
            <Svg
              width="100%"
              height="100%"
              viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
              preserveAspectRatio="xMidYMid meet"
            >
              {showBattlefieldBackground && (
                <SvgImage
                  id="battlefield-display-map-v1"
                  href={activeMapSource || STARCRAFT_TMG_BATTLEFIELD_MAP_SOURCE}
                  x={0}
                  y={0}
                  width={scene.widthMilliInches}
                  height={scene.heightMilliInches}
                  preserveAspectRatio="xMidYMid slice"
                  opacity={0.82}
                />
              )}
              {showBattlefieldBackground && scene.board.mapArtOverlays.map((overlay) => {
                const source = starcraftTmgBattlefieldMapOverlaySourceV1(
                  overlay.assetPath);
                const rect = overlay.rectangleNormalized;
                const left = scene.widthMilliInches * rect.xMin / 1000;
                const width = scene.widthMilliInches * (rect.xMax - rect.xMin) / 1000;
                return source ? (
                  <SvgImage
                    key={overlay.overlayId}
                    id={`battlefield-display-overlay-${overlay.overlayId}`}
                    href={source}
                    x={left}
                    y={scene.heightMilliInches * (1000 - rect.yMax) / 1000}
                    width={width}
                    height={scene.heightMilliInches * (rect.yMax - rect.yMin) / 1000}
                    transform={overlay.flipX
                      ? `translate(${2 * left + width} 0) scale(-1 1)`
                      : undefined}
                    preserveAspectRatio="none"
                    opacity={rect.xMin === 0 && rect.xMax === 1000
                      && rect.yMin === 0 && rect.yMax === 1000 ? 1 : 0.82}
                  />
                ) : null;
              })}
              <G transform={`translate(0 ${scene.heightMilliInches}) scale(1 -1)`}>
                <Rect x={0} y={0} width={scene.widthMilliInches} height={scene.heightMilliInches} fill="#07111f99" stroke="#38bdf8" strokeWidth={140} />
                {Array.from({ length: Math.floor(scene.widthMilliInches / 6000) + 1 }, (_, index) => (
                  <Line key={`grid-x-${index}`} x1={index * 6000} y1={0} x2={index * 6000} y2={scene.heightMilliInches} stroke="#1e3a4f" strokeWidth={50} />
                ))}
                {Array.from({ length: Math.floor(scene.heightMilliInches / 6000) + 1 }, (_, index) => (
                  <Line key={`grid-y-${index}`} x1={0} y1={index * 6000} x2={scene.widthMilliInches} y2={index * 6000} stroke="#1e3a4f" strokeWidth={50} />
                ))}
                {showAuthoritativeTerrain && scene.terrain.map((area) => (
                  areaGlyph(area, scene.terrain.length > 100)))}
                {scene.markers.map((area) => areaGlyph(area))}
                {scene.tokens.map((area) => areaGlyph(area))}
                {selectedModel && movementOptions.map(domain => domain.maxDistanceMilliInches !== null
                  && domain.maxDistanceMilliInches > 0 && (
                  <Circle key={domain.domainId} pointerEvents="none"
                    cx={selectedModel.xMilliInches} cy={selectedModel.yMilliInches}
                    r={domain.maxDistanceMilliInches}
                    fill="none" stroke={MOVEMENT_LABELS[domain.actionType]?.[2] ?? "#2dd4bf"}
                    strokeWidth={movingDomain?.domainId === domain.domainId ? 150 : 95}
                    strokeOpacity={movingDomain?.domainId === domain.domainId ? 0.85 : 0.56}
                    strokeDasharray={domain.actionType === "move" ? undefined : "420 250"}
                  />
                ))}
                {deploymentOrigin && deploymentLimit != null && !visiblePreview && <>
                  <Defs>
                    {deploymentBounds && <ClipPath id="deployment-allowance-clip">
                      <Rect x={deploymentBounds.minX} y={deploymentBounds.minY}
                        width={Math.max(0, deploymentBounds.maxX - deploymentBounds.minX)}
                        height={Math.max(0, deploymentBounds.maxY - deploymentBounds.minY)} />
                    </ClipPath>}
                    {clearance && <ClipPath id="deployment-edge-clearance-clip"><Rect {...clearance} /></ClipPath>}
                  </Defs>
                  {clearance && <Circle pointerEvents="none" testID="deployment-edge-clearance"
                    clipPath="url(#deployment-edge-clearance-clip)" cx={deploymentOrigin.xMilliInches}
                    cy={deploymentOrigin.yMilliInches} r={deploymentLimit} fill="#f9731650" />}
                  {fixedEntryLine ? <Line pointerEvents="none" testID="deployment-movement-area"
                    clipPath={deploymentBounds ? "url(#deployment-allowance-clip)" : undefined}
                    x1={deploymentOrigin.xMilliInches - (fixedEntryLine.axis === "y" ? deploymentLimit : 0)}
                    x2={deploymentOrigin.xMilliInches + (fixedEntryLine.axis === "y" ? deploymentLimit : 0)}
                    y1={deploymentOrigin.yMilliInches - (fixedEntryLine.axis === "x" ? deploymentLimit : 0)}
                    y2={deploymentOrigin.yMilliInches + (fixedEntryLine.axis === "x" ? deploymentLimit : 0)}
                    stroke="#fbbf24" strokeWidth={230} />
                    : <Circle pointerEvents="none" testID="deployment-movement-area"
                      clipPath={deploymentBounds ? "url(#deployment-allowance-clip)" : undefined}
                      cx={deploymentOrigin.xMilliInches} cy={deploymentOrigin.yMilliInches}
                      r={deploymentLimit} fill="#fbbf243d" stroke="#fbbf24" strokeWidth={155} />}
                </>}
                {deploymentEdges.map(edge => {
                  const start = pointOnDeploymentEdge(edge, edge.startInches * 1000, scene);
                  const end = pointOnDeploymentEdge(edge, edge.endInches * 1000, scene);
                  const selected = selectedEntry?.segmentId === edge.segmentId;
                  return <Line key={edge.segmentId} pointerEvents="none"
                    x1={start.xMilliInches} y1={start.yMilliInches}
                    x2={end.xMilliInches} y2={end.yMilliInches}
                    stroke="#fbbf24" strokeWidth={selected ? 330 : 220}
                    strokeDasharray={selected ? undefined : "500 260"} />;
                })}
                {selectedEntry?.kind === "unit_base_perimeter" && !visiblePreview && (
                  <Circle pointerEvents="none" testID="deployment-unit-entry-perimeter"
                    cx={selectedEntry.center.xMilliInches} cy={selectedEntry.center.yMilliInches}
                    r={selectedEntry.radiusMilliInches} fill="none" stroke="#fbbf24" strokeWidth={165} />
                )}
                {entryPoint && <Circle pointerEvents="none" testID="deployment-entry-handle" r={canDragDeployment ? 510 : 310}
                  cx={entryPoint.xMilliInches} cy={entryPoint.yMilliInches}
                  fill="#fbbf24" stroke="#07111f" strokeWidth={120} />}
                {step.id==='landing' && dot && <Circle testID="teacher-landing" pointerEvents="none"
                  cx={dot.cx} cy={dot.cy} r={630} stroke="#8bfff3" strokeWidth={185} fill="#09455c94" />}
                <ThreatOverlayLayer regions={threatRegions} />
                {showThreatReference && !threatMode.includes("aggregate")
                  && threatRegions.length === 0
                  && selectedModel?.maxProjectedWeaponRangeMilliInches && (
                  <Circle
                    id="battlefield-threat-reference-v1"
                    cx={selectedModel.xMilliInches}
                    cy={selectedModel.yMilliInches}
                    r={selectedModel.maxProjectedWeaponRangeMilliInches
                      + (Math.max(
                        selectedModel.baseWidthMilliInches || 0,
                        selectedModel.baseDepthMilliInches || 0,
                      ) / 2)}
                    fill="#22d3ee0c"
                    stroke="#67e8f9"
                    strokeWidth={120}
                    strokeDasharray="420 260"
                  />
                )}
                {scene.models.map((model) => modelGlyph(
                  model, zoom, scene.heightMilliInches,
                  mediaForUnit(model.officialUnitRecordKey, model.unitId),
                  tableTool ? picked => selectToolPoint(picked, picked) : boardCasualties ? pickCasualty
                    : selectedDomain ? undefined : picked => nativeTargetPicker.current
                      ? selectNativeAttackTarget(picked) : selectModel(picked),
                  tableTool ? undefined : boardCasualties
                    ? casualtyIds.includes(model.id) ? "selected"
                      : casualtyChoices?.next.includes(model.id) ? "eligible" : undefined
                    : nativeTargetPicker.current?.allowed.includes(model.pieceId) ? "eligible" : undefined,
                ))}
                {scene.unitAnchors.map((anchor) => (
                  <G key={anchor.id}>
                    <Circle cx={anchor.xMilliInches} cy={anchor.yMilliInches} r={420} fill="none" stroke="#f59e0b" strokeWidth={100} strokeDasharray="180 120" />
                    <Line x1={anchor.xMilliInches - 300} y1={anchor.yMilliInches} x2={anchor.xMilliInches + 300} y2={anchor.yMilliInches} stroke="#f59e0b" strokeWidth={90} />
                    <Line x1={anchor.xMilliInches} y1={anchor.yMilliInches - 300} x2={anchor.xMilliInches} y2={anchor.yMilliInches + 300} stroke="#f59e0b" strokeWidth={90} />
                  </G>
                ))}
                {draftPath.length > 1 && (
                  <Polyline
                    points={draftPath.map((point) => `${point.xMilliInches},${point.yMilliInches}`).join(" ")}
                    fill="none"
                    stroke={draftOutsideRange ? "#fb7185" : "#94a3b8"}
                    strokeWidth={160}
                    strokeDasharray="320 220"
                  />
                )}
                {draftPlacementGeometries.map((placement) => placementGlyph(placement, "draft"))}
                {leaderDraftGhost && !liveLeaderPoint
                  && placementGlyph(movementGhost(leaderDraftGhost, pathPoints[pathPoints.length - 1]), "draft")}
                {dragPosition && <G pointerEvents="none" testID="battlefield-live-drag">
                  {dragFeedback?.issues.length && dragFeedback.landing
                    ? placementGlyph({ ...dragPosition, ...dragFeedback.raw }, "invalid") : null}
                  {placementGlyph(dragPosition, dragFeedback?.issues.length && !dragFeedback.landing ? "invalid" : "drag")}
                </G>}
                {measurePoint && measurements.length <= 12 && measurements.map(({ model, distance }) => {
                  if (distance === null) return null;
                  const x = (measurePoint.xMilliInches + model.xMilliInches) / 2;
                  const y = (measurePoint.yMilliInches + model.yMilliInches) / 2;
                  return <G key={model.id} pointerEvents="none">
                    <Line x1={measurePoint.xMilliInches} y1={measurePoint.yMilliInches}
                      x2={model.xMilliInches} y2={model.yMilliInches}
                      stroke="#a5f3fc" strokeWidth={70} strokeDasharray="180 160" opacity={0.7} />
                    <G transform={`translate(${x} ${y}) scale(1 -1)`}>
                      <SvgText y={-160} fill="#e0f2fe" stroke="#07111f" strokeWidth={18}
                        textAnchor="middle" fontWeight="700" fontSize={550}>{distance.toFixed(2)}″</SvgText>
                    </G>
                  </G>;
                })}
                {tableTool && toolStart && <G pointerEvents="none">
                  {toolEnd && <Line x1={toolStart.xMilliInches} y1={toolStart.yMilliInches}
                    x2={toolEnd.xMilliInches} y2={toolEnd.yMilliInches} strokeWidth={140}
                    stroke={tableTool === "los" && lineOfSight && lineOfSight !== "unavailable"
                      ? lineOfSight.visible === true ? "#4ade80" : lineOfSight.visible === false ? "#fb7185" : "#cbd5e1" : "#e9d5ff"}
                    strokeDasharray={tableTool === "los" ? "280 210" : undefined} />}
                  {toolLine.map((point, index) => <Circle key={index} cx={point.xMilliInches} cy={point.yMilliInches}
                    r={270} stroke="#e9d5ff" strokeWidth={125} fill="#111827" />)}
                </G>}
                {visiblePreview && scene.previewPath.length > 1 && (
                  <Polyline
                    points={scene.previewPath.map((point) => `${point.xMilliInches},${point.yMilliInches}`).join(" ")}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth={220}
                  />
                )}
                {visiblePreview && scene.previewPlacements.map((placement) => placementGlyph(placement, "sealed"))}
              </G>
              <SvgText x={600} y={1200} fill="#64748b" fontSize={720}>milli-inch authority view</SvgText>
            </Svg>
            {dragPosition && (
              <View pointerEvents="none" style={styles.dragOverlay}>
                <Text style={styles.dragOverlayText} testID="battlefield-drag-feedback">{dragFeedback?.issues.length
                  ? pointerNotice(dragFeedback) : (zh ? "底盘在桌内 · 松手后校验落点" : "Base inside the board · release to check the landing")}</Text>
              </View>
            )}
          </Pressable>

          {!desktop ? mapContractLine : null}
          {!desktop ? threatModeStrip : null}

          <View style={styles.legendRow}>
            <Text style={styles.legendText}>{zh ? "蓝：P1" : "Blue: P1"}</Text>
            <Text style={styles.legendText}>{zh ? "红：P2" : "Red: P2"}</Text>
            <Text style={styles.legendText}>{zh ? "灰虚线：草稿" : "Gray dash: draft"}</Text>
            <Text style={styles.legendText}>{zh ? "青：密封 Preview" : "Cyan: sealed Preview"}</Text>
            <Text style={styles.legendText}>{zh ? "威胁参考默认关闭，仅显示投影中的印刷射程" : "Threat reference defaults off; projected printed range only"}</Text>
          </View>

          {showThreatReference && (
            <ThreatOverlayLegend
              zh={zh}
              mode={threatMode}
              regionCount={threatRegions.length}
              emptyState={threatEmptyState}
              viewerSideKey={view.battleWorkbench?.viewerSideKey || null}
            />
          )}

          {!desktop ? flowSubtitleLine : null}

          {desktop ? boardExtras : null}
        </View>

        <View style={[styles.sidePanel, desktop && (mode === "table"
          ? styles.teacherSidePanelDesktop : styles.sidePanelDesktop)]}>
          <CombatTimelinePanel zh={zh} snapshot={timeline} loading={combatTimelineLoading}
            activeSide={productState.activeSideKey} names={combatNames}
            actions={detailPanel !== "actions" && currentTimeline?.openReaction && currentTimeline.openReaction.sideKey === viewer.seatKey ? (
              <Button compact label={zh ? "查看本次反应" : "Review reaction"} onPress={() => setDetailPanel("actions")} />
            ) : casualtyDomain && casualtyChoices ? (
              <View style={styles.editorCard} testID="battlefield-board-casualties">
                <Text style={styles.actionTitle}>{zh ? "点棋子分伤" : "Select casualties on the table"} · {casualtyIds.length}/{casualtyChoices.count}</Text>
                <Text style={styles.metaText}>{zh
                  ? "点棋盘上的金色模型。已选模型用粉色描边，点它可撤回。"
                  : "Tap a gold model on the table. Tap a pink selection to undo."}</Text>
                {casualtyIds.length > 0 && <Text style={styles.metaText} testID="battlefield-casualty-selection">
                  {casualtyIds.map(id => combatNames[id] ?? id).join(zh ? "、" : ", ")}
                </Text>}
                {errorCode && <Text accessibilityLiveRegion="polite" style={styles.dangerText}>{errorCode}</Text>}
                {visiblePreview && casualtyPreview ? <View style={styles.wrapRow}>
                  <Button guideKey="casualty-apply" compact label={pending === "apply" ? (zh ? "确认中…" : "Applying…")
                    : (zh ? controls['casualty-apply'].label : "Confirm casualties")} disabled={!canApply} onPress={confirmAndApply} />
                  <Button compact label={zh ? "返回选择" : "Edit selection"} disabled={pending !== null}
                    onPress={() => setDismissedPreviewId(scene.previewId)} />
                </View> : <View style={styles.wrapRow}>
                  <Button guideKey="casualty-preview" compact label={pending === "preview" ? (zh ? "校验中…" : "Checking…")
                    : (zh ? controls['casualty-preview'].label : "Preview casualties")}
                    disabled={!canPreview || Boolean(visiblePreview) || !casualtyChoices.parameters}
                    onPress={() => casualtyChoices.parameters
                      ? previewNativeForm(casualtyDomain.domainId, casualtyChoices.parameters) : undefined} />
                  <Button compact label={zh ? "撤回最后一个" : "Undo last"} disabled={!casualtyIds.length || pending !== null}
                    onPress={() => { if (casualtyKey) setCasualtyDraft({ key: casualtyKey, ids: casualtyIds.slice(0, -1) }); setErrorCode(null); }} />
                </View>}
              </View>
            ) : allocationWaiting && viewer.seatKey && !hasCurrentLegalSpace
              ? <View style={styles.wrapRow}>
                <Button compact label={pending === "legal" ? (zh ? "读取可分伤模型…" : "Loading casualties…")
                  : (zh ? "读取可分伤模型" : "Load casualty choices")} disabled={!canLoadLegal} onPress={loadLegal} />
              </View> : undefined} />
          {measureModel?.kind === "model" && !measureModel.destroyed && (!deploymentEditor || Boolean(dragPosition)) && (
            <View style={styles.movementCard} testID="battlefield-movement-assist">
              <View style={styles.panelHeader}>
                <View style={styles.actionUnitTitle}>
                  {unitIcon(deploymentDrag.current ? selectedDomain?.pieceId : selectedModel?.pieceId)}
                  <Text style={styles.actionTitle}>{measureLabel}</Text>
                </View>
                <Button compact active={showMeasurements}
                  label={zh ? "周边距离" : "Nearby distances"} onPress={() => setShowMeasurements(value => !value)} />
              </View>
              {movementOptions.length > 0 && (
                <>
                  <View style={styles.wrapRow}>
                    {movementOptions.map(domain => {
                      const label = MOVEMENT_LABELS[domain.actionType]?.[zh ? 0 : 1] ?? domain.actionType;
                      const range = domain.maxDistanceMilliInches === null
                        ? "" : ` ${domain.maxDistanceMilliInches / 1000}″`;
                      return domain.support === "official_standard_move" ? (
                        <Button key={domain.domainId} compact
                          active={movingDomain?.domainId === domain.domainId}
                          disabled={!canPreview || Boolean(visiblePreview)}
                          label={label + range}
                          onPress={() => { if (selectedModel) beginMovement(domain, selectedModel); }} />
                      ) : <Text key={domain.domainId} style={styles.metaText}>
                        {label + (range || (zh ? " · 以冲锋结算为准" : " · resolved on charge"))}
                      </Text>;
                    })}
                  </View>
                  <Text style={styles.metaText}>
                    {zh ? "圈表示当前移动额度。拖动棋子编辑落点，绕行可点选路径点。"
                      : "Rings show current movement allowances. Drag the model or tap waypoints for a detour."}
                  </Text>
                </>
              )}
              {movementUsed !== null && (
                <Text testID="battlefield-draft-travel" style={draftOutsideRange ? styles.dangerText : styles.metaText}>
                  {zh ? "路径" : "Path"} {movementUsed.toFixed(2)}″
                  {movementMaximum != null ? ` / ${movementMaximum / 1000}″` : ""}
                  {draftOutsideRange ? (zh ? " · 超出移动额度" : " · beyond allowance") : ""}
                </Text>
              )}
              {movingDomain && draft?.path.length && !visiblePreview && !dragPosition ? (
                <View style={styles.wrapRow}>
                  <Button compact label={zh ? "预览移动" : "Preview movement"}
                    disabled={!canPreview || !parameterDraftReady || typeof draft.mode === "object"}
                    onPress={() => void previewParameterized()} />
                  <Button compact label={zh ? "取消移动草稿" : "Discard movement draft"}
                    disabled={!operational} onPress={() => { setDraft(null); setSelectedDomainId(null); setNotice(null); setErrorCode(null); }} />
                </View>
              ) : null}
              {showMeasurements && edgeDistances && <Text style={styles.metaText} testID="battlefield-edge-distances">
                {Object.entries(edgeDistances).map(([edge, value]) => {
                  const names: Record<string, string> = zh ? { left: "左", right: "右", top: "上", bottom: "下" }
                    : { left: "Left", right: "Right", top: "Top", bottom: "Bottom" };
                  return `${names[edge]} ${value.toFixed(2)}″`;
                }).join(" · ")}
              </Text>}
              {showMeasurements && measurements.length > 0 && (
                <ScrollView nestedScrollEnabled style={styles.measurementScroll} testID="battlefield-model-distances">
                  {measureLabel && <Text style={styles.metaText}>{measureLabel}</Text>}
                  {measurements.map(({ model, distance }) => (
                    <View key={model.id} style={styles.measurementRow}>
                      <Text style={styles.metaText}>{model.label} · {model.id}</Text>
                      <Text style={styles.measurementValue}>{distance === null ? "—" : `${distance.toFixed(2)}″`}</Text>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>
          )}
          {unavailableHint && <Text style={styles.metaText} testID="battlefield-action-unavailable">{unavailableHint}</Text>}
          <BattleResourcesPanel zh={zh} cards={cards} selected={cardFilter?.cardInstanceId ?? null}
            onSelect={id => {
              if (!visiblePreview && pending === null) {
                clearActionDraft();
                if (!activation) setActionActor(null);
                setResourceCardFilter(id);
              }
              setDetailPanel("actions");
            }} />
          {turnFeedback && <View style={styles.turnStatus} testID="battlefield-turn-handoff">
            <Text style={styles.panelTitle} accessibilityLiveRegion="polite">{turnFeedback}</Text>
          </View>}
          <View accessibilityRole="tablist" style={styles.detailTabs}>
            <Button compact active={detailPanel === "unit"} label={zh ? "单位" : "Unit"} onPress={() => setDetailPanel("unit")} />
            <Button
              compact
              guideKey="actions" active={detailPanel === "actions"}
              label={zh ? controls['actions'].label : "Actions"}
              onPress={() => setDetailPanel("actions")}
            />
            <Button compact active={detailPanel === "threat"} label={zh ? "威胁" : "Threat"} onPress={() => setDetailPanel("threat")} />
            <Button compact guideKey="status" active={detailPanel === "status"} label={zh ? controls.status.label : "Battle status"} onPress={() => setDetailPanel("status")} />
            <Button compact active={detailPanel === "markers"} label={zh ? "标记" : "Markers"} onPress={() => setDetailPanel("markers")} />
            <Button
              compact
              active={detailPanel === "referee"}
              label={zh ? "裁判 / 重放" : "Referee / replay"}
              onPress={() => setDetailPanel("referee")}
            />
          </View>
          {(["unit", "threat", "status", "markers"] as WorkspaceDetailPanel[]).includes(detailPanel) ? (
            <BattleWorkbenchReadPanel
              panel={detailPanel as "unit" | "threat" | "status" | "markers"}
              snapshot={workbenchReady ? view.battleWorkbench : null}
              selectedPieceId={selectedPieceId}
              selectedModelId={selectedModelId}
              liveUnit={liveUnitPreview}
              workbenchError={workbenchError}
              onRetryWorkbench={connection.visible && connection.online && view.phase === "ready" && pending === null
                ? () => setWorkbenchRetry(count => count + 1) : undefined}
              zh={zh}
              threatMode={threatMode}
              selectedThreatWeaponId={selectedThreatWeaponId}
              pendingPreviewSummary={visiblePreview ? {
                previewId: scene.previewId || null,
                actionType: view.pendingPreview?.core?.action?.actionType || null,
                eventCount: Array.isArray(view.pendingPreview?.core?.result?.events)
                  ? view.pendingPreview.core.result.events.length
                  : 0,
                chancePending: view.pendingPreview?.core?.result?.chancePending === true,
              } : null}
              onThreatMode={(mode) => { setThreatMode(mode); setShowThreatReference(true); }}
              onThreatWeapon={setSelectedThreatWeaponId}
              onOpenActions={() => {
                if (selectedPieceId) chooseActor(selectedPieceId);
                setDetailPanel("actions");
              }}
              onOpenRules={onOpenRoomRules}
              onPreviewFinite={previewFinite}
              canPreview={canPreview && !Boolean(visiblePreview)}
            />
          ) : detailPanel === "actions" ? (
            <>
          <View style={styles.panelHeader} testID="battlefield-action-flow">
            <Text style={styles.panelTitle}>{visiblePreview ? (zh ? "确认行动" : "Confirm action")
              : continuing ? (zh ? "继续结算" : "Continue resolution")
                : actorId ? (zh ? "选择动作" : "Choose an action") : (zh ? "选择激活单位" : "Select a unit to activate")}</Text>
            <Button compact guideKey="refresh"
              label={pending === "legal" ? (zh ? "加载中…" : "Loading…") : (zh ? controls['refresh'].label : "Refresh actions")}
              disabled={!canLoadLegal}
              onPress={loadLegal} />
          </View>
          {!continuing && actorIds.length > 0 && (
            <View style={styles.actionCard}>
              {actorId && <Text style={styles.actionTitle}>{actorLabel(actorId)} · {activation
                ? activation.raw.constraints.windowStage === "after_action"
                  ? (zh ? "普通动作已完成" : "Normal action finished")
                  : (zh ? "激活中" : "Activating")
                : (zh ? "已选单位" : "Unit selected")}</Text>}
              <View style={styles.wrapRow}>
                {actorIds.map(id => <Button guideKey={"actor:"+id} key={id} compact icon={unitIcon(id)} active={actorId === id}
                  disabled={Boolean(activation || visiblePreview) || pending !== null}
                  label={zh ? `选择 ${actorLabel(id)}` : `Select ${actorLabel(id)}`}
                  onPress={() => chooseActor(id)} />)}
              </View>
              {!actorId && <Text style={styles.metaText}>{zh
                ? "也可点棋盘上的己方棋子。预备队从这里选。"
                : "You can also select a friendly model on the table. Choose reserve units here."}</Text>}
            </View>
          )}
          <ScrollView
            style={styles.actionScroll}
            contentContainerStyle={styles.actionScrollContent}
            nestedScrollEnabled
            showsVerticalScrollIndicator
          >
            {cardFilter && <View style={styles.actionCard}>
              <Text style={styles.actionTitle}>{cardFilter.cardName} · {cardFilter.readiness === "exhausted"
                ? (zh ? "已横置" : "Exhausted") : (zh ? "关联行动" : "Related actions")}</Text>
              {cardFilter.readiness === "exhausted" && <Text style={styles.metaText}>{zh
                ? "已耗用，恢复就绪后才能再次支付或发动卡牌技能。"
                : "Exhausted. It must become ready before paying or using its card ability again."}</Text>}
              <Button guideKey="unfilter" compact label={zh ? controls['unfilter'].label : "Show all actions"} onPress={() => setResourceCardFilter(null)} />
            </View>}
            {visibleAbilityBlocks.length > 0 && (
              <View style={styles.actionCard} testID="battlefield-exhausted-abilities">
                <Text style={styles.actionTitle}>{zh ? "已耗用的技能" : "Spent abilities"}</Text>
                {visibleAbilityBlocks.map(row => (
                  <Button key={JSON.stringify([row.sourceId, row.abilityName])} compact disabled
                    label={[row.abilityName, unitNames[row.sourceId] || cardNames[row.sourceId],
                      ({card_exhausted: zh ? "卡已横置" : "Card exhausted", used_this_round: zh ? "本轮已用" : "Used this round",
                        used_this_game: zh ? "本局已用" : "Used this game"} as Record<string, string>)[row.reason]].filter(Boolean).join(" · ")}
                    onPress={() => {}} />
                ))}
              </View>
            )}
            {actorId && disabledDiagnostics.length > 0 && (
              <View style={styles.actionCard} testID="battlefield-disabled-actions">
                <Text style={styles.actionTitle}>{zh ? "当前不可用" : "Unavailable now"}</Text>
                {disabledDiagnostics.slice(0, 16).map((row: any, index: number) => (
                  <Text key={index} style={styles.metaText}>
                    {actionLabel(row.action.abilityName || row.action.weaponName || row.action.actionType,
                      row.action.actionType, row.action.pieceId, row.action.weaponName)}
                    {" · "}{ACTION_UNAVAILABLE[row.disabledReason]?.[zh ? 0 : 1] ??
                      (zh ? `规则判定不可用（${row.disabledReason}）` : `Unavailable under current rules (${row.disabledReason})`)}
                  </Text>
                ))}
              </View>
            )}
            {Object.entries(actionGroups).map(([group, section]) => section.rows.length > 0 && (
              <VisibleInteractions key={group} visible={!visiblePreview}>
              <View style={visiblePreview ? styles.hidden : styles.actionScrollContent}>
                {group === "deployment" ? (
                  <Button guideKey="expand" compact active={deploymentListOpen}
                    label={deploymentListOpen ? (zh ? "收起进场方式" : "Collapse deployment options")
                      : (zh ? controls['expand'].label : "Expand deployment options")}
                    onPress={() => setDeploymentListOpen(value => !value)} />
                ) : <Text style={styles.editorLabel}>{section.title}</Text>}
                {section.rows.map(({domain, finite, raw, cardEffect}) => {
                  const entry = domain ?? finite;
                  if (!entry || (group === "deployment" && !deploymentListOpen
                    && domain?.domainId !== nativeDomainId)) return null;
                  if (domain?.parameterKind && BOARD_CASUALTY_KINDS.has(domain.parameterKind) && boardCasualties) return null;
                  const title = domain?.isDeployment && domain.actionType !== "deploy" ? deploymentName(domain)
                    : actionLabel(raw.abilityName || entry.label, entry.actionType, entry.pieceId, raw.weaponName);
                  const explanation = (domain && nativePlaguePaymentSummaryV1(domain.raw, unitNames))
                    || ACTION_GUIDE[entry.actionType]?.why[zh ? 0 : 1];
                  const source = raw.sourceAction ?? raw;
                  const sourceCard = cardEffect && cardNames[source.sourceCardInstanceId
                    ?? source.constraints?.sourceCardInstanceId ?? source.sourceInstanceId];
                  const disabled = !canPreview || Boolean(visiblePreview);
                  const previewLabel = buttonForAction(entry.actionType,domain,zh);
                  return (
                    <View key={domain?.domainId ?? finite?.actionKey} testID={domain ? `native-domain-${domain.domainId}` : undefined} style={styles.actionCard}>
                      <View style={styles.actionUnitTitle}>
                        {unitIcon(entry.pieceId, raw)}
                        <Text style={styles.actionTitle}>{title}</Text>
                      </View>
                      {sourceCard && <Text style={styles.metaText}>{sourceCard}</Text>}
                      {explanation && <Text style={styles.metaText}>{explanation}</Text>}
                      {finite ? (
                        <Button guideKey={finite.actionKey} label={previewLabel} disabled={disabled}
                          onPress={() => void previewFinite(finite.actionKey)} />
                      ) : domain?.actionType === "pass_reaction_family_window" ? (
                        <Button guideKey={domain.domainId} label={previewLabel} disabled={disabled}
                          onPress={() => void previewNativeForm(domain.domainId, {})} />
                      ) : domain?.support === "unsupported" ? (
                        <>
                          <Button guideKey={domain.domainId} label={previewLabel}
                            disabled={disabled} onPress={() => {
                              clearActionDraft();
                              setDeploymentListOpen(!domain.isDeployment);
                              setNativeDomainId(domain.domainId);
                            }} />
                          {nativeDomainId === domain.domainId && <NativeActionForm key={domain.domainId}
                              domain={domain.raw}
                              wave4Pvp={wave4Pvp}
                              reserveModelIds={domain.pieceId ? ownReserveModelIds.get(domain.pieceId) : undefined}
                              modelIds={scene.models.filter(model => model.pieceId === domain.pieceId && model.kind === "model").map(model => model.id)}
                              tokenIds={scene.tokens.flatMap(token => token.sourceTokenId ? [token.sourceTokenId] : [])}
                              names={Object.fromEntries([...Object.entries(cardNames), ...Object.entries(combatNames), ...scene.models.flatMap(model =>
                                [[model.id, model.label || model.id], [model.pieceId, unitNames[model.pieceId] || model.label]]),
                                ...deploymentDomains.flatMap(option => option.entrySegments.map(segment =>
                                  [segment.segmentId, entrySegmentLabel(segment, unitNames, zh)])),
                                ...scene.tokens.flatMap(token => token.sourceTokenId
                                  ? [[token.sourceTokenId, token.label + " (" + token.xMilliInches / 1000 + ", " + token.yMilliInches / 1000 + ")"]] : [])])}
                              disabled={!canPreview || Boolean(visiblePreview)}
                              onPickPoint={callback => { nativePointPicker.current = callback;
                                setNotice(zh ? '请在战桌上点选位置。' : 'Choose a position on the table.'); }}
                              onPickTarget={(allowed, select) => { nativeTargetPicker.current = { allowed, select };
                                setTableTool(null); setErrorCode(null);
                                setNotice(zh ? "请在战桌上点选高亮的合法目标。" : "Choose a highlighted target on the table."); }}
                              onPreview={parameters => { nativeTargetPicker.current = null; void previewNativeForm(domain.domainId, parameters); }} />}
                        </>
                      ) : domain?.support === "parameterless" ? (
                        <Button guideKey={domain.domainId} label={previewLabel} disabled={disabled}
                          onPress={() => void previewParameterless(domain.domainId)} />
                      ) : domain && (
                        <Button guideKey={domain.domainId} active={selectedDomainId === domain.domainId} label={previewLabel}
                          disabled={disabled} onPress={() => chooseDomain(domain)} />
                      )}
                    </View>
                  );
                })}
              </View>
              </VisibleInteractions>
            ))}
            {!hasCurrentLegalSpace && !visiblePreview && (
              <Text style={styles.emptyText}>
                {pending === "legal" ? (zh ? "正在查可用行动…" : "Checking available actions…")
                  : waitingSide ? (zh ? "对方正在操作。轮到你时会刷新。" : "Actions refresh when it is your turn.")
                    : (zh ? "点击「刷新行动」查看当前可做的事。" : "Refresh actions to see what is available.")}
              </Text>
            )}
          {selectedDomain && draft && !(deploymentEditor && visiblePreview) && (
            <View style={styles.editorCard}>
              {deploymentEditor ? (
                <View style={styles.panelHeader}>
                  <View style={styles.actionUnitTitle}>
                    {unitIcon(selectedDomain.pieceId)}
                    <Text style={styles.actionTitle}>{deploymentName(selectedDomain)}</Text>
                  </View>
                  <View style={styles.wrapRow}>
                    <Button compact label={zh ? "单位资料" : "Unit details"}
                      onPress={() => setDetailPanel("unit")} />
                    <Button compact label={zh ? "换进场方式" : "Change deployment option"}
                      disabled={Boolean(visiblePreview) || pending !== null} onPress={clearActionDraft} />
                  </View>
                </View>
              ) : (
                <>
                  <View style={styles.actionUnitTitle}>
                    {unitIcon(selectedDomain.pieceId)}
                    <Text style={styles.actionTitle}>{zh ? "参数提案" : "Parameter proposal"}</Text>
                  </View>
                  <Text style={styles.metaText}>{selectedDomain.domainId}</Text>
                </>
              )}
              {selectedDomain.support === "official_standard_deploy" && (
                <>
                  <Text style={styles.editorLabel}>{zh ? "选择进场入口" : "Select an entry source"}</Text>
                  <View style={styles.wrapRow}>
                    {selectedDomain.entrySegments.map((segment) => (
                      <Button guideKey={segment===deploymentEdges[0]?"entry":undefined} key={segment.segmentId} compact
                        active={draft.entrySegmentId === segment.segmentId}
                        label={entrySegmentLabel(segment, unitNames, zh)}
                        onPress={() => chooseDeploymentEntry(segment)}
                      />
                    ))}
                  </View>
                  {selectedDomain.deploymentSupply && (
                    <Text style={styles.metaText}>{[
                      zh ? `单位人口 ${selectedDomain.deploymentSupply.requested}` : `Unit supply ${selectedDomain.deploymentSupply.requested}`,
                      selectedDomain.deploymentSupply.mode === "unlimited" ? (zh ? "全军人口不限" : "Army supply unlimited")
                        : selectedDomain.deploymentSupply.available !== null
                          ? (zh ? `全军可用 ${selectedDomain.deploymentSupply.available}` : `Army available ${selectedDomain.deploymentSupply.available}`)
                          : null,
                      selectedEntry?.kind === "unit_base_perimeter" && selectedEntry.remainingSupply !== null
                        && selectedEntry.supplyLimit !== null
                        ? (zh ? `本回合该入口剩余 ${selectedEntry.remainingSupply}/${selectedEntry.supplyLimit}` : `Entry supply left this round ${selectedEntry.remainingSupply}/${selectedEntry.supplyLimit}`)
                        : null,
                    ].filter(Boolean).join(" · ")}</Text>
                  )}
                </>
              )}
              {deploymentEdges.length > 0 && (
                <>
                  {errorCode && <Text accessibilityLiveRegion="polite" testID="battlefield-deployment-error"
                    style={styles.dangerText}>{errorCode}</Text>}
                  <Text testID="battlefield-quick-deploy" style={styles.editorLabel}>
                    {selectedEntry?.kind === "unit_base_perimeter"
                      ? (zh ? "从高亮底盘进场。可调整周界起点，再点棋盘添加路径。" : "Enter from the highlighted base. Set the perimeter position, then choose waypoints.")
                      : draft.mode === "entry"
                      ? (zh ? "先点地图上的金色边段选入口。" : "Select a gold edge on the board.")
                      : draft.mode === "landing"
                        ? (zh ? "点金色区内的中心落点，或拖动入口圆点。越界时会吸附，放下后由规则确认地形和队形。"
                          : "Pick a centre in the gold area or drag the entry handle. Out-of-bounds positions snap; release for terrain and formation checks.")
                        : (zh ? "在地图上继续编辑路径或队形。" : "Continue editing the path or formation on the board.")}
                  </Text>
                  <Text style={styles.metaText}>{[
                    zh ? `${selectedDomain.modelIds.length} 个模型` : `${selectedDomain.modelIds.length} models`,
                    selectedDomain.deploymentSupply ? (zh ? `${selectedDomain.deploymentSupply.requested} 补给`
                      : `${selectedDomain.deploymentSupply.requested} supply`) : null,
                    selectedEntry && along !== null
                      ? `${entrySegmentLabel(selectedEntry, unitNames, zh)} · ${along / 1000}″` : null,
                  ].filter(Boolean).join(" · ")}</Text>
                  {deploymentLimit != null && <Text style={styles.metaText}>{zh
                    ? `从底盘在桌外贴边时的中心起算，共 ${deploymentLimit / 1000}″。`
                    : `Allowance ${deploymentLimit / 1000}″ from the base's centre while touching the edge outside.`}</Text>}
                  {clearanceDepth != null && <Text style={styles.metaText} testID="deployment-clearance-explanation">{zh
                    ? `橙色留边 ${clearanceDepth.toFixed(2)}″。底盘中心至少离桌边这么远，整块底盘才在桌内。`
                    : `Orange strip ${clearanceDepth.toFixed(2)}″. Keep the centre at least this far in for the entire base to fit.`}</Text>}
                  <Button compact active={deploymentDetailsOpen}
                    label={deploymentDetailsOpen ? (zh ? "收起手动设置" : "Hide manual settings")
                      : (zh ? "手动路径与摆位" : "Manual path and formation")}
                    onPress={() => setDeploymentDetailsOpen(value => !value)} />
                </>
              )}
              {(deploymentEdges.length === 0 || deploymentDetailsOpen) && <>
              {(!deploymentEditor || selectedDomain.modelIds.length > 1) && ["official_standard_move", "official_standard_deploy"]
                .includes(selectedDomain.support) && (
                <>
                  <Text style={styles.editorLabel}>{zh ? "1. 显式选择 Leading Model" : "1. Explicitly select the leading model"}</Text>
                  <View style={styles.wrapRow}>
                    {selectedDomain.modelIds.map((modelId) => (
                      <Button
                        key={modelId}
                        compact
                        active={draft.leadingModelId === modelId}
                        label={modelId}
                        onPress={() => selectLeadingModel(modelId)}
                      />
                    ))}
                  </View>
                </>
              )}
              {selectedDomain.support === "official_standard_deploy" && (
                <>
                  <View style={styles.coordinateField}>
                    <Text style={styles.coordinateLabel}>
                      {selectedEntry?.kind === "unit_base_perimeter"
                        ? (zh ? `从底盘右端沿周界量取（0–${selectedEntry.maximumAlongEdgeMilliInches / 1000} 英寸）`
                          : `Distance around the base from its right edge (0–${selectedEntry.maximumAlongEdgeMilliInches / 1000} in)`)
                        : (zh ? "沿桌边进入坐标（英寸）" : "Along-edge entry coordinate (inches)")}
                    </Text>
                    <TextInput accessibilityLabel={zh ? "进场位置，英寸" : "Entry position in inches"}
                      editable={operational} keyboardType="decimal-pad"
                      onChangeText={(value) => setDraft({ ...draft, entryOffsetInches: value,
                        path: [], placements: [], tokenDisplacements: [],
                        mode: selectedEntry && isDeploymentEdge(selectedEntry) ? "landing" : draft.mode })}
                      placeholder="0" placeholderTextColor="#64748b"
                      style={styles.coordinateInput} value={draft.entryOffsetInches}
                    />
                  </View>
                </>
              )}
              {selectedDomain.modelProfiles.length > 0 && (
                <Text style={styles.metaText} testID="parameter-model-profiles">
                  {selectedDomain.modelProfiles.map((profile) => (
                    `${profile.modelId}=${profile.baseShape || "unknown"}:`
                    + `${(profile.baseWidthMilliInches || 0) / 1000}x`
                    + `${(profile.baseDepthMilliInches || 0) / 1000}in`
                  )).join(" · ")}
                  {selectedDomain.maxDistanceMilliInches
                    ? ` · max ${(selectedDomain.maxDistanceMilliInches / 1000)}in`
                    : ""}
                </Text>
              )}
              <Text style={styles.editorLabel}>
                {selectedDomain.support === "official_standard_deploy"
                  ? (selectedDomain.parameterKind === "official_selected_roster_spatial_path_v1"
                    ? (zh ? "3. 依次选择领队模型的进场路径点" : "3. Add the leading model’s entry waypoints")
                    : (zh ? "3. 选择领队模型的终点" : "3. Choose the leading model endpoint"))
                  : selectedDomain.support === "official_standard_move"
                  ? (zh ? "2. 点战场逐个添加路径 waypoint" : "2. Tap the battlefield to append path waypoints")
                  : (zh ? "点战场逐个添加路径 waypoint" : "Tap the battlefield to append path waypoints")}
              </Text>
              <View style={styles.wrapRow}>
                <Button compact active={draft.mode === "path"} label={zh ? "路径模式" : "Path mode"}
                  disabled={selectedDomain.support === "official_standard_deploy" && !draft.entrySegmentId}
                  onPress={() => setDraft({ ...draft, mode: "path" })} />
                <Button compact label={zh ? "撤销路径点" : "Undo waypoint"} disabled={draft.path.length === 0} onPress={() => setDraft({ ...draft, path: draft.path.slice(0, -1), placements: [], tokenDisplacements: [], mode: "path" })} />
              </View>
              <Text style={styles.metaText}>waypoints: {draft.path.length}{selectedDomain.maxPathPoints ? ` / ${selectedDomain.maxPathPoints}` : ""}</Text>

              {selectedDomain.supportsTokenDisplacements && parameterDraftReady && scene.tokens.some(token => token.sourceTokenId) && (
                <View style={styles.coordinateEditor}>
                  <Text style={styles.editorLabel}>{zh ? "领队终点重叠的标记" : "Tokens overlapped at the leader’s destination"}</Text>
                  <Text style={styles.metaText}>{zh ? "选择标记，点棋盘或输入新坐标，使它贴住领队底盘。无法贴住时，选最近的合法位置。" : "Select a token, then tap the board or enter coordinates to place it in base contact with the leader. If contact is impossible, choose the closest legal position."}</Text>
                  <View style={styles.wrapRow}>
                    {scene.tokens.map(token => {
                      const tokenId = token.sourceTokenId;
                      if (!tokenId) return null;
                      const chosen = draft.tokenDisplacements.find(choice => choice.tokenId === tokenId);
                      const label = boardTokenLabel(token, zh);
                      return <Button key={tokenId} compact
                        active={typeof draft.mode === "object" && draft.mode.tokenId === tokenId}
                        label={chosen ? `${label} → ${formatBoardPoint(chosen.coordinate)}` : label}
                        onPress={() => {
                          setDraft({ ...draft, mode: { tokenId } });
                          setCoordinateInput({ xInches: "", yInches: "" });
                        }} />;
                    })}
                    {draft.tokenDisplacements.length > 0 && <Button compact label={zh ? "撤销最后一个标记落点" : "Undo last token destination"}
                      onPress={() => setDraft({ ...draft, tokenDisplacements: draft.tokenDisplacements.slice(0, -1), mode: "path" })} />}
                  </View>
                </View>
              )}
              <View style={styles.coordinateEditor}>
                <Text style={styles.editorLabel}>
                  {zh ? "坐标输入（英寸，左下角为原点，Y 向上）" : "Non-gesture coordinate input (inches)"}
                </Text>
                <View style={styles.coordinateRow}>
                  <View style={styles.coordinateField}>
                    <Text style={styles.coordinateLabel}>X</Text>
                    <TextInput
                      accessibilityLabel={zh ? "战场 X 坐标，英寸" : "Battlefield X coordinate in inches"}
                      editable={operational}
                      keyboardType="decimal-pad"
                      onChangeText={(value) => setCoordinateInput((current) => ({ ...current, xInches: value }))}
                      placeholder="0–54"
                      placeholderTextColor="#64748b"
                      style={styles.coordinateInput}
                      value={coordinateInput.xInches}
                    />
                  </View>
                  <View style={styles.coordinateField}>
                    <Text style={styles.coordinateLabel}>Y</Text>
                    <TextInput
                      accessibilityLabel={zh ? "战场 Y 坐标，英寸" : "Battlefield Y coordinate in inches"}
                      editable={operational}
                      keyboardType="decimal-pad"
                      onChangeText={(value) => setCoordinateInput((current) => ({ ...current, yInches: value }))}
                      placeholder="0–36"
                      placeholderTextColor="#64748b"
                      style={styles.coordinateInput}
                      value={coordinateInput.yInches}
                    />
                  </View>
                  <Button
                    compact
                    label={typeof draft.mode === "object" ? (zh ? "设置标记落点" : "Set token destination")
                      : draft.mode === "placements"
                      ? (zh ? "放置下一模型" : "Place next model")
                      : (zh ? "添加路径点" : "Add waypoint")}
                    disabled={!operational
                      || coordinateInput.xInches.trim() === ""
                      || coordinateInput.yInches.trim() === ""
                      || (draft.mode === "placements" && !nextPlacementModelId)}
                    onPress={addCoordinateInput}
                  />
                </View>
              </View>

              {(!deploymentEditor || activeRemainingModelIds.length > 0) && ["official_standard_move", "official_standard_deploy"]
                .includes(selectedDomain.support) && (
                <>
                  <Text style={styles.editorLabel}>{selectedDomain.support === "official_standard_deploy"
                    ? (zh ? "4. 逐个放置其余模型" : "4. Place each remaining model")
                    : (zh ? "3. 逐个放置其余模型" : "3. Place each remaining model")}</Text>
                  <View style={styles.wrapRow}>
                    <Button
                      compact
                      active={draft.mode === "placements"}
                      label={zh ? "放置模式" : "Placement mode"}
                      disabled={!draft.leadingModelId || draft.path.length === 0}
                      onPress={() => setDraft({ ...draft, mode: "placements" })}
                    />
                    <Button
                      compact
                      label={zh ? "撤销放置" : "Undo placement"}
                      disabled={draft.placements.length === 0}
                      onPress={() => setDraft({ ...draft, placements: draft.placements.slice(0, -1), tokenDisplacements: [], mode: "placements" })}
                    />
                    {deploymentEditor && draft.placements.length > 0 && (
                      <Button compact label={zh ? "重新摆队形" : "Reset formation"}
                        onPress={() => setDraft({ ...draft, placements: [], tokenDisplacements: [], mode: "placements" })} />
                    )}
                  </View>
                  <Text style={styles.metaText}>
                    {nextPlacementModelId
                      ? `${zh ? "下一模型" : "Next model"}: ${nextPlacementModelId}`
                      : `${zh ? "放置完成" : "Placements complete"}: ${draft.placements.length}/${activeRemainingModelIds.length}`}
                  </Text>
                </>
              )}
              </>}
              <Button
                guideKey="submit" label={pending === "preview" ? (zh ? "校验中…" : "Previewing…") : (zh ? controls['submit'].label : "Request authoritative Preview")}
                disabled={!canPreview || !parameterDraftReady || typeof draft.mode === "object" || Boolean(visiblePreview)}
                onPress={() => void previewParameterized()}
              />
              <Text style={styles.boundaryText}>
                {zh
                  ? "预览会检查路径、地形、碰撞和队形。"
                  : "Preview checks the path, terrain, overlaps, and formation."}
              </Text>
            </View>
          )}

          {visiblePreview && !(boardCasualties && casualtyPreview) && (
            <View accessibilityLiveRegion="polite" style={styles.previewCard}>
              <View style={styles.actionUnitTitle}>
                {unitIcon(view.pendingPreview?.core?.action?.pieceId, view.pendingPreview?.core?.action)}
                <Text style={styles.previewTitle}>{zh ? "行动预览，等待确认" : "Action preview, awaiting confirmation"}</Text>
              </View>
              <Text style={styles.metaText}>{actionLabel(previewAction?.actionType || "",
                casualtyPreview ? "choose_ranged_casualties" : previewAction?.actionType || "",
                previewAction?.pieceId, previewAction?.weaponName)}</Text>
              {assaultRestriction && (
                <Text style={styles.metaText}>
                  {zh
                    ? `第 ${assaultRestriction.round} 回合突击阶段 · 脱离时人口 ${assaultRestriction.ownSupply} 对 ${assaultRestriction.opposingSupply}。`
                    : `Round ${assaultRestriction.round} Assault · Supply at disengagement: ${assaultRestriction.ownSupply} vs ${assaultRestriction.opposingSupply}. `}
                  {assaultRestriction.rangedAttackProhibited
                    ? (zh ? "脱离后不能射击。" : "Disengagement prevents shooting. ")
                    : (zh ? "脱离本身不限制射击。" : "Disengagement imposes no shooting restriction. ")}
                  {assaultRestriction.chargeProhibited
                    ? (zh ? "不能冲锋。" : "Charging is prohibited.")
                    : (zh ? "脱离本身不限制冲锋。" : "Disengagement imposes no charge restriction.")}
                </Text>
              )}
              {Array.isArray(visiblePreview.core?.result?.events) && visiblePreview.core.result.events.map((
                event: { type?: string; tokenId?: string; coordinate?: BattlefieldPointV1; chargeRoll?: number; effectKind?: string; abilityName?: string;
                  modelPositionCount?: number; rollEffect?: Record<string, number>; resourceType?: string; resourceCost?: number;
                  exhaustedCardInstanceIds?: string[]; cardInstanceId?: string; choice?: string;
                  affectedPieceIds?: string[]; targetId?: string; damage?: number; casualtyModelIds?: string[] }, index: number,
              ) => {
                if (event.type === "broodmother_effect_applied" && event.choice) {
                  const effect = BROODMOTHER_EFFECT_LABELS[event.choice]?.[zh ? 0 : 1] || event.choice;
                  const affected = (event.affectedPieceIds ?? []).map(id => unitNames[id] || id);
                  return <Text key={index} style={styles.metaText}>
                    {effect}{" · "}{affected.length > 0
                      ? (zh ? `受益单位 ${affected.join("、")}` : `Affected units ${affected.join(", ")}`)
                      : (zh ? "当前没有符合条件的在场友军" : "No eligible friendly units on the battlefield")}
                  </Text>;
                }
                if (event?.type === "alarak_friendly_damage_paid" && event.targetId) {
                  const donor = unitNames[event.targetId] ?? event.targetId;
                  const removed = (event.casualtyModelIds ?? []).map(id => combatNames[id] ?? id);
                  return <Text key={index} style={styles.metaText}>
                    {zh ? `${donor} 承受 ${event.damage} 点伤害` : `${donor} takes ${event.damage} damage`}
                    {removed.length > 0 && (zh ? ` · 移除 ${removed.join(" → ")}` : ` · Remove ${removed.join(" → ")}`)}
                  </Text>;
                }
                if (event?.type === "reaction_ability_resolved" && event.abilityName) {
                  const labels: Record<string, string> = { tough: "Tough", dodge: "Dodge",
                    damageReduction: zh ? "减伤" : "Damage reduction", evadeThreshold: zh ? "规避门槛" : "Evade threshold",
                    maximumWeaponDamage: zh ? "单骰伤害上限" : "Damage per die cap" };
                  return <Text key={index} style={styles.metaText}>{[event.abilityName,
                    ...Object.entries(event.rollEffect ?? {}).map(([key, val]) => `${labels[key]} ${val}`)].join(" · ")}</Text>;
                }
                if (["reaction_resource_paid", "reaction_source_card_exhausted", "ability_resource_paid"].includes(event.type ?? "")) {
                  const cardsToExhaust = event.exhaustedCardInstanceIds ?? (event.cardInstanceId ? [event.cardInstanceId] : []);
                  return <Text key={index} style={styles.metaText}>{[
                    event.resourceCost != null ? `${zh ? "支付" : "Pay"} ${event.resourceCost} ${event.resourceType ?? ""}` : null,
                    cardsToExhaust.length ? `${zh ? "横置" : "Exhaust"} ${cardsToExhaust.map(id => cardNames[id] ?? id).join("、")}` : null,
                  ].filter(Boolean).join(" · ")}</Text>;
                }
                if (event?.type === "unit_deploy_resolved" && Number.isSafeInteger(event.modelPositionCount)) {
                  return <Text key={index} style={styles.metaText}>
                    {zh ? `${event.modelPositionCount} 个模型通过部署预览。`
                      : `${event.modelPositionCount} models passed the deployment preview.`}
                  </Text>;
                }
                if (event?.type === "charge_succeeded" || event?.type === "charge_failed") {
                  const success = event.type === "charge_succeeded";
                  const result = success ? (zh ? "冲锋成功" : "Charge succeeded") : (zh ? "冲锋失败" : "Charge failed");
                  return <Text key={index} style={styles.metaText}>
                    {result}{Number.isSafeInteger(event.chargeRoll) ? (zh ? " · 骰值 " : " · Roll ") + event.chargeRoll : ""}
                  </Text>;
                }
                if (event?.type === "close_ranks_movement_committed") {
                  return <Text key={index} style={styles.metaText}>{zh ? "收拢队形，原近战攻击待结算。" : "Close ranks. The original melee attack is pending."}</Text>;
                }
                if (event?.type === "relocation_ability_resolved" && event.effectKind === "direct_place" && event.abilityName) {
                  return <Text key={index} style={styles.metaText}>{event.abilityName} · {zh ? "直接放置" : "Place"}</Text>;
                }
                if (event?.type !== "battlefield_token_displaced" && event?.type !== "creep_tumor_removed") return null;
                const token = scene.tokens.find(item => item.sourceTokenId === event.tokenId);
                const label = token ? boardTokenLabel(token, zh) : event.tokenId;
                if (!label) return null;
                if (event.type === "creep_tumor_removed") {
                  return <Text key={index} style={styles.metaText}>{label} · {zh ? "移除" : "removed"}</Text>;
                }
                const end = event.coordinate;
                if (!end || !Number.isSafeInteger(end.xMilliInches) || !Number.isSafeInteger(end.yMilliInches)) return null;
                return <Text key={index} style={styles.metaText}>{label} · {zh ? "移至" : "moved to"} {formatBoardPoint(end)}</Text>;
              })}
              {view.pendingPreview?.core?.result?.chancePending === true && <Text style={styles.metaText}>
                {zh ? "确认后由服务器掷骰，结果写入双方的回放记录。" : "Confirm to roll server dice and record the result in the replay."}
              </Text>}
              <View style={styles.wrapRow}>
                <Button
                  guideKey="apply" label={pending === "apply" ? (zh ? "应用中…" : "Applying…")
                    : previewAction?.actionType === "finish_activation" ? (zh ? controls['applyFinish'].label : "Confirm end activation")
                      : previewAction?.actionType === "pass" ? (zh ? controls['applyPass'].label : "Confirm phase pass")
                        : (zh ? controls['apply'].label : "Confirm and apply")}
                  disabled={!canApply}
                  onPress={confirmAndApply}
                />
                <Button
                  label={zh ? "取消本地界面" : "Dismiss locally"}
                  disabled={pending !== null}
                  onPress={() => {
                    setDismissedPreviewId(scene.previewId);
                    setNotice(zh ? "仅清除本地确认界面；房间状态未改变。" : "Only the local confirmation UI was dismissed; room state did not change.");
                  }}
                />
              </View>
            </View>
          )}
          </ScrollView>
            </>
          ) : (
            <View style={styles.receiptCard}>
              {correctionEnabled && <View style={styles.actionCard} testID="battlefield-manual-correction">
                <Text style={styles.panelTitle}>{zh ? "双方确认纠错" : "Mutual correction"}</Text>
                <Text style={styles.metaText}>{zh
                  ? "可在当前步骤结束后提议修正编队落点或现存伤害标记。对方确认后生效，并写入双方时间线。"
                  : "After the current step, propose a position or damage marker correction. The other seat must confirm."}</Text>
                {pendingCorrection ? <Text style={styles.metaText}>{pendingCorrection.reviewer === viewer.seatKey
                  ? (zh ? "对方提出纠错，等待你审阅。" : "Review the opponent's correction.")
                  : (zh ? "等待对方确认或拒绝纠错。" : "Waiting for the other seat to review.")}</Text> : null}
                {pendingCorrection?.correction && <Text style={styles.metaText}>
                  {formatCorrection(pendingCorrection.correction)}
                </Text>}
                {!hasCurrentLegalSpace && productState.activeSideKey === viewer.seatKey && <Button compact
                  label={zh ? "读取可用纠错" : "Load correction options"} disabled={!canLoadLegal} onPress={loadLegal} />}
                {hasCurrentLegalSpace && !correctionDomains.length && !pendingCorrection && <Text style={styles.metaText}>{zh
                  ? "当前没有可提交的纠错。等骰池、反应或当前武器序列结算完成。"
                  : "No correction is available while dice, reactions, or the current sequence is being resolved."}</Text>}
                {correctionDomains.map(domain => <View key={domain.domainId} style={styles.actionCard}>
                  <Button compact disabled={!canPreview || Boolean(visiblePreview)} label={
                    domain.actionType === "review_battle_correction" ? (zh ? "审阅、接受或拒绝" : "Review, accept or decline")
                      : domain.actionType === "propose_battle_movement_correction" ? (zh ? "提议修正落点" : "Correct position")
                        : (zh ? "提议修正伤害标记" : "Correct damage marker")}
                    onPress={() => setNativeDomainId(domain.domainId)} />
                  {nativeDomainId === domain.domainId && <NativeActionForm key={domain.domainId}
                    domain={domain.raw} names={combatNames} disabled={!canPreview || Boolean(visiblePreview)}
                    onPickPoint={callback => { nativePointPicker.current = callback;
                      setNotice(zh ? "点棋盘选定新的领队位置。" : "Choose a new leader position."); }}
                    onPreview={values => void previewNativeForm(domain.domainId, values)} />}
                </View>)}
                {visiblePreview && previewAction?.executorId === "starcraft-tmg-local-battle-correction-v1" && <View style={styles.previewCard}>
                  <Text style={styles.previewTitle}>{zh ? "纠错预览" : "Correction preview"}</Text>
                  <Text style={styles.metaText}>{formatCorrection(previewAction.correction)}</Text>
                  <View style={styles.wrapRow}>
                    <Button compact label={previewAction.actionType !== "review_battle_correction"
                      ? (zh ? "发送给对方审阅" : "Send for review")
                      : previewAction.canonicalParameters?.decision === "decline"
                        ? (zh ? "确认拒绝" : "Confirm decline") : (zh ? "接受并应用" : "Accept and apply")}
                      disabled={!canApply} onPress={confirmAndApply} />
                    <Button compact label={zh ? "返回修改" : "Edit correction"} onPress={() => setDismissedPreviewId(scene.previewId)} />
                  </View>
                </View>}
              </View>}
              <Text style={styles.panelTitle}>{zh ? "收据与重放" : "Receipt & replay"}</Text>
              <Text style={styles.metaText}>integrity: {integrityBlocked ? "blocked" : view.replay ? "verified" : "not_checked"}</Text>
              <Text style={styles.metaText}>integrity reason: {actionText(view.integrity?.reason)}</Text>
              <Text style={styles.metaText}>verified revision: {actionText(
                lastReplayVerifiedRevision
                  ?? (view.replay?.matchesCurrent === true
                    ? view.replay?.stateRevision : null)
              )}</Text>
              <Text style={styles.metaText}>journal: {actionText(view.lastReceipt?.journalHash)}</Text>
              <Text style={styles.metaText}>revision: {actionText(view.lastReceipt?.preStateRevision)} → {actionText(view.lastReceipt?.postStateRevision)}</Text>
              <Text style={styles.metaText}>signature: {actionText(view.lastReceipt?.refereeSignature?.signatureAlgorithm)}</Text>
              <Text style={styles.metaText}>matches current: {actionText(view.replay?.matchesCurrent)}</Text>
              <Text style={styles.metaText}>receipts: {actionText(view.replay?.receiptCount)}</Text>
              <Button
                label={pending === "replay" ? (zh ? "验证中…" : "Verifying…") : (zh ? "再次验证 Replay" : "Verify replay again")}
                disabled={!operational}
                onPress={verifyReplay}
              />
              {integrityBlocked && (
                <Button
                  label={pending === "replay" ? (zh ? "恢复中…" : "Recovering…") : (zh ? "刷新权威并重验" : "Refresh authority and revalidate")}
                  disabled={!canRecoverIntegrity}
                  onPress={revalidateAuthority}
                />
              )}
            </View>
          )}
        </View>

        {!desktop ? (
          <View style={styles.boardPane}>{boardExtras}</View>
        ) : null}
      </View>

      {!desktop ? matchContractCard : null}

      {(notice || (errorCode && !showInlineDeploymentError)) && (
        <View accessibilityLiveRegion="polite" style={styles.feedback}>
          {notice && <Text style={styles.noticeText}>{notice}</Text>}
          {errorCode && !showInlineDeploymentError && <Text selectable style={styles.errorText}>{errorCode}</Text>}
        </View>
      )}

      {scene.diagnostics.length > 0 && (
        <View style={styles.diagnosticsCard}>
          <Text style={styles.diagnosticsTitle}>{zh ? "Fail-closed 渲染诊断" : "Fail-closed rendering diagnostics"}</Text>
          {scene.diagnostics.slice(0, 12).map((entry) => (
            <Text key={entry} style={styles.metaText}>• {entry}</Text>
          ))}
          {scene.diagnostics.length > 12 && <Text style={styles.metaText}>+{scene.diagnostics.length - 12} more</Text>}
        </View>
      )}
    </View>
    </InteractionSurface>
  );
}

const styles = StyleSheet.create({
  shell: { borderRadius: 16, padding: 16, backgroundColor: "#07111f", borderWidth: 1, borderColor: "#164e63", gap: 12 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  titleCopy: { flex: 1 },
  eyebrow: { color: "#22d3ee", fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  title: { color: "#f8fafc", fontSize: 20, fontWeight: "900", marginTop: 5 },
  subtitle: { color: "#94a3b8", fontSize: 12, lineHeight: 18, marginTop: 5 },
  revisionPill: { minHeight: 44, minWidth: 56, borderRadius: 22, borderWidth: 1, borderColor: "#22d3ee", alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  revisionText: { color: "#67e8f9", fontWeight: "900", fontSize: 12 },
  matchContract: { borderRadius: 10, padding: 11, gap: 7, backgroundColor: "#08202d",
    borderWidth: 1, borderColor: "#155e75" },
  matchContractTitle: { color: "#e0f2fe", fontSize: 13, fontWeight: "900" },
  matchContractMetrics: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  matchContractMetric: { color: "#bae6fd", backgroundColor: "#0c4a6e", borderRadius: 12,
    paddingHorizontal: 9, paddingVertical: 5, fontSize: 10, fontWeight: "800" },
  matchContractNote: { color: "#94a3b8", fontSize: 10, lineHeight: 16 },
  warning: { borderRadius: 10, padding: 12, backgroundColor: "#422006", borderWidth: 1, borderColor: "#f59e0b" },
  warningTitle: { color: "#fef3c7", fontWeight: "900", fontSize: 13 },
  warningText: { color: "#fde68a", fontSize: 12, lineHeight: 18, marginTop: 4 },
  workspace: { gap: 14 },
  workspaceDesktop: { flexDirection: "row", alignItems: "flex-start" },
  // Keep the integrated mobile non-overlap repair; flex belongs to desktop only.
  boardPane: { minWidth: 0, maxWidth: "100%", gap: 10 },
  boardPaneDesktop: { flex: 1 },
  viewportControls: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 7 },
  displayControls: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 7 },
  threatModeRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 7 },
  displayGroupLabel: { color: "#64748b", fontSize: 10, fontWeight: "900", textTransform: "uppercase", letterSpacing: 0.6, marginRight: 2 },
  mapContractText: { color: "#a5f3fc", fontSize: 10, lineHeight: 15,
    fontFamily: "monospace", backgroundColor: "#083344", borderRadius: 7,
    borderWidth: 1, borderColor: "#0e7490", paddingHorizontal: 9, paddingVertical: 6 },
  zoomText: { minWidth: 44, color: "#cbd5e1", textAlign: "center", fontSize: 11, fontWeight: "800" },
  boardFrame: { width: "100%", overflow: "hidden", borderRadius: 10, backgroundColor: "#020617", borderWidth: 1, borderColor: "#334155" },
  legendRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  legendText: { color: "#64748b", fontSize: 10 },
  accessibleList: { borderRadius: 10, padding: 10, backgroundColor: "#0f172a", borderWidth: 1, borderColor: "#1e293b", gap: 8 },
  horizontalModelRow: { flexDirection: "row", gap: 7, paddingBottom: 5 },
  turnStatus: { padding: 9, gap: 6, borderRadius: 8, backgroundColor: "#123142", borderWidth: 1, borderColor: "#265669" },
  dragOverlay: { position: "absolute", bottom: 8, left: 8, right: 8, alignItems: "center" },
  dragOverlayText: { color: "#f8fafc", backgroundColor: "#0f172a", borderRadius: 7, padding: 7, fontWeight: "700", fontSize: 12 },
  mediaCard: { minHeight: 96, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10, borderRadius: 10, padding: 10, backgroundColor: "#08202d", borderWidth: 1, borderColor: "#155e75" },
  commPortrait: { width: 86, height: 72, borderRadius: 8, backgroundColor: "#020617", borderWidth: 1, borderColor: "#67e8f9" },
  mediaCopy: { minWidth: 180, flex: 1, gap: 4 },
  mediaControls: { width: "100%", minWidth: 0, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  sidePanel: { gap: 10, minWidth: 0, maxWidth: "100%" },
  sidePanelDesktop: { width: 360, maxHeight: 760 },
  // A long reserve list must not shrink the highlighted action list to zero.
  teacherSidePanelDesktop: { width: 360 },
  detailTabs: { flexDirection: "row", flexWrap: "wrap", gap: 7, padding: 7, borderRadius: 10, backgroundColor: "#020617", borderWidth: 1, borderColor: "#1e3a4a" },
  panelHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  panelTitle: { flex: 1, color: "#e2e8f0", fontSize: 13, fontWeight: "900" },
  hidden: { display: "none" },
  actionScroll: { maxHeight: 650 },
  actionScrollContent: { gap: 10, paddingBottom: 8 },
  actionCard: { borderRadius: 10, padding: 11, marginBottom: 8, backgroundColor: "#0f172a", borderWidth: 1, borderColor: "#334155", gap: 7 },
  actionTitle: { color: "#e2e8f0", fontSize: 12, fontWeight: "800" },
  actionUnitTitle: { flexDirection: "row", alignItems: "center", gap: 8 },
  actionUnitIcon: { width: 24, height: 24, borderRadius: 5, justifyContent: "center", alignItems: "center", backgroundColor: "#1e293b" },
  actionUnitInitial: { color: "#cbd5e1", fontSize: 10, fontWeight: "800" },
  movementCard: { padding: 10, gap: 6, borderRadius: 10, borderWidth: 1, borderColor: "#24506a", backgroundColor: "#0c1825" },
  measurementScroll: { maxHeight: 116 },
  measurementRow: { flexDirection: "row", gap: 8, justifyContent: "space-between", paddingVertical: 3 },
  measurementValue: { color: "#a5f3fc", fontSize: 12, fontWeight: "800" },
  dangerText: { color: "#fda4af", fontSize: 12, fontWeight: "800" },
  metaText: { color: "#64748b", fontSize: 10, lineHeight: 15, fontFamily: "monospace" },
  emptyText: { color: "#64748b", fontSize: 12, lineHeight: 18, paddingVertical: 14 },
  editorCard: { borderRadius: 10, padding: 12, backgroundColor: "#111827", borderWidth: 1, borderColor: "#475569", gap: 8 },
  editorLabel: { color: "#cbd5e1", fontSize: 11, fontWeight: "800", marginTop: 3 },
  coordinateEditor: { gap: 6, borderRadius: 8, borderWidth: 1, borderColor: "#334155", padding: 8 },
  coordinateRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: 7 },
  coordinateField: { minWidth: 92, flexGrow: 1, gap: 3 },
  coordinateLabel: { color: "#94a3b8", fontSize: 10, fontWeight: "800" },
  coordinateInput: { minHeight: 44, borderRadius: 7, borderWidth: 1, borderColor: "#475569", backgroundColor: "#020617", color: "#f8fafc", paddingHorizontal: 10, fontSize: 13 },
  boundaryText: { color: "#94a3b8", fontSize: 10, lineHeight: 16 },
  previewCard: { borderRadius: 10, padding: 12, backgroundColor: "#082f49", borderWidth: 1, borderColor: "#22d3ee", gap: 7 },
  previewTitle: { color: "#cffafe", fontSize: 13, fontWeight: "900" },
  receiptCard: { borderRadius: 10, padding: 12, backgroundColor: "#052e16", borderWidth: 1, borderColor: "#22c55e", gap: 6 },
  unsupportedBox: { borderRadius: 7, padding: 8, backgroundColor: "#451a03", borderWidth: 1, borderColor: "#f59e0b" },
  unsupportedText: { color: "#fde68a", fontSize: 10, lineHeight: 15 },
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  button: { minHeight: 44, minWidth: 108, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: "#475569", backgroundColor: "#172554", alignItems: "center", justifyContent: "center" },
  buttonWithIcon: { flexDirection: "row", gap: 8 },
  compactButton: { minWidth: 44, paddingHorizontal: 10 },
  buttonActive: { borderColor: "#22d3ee", backgroundColor: "#164e63" },
  buttonDisabled: { opacity: 0.38 },
  buttonPressed: { opacity: 0.72 },
  buttonText: { color: "#f8fafc", fontSize: 11, fontWeight: "900" },
  feedback: { borderRadius: 9, padding: 10, backgroundColor: "#0f172a", borderWidth: 1, borderColor: "#334155" },
  noticeText: { color: "#a7f3d0", fontSize: 11, lineHeight: 17 },
  errorText: { color: "#fca5a5", fontSize: 10, lineHeight: 16, fontFamily: "monospace" },
  diagnosticsCard: { borderRadius: 9, padding: 10, backgroundColor: "#1c1917", borderWidth: 1, borderColor: "#78716c" },
  diagnosticsTitle: { color: "#fbbf24", fontSize: 11, fontWeight: "900", marginBottom: 5 },
});
