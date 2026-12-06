// Shared by the exporter's public report surfaces. Never writes source traces.
import { ROSTER_NEXT_INVESTIGATION_SCHEMA_V4 } from '../../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';

const privateFields = new Set([
  'authorization', 'proxyauthorization', 'cookie', 'cookies', 'setcookie',
  'apikey', 'xapikey', 'accesstoken', 'refreshtoken', 'clientsecret', 'password',
  'secret', 'storeencryptionkeybase64', 'reasoningcontent', 'chainofthought',
  'hiddenthinking', 'privatereasoning', 'hiddenreasoning', 'thinking', 'reasoning',
]);
const fieldName = key => key.replace(/[-_\s]/gu, '').toLowerCase();

// The product uses "authorization" for a bounded tactical inquiry as well as
// the HTTP header name. Recognize the public inquiry's closed top-level shape.
const investigation = ROSTER_NEXT_INVESTIGATION_SCHEMA_V4.anyOf[0];
const investigationFields = Object.keys(investigation.properties);
function isInvestigationAuthorization(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).every(key => investigationFields.includes(key))
    && Array.isArray(value.questionNumbers) && value.questionNumbers.length > 0
    && value.questionNumbers.every(number => Number.isSafeInteger(number) && number > 0)
    && ['decisionToEnable', 'whyExistingEvidenceInsufficient', 'expectedNewObservation', 'stopWhen']
      .every(key => typeof value[key] === 'string');
}

export function createRosterPublicReportSanitizerV1() {
  let redactions = 0, removedPrivateFields = 0, withheldInvalidEncodedPrompts = 0;
  const mask = () => { redactions++; return '[REDACTED]'; };
  const redact = value => value
    .replace(/(^|[\r\n])([ \t]*(?:proxy-authorization|authorization|x-api-key|api[_-]?key|set-cookie|cookie)[ \t]*:[ \t]*)[^\r\n]+/giu,
      (_, start, label) => start + label + mask())
    .replace(/\b(?:sk|jsk)-[A-Za-z0-9_-]{16,}\b/gu, mask)
    .replace(/(\bBearer\s+)[A-Za-z0-9._~+/-]{16,}={0,2}/giu, (_, label) => label + mask())
    .replace(/([?&](?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret)=)[^&\s#"'<>]+/giu,
      (_, label) => label + mask());

  function scrubEncodedPrompt(value) {
    if (!/^\s*[{[]/u.test(value)) return redact(value);
    let parsed;
    try {
      parsed = JSON.parse(value);
    } catch {
      withheldInvalidEncodedPrompts++;
      return '[UNPARSEABLE_ENCODED_PROMPT_WITHHELD]';
    }
    const before = redactions + removedPrivateFields + withheldInvalidEncodedPrompts;
    const safe = scrub(parsed);
    return before === redactions + removedPrivateFields + withheldInvalidEncodedPrompts
      ? value : JSON.stringify(safe);
  }

  function scrub(value) {
    if (typeof value === 'string') return redact(value);
    if (Array.isArray(value)) return value.map(scrub);
    if (!value || typeof value !== 'object') return value;
    const entries = [];
    for (const [key, child] of Object.entries(value)) {
      const field = fieldName(key);
      const investigationAuthorization = field === 'authorization' && isInvestigationAuthorization(child);
      if (privateFields.has(field) && !investigationAuthorization) {
        removedPrivateFields++;
        continue;
      }
      entries.push([key, field === 'encodedproviderinput' && typeof child === 'string'
        ? scrubEncodedPrompt(child) : scrub(child)]);
    }
    return Object.fromEntries(entries);
  }

  return { scrub, redact, stats: () => ({ redactions, removedPrivateFields, withheldInvalidEncodedPrompts }) };
}
