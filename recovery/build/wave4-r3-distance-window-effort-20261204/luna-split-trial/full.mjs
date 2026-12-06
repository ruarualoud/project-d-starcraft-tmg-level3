import {invoice} from './wire.mjs';
import {read} from '../../fixture.mjs';
const artifact=read(new URL('../confirmed-xhigh/turn-13.prompt.json',import.meta.url));
const reply=await invoice(artifact,'full-first');
console.log(reply.usageReceipt.reportedModel,reply.output.providerTurn.toolCalls.map(t=>t.name));
