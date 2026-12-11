import { Platform } from "react-native";
import type { ReleaseMedia } from "@/lib/types";

import {
  listStarcraftTmgBattlefieldMapMediaV2,
  resolveStarcraftTmgBattlefieldUnitMediaV1,
  type StarcraftTmgBattlefieldMapAssetKeyV2,
  type StarcraftTmgBattlefieldMapVisualPresetIdV2,
  type StarcraftTmgBattlefieldMediaReleaseChannelV1,
  type StarcraftTmgBattlefieldPortraitPresentationV1,
  type StarcraftTmgBattlefieldVoicePathsV1,
} from "../../../../packages/client-domain/battlefield-media-catalog-v1.mjs";

type PortraitSource = number | { uri: string };
type MapSource = number | { uri: string };

const PUBLIC_PORTRAITS: Record<string, { neutral: number; active: number }> = {
  raven: {
    neutral: require("../../../../assets/client/battlefield/unit-comms/public-fallback/raven-neutral.webp"),
    active: require("../../../../assets/client/battlefield/unit-comms/public-fallback/raven-active.webp"),
  },
  marine: {
    neutral: require("../../../../assets/client/battlefield/unit-comms/public-fallback/marine-neutral.webp"),
    active: require("../../../../assets/client/battlefield/unit-comms/public-fallback/marine-active.webp"),
  },
  marauder: {
    neutral: require("../../../../assets/client/battlefield/unit-comms/public-fallback/marauder-neutral.webp"),
    active: require("../../../../assets/client/battlefield/unit-comms/public-fallback/marauder-active.webp"),
  },
  medic: {
    neutral: require("../../../../assets/client/battlefield/unit-comms/public-fallback/medic-neutral.webp"),
    active: require("../../../../assets/client/battlefield/unit-comms/public-fallback/medic-active.webp"),
  },
  goliath: {
    neutral: require("../../../../assets/characters/goliath-pilot/idle-v1.png"),
    active: require("../../../../assets/characters/goliath-pilot/selected-v1.png"),
  },
  zergling: {
    neutral: require("../../../../assets/client/battlefield/unit-comms/public-fallback/zergling-neutral.webp"),
    active: require("../../../../assets/client/battlefield/unit-comms/public-fallback/zergling-active.webp"),
  },
  roach: {
    neutral: require("../../../../assets/client/battlefield/unit-comms/public-fallback/roach-neutral.webp"),
    active: require("../../../../assets/client/battlefield/unit-comms/public-fallback/roach-active.webp"),
  },
  hydralisk: {
    neutral: require("../../../../assets/client/battlefield/unit-comms/public-fallback/hydralisk-neutral.webp"),
    active: require("../../../../assets/client/battlefield/unit-comms/public-fallback/hydralisk-active.webp"),
  },
  queen: {
    neutral: require("../../../../assets/client/battlefield/unit-comms/public-fallback/queen-neutral.webp"),
    active: require("../../../../assets/client/battlefield/unit-comms/public-fallback/queen-active.webp"),
  },
};

export const STARCRAFT_TMG_BATTLEFIELD_MAP_SOURCE =
  require("../../../../assets/client/battlefield/alien-temple-map-v1.webp") as number;

const BATTLEFIELD_MAP_SOURCES: Partial<
  Record<StarcraftTmgBattlefieldMapAssetKeyV2, number>
> = {
  sc1_lost_temple_v1:
    require("../../../../assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png") as number,
  sc1_fighting_spirit_1_4_v1:
    require("../../../../assets/client/battlefield/maps/brood-war/fighting-spirit-display-v2.png") as number,
  sc1_circuit_breakers_v1:
    require("../../../../assets/client/battlefield/maps/brood-war/circuit-breakers-display-v2.png") as number,
  sc1_python_1_3_v1:
    require("../../../../assets/client/battlefield/maps/brood-war/python-display-v2.png") as number,
  sc1_blue_storm_1_2_v1:
    require("../../../../assets/client/battlefield/maps/brood-war/blue-storm-display-v3.png") as number,
  sc1_tau_cross_1_1_v1:
    require("../../../../assets/client/battlefield/maps/brood-war/tau-cross-display-v2.png") as number,
  sc1_destination_1_1_v1:
    require("../../../../assets/client/battlefield/maps/brood-war/destination-display-v2.png") as number,
  sc1_heartbreak_ridge_2_2_v1:
    require("../../../../assets/client/battlefield/maps/brood-war/heartbreak-ridge-display-v2.png") as number,
  sc1_andromeda_1_2_v1:
    require("../../../../assets/client/battlefield/maps/brood-war/andromeda-display-v2.png") as number,
  sc1_match_point_1_4_v1:
    require("../../../../assets/client/battlefield/maps/brood-war/match-point-display-v2.png") as number,
  sc2_metalopolis_v1:
    require("../../../../assets/client/battlefield/maps/starcraft-2/metalopolis-display-v1.png") as number,
  sc2_shakuras_plateau_2_0_v1:
    require("../../../../assets/client/battlefield/maps/starcraft-2/shakuras-plateau-display-v1.png") as number,
  sc2_xelnaga_caverns_v1:
    require("../../../../assets/client/battlefield/maps/starcraft-2/xelnaga-caverns-display-v1.png") as number,
  sc2_daybreak_v1:
    require("../../../../assets/client/battlefield/maps/starcraft-2/daybreak-display-v1.png") as number,
  sc2_cloud_kingdom_v1:
    require("../../../../assets/client/battlefield/maps/starcraft-2/cloud-kingdom-display-v1.png") as number,
  sc2_antiga_shipyard_v1:
    require("../../../../assets/client/battlefield/maps/starcraft-2/antiga-shipyard-display-v1.png") as number,
  sc2_ohana_v1:
    require("../../../../assets/client/battlefield/maps/starcraft-2/ohana-display-v1.png") as number,
  sc2_whirlwind_v1:
    require("../../../../assets/client/battlefield/maps/starcraft-2/whirlwind-display-v1.png") as number,
  sc2_frost_le_v1:
    require("../../../../assets/client/battlefield/maps/starcraft-2/frost-display-v1.png") as number,
  sc2_abyssal_reef_le_v1:
    require("../../../../assets/client/battlefield/maps/starcraft-2/abyssal-reef-display-v1.png") as number,
};

const BATTLEFIELD_MAP_VARIANT_SOURCES: Record<string, number> = {
  "/assets/client/battlefield/maps/brood-war/lost-temple-display-v4.png":
    require("../../../../assets/client/battlefield/maps/brood-war/lost-temple-display-v4.png") as number,
  "/assets/client/battlefield/maps/brood-war/blue-storm-display-classic-v2.png":
    require("../../../../assets/client/battlefield/maps/brood-war/blue-storm-display-classic-v2.png") as number,
};

export const STARCRAFT_TMG_BATTLEFIELD_MAP_OPTIONS =
  listStarcraftTmgBattlefieldMapMediaV2().map((entry) => ({
    visualPresetId: entry.visualPresetId,
    displayName: entry.displayName,
    assetKey: entry.assetKey,
    path: entry.path,
    gameEra: entry.era,
    engagementScale: entry.engagementScale,
    battlefield: entry.battlefield,
    formalTaskRoomEligible: entry.formalTaskRoomEligible,
    source: BATTLEFIELD_MAP_SOURCES[entry.assetKey]
      || (mediaUri(entry.path) ? { uri: mediaUri(entry.path) as string } : null),
  })) as readonly {
    visualPresetId: StarcraftTmgBattlefieldMapVisualPresetIdV2;
    displayName: string;
    assetKey: StarcraftTmgBattlefieldMapAssetKeyV2;
    path: string;
    gameEra: "brood_war" | "starcraft_2";
    engagementScale: "Skirmish" | "Standard" | "Grand Offensive";
    battlefield: Readonly<{ widthInches: 36 | 54 | 72; heightInches: 36 }>;
    formalTaskRoomEligible: boolean;
    source: MapSource | null;
  }[];

export function starcraftTmgBattlefieldMapSourceV2(
  visualPresetId: StarcraftTmgBattlefieldMapVisualPresetIdV2 | null | undefined,
  assetPath?: string | null,
): MapSource {
  // A frozen Room's exact art version takes precedence over the seed's gallery
  // default. Otherwise newer Rules contours silently render on older artwork.
  if (assetPath) {
    const exactSource = BATTLEFIELD_MAP_VARIANT_SOURCES[assetPath]
      || STARCRAFT_TMG_BATTLEFIELD_MAP_OPTIONS.find(entry => (
        entry.path === assetPath
      ))?.source;
    if (exactSource) return exactSource;
    const uri = mediaUri(assetPath);
    if (uri) return { uri };
    return STARCRAFT_TMG_BATTLEFIELD_MAP_SOURCE;
  }
  return STARCRAFT_TMG_BATTLEFIELD_MAP_OPTIONS.find((entry) => (
    entry.visualPresetId === visualPresetId
      || entry.assetKey === visualPresetId
  ))?.source || STARCRAFT_TMG_BATTLEFIELD_MAP_SOURCE;
}

function releaseChannel(): StarcraftTmgBattlefieldMediaReleaseChannelV1 {
  const configured = process.env.EXPO_PUBLIC_STARCRAFT_TMG_MEDIA_RELEASE_CHANNEL;
  if (configured === "development_internal") return "development_internal";
  if (configured === "public") return "public";
  return "public_user_authorized";
}

function mediaOrigin() {
  if (Platform.OS === "web" && globalThis.window?.location?.origin) {
    return globalThis.window.location.origin;
  }
  const raw = process.env.EXPO_PUBLIC_STARCRAFT_TMG_MEDIA_ORIGIN
    || process.env.EXPO_PUBLIC_STARCRAFT_TMG_API_ORIGIN;
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

export function mediaUri(path: string) {
  const origin = mediaOrigin();
  return origin ? new URL(path, `${origin}/`).href : null;
}

const releaseGameEffectKinds = ["scarab_impact", "goliath_cannon", "turret_select", "siege_cannon"] as const;
const releaseGamePortraitDerivations = ["tabletop_loop", "tabletop_icon", "tabletop_photo"] as const;

export type ReleaseGameUnitMediaV1 = {
  kind: StarcraftTmgBattlefieldPortraitPresentationV1["kind"];
  game: string;
  match: "exact_unit" | "game_variant";
  identityPath: string | null;
  portraitPath: string | null;
  animated: boolean;
  visualKind: "unit_sprite" | "portrait";
  portraitDerivation: (typeof releaseGamePortraitDerivations)[number] | null;
  effect: { kind: (typeof releaseGameEffectKinds)[number]; path: string } | null;
  selectedAudioSource: string | null;
  voice: StarcraftTmgBattlefieldVoicePathsV1;
};

function readReleaseGameMedia(rows: unknown): Record<string, ReleaseGameUnitMediaV1> {
  if (!rows || typeof rows !== "object" || Array.isArray(rows)) return {};
  const kinds = new Set(["unit", "hero", "variant", "structure", "summon"]);
  const image = /^\/starcraft-tmg-level3\/media\/v1\/game\/[a-f0-9]{64}\.webp$/u;
  const audio = /^\/starcraft-tmg-level3\/media\/v1\/game\/[a-f0-9]{64}\.(?:ogg|m4a)$/u;
  const entries: [string, ReleaseGameUnitMediaV1][] = [];
  for (const [key, row] of Object.entries(rows)) {
    if (!/^army_units:[a-z0-9_]+$/u.test(key) || !row || !kinds.has(row.kind)
      || typeof row.game !== "string" || !row.game.trim()
      || !["exact_unit", "game_variant"].includes(row.match) || typeof row.animated !== "boolean") continue;
    const pathIsImage = (value: unknown) => typeof value === "string" && image.test(value);
    const hasPortrait = pathIsImage(row.identityPath) && pathIsImage(row.portraitPath);
    const paths = (event: keyof StarcraftTmgBattlefieldVoicePathsV1): string[] => {
      const values = row.voice?.[event];
      return Array.isArray(values) ? values.filter((value: unknown): value is string => (
        typeof value === "string" && audio.test(value))).slice(0, 6) : [];
    };
    entries.push([key, { kind: row.kind, game: row.game, match: row.match,
      identityPath: hasPortrait ? row.identityPath : null, portraitPath: hasPortrait ? row.portraitPath : null,
      animated: hasPortrait && row.animated,
      portraitDerivation: releaseGamePortraitDerivations.includes(row.portraitDerivation) ? row.portraitDerivation : null,
      effect: releaseGameEffectKinds.includes(row.effect?.kind)
        && typeof row.effect?.path === "string" && audio.test(row.effect.path)
        ? { kind: row.effect.kind, path: row.effect.path } : null,
      selectedAudioSource: typeof row.selectedAudioSource === "string" && row.selectedAudioSource.length <= 120
        ? row.selectedAudioSource : null,
      visualKind: row.visualKind === "unit_sprite" ? "unit_sprite" : "portrait",
      voice: { selected: paths("selected"), confirm: paths("confirm"),
        damaged: paths("damaged"), destroyed: paths("destroyed") } }]);
  }
  return Object.fromEntries(entries);
}

type ReleaseUnitMediaV1 = {
  units: Record<string, ReleaseMedia>;
  gameMedia: Record<string, ReleaseGameUnitMediaV1>;
};

export async function readStarcraftTmgReleaseUnitMediaV1(
  releaseId: string,
  datasetHash: string,
  signal: AbortSignal,
): Promise<ReleaseUnitMediaV1> {
  const empty = { units: {}, gameMedia: {} };
  const url = mediaUri("/starcraft-tmg-level3/media/v1/release-units");
  if (!url) return empty;
  const request = new URL(url);
  request.searchParams.set("releaseId", releaseId);
  request.searchParams.set("datasetHash", datasetHash);
  const response = await fetch(request.href, { signal, credentials: "omit" });
  if (!response.ok) return empty;
  const data = await response.json();
  if (data?.releaseId !== releaseId || data.datasetHash !== datasetHash
    || !data.units || typeof data.units !== "object" || Array.isArray(data.units)) return empty;
  const entries: [string, ReleaseMedia][] = [];
  for (const [recordKey, value] of Object.entries(data.units)) {
    if (!/^army_units:[a-z0-9_]+$/u.test(recordKey) || !value || typeof value !== "object") continue;
    const row = value as Partial<{status: string; path: string; byteHash: string}>;
    if (row.status === "source_unavailable") {
      entries.push([recordKey, { status: "source_unavailable" }]);
    } else if (row.status === "reviewed_product_photo" && typeof row.path === "string" && typeof row.byteHash === "string"
      && /^\/starcraft-tmg-level3\/media\/v1\/[a-z0-9_-]+-[a-f0-9]{64}\.png$/u.test(row.path)
      && /^[a-f0-9]{64}$/u.test(row.byteHash) && row.path.endsWith(`-${row.byteHash}.png`)) {
      entries.push([recordKey, { status: "reviewed_product_photo", path: row.path, byteHash: row.byteHash }]);
    }
  }
  return { units: Object.fromEntries(entries),
    gameMedia: releaseChannel() === "public" ? {} : readReleaseGameMedia(data.gameMedia) };
}

function resolvedVoicePaths(
  voice: StarcraftTmgBattlefieldVoicePathsV1 | null,
): StarcraftTmgBattlefieldVoicePathsV1 | null {
  if (!voice) return null;
  const resolved = Object.fromEntries(Object.entries(voice).map(([intent, paths]) => [
    intent,
    (paths as readonly string[]).map(mediaUri)
      .filter((value: string | null): value is string => Boolean(value)),
  ])) as unknown as StarcraftTmgBattlefieldVoicePathsV1;
  return Object.values(resolved).some((paths) => paths.length > 0) ? resolved : null;
}

export function starcraftTmgBattlefieldUnitMediaAssetsV1(unitId: unknown, game?: ReleaseGameUnitMediaV1): {
  unitKey: string;
  neutralPortrait: PortraitSource;
  activePortrait: PortraitSource;
  portraitAnimated: boolean;
  portraitPresentation: Readonly<StarcraftTmgBattlefieldPortraitPresentationV1> | null;
  identityPortrait: PortraitSource | null;
  unitCard: PortraitSource | null;
  sharedCommunication: boolean;
  communicationChannel: string | null;
  voiceChannel: string | null;
  voice: StarcraftTmgBattlefieldVoicePathsV1 | null;
  releaseChannel: StarcraftTmgBattlefieldMediaReleaseChannelV1;
  gameCounterpart?: boolean;
} | null {
  const selectedChannel = releaseChannel();
  const unitKey = String(unitId).replace(/^army_units:/u, "");
  // The normal tabletop can render the authorised Raven portrait offline.
  if (unitKey === "raven" && selectedChannel !== "public") {
    const media = resolveStarcraftTmgBattlefieldUnitMediaV1(unitId, {releaseChannel:selectedChannel})!;
    const clip = require("../../../../assets/client/battlefield/wave3/comms/raven.webp");
    return {unitKey, identityPortrait:require("../../../../assets/client/battlefield/wave3/units/raven.webp"),
      neutralPortrait:clip, activePortrait:clip, unitCard:require("../../../../assets/client/battlefield/wave3/units/raven-card.webp"),
      portraitAnimated:true, portraitPresentation:media.portraitPresentation, sharedCommunication:false,
      communicationChannel:media.communicationChannel, voiceChannel:media.voiceChannel,
      voice:resolvedVoicePaths(game?.voice ?? null) ?? resolvedVoicePaths(media.voice), releaseChannel:selectedChannel};
  }
  if (game?.identityPath && game.portraitPath && selectedChannel !== "public") {
    const identity = mediaUri(game.identityPath);
    const portrait = mediaUri(game.portraitPath);
    if (identity && portrait) {
      const unitKey = String(unitId).replace(/^army_units:/u, "");
      const voice = resolvedVoicePaths(game.voice);
      return {
        unitKey, identityPortrait: { uri: identity }, neutralPortrait: { uri: identity },
        activePortrait: { uri: portrait }, portraitAnimated: game.animated,
        unitCard: null, sharedCommunication: false, communicationChannel: unitKey,
        voiceChannel: voice ? unitKey : null, voice, releaseChannel: selectedChannel,
        gameCounterpart: game.match === "game_variant",
        portraitPresentation: { kind: game.kind, accent: "#67e8f9", position: "center",
          source: game.portraitDerivation ? "tabletop_motion" : game.animated ? "game_clip" : "game_still" },
      };
    }
  }
  const media = resolveStarcraftTmgBattlefieldUnitMediaV1(unitId, {
    releaseChannel: selectedChannel,
  });
  if (!media) return null;
  const fallback = PUBLIC_PORTRAITS[media.unitKey];

  // Keep the bundled portrait available when original game media cannot be loaded.
  const originalNeutral = selectedChannel !== "public"
    ? mediaUri(media.neutralPortraitPath)
    : null;
  const originalActive = selectedChannel !== "public"
    ? mediaUri(media.activePortraitPath)
    : null;
  if ((!originalNeutral || !originalActive) && !fallback) return null;
  const identity = media.identityPortraitPath && mediaUri(media.identityPortraitPath);
  const card = media.unitCardPath && mediaUri(media.unitCardPath);
  return {
    unitKey: media.unitKey,
    identityPortrait: identity ? { uri: identity } : null,
    unitCard: card ? { uri: card } : null,
    sharedCommunication: Boolean(originalActive && media.sharedCommunication),
    communicationChannel: media.communicationChannel,
    voiceChannel: media.voiceChannel,
    neutralPortrait: originalNeutral ? { uri: originalNeutral } : fallback.neutral,
    activePortrait: originalActive ? { uri: originalActive } : fallback.active,
    portraitAnimated: Boolean(originalActive && media.portraitAnimated),
    portraitPresentation: originalActive ? media.portraitPresentation : null,
    voice: selectedChannel !== "public"
      ? resolvedVoicePaths(media.voice)
      : null,
    releaseChannel: originalActive ? selectedChannel : "public",
  };
}

export function starcraftTmgReleaseUnitVoiceV1(game: ReleaseGameUnitMediaV1 | undefined) {
  return game && releaseChannel() !== "public" ? resolvedVoicePaths(game.voice) : null;
}

const BATTLEFIELD_MAP_OVERLAY_SOURCES: Record<string, number> = {
  "/assets/client/battlefield/maps/starcraft-2/daybreak-industrial-ramp-sprite-v1.png":
    require("../../../../assets/client/battlefield/maps/starcraft-2/daybreak-industrial-ramp-sprite-v1.png") as number,
};

export function starcraftTmgBattlefieldMapOverlaySourceV1(
  assetPath: string,
): MapSource | null {
  return BATTLEFIELD_MAP_OVERLAY_SOURCES[assetPath]
    || STARCRAFT_TMG_BATTLEFIELD_MAP_OPTIONS.find(entry => entry.path === assetPath)?.source
    || null;
}

export function randomStarcraftTmgPresentationMediaEntryV1(
  values: readonly string[],
): string | null {
  // This RNG is quarantined to optional presentation media. It never enters a
  // proposal, receipt, state hash, replay, rules decision, or training record.
  return values.length > 0
    ? values[Math.floor(Math.random() * values.length)]
    : null;
}
