import {registerHooks} from 'node:module';
import {readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const directory = path.join(import.meta.dirname,'merged');
const files = new Set(readdirSync(directory));
const roots = ['../../wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime',
  '../../wave4-offline-resume-20261204/code','../../wave4-offline-resume-20261204/planner-checkpoint']
  .map(r => path.resolve(import.meta.dirname,r,'packages/online-agent-session'));
function overlay(url) {
  if (!url?.startsWith('file:')) return false;
  const file = fileURLToPath(url);
  return roots.includes(path.dirname(file)) && files.has(path.basename(file));
}
registerHooks({
  resolve(specifier,context,next) {
    const url = specifier.startsWith('./') && context.parentURL ? new URL(specifier,context.parentURL).href
      : path.isAbsolute(specifier) ? pathToFileURL(specifier).href : specifier;
    return overlay(url) ? {url,shortCircuit:true} : next(specifier,context);
  },
  load(url,context,next) {
    if (!overlay(url)) return next(url,context);
    let source = readFileSync(path.join(directory,path.basename(fileURLToPath(url))),'utf8');
    if (process.env.WAVE4_R3_TEST_EXPORTS === '1' && url.endsWith('/live-flash-decision-port-v1.mjs'))
      source += '\nexport {localEditFromFullSubmission as labRetainedEdit,normalizePlannerOutput as labNormalize,responseParts as labParts,decisionInputForChoice as labInput,retrieveStrategySkill as labSkill};';
    return {format:'module',source,shortCircuit:true};
  },
});
