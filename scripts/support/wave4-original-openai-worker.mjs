import {randomUUID} from 'node:crypto';
import {readNamedExperimentPipe,sessionCredentialArgument} from './wave4-session-key-v1.mjs';
import {readWave4DevelopmentCredential} from './wave4-development-keychain.mjs';
import {createStarcraftTmgProviderProfileRegistryV2} from '../../packages/secure-provider-runtime/provider-profile-registry-v2.mjs';
import {createStarcraftTmgStructuredProviderWorkerPortV1} from '../../packages/secure-provider-runtime/structured-provider-worker-port-v1.mjs';
import {createOpenAIResponsesJsonSchemaAdapterV1} from '../../packages/structured-generation/adapters/deepseek-responses-json-schema-v1.mjs';
import {createProviderProfile} from '../../packages/character-agent/contracts-v1.mjs';

export const productionItem = Object.freeze({service: 'com.project-d.starcraft-tmg.openai.dev', account: 'project-d-starcraft-tmg-dev'});
export const experiment = 'wave4-v31-taldarim-stukov';
export const wave4OriginalOpenAIProfile = createProviderProfile({
  providerProfileId: 'starcraft-tmg.wave4.skill-production.openai.v1', version: '1.0.0',
  provider: 'openai-api-direct', baseUrl: 'https://api.openai.com/v1', model: 'gpt-5.4-mini',
  thinkingMode: 'provider_default', reasoningEffort: 'low', temperature: 1, topP: 1,
  contextBudget: 400000, outputBudget: 4096, toolSupport: false, timeoutMs: 120000,
  retryPolicy: {maxAttempts: 1, owner: experiment, internalRetry: false},
  fallbackPolicy: 'fail_closed', extensions: {},
});

const profile=wave4OriginalOpenAIProfile;
export const wave4RosterSimulationProfile=createProviderProfile({
  providerProfileId:'starcraft-tmg.wave4.simulation.roster.openai.v1',version:'1.0.0',provider:profile.provider,
  baseUrl:profile.baseUrl,model:profile.model,thinkingMode:profile.thinkingMode,reasoningEffort:profile.reasoningEffort,
  temperature:profile.temperature,topP:profile.topP,contextBudget:profile.contextBudget,outputBudget:12288,toolSupport:false,
  timeoutMs:profile.timeoutMs,retryPolicy:profile.retryPolicy,fallbackPolicy:profile.fallbackPolicy,
  extensions:{defaultOutputUnits:profile.outputBudget},
});
export const wave4OriginalBattleProfile=createProviderProfile({
  providerProfileId:'starcraft-tmg.wave4.simulation.openai.v1',version:'1.0.0',provider:profile.provider,
  baseUrl:profile.baseUrl,model:profile.model,thinkingMode:profile.thinkingMode,reasoningEffort:'low',
  contextBudget:profile.contextBudget,outputBudget:profile.outputBudget,toolSupport:true,timeoutMs:profile.timeoutMs,
  temperature:1,topP:1,retryPolicy:profile.retryPolicy,fallbackPolicy:'fail_closed',extensions:{maxOutputField:'max_completion_tokens'},
});

// The operator provisions the same key in a separate production credential slot.
export async function openWave4ProductionProvider({authorizedExperiment, beforeSend, afterSend}) {
  if (authorizedExperiment !== experiment || typeof beforeSend !== 'function' || typeof afterSend !== 'function')
    throw Error('WAVE4_NAMED_RUN_AND_LEDGER_REQUIRED');
  const registry = createStarcraftTmgProviderProfileRegistryV2({entries: [{providerProfile: profile,
    responsePath: '/responses'}], allowedProviders: ['openai-api-direct']});
  const ref = {id: profile.providerProfileId, version: profile.version, hash: profile.integrity.hash};
  const binding = registry.resolveEgressBinding({profileRef: ref}).egressBinding;
  const bytes = process.argv.at(-1)===sessionCredentialArgument
    ? await readNamedExperimentPipe()
    : await readWave4DevelopmentCredential();
  const worker = createStarcraftTmgStructuredProviderWorkerPortV1({providerProfileRegistry: registry});
  let attached;
  try {
    attached = await worker.attachCredential({attachmentId: experiment+'-'+randomUUID(), providerProfile:profile, credentialBytes:bytes});
  } catch (err) { await worker.close(); throw err; }
  finally { bytes.fill(0); }
  const adapter = createOpenAIResponsesJsonSchemaAdapterV1({maxProbeOutputUnits:512, send: async request => {
    await beforeSend(request);
    let result;
    try { result = await worker.send({...request, workerRef:attached.workerRef}); }
    catch (err) { await afterSend(request, {code:err.code || 'TRANSPORT_ERROR', receipt:err.safeReceipt || null}); throw err; }
    await afterSend(request, {status:result.status, code:result.payload?.error?.code || null,
      errorParam:result.payload?.error?.param || null, usage:result.payload?.usage || null,
      reportedModel:result.payload?.model || null, receipt:result.transportReceipt});
    return result;
  }});
  return {adapter, binding, close: () => worker.close()};
}
