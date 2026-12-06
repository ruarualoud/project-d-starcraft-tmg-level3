import {registerHooks} from 'node:module';
import fs from 'node:fs';
const names=['deployment-comparison-v1','reserve-window-comparison-v1','live-flash-decision-port-v1','planning-action-selection-v1','turn-plan-runtime-v1'];
const overlays=new Map(names.map(n=>[new URL('../../code/packages/online-agent-session/'+n+'.mjs',import.meta.url).href,new URL('../../planner-checkpoint/packages/online-agent-session/'+n+'.mjs',import.meta.url)]));
registerHooks({load(url,context,next){if(!overlays.has(url))return next(url,context);let source=fs.readFileSync(overlays.get(url),'utf8');
if(url.endsWith('/live-flash-decision-port-v1.mjs'))source+='\nexport {localEditFromFullSubmission as labRetainedEdit, normalizePlannerOutput as labNormalize, responseParts as labParts, decisionInputForChoice as labInput, retrieveStrategySkill as labSkill};';
return {format:'module',source,shortCircuit:true}}});
