import {isDeepStrictEqual} from 'node:util';

function pageOf(value,army){
  const body=value?.kind==='tool_receipt'?value.value:value;
  const page=body?.receipt;
  return body?.status==='completed'&&body.operation==='builder_branches'
    &&page?.schema==='starcraft_tmg_roster_budget_branch_query_v1'
    &&page.sourceCandidateHash===army&&page.receiptHash&&page.menuReceiptHash
    &&page.builderBundleHash&&page.searchScope?.bounds
    &&Array.isArray(page.branches)&&Number.isSafeInteger(page.startOffset)?page:null;
}

function sameSearch(before,after){
  const bounds=page=>{
    const {startOffset,...shared}=page.searchScope.bounds;
    return shared;
  };
  return ['builderBundleHash','menuReceiptHash','sourceCandidateHash','sourceRulesAuditResultHash',
    'queryImplementationVersion','generationPolicy','mineralBudget'].every(k=>before[k]!=null&&before[k]===after[k])
    &&isDeepStrictEqual(bounds(before),bounds(after));
}

function observedPage(page,entry){
  const shortfalls=page.branches.map(branch=>branch.mineralShortfall);
  const distance=shortfalls.length&&shortfalls.every(Number.isSafeInteger)
    ?Math.min(...shortfalls.map(value=>Math.abs(value))):null;
  return {evidenceId:entry.id,evidenceNumber:entry.number,artifactRef:entry.artifactRef,
    startOffset:page.startOffset,nextOffset:page.nextOffset,legalBranches:shortfalls.length,
    smallestObservedDistanceToBudget:distance,sourcePointer:'/receipt/branches'};
}

export async function projectRosterAdjacentBuilderPagesV1({directory,scope,readArtifact}){
  if(!scope?.army||!scope.rules||!scope.source)return null;
  const entries=directory.filter(e=>e.kind==='tool_receipt'&&e.artifactRef&&e.validity!=='historical'&&e.availability!=='missing'
    &&e.title?.startsWith('builder_branches:')
    &&['army','rules','source'].every(k=>e.bindings?.[k]===scope[k]));
  if(entries.length<2)return null;
  let current;
  for(const entry of entries.reverse()){
    const page=pageOf(await readArtifact(entry.artifactRef),scope.army);
    if(!page)continue;
    if(!current){
      if(page.startOffset===0)return null;
      current={page,entry};
      continue;
    }
    if(page.nextOffset!==current.page.startOffset||page.startOffset>=current.page.startOffset||!sameSearch(page,current.page))continue;
    const previous=observedPage(page,entry),latest=observedPage(current.page,current.entry);
    return {kind:'adjacent_builder_page_measurements',version:1,sourceCandidateHash:page.sourceCandidateHash,
      targetMinerals:page.mineralBudget,sourceCandidateMinerals:page.sourceMineralSpent,previous,latest,
      isLatestStrictlyCloser:previous.smallestObservedDistanceToBudget===null||latest.smallestObservedDistanceToBudget===null
        ?null:latest.smallestObservedDistanceToBudget<previous.smallestObservedDistanceToBudget,
      fullOriginalReadGranted:false,strategyApproved:false,
      instruction:'These are the numbered adjacent Native pages of this exact formal candidate and search. For a page-to-page question compare their closest observed legal branches. sourceCandidateMinerals describes the starting roster, not the previous page. Refer to the named offsets and evidence. An empty page has no observed closest branch. Other pages, candidate choices and strategic value remain open.'};
  }
  return null;
}
