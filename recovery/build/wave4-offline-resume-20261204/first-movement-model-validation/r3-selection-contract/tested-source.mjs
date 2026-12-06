import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
const files = ['live-flash-decision-port-v1.mjs','planning-action-selection-v1.mjs'];
const overlay=new Map(files.map(file=>[
  new URL('../../code/packages/online-agent-session/'+file,import.meta.url).href,
  new URL('../../planner-checkpoint/packages/online-agent-session/'+file,import.meta.url),
]));
registerHooks({load(url,context,next){if(!overlay.has(url))return next(url,context);
 return {format:'module',source:readFileSync(overlay.get(url),'utf8'),shortCircuit:true};
}});
