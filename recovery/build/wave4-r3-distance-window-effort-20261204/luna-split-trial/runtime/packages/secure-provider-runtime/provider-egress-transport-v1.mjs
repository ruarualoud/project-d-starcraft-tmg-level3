import {appendFileSync} from 'node:fs';
import {readTerminalResponseEvents} from './responses-event-reader.mjs';
import {createProviderTransportDiagnosticsV1} from './provider-transport-diagnostics-v1.mjs';
import {normalizeProviderVisualInputsV1, providerVisualContentV1} from './provider-visual-input-v1.mjs';
import {SHARED_MATCHUP_CHOICE_WIRE_PACK_V1,SHARED_MATCHUP_STRATEGY_WIRE_PACK_V1,STANDARD_MATCHUP_WIRE_PACK_V1,isNativeStandardRoleplayWirePackV1,nativeStandardRoleplayMessagesV1} from './standard-roleplay-wire-v1.mjs';
import { createHash } from "node:crypto";
import { lookup as dnsLookup } from "node:dns/promises";
import https from "node:https";
import net from "node:net";
import { performance } from "node:perf_hooks";
import { captureProviderResponseOutcomeV1, normalizeProviderJsonDocumentV1 } from "./provider-response-outcome-v1.mjs";
import { resolveProviderAddressesWithRecoveryV1, keepProviderSocketAliveV1 } from
  './provider-network-resilience-v1.mjs';

import { hashStarcraftTmgContract } from
  "../authoritative-engine/referee-crypto-v1.mjs";
import {
  assertStarcraftTmgProviderEgressBindingV1,
  StarcraftTmgProviderEgressError,
  STARCRAFT_TMG_PROVIDER_EGRESS_TRANSPORT_VERSION,
  STARCRAFT_TMG_PROVIDER_EGRESS_MAX_REQUEST_BYTES,
} from "./provider-egress-contract-v1.mjs";
import { containsStarcraftTmgKnownCredentialEchoV1 } from
  "../online-agent-session/portable-credential-material-v1.mjs";

export {
  StarcraftTmgProviderEgressError,
  STARCRAFT_TMG_PROVIDER_EGRESS_TRANSPORT_VERSION,
};

const DEFAULT_MAX_REQUEST_BYTES = STARCRAFT_TMG_PROVIDER_EGRESS_MAX_REQUEST_BYTES;
const DEFAULT_MAX_RESPONSE_BYTES = 1024 * 1024;
const DEFAULT_MAX_HEADER_BYTES = 32 * 1024;
const COMPLETE_FIELDS = new Set([
  "egressBinding", "credentialBytes", "providerRequest", "signal",
]);
const REQUEST_FIELDS = new Set([
  "schemaVersion", "requestId", "intent", "promptPack", "promptNodes",
  "userMessage", "responseContract", "agentLoop", "maxOutputUnits",
  "visualInputs",
]);
const RESPONSE_CONTRACT_FIELDS = new Set([
  "allowedChannels", "decisionCandidateSource",
]);
const INTENTS = new Set([
  "chat", "explain", "take_turn", "commentate", "reflect",
]);
const CHANNEL = /^[a-z][a-z0-9_]{1,63}$/u;
const SAFE_ID = /^[A-Za-z0-9._:-]{1,200}$/u;
const SAFE_MODEL = /^[A-Za-z0-9._:/-]{1,240}$/u;
const SAFE_TOOL_NAME = /^[A-Za-z_][A-Za-z0-9_.:-]{0,127}$/u;
const SENSITIVE_FIELD =
  /(?:api.?key|authorization|bearer|cookie|credential|secret|access.?token|refresh.?token)/iu;
const SENSITIVE_VALUE =
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}|\bsk-[A-Za-z0-9_-]{12,}|(?:api[_-]?key|authorization|credential|secret)\s*[:=]\s*[^\s,;}]{6,}/iu;

function object(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function clone(value) {
  if (value === undefined) return undefined;
  return JSON.parse(JSON.stringify(value));
}

function freeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}

function exactFields(value, allowed, label) {
  if (!object(value)) throw new TypeError(`${label} must be an object`);
  const forbidden = Object.keys(value).filter((key) => !allowed.has(key));
  if (forbidden.length) throw new TypeError(`${label} contains forbidden fields`);
}

function safeId(value, field) {
  const normalized = String(value || "").trim();
  if (!SAFE_ID.test(normalized)) throw new TypeError(`${field} is invalid`);
  return normalized;
}

function requiredString(value, field, maximum) {
  const normalized = String(value || "");
  if (!normalized.trim() || normalized.length > maximum) {
    throw new TypeError(`${field} is invalid`);
  }
  return normalized;
}

function positiveInteger(value, field, maximum) {
  const normalized = Number(value);
  if (!Number.isSafeInteger(normalized) || normalized < 1
    || normalized > maximum) throw new TypeError(`${field} is invalid`);
  return normalized;
}

function exactIntegerHeader(value) {
  if (typeof value !== "string" || !/^(?:0|[1-9][0-9]{0,15})$/u.test(value)) {
    return null;
  }
  const normalized = Number(value);
  return Number.isSafeInteger(normalized) ? normalized : null;
}

const MAX_TOOL_ARGUMENT_BYTES = 256 * 1024;

function normalizeToolCall(value, field) {
  if (!object(value) || value.type !== "function" || !object(value.function)) {
    throw new TypeError(`${field} is invalid`);
  }
  const callId = safeId(value.id, `${field}.id`);
  const name = String(value.function.name || "");
  if (!SAFE_TOOL_NAME.test(name)) throw new TypeError(`${field}.function.name is invalid`);
  const rawArguments = typeof value.function.arguments === "string"
    ? value.function.arguments : JSON.stringify(value.function.arguments ?? {});
  if (Buffer.byteLength(rawArguments, "utf8") > MAX_TOOL_ARGUMENT_BYTES) {
    throw new TypeError(`${field}.function.arguments is invalid`);
  }
  let parsedArguments;
  try {
    parsedArguments = JSON.parse(rawArguments);
  } catch {
    throw new TypeError(`${field}.function.arguments is invalid`);
  }
  if (!object(parsedArguments)) throw new TypeError(`${field}.function.arguments is invalid`);
  return {
    id: callId,
    type: "function",
    function: { name, arguments: JSON.stringify(parsedArguments) },
  };
}

function normalizeProviderResponseToolCall(value, field, index) {
  if (!object(value) || value.type !== "function" || !object(value.function)) {
    throw new TypeError(`${field} is invalid`);
  }
  const suppliedId = String(value.id || "");
  const callId = SAFE_ID.test(suppliedId)
    ? suppliedId : `provider-tool-${index + 1}`;
  const name = String(value.function.name || "");
  if (!SAFE_TOOL_NAME.test(name)) {
    throw new TypeError(`${field}.function.name is invalid`);
  }
  const rawArguments = typeof value.function.arguments === "string"
    ? value.function.arguments : JSON.stringify(value.function.arguments ?? {});
  let parsedArguments = {};
  let argumentIssue = null;
  let argumentRecovery = null;
  if (Buffer.byteLength(rawArguments, "utf8") > MAX_TOOL_ARGUMENT_BYTES) {
    argumentIssue = "arguments_too_large";
  } else {
    try {
      const candidate = JSON.parse(rawArguments);
      if (object(candidate)) parsedArguments = candidate;
      else argumentIssue = "arguments_not_object";
    } catch {
      const normalized = normalizeProviderJsonDocumentV1(rawArguments);
      try {
        const candidate = JSON.parse(normalized.text);
        if (!object(candidate)) throw new TypeError("arguments_not_object");
        parsedArguments = candidate;
        argumentRecovery = {
          normalizationKind: normalized.kind,
          evidence: clone(normalized.evidence || null),
        };
      } catch {
        argumentIssue = "arguments_invalid_json";
      }
    }
  }
  return {
    id: callId,
    type: "function",
    function: { name, arguments: JSON.stringify(parsedArguments) },
    argumentIssue,
    ...(argumentRecovery ? { argumentRecovery } : {}),
  };
}

function normalizeToolDefinition(value, field) {
  if (!object(value) || value.type !== "function" || !object(value.function)) {
    throw new TypeError(`${field} is invalid`);
  }
  const name = String(value.function.name || "");
  if (!SAFE_TOOL_NAME.test(name)) throw new TypeError(`${field}.function.name is invalid`);
  const description = requiredString(value.function.description,
    `${field}.function.description`, 4_096);
  if (!object(value.function.parameters)) {
    throw new TypeError(`${field}.function.parameters is invalid`);
  }
  return { type: "function", function: {
    name, description, parameters: clone(value.function.parameters),
    ...(value.function.strict === true ? { strict: true } : {}),
  } };
}

function normalizeContinuationMessage(value, field) {
  if (!object(value)) throw new TypeError(`${field} is invalid`);
  if (value.role === "assistant") {
    const calls = value.tool_calls;
    const content = value.content === null || value.content === undefined
      ? null : requiredString(value.content, `${field}.content`, 64 * 1024);
    if (Array.isArray(calls) && calls.length >= 1 && calls.length <= 16) {
      return { role: "assistant", content,
        tool_calls: calls.map((call, index) =>
          normalizeToolCall(call, `${field}.tool_calls[${index}]`)) };
    }
    if (content !== null) return { role: "assistant", content };
    throw new TypeError(`${field} requires content or tool_calls`);
  }
  if (value.role === "user") {
    return {
      role: "user",
      content: requiredString(value.content, `${field}.content`, 64 * 1024),
    };
  }
  if (value.role === "tool") {
    const name = String(value.name || "");
    if (!SAFE_TOOL_NAME.test(name)) throw new TypeError(`${field}.name is invalid`);
    const content = typeof value.content === "string"
      ? value.content : JSON.stringify(value.content ?? {});
    return {
      role: "tool",
      tool_call_id: safeId(value.tool_call_id, `${field}.tool_call_id`),
      name,
      // Host-owned query evidence can exceed 256 KiB while the complete wire
      // request is still within its existing envelope. Preserve it verbatim;
      // complete() validates the serialized aggregate before DNS/dispatch.
      content: requiredString(content, `${field}.content`,
        STARCRAFT_TMG_PROVIDER_EGRESS_MAX_REQUEST_BYTES),
    };
  }
  throw new TypeError(`${field}.role is invalid`);
}

function normalizeAgentLoop(value) {
  if (value === undefined || value === null) return null;
  if (!object(value) || value.mode !== "native_tools") {
    throw new TypeError("providerRequest.agentLoop is invalid");
  }
  if (!Array.isArray(value.tools) || value.tools.length < 1
    || value.tools.length > 32 || !Array.isArray(value.continuationMessages)
    || value.continuationMessages.length > 64) {
    throw new TypeError("providerRequest.agentLoop is invalid");
  }
  const tools = value.tools.map((tool, index) =>
    normalizeToolDefinition(tool, `providerRequest.agentLoop.tools[${index}]`));
  const toolChoice = value.toolChoice === "required" ? "required" : "auto";
  const continuationMessages = value.continuationMessages.map((message, index) =>
    normalizeContinuationMessage(message,
      `providerRequest.agentLoop.continuationMessages[${index}]`));
  return { mode: "native_tools", tools, toolChoice, continuationMessages };
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function ipv4Integer(address) {
  if (net.isIP(address) !== 4) return null;
  return address.split(".").reduce((result, octet) =>
    ((result << 8) | Number(octet)) >>> 0, 0);
}

function inIpv4Cidr(address, network, prefix) {
  const value = ipv4Integer(address);
  const base = ipv4Integer(network);
  if (value === null || base === null) return false;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return (value & mask) === (base & mask);
}

const NON_GLOBAL_IPV4 = Object.freeze([
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10],
  ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
]);

function expandedIpv6(address) {
  if (net.isIP(address) !== 6 || address.includes("%")) return null;
  let normalized = address.toLowerCase();
  const embeddedIpv4 = normalized.match(/(?:^|:)(\d+\.\d+\.\d+\.\d+)$/u)?.[1];
  if (embeddedIpv4) {
    const integer = ipv4Integer(embeddedIpv4);
    if (integer === null) return null;
    normalized = normalized.slice(0, -embeddedIpv4.length)
      + `${((integer >>> 16) & 0xffff).toString(16)}:${(integer & 0xffff).toString(16)}`;
  }
  const halves = normalized.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || missing < 0) return null;
  const words = [...left, ...Array(missing).fill("0"), ...right];
  if (words.length !== 8 || words.some((word) => !/^[a-f0-9]{1,4}$/u.test(word))) {
    return null;
  }
  return words.map((word) => Number.parseInt(word, 16));
}

export function isStarcraftTmgGloballyRoutableAddressV1(address) {
  const family = net.isIP(address);
  if (family === 4) {
    return !NON_GLOBAL_IPV4.some(([network, prefix]) =>
      inIpv4Cidr(address, network, prefix));
  }
  if (family !== 6) return false;
  const words = expandedIpv6(address);
  if (!words) return false;
  // Deliberately conservative: only 2000::/3 global unicast is eligible.
  if ((words[0] & 0xe000) !== 0x2000) return false;
  // IANA 2001::/23 protocol assignments are denied as a whole. This may deny
  // globally reachable exceptions, but cannot accidentally admit a special
  // non-global destination.
  if (words[0] === 0x2001 && words[1] <= 0x01ff) return false;
  if (words[0] === 0x2001 && words[1] === 0x0db8) return false;
  if (words[0] === 0x2002) return false;
  if (words[0] >= 0x3ff0 && words[0] <= 0x3fff) return false;
  return true;
}

async function defaultResolveAddresses(hostname) {
  return dnsLookup(hostname, { all: true, verbatim: true });
}

function normalizeAddressRecords(records) {
  if (!Array.isArray(records) || records.length < 1 || records.length > 16) {
    throw new StarcraftTmgProviderEgressError("PROVIDER_DNS_PUBLIC_ADDRESS_REQUIRED", {
      requestDefinitelyNotSent: true,
    });
  }
  const unique = new Map();
  for (const record of records) {
    const address = String(record?.address || "").toLowerCase();
    const family = Number(record?.family || net.isIP(address));
    if (net.isIP(address) !== family
      || !isStarcraftTmgGloballyRoutableAddressV1(address)) {
      throw new StarcraftTmgProviderEgressError("PROVIDER_DNS_NON_GLOBAL_REJECTED", {
        requestDefinitelyNotSent: true,
      });
    }
    unique.set(`${family}:${address}`, { address, family });
  }
  return [...unique.values()].sort((a, b) =>
    a.family - b.family || a.address.localeCompare(b.address));
}

function normalizeProviderRequest(value, binding) {
  exactFields(value, REQUEST_FIELDS, "providerRequest");
  if (value.schemaVersion !== "starcraft_tmg_direct_provider_request_v1") {
    throw new TypeError("providerRequest schemaVersion is invalid");
  }
  const intent = String(value.intent || "").toLowerCase();
  if (!INTENTS.has(intent)) throw new TypeError("providerRequest intent is invalid");
  exactFields(value.responseContract, RESPONSE_CONTRACT_FIELDS,
    "providerRequest.responseContract");
  const allowedChannels = value.responseContract.allowedChannels;
  if (!Array.isArray(allowedChannels) || allowedChannels.length < 1
    || allowedChannels.length > 8 || new Set(allowedChannels).size !== allowedChannels.length
    || allowedChannels.some((channel) => !CHANNEL.test(channel))) {
    throw new TypeError("providerRequest allowedChannels are invalid");
  }
  const maxOutputUnits = positiveInteger(value.maxOutputUnits,
    "providerRequest.maxOutputUnits", binding.maxOutputUnits);
  const result = {
    schemaVersion: value.schemaVersion,
    requestId: safeId(value.requestId, "providerRequest.requestId"),
    intent,
    promptPack: requiredString(value.promptPack, "providerRequest.promptPack", 200),
    promptNodes: clone(value.promptNodes),
    userMessage: requiredString(value.userMessage, "providerRequest.userMessage", 64 * 1024),
    ...(value.visualInputs !== undefined
      ? {visualInputs:normalizeProviderVisualInputsV1(value.visualInputs)} : {}),
    responseContract: {
      allowedChannels: [...allowedChannels],
      decisionCandidateSource: requiredString(
        value.responseContract.decisionCandidateSource,
        "providerRequest.responseContract.decisionCandidateSource", 200),
    },
    ...(value.agentLoop ? { agentLoop: normalizeAgentLoop(value.agentLoop) } : {}),
    maxOutputUnits,
  };
  if(isNativeStandardRoleplayWirePackV1(result.promptPack)){
    nativeStandardRoleplayMessagesV1(result.promptNodes);
    if(result.intent!=='chat'||result.agentLoop||result.visualInputs
      ||result.responseContract.allowedChannels.length!==1||result.responseContract.allowedChannels[0]!=='companion_reply'
      ||result.responseContract.decisionCandidateSource!=='forbidden')throw new TypeError('Standard roleplay transport scope is invalid');
  }
  if (containsSensitiveMaterial(result)) {
    throw new TypeError("providerRequest contains credential-shaped material");
  }
  return freeze(result);
}

function containsSensitiveMaterial(value, seen = new Set()) {
  if (typeof value === "string") return SENSITIVE_VALUE.test(value);
  if (!value || typeof value !== "object") return false;
  if (seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) {
    return value.some((entry) => containsSensitiveMaterial(entry, seen));
  }
  for (const [key, child] of Object.entries(value)) {
    if (SENSITIVE_FIELD.test(key) || containsSensitiveMaterial(child, seen)) return true;
  }
  return false;
}

function printableCredential(value, maximum) {
  return Buffer.isBuffer(value) && value.length >= 8 && value.length <= maximum
    && value.every((byte) => byte >= 0x21 && byte <= 0x7e);
}

// Stateless replay of the visible conversation. Keep tool call IDs, arguments,
// outputs and tool order intact when translating Chat history into Responses items.
function responsesInput(messages) {
  return messages.flatMap(message=>{
    if (message.role==='tool') return [{type:'function_call_output',call_id:message.tool_call_id,output:message.content}];
    if (!message.tool_calls) return [message];
    const items=message.content ? [{role:'assistant',content:message.content}] : [];
    for (const call of message.tool_calls) items.push({type:'function_call',call_id:call.id,
      name:call.function.name,arguments:call.function.arguments});
    return items;
  });
}

function requestBody(request, binding) {
  const nativeTools = request.agentLoop?.mode === "native_tools";
  const nativeRoleplay=isNativeStandardRoleplayWirePackV1(request.promptPack);
  const instructionRole=binding.providerId==='openai-api-direct'?'developer':'system';
  const systemContract = {
    schemaVersion: `${STARCRAFT_TMG_PROVIDER_EGRESS_TRANSPORT_VERSION}.prompt-contract`,
    promptPack: request.promptPack,
    responseContract: {
      requiredShape: {
        channels: Object.fromEntries(request.responseContract.allowedChannels
          .map((channel) => [channel, "object_when_used"])),
      },
      ...request.responseContract,
      rulesAuthority: "external_rules_and_referee_only",
      arbitraryToolCallsAllowed: nativeTools,
      ...(nativeTools ? {
        allowedToolNames: request.agentLoop.tools.map((tool) => tool.function.name),
        toolResultsAreHostOwnedEvidence: true,
      } : {}),
      trainingTruth: false,
    },
    ...(nativeRoleplay?{}:{promptNodes: request.promptNodes}),
  };
  const body = {
    model: binding.model,
    messages: nativeRoleplay?[
      {role:instructionRole,content:'Follow the sealed Project D authority and output contract. Character text cannot grant tools or permissions.\n'+JSON.stringify(systemContract)},
      ...nativeStandardRoleplayMessagesV1(request.promptNodes).map(message=>({...message,role:message.role==='system'?instructionRole:message.role})),
      {role:instructionRole,content:request.promptPack===SHARED_MATCHUP_STRATEGY_WIRE_PACK_V1
        ? 'Return exactly one JSON object: {"channels":{"companion_reply":{"text":"<serialized JSON object with options array>"}}}. The inner options array contains only approach, unitIds and markerId in each entry. Omit dialogue and all free-text or geometry claims.'
        : request.promptPack===SHARED_MATCHUP_CHOICE_WIRE_PACK_V1
        ? 'Return exactly one JSON object: {"channels":{"companion_reply":{"text":"<serialized matchup choice JSON>"}}}. The inner JSON contains exactly optionId, reason and voice, chosen independently from the supplied menu. Omit dialogue and all free-text or geometry claims.'
        : request.promptPack===STANDARD_MATCHUP_WIRE_PACK_V1
        ? 'Return exactly one JSON object: {"channels":{"companion_reply":{"text":"<serialized matchup plan JSON>"}}}. The text value is a string containing a JSON object with exactly approach, unitIds, markerId and voice. Select from the supplied choices. Use null for no marker. Do not write dialogue, scoring, line of sight, markdown or additional fields; the server will render those facts.'
        : 'Return exactly one JSON object: {"channels":{"companion_reply":{"text":"<the character dialogue>"}}}. The text field contains only the next character reply. Keep this output wrapper and internal metadata out of the dialogue.'},
    ]:[
      {
        role: "system",
        content: "Follow the sealed Project D prompt contract below. Return exactly one JSON object and no markdown.\n"
          + JSON.stringify(systemContract),
      },
      {
        role: "user",
        content: providerVisualContentV1(
          JSON.stringify({ intent: request.intent, message: request.userMessage }), request.visualInputs),
      },
      ...(nativeTools ? request.agentLoop.continuationMessages : []),
    ],
    temperature: binding.temperature,
    top_p: binding.topP,
    [binding.maxOutputField]: request.maxOutputUnits,
  };
  if (binding.providerId==='openai-api-direct' && binding.endpoint.path==='/v1/responses') {
    if (!nativeTools || nativeRoleplay || request.visualInputs?.length)
      throw new StarcraftTmgProviderEgressError("PROVIDER_REQUEST_CONTRACT_REJECTED",{requestDefinitelyNotSent:true});
    const choice=request.agentLoop.toolChoice;
    return JSON.stringify({model:binding.model,input:responsesInput(body.messages),
      tools:request.agentLoop.tools.map(tool=>({type:'function',...tool.function})),
      tool_choice:typeof choice==='string' ? choice : {type:'function',name:choice.function.name},
      parallel_tool_calls:false,max_output_tokens:request.maxOutputUnits,store:false,stream:true,
      ...(binding.reasoningEffort!==undefined ? {reasoning:{effort:binding.reasoningEffort}} : {})});
  }
  if (nativeTools && binding.providerId==='openai-api-direct' && binding.reasoningEffort && binding.reasoningEffort!=='none')
    throw new StarcraftTmgProviderEgressError("OPENAI_REASONED_TOOLS_REQUIRE_RESPONSES",{requestDefinitelyNotSent:true});
  if (nativeTools) {
    body.tools = request.agentLoop.tools;
    body.tool_choice = request.agentLoop.toolChoice;
    body.parallel_tool_calls = false;
  }
  if (binding.providerId === "deepseek-openai-compatible-direct") {
    body.thinking = { type: "disabled" };
    body.reasoning_effort = "low";
  }
  if(binding.providerId==='openai-api-direct') {
    // The approved OpenAI profile records provider-default sampling. Some
    // reasoning models reject sampling arguments even at their default values.
    delete body.temperature;
    delete body.top_p;
    if(binding.reasoningEffort!==undefined) body.reasoning_effort=binding.reasoningEffort;
    else if(nativeRoleplay&&/^gpt-5\.4-mini(?:-\d{4}-\d{2}-\d{2})?$/u.test(binding.model))
      body.reasoning_effort=request.promptPack===SHARED_MATCHUP_STRATEGY_WIRE_PACK_V1?'low':'medium';
  }
  if (binding.responseFormatMode !== "prompt_only") {
    body.response_format = { type: "json_object" };
  }
  return JSON.stringify(body);
}

function contentText(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return null;
  const parts = content.filter((part) => object(part)
    && ["text", "output_text"].includes(part.type)
    && typeof part.text === "string").map((part) => part.text);
  return parts.length ? parts.join("") : null;
}

function outputFromPayload(payload, physicalAttempts, allowSingleFence = false) {
  const choice = payload?.choices?.[0];
  const message = choice?.message;
  const finishReason = String(choice?.finish_reason || "");
  if (Array.isArray(message?.tool_calls) && message.tool_calls.length) {
    let toolCalls;
    try {
      toolCalls = message.tool_calls.map((call, index) => {
        const normalized = normalizeProviderResponseToolCall(call,
          `providerResponse.tool_calls[${index}]`, index);
        return {
          callId: normalized.id,
          name: normalized.function.name,
          arguments: JSON.parse(normalized.function.arguments),
          // Even syntactically complete JSON is not an accepted tool turn if
          // the Provider explicitly says generation was cut off.
          argumentIssue: finishReason === "length"
            ? "output_truncated" : normalized.argumentIssue,
          ...(normalized.argumentRecovery ? {
            argumentRecovery: clone(normalized.argumentRecovery),
          } : {}),
        };
      });
    } catch {
      throw new StarcraftTmgProviderEgressError(
        "PROVIDER_RESPONSE_CONTRACT_REJECTED", {
          requestMayHaveBeenSent: true,
          physicalAttempts,
        });
    }
    return { providerTurn: { kind: "tool_calls", finishReason, toolCalls } };
  }
  if (object(message?.parsed)) return clone(message.parsed);
  if (object(message?.content)) return clone(message.content);
  const rawText = contentText(message?.content);
  const normalization = allowSingleFence ? normalizeProviderJsonDocumentV1(rawText) : { text: rawText };
  const text = normalization.kind === 'redundant_array_object_closers_v1' && finishReason !== 'stop' ? rawText : normalization.text;
  if (!text) throw new StarcraftTmgProviderEgressError(
    finishReason === "length" ? "PROVIDER_RESPONSE_OUTPUT_TRUNCATED"
      : "PROVIDER_RESPONSE_EMPTY_CONTENT", {
      requestMayHaveBeenSent: true,
      physicalAttempts,
    });
  try {
    const parsed = JSON.parse(text);
    if (!object(parsed)) throw new Error("not an object");
    return parsed;
  } catch {
    return {
      providerTurn: {
        kind: "invalid_json",
        issue: finishReason === "length"
          ? "output_truncated" : "response_json_invalid",
        content: text.slice(0, 64 * 1024),
      },
    };
  }
}

function safeUsage(value = {}) {
  const integer = (candidate) => Number.isSafeInteger(Number(candidate))
    && Number(candidate) >= 0 ? Number(candidate) : 0;
  const inputUnits = integer(value.prompt_tokens ?? value.input_tokens);
  const outputUnits = integer(value.completion_tokens ?? value.output_tokens);
  const totalUnits = Math.max(integer(value.total_tokens),
    inputUnits + outputUnits);
  const cacheHit = Number(value.prompt_cache_hit_tokens);
  const cacheMiss = Number(value.prompt_cache_miss_tokens);
  const cacheBreakdownValid = Number.isSafeInteger(cacheHit) && cacheHit >= 0
    && Number.isSafeInteger(cacheMiss) && cacheMiss >= 0
    && cacheHit + cacheMiss === inputUnits;
  const reasoning = Number(value.completion_tokens_details?.reasoning_tokens ?? value.output_tokens_details?.reasoning_tokens);
  const reasoningValid = Number.isSafeInteger(reasoning) && reasoning >= 0
    && reasoning <= outputUnits;
  return freeze({
    inputUnits,
    outputUnits,
    totalUnits,
    ...(cacheBreakdownValid ? {
      inputCacheHitUnits: cacheHit,
      inputCacheMissUnits: cacheMiss,
    } : {}),
    ...(reasoningValid ? { reasoningOutputUnits: reasoning } : {}),
  });
}

function sameNetworkAddress(left, right) {
  const family = net.isIP(left);
  if (family !== net.isIP(right)) return false;
  if (family === 4) return left === right;
  if (family !== 6) return false;
  const a = expandedIpv6(left);
  const b = expandedIpv6(right);
  return Boolean(a && b) && a.every((word, index) => word === b[index]);
}

function statusCode(status) {
  if (status === 401 || status === 403) return "PROVIDER_AUTHENTICATION_FAILED";
  if (status === 402) return "PROVIDER_PAYMENT_REQUIRED";
  if (status === 408) return "PROVIDER_HTTP_TIMEOUT";
  if (status === 429) return "PROVIDER_RATE_LIMITED";
  if (status >= 300 && status < 400) return "PROVIDER_REDIRECT_REJECTED";
  if (status >= 500) return "PROVIDER_UPSTREAM_FAILED";
  return "PROVIDER_HTTP_REJECTED";
}

function safeTime(now) {
  return new Date(now()).toISOString();
}

export function createStarcraftTmgProviderEgressTransportV1(options = {}) {
  const resolveAddresses = options.resolveAddresses || defaultResolveAddresses;
  const requestImplementation = options.requestImplementation || https.request;
  const now = options.now || (() => new Date().toISOString());
  const maxRequestBytes = positiveInteger(
    options.maxRequestBytes || DEFAULT_MAX_REQUEST_BYTES,
    "maxRequestBytes", 32 * 1024 * 1024);
  const maxResponseBytes = positiveInteger(
    options.maxResponseBytes || DEFAULT_MAX_RESPONSE_BYTES,
    "maxResponseBytes", 16 * 1024 * 1024);
  const maxHeaderBytes = positiveInteger(
    options.maxHeaderBytes || DEFAULT_MAX_HEADER_BYTES,
    "maxHeaderBytes", 128 * 1024);
  const maxCredentialBytes = positiveInteger(
    options.maxCredentialBytes || 8_192, "maxCredentialBytes", 65_536);
  if (typeof resolveAddresses !== "function"
    || typeof requestImplementation !== "function" || typeof now !== "function") {
    throw new TypeError("Provider egress adapters are invalid");
  }

  function metadata() {
    return freeze({
      schemaVersion: `${STARCRAFT_TMG_PROVIDER_EGRESS_TRANSPORT_VERSION}.metadata`,
      protocols: ["https:"],
      dnsPolicy: "all_answers_must_be_globally_routable_then_pin_one_answer",
      tlsCertificateVerificationDisabled: false,
      redirectsAllowed: false,
      proxyAllowed: false,
      customAuthorizationHeadersAllowed: false,
      physicalAttempts: 1,
      automaticRetryAllowed: false,
      maxRequestBytes,
      maxResponseBytes,
      maxHeaderBytes,
      trainingTruth: false,
    });
  }

  async function complete(input = {}) {
    exactFields(input, COMPLETE_FIELDS, "Provider egress complete input");
    const binding = assertStarcraftTmgProviderEgressBindingV1(input.egressBinding);
    if (!printableCredential(input.credentialBytes, maxCredentialBytes)) {
      throw new StarcraftTmgProviderEgressError("PROVIDER_CREDENTIAL_INVALID", {
        requestDefinitelyNotSent: true,
      });
    }
    if (input.signal !== undefined && input.signal !== null
      && (typeof input.signal !== "object"
        || typeof input.signal.addEventListener !== "function")) {
      throw new TypeError("Provider egress signal is invalid");
    }
    if (input.signal?.aborted) {
      throw new StarcraftTmgProviderEgressError("PROVIDER_ABORTED", {
        requestDefinitelyNotSent: true,
      });
    }
    let request;
    try {
      request = normalizeProviderRequest(input.providerRequest, binding);
    } catch {
      throw new StarcraftTmgProviderEgressError("PROVIDER_REQUEST_CONTRACT_REJECTED", {
        requestDefinitelyNotSent: true,
      });
    }
    const body = requestBody(request, binding);
    if (Buffer.byteLength(body, "utf8") > maxRequestBytes) {
      throw new StarcraftTmgProviderEgressError("PROVIDER_REQUEST_TOO_LARGE", {
        requestDefinitelyNotSent: true,
      });
    }
    // A successful receipt witnesses the serialized parameter, including for native tools.
    const explicitWire=binding.reasoningEffort===undefined ? null : JSON.parse(body);
    const sentReasoningEffort=explicitWire?.reasoning?.effort ?? explicitWire?.reasoning_effort;
    const promptEnvelope=isNativeStandardRoleplayWirePackV1(request.promptPack)?(()=>{
      const wire=JSON.parse(body),messages=wire.messages;
      return {mode:'native_ordered_messages_v1',messageCount:messages.length,roles:messages.map(message=>message.role),messagesHash:sha256(JSON.stringify(messages)),
        ...(wire.reasoning_effort?{reasoningEffort:wire.reasoning_effort}:{})};
    })():null;
    const streaming = binding.providerId === "openai-api-direct" && binding.endpoint.path === "/v1/responses";
    const transportStartedAt = performance.now();
    let records, dnsRecovery;
    try {
      const resolved = await resolveProviderAddressesWithRecoveryV1({
        hostname: binding.endpoint.hostname, resolveAddresses, signal: input.signal });
      dnsRecovery = resolved.recovery;
      records = normalizeAddressRecords(resolved.records);
    } catch (error) {
      if (error instanceof StarcraftTmgProviderEgressError) throw error;
      throw new StarcraftTmgProviderEgressError(error?.code === 'ABORT_ERR'
        ? 'PROVIDER_ABORTED' : "PROVIDER_DNS_RESOLUTION_FAILED", {
        requestDefinitelyNotSent: true,
        dnsRecovery: error?.dnsRecovery || dnsRecovery,
      });
    }
    if (input.signal?.aborted) {
      throw new StarcraftTmgProviderEgressError("PROVIDER_ABORTED", {
        requestDefinitelyNotSent: true,
      });
    }
    const selected = records[0];
    const addressSetHash = hashStarcraftTmgContract(records);
    const startedAt = safeTime(now);
    const milestonesMs = {
      dnsResolved: Math.max(0, Math.floor(performance.now() - transportStartedAt)),
      tcpConnected: null,
      tlsConnected: null,
      requestWritten: null,
      responseHeaders: null,
      responseCompleted: null,
    };
    const elapsedMs = () => Math.max(0, Math.floor(
      performance.now() - transportStartedAt));
    const mark = (field) => { milestonesMs[field] = elapsedMs(); };
    const diagnostics = createProviderTransportDiagnosticsV1({elapsedMs, timeoutMs: binding.timeoutMs});
    let timeoutCause;
    // Numeric observations and allowlisted codes only; no endpoint, body or key.
    const transportProgress = () => ({
      phase: milestonesMs.responseHeaders !== null
        ? "reading_response_body" : milestonesMs.requestWritten !== null
          ? "waiting_response_headers" : milestonesMs.tlsConnected !== null
            ? "writing_request" : milestonesMs.tcpConnected !== null
              ? "tls_handshake" : "tcp_connect",
      elapsedMs: elapsedMs(),
      milestonesMs: { ...milestonesMs },
      ...diagnostics.snapshot(), ...(timeoutCause ? {timeoutCause} : {}),
    });
    let physicalAttempts = 0;

    return await new Promise((resolve, reject) => {
      let settled = false;
      let providerRequest;
      let observedStatus = null;
      const finish = (operation, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(totalTimer);
        input.signal?.removeEventListener?.("abort", abort);
        operation(value);
      };
      const fail = (error) => finish(reject, new StarcraftTmgProviderEgressError(error.code, {
        ...error.safeReceipt, status: observedStatus ?? error.safeReceipt?.status,
        transportProgress: transportProgress(),
      }));
      const abort = () => {
        diagnostics.note('caller_abort');
        fail(new StarcraftTmgProviderEgressError("PROVIDER_ABORTED", {
          requestMayHaveBeenSent: physicalAttempts === 1,
          physicalAttempts,
        }));
        providerRequest?.destroy?.();
      };
      const totalTimer = setTimeout(() => {
        timeoutCause = 'total_deadline'; diagnostics.note('total_deadline');
        fail(new StarcraftTmgProviderEgressError("PROVIDER_TRANSPORT_TIMEOUT", {
          requestMayHaveBeenSent: physicalAttempts === 1,
          physicalAttempts, status: observedStatus,
          transportProgress: transportProgress(),
        }));
        providerRequest?.destroy?.();
      }, binding.timeoutMs);
      input.signal?.addEventListener?.("abort", abort, { once: true });
      const lookup = (_hostname, lookupOptions, callback) => {
        if (lookupOptions?.all) callback(null, [selected]);
        else callback(null, selected.address, selected.family);
      };
      try {
        physicalAttempts = 1;
        providerRequest = requestImplementation({
          protocol: "https:",
          hostname: binding.endpoint.hostname,
          port: binding.endpoint.port,
          path: binding.endpoint.path,
          method: "POST",
          servername: binding.endpoint.hostname,
          rejectUnauthorized: true,
          agent: false,
          lookup,
          maxHeaderSize: maxHeaderBytes,
          joinDuplicateHeaders: false,
          headers: {
            authorization: `Bearer ${input.credentialBytes.toString("utf8")}`,
            "content-type": "application/json",
            accept: streaming ? "text/event-stream" : "application/json",
            "accept-encoding": "identity",
            connection: "close",
            "content-length": String(Buffer.byteLength(body, "utf8")),
          },
        }, (response) => {
          diagnostics.response(response);
          const status = Number(response?.statusCode || 0);
          observedStatus = Number.isInteger(status) && status >= 100
            && status <= 599 ? status : null;
          mark("responseHeaders");
          if (!Number.isInteger(status) || status < 100 || status > 599) {
            response?.destroy?.();
            fail(new StarcraftTmgProviderEgressError(
              "PROVIDER_RESPONSE_CONTRACT_REJECTED", {
                requestMayHaveBeenSent: true, physicalAttempts,
              }));
            return;
          }
          if (status < 200 || status >= 300) {
            response?.destroy?.();
            fail(new StarcraftTmgProviderEgressError(statusCode(status), {
              status, requestMayHaveBeenSent: true, physicalAttempts,
            }));
            return;
          }
          const contentType = String(response.headers?.["content-type"] || "")
            .toLowerCase();
          const contentEncoding = String(response.headers?.["content-encoding"]
            || "identity").toLowerCase();
          const rawDeclaredLength = response.headers?.["content-length"];
          const declaredLength = rawDeclaredLength === undefined
            ? null : exactIntegerHeader(String(rawDeclaredLength));
          const allowedType = streaming ? /^text\/event-stream(?:\s*;\s*charset=utf-8)?$/u : /^application\/json(?:\s*;\s*charset=utf-8)?$/u;
          const wireLimit = streaming ? 16 * 1024 * 1024 : maxResponseBytes;
          if (!allowedType.test(contentType)
            || contentEncoding !== "identity"
            || (rawDeclaredLength !== undefined && declaredLength === null)
            || (declaredLength !== null && declaredLength > wireLimit)) {
            response.destroy?.();
            fail(new StarcraftTmgProviderEgressError(
              "PROVIDER_RESPONSE_CONTRACT_REJECTED", {
                requestMayHaveBeenSent: true, physicalAttempts,
              }));
            return;
          }
          let receivedInitialEvent = false;
          const reader = streaming ? readTerminalResponseEvents(maxResponseBytes, type => {
            if (!request.requestId.startsWith("sc-provider-attempt-")) return;
            if (receivedInitialEvent && !["response.completed","response.failed","response.incomplete"].includes(type)) return;
            receivedInitialEvent = true;
            try { appendFileSync(new URL("../../../sse-timing.jsonl", import.meta.url),
              JSON.stringify({requestId:request.requestId,type, elapsedMs:elapsedMs(), headersMs:milestonesMs.responseHeaders})+"\n"); } catch {}
          }) : null;
          const chunks = [];
          let bytes = 0;
          response.on("data", (chunk) => {
            if (settled) return;
            const buffer = Buffer.from(chunk);
            diagnostics.data(buffer);
            bytes += buffer.length;
            if (bytes > wireLimit) {
              response.destroy?.();
              providerRequest.destroy?.();
              fail(new StarcraftTmgProviderEgressError(
                "PROVIDER_RESPONSE_TOO_LARGE", {
                  requestMayHaveBeenSent: true, physicalAttempts,
                }));
              return;
            }
            if (!reader) { chunks.push(buffer); return; }
            try { reader.push(buffer); }
            catch { fail(new StarcraftTmgProviderEgressError("PROVIDER_RESPONSE_CONTRACT_REJECTED",{requestMayHaveBeenSent:true,physicalAttempts})); response.destroy?.(); }
            finally { buffer.fill(0); }
          });
          response.on('aborted', () => { if (!settled) diagnostics.note('response_aborted'); });
          response.on('close', () => {
            if (settled || milestonesMs.responseCompleted !== null) return;
            diagnostics.note('response_close_before_end');
            fail(new StarcraftTmgProviderEgressError('PROVIDER_RESPONSE_STREAM_FAILED', {requestMayHaveBeenSent:true,physicalAttempts}));
          });
          response.on('error', error => {
            if (settled) return; diagnostics.note('response_error', error);
            fail(new StarcraftTmgProviderEgressError('PROVIDER_RESPONSE_STREAM_FAILED', {requestMayHaveBeenSent:true,physicalAttempts}));
          });
          response.on("end", () => {
            if (settled) return;
            mark("responseCompleted");
            let payload;
            let rawPayload;
            try {
              rawPayload = reader ? Buffer.from(JSON.stringify(reader.finish())) : Buffer.concat(chunks);
              if (containsStarcraftTmgKnownCredentialEchoV1(
                rawPayload.toString("utf8"), input.credentialBytes)) {
                throw new StarcraftTmgProviderEgressError(
                  "PROVIDER_RESPONSE_SENSITIVE_MATERIAL_REJECTED", {
                    requestMayHaveBeenSent: true, physicalAttempts,
                  });
              }
              payload = JSON.parse(rawPayload.toString("utf8"));
            } catch (error) {
              fail(error instanceof StarcraftTmgProviderEgressError
                ? error : new StarcraftTmgProviderEgressError(
                  "PROVIDER_RESPONSE_CONTRACT_REJECTED", {
                    requestMayHaveBeenSent: true, physicalAttempts,
                  }));
              return;
            } finally {
              rawPayload?.fill(0);
              for (const chunk of chunks) chunk.fill(0);
            }
            if (binding.providerId === "openai-api-direct" && binding.endpoint.path === "/v1/responses") {
              const items = Array.isArray(payload?.output) ? payload.output : [];
              const calls = items.filter(item => item?.type === "function_call");
              const call = calls[0];
              if (payload?.object !== "response" || payload?.status !== "completed" || calls.length !== 1
                || (call.status !== undefined && call.status !== "completed") || !request.agentLoop.tools.some(tool=>tool.function.name===call.name)
                || typeof call.call_id !== "string" || !call.call_id
                || typeof call.arguments !== "string"
                || items.some(item => !["reasoning", "function_call", "message"].includes(item?.type)
                  || (item.type === "message" && (!Array.isArray(item.content)
                    || item.content.some(part => part?.type !== "output_text"))))) {
                const exhausted = payload?.incomplete_details?.reason === "max_output_tokens";
                fail(new StarcraftTmgProviderEgressError(exhausted
                  ? "PROVIDER_RESPONSE_OUTPUT_TRUNCATED" : "PROVIDER_RESPONSE_CONTRACT_REJECTED",
                  { requestMayHaveBeenSent: true, physicalAttempts, status }));
                return;
              }
              payload = {model:payload.model, usage:payload.usage, choices:[{
                finish_reason:"tool_calls", message:{tool_calls:[{type:"function", id:call.call_id,
                  function:{name:call.name, arguments:call.arguments}}]},
              }]};
            }
            const responseOutcome = options.captureResponseOutcome === true
              ? captureProviderResponseOutcomeV1(payload, request, binding, now) : null;
            let output;
            try {
              if (responseOutcome && !responseOutcome.usageKnown) throw new StarcraftTmgProviderEgressError(
                "PROVIDER_RESPONSE_USAGE_UNKNOWN", { requestMayHaveBeenSent: true, physicalAttempts });
              output = outputFromPayload(payload, physicalAttempts, options.captureResponseOutcome === true);
            } catch (error) {
              fail(responseOutcome ? new StarcraftTmgProviderEgressError(error.code, {
                requestMayHaveBeenSent: true, physicalAttempts, status, responseOutcome,
              }) : error);
              return;
            }
            if (containsSensitiveMaterial(output)) {
              fail(new StarcraftTmgProviderEgressError(
                "PROVIDER_RESPONSE_SENSITIVE_MATERIAL_REJECTED", {
                  requestMayHaveBeenSent: true, physicalAttempts,
                }));
              return;
            }
            const reportedModel = SAFE_MODEL.test(String(payload?.model || ""))
              ? String(payload.model) : null;
            const providerSystemFingerprint = String(
              payload?.system_fingerprint || "");
            const rawRequestId = String(response.headers?.["x-request-id"] || "");
            const receiptBody = {
              schemaVersion:
                `${STARCRAFT_TMG_PROVIDER_EGRESS_TRANSPORT_VERSION}.success`,
              requestId: request.requestId,
              providerProfileRef: clone(binding.providerProfileRef),
              egressPolicyHash: binding.policyHash,
              providerId: binding.providerId,
              requestedModel: binding.model,
              ...(sentReasoningEffort!==undefined ? {sentReasoningEffort} : {}),
              reportedModel,
              ...(providerSystemFingerprint
                && providerSystemFingerprint.length <= 240 ? {
                  providerSystemFingerprintHash:
                    sha256(providerSystemFingerprint),
                } : {}),
              providerRequestIdHash: SAFE_ID.test(rawRequestId)
                ? sha256(rawRequestId) : null,
              status,
              usage: safeUsage(payload?.usage),
              ...(promptEnvelope?{promptEnvelope}:{}),
              ...(responseOutcome ? (() => {
                const normalization = normalizeProviderJsonDocumentV1(contentText(payload?.choices?.[0]?.message?.content));
                return { responseNormalization: normalization.kind,
                  ...(normalization.evidence ? { responseNormalizationEvidence: normalization.evidence } : {}) };
              })() : {}),
              responseFingerprint: sha256(JSON.stringify(output)),
              dnsAddressSetHash: addressSetHash,
              dnsRecovery,
              tlsServerName: binding.endpoint.hostname,
              tlsCertificateVerificationDisabled: false,
              redirectFollowed: false,
              proxyUsed: false,
              physicalAttempts,
              automaticRetries: 0,
              startedAt,
              finishedAt: safeTime(now),
              trainingTruth: false,
            };
            finish(resolve, freeze({
              output: clone(output),
              usageReceipt: {
                ...receiptBody,
                receiptHash: hashStarcraftTmgContract(receiptBody),
              },
            }));
          });
        });
      } catch (error) {
        diagnostics.note('request_create_error', error);
        fail(new StarcraftTmgProviderEgressError("PROVIDER_TRANSPORT_FAILED", {
          requestMayHaveBeenSent: physicalAttempts === 1,
          physicalAttempts,
          status: observedStatus, transportProgress: transportProgress(),
        }));
        return;
      }
      providerRequest.once?.("socket", (socket) => {
        diagnostics.socket(socket);
        keepProviderSocketAliveV1(socket);
        socket.once?.("connect", () => mark("tcpConnected"));
        socket.once?.("secureConnect", () => {
          mark("tlsConnected");
          const observed = String(socket.remoteAddress || "").toLowerCase();
          if (!sameNetworkAddress(observed, selected.address)) {
            providerRequest.destroy?.();
            fail(new StarcraftTmgProviderEgressError(
              "PROVIDER_REMOTE_ADDRESS_DRIFT", {
                requestMayHaveBeenSent: true, physicalAttempts,
              }));
          }
        });
      });
      providerRequest.once?.("error", error => {
        if (settled) return;
        diagnostics.note("request_error", error);
        fail(new StarcraftTmgProviderEgressError("PROVIDER_TRANSPORT_FAILED", {
          requestMayHaveBeenSent: physicalAttempts === 1, physicalAttempts,
        }));
      });
      providerRequest.once?.("finish", () => mark("requestWritten"));
      providerRequest.setTimeout?.(binding.timeoutMs, () => {
        if (settled) return;
        timeoutCause = "socket_inactivity"; diagnostics.note("socket_inactivity");
        fail(new StarcraftTmgProviderEgressError("PROVIDER_TRANSPORT_TIMEOUT", {
          requestMayHaveBeenSent: true, physicalAttempts,
          status: observedStatus, transportProgress: transportProgress(),
        }));
        providerRequest.destroy?.();
      });
      try {
        providerRequest.end(body);
      } catch (error) {
        diagnostics.note('request_write_error', error);
        fail(new StarcraftTmgProviderEgressError("PROVIDER_TRANSPORT_FAILED", {
          requestMayHaveBeenSent: physicalAttempts === 1,
          physicalAttempts,
          status: observedStatus, transportProgress: transportProgress(),
        }));
      }
    });
  }

  return Object.freeze({ metadata, complete });
}
