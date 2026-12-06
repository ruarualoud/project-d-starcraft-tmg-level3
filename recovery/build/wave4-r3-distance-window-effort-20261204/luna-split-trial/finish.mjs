import {read} from '../../fixture.mjs';
import {invoice} from './wire.mjs';
import {finishPrompt} from './split.mjs';
const first=read(new URL('./split-first.response.json',import.meta.url)).output.providerTurn.toolCalls[0];
const prior=read(new URL('./split-first.prompt.json',import.meta.url));
const a=finishPrompt(prior,first);const r=await invoice(a,'split-finish-ready');console.log(r.output.providerTurn.toolCalls.map(t=>t.name));
