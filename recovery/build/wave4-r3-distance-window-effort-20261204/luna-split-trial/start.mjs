import {invoice} from './wire.mjs';
import {selectPrompt} from './split.mjs';
const p=selectPrompt(),r=await invoice(p,'split-first');console.log(r.usageReceipt.reportedModel,r.output.providerTurn.toolCalls.map(t=>t.name));
