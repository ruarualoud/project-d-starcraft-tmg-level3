import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import { AppState, Platform } from "react-native";
import * as Linking from "expo-linking";
import NetInfo from "@react-native-community/netinfo";
import { createStarcraftTmgHostedPhysicalClientV1, createStarcraftTmgProductRoomKeyClientV1, createStarcraftTmgLearningProductClientV1 } from '../../../../packages/client-domain/client-domain-v1.mjs';

import {
  createStarcraftTmgExpoClientRuntime,
  projectStarcraftTmgExpoConnection,
  type StarcraftTmgClientIntent,
  type StarcraftTmgClientResult,
  type StarcraftTmgClientView,
  type StarcraftTmgExpoClientRuntime,
  type StarcraftTmgExpoConnection,
  type StarcraftTmgSecureProviderIntent,
  type StarcraftTmgSecureProviderResult,
  type StarcraftTmgSecureProviderView,
} from "./client-domain-mount-runtime.mjs";
import {
  createHttpStarcraftTmgCompanionProductTransportV1,
  createStarcraftTmgCompanionProductClientV1,
} from "../../../../packages/client-domain/client-domain-v1.mjs";
import {
  isStarcraftTmgRoomAccessCandidate,
  normalizeStarcraftTmgTrustedHttpsOrigin,
  parseStarcraftTmgRoomAccessUrl,
  scrubStarcraftTmgSensitiveWebUrl,
  StarcraftTmgRoomAccessError,
  type StarcraftTmgRoomAccessKind,
} from "./room-access-v1.mjs";

interface BindRoomInput {
  roomId: string;
  locale?: string;
}

type RoomAccessIngressStatus =
  | "idle"
  | "capturing"
  | "public_observer"
  | "bound"
  | "rejected";

interface RoomAccessIngressView {
  status: RoomAccessIngressStatus;
  roomId: string | null;
  accessKind: StarcraftTmgRoomAccessKind | null;
  ignoredClaims: ReadonlyArray<{ location: "query" | "fragment"; key: string }>;
  errorCode: string | null;
  duplicateIgnored: boolean;
  credentialPersisted: false;
}

interface RoomAccessIngressResult {
  ok: boolean;
  outcome?: string;
  roomId?: string;
  accessKind?: StarcraftTmgRoomAccessKind | null;
  rejection?: { code: string };
}

interface InitialRoomUrlView {
  checked: boolean;
  errorCode: string | null;
}

interface CompanionProductResult {
  ok: boolean;
  reason?: string;
  details?: unknown;
  [key: string]: unknown;
}

/**
 * Stateless companion product facade (Ticket 26 / Slice 266c, extended in
 * Slice 266d). Every method re-derives the bound room/seat inside the Client
 * Domain at call time; the seat token never reaches this interface, the UI,
 * or any storage.
 */
interface StarcraftTmgCompanionProductClient {
  schemaVersion: string;
  status(): Promise<CompanionProductResult>;
  catalogue(): Promise<CompanionProductResult>;
  openOrResume(input?: {
    packageIds?: ReadonlyArray<string>;
    versions?: ReadonlyArray<string | null> | Readonly<Record<string,string>>;
    eraIds?: ReadonlyArray<string | null> | Readonly<Record<string,string>>;
    forceNew?: boolean;
    copyStandardCardsFromConversationId?: string;
    greetingIndices?: Readonly<Record<string,number>>;
  }): Promise<CompanionProductResult>;
  readActive(): Promise<CompanionProductResult>;
  read(input?: { conversationId?: string }): Promise<CompanionProductResult>;
  send(input: {
    conversationId?: string;
    content?: string;
    mentions?: ReadonlyArray<string>;
  }): Promise<CompanionProductResult>;
  continue(input?: { conversationId?: string }): Promise<CompanionProductResult>;
  checkpoint(input?: {
    conversationId?: string;
    label?: string;
  }): Promise<CompanionProductResult>;
  resume(input?: {
    conversationId?: string;
    checkpointId?: string;
  }): Promise<CompanionProductResult>;
  close(input?: { conversationId?: string }): Promise<CompanionProductResult>;
  // ── Slice 266d: Tavern-equivalent companion contracts ──
  readPersona(): Promise<CompanionProductResult>;
  putPersona(input: {
    displayName?: string;
    description?: string;
    note?: string;
  }): Promise<CompanionProductResult>;
  rollbackPersona(input: { version?: number; note?: string }): Promise<CompanionProductResult>;
  readWorldbook(input?: { conversationId?: string }): Promise<CompanionProductResult>;
  registerWorldbookEntry(input: {
    conversationId?: string;
    entry?: unknown;
  }): Promise<CompanionProductResult>;
  exportWorldbook(input?: { conversationId?: string }): Promise<CompanionProductResult>;
  importWorldbook(input: {
    conversationId?: string;
    entries?: ReadonlyArray<unknown>;
  }): Promise<CompanionProductResult>;
  readMemory(input?: { conversationId?: string }): Promise<CompanionProductResult>;
  writeSummary(input: {
    conversationId?: string;
    content?: string;
    coversTranscriptThrough?: number;
    note?: string;
  }): Promise<CompanionProductResult>;
  rollbackSummary(input: {
    conversationId?: string;
    summaryVersion?: number;
    note?: string;
  }): Promise<CompanionProductResult>;
  addEpisodicFact(input: {
    conversationId?: string;
    content?: string;
    factType?: string;
  }): Promise<CompanionProductResult>;
  applyRelationshipEvent(input: {
    conversationId?: string;
    eventType?: string;
    deltas?: ReadonlyArray<unknown>;
    note?: string;
  }): Promise<CompanionProductResult>;
  listBranches(input?: { conversationId?: string }): Promise<CompanionProductResult>;
  openBranch(input: {
    conversationId?: string;
    kind?: string;
    baseTurnSequence?: number;
    note?: string;
  }): Promise<CompanionProductResult>;
  rerollBranch(input: {
    conversationId?: string;
    branchId?: string;
  }): Promise<CompanionProductResult>;
  submitBranchEdit(input: {
    conversationId?: string;
    branchId?: string;
    content?: string;
  }): Promise<CompanionProductResult>;
  acceptBranch(input: {
    conversationId?: string;
    branchId?: string;
    entryId?: string;
  }): Promise<CompanionProductResult>;
  discardBranch(input: {
    conversationId?: string;
    branchId?: string;
  }): Promise<CompanionProductResult>;
  readAuthorsNote(input?: { conversationId?: string }): Promise<CompanionProductResult>;
  putAuthorsNote(input: {
    conversationId?: string;
    note?: string;
    depth?: number;
    frequency?: number;
  }): Promise<CompanionProductResult>;
  exportConversation(input?: { conversationId?: string }): Promise<CompanionProductResult>;
  restoreConversation(input: { export?: unknown }): Promise<CompanionProductResult>;
  exportPackage(input?: { packageId?: string }): Promise<CompanionProductResult>;
  exportStandardCard(input?: {conversationId?:string;packageId?:string;format?:'json'|'png'}):Promise<CompanionProductResult>;
  importStandardCard(input:{conversationId?:string;packageId?:string;card?:unknown;pngBase64?:string}):Promise<CompanionProductResult>;
  exportStandardBook(input?:{conversationId?:string;packageId?:string}):Promise<CompanionProductResult>;
  importStandardBook(input:{conversationId?:string;packageId?:string;book?:unknown}):Promise<CompanionProductResult>;
  importPackage(input: { contract?: unknown }): Promise<CompanionProductResult>;
  promotePackage(input: { packageId?: string }): Promise<CompanionProductResult>;
  readPackagePromotions(): Promise<CompanionProductResult>;
  readAuditExport(): Promise<CompanionProductResult>;
  verifyAudit(): Promise<CompanionProductResult>;
  buildReplayCandidate(input?: { sessionRef?: unknown }): Promise<CompanionProductResult>;
  readPermissionSurfaces(): Promise<CompanionProductResult>;
  readonly trainingTruth: false;
}

interface Level3ClientDomainContextValue {
  view: StarcraftTmgClientView;
  connection: StarcraftTmgExpoConnection;
  roomAccess: RoomAccessIngressView;
  initialRoomUrl: InitialRoomUrlView;
  secureProvider: StarcraftTmgSecureProviderView | null;
  companionProduct: StarcraftTmgCompanionProductClient;
  hostedPhysical: { operate(taskId: string, operation: 'delegate' | 'complete' | 'dispute', reason?: string): Promise<any> };
  learningProduct: { request(method: 'GET'|'POST', suffix?: string, body?: unknown): Promise<any> };
  productRoomKey: { read(): Promise<any>; selectProvider(providerType:string):Promise<any>; replace(key: string,options?:{remember?:boolean;providerType?:string}): Promise<any>; revoke(options?:{providerType?:string}): Promise<any> };
  bindRoom(input: BindRoomInput): Promise<StarcraftTmgClientResult>;
  ingestRoomUrl(url: string): Promise<RoomAccessIngressResult>;
  dispatch(intent: StarcraftTmgClientIntent): Promise<StarcraftTmgClientResult>;
  dispatchProvider(
    intent: StarcraftTmgSecureProviderIntent,
  ): Promise<StarcraftTmgSecureProviderResult>;
  refresh(): Promise<StarcraftTmgClientResult>;
}

const Level3ClientDomainContext =
  createContext<Level3ClientDomainContextValue | null>(null);

const readUnmountedSecureProvider = () => null;
const subscribeUnmountedSecureProvider = () => () => {};

function browserLanguage() {
  if (Platform.OS !== "web") return "en";
  return globalThis.navigator?.language || "en";
}

function roomLinkEnvironment(): "development" | "production" {
  const localWebAcceptance = Platform.OS === "web"
    && process.env.EXPO_PUBLIC_STARCRAFT_TMG_LOCAL_WEB_EXPORT === "1";
  return process.env.NODE_ENV === "production" && !localWebAcceptance
    ? "production" : "development";
}

function configuredTrustedRoomLinkOrigin() {
  const configured = process.env.EXPO_PUBLIC_STARCRAFT_TMG_WEB_ORIGIN;
  if (!configured) return null;
  try {
    return normalizeStarcraftTmgTrustedHttpsOrigin(configured);
  } catch {
    return null;
  }
}

function trustedRoomLinkOrigins() {
  const origins = new Set<string>();
  if (roomLinkEnvironment() === "development"
    && Platform.OS === "web"
    && globalThis.window?.location?.origin) {
    origins.add(globalThis.window.location.origin);
  }
  const configured = configuredTrustedRoomLinkOrigin();
  if (configured) origins.add(configured);
  return origins;
}

function scrubCurrentWebLocation(rawUrl: string, preferredPath?: string | null) {
  if (Platform.OS !== "web" || !globalThis.window?.history) return;
  try {
    const incoming = new URL(rawUrl);
    if (incoming.origin !== globalThis.window.location.origin) return;
    const replacement = preferredPath || scrubStarcraftTmgSensitiveWebUrl(rawUrl);
    if (replacement) {
      globalThis.window.history.replaceState(
        globalThis.window.history.state,
        "",
        replacement,
      );
    }
  } catch {
    // A malformed URL cannot be made current by the browser router.
  }
}

const INITIAL_ROOM_ACCESS: RoomAccessIngressView = Object.freeze({
  status: "idle",
  roomId: null,
  accessKind: null,
  ignoredClaims: Object.freeze([]),
  errorCode: null,
  duplicateIgnored: false,
  credentialPersisted: false,
});

const BROWSER_SEAT_TAB_KEY = "sc-active-room-tab";

function readBrowserRoomTab(): { roomId: string; tabId: string } | null {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(BROWSER_SEAT_TAB_KEY) || "null");
    if (/^product-[a-z0-9-]{1,120}$/u.test(saved?.roomId)
      && /^[a-f0-9-]{36}$/u.test(saved?.tabId)) return { roomId: saved.roomId, tabId: saved.tabId };
  } catch {
    // Some browser policies disable sessionStorage.
  }
  return null;
}

function browserRoomTabForUrl(rawUrl: string | null) {
  if (Platform.OS !== "web") return null;
  const saved = readBrowserRoomTab();
  if (!saved) return null;
  try {
    const url = new URL(rawUrl || window.location.href);
    if (url.origin !== window.location.origin || url.hash) return null;
    if (/^\/(?:\(tabs\)\/)?match\/?$/u.test(url.pathname)
      || url.pathname === `/room/${saved.roomId}`) return saved;
  } catch {
    // A malformed URL still goes through the normal ingress checks.
  }
  return null;
}

function createProductRuntime(): StarcraftTmgExpoClientRuntime {
  const web = Platform.OS === "web";
  // Network authority is unknown until NetInfo reports. Starting offline is
  // fail-closed; its first connected snapshot triggers lifecycle recovery.
  let nativeOnline = false;
  return createStarcraftTmgExpoClientRuntime({
    platform: web ? "web" : "native",
    asyncStorage: AsyncStorage,
    appState: web ? undefined : AppState,
    documentRef: web ? globalThis.document : undefined,
    windowRef: web ? globalThis.window : undefined,
    navigatorRef: web ? globalThis.navigator : undefined,
    readOnline: web ? undefined : () => nativeOnline,
    subscribeOnline: web ? undefined : (listener: () => void) => (
      NetInfo.addEventListener((network) => {
        nativeOnline = network.isConnected !== false
          && network.isInternetReachable !== false;
        listener();
      })
    ),
    fetchImpl: globalThis.fetch,
    baseUrl: process.env.EXPO_PUBLIC_STARCRAFT_TMG_API_ORIGIN || "",
    // Standard-2000 projections and derived reads can keep the single local
    // authority process busy well beyond the small-room default. The Client
    // Domain still reports uncertain mutations as failures; this larger budget
    // only avoids aborting a valid request while authority is computing.
    timeoutMs: 120_000,
    // Full receipt-tail Replay is deliberately stronger and slower than a
    // projection read. It gets its own budget; ordinary operations retain the
    // transport adapter's short fail-fast timeout.
    replayTimeoutMs: 120_000,
    enableCharacterPresentation: true,
    enableSourceLocalization: true,
    // Slice 150 proves the Web session. Native cookie/auth persistence and
    // device lifecycle acceptance remain intentionally deferred.
    enableRoleAgentSession: web,
    enableSecureProviderSession: web,
    allowHeadlessFallback: true,
    startLifecycleDetached: true,
  });
}

export function Level3ClientDomainProvider({ children }: PropsWithChildren) {
  const runtimeRef = useRef<StarcraftTmgExpoClientRuntime | null>(null);
  if (!runtimeRef.current) runtimeRef.current = createProductRuntime();

  const runtime = runtimeRef.current;
  useEffect(() => {
    runtime.setLifecycleAttached(true);
    return () => runtime.setLifecycleAttached(false);
  }, [runtime]);
  const clientDomain = runtime.clientDomain;
  const secureProviderSession = runtime.secureProviderSession;
  const browserSeat = runtime.browserSeat;
  const companionProductRef = useRef<StarcraftTmgCompanionProductClient | null>(
    null,
  );
  if (!companionProductRef.current) {
    companionProductRef.current = createStarcraftTmgCompanionProductClientV1({
      clientDomain,
      transport: createHttpStarcraftTmgCompanionProductTransportV1({
        baseUrl: process.env.EXPO_PUBLIC_STARCRAFT_TMG_API_ORIGIN || "",
        fetchImpl: globalThis.fetch,
        timeoutMs: 120_000,
      }),
    });
  }
  const companionProduct = companionProductRef.current;
  const hostedPhysical = useMemo(() => createStarcraftTmgHostedPhysicalClientV1({
    clientDomain, baseUrl: process.env.EXPO_PUBLIC_STARCRAFT_TMG_API_ORIGIN || '',
  }), [clientDomain]);
  const learningProduct = useMemo(() => createStarcraftTmgLearningProductClientV1({
    clientDomain, baseUrl: process.env.EXPO_PUBLIC_STARCRAFT_TMG_API_ORIGIN || '',
  }), [clientDomain]);
  const productRoomKey = useMemo(() => createStarcraftTmgProductRoomKeyClientV1({
    clientDomain, baseUrl: process.env.EXPO_PUBLIC_STARCRAFT_TMG_API_ORIGIN || '',
  }), [clientDomain]);
  const [roomAccess, setRoomAccess] =
    useState<RoomAccessIngressView>(INITIAL_ROOM_ACCESS);
  const [initialRoomUrl, setInitialRoomUrl] = useState<InitialRoomUrlView>({
    checked: false,
    errorCode: null,
  });
  const seenUrlFingerprintsRef = useRef(new Set<string>());
  const ingressQueueRef = useRef<Promise<RoomAccessIngressResult>>(
    Promise.resolve({ ok: true, outcome: "room_access_idle" }),
  );
  // RNLinking.web resolves getInitialURL() asynchronously from the *current*
  // location. Expo Router may normalize that location before the promise
  // settles, including moving search text behind an access fragment. Capture
  // the original browser URL synchronously, then clear the ref when consumed.
  const initialWebRoomUrlRef = useRef<string | null | undefined>(undefined);
  if (initialWebRoomUrlRef.current === undefined) {
    if (Platform.OS === "web") {
      const webWindow = globalThis.window as typeof globalThis.window & {
        __PROJECT_D_INITIAL_ROOM_URL__?: unknown;
      };
      const captured = webWindow?.__PROJECT_D_INITIAL_ROOM_URL__;
      try {
        delete webWindow.__PROJECT_D_INITIAL_ROOM_URL__;
      } catch {
        webWindow.__PROJECT_D_INITIAL_ROOM_URL__ = undefined;
      }
      initialWebRoomUrlRef.current = typeof captured === "string"
        ? captured
        : webWindow?.location?.href || null;
    } else {
      initialWebRoomUrlRef.current = null;
    }
  }
  const view = useSyncExternalStore(
    clientDomain.subscribe,
    clientDomain.read,
    clientDomain.read,
  );
  const connection = useMemo(
    () => projectStarcraftTmgExpoConnection(view),
    [view],
  );

  useEffect(() => {
    const roomId = view.locator?.roomId;
    const publicAuthoredObserver = view.roomProjection?.viewer?.roleMode === 'public_observer'
      && roomId?.startsWith('authored-');
    if ((!roomId?.startsWith('product-') && !publicAuthoredObserver)
      || !connection.online || !connection.visible) return;
    const revisionPath = publicAuthoredObserver
      ? `/starcraft-tmg-level3/observer/v1/rooms/${encodeURIComponent(roomId!)}/presentation`
      : `/starcraft-tmg-level3/product/v1/rooms/${encodeURIComponent(roomId!)}/revision`;
    const canProbe = (phase: string) => ['ready', 'offline_read_only', 'unavailable'].includes(phase);
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let controller: AbortController | null = null;
    const poll = async () => {
      try {
        const current = clientDomain.read();
        if (!canProbe(current.phase) || current.locator?.roomId !== roomId) return;
        controller = new AbortController();
        const timeout = setTimeout(() => controller?.abort(), 15_000);
        let version;
        try {
          const response = await fetch(`${process.env.EXPO_PUBLIC_STARCRAFT_TMG_API_ORIGIN || ''}${revisionPath}`,
            { signal: controller.signal, headers: { accept: 'application/json' } });
          if (!response.ok) return;
          version = await response.json();
        } finally { clearTimeout(timeout); }
        const latest = clientDomain.read();
        if (!stopped && version.ok === true && version.roomId === roomId
          && Number.isSafeInteger(version.stateRevision)
          && canProbe(latest.phase) && latest.locator?.roomId === roomId
          && latest.roomProjection?.viewer?.seatKey === current.roomProjection?.viewer?.seatKey
          && (latest.phase !== 'ready'
            || version.stateRevision > (latest.roomProjection?.room?.stateRevision ?? -1))) {
          await clientDomain.dispatch({ type: 'refresh' });
        }
      } catch {
        // A failed version probe does not replace the last verified board or
        // submit/retry an action. The next foreground probe can recover it.
      } finally {
        controller = null;
        if (!stopped) timer = setTimeout(() => void poll(), 5_000);
      }
    };
    void poll();
    return () => { stopped = true; clearTimeout(timer); controller?.abort(); };
  }, [clientDomain, view.locator?.roomId, view.roomProjection?.viewer?.roleMode, connection.online, connection.visible]);

  const bindRoom = useCallback(
    async ({ roomId, locale }: BindRoomInput) => {
      setRoomAccess({
        status: "capturing",
        roomId,
        accessKind: null,
        ignoredClaims: [],
        errorCode: null,
        duplicateIgnored: false,
        credentialPersisted: false,
      });
      const result = await clientDomain.bootstrap({
        route: { roomId },
        principal: {},
        surface: runtime.surface,
        locale: locale || browserLanguage(),
      });
      setRoomAccess({
        status: result.ok ? "public_observer" : "rejected",
        roomId,
        accessKind: null,
        ignoredClaims: [],
        errorCode: result.rejection?.code || null,
        duplicateIgnored: false,
        credentialPersisted: false,
      });
      return result;
    },
    [clientDomain, runtime.surface],
  );

  const ingestRoomUrl = useCallback(
    (rawUrl: string): Promise<RoomAccessIngressResult> => {
      const perform = async (): Promise<RoomAccessIngressResult> => {
        let parsed;
        try {
          parsed = parseStarcraftTmgRoomAccessUrl(rawUrl, {
            trustedOrigins: trustedRoomLinkOrigins(),
            environment: roomLinkEnvironment(),
          });
          // The capability is now in process memory. Remove the fragment and
          // all authority-looking query claims before any awaited operation.
          scrubCurrentWebLocation(rawUrl, parsed.scrubbedWebPath);
        } catch (error) {
          scrubCurrentWebLocation(rawUrl);
          const code = error instanceof StarcraftTmgRoomAccessError
            ? error.code
            : "ROOM_URL_INVALID";
          setRoomAccess({
            status: "rejected",
            roomId: null,
            accessKind: null,
            ignoredClaims: [],
            errorCode: code,
            duplicateIgnored: false,
            credentialPersisted: false,
          });
          return { ok: false, rejection: { code } };
        }

        if (seenUrlFingerprintsRef.current.has(parsed.accessFingerprint)) {
          setRoomAccess((current) => ({ ...current, duplicateIgnored: true }));
          return {
            ok: true,
            outcome: "duplicate_room_url_ignored",
            roomId: parsed.locator.roomId,
            accessKind: parsed.access?.kind || null,
          };
        }
        if (seenUrlFingerprintsRef.current.size >= 64) {
          const oldest = seenUrlFingerprintsRef.current.values().next().value;
          if (oldest) seenUrlFingerprintsRef.current.delete(oldest);
        }
        seenUrlFingerprintsRef.current.add(parsed.accessFingerprint);
        const ignoredClaims = parsed.ignoredClaims.map(({ location, key }) => ({
          location,
          key,
        }));
        const currentView = clientDomain.read();
        const currentSeatBound = Boolean(currentView.roomProjection?.viewer?.seatKey);
        if (!parsed.access && currentSeatBound) {
          const sameRoom = currentView.locator?.roomId === parsed.locator.roomId;
          if (sameRoom) {
            setRoomAccess({
              status: "bound",
              roomId: currentView.locator?.roomId || null,
              accessKind: null,
              ignoredClaims,
              errorCode: null,
              duplicateIgnored: false,
              credentialPersisted: false,
            });
            return {
              ok: true,
              outcome: "existing_seat_room_navigation_only",
              roomId: parsed.locator.roomId,
              accessKind: null,
            };
          }
          const errorCode = "PUBLIC_LINK_CANNOT_REPLACE_SEAT_SESSION";
          setRoomAccess({
            status: "rejected",
            roomId: currentView.locator?.roomId || null,
            accessKind: null,
            ignoredClaims,
            errorCode,
            duplicateIgnored: false,
            credentialPersisted: false,
          });
          return { ok: false, rejection: { code: errorCode } };
        }
        setRoomAccess({
          status: "capturing",
          roomId: parsed.locator.roomId,
          accessKind: parsed.access?.kind || null,
          ignoredClaims,
          errorCode: null,
          duplicateIgnored: false,
          credentialPersisted: false,
        });

        const principal: Record<string, never> | {
          access: { kind: StarcraftTmgRoomAccessKind; token: string };
        } = parsed.access
          ? { access: { kind: parsed.access.kind, token: parsed.access.token } }
          : {};
        const result = await clientDomain.bootstrap({
          route: parsed.locator,
          principal,
          surface: runtime.surface,
          locale: browserLanguage(),
        });
        if (browserSeat && result.ok && parsed.access && Platform.OS === "web"
          && parsed.locator.roomId.startsWith("product-") && clientDomain.read().roomProjection?.viewer?.seatKey) {
          try {
            const tabId = window.crypto.randomUUID();
            const saved = await browserSeat.remember(parsed.locator.roomId, tabId);
            if (saved?.ok) window.sessionStorage.setItem(BROWSER_SEAT_TAB_KEY,
              JSON.stringify({ roomId: parsed.locator.roomId, tabId }));
          } catch {
            // An active seat still works when the browser denies persistence.
          }
        }
        if (!result.ok) {
          // Keep a fingerprint only for in-flight and completed ingestion.
          // A transient failure must not trap a still-unconsumed capability.
          seenUrlFingerprintsRef.current.delete(parsed.accessFingerprint);
        }
        const status = result.ok
          ? (parsed.access ? "bound" : "public_observer")
          : "rejected";
        setRoomAccess({
          status,
          roomId: parsed.locator.roomId,
          accessKind: parsed.access?.kind || null,
          ignoredClaims,
          errorCode: result.rejection?.code || null,
          duplicateIgnored: false,
          credentialPersisted: false,
        });
        return {
          ok: result.ok,
          outcome: result.outcome,
          roomId: parsed.locator.roomId,
          accessKind: parsed.access?.kind || null,
          ...(result.rejection
            ? { rejection: { code: result.rejection.code } }
            : {}),
        };
      };
      const queued = ingressQueueRef.current.then(perform, perform);
      ingressQueueRef.current = queued;
      return queued;
    },
    [browserSeat, clientDomain, runtime.surface],
  );

  useEffect(() => {
    let active = true;
    let restoreTimer: ReturnType<typeof setTimeout> | undefined;
    const acceptIfRoomUrl = (url: string | null) => {
      if (active && url && isStarcraftTmgRoomAccessCandidate(url)) {
        void ingestRoomUrl(url);
      }
    };
    const settleInitialUrl = (url: string | null) => {
      if (!active) return;
      const saved = browserSeat ? browserRoomTabForUrl(url) : null;
      if (!saved && url && isStarcraftTmgRoomAccessCandidate(url)) {
        void ingestRoomUrl(url).then((result) => {
          if (!active) return;
          setInitialRoomUrl({
            checked: true,
            errorCode: result.rejection?.code || null,
          });
        }).catch(() => {
          if (!active) return;
          const errorCode = "LINKING_INITIAL_URL_INGEST_FAILED";
          setInitialRoomUrl({ checked: true, errorCode });
          setRoomAccess({
            status: "rejected",
            roomId: null,
            accessKind: null,
            ignoredClaims: [],
            errorCode,
            duplicateIgnored: false,
            credentialPersisted: false,
          });
        });
        return;
      }
      if (saved && browserSeat) {
        setRoomAccess({ ...INITIAL_ROOM_ACCESS, status: "capturing", roomId: saved.roomId });
        const isCurrent = () => active && seenUrlFingerprintsRef.current.size === 0;
        const restore = async () => {
          if (!isCurrent()) return;
          const outcome = await browserSeat.resume(saved.roomId, saved.tabId, runtime.surface, browserLanguage(), isCurrent);
          if (!isCurrent()) return;
          if (outcome.retry) {
            restoreTimer = setTimeout(() => void restore(), 5_000);
            return;
          }
          const accepted = outcome.result?.ok === true;
          const current = clientDomain.read();
          if (!accepted && (!current.locator?.roomId || current.phase === "authentication_required")) {
            try { window.sessionStorage.removeItem(BROWSER_SEAT_TAB_KEY); } catch {}
          }
          setRoomAccess({
            ...INITIAL_ROOM_ACCESS,
            status: accepted ? "bound" : "rejected",
            roomId: saved.roomId,
            errorCode: accepted ? null : outcome.result?.rejection?.code ?? "WEB_SEAT_SESSION_UNAVAILABLE",
          });
          setInitialRoomUrl({ checked: true, errorCode: null });
        };
        void restore();
        return;
      }
      setInitialRoomUrl({ checked: true, errorCode: null });
    };
    const rejectInitialUrl = () => {
      if (!active) return;
      const errorCode = "LINKING_INITIAL_URL_UNAVAILABLE";
      setInitialRoomUrl({ checked: true, errorCode });
      setRoomAccess({
        status: "rejected",
        roomId: null,
        accessKind: null,
        ignoredClaims: [],
        errorCode,
        duplicateIgnored: false,
        credentialPersisted: false,
      });
    };
    if (Platform.OS === "web") {
      const captured = initialWebRoomUrlRef.current;
      initialWebRoomUrlRef.current = null;
      settleInitialUrl(captured || null);
    } else {
      void Linking.getInitialURL().then(settleInitialUrl).catch(rejectInitialUrl);
    }
    const subscription = Linking.addEventListener("url", ({ url }) => {
      acceptIfRoomUrl(url);
    });
    return () => {
      active = false;
      if (restoreTimer) clearTimeout(restoreTimer);
      subscription.remove();
    };
  }, [browserSeat, clientDomain, ingestRoomUrl, runtime.surface]);
  const dispatch = useCallback(
    (intent: StarcraftTmgClientIntent) => clientDomain.dispatch(intent),
    [clientDomain],
  );
  const secureProvider = useSyncExternalStore<StarcraftTmgSecureProviderView | null>(
    secureProviderSession?.subscribe || subscribeUnmountedSecureProvider,
    secureProviderSession?.read || readUnmountedSecureProvider,
    secureProviderSession?.read || readUnmountedSecureProvider,
  );
  const refresh = useCallback(
    () => clientDomain.dispatch({ type: "refresh" }),
    [clientDomain],
  );
  const dispatchProvider = useCallback(
    (intent: StarcraftTmgSecureProviderIntent) => {
      if (!secureProviderSession) {
        throw new Error("secure Provider session is not mounted");
      }
      return secureProviderSession.dispatch(intent);
    },
    [secureProviderSession],
  );

  const value = useMemo<Level3ClientDomainContextValue>(
    () => ({
      view,
      connection,
      roomAccess,
      initialRoomUrl,
      secureProvider,
      companionProduct,
      hostedPhysical,
      productRoomKey,
      learningProduct,
      bindRoom,
      ingestRoomUrl,
      dispatch,
      dispatchProvider,
      refresh,
    }),
    [
      view,
      connection,
      roomAccess,
      initialRoomUrl,
      secureProvider,
      companionProduct,
      hostedPhysical,
      productRoomKey,
      learningProduct,
      bindRoom,
      ingestRoomUrl,
      dispatch,
      dispatchProvider,
      refresh,
    ],
  );

  return (
    <Level3ClientDomainContext.Provider value={value}>
      {children}
    </Level3ClientDomainContext.Provider>
  );
}

export function useLevel3ClientDomain() {
  const context = useContext(Level3ClientDomainContext);
  if (!context) {
    throw new Error(
      "useLevel3ClientDomain must be used inside Level3ClientDomainProvider",
    );
  }
  return context;
}

export type {
  BindRoomInput,
  CompanionProductResult,
  Level3ClientDomainContextValue,
  RoomAccessIngressResult,
  RoomAccessIngressStatus,
  RoomAccessIngressView,
  InitialRoomUrlView,
  StarcraftTmgClientIntent,
  StarcraftTmgClientView,
  StarcraftTmgCompanionProductClient,
  StarcraftTmgExpoConnection,
  StarcraftTmgSecureProviderIntent,
  StarcraftTmgSecureProviderView,
};
