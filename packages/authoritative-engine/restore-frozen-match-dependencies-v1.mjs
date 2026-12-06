// Shared frozen-match dependency restore; no match/Room is recreated.
import { hashStarcraftTmgContract as hash } from "./referee-crypto-v1.mjs";

function ensure(condition, code, details = {}) {
  if (!condition) throw Object.assign(new Error(code), { code, ...details });
}

export function restoreStarcraftTmgFrozenMatchDependenciesV1(authorityEngine, binding,
  initialStateAuthority, rulesRuntime) {
  const supplied = initialStateAuthority.dependencies || {};
  for (const kind of ["sourceSnapshot", "dataSnapshot", "geometryArtifact"]) {
    const expected = binding.dependencies?.[kind];
    ensure(expected && supplied[kind]?.content !== undefined,
      "TICKET20_DEMO_RESUME_DEPENDENCY_UNAVAILABLE", { kind });
    authorityEngine.registerDependency({ kind,
      artifactId: expected.artifactId,
      contentHash: expected.contentHash,
      content: supplied[kind].content });
  }
  const generated = {
    rulesArtifact: { kind: "rules-artifact",
      rulesVersion: rulesRuntime.descriptor.rulesVersion,
      rulesRuntimeBinding: binding.rulesRuntimeBinding },
    executorArtifact: { kind: "executor-artifact",
      authorityVersion: "starcraft_tmg_authority_v2",
      rulesRuntimeHash: binding.rulesRuntimeBinding.runtimeHash,
      catalogueHash: binding.rulesRuntimeBinding.catalogueHash,
      executorManifest: rulesRuntime.descriptor.executorManifest },
  };
  for (const [kind, content] of Object.entries(generated)) {
    const expected = binding.dependencies?.[kind];
    ensure(expected, "TICKET20_DEMO_RESUME_DEPENDENCY_UNAVAILABLE", { kind });
    authorityEngine.registerDependency({ kind,
      artifactId: expected.artifactId,
      contentHash: expected.contentHash,
      content });
  }
  const expectedSchema = binding.dependencies?.actionSchema;
  const actionSchema = Array.from({ length: 128 }, (_, index) => ({
    kind: "action-schema",
    schemaVersion: `hybrid_legal_space_v${index + 1}`,
  })).find((content) => hash(content) === expectedSchema?.contentHash);
  ensure(actionSchema, "TICKET20_DEMO_RESUME_ACTION_SCHEMA_UNAVAILABLE");
  authorityEngine.registerDependency({ kind: "actionSchema",
    artifactId: expectedSchema.artifactId,
    contentHash: expectedSchema.contentHash,
    content: actionSchema });
  const display = binding.rulesDisplayBinding;
  const rulesDisplay = `# Historical rules display\n\nFrozen rules version: `
    + `${rulesRuntime.descriptor.rulesVersion}\n\nThis development artifact preserves `
    + "the rules identity used by the match.";
  authorityEngine.registerDependency({ kind: "rulesDisplay",
    artifactId: display.artifactId,
    contentHash: display.artifactHash,
    mediaType: display.mediaType,
    locale: display.locale,
    content: rulesDisplay });
  const verified = authorityEngine.verifyFrozenDependencies(binding);
  ensure(verified.ok, "TICKET20_DEMO_RESUME_DEPENDENCY_QUARANTINED", {
    reason: verified.reason,
    quarantine: verified.quarantine,
  });
}

