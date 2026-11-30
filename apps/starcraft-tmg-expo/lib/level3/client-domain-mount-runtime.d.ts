import type { StarcraftTmgCharacterProjection } from "./character-presentation-mount-runtime.mjs";

export interface StarcraftTmgClientView {
  schemaVersion: string;
  clientRevision: number;
  phase: string;
  locator: { roomId: string } | null;
  surface: string | null;
  locale: string | null;
  lifecycle: { schemaVersion: string; online: boolean; visibility: string };
  roomProjection: Record<string, any> | null;
  characterPresentation: StarcraftTmgCharacterProjection | null;
  characterOfflineSnapshot: {
    releaseChannel: "development_internal" | "public";
    fallbackLabel: string | null;
    selectedPersona: {
      title: string;
      timeline: { start: string; end: string };
      [key: string]: any;
    } | null;
    [key: string]: any;
  } | null;
  characterStatus: {
    schemaVersion: "starcraft_tmg_client_character_status_v2";
    status: string;
    rejectionCode: string | null;
    lastSynchronizedAt: string | null;
    readOnly: boolean;
    trainingTruth: false;
  };
  sourceLocalization: {
    schemaVersion: "starcraft_tmg_client_source_localization_projection_v1";
    releaseChannel: "metadata_only_rights_pending";
    source: {
      sourceLockHash: string;
      sourceSnapshotHash: string;
      officialDatasetHash: string;
      roomSourceDependencyContentHash: string;
      roomOfficialDatasetDependencyContentHash: string;
      localizationDatasetHash: string;
      sourceBindingHash: string;
      evidenceCatalogueHash: string;
      dataVersions: {
        unitsVersion: string;
        cardsVersion: string;
        rulesVersion: string;
      };
      capturedAt: string;
    };
    coverage: {
      records: number;
      fields: number;
      quarantinedFaqEntries: number;
    };
    freshness: {
      completeLatestOfficialRulesCorpus: false;
      officialFaqV1IncludedInFrozenLock: false;
      requiresExplicitSourceRefreshAndReview: true;
      [key: string]: unknown;
    };
    rights: { publicReleaseGatePassed: false };
    projectionHash: string;
    productionReady: false;
    trainingTruth: false;
  } | null;
  sourceLocalizationStatus: {
    schemaVersion: "starcraft_tmg_client_source_localization_status_v1";
    status: string;
    rejectionCode: string | null;
    source: string;
    roomBinding: string;
    lastSynchronizedAt: string | null;
    readOnly: true;
    rawContentAvailable: false;
    legacyFallbackUsed: false;
    trainingTruth: false;
  };
  historicalRulesDisplay: {
    schemaVersion: "starcraft_tmg_client_historical_rules_display_v1";
    roomId: string;
    matchBindingHash: string;
    binding: {
      artifactId: string;
      artifactHash: string;
      mediaType: "text/markdown" | "text/plain";
      locale: string;
      rulesVersion: string;
      [key: string]: unknown;
    };
    content: string;
    readOnly: true;
    silentCompatibilityUsed: false;
    mayAffectRules: false;
    trainingTruth: false;
    displayHash: string;
  } | null;
  historicalRulesStatus: {
    schemaVersion: "starcraft_tmg_client_historical_rules_status_v1";
    status: string;
    rejectionCode: string | null;
    artifactHash: string | null;
    readOnly: true;
    silentCompatibilityUsed: false;
    trainingTruth: false;
  };
  legalSpace: Record<string, any> | null;
  battleWorkbench: Record<string, any> | null;
  pendingPreview: Record<string, any> | null;
  lastReceipt: Record<string, any> | null;
  replay: Record<string, any> | null;
  integrity: {
    schemaVersion: "starcraft_tmg_client_replay_integrity_latch_v1";
    replayBlocked: boolean;
    reason: string | null;
    blockedAtStateRevision: number | null;
    recoveryPhase: string;
    trainingTruth: false;
  };
  control: {
    schemaVersion: string;
    status: "unclaimed" | "claimed" | "fenced" | "cleared";
    claimedAt: string | null;
    roomRevision: number | null;
    leaseFence: number | null;
    sessionBindingHash: string | null;
    trainingTruth: false;
  };
  accessReceipt: Record<string, any> | null;
  rejection: { code: string; details?: Record<string, any> } | null;
  recovery: {
    authoritativeOutcomeUncertain: boolean;
    [key: string]: any;
  };
  hostViewHash?: string;
  roleAgentSession?: {
    schemaVersion: string;
    enabled: true;
    agentRevision: number;
    status: string;
    mode: "tutor" | "opponent" | "commentator" | "companion";
    sessionRef: string | null;
    sessionBindingHash: string | null;
    lifecycleState: string | null;
    connectionEpoch: number | null;
    provider: { state?: string; liveProviderClaim?: boolean; [key: string]: unknown } | null;
    budget: Record<string, any> | null;
    currentTurn: Record<string, any> | null;
    messages: ReadonlyArray<{
      id: string;
      author: "human" | "agent";
      text: string;
      visualCue?: string | null;
      occurredAt: string;
    }>;
    decision: Record<string, any> | null;
    pendingConfirmation: Record<string, any> | null;
    trace: Record<string, any> | null;
    rejection: { code: string; details?: Record<string, any> } | null;
    readOnly: boolean;
    requiresExplicitReconnect: boolean;
    capabilities: {
      modes: ReadonlyArray<"tutor" | "opponent" | "commentator" | "companion">;
      intentsByMode: Record<string, ReadonlyArray<string>>;
      [key: string]: unknown;
    };
    projectionHash: string;
    trainingTruth: false;
    [key: string]: any;
  };
  viewHash: string;
  trainingTruth: false;
}

export type StarcraftTmgClientIntent =
  | { type: "refresh" }
  | { type: "load_legal_space" }
  | { type: "load_battle_workbench" }
  | { type: "read_combat_timeline" }
  | { type: "read_model_los"; sourceModelId: string; targetModelId: string }
  | { type: "preview_finite"; actionKey: string }
  | {
      type: "preview_parameterized";
      domainId: string;
      parameters: Record<string, unknown>;
    }
  | { type: "confirm_and_apply_preview"; previewId: string }
  | { type: "claim_control" }
  | { type: "issue_invite" }
  | { type: "issue_recovery" }
  | { type: "read_replay" }
  | { type: "revalidate_authority" }
  | { type: "select_character_persona"; personaWorldbookId: string }
  | { type: "set_character_spoiler_access"; enabled: boolean }
  | { type: "refresh_source_localization" }
  | { type: "read_historical_rules" }
  | {
      type: "open_agent_session";
      mode: "tutor" | "opponent" | "commentator" | "companion";
    }
  | { type: "refresh_agent_session" }
  | {
      type: "send_agent_message";
      intent: "chat" | "explain" | "take_turn" | "commentate" | "reflect";
      message: string;
    }
  | { type: "cancel_agent_turn" }
  | { type: "reconnect_agent_session" }
  | { type: "end_agent_session" }
  | { type: "confirm_agent_preview"; previewId: string };

export interface StarcraftTmgClientResult {
  ok: boolean;
  outcome?: string;
  rejection?: { code: string; details?: Record<string, unknown> };
  credential?: {
    schemaVersion: "starcraft_tmg_client_ephemeral_access_credential_v1";
    kind: "invite" | "recovery";
    token: string;
    ephemeral: true;
    persistenceAllowed: false;
    trainingTruth: false;
  };
  view: StarcraftTmgClientView;
  [key: string]: unknown;
}

export interface StarcraftTmgClientDomain {
  bootstrap(input: {
    route: { roomId: string };
    principal:
      | Record<string, never>
      | { seatToken: string }
      | { access: { kind: "invite" | "recovery"; token: string } };
    surface: "expo_web" | "expo_native";
    locale: string;
  }): Promise<StarcraftTmgClientResult>;
  read(): StarcraftTmgClientView;
  dispatch(intent: StarcraftTmgClientIntent): Promise<StarcraftTmgClientResult>;
  subscribe(listener: (view: StarcraftTmgClientView) => void): () => void;
}

export interface StarcraftTmgExpoConnection {
  schemaVersion: string;
  status: string;
  messageKey: string;
  roomId: string | null;
  stateRevision: number | null;
  online: boolean;
  visible: boolean;
  readOnly: boolean;
  canRequestAuthoritativeIntent: boolean;
  outcomeUncertain: boolean;
  rejectionCode: string | null;
  trainingTruth: false;
}

export interface StarcraftTmgSecureProviderProfile {
  profileRef: { id: string; version: string; hash: string };
  providerId: string;
  model: string;
  maxContextUnits: number;
  maxOutputUnits: number;
  timeoutMs: number;
  trainingTruth: false;
}

export interface StarcraftTmgSecureProviderView {
  schemaVersion: string;
  enabled: true;
  revision: number;
  status: string;
  sessionBound: boolean;
  profiles: ReadonlyArray<StarcraftTmgSecureProviderProfile>;
  attachment: {
    state: string;
    provider: {
      profileRef: { id: string; version: string; hash: string } | null;
      providerId: string;
      requestedModel: string;
    };
    budgetEnvelope: {
      policyHash: string;
      maxTotalUnits: number;
      maxTurns: number;
      maxInputUnitsPerTurn: number;
      maxOutputUnitsPerTurn: number;
      currency: string;
      accountingAuthority: "durable_server_store";
      projectionMeaning: "consent_time_maximum_envelope_not_live_spend";
    };
    consentedAt: string | null;
    ingressExpiresAt: string | null;
    attachmentExpiresAt: string | null;
    attachedAt: string | null;
    detachedAt: string | null;
    detachReason: string | null;
    automaticRetryAllowed: false;
    sensitiveMaterialPersisted: false;
    trainingTruth: false;
  } | null;
  ingress: {
    expiresAt: string;
    mediaType: string;
    minBytes: number;
    maxBytes: number;
    singleUse: true;
  } | null;
  disclosure: {
    noticeVersion: string;
    providerReceivesPromptAndResponseContract: true;
    noAutomaticRetry: true;
    browserPersistence: false;
    applicationInputClearedBeforeNetworkAwait: true;
    mutableRequestBytesZeroed: true;
    serverPersistence: false;
    isolatedWorkerSessionMemory: true;
  };
  rejection: { code: string } | null;
  capabilities: { prepare: boolean; attach: boolean; detach: boolean };
  publicProjectionContainsSensitiveInput: false;
  cachePersisted: false;
  automaticRetryAllowed: false;
  liveProviderCalled: false;
  projectionHash: string;
  trainingTruth: false;
}

export type StarcraftTmgSecureProviderIntent =
  | { type: "load_profiles" }
  | {
      type: "prepare_attachment";
      providerProfileRef: { id: string; version: string; hash: string };
      consentAccepted: true;
    }
  | { type: "attach_secret"; credentialBytes: Uint8Array }
  | { type: "refresh_attachment" }
  | { type: "detach_attachment" };

export interface StarcraftTmgSecureProviderResult {
  ok: boolean;
  rejection?: { code: string };
  view: StarcraftTmgSecureProviderView;
  trainingTruth: false;
}

export interface StarcraftTmgSecureProviderSession {
  read(): StarcraftTmgSecureProviderView;
  dispatch(
    intent: StarcraftTmgSecureProviderIntent,
  ): Promise<StarcraftTmgSecureProviderResult>;
  subscribe(
    listener: (view: StarcraftTmgSecureProviderView) => void,
  ): () => void;
}

export interface StarcraftTmgExpoClientRuntime {
  schemaVersion: string;
  platform: "web" | "native";
  surface: "expo_web" | "expo_native";
  transportConfigured: boolean;
  transportKind: string;
  projectionStoreKind: string;
  sourceProjectionKind: string;
  roleAgentSessionKind: string;
  secureProviderSessionKind: string;
  lifecycleKind: string;
  setLifecycleAttached(attached: boolean): void;
  clientDomain: StarcraftTmgClientDomain;
  browserSeat: {
    remember(roomId: string, tabId: string): Promise<{ ok: boolean } | undefined>;
    resume(roomId: string, tabId: string, surface: "expo_web" | "expo_native", locale: string,
      isCurrent: () => boolean): Promise<{ retry: boolean; result?: StarcraftTmgClientResult }>;
  } | null;
  secureProviderSession: StarcraftTmgSecureProviderSession | null;
  trainingTruth: false;
}

export const STARCRAFT_TMG_EXPO_CLIENT_MOUNT_VERSION: string;

export function projectStarcraftTmgExpoConnection(
  view: StarcraftTmgClientView,
): StarcraftTmgExpoConnection;

export function projectStarcraftTmgExpoMountStatus(input: {
  surface: "expo_web" | "expo_native";
  route?: { roomId?: string };
  lifecycle?: {
    online?: boolean;
    visibility?: "active" | "inactive" | "background";
  };
}): {
  schemaVersion: string;
  surface: "expo_web" | "expo_native";
  routeRequired: boolean;
  clientDomainInterface: readonly [
    "bootstrap",
    "read",
    "dispatch",
    "subscribe",
  ];
  connection: StarcraftTmgExpoConnection;
  authority: {
    clientOwnsRules: false;
    clientOwnsRoomState: false;
    clientCreatesSeatGrant: false;
    projectionCacheIsAuthority: false;
    trainingTruth: false;
  };
  trainingTruth: false;
};

export function createStarcraftTmgExpoClientRuntime(options: {
  platform: "web" | "native";
  asyncStorage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
  };
  appState?: {
    currentState: string;
    addEventListener(type: "change", listener: (state: string) => void): {
      remove(): void;
    };
  };
  documentRef?: Document;
  windowRef?: Window;
  navigatorRef?: Navigator;
  readOnline?: () => boolean;
  subscribeOnline?: (listener: () => void) => (() => void) | undefined;
  fetchImpl?: typeof fetch;
  baseUrl?: string;
  apiPrefix?: string;
  timeoutMs?: number;
  replayTimeoutMs?: number;
  projectionNamespace?: string;
  maxProjectionBytes?: number;
  allowHeadlessFallback?: boolean;
  startLifecycleDetached?: boolean;
  enableCharacterPresentation?: boolean;
  enableSourceLocalization?: boolean;
  enableRoleAgentSession?: boolean;
  enableSecureProviderSession?: boolean;
  agentApiPrefix?: string;
  agentTimeoutMs?: number;
  secureProviderApiPrefix?: string;
  secureProviderTimeoutMs?: number;
  secureProviderTransport?: {
    execute(input: Record<string, unknown>): Promise<Record<string, unknown>>;
  };
  now?: () => string;
  createId?: (prefix: string) => string;
}): StarcraftTmgExpoClientRuntime;
