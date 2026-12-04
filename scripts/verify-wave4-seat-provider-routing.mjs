import assert from "node:assert/strict";
import { mkdir, mkdtemp } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { createProviderProfile } from "../packages/character-agent/contracts-v1.mjs";
import { createStarcraftTmgLiveOpponentProviderStackV1 as createStack } from
  "../packages/online-agent-session/live-opponent-provider-stack-v1.mjs";
import { STARCRAFT_TMG_TICKET_23_LIVE_PROVIDER_PROFILES_V1 as deepSeekProfiles } from
  "../content/provider/ticket-23-live-provider-profiles-v1.mjs";

const buildDirectory = path.resolve(import.meta.dirname, "../build");
await mkdir(buildDirectory, { recursive: true });
const directory = await mkdtemp(path.join(buildDirectory, "verify-seat-routing-"));
const fixtureHash = "a".repeat(64);
const matchBinding = {
  schemaVersion: "fixture", rulesVersion: "fixture", dataVersion: "fixture",
  ...Object.fromEntries(["bindingHash", "sourceSnapshotHash", "dataSnapshotHash", "rulesArtifactHash",
    "executorArtifactHash", "geometryArtifactHash", "actionSchemaHash"].map(key => [key, fixtureHash])),
};
const strategyEntries = ["general", "faction", "matchup"].map(role => ({
  role, factionRecordKey: "own", ownFaction: "own", opponentFaction: "opponent",
  skill: { skillId: "fixture-" + role, version: "1", hash: fixtureHash },
}));
const openAI = createProviderProfile({
  providerProfileId: "wave4.routing.openai", version: "1.0.0",
  provider: "openai-api-direct", baseUrl: "https://api.openai.com/v1", model: "gpt-5.4-mini",
  thinkingMode: "provider_default", reasoningEffort: "low", contextBudget: 400000, outputBudget: 4096,
  temperature: 1, topP: 1, toolSupport: true, timeoutMs: 120000,
  retryPolicy: { maxAttempts: 1, owner: "test", internalRetry: false }, fallbackPolicy: "fail_closed",
  extensions: { maxOutputField: "max_completion_tokens" },
});
const options = {
  roomId: "wave4-seat-routing-fixture", seatKey: "player1", matchBinding, strategyEntries,
  ownFaction: "own", opponentFaction: "opponent", matchMode: "agent_vs_agent",
  requestOutputLimit: 4096, maxRecoveryOutputUnits: 32768, maxProviderCalls: 1,
  credentialIngress: async () => ({ credentialBytes: Buffer.from("synthetic-offline-credential") }),
  spatialQueryPort: { async query() { throw Error("unexpected query"); } },
};

// Open a real seat with a fresh ledger. Only the model discovery response is simulated.
const output = [];
const originalFetch = globalThis.fetch;
try {
  for (const [seatKey, profiles, url] of [
    ["player1", [openAI], "https://api.openai.com/v1/models"],
    ["player2", deepSeekProfiles, "https://api.deepseek.com/models"],
  ]) {
    const metadataCalls = [];
    globalThis.fetch = async (endpoint, request) => {
      assert.equal(endpoint, url);
      assert.equal(request.method, "GET");
      metadataCalls.push(endpoint);
      return Response.json({ data: profiles.map(profile => ({ id: profile.model })) });
    };
    const dataDirectory = path.join(directory, seatKey);
    const stack = await createStack({ ...options, seatKey, dataDirectory, providerProfiles: profiles });
    try {
      assert(stack.opened.ok);
      assert.equal(stack.selectedProfile.profileRef.hash, profiles[0].integrity.hash);
      assert.deepEqual(metadataCalls, [url]);
      const db = new DatabaseSync(path.join(dataDirectory, "provider-attempts.sqlite"), { readOnly: true });
      try {
        assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sc_provider_attempts").get().n, 0);
      } finally {
        db.close();
      }
      output.push({ seatKey, model: stack.selectedProfile.model, url, paidAttempts: 0 });
    } finally {
      await stack.close();
    }
  }

  const invalid = { ...options, dataDirectory: path.join(directory, "invalid") };
  await assert.rejects(createStack({ ...invalid, providerProfiles: [openAI], credentialIngress: undefined }),
    /credential ingress/iu);
  await assert.rejects(createStack({ ...invalid, providerProfiles: [{ ...openAI, baseUrl: "https://example.invalid/v1" }] }),
    /official endpoint/iu);
  await assert.rejects(createStack({ ...invalid, providerProfiles: [openAI, ...deepSeekProfiles] }),
    /One supported provider/u);
} finally {
  globalThis.fetch = originalFetch;
}
console.log(JSON.stringify(output));
