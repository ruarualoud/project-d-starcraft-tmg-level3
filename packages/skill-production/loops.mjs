import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { attestPinnedDshRuntimeV1 } from "../skill-generation-runtime/dsh-pinned-runtime-v1.mjs";
import { createDisposableOsSkillRunnerV1, verifyDisposableOsMediatedJobReceiptV1, inspectDisposableRuntimeTreeV1 } from "../skill-generation-runtime/disposable-os-runner-v1.mjs";
import { STARCRAFT_TMG_DSH_EXECUTOR_CONFIG_V1 as baseConfig } from "../skill-generation-runtime/dsh-skill-executor-v1.mjs";
import { exact, safe, seal, fail, hash } from "./common.mjs";
import { modelEvidence } from "./spans.mjs";
import { withSessionDeadline } from "./deadline.mjs";
import { prepareExecutionProjection } from "./runtime-projection.mjs";
import { createPreparedRuntimeCacheV1 } from "./prepared-runtime-cache-v1.mjs";
import { PHASED_DSH_SESSION_POLICY_V1, withPhasedSessionDeadlineV1 } from "./session-lifecycle-v1.mjs";

export const LOOP_LIMITS = Object.freeze({ maxCalls: 6, maxTools: 5, maxOutput: 4096, maxWallMs: 180000 });
const config = { ...baseConfig, rows: baseConfig.rows.map((row) => row.id === "system-prompt"
  ? { ...row, config: { ...row.config, includeHarnessIdentity: false, includeRuntimeContext: false } } : row) };
const preparedRuntimes = createPreparedRuntimeCacheV1();
export function validateCommand(command) {
  safe(command);
  if (command?.action === "finish") {
    exact(command, ["action", "content"]); if (!command.content || typeof command.content !== "object") fail("COMMAND_CONTENT_INVALID");
  } else {
    exact(command, ["action", "args"]);
    if (!["query", "read", "probe"].includes(command.action)) fail("TOOL_NOT_ALLOWED");
  }
  return command;
}
export function createToolPort(reader, verifier, chapterId) {
  const trace = []; const readRefs = new Set();
  return {
    async execute(name, args) {
      let result;
      try {
        if (name === "query") { exact(args, ["query"]); result = reader.query({ chapterId, query: args.query, limit: 40 }); }
        else if (name === "read") {
          exact(args, ["refs"]);
          result = reader.read({ refs: args.refs, maxChars: 48000 });
          if (result.rows.some((row) => !row.chapterIds.includes(chapterId))) fail("TOOL_CHAPTER_SCOPE_REJECTED");
          args.refs.forEach((id) => readRefs.add(id));
          result = modelEvidence(result);
        } else if (name === "probe") {
          exact(args, ["id"]);
          if (!verifier.list(chapterId).some((test) => test.id === args.id)) fail("TOOL_PROBE_SCOPE_REJECTED");
          result = verifier.run(args.id);
        } else fail("TOOL_NOT_ALLOWED");
      } catch (error) { result = { error: error.code || "TOOL_INPUT_INVALID" }; }
      trace.push(seal({ name, args, result }));
      return result;
    },
    trace: () => [...trace], readRefs: () => [...readRefs],
  };
}
export async function runDirectLoop({ task, callModel, toolPort, limits = LOOP_LIMITS }) {
  const result = await withSessionDeadline(limits.maxWallMs, async ({ signal, guard }) => {
    const boundedModel = guard((request) => callModel({ ...request, signal }));
    const boundedTool = guard((name, args) => toolPort.execute(name, args));
  const messages = [{ role: "user", content: task }], transcript = [];
  for (let call = 1; call <= limits.maxCalls; call += 1) {
    const observed = { system: config.rows.find((r) => r.id === "system-prompt").config.persona,
      messages, tools: ["query", "read", "probe"].map((name) => ({ name })) };
    const response = await boundedModel({ call, observed });
    const command = validateCommand(response.command);
    transcript.push({ call, observedHash: hash(observed), commandHash: hash(command),
      action: command.action, receiptHash: response.receiptHash });
    if (command.action === "finish") return { final: command.content, transcript, calls: call,
      toolTrace: toolPort.trace(), directNetworkUsed: false, trainingTruth: false };
    if (call >= limits.maxCalls || toolPort.trace().length >= limits.maxTools) fail("MODEL_CALL_LIMIT");
    messages.push({ role: "assistant", content: JSON.stringify(command) });
    const result = await boundedTool(command.action, command.args);
    messages.push({ role: "tool", name: command.action, content: JSON.stringify(result) });
  }
  fail("MODEL_CALL_LIMIT");
  });
  return seal(result);
}
export async function prepareDshLoop(root, { sessionPolicy = 'legacy-v1', existingProjection } = {}) {
  if (!['legacy-v1', 'phased-v1'].includes(sessionPolicy)) fail('DSH_SESSION_POLICY_UNSUPPORTED');
  // Re-attest the pinned contents before every cache lookup. A changed root,
  // runtime tree, worker or config selects a different immutable preparation.
  // Each run still creates its own disposable OS job, deadline and tool bridge.
  const pinned = await attestPinnedDshRuntimeV1({ repositoryRoot: root });
  // The pinned receipt checks package/lock/profile identities, not every file.
  // Keep the complete content check before reuse; never trust the receipt alone.
  const inspected = await inspectDisposableRuntimeTreeV1({ repositoryRoot: root, sourceRoot: pinned.runtimeRoot });
  if (inspected.manifestHash !== pinned.receipt.runtimeTreeHash) fail('PINNED_RUNTIME_CONTENT_DRIFT');
  const entrySource = await readFile(new URL("./dsh-worker.mjs", import.meta.url), "utf8");
  const identity = hash({ root, runtimeRoot: pinned.runtimeRoot, sessionPolicy, existingProjection: existingProjection ?? null,
    runtimeTreeHash: pinned.receipt.runtimeTreeHash, entryHash: hash(entrySource), configHash: hash(config) });
  return preparedRuntimes.get(identity, () => prepareAttestedDshLoop(root, pinned, entrySource, sessionPolicy, existingProjection));
}
async function prepareAttestedDshLoop(root, pinned, entrySource, sessionPolicy, existingProjection) {
  const projection = await prepareExecutionProjection(root, pinned, {existingProjection});
  const runner = createDisposableOsSkillRunnerV1({ repositoryRoot: root, cloneStagedFiles: Boolean(existingProjection) });
  const attestation = await runner.attest();
  return Object.freeze({
    binding: seal({ runtimeTreeHash: pinned.receipt.runtimeTreeHash, executionProjection: projection.receipt,
      entryHash: hash(entrySource), configHash: hash(config) }),
    // Runtime content identity is independent of the explicitly selected Host
    // execution policy. Historical input hashes must not change when a clock
    // policy changes. Every new phased result carries its own lifecycle proof.
    ...(sessionPolicy === 'phased-v1' ? { sessionPolicy: PHASED_DSH_SESSION_POLICY_V1 } : {}),
    async run({ task, callModel, toolPort, limits = LOOP_LIMITS }) {
      const runSession = sessionPolicy === 'phased-v1'
        ? operation => withPhasedSessionDeadlineV1({ maxWallMs: limits.maxWallMs }, operation)
        : operation => withSessionDeadline(limits.maxWallMs, operation);
      const completed = await runSession(async ({ signal, guard, check, beginFinalization }) => {
      const boundedModel = guard((request) => callModel({ ...request, signal }));
      const boundedTool = guard((name, args) => toolPort.execute(name, args));
      let calls = 0;
      const result = await runner.runMediated({
        jobId: "production-" + randomUUID(), attestationHash: attestation.attestationHash,
        entrySource,
        stagedInput: { task, config, runtimeTreeHash: projection.manifestHash,
          sessionId: "production-" + randomUUID(), maxCalls: limits.maxCalls, maxOutput: limits.maxOutput },
        runtimeTree: { sourceRoot: projection.sourceRoot, expectedManifestHash: projection.manifestHash },
        timeoutMs: limits.maxWallMs,
        bridge: { maximumRequests: limits.maxCalls + limits.maxTools, async handler(request) {
          check();
          if (request.kind === "model") {
            exact(request, ["kind", "call", "observed"]);
            if (request.call !== ++calls || calls > limits.maxCalls) fail("MODEL_CALL_LIMIT");
            const response = await boundedModel(request); validateCommand(response.command);
            if (response.command.action === 'finish') beginFinalization?.();
            return response;
          }
          exact(request, ["kind", "name", "args"]);
          if (request.kind !== "tool" || toolPort.trace().length >= limits.maxTools) fail("TOOL_CALL_LIMIT");
          return boundedTool(request.name, request.args);
        } },
      });
      verifyDisposableOsMediatedJobReceiptV1(result.receipt, attestation);
      if (result.output.error || !result.output.final || result.output.calls !== calls) fail(result.output.error || "DSH_FINAL_MISSING",
        { diagnostic: result.output.diagnostic || null });
      if (result.output.toolTrace.length !== toolPort.trace().length) fail("DSH_TOOL_TRACE_MISMATCH");
      return { ...result.output, sandboxReceipt: result.receipt, toolTrace: toolPort.trace(), runtimeBinding: this.binding };
      });
      return seal(completed);
    },
  });
}
