import { DatabaseSync } from "node:sqlite";
import {
  STARCRAFT_TMG_ROOM_STORE_VERSION,
  assertStarcraftTmgRoomStore,
  cloneRoomStoreValue,
  createStarcraftTmgPrivatePayloadCodec,
} from "./room-store-v1.mjs";

function integer(value, field) {
  const normalized = Number(value);
  if (!Number.isSafeInteger(normalized) || normalized < 0) throw new Error(`${field} must be a non-negative safe integer`);
  return normalized;
}

function counters(aggregate) {
  return {
    roomRevision: integer(aggregate.roomRevision, "aggregate.roomRevision"),
    stateRevision: integer(aggregate.stateRevision, "aggregate.stateRevision"),
    privateJournalSequence: integer(aggregate.privateJournalSequence, "aggregate.privateJournalSequence"),
    publicJournalSequence: integer(aggregate.publicJournalSequence, "aggregate.publicJournalSequence"),
    seatRecoveryRevision: integer(aggregate.seatRecoveryRevision, "aggregate.seatRecoveryRevision"),
  };
}

function parsePublic(value) {
  return JSON.parse(String(value));
}

function freezeOwned(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) freezeOwned(child);
  return Object.freeze(value);
}

export function createSqliteStarcraftTmgRoomStore(options = {}) {
  const filename = String(options.filename || ":memory:");
  const now = typeof options.now === "function" ? options.now : () => new Date().toISOString();
  const codec = options.privatePayloadCodec || createStarcraftTmgPrivatePayloadCodec(options.encryption || {});
  const readOnly = options.readOnly === true;
  const database = options.database || new DatabaseSync(filename, { readOnly });
  database.exec("PRAGMA foreign_keys = ON");
  if (readOnly) database.exec("PRAGMA query_only = ON");
  else database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = FULL;
    CREATE TABLE IF NOT EXISTS sc_rooms (
      room_id TEXT PRIMARY KEY,
      room_revision INTEGER NOT NULL,
      state_revision INTEGER NOT NULL,
      private_sequence INTEGER NOT NULL,
      public_sequence INTEGER NOT NULL,
      recovery_revision INTEGER NOT NULL,
      aggregate_cipher TEXT NOT NULL,
      initial_envelope_cipher TEXT NOT NULL,
      created_at_audit TEXT NOT NULL,
      updated_at_audit TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sc_private_journal (
      room_id TEXT NOT NULL REFERENCES sc_rooms(room_id) ON DELETE RESTRICT,
      sequence INTEGER NOT NULL,
      payload_cipher TEXT NOT NULL,
      PRIMARY KEY (room_id, sequence)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sc_public_journal (
      room_id TEXT NOT NULL REFERENCES sc_rooms(room_id) ON DELETE RESTRICT,
      sequence INTEGER NOT NULL,
      payload_json TEXT NOT NULL,
      PRIMARY KEY (room_id, sequence)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sc_seat_recovery (
      room_id TEXT NOT NULL REFERENCES sc_rooms(room_id) ON DELETE RESTRICT,
      recovery_revision INTEGER NOT NULL,
      seat_key TEXT NOT NULL,
      payload_cipher TEXT NOT NULL,
      PRIMARY KEY (room_id, recovery_revision)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sc_idempotency (
      room_id TEXT NOT NULL REFERENCES sc_rooms(room_id) ON DELETE RESTRICT,
      key_hash TEXT NOT NULL,
      result_cipher TEXT NOT NULL,
      PRIMARY KEY (room_id, key_hash)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sc_checkpoints (
      room_id TEXT NOT NULL REFERENCES sc_rooms(room_id) ON DELETE RESTRICT,
      state_revision INTEGER NOT NULL,
      private_sequence INTEGER NOT NULL,
      checkpoint_cipher TEXT NOT NULL,
      checkpoint_hash TEXT NOT NULL,
      PRIMARY KEY (room_id, state_revision)
    ) STRICT;
  `);

  const selectRoom = database.prepare(`
    SELECT room_id, room_revision, state_revision, private_sequence, public_sequence,
           recovery_revision, aggregate_cipher
      FROM sc_rooms WHERE room_id = ?
  `);
  const selectInitialEnvelope = database.prepare("SELECT initial_envelope_cipher FROM sc_rooms WHERE room_id=?");
  const selectReplayRoom = database.prepare(`
    SELECT room_id, aggregate_cipher, initial_envelope_cipher
      FROM sc_rooms WHERE room_id = ?
  `);
  // Journal cursors only need existence. Do not materialize the encrypted
  // multi-megabyte aggregate and initial envelope for every read-only query.
  const roomExists = database.prepare(
    "SELECT 1 FROM sc_rooms WHERE room_id = ?");

  function decodeAggregate(row) {
    return codec.decode(row.aggregate_cipher, `room:${row.room_id}:aggregate`);
  }

  // Only a private connection can account for every local write. SQLite changes
  // data_version on that connection when another connection commits, including
  // edits that leave every game counter unchanged. Pin a committed cipher to
  // the version read BEFORE the row, or inside the write transaction.
  const dataVersion = options.reuseCommittedRoomRow === true && !options.database && !options.privatePayloadCodec
    ? database.prepare("PRAGMA main.data_version") : null;
  let committedRow = null;
  function rememberRow(row, version) {
    committedRow = version != null && row && row.aggregate_cipher.length <= 64 * 1024 * 1024
      ? { row, version } : null;
  }
  function readCommittedRow(roomId, version) {
    if (version != null && committedRow?.version === version && committedRow.row.room_id === roomId) {
      return committedRow.row;
    }
    const row = selectRoom.get(roomId);
    rememberRow(row, version);
    return row;
  }

  // Immutable ownership is bound to the complete cipher. Public reads remain detached.
  const ownedAggregates = new Map();
  function decodeOwnedAggregate(row) {
    const prior = ownedAggregates.get(row.room_id);
    if (prior?.cipher === row.aggregate_cipher) return prior.aggregate;
    const decoded = decodeAggregate(row);
    const envelopeText = JSON.stringify(decoded.envelope);
    // Room-only changes (preview/confirmation/leases) need not manufacture a
    // new Rules owner. Compare the ENTIRE persisted envelope, not its hash.
    if (prior?.envelopeText === envelopeText) decoded.envelope = prior.aggregate.envelope;
    const aggregate = freezeOwned(decoded);
    if (Buffer.byteLength(row.aggregate_cipher) <= 64 * 1024 * 1024) {
      ownedAggregates.delete(row.room_id);
      ownedAggregates.set(row.room_id, { cipher: row.aggregate_cipher,
        envelopeText, aggregate });
      while (ownedAggregates.size > 2) {
        ownedAggregates.delete(ownedAggregates.keys().next().value);
      }
    } else ownedAggregates.delete(row.room_id);
    return aggregate;
  }

  async function loadOwnedRoom(roomId) {
    const row = readCommittedRow(String(roomId || ""), dataVersion?.get().data_version);
    return row ? decodeOwnedAggregate(row) : null;
  }

  // Complete persisted bytes are checked before each private replay read. This
  // bounded cache avoids parsing unchanged large journal rows repeatedly; a
  // changed cipher still takes the ordinary authenticated decode, never a hash
  // or sequence shortcut. Public journal/RoomStore results stay fresh/mutable.
  const ownedReplayPayloads = new Map();
  const replayPayloadByteLimit = 64 * 1024 * 1024;
  let replayPayloadBytes = 0;
  function decodeOwnedReplayPayload(cipher, identity) {
    const previous = ownedReplayPayloads.get(identity);
    if (previous?.cipher === cipher) {
      ownedReplayPayloads.delete(identity);
      ownedReplayPayloads.set(identity, previous);
      return previous.value;
    }
    if (previous) {
      replayPayloadBytes -= previous.bytes;
      ownedReplayPayloads.delete(identity);
    }
    const decoded = codec.decode(cipher, identity);
    const bytes = Buffer.byteLength(cipher) + Buffer.byteLength(JSON.stringify(decoded));
    const value = freezeOwned(decoded);
    if (bytes <= replayPayloadByteLimit) {
      ownedReplayPayloads.set(identity, { cipher, value, bytes });
      replayPayloadBytes += bytes;
      while (replayPayloadBytes > replayPayloadByteLimit || ownedReplayPayloads.size > 256) {
        const key = ownedReplayPayloads.keys().next().value;
        replayPayloadBytes -= ownedReplayPayloads.get(key).bytes;
        ownedReplayPayloads.delete(key);
      }
    }
    return value;
  }

  async function createRoom(bundle = {}) {
    const roomId = String(bundle.roomId || bundle.aggregate?.roomId || "").trim();
    if (!roomId || !bundle.aggregate || !bundle.initialEnvelope) throw new Error("RoomStore creation bundle is invalid");
    const initial = counters(bundle.aggregate);
    const privateEvents = Array.isArray(bundle.privateEvents) ? bundle.privateEvents : [];
    const publicEvents = Array.isArray(bundle.publicEvents) ? bundle.publicEvents : [];
    const recoveryUpdates = Array.isArray(bundle.recoveryUpdates) ? bundle.recoveryUpdates : [];
    if (initial.roomRevision !== 0 || initial.stateRevision !== 0
      || initial.privateJournalSequence !== privateEvents.length
      || initial.publicJournalSequence !== publicEvents.length
      || initial.seatRecoveryRevision !== recoveryUpdates.length) {
      throw new Error("new room counters must exactly match the atomic creation ledgers");
    }
    const auditTime = now();
    try {
      database.exec("BEGIN IMMEDIATE");
      database.prepare(`
        INSERT INTO sc_rooms (
          room_id, room_revision, state_revision, private_sequence, public_sequence,
          recovery_revision, aggregate_cipher, initial_envelope_cipher, created_at_audit, updated_at_audit
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        roomId,
        initial.roomRevision,
        initial.stateRevision,
        initial.privateJournalSequence,
        initial.publicJournalSequence,
        initial.seatRecoveryRevision,
        codec.encode(bundle.aggregate, `room:${roomId}:aggregate`),
        codec.encode(bundle.initialEnvelope, `room:${roomId}:initial-envelope`),
        auditTime,
        auditTime,
      );
      const insertPrivate = database.prepare("INSERT INTO sc_private_journal (room_id, sequence, payload_cipher) VALUES (?, ?, ?)");
      privateEvents.forEach((payload, index) => {
        const sequence = index + 1;
        insertPrivate.run(roomId, sequence, codec.encode(payload, `room:${roomId}:private:${sequence}`));
      });
      const insertPublic = database.prepare("INSERT INTO sc_public_journal (room_id, sequence, payload_json) VALUES (?, ?, ?)");
      publicEvents.forEach((payload, index) => insertPublic.run(roomId, index + 1, JSON.stringify(payload)));
      const insertRecovery = database.prepare("INSERT INTO sc_seat_recovery (room_id, recovery_revision, seat_key, payload_cipher) VALUES (?, ?, ?, ?)");
      recoveryUpdates.forEach((payload, index) => {
        const revision = index + 1;
        insertRecovery.run(roomId, revision, String(payload.seatKey || ""), codec.encode(payload, `room:${roomId}:recovery:${revision}`));
      });
      database.exec("COMMIT");
      committedRow = null;
      return cloneRoomStoreValue(bundle.aggregate);
    } catch (error) {
      try { database.exec("ROLLBACK"); } catch {}
      if (String(error?.message || "").includes("UNIQUE constraint failed")) error.code = "ROOM_ALREADY_EXISTS";
      throw error;
    }
  }

  async function loadRoom(roomId) {
    const row = selectRoom.get(String(roomId || ""));
    return row ? decodeAggregate(row) : null;
  }

  function commit(roomIdInput, expected, bundle) {
    return persistUpdate(roomIdInput, expected, bundle, true);
  }

  async function persistUpdate(roomIdInput, expected = {}, bundle = {}, returnAggregate) {
    const roomId = String(roomIdInput || "");
    try {
      database.exec("BEGIN IMMEDIATE");
      const version = dataVersion?.get().data_version;
      const row = readCommittedRow(roomId, version);
      if (!row) {
        const error = new Error("room not found");
        error.code = "ROOM_NOT_FOUND";
        throw error;
      }
      const currentAggregate = decodeOwnedAggregate(row);
      const observed = counters(currentAggregate);
      const expectedRoomRevision = integer(expected.roomRevision, "expected.roomRevision");
      const expectedStateRevision = integer(expected.stateRevision, "expected.stateRevision");
      if (observed.roomRevision !== expectedRoomRevision || observed.stateRevision !== expectedStateRevision) {
        const error = new Error("RoomStore compare-and-swap conflict");
        error.code = "REVISION_CONFLICT";
        error.observed = observed;
        throw error;
      }
      const privateEvents = Array.isArray(bundle.privateEvents) ? bundle.privateEvents : [];
      const publicEvents = Array.isArray(bundle.publicEvents) ? bundle.publicEvents : [];
      const recoveryUpdates = Array.isArray(bundle.recoveryUpdates) ? bundle.recoveryUpdates : [];
      const next = counters(bundle.nextAggregate || {});
      if (next.roomRevision !== observed.roomRevision + 1
        || next.stateRevision < observed.stateRevision
        || next.stateRevision > observed.stateRevision + 1
        || next.privateJournalSequence !== observed.privateJournalSequence + privateEvents.length
        || next.publicJournalSequence !== observed.publicJournalSequence + publicEvents.length
        || next.seatRecoveryRevision !== observed.seatRecoveryRevision + recoveryUpdates.length) {
        throw new Error("RoomStore atomic bundle counters do not match its writes");
      }
      const insertPrivate = database.prepare("INSERT INTO sc_private_journal (room_id, sequence, payload_cipher) VALUES (?, ?, ?)");
      privateEvents.forEach((payload, index) => {
        const sequence = observed.privateJournalSequence + index + 1;
        insertPrivate.run(roomId, sequence, codec.encode(payload, `room:${roomId}:private:${sequence}`));
      });
      const insertPublic = database.prepare("INSERT INTO sc_public_journal (room_id, sequence, payload_json) VALUES (?, ?, ?)");
      publicEvents.forEach((payload, index) => {
        insertPublic.run(roomId, observed.publicJournalSequence + index + 1, JSON.stringify(payload));
      });
      const insertRecovery = database.prepare("INSERT INTO sc_seat_recovery (room_id, recovery_revision, seat_key, payload_cipher) VALUES (?, ?, ?, ?)");
      recoveryUpdates.forEach((payload, index) => {
        const revision = observed.seatRecoveryRevision + index + 1;
        insertRecovery.run(roomId, revision, String(payload.seatKey || ""), codec.encode(payload, `room:${roomId}:recovery:${revision}`));
      });
      const selectIdempotency = database.prepare("SELECT result_cipher FROM sc_idempotency WHERE room_id = ? AND key_hash = ?");
      const insertIdempotency = database.prepare("INSERT INTO sc_idempotency (room_id, key_hash, result_cipher) VALUES (?, ?, ?)");
      for (const item of bundle.idempotencyRecords || []) {
        const existing = selectIdempotency.get(roomId, item.keyHash);
        if (existing) {
          const existingResult = codec.decode(existing.result_cipher, `room:${roomId}:idempotency:${item.keyHash}`);
          if (JSON.stringify(existingResult) !== JSON.stringify(item.result)) {
            const error = new Error("idempotency identity already has another result");
            error.code = "IDEMPOTENCY_CONFLICT";
            throw error;
          }
        } else {
          insertIdempotency.run(roomId, item.keyHash, codec.encode(item.result, `room:${roomId}:idempotency:${item.keyHash}`));
        }
      }
      if (bundle.checkpoint) {
        database.prepare(`
          INSERT INTO sc_checkpoints (room_id, state_revision, private_sequence, checkpoint_cipher, checkpoint_hash)
          VALUES (?, ?, ?, ?, ?)
        `).run(
          roomId,
          next.stateRevision,
          next.privateJournalSequence,
          codec.encode(bundle.checkpoint, `room:${roomId}:checkpoint:${next.stateRevision}`),
          String(bundle.checkpoint.checkpointHash || ""),
        );
      }
      const aggregateIdentity = `room:${roomId}:aggregate`;
      const aggregateCipher = codec.encode(bundle.nextAggregate, aggregateIdentity);
      const updated = database.prepare(`
        UPDATE sc_rooms
           SET room_revision = ?, state_revision = ?, private_sequence = ?, public_sequence = ?,
               recovery_revision = ?, aggregate_cipher = ?, updated_at_audit = ?
         WHERE room_id = ? AND room_revision = ? AND state_revision = ?
      `).run(
        next.roomRevision,
        next.stateRevision,
        next.privateJournalSequence,
        next.publicJournalSequence,
        next.seatRecoveryRevision,
        aggregateCipher,
        now(),
        roomId,
        observed.roomRevision,
        observed.stateRevision,
      );
      if (Number(updated.changes) !== 1) {
        const error = new Error("RoomStore compare-and-swap conflict");
        error.code = "REVISION_CONFLICT";
        throw error;
      }
      database.exec("COMMIT");
      if (dataVersion) rememberRow({ room_id: roomId, aggregate_cipher: aggregateCipher }, version);
      // Return a fresh value of the exact persisted JSON. The native codec
      // already owns its serialized text; do not serialize the aggregate again.
      if (returnAggregate) return codec.decode(aggregateCipher, aggregateIdentity);
    } catch (error) {
      try { database.exec("ROLLBACK"); } catch {}
      throw error;
    }
  }

  async function readJournal(roomIdInput, view = "public", cursor = 0) {
    const roomId = String(roomIdInput || "");
    const minimum = integer(cursor, "cursor");
    if (!roomExists.get(roomId)) return null;
    if (view === "public") {
      return database.prepare("SELECT sequence, payload_json FROM sc_public_journal WHERE room_id = ? AND sequence > ? ORDER BY sequence")
        .all(roomId, minimum)
        .map((row) => ({ sequence: Number(row.sequence), payload: parsePublic(row.payload_json) }));
    }
    if (view === "private") {
      return database.prepare("SELECT sequence, payload_cipher FROM sc_private_journal WHERE room_id = ? AND sequence > ? ORDER BY sequence")
        .all(roomId, minimum)
        .map((row) => ({ sequence: Number(row.sequence), payload: codec.decode(row.payload_cipher, `room:${roomId}:private:${row.sequence}`) }));
    }
    if (view === "seat_recovery") {
      return database.prepare("SELECT recovery_revision, seat_key, payload_cipher FROM sc_seat_recovery WHERE room_id = ? AND recovery_revision > ? ORDER BY recovery_revision")
        .all(roomId, minimum)
        .map((row) => ({
          revision: Number(row.recovery_revision),
          seatKey: row.seat_key,
          payload: codec.decode(row.payload_cipher, `room:${roomId}:recovery:${row.recovery_revision}`),
        }));
    }
    throw new Error(`unsupported journal view: ${view}`);
  }

  async function loadReplayBundle(roomIdInput) {
    const roomId = String(roomIdInput || "");
    const row = selectReplayRoom.get(roomId);
    if (!row) return null;
    const checkpointRow = database.prepare(`
      SELECT state_revision, private_sequence, checkpoint_cipher, checkpoint_hash
        FROM sc_checkpoints WHERE room_id = ? ORDER BY state_revision DESC LIMIT 1
    `).get(roomId);
    const latestCheckpoint = checkpointRow
      ? codec.decode(checkpointRow.checkpoint_cipher, `room:${roomId}:checkpoint:${checkpointRow.state_revision}`)
      : null;
    const privateJournal = await readJournal(roomId, "private", 0);
    return {
      initialEnvelope: codec.decode(row.initial_envelope_cipher, `room:${roomId}:initial-envelope`),
      latestCheckpoint,
      privateJournal,
      currentAggregate: decodeAggregate(row),
    };
  }

  const latestCheckpointRevision = database.prepare(
    "SELECT state_revision FROM sc_checkpoints WHERE room_id=? ORDER BY state_revision DESC LIMIT 1");
  const checkpointAt = database.prepare(
    "SELECT checkpoint_cipher FROM sc_checkpoints WHERE room_id=? AND state_revision=?");
  const privateAfter = database.prepare(
    "SELECT sequence,payload_cipher FROM sc_private_journal WHERE room_id=? AND sequence>? ORDER BY sequence");
  const allPrivate = database.prepare(
    "SELECT sequence,payload_cipher FROM sc_private_journal WHERE room_id=? ORDER BY sequence");
  let replayPrefix = null;

  // This private connection only appends journal entries and checkpoints. An
  // external commit invalidates the entire prefix, even if no game counter changed.
  function readVersionedReplay(roomId, includeAggregate) {
    database.exec("BEGIN");
    try {
      const version = dataVersion.get().data_version;
      const prior = replayPrefix?.roomId === roomId && replayPrefix.version === version ? replayPrefix : null;
      const openingRow = prior ? null : selectInitialEnvelope.get(roomId);
      if (!prior && !openingRow) {
        database.exec("COMMIT");
        return null;
      }
      let journalBytes = prior?.journalBytes ?? 0;
      const opening = prior ? prior.opening : freezeOwned(codec.decode(openingRow.initial_envelope_cipher, `room:${roomId}:initial-envelope`));
      const openingBytes = prior?.openingBytes ?? Buffer.byteLength(JSON.stringify(opening));
      const revision = latestCheckpointRevision.get(roomId)?.state_revision ?? null;
      let checkpoint = prior?.checkpoint ?? null, checkpointBytes = prior?.checkpointBytes ?? 0;
      if (revision !== (prior?.revision ?? null)) {
        checkpoint = revision == null ? null : freezeOwned(codec.decode(checkpointAt.get(roomId,revision).checkpoint_cipher,
          `room:${roomId}:checkpoint:${revision}`));
        checkpointBytes = checkpoint == null ? 0 : Buffer.byteLength(JSON.stringify(checkpoint));
      }
      const suffix = [];
      const entries = prior?.journal.length ? privateAfter.iterate(roomId, prior.journal.at(-1).sequence) : allPrivate.iterate(roomId);
      for (const entry of entries) {
        const sequence = Number(entry.sequence);
        const payload = freezeOwned(codec.decode(entry.payload_cipher, `room:${roomId}:private:${sequence}`));
        journalBytes += Buffer.byteLength(JSON.stringify(payload));
        suffix.push(Object.freeze({sequence, payload}));
      }
      const journal = prior && !suffix.length ? prior.journal : Object.freeze(prior ? prior.journal.concat(suffix) : suffix);
      const result = Object.freeze({initialEnvelope: opening, latestCheckpoint: checkpoint, privateJournal: journal,
        ...(includeAggregate ? {currentAggregate: decodeOwnedAggregate(readCommittedRow(roomId, version))} : {})});
      database.exec("COMMIT");
      replayPrefix = openingBytes + checkpointBytes + journalBytes <= replayPayloadByteLimit && journal.length <= 32768
        ? {roomId, version, opening, openingBytes, checkpoint, checkpointBytes, revision, journal, journalBytes} : null;
      return result;
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  }

  async function loadOwnedReplayData(roomIdInput, includeAggregate) {
    const roomId = String(roomIdInput || "");
    if (dataVersion) return readVersionedReplay(roomId, includeAggregate);
    const row = includeAggregate ? selectReplayRoom.get(roomId) : selectInitialEnvelope.get(roomId);
    if (!row) return null;
    const checkpointRow = database.prepare(`
      SELECT state_revision, private_sequence, checkpoint_cipher, checkpoint_hash
        FROM sc_checkpoints WHERE room_id = ? ORDER BY state_revision DESC LIMIT 1
    `).get(roomId);
    const privateJournal = allPrivate.all(roomId)
      .map(entry => ({ sequence: Number(entry.sequence),
        payload: decodeOwnedReplayPayload(entry.payload_cipher,
          `room:${roomId}:private:${entry.sequence}`) }));
    return freezeOwned({
      initialEnvelope: decodeOwnedReplayPayload(row.initial_envelope_cipher,
        `room:${roomId}:initial-envelope`),
      latestCheckpoint: checkpointRow ? decodeOwnedReplayPayload(checkpointRow.checkpoint_cipher,
        `room:${roomId}:checkpoint:${checkpointRow.state_revision}`) : null,
      privateJournal,
      ...(includeAggregate ? { currentAggregate: decodeOwnedAggregate(row) } : {}),
    });
  }

  async function health() {
    const journalMode = String(database.prepare("PRAGMA journal_mode").get()?.journal_mode || "unknown").toLowerCase();
    const roomCount = Number(database.prepare("SELECT COUNT(*) AS count FROM sc_rooms").get()?.count || 0);
    return {
      schemaVersion: `${STARCRAFT_TMG_ROOM_STORE_VERSION}.health`,
      healthy: journalMode === "wal" || filename === ":memory:",
      adapter: "sqlite",
      filenameMode: filename === ":memory:" ? "memory" : "file",
      journalMode,
      roomCount,
      privatePayloadCodec: codec.descriptor,
      atomicCasContract: STARCRAFT_TMG_ROOM_STORE_VERSION,
      durability: filename === ":memory:" ? "sqlite_memory_test_only" : "sqlite_wal",
      productionReady: filename !== ":memory:" && codec.descriptor.productionReady,
    };
  }

  function close() {
    committedRow = null;
    replayPrefix = null;
    ownedAggregates.clear();
    ownedReplayPayloads.clear();
    replayPayloadBytes = 0;
    database.close();
  }

  const port = { createRoom, loadRoom, commit, readJournal,
    loadReplayBundle, health, close };
  // The Room already owns its response. Acknowledge only after the same SQLite COMMIT.
  if (!options.privatePayloadCodec) Object.defineProperty(port, "commitWithoutReadback", {
    value: (roomId, expected, bundle) => persistUpdate(roomId, expected, bundle, false),
  });
  // Ownership belongs to this concrete adapter, not its public loadRoom
  // contract. A decorator replacing loadRoom must not accidentally retain
  // an internal reader bound to the undecorated database via object spread.
  // Direct owners (and deliberate instrumentation) opt in explicitly.
  // An older product room may need its original roster to select its pinned
  // executable. This read authenticates only the initial envelope, independent
  // of the length of the match journal.
  Object.defineProperty(port, "loadInitialEnvelope", {value: async roomId => {
    const row = selectInitialEnvelope.get(roomId);
    return row ? codec.decode(row.initial_envelope_cipher, `room:${roomId}:initial-envelope`) : null;
  }, enumerable: false});
  Object.defineProperty(port, "loadPrivateJournalEntryAt", {value: async (roomIdInput, sequence) => {
    const roomId = String(roomIdInput || "");
    integer(sequence, "private journal sequence");
    const row = database.prepare("SELECT payload_cipher FROM sc_private_journal WHERE room_id=? AND sequence=?").get(roomId, sequence);
    return row ? {sequence, payload: codec.decode(row.payload_cipher, `room:${roomId}:private:${sequence}`)} : null;
  }, enumerable: false});
  // A historical checkpoint is independently encrypted. Recovering one must not
  // require reading a damaged or much larger current Room aggregate.
  Object.defineProperty(port, "listCheckpointRevisions", {value: async (roomId, throughRevision) => database.prepare(
    "SELECT state_revision FROM sc_checkpoints WHERE room_id=? AND state_revision>0 AND state_revision<=? ORDER BY state_revision"
  ).all(roomId, integer(throughRevision, "checkpoint revision")).map(row => row.state_revision), enumerable: false});
  Object.defineProperty(port, "loadCheckpointAtRevision", {value: async (roomIdInput, revision) => {
    const roomId = String(roomIdInput || "");
    integer(revision, "checkpoint revision");
    const row = database.prepare("SELECT checkpoint_cipher, checkpoint_hash FROM sc_checkpoints WHERE room_id=? AND state_revision=?").get(roomId, revision);
    if (!row) return null;
    const checkpoint = codec.decode(row.checkpoint_cipher, `room:${roomId}:checkpoint:${revision}`);
    if (checkpoint.stateRevision !== revision || checkpoint.checkpointHash !== row.checkpoint_hash) {
      throw new Error("historical checkpoint identity mismatch");
    }
    return checkpoint;
  }, enumerable: false});
  Object.defineProperty(port, "loadOwnedRoom", { value: loadOwnedRoom,
    enumerable: false });
  Object.defineProperty(port, "loadOwnedReplayBundle", {
    value: roomId => loadOwnedReplayData(roomId, true), enumerable: false,
  });
  // The room runtime already authenticated the current aggregate. Replay reads the
  // same opening, checkpoint and journal without moving a second full head from SQLite.
  Object.defineProperty(port, "loadOwnedReplayInputs", {
    value: roomId => loadOwnedReplayData(roomId, false), enumerable: false,
  });
  return assertStarcraftTmgRoomStore(Object.freeze(port));
}
