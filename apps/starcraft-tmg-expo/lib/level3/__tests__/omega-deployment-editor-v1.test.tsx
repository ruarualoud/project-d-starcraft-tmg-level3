import React from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { describe, expect, it, vi } from "vitest";
import combatMovementForms from "./fixtures/wave3-combat-movement-forms.json";
import combatEvents from "./fixtures/wave3-combat-movement-event-samples.json";
import { describeNativeActionFormV1, compileNativeActionFormValuesV1 } from "../../../../../packages/client-domain/native-action-form-v1.mjs";
import combatMovementPreviews from "./fixtures/sealed-combat-movement-previews.json";
import movementPreviews from "./fixtures/creep-movement-previews-v261.json";
import {projectStarcraftTmgBattlefieldPresentationV1} from "@/lib/level3/battlefield-presentation-v1";
import creepCases from "./fixtures/creep-displacement-signed-v222.json";
import capture from "./fixtures/omega-deployment-editor-v261.json";
import { AuthoritativeBattleWorkspace } from "@/components/battlefield/authoritative-battle-workspace";
import { NativeActionForm } from "@/components/battlefield/native-action-form";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let width = 1440;
let locale: "zh" | "en" = "zh";
let client: any;
vi.mock("react-native-web", () => ({
  Platform: {OS: "web"}, Pressable: "Pressable", ScrollView: "ScrollView", Text: "Text", TextInput: "TextInput", View: "View",
  StyleSheet: { create: (styles: unknown) => styles }, useWindowDimensions: () => ({width, height: 820}),
}));
vi.mock("react-native-svg", () => ({
  default: "Svg", Circle: "Circle", ClipPath: "ClipPath", Defs: "Defs", Ellipse: "Ellipse", G: "G",
  Line: "Line", Polygon: "Polygon", Polyline: "Polyline", Rect: "Rect", Image: "SvgImage", Text: "SvgText",
}));
vi.mock("expo-image", () => ({Image: "ExpoImage"}));
vi.mock("expo-audio", () => ({useAudioPlayer: () => ({addListener: () => ({remove: vi.fn()})}), setAudioModeAsync: vi.fn()}));
vi.mock("expo-document-picker", () => ({getDocumentAsync: vi.fn()}));
vi.mock("@/lib/i18n", () => ({useI18n: () => ({lang: locale})}));
vi.mock("@/lib/level3/client-domain-provider", () => ({useLevel3ClientDomain: () => client}));
vi.mock("@/lib/level3/battlefield-media-assets-v1", () => ({
  STARCRAFT_TMG_BATTLEFIELD_MAP_SOURCE: null, starcraftTmgBattlefieldMapSourceV2: () => null,
  starcraftTmgBattlefieldMapOverlaySourceV1: () => null, starcraftTmgBattlefieldUnitMediaAssetsV1: () => null,
  randomStarcraftTmgPresentationMediaEntryV1: () => null,
}));

function text(node: ReactTestInstance): string {
  return node.children.map(child => typeof child === "string" ? child : text(child)).join("");
}

function controls(renderer: ReactTestRenderer) {
  const buttons = () => renderer.root.findAll(n => (n.type as unknown) === "Pressable");
  const button = (label: string) => {
    const hits = buttons().filter(n => (n.props.accessibilityLabel ?? text(n)) === label);
    expect(hits, label).toHaveLength(1);
    return hits[0];
  };
  const press = async (node: ReactTestInstance) => {
    expect(node.props.disabled).not.toBe(true);
    await act(async () => { await node.props.onPress(); });
  };
  const input = (label: string) => renderer.root.find(n => (n.type as unknown) === "TextInput"
    && n.props.accessibilityLabel === label);
  const edit = async (label: string, value: string) => {
    await act(async () => { input(label).props.onChangeText(value); });
  };
  const coordinate = async (x: string, y: string, label: string) => {
    await edit("战场 X 坐标，英寸", x);
    await edit("战场 Y 坐标，英寸", y);
    await press(button(label));
  };
  return { buttons, button, press, input, edit, coordinate };
}

describe("Battle actions on foreground recovery", () => {
  it("reopens the action list on the same revision after returning from the background", async () => {
    const ready = {visible: true, online: true, canRequestAuthoritativeIntent: true};
    const dispatch = vi.fn(async (_request: {type: string}) => ({ok: true}));
    client = {connection: ready, dispatch, view: {phase: "ready",
      roomProjection: {room: {roomId: "focus-test", stateRevision: 8},
        viewer: {seatKey: "player1", capabilities: ["read_legal_space"]},
        state: {activeSideKey: "player1", pieces: []}}}};
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<AuthoritativeBattleWorkspace />); });
    const reads = () => dispatch.mock.calls.filter(([request]) => request.type === "load_legal_space");
    const setConnection = async (connection: typeof ready) => {
      client = {...client, connection};
      await act(async () => { renderer.update(<AuthoritativeBattleWorkspace />); });
    };
    try {
      const {button, press} = controls(renderer);
      await press(button("行动"));
      expect(reads()).toHaveLength(1);
      await setConnection({...ready, visible: false, canRequestAuthoritativeIntent: false});
      expect(reads()).toHaveLength(1);
      await setConnection(ready);
      expect(reads()).toHaveLength(2);
      await setConnection(ready);
      expect(reads()).toHaveLength(2);
    } finally { await act(async () => { renderer.unmount(); }); }
  });
});

describe("Unit details on foreground recovery", () => {
  it("fetches workbench data again when the same revision loses its loaded snapshot", async () => {
    const online = { visible: true, online: true, canRequestAuthoritativeIntent: true };
    const dispatch = vi.fn(async (_request: { type: string }) => ({ ok: true }));
    const roomProjection = { room: { roomId: "unit-foreground", stateRevision: 6, stateHash: "same-state" },
      viewer: { seatKey: "player2", capabilities: [] },
      state: { activeSideKey: "player1", pieces: [] } };
    const view = { phase: "ready", roomProjection };
    client = { connection: online, dispatch, view };
    const reads = () => dispatch.mock.calls.filter(([request]) => request.type === "load_battle_workbench");
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<AuthoritativeBattleWorkspace />); });
    try {
      expect(reads()).toHaveLength(1);
      client = { ...client, view: { ...view, battleWorkbench: { stateRevision: 6, units: [] } } };
      await act(async () => { renderer.update(<AuthoritativeBattleWorkspace />); });
      client = { ...client, connection: { ...online, visible: false },
        view: { ...view, phase: "offline_read_only", battleWorkbench: null } };
      await act(async () => { renderer.update(<AuthoritativeBattleWorkspace />); });
      expect(reads()).toHaveLength(1);
      client = { ...client, connection: online, view };
      await act(async () => { renderer.update(<AuthoritativeBattleWorkspace />); });
      expect(reads()).toHaveLength(2);
      await act(async () => { renderer.update(<AuthoritativeBattleWorkspace />); });
      expect(reads()).toHaveLength(2);
    } finally {
      await act(async () => { renderer.unmount(); });
    }
  });
});

describe("Unit details retry", () => {
  it("offers a new request when workbench loading fails", async () => {
    const dispatch = vi.fn(async (request: { type: string }) => request.type === "load_battle_workbench"
      ? { ok: false, rejection: { code: "BATTLE_WORKBENCH_UNAVAILABLE" } } : { ok: true });
    client = { connection: { visible: true, online: true, canRequestAuthoritativeIntent: true }, dispatch,
      view: { phase: "ready", roomProjection: { room: { roomId: "workbench-retry", stateRevision: 6 },
        viewer: { seatKey: "player2", capabilities: [] }, state: { activeSideKey: "player1", pieces: [] } } } };
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<AuthoritativeBattleWorkspace />); });
    try {
      const { button, press } = controls(renderer);
      await press(button("单位"));
      expect(text(renderer.root)).toContain("暂时无法加载单位和战局资料。");
      await press(button("重试读取资料"));
      expect(dispatch.mock.calls.filter(([request]) => request.type === "load_battle_workbench")).toHaveLength(2);
    } finally {
      await act(async () => { renderer.unmount(); });
    }
  });
});

describe("Wave3 deployment editor from the r0 player menu", () => {
  it.each([{width: 1440, index: 0}, {width: 390, index: 1}])(
    "exposes both real entry sources and edits a perimeter offset at width $width", async sample => {
      width = sample.width;
      const domain = capture.parameterDomains[sample.index];
      const entry = domain.constraints.entrySegments.find(s => s.kind === "unit_base_perimeter")!;
      const source = capture.sourceNames[entry.sourcePieceId as keyof typeof capture.sourceNames];
      const positions = domain.constraints.modelProfiles;
      const dispatch = vi.fn(async (_request: {type: string}) => ({ok: true}));
      client = {connection: {visible: true, online: true, canRequestAuthoritativeIntent: true}, dispatch,
        view: {phase: "ready", roomProjection: {room: {roomId: capture.roomId, stateRevision: capture.revision},
          viewer: {seatKey: "player2", capabilities: ["read_legal_space", "preview"]}, state: {activeSideKey: "player2", pieces: [
            {id: domain.pieceId, name: "Reserve group", sideKey: "player2", isInReserves: true},
            ...Object.entries(capture.sourceNames).filter(([id]) => id !== domain.pieceId)
              .map(([id, name]) => ({id, name, models: []}))]}},
          battleWorkbench: {stateRevision: capture.revision}, legalSpace: {stateRevision: capture.revision, legalSpaceHash: capture.legalSpaceHash,
            parameterDomains: [domain]} }};
      let renderer!: ReactTestRenderer;
      await act(async () => { renderer = create(<AuthoritativeBattleWorkspace />); });
      const { buttons, button, press, input, edit, coordinate } = controls(renderer);
      try {
        await press(button("行动"));
        await press(button("选择 Reserve group"));
        await press(button("设置进场"));
        const ordinary = buttons().find(b => /^(上边|下边|左边|右边) · /.test(text(b)))!;
        await press(ordinary);
        await press(button("手动路径与摆位"));
        expect(button(text(ordinary)).props.accessibilityState.selected).toBe(true);
        const edgeLabel = text(ordinary);
        const midpoint = input("进场位置，英寸").props.value;
        const wormButton = buttons().find(b => text(b).includes(source + " · 底盘周界"))!;
        await press(wormButton);
        expect(input("进场位置，英寸").props.value).toBe("0");
        expect(text(renderer.root)).toContain("全军可用 7 · 本回合该入口剩余 2/2");
        expect(text(renderer.root)).toContain("单位人口 " + domain.constraints.supply.requestedSupply);
        expect(text(renderer.root)).toContain("0–9.896 英寸");
        if (positions.length > 1) await press(button(positions[0].modelId));
        await edit("进场位置，英寸", "0.");
        expect(input("进场位置，英寸").props.value).toBe("0.");
        await edit("进场位置，英寸", "0.125");
        await coordinate("9.25", "12.125", "添加路径点");
        await coordinate("10.5", "12", "添加路径点");
        expect(text(renderer.root)).toContain("waypoints: 2");
        if (positions.length > 1) {
          await press(button("放置模式"));
          await coordinate("12.3", "12", "放置下一模型");
        }
        expect(button("提交权威 Preview").props.disabled).toBe(false);
        await press(button(edgeLabel));
        expect(input("进场位置，英寸").props.value).toBe(midpoint);
        expect(text(renderer.root)).not.toContain("本回合该入口剩余");
        expect(button("提交权威 Preview").props.disabled).toBe(true);
        expect(dispatch.mock.calls).toEqual([[{type: "read_combat_timeline"}]]);
      } finally { await act(async () => {renderer.unmount();}); }
    });
});

describe("Creep displacement in the signed movement editor", () => {
  it.each(creepCases)("submits $source token and displays the signed outcome", async sample => {
    width = sample.source === "overlord" ? 390 : 1440;
    const { domain, expected } = sample;
    const actor = sample.pieces.find(piece => piece.id === domain.pieceId)!;
    const dispatch = vi.fn(async (_intent: unknown) => ({ ok: true }));
    client = {
      connection: { visible: true, online: true, canRequestAuthoritativeIntent: true }, dispatch,
      view: { phase: "ready", roomProjection: { room: {roomId: sample.roomId, stateRevision: sample.revision},
        viewer: {seatKey: actor.sideKey, capabilities: ["read_legal_space", "preview"]},
        state: {activeSideKey: actor.sideKey, pieces: sample.pieces, board: {widthInches: 54, heightInches: 36, tokens: sample.tokens}}},
        battleWorkbench: {stateRevision: sample.revision}, legalSpace: {stateRevision: sample.revision, parameterDomains: [domain]} },
    };
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<AuthoritativeBattleWorkspace />); });
    const { button, press, coordinate } = controls(renderer);
    const preview = () => button("提交权威 Preview");
    const dest = expected.tokenDisplacements[0];
    const token = sample.tokens.find(row => row.tokenId === dest.tokenId)!;
    const label = `菌毯瘤 (${token.coordinate.x}, ${token.coordinate.y})`;
    const point = dest.coordinate;
    try {
      await press(button("行动"));
      await press(button("选择 " + actor.name));
      await press(button("编辑参数"));
      await press(button(expected.leadingModelId));
      const waypoint = expected.path[0];
      const enterWaypoint = () => coordinate(String(waypoint.xMilliInches / 1000), String(waypoint.yMilliInches / 1000), "添加路径点");
      await enterWaypoint();
      const chooseDestination = async () => {
        await press(button(label));
        expect(preview().props.disabled).toBe(true);
        await coordinate(String(point.xMilliInches / 1000), String(point.yMilliInches / 1000), "设置标记落点");
      };
      await chooseDestination();
      if (sample.source === "queen") {
        await press(button("撤销路径点"));
        expect(preview().props.disabled).toBe(true);
        await enterWaypoint();
        await press(preview());
        expect(dispatch.mock.lastCall?.[0]).toMatchObject({type: "preview_parameterized"});
        expect((dispatch.mock.lastCall?.[0] as {parameters: object}).parameters).not.toHaveProperty("tokenDisplacements");
        await chooseDestination();
      }
      await press(preview());
      expect(dispatch.mock.lastCall?.[0]).toEqual({type: "preview_parameterized", domainId: domain.domainId, parameters: expected});
      client.view.pendingPreview = {previewId: "captured-preview", core: {action: {actionType: domain.actionType}, result: {events: sample.events}}};
      await act(async () => {renderer.update(<AuthoritativeBattleWorkspace />);});
      const rendered = text(renderer.root);
      const move = label + " · 移至 (" + point.xMilliInches / 1000 + ", " + point.yMilliInches / 1000 + ")";
      expect(rendered).toContain(move);
      const removed = label + " · 移除";
      if (sample.events.some(event => event.type === "creep_tumor_removed")) {
        expect(rendered.indexOf(removed)).toBeGreaterThan(rendered.indexOf(move));
      } else {
        expect(rendered).not.toContain(removed);
      }
    } finally { await act(async () => {renderer.unmount();}); }
  });
});

describe("Marker displacement rule feedback", () => {
  it.each(["zh", "en"] as const)("explains the endpoint and distinct preview outcomes in %s", async lang => {
    locale = lang;
    const zh = lang === "zh";
    const sample = creepCases[0];
    const codes = [
      ["PSIONIC_DISPLACEMENT_PLACEMENTS_REQUIRED", zh ? "为每个重叠的标记指定落点" : "each overlapping token"],
      ["PSIONIC_DISPLACEMENT_UNEXPECTED_TOKEN_CHOICE", zh ? "撤销标记落点" : "Undo the token destinations"],
      ["PSIONIC_DISPLACEMENT_COORDINATE_NOT_RULE_LEGAL", zh ? "这个落点不符合位移规则" : "Choose a legal position in base contact"],
      ["PSIONIC_DISPLACEMENT_NEAREST_PROOF_INCOMPLETE", zh ? "尚未证实该落点是最近的合法位置" : "have not established this is the closest legal position"],
    ];
    let reason = "";
    const dispatch = vi.fn(async (_request: {type: string}) => ({ok: false, rejection: {code: "PREVIEW_REJECTED", details: {rulesReason: reason}}}));
    client = {connection:{visible:true, online:true, canRequestAuthoritativeIntent:true}, dispatch,
      view:{phase:"ready", roomProjection:{room:{roomId:sample.roomId, stateRevision:sample.revision},
        viewer:{seatKey:"player2", capabilities:["read_legal_space","preview"]},
        state:{activeSideKey:"player2", pieces:sample.pieces, board:{tokens:sample.tokens}}},
        battleWorkbench:{stateRevision:sample.revision}, legalSpace:{stateRevision:sample.revision, parameterDomains:[sample.domain]}}};
    let renderer!: ReactTestRenderer;
    try {
      await act(async () => {renderer = create(<AuthoritativeBattleWorkspace />);});
      const {press, button, edit} = controls(renderer);
      await press(button(zh ? "行动" : "Actions"));
      await press(button(zh ? "选择 Queen" : "Select Queen"));
      await press(button(zh ? "编辑参数" : "Edit parameters"));
      await press(button(sample.expected.leadingModelId));
      await edit(zh ? "战场 X 坐标，英寸" : "Battlefield X coordinate in inches", "26.6");
      await edit(zh ? "战场 Y 坐标，英寸" : "Battlefield Y coordinate in inches", "6.8");
      await press(button(zh ? "添加路径点" : "Add waypoint"));
      expect(text(renderer.root)).toContain(zh ? "领队终点重叠的标记" : "Tokens overlapped at the leader’s destination");
      for (const [code, message] of codes) {
        reason = code;
        await press(button(zh ? "提交权威 Preview" : "Request authoritative Preview"));
        expect(text(renderer.root)).toContain(message);
      }
    } finally {
      locale = "zh";
      if (renderer) await act(async () => {renderer.unmount();});
    }
  });
});

describe("Ordinary table-edge deployment distance", () => {
  it.each(["zh", "en"] as const)("explains where the Queen starts measuring in %s", async lang => {
    const domain = capture.parameterDomains.find(d => d.constraints.modelProfiles.length === 1)!;
    const zh = lang === "zh";
    locale = lang;
    const dispatch = vi.fn(async (_request: {type: string}) => ({ok: false, rejection: {code: "PREVIEW_REJECTED",
      details: {rulesReason: "SELECTED_SPATIAL_PATH_EXCEEDS_SPEED"}}}));
    client = {connection: {visible: true, online: true, canRequestAuthoritativeIntent: true}, dispatch,
      view: {phase: "ready", roomProjection: {room: {roomId: capture.roomId, stateRevision: capture.revision},
        viewer: {seatKey: "player2", capabilities: ["read_legal_space", "preview"]},
        state: {activeSideKey: "player2", pieces: [{id: domain.pieceId, name: "Queen", sideKey: "player2", isInReserves: true}]}},
        battleWorkbench: {stateRevision: capture.revision}, legalSpace: {stateRevision: capture.revision, parameterDomains: [domain]}}};
    let renderer!: ReactTestRenderer;
    try {
      await act(async () => {renderer = create(<AuthoritativeBattleWorkspace />);});
      const {press, button, buttons, edit} = controls(renderer);
      await press(button(zh ? "行动" : "Actions"));
      await press(button(zh ? "选择 Queen" : "Select Queen"));
      await press(button(zh ? "设置进场" : "Configure deployment"));
      await press(buttons().find(node => /^(上边|下边|左边|右边|top|bottom|left|right) · /.test(text(node)))!);
      await press(button(zh ? "手动路径与摆位" : "Manual path and formation"));
      await edit(zh ? "进场位置，英寸" : "Entry position in inches", "16");
      await edit(zh ? "战场 X 坐标，英寸" : "Battlefield X coordinate in inches", "16");
      await edit(zh ? "战场 Y 坐标，英寸" : "Battlefield Y coordinate in inches", "4");
      await press(button(zh ? "添加路径点" : "Add waypoint"));
      expect(dispatch.mock.calls.filter(([request]) => request.type === "preview_parameterized")).toHaveLength(1);
      expect(text(renderer.root)).toContain(zh ? "领队底盘在桌外贴边" : "outside and touching the table edge");
    } finally {
      locale = "zh";
      if (renderer) await act(async () => {renderer.unmount();});
    }
  });
});

describe("Broodmother action", () => {
  it("explains the effects and shows only the affected units from the sealed preview", async () => {
    const domain = {
      domainId: "broodmother-test", actionType: "resolve_characteristic_status_ability",
      abilityName: "Broodmother", pieceId: "zagara", sourceKind: "unit_feature",
      sourceInstanceId: "zagara",
      parameterSchema: {
        required: ["activeUnitId", "broodmotherEffect", "paymentCardInstanceIds"],
        activeUnitId: { const: "zagara" },
        broodmotherEffect: { enum: ["impact", "critical_hit", "tough"] },
        paymentCardInstanceIds: { enum: [["creep-card"]] },
      },
    };
    const cardEffect = { ...domain, domainId: "card-test", abilityName: "Creep Effect",
      sourceKind: "card_feature", sourceInstanceId: "creep-card" };
    const dispatch = vi.fn(async (_request: {type: string}) => ({ok: true}));
    client = {connection: {visible: true, online: true, canRequestAuthoritativeIntent: true}, dispatch,
      view: {phase: "ready", roomProjection: {room: {roomId: "broodmother-test", stateRevision: 2},
        viewer: {seatKey: "player2", capabilities: ["read_legal_space", "preview"]},
        state: {activeSideKey: "player2", phase: "movement", pieces: [
          {id: "zagara", name: "Zagara", sideKey: "player2"}, {id: "defiler", name: "Defiler", sideKey: "player2"}]}},
        battleWorkbench: {stateRevision: 2}, legalSpace: {stateRevision: 2, parameterDomains: [
          domain, cardEffect, {...domain, domainId: "other", pieceId: "defiler", abilityName: "Consume",
            parameterSchema: {...domain.parameterSchema, activeUnitId: {const: "defiler"}}},
        ]}}};
    let renderer!: ReactTestRenderer;
    try {
      await act(async () => {renderer = create(<AuthoritativeBattleWorkspace />);});
      const {press, button, buttons} = controls(renderer);
      await press(button("行动"));
      expect(text(renderer.root)).toContain("选择激活单位");
      expect(text(renderer.root)).not.toContain("Broodmother");
      await press(button("选择 Defiler"));
      expect(text(renderer.root)).toContain("Consume");
      expect(text(renderer.root)).not.toContain("Broodmother");
      await press(button("选择 Zagara"));
      const choices = text(renderer.root);
      expect(choices).toMatch(/单位技能.*Broodmother.*卡牌效果.*Creep Effect/);
      expect(choices).not.toContain("Consume");
      expect(dispatch.mock.calls).toEqual([[{type: "read_combat_timeline"}]]);
      await press(buttons().filter(node => text(node) === "设置行动")[0]);
      expect(text(renderer.root)).toContain("虫母增益效果");
      expect(text(renderer.root)).toContain("无需选目标或检查视线");
      await press(button("体型 2 · 所有武器获得 CRITICAL HIT (1)"));
      await press(button("creep-card"));
      await press(button("预览此行动"));
      expect(dispatch).toHaveBeenCalledWith({type: "preview_parameterized", domainId: "broodmother-test",
        parameters: {activeUnitId: "zagara", broodmotherEffect: "critical_hit", paymentCardInstanceIds: ["creep-card"]}});
      client.view.pendingPreview = {previewId: "broodmother-preview", core: {action: {actionType: domain.actionType, pieceId: "zagara"},
        result: {events: [{type: "broodmother_effect_applied", choice: "critical_hit", affectedPieceIds: ["defiler"]}]}}};
      await act(async () => {renderer.update(<AuthoritativeBattleWorkspace />);});
      expect(text(renderer.root)).toContain("受益单位 Defiler");
      expect(text(renderer.root)).not.toContain("受益单位 Zagara");
      await press(button("取消本地界面"));
      expect(button("预览此行动").props.disabled).toBe(false);
      client.view.pendingPreview = null;
      client.view.roomProjection.room.stateRevision = 3;
      client.view.legalSpace = {stateRevision: 3, parameterDomains: [
        {...domain, domainId: "finish-zagara", actionType: "finish_activation", parameterSchema: {type: "object", required: []},
          abilityName: undefined, constraints: {windowStage: "after_action", beforeActionFinishCountsAsHold: true}},
      ]};
      await act(async () => {renderer.update(<AuthoritativeBattleWorkspace />);});
      expect(text(renderer.root)).toContain("Zagara · 普通动作已完成");
      expect(button("选择 Zagara").props.disabled).toBe(true);
      await press(button("结束本单位激活"));
      expect(dispatch).toHaveBeenCalledWith({type: "preview_parameterized", domainId: "finish-zagara", parameters: {}});
      client.view.roomProjection.room.stateRevision = 4;
      client.view.legalSpace = {stateRevision: 4, parameterDomains: [
        {domainId: "react", actionType: "resolve_reaction_family_ability", sourceKind: "card_feature",
          abilityName: "Tough response", pieceId: "defiler", windowHash: "attack-reaction",
          parameterSchema: {required: ["paymentCardInstanceIds"], paymentCardInstanceIds: {const: ["creep-card"]}}},
        {domainId: "decline", actionType: "pass_reaction_family_window", windowHash: "attack-reaction"},
      ]};
      await act(async () => {renderer.update(<AuthoritativeBattleWorkspace />);});
      expect(text(renderer.root)).toMatch(/继续结算.*Tough response/);
      expect(text(renderer.root)).not.toContain("选择 Defiler");
      await press(button("预览跳过"));
      expect(dispatch).toHaveBeenCalledWith({type: "preview_parameterized", domainId: "decline", parameters: {}});
    } finally {
      if (renderer) await act(async () => {renderer.unmount();});
    }
  });
});

describe("Wave4 choices in the shared action form", () => {
  it("displays the damage donor and removal order while submitting their sealed identifiers", async () => {
    const payment = "zealot-group / zealot-model-2";
    const names = {"zealot-group": "Zealots", "zealot-model-2": "Zealot 2", "zealot-model-3": "Zealot 3"};
    const onPreview = vi.fn();
    const damageDomain = {actionType: "resolve_characteristic_status_ability", parameterSchema: {
      required: ["friendlyDamagePayment"], friendlyDamagePayment: {enum: [payment]},
    }};
    const casualtiesDomain = {
      actionType: "choose_ranged_casualties",
      parameterSchema: {required: ["casualtySelectionHash"], casualtySelectionHash: {enum: ["sealed-casualties"]}},
      constraints: {casualtyCount: 2, legalSelections: [{selectionHash: "sealed-casualties",
        casualtyModelIds: ["zealot-model-3", "zealot-model-2"], remainingModelIds: ["zealot-model-1"]}]},
    };
    let renderer!: ReactTestRenderer;
    const form = (id: string, domain: Record<string, unknown>) => <NativeActionForm key={id}
      domain={domain} names={names} wave4Pvp disabled={false} onPreview={onPreview} onPickPoint={() => {}} />;
    try {
      await act(async () => {renderer = create(form("damage", damageDomain));});
      const {button, press} = controls(renderer);
      await press(button("Zealots · 承受 2 点伤害 · 移除 Zealot 2"));
      await press(button("预览此行动"));
      expect(onPreview).toHaveBeenLastCalledWith({friendlyDamagePayment: payment});
      await act(async () => {renderer.update(form("casualties", casualtiesDomain));});
      await press(button("方案 1 · 移除顺序：Zealot 3 → Zealot 2 · 剩余 1 模型"));
      await press(button("预览此行动"));
      expect(onPreview).toHaveBeenLastCalledWith({casualtySelectionHash: "sealed-casualties"});
    } finally {
      if (renderer) await act(async () => {renderer.unmount();});
    }
  });
});

describe("Sealed Wave3 movement previews", () => {
  it.each([
    {sample: movementPreviews[0], lang: "zh" as const},
    {sample: movementPreviews[1], lang: "zh" as const},
    {sample: movementPreviews[1], lang: "en" as const},
  ])("draws the signed $sample.source path and base in $lang", async ({sample, lang}) => {
    locale = lang;
    const pendingPreview = {previewId: "captured", core: sample.core};
    client = {connection: {visible: true, online: true, canRequestAuthoritativeIntent: true}, dispatch: vi.fn(async () => ({ok: true})),
      view: {phase: "ready", roomProjection: {room: {roomId: sample.roomId, stateRevision: 0},
        viewer: {capabilities: ["read_legal_space", "preview"]}, state: {pieces: [sample.piece], board: {widthInches: 54, heightInches: 36}}},
        battleWorkbench: {stateRevision: 0}, legalSpace: {parameterDomains: []}, pendingPreview}};
    let renderer!: ReactTestRenderer;
    try {
      await act(async () => {renderer = create(<AuthoritativeBattleWorkspace />);});
      const {press, button} = controls(renderer);
      await press(button(lang === "zh" ? "行动" : "Actions"));
      const expectedPath = sample.expected.points.map(p => p.xMilliInches + "," + p.yMilliInches).join(" ");
      expect(renderer.root.findAll(n => (n.type as unknown) === "Polyline" && n.props.points === expectedPath)).toHaveLength(1);
      const end = sample.expected.placements[0];
      expect(renderer.root.findAll(n => (n.type as unknown) === "Ellipse" && n.props.fill === "#22d3ee38"
        && n.props.cx === end.xMilliInches && n.props.cy === end.yMilliInches && n.props.rx === sample.expected.width / 2)).toHaveLength(1);
      const label = text(renderer.root);
      if (sample.source === "disengage") {
        expect(label).toContain(lang === "zh" ? "脱离时人口 1 对 1" : "Supply at disengagement: 1 vs 1");
        expect(label).toContain(lang === "zh" ? "脱离后不能射击。不能冲锋。" : "Disengagement prevents shooting. Charging is prohibited.");
      } else {
        expect(label).not.toContain("脱离时人口");
      }
    } finally {
      locale = "zh";
      if (renderer) await act(async () => {renderer.unmount();});
    }
  });
  it("does not borrow another unit’s nested spatial plan", () => {
    const {core, piece} = movementPreviews[1];
    const projection = projectStarcraftTmgBattlefieldPresentationV1({
      roomProjection: {state: {pieces: [piece]}},
      pendingPreview: {previewId: "mismatched", core: {...core, action: {...core.action, pieceId: "other-piece"}}},
    });
    expect(projection.previewPlacements).toHaveLength(0);
    expect(projection.preview?.disengageAssaultRestriction).toBeUndefined();
  });
});

describe("Sealed combat movement geometry", () => {
  it.each(combatMovementPreviews)("renders the confirmed formation and path for $source", async sample => {
    client = {connection: {visible: true, online: true, canRequestAuthoritativeIntent: true}, dispatch: vi.fn(async () => ({ok: true})),
      view: {phase: "ready", roomProjection: {room: {roomId: sample.roomId, stateRevision: sample.revision},
        viewer: {capabilities: ["read_legal_space", "preview"]}, state: {pieces: [sample.piece], board: {widthInches: 54, heightInches: 36}}},
        battleWorkbench: {stateRevision: sample.revision}, legalSpace: {parameterDomains: []},
        pendingPreview: {previewId: "captured", core: sample.core}}};
    let renderer!: ReactTestRenderer;
    try {
      await act(async () => {renderer = create(<AuthoritativeBattleWorkspace />);});
      const glyphs = renderer.root.findAll(n => (n.type as unknown) === "Ellipse" && n.props.fill === "#22d3ee38");
      expect(glyphs.map(n => [n.props.cx,n.props.cy,n.props.rx])).toEqual(sample.expected.positions.map(p =>
        [p.xMilliInches, p.yMilliInches, Math.round(sample.piece.models.find(m => m.id === p.modelId)!.baseWidthInches * 1000) / 2]));
      const paths = renderer.root.findAll(n => (n.type as unknown) === "Polyline" && n.props.stroke === "#22d3ee");
      const line = sample.expected.points.map(p => p.xMilliInches + "," + p.yMilliInches).join(" ");
      expect(paths.map(n => n.props.points)).toEqual(line ? [line] : []);
    } finally {
      if (renderer) await act(async () => {renderer.unmount();});
    }
  });

  it("does not draw a charge path from a proposal if Rules returned no movement", () => {
    const sample = combatMovementPreviews[0];
    const view = projectStarcraftTmgBattlefieldPresentationV1({
      roomProjection: {state: {pieces: [sample.piece]}},
      pendingPreview: {previewId: "no-movement", core: {action: {actionType: "resolve_charge", pieceId: sample.piece.id},
        proposal: sample.core.proposal}},
    });
    expect(view.previewPath).toHaveLength(0);
    expect(view.previewPlacements).toHaveLength(0);
  });
});

describe("Native combat movement input", () => {
  it("submits a post-roll path, then changes to a failure proof without retaining the path", async () => {
    const sample = combatMovementForms[0];
    const dispatch = vi.fn(async (_request: unknown) => ({ok: true}));
    client = {connection: {visible: true, online: true, canRequestAuthoritativeIntent: true}, dispatch,
      view: {phase: "ready", roomProjection: {room: {roomId: sample.roomId, stateRevision: 3},
        viewer: {seatKey: "player2", capabilities: ["read_legal_space", "preview"]},
        state: {activeSideKey: "player2", pieces: [sample.piece]}},
        battleWorkbench: {stateRevision: 3}, legalSpace: {stateRevision: 3, parameterDomains: [sample.domain]}}};
    let renderer!: ReactTestRenderer;
    try {
      await act(async () => {renderer = create(<AuthoritativeBattleWorkspace />);});
      const {press, button, edit} = controls(renderer);
      await press(button("行动"));
      await press(button("设置行动"));
      await press(button("成功"));
      expect(button("预览此行动").props.disabled).toBe(true);
      await press(button("添加领队路径"));
      const point = sample.expected.path![0];
      await edit("横向位置（英寸）", String(point.xMilliInches / 1000));
      await edit("纵向位置（英寸）", String(point.yMilliInches / 1000));
      await press(button("预览此行动"));
      expect(dispatch).toHaveBeenLastCalledWith({type: "preview_parameterized", domainId: sample.domain.domainId,
        parameters: {outcome: "success", path: [{xMilliInches: point.xMilliInches,yMilliInches: point.yMilliInches}],placements: []}});
      await press(button("失败"));
      expect(button("预览此行动").props.disabled).toBe(true);
      await press(button("距离不足"));
      await press(button("预览此行动"));
      expect(dispatch).toHaveBeenLastCalledWith({type: "preview_parameterized", domainId: sample.domain.domainId,
        parameters: {outcome: "failure", failureProof: {kind: "distance_shortfall"}}});
    } finally {
      if (renderer) await act(async () => {renderer.unmount();});
    }
  });
  it.each(combatMovementForms.slice(1))("preserves the signed $source token destination and rejects a foreign handle", sample => {
    const form = describeNativeActionFormV1(sample.domain, {modelIds: sample.piece.models.map(m => m.id), tokenIds: sample.visibleTokenIds});
    const expected = sample.expected.tokenDisplacements!;
    const valid = compileNativeActionFormValuesV1(form, sample.expected);
    expect(valid.complete).toBe(true);
    expect(valid.parameters.tokenDisplacements).toEqual(expected);
    const invalid = compileNativeActionFormValuesV1(form, {...sample.expected,
      tokenDisplacements: [{...expected[0],tokenId: "absent-token"}]});
    expect(invalid.complete).toBe(false);
    expect(invalid.invalid).toContain("tokenDisplacements[0].tokenId");
  });
});

describe("Human relocation with a displaced marker", () => {
  it("submits the existing Blink landing and the chosen shade destination from the battlefield form", async () => {
    const sample = combatMovementForms[2];
    const dispatch = vi.fn(async (_request: unknown) => ({ok: true}));
    const roomProjection = {room: {roomId: sample.roomId, stateRevision: 0},
      viewer: {seatKey: "player1", capabilities: ["read_legal_space", "preview"]},
      state: {activeSideKey: "player1", pieces: [sample.piece], board: {tokens: sample.tokens}}};
    const scene = projectStarcraftTmgBattlefieldPresentationV1({roomProjection});
    const modelName = scene.models.find(m => m.id === sample.expected.leadingModelId)!.label;
    const token = scene.tokens[0];
    client = {connection: {visible: true, online: true, canRequestAuthoritativeIntent: true}, dispatch,
      view: {phase: "ready", roomProjection, battleWorkbench: {stateRevision: 0}, legalSpace: {stateRevision: 0, parameterDomains: [sample.domain]}}};
    let renderer!: ReactTestRenderer;
    try {
      await act(async () => {renderer = create(<AuthoritativeBattleWorkspace />);});
      const {press, button, buttons, edit} = controls(renderer);
      await press(button("行动"));
      await press(button("选择 " + sample.piece.name));
      await press(button("设置行动"));
      await press(button(modelName));
      await press(button("添加模型最终站位"));
      await press(buttons().filter(n => text(n) === modelName).at(-1)!);
      const landing = sample.expected.placements[0];
      await edit("横向位置（英寸）", String(landing.xMilliInches / 1000));
      await edit("纵向位置（英寸）", String(landing.yMilliInches / 1000));
      await press(button(sample.expected.paymentCardInstanceIds![0]));
      await press(button("设置标记落点（可选）"));
      await press(button("添加标记落点"));
      await press(button(token.label + " (" + token.xMilliInches / 1000 + ", " + token.yMilliInches / 1000 + ")"));
      const displacement = sample.expected.tokenDisplacements![0];
      for (const [label, coordinate] of [["横向位置（英寸）", displacement.coordinate.xMilliInches],
        ["纵向位置（英寸）", displacement.coordinate.yMilliInches]] as const) {
        const tokenCoordinate = renderer.root.find(n => n.props.name === "coordinate" && n.props.descriptor?.type === "object");
        const field = tokenCoordinate.find(n => (n.type as unknown) === "TextInput" && n.props.accessibilityLabel === label);
        await act(async () => {field.props.onChangeText(String(coordinate / 1000));});
      }
      await press(button("预览此行动"));
      expect(dispatch).toHaveBeenCalledWith({type: "preview_parameterized",domainId: sample.domain.domainId,parameters: {
        leadingModelId: sample.expected.leadingModelId, placements: [{modelId: landing.modelId,
          xMilliInches: landing.xMilliInches,yMilliInches: landing.yMilliInches}],
        paymentCardInstanceIds: sample.expected.paymentCardInstanceIds, tokenDisplacements: [displacement],
      }});
    } finally {
      if (renderer) await act(async () => {renderer.unmount();});
    }
  });
});


describe("Combat results in human confirmation", () => {
  it.each([
    {sample: combatEvents.charge, message: "冲锋成功 · 骰值 5"},
    {sample: combatEvents.closeRanks, message: "收拢队形，原近战攻击待结算。"},
    {sample: combatEvents.blink, message: "Blink · 直接放置"},
  ])("shows the signed result $message before confirmation", async ({sample, message}) => {
    client = {connection: {visible: true, online: true, canRequestAuthoritativeIntent: true}, dispatch: vi.fn(async () => ({ok: true})),
      view: {phase: "ready", roomProjection: {room: {roomId: sample.roomId, stateRevision: sample.revision},
        viewer: {capabilities: ["read_legal_space", "preview"]}, state: {pieces: []}},
        battleWorkbench: {stateRevision: sample.revision}, legalSpace: {parameterDomains: []},
        pendingPreview: {previewId: "captured", core: {action: {}, result: {events: sample.events}}}}};
    let renderer!: ReactTestRenderer;
    try {
      await act(async () => {renderer = create(<AuthoritativeBattleWorkspace />);});
      const {press, button} = controls(renderer);
      await press(button("行动"));
      expect(text(renderer.root)).toContain(message);
      expect(client.dispatch).not.toHaveBeenCalledWith(expect.objectContaining({type: "confirm_and_apply_preview"}));
    } finally {
      if (renderer) await act(async () => {renderer.unmount();});
    }
  });
});
