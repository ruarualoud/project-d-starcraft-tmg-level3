import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {encodeStarcraftTmgGeometryColumnReuseV2 as encode,
  decodeStarcraftTmgGeometryColumnReuseV2 as decode} from './exact-geometry-column-reuse-v2.mjs';

const version = 'reaction-payment-menu-v1';
const listKey = {'current-action-index':'parameterDomains',
  'required-evidence-by-candidate':'candidates','round-phase-lifecycle':'currentActions'};
const bytes = value => Buffer.byteLength(JSON.stringify(value), 'utf8');

// Only a Rules menu of fixed reaction payments and its explicit Pass qualifies.
export function reactionPaymentChoicesForPromptV1(domains, finiteActions = []) {
  if (!Array.isArray(domains) || domains.length < 2 || finiteActions.length) return null;
  const choices = new Map();
  for (const domain of domains) {
    const schema = domain.parameterSchema;
    if (!schema || !Array.isArray(schema.required) || !domain.domainId || choices.has(domain.domainId)) return null;
    if (domain.actionType === 'pass_reaction_family_window' && !schema.required.length) {
      choices.set(domain.domainId, {});
      continue;
    }
    if (domain.actionType !== 'resolve_reaction_family_ability'
      || !schema.required.includes('paymentCardInstanceIds')
      || !Array.isArray(schema.paymentCardInstanceIds?.const)
      || !schema.required.every(field => Object.hasOwn(schema[field] || {}, 'const'))) return null;
    const bound = Object.entries(schema).filter(([,field]) => field && typeof field === 'object' && Object.hasOwn(field,'const'));
    choices.set(domain.domainId, Object.fromEntries(bound.map(([field,v]) => [field,v.const])));
  }
  return choices;
}

export function projectReactionPaymentNodeV1(nodeId, content, choices) {
  const key = listKey[nodeId];
  if (!choices || !key || !Array.isArray(content?.[key])) return content;
  const rows = content[key];
  const ids = rows.map(row => row.domainId || row.candidateId);
  if (ids.length !== choices.size || new Set(ids).size !== choices.size || ids.some(id => !choices.has(id))) return content;
  const table = encode(rows);
  if (Array.isArray(table) && nodeId !== 'current-action-index') return content;
  const result = {...content, [key]:table};
  if (nodeId === 'current-action-index') {
    result.reactionPaymentChoices = {
      version, columns:['domainId','fixedParameters'],
      meaning:'Each row is one selectable Rules domain with its exact fixed parameters. A fixed payment is fully specified even when the generic by-choice payment list is null. Use the matching domainId to select it. Shared descriptors use column paths and constants. The explicit reaction Pass remains selectable.',
      rows:ids.map(id => [id,choices.get(id)]),
    };
  }
  if (bytes(result) < bytes(content)) return result;
  return nodeId === 'current-action-index' ? {...content, reactionPaymentChoices:result.reactionPaymentChoices} : content;
}

export async function planReactionPaymentPromptRetryV1(choice, {retryApproved, retryOnlyAttemptKey, authority, readArtifact} = {}) {
  const key = choice?.attemptKeys?.at(-1), attempt = choice?.attempts?.[key];
  if (retryApproved !== true || !key || retryOnlyAttemptKey !== key || typeof readArtifact !== 'function'
    || choice.status !== 'provider_failed_requires_explicit_retry' || choice.stage !== 'planning'
    || choice.reactionPaymentPromptRetry || choice.plannerResult || !isDeepStrictEqual(choice.authority,authority)
    || attempt?.stage !== 'planning' || attempt.status !== 'provider_failed_after_possible_egress'
    || attempt.failure !== 'provider_http_rejected' || attempt.providerHttpStatus !== 400) return null;
  const entries = choice.actionIndex || [];
  const choices = reactionPaymentChoicesForPromptV1(entries.filter(e=>e.kind === 'parameterized').map(e=>e.action),
    entries.filter(e=>e.kind !== 'parameterized'));
  if (!choices) return null;
  const artifact = await readArtifact(attempt.promptArtifactHash);
  if (!artifact || artifact.promptArtifactHash !== attempt.promptArtifactHash || artifact.receipt?.choiceKey !== choice.choiceKey
    || artifact.receipt.stateHash !== authority.stateHash || artifact.receipt.legalSpaceHash !== authority.legalSpaceHash
    || artifact.receipt.actionSpaceHash !== authority.spatialActionSpaceHash) return null;
  const {promptArtifactHash, ...body} = artifact;
  if (hash(body) !== promptArtifactHash) return null;
  let originalBytes = 0, projectedBytes = 0;
  for (const [id, field] of Object.entries(listKey)) {
    const original = artifact.nodes.find(node => node.nodeId === id)?.content;
    if (!Array.isArray(original?.[field])) return null;
    const projected = projectReactionPaymentNodeV1(id,original,choices);
    if (projected === original || !isDeepStrictEqual(decode(projected[field]), original[field])) return null;
    originalBytes += bytes(original);
    projectedBytes += bytes(projected);
  }
  if (projectedBytes >= originalBytes) return null;
  return {version,sourceAttemptKey:key,sourcePromptHash:attempt.promptArtifactHash,
    originalBytes,projectedBytes,candidateCount:choices.size,originalHttpStatus:400,
    authorization:'explicit_user_single_attempt',originalUsageUnknown:attempt.usage==null,
    validationCountersPreserved:true,trainingTruth:false};
}
