import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {wave3EntryPlacement} from '../support/wave3-two-scale-entries.mjs';
import {openingReplyInput} from './poland-original-opening-replies.mjs';

export function coordinateReplyInputs(source,space){
  const signed=source.group.receipts.filter(r=>['pass','deploy'].includes(r.action.actionType))
    .sort((a,b)=>Number(a.action.actionType!=='pass')-Number(b.action.actionType!=='pass'));
  const rows=signed.map(r=>({input:openingReplyInput(r),kind:r.action.actionType,unit:r.action.pieceId??null,ref:r,proposal:r.proposal}));
  if(!space)return rows;
  const seen=new Set(signed.map(r=>r.proposalHash)),covered=new Set(rows.map(v=>v.unit));
  const domains=space.parameterDomains.filter(d=>d.actionType==='deploy'&&d.constraints?.modelProfiles?.length>0&&d.constraints.modelProfiles.length<=9)
    .sort((a,b)=>Number(covered.has(a.pieceId))-Number(covered.has(b.pieceId))||a.pieceId.localeCompare(b.pieceId));
  const edges=Math.max(0,...domains.map(d=>d.constraints.entrySegments.length));
  for(const fraction of [.5,.25,.75])for(let index=0;index<edges;index++)for(const d of domains){
    const edge=d.constraints.entrySegments[index];if(!edge||!['left','right','top','bottom'].includes(edge.side))continue;
    const parameters={...wave3EntryPlacement(d,edge,fraction),elevationTransitions:[]};
    const proposal={kind:'parameterized',domainId:d.domainId,parameters};
    const input=hash(proposal);if(seen.has(input))continue;seen.add(input);
    rows.push({input,kind:'deploy',unit:d.pieceId,proposal,entry:edge.segmentId});
  }
  return rows;
}
