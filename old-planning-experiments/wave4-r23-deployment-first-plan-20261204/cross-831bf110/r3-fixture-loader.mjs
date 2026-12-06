import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

// The historical test imports its own archived modules. Redirect those
// imports to the complete package tree extracted from the pinned Git object.
const archive = new URL('../../wave4-offline-resume-20261204/code/packages/',import.meta.url).href;
const current = new URL('./runtime/packages/',import.meta.url);
const planner = new URL('online-agent-session/live-flash-decision-port-v1.mjs',current).href;
globalThis.fetch = () => { throw new Error('offline regression'); };
registerHooks({
  resolve(specifier,context,next) {
    const url = context.parentURL && (specifier.startsWith('.') || specifier.startsWith('file:'))
      ? new URL(specifier,context.parentURL).href : specifier;
    if (url.startsWith(archive)) return next(new URL(url.slice(archive.length),current).href,context);
    return next(specifier,context);
  },
  load(url,context,next) {
    if (url !== planner) return next(url,context);
    const source = readFileSync(fileURLToPath(url),'utf8')+
      '\nexport {normalizePlannerOutput as labNormalize, decisionInputForChoice as labInput};';
    return {format:'module',source,shortCircuit:true};
  },
});
