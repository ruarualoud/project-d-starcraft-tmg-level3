import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { openWave3EngineeringStoreV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import {inspectOfficialMultiModelCasualtySelectionV1} from '../packages/rule-atoms/official-multi-model-casualty-resolution-kernel-v1.mjs';
import {resolveOfficialEffectiveCombatProfileV1} from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import {canOfficialUnitBeAbilityTargetV1} from '../packages/rule-atoms/official-decoy-rules-v1.mjs';
import {fillWave4NativeFormUiV1} from './support/wave4-native-form-ui-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.resolve(process.argv[2]);
assert.ok(directory.startsWith(path.join(root,'build/wave4-web')+path.sep));
const service=JSON.parse(await fs.readFile(path.join(directory,'service.private.json'),'utf8'));
const resumeConfirmed=process.argv.includes('--resume-confirmed');
const reenterCompleted=process.argv.includes('--reenter-completed');
const isFireWallOverlap=item=>item.wallOverlap===true||item.flow==='fire-wall-overlap';
const isFireWallMotion=item=>item.flow==='fire-wall-overlap'||item.flow==='fire-wall-deploy-disengage';
const isFireWallMotionEntry=(item,choice)=>isFireWallMotion(item)&&choice.actionType===item.motionActionType;
const isFireWallCloseRanks=item=>item.flow==='fire-wall-close-ranks';
const isFireWallSummon=item=>item.flow==='fire-wall-summon';
const isFireWallSpecialSet=item=>item.flow==='fire-wall-special-set';
const isFireWallMorph=item=>item.flow==='fire-wall-morph';
const isFireWallRoachling=item=>item.flow==='fire-wall-roachling';
const isFireWallGeneratedSet=item=>isFireWallSpecialSet(item)||isFireWallSummon(item)||isFireWallMorph(item)||isFireWallRoachling(item);
const isFireWallSet=item=>item.flow==='fire-wall-set'||isFireWallGeneratedSet(item);
const isFireWallMovementProposal=(item,choice)=>isFireWallMotionEntry(item,choice)
  ||isFireWallCloseRanks(item)&&choice.actionType==='fight'||isFireWallSet(item)&&choice.definitionId===item.placementDefinitionId;
const isFireWallProducerDomain=(item,choice)=>isFireWallMovementProposal(item,choice)&&choice.pieceId===item.fireWallMovingUnitId
  &&(!isFireWallCloseRanks(item)||choice.profileKey===item.fireWallFightProfileKey);
const firebatDeclarationType=item=>item.flow==='firebat-flamer-melee'?'firebat_flamer_fight'
  :item.flow==='firebat-flamer'?'firebat_flamer_attack':null;
const scopedWitnessRooms=service.rooms.length>0&&service.rooms.every(item=>
  isFireWallMotion(item)||isFireWallCloseRanks(item)||isFireWallSet(item)
  ||['slayer-seek','slayer-placement','scarab-proximity','scarab-explosive-charge','scarab-infested-detonation',
    'firebat-flamer','firebat-flamer-melee','fire-wall-placement','fire-wall-movement','fire-wall-charge','phase-prism'].includes(item.flow));
if(scopedWitnessRooms||service.ephemeralPort===true)assert.match(service.origin,/^http:\/\/127\.0\.0\.1:\d+$/u);
else assert.equal(service.origin,'http://127.0.0.1:5484');
assert.equal(service.liveEnabled,false);
const api=service.origin+'/starcraft-tmg-level3/api/v1/rooms/';
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
const results=[],readableCasualtyChecks=[],producerFormChecks=[];
const definitionOf=action=>action&&(action.definitionId||definitionOf(action.sourceAction));
const isScarabFlow=item=>['scarab-proximity','scarab-explosive-charge'].includes(item.flow);
const isScarabDetonationFight=(item,row)=>isScarabFlow(item)&&row?.actionType==='fight'
  &&row.constraints?.scarabDetonation?.definitionId===item.definitionId;
const escape=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
async function current(item) {
  const store=openWave3EngineeringStoreV1({directory:path.join(directory,'rooms',item.kind),filename:'room.sqlite',readOnly:true});
  try{return await store.loadRoom(item.roomId);}finally{store.close();}
}
async function signedReceipts(item) {
  const store=openWave3EngineeringStoreV1({directory:path.join(directory,'rooms',item.kind),filename:'room.sqlite',readOnly:true});
  try {const bundle=await store.loadReplayBundle(item.roomId);
    return bundle.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt);
  } finally {store.close();}
}
async function signedEvents(item) {
  return (await signedReceipts(item)).flatMap(receipt=>receipt.events);
}
async function legal(page) {
  await page.getByRole('button',{name:'行动',exact:true}).click();
  const [response]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/legal-space')&&r.request().method()==='POST'),
    page.getByRole('button',{name:'Load LegalSpace',exact:true}).click()]);
  const value=await response.json();assert.equal(value.result.ok,true,value.result.message??value.result.reason);
  const space=value.result.legalSpace;
  await page.getByText('LegalSpace hash: '+space.legalSpaceHash,{exact:true}).waitFor();
  return space;
}
async function operate(page,item,choice,parameterized) {
  const before=await current(item);
  const namedConsumePayment=process.argv.includes('--named-payment-cards')&&choice.definitionId===item.definitionId
    &&['consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow);
  const title=choice.abilityName||choice.weaponName||(choice.actionType==='move'?'move · Stalker':choice.actionType==='resolve_paid_plague'?'结算瘟疫':choice.actionType);
  const exactCard=parameterized&&choice.domainId?page.getByTestId('native-domain-'+choice.domainId):null;
  if(exactCard&&['consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow)){
    try{await exactCard.waitFor({timeout:15000});}catch(error){
      await page.screenshot({path:path.join(directory,item.kind+'-missing-card.png')});
      console.log(JSON.stringify({expectedDomainId:choice.domainId,renderedDomainIds:await page.locator('[data-testid^="native-domain-"]').evaluateAll(els=>els.map(e=>e.getAttribute('data-testid'))),visibleStatus:(await page.locator('body').innerText()).slice(-3500)}));throw error;
    }
  }
  const card=exactCard&&await exactCard.count()?exactCard:page.getByText(new RegExp(escape(title))).first().locator('..');
  const standardMove=choice.actionType==='move'&&item.flow!=='reaver-summon';
  const spatialEditor=choice.actionType==='deploy'&&item.flow==='tal-darim-warp-conduit'||isFireWallMotionEntry(item,choice);
  if(spatialEditor){
    const plan=item.sourceParameters;
    await card.getByRole('button',{name:'编辑参数',exact:true}).click();
    await page.getByRole('button',{name:plan.leadingModelId,exact:true}).click();
    if(choice.actionType==='deploy'){
      if(item.flow==='tal-darim-warp-conduit'){
        await page.getByRole('button',{name:/底盘周界/}).click();
      }else{
        let source=choice;
        while(source.sourceDomain)source=source.sourceDomain;
        const edge=source.constraints.entrySegments.find(row=>row.segmentId===plan.entrySegmentId);
        const labels={top:'上边',bottom:'下边',left:'左边',right:'右边'};
        await page.getByRole('button',{name:labels[edge.side]+' · '+edge.startInches+'–'+edge.endInches+' in',exact:true}).click();
      }
      await page.getByLabel('进场位置，英寸',{exact:true}).fill(String(plan.entryAlongEdgeMilliInches/1000));
    }
    const enter=async(point,label)=>{
      await page.getByLabel('战场 X 坐标，英寸',{exact:true}).fill(String(point.xMilliInches/1000));
      await page.getByLabel('战场 Y 坐标，英寸',{exact:true}).fill(String(point.yMilliInches/1000));
      await page.getByRole('button',{name:label,exact:true}).click();
    };
    for(const point of plan.path)await enter(point,'添加路径点');
    if(plan.placements.length){
      await page.getByRole('button',{name:'放置模式',exact:true}).click();
      for(const point of plan.placements)await enter(point,'放置下一模型');
    }
  } else if(standardMove) {
    await card.getByRole('button',{name:'编辑参数',exact:true}).click();
    await page.getByRole('button',{name:'enemy-model-1',exact:true}).click();
    await page.getByLabel('战场 X 坐标，英寸',{exact:true}).fill('25');
    await page.getByLabel('战场 Y 坐标，英寸',{exact:true}).fill('10');
    await page.getByRole('button',{name:'添加路径点',exact:true}).click();
  } else if(parameterized) {
    await card.getByRole('button',{name:'设置行动',exact:true}).click();
    const form=page.getByTestId('native-action-form');
    const parameterSchema=choice.sourceDomain?.parameterSchema||choice.parameterSchema;
    if(choice.actionType===firebatDeclarationType(item)){
      const fields=await fillWave4NativeFormUiV1(form,choice,item.sourceParameters,before.envelope.state);
      const size=await form.evaluate(el=>({clientWidth:el.clientWidth,scrollWidth:el.scrollWidth}));
      assert.ok(size.scrollWidth<=size.clientWidth+1,'FIREBAT_FLAMER_FORM_HORIZONTAL_OVERFLOW');
      producerFormChecks.push({kind:item.kind,actionType:choice.actionType,viewportWidth:page.viewportSize().width,
        ...size,...fields,nativeIntentOnly:true});
    }
    if(item.flow==='fire-wall-movement')await fillWave4NativeFormUiV1(form,choice,item.sourceParameters,before.envelope.state);
    if(isFireWallOverlap(item)&&choice.actionType==='choose_fire_wall_source'){
      const fields=await fillWave4NativeFormUiV1(form,choice,{fireWallTokenId:item.chosenTokenId},before.envelope.state);
      const size=await form.evaluate(el=>({clientWidth:el.clientWidth,scrollWidth:el.scrollWidth}));
      assert.ok(size.scrollWidth<=size.clientWidth+1,'FIRE_WALL_CHOICE_HORIZONTAL_OVERFLOW');
      producerFormChecks.push({kind:item.kind,actionType:choice.actionType,viewportWidth:page.viewportSize().width,
        ...size,...fields,nativeIntentOnly:true});
    }
    if(item.flow==='fire-wall-charge'||isFireWallCloseRanks(item)&&choice.actionType==='fight'
      ||item.scarabTriggerActionType==='resolve_charge'&&choice.actionType==='resolve_charge'){
      const parameters=choice.fireWallFightParentHash?item.fireWallFightParameters
        :item.scarabTriggerParameters&&choice.actionType==='resolve_charge'?item.scarabTriggerParameters
        :choice.actionType==='resolve_charge'||choice.actionType==='fight'?item.sourceParameters:timingParameters(choice.sourceDomain||choice);
      const fields=await fillWave4NativeFormUiV1(form,choice,parameters,before.envelope.state,{optionalFields:
        item.fireWallCloseRanksDisplacement&&parameters.tokenDisplacements?.length?['tokenDisplacements']:[]});
      const size=await form.evaluate(el=>({clientWidth:el.clientWidth,scrollWidth:el.scrollWidth}));
      assert.ok(size.scrollWidth<=size.clientWidth+1,'CHARGE_OR_FIGHT_FORM_HORIZONTAL_OVERFLOW');
      producerFormChecks.push({kind:item.kind,actionType:choice.actionType,viewportWidth:page.viewportSize().width,...size,...fields,nativeIntentOnly:true});
    }
    if(isScarabDetonationFight(item,choice)||isFireWallSet(item)&&isFireWallMovementProposal(item,choice)
      ||['added-card','added-status-reaction','terran-charge','reaver-siege','tal-darim-variant','slayer-seek','slayer-placement','fire-wall-placement','phase-prism'].includes(item.flow)&&choice.definitionId===item.definitionId){
      const options=item.flow==='slayer-placement'?{optionalFields:['bloodshardTargetUnitId']}:{},
        freshPlacement=!item.respawnSet&&!item.onTableSetReplan&&!isFireWallRoachling(item)&&choice.constraints?.placementCostCommitted
          ?item.sourceParameters.placements.filter(row=>(choice.parameterSchema.placements.exactModelIds??choice.parameterSchema.placements.modelIds).includes(row.modelId)):null,
        parameters=item.respawnSet&&choice.constraints?.placementCostCommitted?item.sourceRespawnReplanParameters:
          freshPlacement?{...item.sourceParameters,leadingModelId:freshPlacement[0].modelId,placements:freshPlacement}:item.sourceParameters;
      assert.ok(parameters,'SIGNED_SET_PLACEMENT_PARAMETERS_REQUIRED');
      if(freshPlacement&&(item.nonEntryEdge||item.anchorPieceId)&&!freshPlacement.some(row=>row.modelId===item.sourceParameters.leadingModelId)){
        freshPlacement[0]={...item.sourceParameters.placements.find(row=>row.modelId===item.sourceParameters.leadingModelId),modelId:parameters.leadingModelId};
      }
      const fields=await fillWave4NativeFormUiV1(form,choice,parameters,before.envelope.state,options),
        size=await form.evaluate(el=>({clientWidth:el.clientWidth,scrollWidth:el.scrollWidth}));
      assert.ok(size.scrollWidth<=size.clientWidth+1,'ADDED_CARD_FORM_HORIZONTAL_OVERFLOW');
      producerFormChecks.push({kind:item.kind,actionType:choice.actionType,viewportWidth:page.viewportSize().width,...size,...fields,nativeIntentOnly:true});
    }
    if(item.flow==='reaver-summon'&&(choice.definitionId===item.definitionId||choice.actionType==='move')){
      const parameters=choice.actionType==='move'?item.sourceStandardMoveParameters:item.sourceParameters;
      const fields=await fillWave4NativeFormUiV1(form,choice,parameters,before.envelope.state);
      const size=await form.evaluate(el=>({clientWidth:el.clientWidth,scrollWidth:el.scrollWidth}));
      assert.ok(size.scrollWidth<=size.clientWidth+1,'SCARAB_FORM_HORIZONTAL_OVERFLOW');
      producerFormChecks.push({kind:item.kind,actionType:choice.actionType,viewportWidth:page.viewportSize().width,
        ...size,...fields,nativeIntentOnly:true});
    }
    if(item.flow==='terran-charge'&&choice.actionType==='resolve_impact'&&parameterSchema.required?.includes('allocations')){
      let raw=choice;while(raw.sourceDomain)raw=raw.sourceDomain;
      const params={allocations:raw.parameterSchema.eligibleModels.map(m=>({modelId:m.modelId,targetUnitId:m.eligibleTargetUnitIds[0],dice:m.impactDice}))};
      const fields=await fillWave4NativeFormUiV1(form,choice,params,before.envelope.state);
      const size=await form.evaluate(el=>({clientWidth:el.clientWidth,scrollWidth:el.scrollWidth}));
      assert.ok(size.scrollWidth<=size.clientWidth+1,'IMPACT_FORM_HORIZONTAL_OVERFLOW');
      producerFormChecks.push({kind:item.kind,actionType:choice.actionType,viewportWidth:page.viewportSize().width,
        ...size,...fields,allocatedModels:params.allocations.length,nativeIntentOnly:true});
    }
    if(['consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow)
      &&choice.definitionId===item.definitionId){
      const params=item.expectedConsumeParameters;
      if(params.coordinate){await form.getByLabel('横向位置（英寸）',{exact:true}).fill(String(params.coordinate.xMilliInches/1000));
        await form.getByLabel('纵向位置（英寸）',{exact:true}).fill(String(params.coordinate.yMilliInches/1000));}
      const models=parameterSchema.sacrificeModelId.enum,index=models.indexOf(params.sacrificeModelId);assert.ok(index>=0);
      await form.getByTestId('native-choice-sacrificeModelId-'+index).click();
      const dimensions=await form.evaluate(el=>({clientWidth:el.clientWidth,scrollWidth:el.scrollWidth}));
      assert.ok(dimensions.scrollWidth<=dimensions.clientWidth+1,'CONSUME_PRODUCER_FORM_HORIZONTAL_OVERFLOW');
      const paymentCardNames=namedConsumePayment?params.paymentCardInstanceIds.map(id=>
        before.envelope.state.cardResources[choice.sideKey].find(card=>card.cardInstanceId===id)?.cardName):null;
      if(paymentCardNames){
        assert.ok(paymentCardNames.every(Boolean));
        const label=paymentCardNames.length?paymentCardNames.join(' + '):'无需支付 / 空选择';
        await form.getByText('支付卡牌：'+label,{exact:true}).waitFor();
      }
      producerFormChecks.push({kind:item.kind,actionType:choice.actionType,viewportWidth:page.viewportSize().width,...dimensions,
        nativeCostAndCardConstants:true,modelChoiceFromNativeEnum:true,...(paymentCardNames?{paymentCardNames}:{})});
    }
    if(item.flow==='detonation-disengage-initiation'&&choice.actionType==='disengage'){
      const params=item.expectedDisengageParameters;let raw=choice;while(raw.sourceDomain)raw=raw.sourceDomain;
      const ids=raw.constraints.modelProfiles.map(m=>m.modelId);
      await form.getByText('领队模型',{exact:true}).locator('..').getByRole('button').nth(ids.indexOf(params.leadingModelId)).click();
      await form.getByText('领队结果',{exact:true}).locator('..').getByRole('button',{name:params.leadingOutcome==='casualty'?'无法摆位（交规则验证）':'摆位',exact:true}).click();
      if(params.leadingOutcome==='placed'){
        assert.equal(params.path.length,1);await form.getByRole('button',{name:'添加领队路径',exact:true}).click();
        await form.getByLabel('横向位置（英寸）',{exact:true}).fill(String(params.path[0].xMilliInches/1000));
        await form.getByLabel('纵向位置（英寸）',{exact:true}).fill(String(params.path[0].yMilliInches/1000));
        for(const [i,p]of params.placements.entries()){
          assert.equal(p.outcome,'casualty');await form.getByRole('button',{name:'添加模型最终站位',exact:true}).click();
          const block=form.getByText(/^模型最终站位 ·/).locator('..'),row=block.getByText('第 '+(i+1)+' 项',{exact:true}).locator('..');
          await row.getByText('模型',{exact:true}).locator('..').getByRole('button').nth(ids.indexOf(p.modelId)).click();
          await row.getByText('摆位结果',{exact:true}).locator('..').getByRole('button',{name:'无法摆位（交规则验证）',exact:true}).click();
        }
      }
    }
    if(item.flow==='coexisting-ocular'&&choice.weaponName==='Firefly Missiles')
      await form.getByText('目标单位',{exact:true}).locator('..').getByRole('button',{name:'creator',exact:true}).click();
    if(item.flow==='tal-darim-overwatch'&&choice.weaponName==='Overcharged Pylon')
      await fillWave4NativeFormUiV1(form,choice,{targetUnitId:'enemy'},before.envelope.state);
    if(!['fire-wall-movement','fire-wall-charge'].includes(item.flow)&&parameterSchema?.required.includes('casualtySelectionHash')){
      const casualty=before.envelope.state.pendingOfficialAutomaticHits?.casualtyDomain;
      let selectionHash=parameterSchema.casualtySelectionHash.enum[0];
      if(item.reserveSetReplan)selectionHash=casualty.legalSelections.find(row=>
        row.casualtyModelIds.includes(item.sourceParameters.leadingModelId))?.selectionHash;
      if(item.respawnSet)selectionHash=casualty.legalSelections.find(row=>
        row.casualtyModelIds.includes(item.originalContactModelId)===Boolean(item.replacementContactModelId)
          &&!row.casualtyModelIds.includes(item.replacementContactModelId))?.selectionHash;
      const index=parameterSchema.casualtySelectionHash.enum.indexOf(selectionHash);
      assert.ok(index>=0,'WEB_CASUALTY_SELECTION_REQUIRED');
      const readable=form.getByTestId('native-choice-casualtySelectionHash-'+index);
      if(process.argv.includes('--readable-casualties')){assert.ok(await readable.count());const label=await readable.innerText();assert.match(label,new RegExp('方案 '+(index+1)+'.*剩余'));assert.ok(!label.includes(selectionHash));
        const dimensions=await form.evaluate(el=>({clientWidth:el.clientWidth,scrollWidth:el.scrollWidth}));assert.ok(dimensions.scrollWidth<=dimensions.clientWidth+1,'CASUALTY_FORM_HORIZONTAL_OVERFLOW');
        readableCasualtyChecks.push({kind:item.kind,revision:before.stateRevision,selectionHash,label,viewportWidth:page.viewportSize().width,...dimensions});}
      if(await readable.count())await readable.click();else await form.getByRole('button',{name:selectionHash,exact:true}).click();
    }
    if(!['fire-wall-movement','fire-wall-charge'].includes(item.flow)&&parameterSchema?.required.includes('casualtyModelIds')){
      const s=before.envelope.state,pending=s.pendingAction?.casualtyDomain?s.pendingAction:s.pendingOfficialAutomaticHits
       ||{targetPieceId:s.pendingOfficialBlastTemplateAttack?.currentAction.targetId,casualtyDomain:s.pendingOfficialBlastTemplateAttack?.currentChance.casualtyDomain};
      const contract=pending.casualtyDomain.selectionContract,ids=[];
      while(ids.length<contract.casualtyCount){
        const guidance=inspectOfficialMultiModelCasualtySelectionV1({targetPieceId:pending.targetPieceId,selectionContract:contract,casualtyModelIds:ids,complete:false});
        assert.equal(guidance.valid,true);
        assert.ok(guidance.legalNextModelIds.length);
        let desiredCasualty=item.entryFromReserves&&guidance.legalNextModelIds.find(id=>
          (id===item.sourceParameters.leadingModelId)===Boolean(item.reserveSetReplan));
        if(item.respawnSet)desiredCasualty=item.replacementContactModelId&&!ids.length
          &&guidance.legalNextModelIds.includes(item.originalContactModelId)?item.originalContactModelId:
          guidance.legalNextModelIds.find(id=>id!==item.originalContactModelId&&id!==item.replacementContactModelId);
        ids.push(desiredCasualty||guidance.legalNextModelIds[0]);
      }
      for(const [index,id]of ids.entries()){
        await form.getByRole('button',{name:'添加移除模型（按顺序）',exact:true}).click();
        const row=form.getByText('第 '+(index+1)+' 项',{exact:true}).locator('..');
        const modelIndex=parameterSchema.casualtyModelIds.items.enum.indexOf(id);assert.ok(modelIndex>=0);
        await row.getByText('模型',{exact:true}).locator('..').getByRole('button').nth(modelIndex).click();
      }
    }
    if(!isFireWallSet(item)&&choice.definitionId==='unit:stalker/blink-movement-phase@1') {
      await form.getByText('领队模型',{exact:true}).locator('..').getByRole('button').first().click();
      await form.getByRole('button',{name:'添加模型最终站位',exact:true}).click();
      await form.getByText('模型',{exact:true}).locator('..').getByRole('button').first().click();
      await form.getByLabel('横向位置（英寸）',{exact:true}).fill('25');
      await form.getByLabel('纵向位置（英寸）',{exact:true}).fill('10');
    }
    if(item.flow==='infantry-burrow'){
      await form.getByText('领队模型',{exact:true}).locator('..').getByRole('button',{name:'actor-model-1',exact:true}).click();
      await form.getByText('进场区段',{exact:true}).locator('..').getByRole('button',{name:'red-entry-1',exact:true}).click();
      for(let index=0;index<item.modelCount;index++){
        await form.getByRole('button',{name:'添加模型最终站位',exact:true}).click();
        const x=form.getByLabel('横向位置（英寸）',{exact:true}).nth(index),row=x.locator('..').locator('..');
        await row.getByText('模型',{exact:true}).locator('..').getByRole('button',{name:'actor-model-'+(index+1),exact:true}).click();
        await x.fill(String(35+index%3*1.31));
        await form.getByLabel('纵向位置（英寸）',{exact:true}).nth(index).fill(String(27+Math.floor(index/3)*1.31));
      }
    }
    if(!isFireWallSet(item)&&!['slayer-seek','slayer-placement','fire-wall-placement'].includes(item.flow)&&await form.getByText('支付卡牌',{exact:true}).count()){
      const payments=form.getByText('支付卡牌',{exact:true}).locator('..');
      if(item.flow==='admiral-exchange'){
        const id='player1-tactical-2';
        const name=before.envelope.state.cardResources[choice.sideKey].find(card=>card.cardInstanceId===id)?.cardName;
        const legacyLabel=payments.getByRole('button',{name:id,exact:true});
        await (name?legacyLabel.or(payments.getByRole('button',{name,exact:true})):legacyLabel).click();
      }
      else await payments.getByRole('button').first().click();
    }
    if(choice.actionType==='choose_universal_carrier_heal')await form.getByRole('button',{name:item.healTarget,exact:true}).click();
    if(item.flow==='admiral-exchange')await form.getByText('友方单位（可跳过）',{exact:true}).locator('..').getByRole('button',{name:'marine',exact:true}).click();
    if(['admiral-exchange','trooper-restoration','stukov-spread'].includes(item.flow)&&choice.actionType==='resolve_characteristic_status_ability')
      await form.getByText('目标单位',{exact:true}).locator('..').getByRole('button',{name:'enemy',exact:true}).click();
    if(item.flow==='munitions-support'&&choice.definitionId==='unit:medic/life-support-any-phase@1'){
      const target=form.getByText('目标单位',{exact:true});
      if(await target.count())await target.locator('..').getByRole('button',{name:'enemy',exact:true}).click();
    }
    if(item.flow==='creep-place'){
      await form.getByLabel('横向位置（英寸）',{exact:true}).fill(String(item.coordinate.xMilliInches/1000));
      await form.getByLabel('纵向位置（英寸）',{exact:true}).fill(String(item.coordinate.yMilliInches/1000));
    }
    if(choice.effectKind==='infestation_transfer')await form.getByRole('button',{name:'recipient',exact:true}).click();
  }
  if(['added-card','added-status-reaction','terran-charge','reaver-summon','reaver-siege','tal-darim-variant'].includes(item.flow)&&choice.definitionId===item.definitionId)await page.getByTestId('native-action-form').getByText('设置行动',{exact:true}).scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(directory,item.kind+'-r'+before.stateRevision+'-form.png')});
  const [response]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/preview')&&r.request().method()==='POST'),
    standardMove||spatialEditor?page.getByRole('button',{name:'提交权威 Preview',exact:true}).click():parameterized?page.getByTestId('native-action-form').getByRole('button',{name:'预览此行动',exact:true}).click()
      :choice.actionType==='decline_summoned_move'?page.getByRole('button',{name:'生成 Preview',exact:true}).click()
      :card.getByRole('button',{name:'生成 Preview',exact:true}).click()]);
  if(namedConsumePayment)assert.deepEqual(response.request().postDataJSON().proposal.parameters.paymentCardInstanceIds,
    item.expectedConsumeParameters.paymentCardInstanceIds);
  const value=await response.json();assert.equal(value.result.ok,true,JSON.stringify(value));
  assert.equal(value.result.preview.core.confirmationPolicy.requiresExplicitHuman,true);
  assert.equal((await current(item)).envelope.stateHash,before.envelope.stateHash);
  await page.getByText('密封 Preview，等待真人确认',{exact:true}).waitFor();
  if(['added-card','added-status-reaction','terran-charge','reaver-summon'].includes(item.flow))await page.getByText('密封 Preview，等待真人确认',{exact:true}).scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(directory,item.kind+'-r'+before.stateRevision+'-preview.png')});
  const [apply,replay]=await Promise.all([
    page.waitForResponse(r=>r.url().endsWith('/apply')&&r.request().method()==='POST'),
    page.waitForResponse(r=>r.url().endsWith('/replay')&&r.request().method()==='GET',{timeout:120000}),
    page.getByRole('button',{name:'确认并应用',exact:true}).click()]);
  assert.equal((await apply.json()).result.ok,true);
  assert.equal((await replay.json()).result.matchesCurrent,true);
  const after=await current(item);assert.equal(after.stateRevision,before.stateRevision+1);
  await page.getByText('verified revision: '+after.stateRevision,{exact:true}).waitFor();
  return{actionType:choice.actionType,definitionId:(item.flow==='scarab-timed-life'?definitionOf(choice):choice.definitionId)||null,sideKey:choice.sideKey,
    stateRevision:after.stateRevision,stateHash:after.envelope.stateHash};
}
try {
  for(const item of service.rooms) {
    const completedRef=path.join(directory,item.kind+'-result.public.json');
    const completed=await fs.readFile(completedRef,'utf8').then(JSON.parse).catch(error=>{if(error.code==='ENOENT')return null;throw error;});
    if(completed&&completed.status!=='needs_completion'&&!reenterCompleted){
      const head=await current(item);assert.equal(head.envelope.stateHash,completed.trace.at(-1).stateHash);
      if(['consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow)){
        assert.ok(!head.envelope.state.pendingCurrentProductRangedSequence&&!head.envelope.state.pendingAction&&!head.envelope.state.selectedRosterActivationWindow,
          'COMPLETED_CONSUME_ORIGINAL_SEQUENCE_STILL_PENDING');
        completed.fullWeaponSequenceAndActivationVerified=true;await atomicWrite(completedRef,JSON.stringify(completed,null,2));
      }
      if(process.argv.includes('--readable-casualties')){assert.ok(Array.isArray(completed.readableCasualtyChecks),'READABLE_CASUALTY_CHECKS_REQUIRED');readableCasualtyChecks.push(...completed.readableCasualtyChecks);}
      producerFormChecks.push(...(completed.producerFormChecks||[]));results.push(completed);continue;
    }
    if(completed&&(completed.status==='needs_completion'||reenterCompleted))producerFormChecks.push(...(completed.producerFormChecks||[]));
    const contexts=await Promise.all([browser.newContext({viewport:item.phoneSide==='player1'?{width:390,height:844}:{width:1500,height:1000}}),
      browser.newContext({viewport:item.phoneSide==='player1'?{width:1500,height:1000}:{width:390,height:844}})]);
    const pages={player1:await contexts[0].newPage(),player2:await contexts[1].newPage()};
    const credentials=JSON.parse(await fs.readFile(path.join(directory,'rooms',item.kind,item.roomId+'.seats.private.json'),'utf8'));
    const errors=[];const trace=[];const auth={};let originalSourceDeathVerified,originalRemovalVerified,scarabInfestedDetonationResult;
    try {
      const head=await current(item);
      let sourceState=head.envelope.state;
      if(item.flow==='fire-wall-movement'&&head.stateRevision===0){
        assert.equal(head.envelope.state.pendingOfficialFireWallMovement.stage,'damage');
        assert.equal(head.envelope.state.pendingOfficialAutomaticHits.stage,'casualty');
      }
      if(resumeConfirmed&&head.stateRevision>0){
        const store=openWave3EngineeringStoreV1({directory:path.join(directory,'rooms',item.kind),filename:'room.sqlite',readOnly:true});
        try{const bundle=await store.loadReplayBundle(item.roomId),receipts=bundle.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt);
          assert.equal(receipts.length,head.stateRevision);
          if(item.fireWallMotionReplan||item.onTableSetReplan||isFireWallRoachling(item)){
            assert.ok(receipts.every(receipt=>receipt.applyingSeatKey==='player2'&&receipt.confirmationProofHash&&receipt.refereeSignature));
            sourceState=bundle.initialEnvelope.state;
          }
          if(item.fireWallCloseRanksReplan||item.fireWallCloseRanksDisplacement||item.fireWallChargeReplan||item.phasePrism)
            sourceState=bundle.initialEnvelope.state;
          trace.push(...receipts.map(r=>({actionType:r.action.actionType,definitionId:definitionOf(r.action)||null,sideKey:r.action.sideKey,
            stateRevision:r.postStateRevision,stateHash:r.postStateHash,restoredFromSignedJournal:true})));
        }finally{store.close();}
      }else assert.equal(head.stateRevision,0,'WEB_TURRET_REQUIRES_FRESH_SIGNED_PREFIX');
      for(const side of ['player1','player2']) {
        const page=pages[side];
        page.setDefaultTimeout(120000);
        page.on('pageerror',error=>errors.push(error.message));
        page.on('request',request=>{if(request.url().startsWith(api)&&request.headers().authorization)auth[side]=request.headers().authorization;});
        const ticket=await fetch(api+item.roomId+'/recovery-tickets',{method:'POST',
          headers:{authorization:'Bearer '+credentials[side].seatToken,'content-type':'application/json'},body:'{}'}).then(r=>r.json());
        assert.equal(ticket.result.ok,true);
        const recovering=page.waitForResponse(r=>r.url().endsWith('/recovery-exchange')&&r.request().method()==='POST');
        await page.goto(service.origin+'/room/'+item.roomId+'#recovery='+encodeURIComponent(ticket.result.recovery.recoveryToken));
        assert.equal((await(await recovering).json()).result.credential.seatKey,side);
        await page.getByTestId('battlefield-map-contract-v1').waitFor({timeout:60000});
      }
      if(reenterCompleted){
        assert.ok(completed&&head.stateRevision===completed.signedActions);
        const owner=head.envelope.state.activeSideKey;
        await legal(pages[owner]);
        await pages[owner].getByText(/LegalSpace hash:\s*[a-f0-9]{64}/).waitFor({timeout:15000});
      }
      const readOnlyScopedReentry=reenterCompleted&&scopedWitnessRooms;
      const afterWallPrefix=item.fireWallCloseRanksReplan||item.fireWallCloseRanksDisplacement||isFireWallRoachling(item);
      const morphPassSeats=item.lastMorphSource?.passSeats;
      let primaryUsed=readOnlyScopedReentry||Boolean(afterWallPrefix&&trace.length)||trace.some(t=>item.definitionId&&t.definitionId===item.definitionId
        ||t.actionType===firebatDeclarationType(item)
        ||isFireWallMovementProposal(item,t)
        ||item.flow==='fire-wall-charge'&&t.actionType==='resolve_charge'
        ||item.flow==='fire-wall-movement'&&t.actionType==='choose_automatic_hits_casualties'),
        producerUsed=trace.some(t=>t.actionType==='disengage'),shotUsed=false,restorationUsed=false;
      for(let step=0;!readOnlyScopedReentry&&step<32;step++) {
        const aggregate=await current(item);const state=aggregate.envelope.state;
        if(primaryUsed&&!state.pendingOfficialPlaguedMunitions&&!state.pendingOfficialUniversalCarrier&&!state.pendingOfficialReactionWindow&&!state.pendingOfficialAutoTurretOverwatch
          &&!state.pendingOfficialInfestationTransfer&&!state.pendingCurrentProductRangedCasualtyChoice&&!state.pendingOfficialAutomaticHits
           &&!state.pendingOfficialHitsPoolChoice&&!state.officialBeforeCasualtyContinuations?.length&&!state.pendingOfficialConsumePayment&&!state.pendingOfficialPaidPlague
           &&!state.pendingOfficialBlastTemplateAttack&&!state.pendingOfficialRavenSeekerPhaseEnd
          &&!state.pendingCorrosiveBileResolution&&!state.pendingSabotageDronePhaseEnd
          &&!state.pendingOfficialPsionicStormAssaultOrder&&!state.pendingOfficialPsionicStormMovementEnd&&!state.pendingOfficialPhotonOvercharge
          &&!state.pendingOfficialAttackTargetReaction&&!state.pendingOfficialRangedAttackDeclaration
          &&!state.pendingCurrentProductRangedSequence&&!state.pendingAction&&!state.pendingOfficialSummonedAction
          &&!state.pendingOfficialScarabDetonation&&!state.pendingOfficialFireWallMovement
          &&(!morphPassSeats||trace.filter(row=>row.actionType==='pass').length===morphPassSeats.length)
          &&(!isFireWallCloseRanks(item)||!state.pendingOfficialMeleePoolChoice)
          &&!state.pendingOfficialFirebatMeleeAttack&&!state.pendingOfficialDisplacedCloseRanksFight
          &&(item.flow!=='scarab-timed-life'||state.round===2&&state.phase==='movement')
          &&(!['added-card','added-status-reaction','terran-charge','reaver-summon','detonation-khassar','detonation-declaration','detonation-target','detonation-delayed','detonation-storm-photon','detonation-disengage','detonation-disengage-initiation','consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow)&&!item.declarationDefinitionId||!state.selectedRosterActivationWindow))break;
        const owner=state.activeSideKey||(item.flow==='scarab-timed-life'&&state.currentProductMatchLifecycle?.step==='determine_initiative'
          ? state.firstPlayerSideKey : null);
        assert.ok(pages[owner]);
        const menu=await legal(pages[owner]);
        if(!primaryUsed&&item.id==='infected-ordinary-move'){assert.ok(!menu.parameterDomains.some(row=>['unit:stalker/blink-movement-phase@1','card:nexus/strategic-recall-any@1'].includes(row.definitionId)));}
        if(!primaryUsed&&item.id==='clean-blink')assert.ok(menu.parameterDomains.some(row=>row.definitionId==='card:nexus/strategic-recall-any@1'));
        const other=owner==='player1'?'player2':'player1';
        if(!primaryUsed&&item.definitionId) {
          const forbidden=await fetch(api+item.roomId+'/legal-space',{method:'POST',
            headers:{authorization:'Bearer '+credentials[other].seatToken,'content-type':'application/json'},body:'{}'}).then(r=>r.json());
          assert.ok(!forbidden.result.ok||!forbidden.result.legalSpace.parameterDomains.some(row=>
            row.definitionId===item.definitionId||isScarabDetonationFight(item,row)));
          if(item.flow==='tal-darim-warp-conduit')assert.ok(!forbidden.result.ok||!forbidden.result.legalSpace.parameterDomains
            .some(row=>row.actionType==='deploy'&&row.pieceId==='reserve'));
          if(isFireWallMotion(item)||isFireWallCloseRanks(item)||isFireWallSet(item))assert.ok(!forbidden.result.ok||!forbidden.result.legalSpace.parameterDomains
            .some(row=>isFireWallProducerDomain(item,row)));
          if(item.fireWallChargeReplan)assert.ok(!forbidden.result.ok||!forbidden.result.legalSpace.parameterDomains
            .some(row=>row.actionType==='resolve_charge'));
          if (item.flow==='scarab-timed-life') assert.ok(!forbidden.result.ok||!forbidden.result.legalSpace.finiteActions
            .some(row=>row.action.actionType==='resolve_unit_timed_life'&&definitionOf(row.action)===item.definitionId));
        }
        let choice;
        if(item.flow==='fire-wall-charge'&&!primaryUsed){
          choice=menu.parameterDomains.find(row=>row.actionType==='resolve_charge');
          assert.ok(choice,'FIRE_WALL_WEB_CHARGE_REQUIRED');
        }else if(isFireWallOverlap(item)&&state.pendingOfficialFireWallMovement?.stage==='choose'){
          choice=menu.parameterDomains.find(row=>row.actionType==='choose_fire_wall_source');
          assert.ok(choice);
          assert.deepEqual(choice.parameterSchema.fireWallTokenId.enum,[item.chosenTokenId,item.retainedTokenId].sort());
          const forbidden=await fetch(api+item.roomId+'/legal-space',{method:'POST',
            headers:{authorization:'Bearer '+credentials[other].seatToken,'content-type':'application/json'},body:'{}'}).then(r=>r.json());
          assert.ok(!forbidden.result.ok||!forbidden.result.legalSpace.parameterDomains.some(row=>row.actionType==='choose_fire_wall_source'));
        }else if((isFireWallMotion(item)||isFireWallSet(item))&&!primaryUsed
          ||(item.reserveSetReplan||item.respawnSet)&&state.pendingOfficialFireWallMovement?.stage==='set'||isFireWallCloseRanks(item)&&
          (!primaryUsed||state.pendingOfficialFireWallMovement?.stage==='fight')){
          choice=menu.parameterDomains.find(row=>isFireWallProducerDomain(item,row));
          assert.ok(choice,'FIRE_WALL_WEB_PRODUCER_REQUIRED');
          if(primaryUsed&&isFireWallCloseRanks(item))assert.deepEqual(choice.parameterSchema.properties.closeRanksMode.enum,['decline']);
          if(item.onTableSetReplan||isFireWallRoachling(item)||primaryUsed&&(item.reserveSetReplan||item.respawnSet)){
            assert.equal(choice.constraints.placementCostCommitted,true);
          }
        }else if(item.flow==='fire-wall-movement'&&!primaryUsed){
          choice=menu.parameterDomains.find(row=>row.actionType==='choose_automatic_hits_casualties');
          assert.ok(choice,'FIRE_WALL_WEB_DEFENDER_CHOICE_REQUIRED');
        }else if(morphPassSeats&&primaryUsed&&!state.pendingOfficialFireWallMovement){
          const passIndex=trace.filter(row=>row.actionType==='pass').length;
          assert.equal(owner,morphPassSeats[passIndex]);
          choice=menu.finiteActions.find(row=>row.action.actionType==='pass')?.action;
          assert.ok(choice,'MORPH_EXPLICIT_PHASE_PASS_REQUIRED');
        }else if(isScarabFlow(item)&&!primaryUsed){
          choice=item.scarabTriggerActionType&&!state.pendingOfficialScarabDetonation
            ?menu.parameterDomains.find(row=>row.actionType===item.scarabTriggerActionType)
            :menu.parameterDomains.find(row=>isScarabDetonationFight(item,row));
          assert.ok(choice,'SCARAB_WEB_TRIGGER_OR_ATTACK_REQUIRED');
        }else if(item.flow==='slayer-seek'&&!primaryUsed){
          choice=menu.parameterDomains.find(row=>{
            const schema=row.parameterSchema,p=item.sourceParameters;
            return row.definitionId===item.definitionId
              &&JSON.stringify(schema.paymentCardInstanceIds.const)===JSON.stringify(p.paymentCardInstanceIds)
              &&schema.targetUnitId.enum.includes(p.targetUnitId)
              &&(schema.seekBloodshedMoveHash.const===p.seekBloodshedMoveHash
                ||schema.seekBloodshedMoveHash.enum?.includes(p.seekBloodshedMoveHash));
          });
          assert.ok(choice,'SLAYER_SEEK_SIGNED_PARAMETER_DOMAIN_REQUIRED');
        }else if(['consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow)&&!primaryUsed)choice=menu.parameterDomains.find(row=>{
          const schema=row.sourceDomain?.parameterSchema||row.parameterSchema,p=item.expectedConsumeParameters;
          return row.definitionId===item.definitionId&&schema.sacrificePieceId?.const===p.sacrificePieceId
            &&(!p.biomassToSpend||schema.biomassToSpend?.const===p.biomassToSpend)
            &&JSON.stringify(schema.paymentCardInstanceIds.const)===JSON.stringify(p.paymentCardInstanceIds);});
        else if(item.flow==='detonation-disengage-initiation'&&!producerUsed)choice=menu.parameterDomains.find(row=>row.actionType==='disengage'&&row.pieceId==='actor');
        else if(item.flow==='tal-darim-warp-conduit'&&!primaryUsed)choice=menu.parameterDomains.find(row=>row.actionType==='deploy'&&row.pieceId==='reserve');
        else if(item.flow==='scarab-timed-life'&&!primaryUsed) {
          choice=menu.finiteActions.find(row=>row.action.actionType==='resolve_unit_timed_life'
            &&definitionOf(row.action)===item.definitionId)?.action;
          assert.ok(choice,'SCARAB_TIMED_LIFE_WEB_ACTION_REQUIRED');
        }
        else if(!primaryUsed)choice=menu.parameterDomains.find(row=>item.id==='infected-ordinary-move'?row.actionType==='move'&&row.pieceId==='enemy':item.id==='clean-blink'?row.definitionId==='unit:stalker/blink-movement-phase@1':item.id==='clean-recall'?row.definitionId==='card:nexus/strategic-recall-any@1':row.definitionId===item.definitionId);
        else if((item.flow==='reaver-summon'||isFireWallSummon(item))&&state.pendingOfficialSummonedAction?.purpose==='immediate_move'){
          choice=item.declineChildMove||isFireWallSummon(item)?menu.finiteActions.find(row=>row.action.actionType==='decline_summoned_move')?.action
            :menu.parameterDomains.find(row=>row.actionType==='move'&&state.pendingOfficialSummonedAction.childPieceIds.includes(row.pieceId));
          assert.ok(choice,'SCARAB_NATIVE_MOVE_OR_DECLINE_REQUIRED');
        }
        else if(item.flow==='consume-plague-initiation')choice=menu.parameterDomains.find(row=>row.effectKind==='before_casualty_detonation');
        else if(['detonation-nested','bio-kill-switch','detonation-template','detonation-outside','detonation-overwatch','detonation-khassar','detonation-declaration','detonation-target','detonation-delayed','detonation-storm-photon','detonation-disengage','detonation-disengage-initiation','consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow))choice=menu.parameterDomains.find(row=>row.effectKind==='before_casualty_detonation');
        else if((item.flow==='corrode-restoration'||item.flow==='added-status-reaction'&&item.id==='parasite-restoration')&&!restorationUsed)choice=menu.parameterDomains.find(row=>row.definitionId==='unit:medic/restoration-any-phase@1');
        else if((item.kind==='ocular-use'||item.flow==='coexisting-ocular')&&!shotUsed)choice=menu.parameterDomains.find(row=>row.weaponName==='Firefly Missiles');
        else if(item.flow==='tal-darim-overwatch'&&!shotUsed)choice=menu.parameterDomains.find(row=>row.weaponName==='Overcharged Pylon');
        else if((item.kind==='growing-restoration-exception'||item.flow==='carrier-restoration'||item.flow==='trooper-restoration')&&!restorationUsed)choice=menu.parameterDomains.find(row=>row.definitionId==='unit:medic/restoration-any-phase@1'||item.flow==='carrier-restoration'&&row.effectKind==='infestation_transfer');
        if(firebatDeclarationType(item)&&!primaryUsed){
          choice=menu.parameterDomains.find(row=>row.actionType===firebatDeclarationType(item));
          assert.ok(choice,'WEB_FIREBAT_FLAMER_DECLARATION_REQUIRED');
        }
        if(!choice&&state.pendingCurrentProductRangedSequence){
          choice=menu.finiteActions.find(row=>row.action.actionType==='finish_ranged_attack_sequence')?.action;
          assert.ok(choice,'WEB_ORIGINAL_WEAPON_SEQUENCE_COMPLETION_REQUIRED');
        }
        choice ||= menu.parameterDomains.find(row=>row.actionType==='pass_reaction_family_window')
          ||menu.parameterDomains.find(row=>row.actionType==='finish_activation')||menu.parameterDomains[0];
        const schema=choice?.sourceDomain?.parameterSchema||choice?.parameterSchema;
        let parameterized=Boolean(schema?.required?.length);
        if(!choice){choice=menu.finiteActions[0]?.action;parameterized=false;}
        assert.ok(choice,'WEB_TURRET_SUCCESSOR_MISSING:'+JSON.stringify(menu));
        const accepted=await operate(pages[owner],item,choice,parameterized);
        trace.push(accepted);
        if(!primaryUsed&&isFireWallMovementProposal(item,choice)&&!item.fireWallMotionReplan&&!item.onTableSetReplan&&!afterWallPrefix){
          const held=(await current(item)).envelope.state,actor=held.pieces.find(piece=>piece.id===item.fireWallMovingUnitId);
          const original=state.pieces.find(piece=>piece.id===item.fireWallMovingUnitId);
          assert.equal(held.pendingOfficialFireWallMovement.stage,isFireWallOverlap(item)?'choose':'damage');
          if(isFireWallOverlap(item)){
            assert.equal(held.pendingOfficialAutomaticHits,undefined);
            assert.ok(held.board.tokens.some(token=>token.tokenId===item.chosenTokenId));
            assert.ok(held.board.tokens.some(token=>token.tokenId===item.retainedTokenId));
          }
          assert.deepEqual(actor.models,original.models);
          assert.equal(actor.isInReserves,original.isInReserves);
          if(isFireWallGeneratedSet(item)){
            const child=held.pieces.find(piece=>piece.id===item.expectedChildId);
            assert.ok(child&&!child.isOnField&&!child.isInReserves);
            assert.ok(child.models.every(model=>!model.isOnField&&model.xInches===undefined&&model.yInches===undefined));
            assert.equal(held.pendingOfficialSummonedAction,undefined);
            assert.equal(held.selectedRosterActivationWindow.pieceId,item.fireWallMovingUnitId);
          }
          if(item.respawnSet){
            assert.ok(actor.isOnField&&!actor.isInReserves);
            assert.ok(actor.models.find(model=>model.id===item.expectedRespawnedModelId).isDestroyed);
            assert.deepEqual(held.pendingOfficialAutomaticHits.automaticHits.targetUnitIds,[actor.id]);
          }
          if(item.entryFromReserves){
            assert.equal(actor.isOnField,false);
            assert.ok(actor.isInReserves);
            assert.equal(held.reserveManifestBySide[actor.sideKey].find(row=>row.pieceId===actor.id).deploymentStatus,
              'in_reserves_awaiting_legal_deploy');
            assert.equal(held.officialRoundSupplyState.onTableSupplyBySide[actor.sideKey],state.officialRoundSupplyState.onTableSupplyBySide[actor.sideKey]);
          }
        }
        if(choice.actionType==='disengage')producerUsed=true;
        if(item.definitionId&&accepted.definitionId===item.definitionId||isScarabDetonationFight(item,choice)||item.flow==='tal-darim-warp-conduit'&&choice.actionType==='deploy'
          ||choice.actionType===firebatDeclarationType(item)
          ||isFireWallMovementProposal(item,choice)
          ||item.flow==='fire-wall-charge'&&choice.actionType==='resolve_charge'
          ||item.flow==='fire-wall-movement'&&choice.actionType==='choose_automatic_hits_casualties'
          ||['infected-ordinary-move','clean-blink','clean-recall'].includes(item.id))primaryUsed=true;
        if(['Firefly Missiles','Overcharged Pylon'].includes(choice.weaponName))shotUsed=true;
        if(choice.definitionId==='unit:medic/restoration-any-phase@1')restorationUsed=true;
      }
      const final=await current(item);assert.ok(primaryUsed);
      if(reenterCompleted)assert.equal(final.envelope.stateHash,head.envelope.stateHash);
      if(item.flow==='fire-wall-charge'){
        const state=final.envelope.state,events=await signedEvents(item);
        const trigger=events.findIndex(event=>event.type==='fire_wall_triggered_before_movement');
        const damage=events.findIndex(event=>event.type==='automatic_hits_damage'&&event.sourceDefinitionId===item.definitionId);
        const charge=events.findIndex(event=>event.type==='charge_succeeded');
        const suppressed=events.find(event=>event.type==='fire_wall_charge_impact_suppressed');
        assert.ok(charge>=0&&suppressed);
        if(item.fireWallChargeReplan){
          const original=sourceState.pendingOfficialFireWallMovement;
          assert.equal(original.stage,'replan');
          assert.equal(trigger,-1);
          assert.equal(damage,-1);
          assert.equal(events[charge].chargeRoll,item.fireWallChargeReplan.chargeRoll);
          assert.equal(suppressed.movementHash,original.movementHash);
          assert.equal(state.pendingOfficialTerranChargeImpact,undefined);
          const ledBy=sourceState.pendingAction.chargePlan.leadingModelId;
          const actor=state.pieces.find(piece=>piece.id===events[charge].pieceId);
          const living=actor.models.filter(model=>!model.isDestroyed);
          const endpoints=[{modelId:ledBy,...item.sourceParameters.path.at(-1)},...item.sourceParameters.placements];
          assert.deepEqual(living.map(row=>row.id).sort(),endpoints.map(row=>row.modelId).sort());
          for(const endpoint of endpoints){
            const model=living.find(row=>row.id===endpoint.modelId);
            assert.deepEqual([model.xInches,model.yInches],[endpoint.xMilliInches/1000,endpoint.yMilliInches/1000]);
          }
        }else{
          assert.ok(trigger>=0&&damage>trigger&&charge>damage);
          assert.equal(events[damage].stages.armourRolls.length,5);
          assert.equal(suppressed.movementHash,events[trigger].movementHash);
        }
        assert.equal(suppressed.chargeResolutionPlanHash,events[charge].chargeResolutionPlanHash);
        assert.equal(state.pendingAction,undefined);
        assert.equal(state.pendingOfficialFireWallMovement,undefined);
        assert.ok(!state.board.tokens.some(token=>token.tokenKind==='fire_wall'));
      }else if(isFireWallRoachling(item)){
        const state=final.envelope.state,events=await signedEvents(item);
        const before=sourceState.pieces.find(piece=>piece.id===item.expectedChildId);
        const child=state.pieces.find(piece=>piece.id===item.expectedChildId);
        assert.ok(!before.isOnField&&!before.isInReserves&&child.isOnField&&child.isSummoned);
        assert.equal(before.currentModels,1);
        assert.equal(child.currentModels,before.currentModels);
        assert.deepEqual(child.destroyedModelIds,before.destroyedModelIds);
        assert.equal(child.currentSupply,0);
        assert.equal(child.lastLeadingModelId,item.sourceParameters.placementPlan.leadingModelId);
        assert.equal(child.summonParentPieceId,item.fireWallMovingUnitId);
        assert.equal(events.filter(event=>event.type==='summoned_unit_deployed').length,1);
        assert.ok(events.some(event=>event.type==='fire_wall_set_resumed'&&event.originalSummonPlanHash));
        assert.ok(events.every(event=>!['ability_resource_paid','tactical_card_exhausted','automatic_hits_damage','special_ability_resolved'].includes(event.type)));
        assert.equal(state.pendingOfficialFireWallMovement,undefined);
      }else if(item.phasePrism){
        const {actorId,targetPieceId,withWall,wounded}=item.phasePrism;
        const state=final.envelope.state,events=await signedEvents(item);
        const actor=state.pieces.find(piece=>piece.id===actorId);
        const target=state.pieces.find(piece=>piece.id===targetPieceId);
        const trigger=events.findIndex(event=>event.type==='fire_wall_triggered_before_movement'&&event.phasePrismDefinitionId===item.definitionId);
        const damage=events.findIndex(event=>event.type==='automatic_hits_damage'&&event.targetId===actorId);
        const placement=events.findIndex(event=>event.type==='special_unit_deployed'&&event.pieceId===actorId);
        const returned=events.findIndex(event=>event.type==='unit_returned_to_reserves'&&event.pieceId===targetPieceId);
        const finished=events.filter(event=>event.type==='unit_activation_finished'&&event.pieceId===actorId&&event.reason==='phase_prism');
        const originalActor=sourceState.pieces.find(piece=>piece.id===actorId);
        const [originalModel]=originalActor.models;
        if(wounded)assert.equal(originalModel.remainingWounds,1);
        assert.equal(finished.length,1);
        if(withWall)assert.ok(trigger>=0&&damage>trigger);
        else assert.deepEqual([trigger,damage],[-1,-1]);
        const damageTotal=damage===-1?0:events[damage].stages.totalDamage;
        if(damageTotal>=originalModel.remainingWounds){
          assert.deepEqual([placement,returned],[-1,-1]);
          const cancelled=events.findIndex(event=>event.type==='phase_prism_cancelled_before_placement'&&event.pieceId===actorId);
          assert.ok(cancelled>damage&&events.indexOf(finished[0])>cancelled);
          assert.ok(actor.isDestroyed&&!actor.isOnField&&target.isOnField&&!target.isInReserves);
        }else{
          assert.ok(placement>damage&&returned>placement&&events.indexOf(finished[0])>returned);
          assert.ok(actor.isOnField&&!actor.isInReserves&&target.isInReserves&&!target.isOnField);
          const [placed]=actor.models;
          const [position]=item.sourceParameters.placementPlan.placements;
          assert.deepEqual([placed.xInches,placed.yInches],[position.xMilliInches/1000,position.yMilliInches/1000]);
          assert.equal(placed.remainingWounds,originalModel.remainingWounds-damageTotal);
        }
        assert.equal(state.activeSideKey,'player1');
        assert.equal(state.pendingOfficialFireWallMovement,undefined);
        assert.equal(state.unitLifecycleUseHistory.filter(row=>row.definitionId===item.definitionId).length,1);
        assert.ok(producerFormChecks.some(row=>row.kind===item.kind&&row.viewportWidth===390));
      }else if(isFireWallMorph(item)){
        const state=final.envelope.state,events=await signedEvents(item);
        const child=state.pieces.find(piece=>piece.id===item.expectedChildId);
        const source=state.pieces.find(piece=>piece.id===item.fireWallMovingUnitId);
        const trigger=events.findIndex(row=>row.type==='fire_wall_triggered_before_movement'&&row.morphDefinitionId===item.placementDefinitionId);
        const damage=events.findIndex(row=>row.type==='automatic_hits_damage'&&row.targetId===child.id);
        const morph=events.findIndex(row=>row.type==='model_morphed'&&row.createdPieceId===child.id);
        assert.ok(trigger>=0&&damage>trigger&&morph>damage);
        assert.equal(events[morph].sourceModelId,item.sourceModelId);
        assert.equal(events[morph].enemyKillCredit,0);
        assert.deepEqual(source.morphedModelIds,[item.sourceModelId]);
        assert.equal(source.currentModels,item.lastMorphSource?0:2);
        assert.ok(child.isMorphed&&child.isOnField&&!child.isInReserves);
        assert.equal(child.damageMarker,events[damage].postDamageMarker);
        assert.equal(child.officialMorphActivationLock.round,state.round);
        assert.equal(state.unitLifecycleUseHistory.filter(row=>row.definitionId===item.placementDefinitionId).length,1);
        assert.equal(state.pendingOfficialFireWallMovement,undefined);
        if(item.lastMorphSource){
          const expected=item.lastMorphSource;
          const finished=events.filter(event=>event.type==='unit_activation_finished'&&event.pieceId===source.id);
          assert.equal(finished.length,1);
          assert.equal(finished[0].reason,'source_fully_morphed');
          assert.ok(events.indexOf(finished[0])>morph);
          assert.ok(source.isDestroyed&&!source.isOnField);
          assert.deepEqual(source.destroyedModelIds,expected.priorCasualtyModelIds);
          assert.equal(events[morph].sourceSupplyBefore,expected.sourceSupplyBefore);
          assert.equal(events[morph].sourceSupplyAfter,0);
          assert.ok(!events.some(event=>event.type==='supply_loss_recorded'&&event.unitId===source.id));
          assert.equal(state.selectedRosterActivationWindow,undefined);
          if(expected.passSeats){
            const passes=(await signedReceipts(item)).filter(row=>row.action.actionType==='pass');
            assert.deepEqual(passes.map(row=>row.applyingSeatKey),expected.passSeats);
            assert.ok(passes.every((row,index)=>row.events.some(event=>event.type==='pass'&&event.passKind==='mandatory'
              &&event.sideKey===expected.passSeats[index]&&event.firstPass===(index===0))));
            assert.ok(events.indexOf(finished[0])<events.findIndex(row=>row.type==='pass'));
            assert.equal(state.phase,expected.nextPhase);
            assert.equal(state.firstPassSideByPhase.movement,expected.passSeats[0]);
          }else{
            assert.equal(state.activeSideKey,expected.nextSideKey);
            const next=await legal(pages[state.activeSideKey]);
            assert.ok(next.parameterDomains.some(row=>row.actionType==='move'&&row.pieceId==='ally'));
          }
        }
      }else if(isFireWallSpecialSet(item)){
        const state=final.envelope.state,events=await signedEvents(item),child=state.pieces.find(piece=>piece.id===item.expectedChildId);
        const trigger=events.findIndex(event=>event.type==='fire_wall_triggered_before_movement'
          &&event.specialSetDefinitionId===item.placementDefinitionId);
        const damage=events.findIndex(event=>event.type==='automatic_hits_damage'&&event.targetId===child.id);
        const placement=events.findIndex(event=>event.type==='special_unit_deployed'&&event.pieceId===child.id);
        const destruction=events.findIndex(event=>event.type==='special_unit_destroyed_before_deployment'&&event.pieceId===child.id);
        const payments=events.filter(event=>event.type===item.specialSetPayment);
        assert.equal(payments.length,1);
        assert.ok(trigger>=0&&events.indexOf(payments[0])<trigger&&damage>trigger);
        assert.equal(events[damage].stages.armourRolls.length,5);
        assert.ok(!child.isInReserves&&!state.pendingOfficialFireWallMovement);
        assert.equal(state.selectedRosterActivationWindow.pieceId,item.fireWallMovingUnitId);
        if(child.isDestroyed)assert.ok(placement===-1&&destruction>damage&&!child.isOnField);
        else {
          assert.ok(placement>damage&&child.isOnField&&destruction===-1);
          assert.equal(child.damageMarker,events[damage].postDamageMarker);
          assert.equal(child.specialDeploymentSourceDefinitionId,item.placementDefinitionId);
          if(item.placementDefinitionId==='card:khalai/pylon-warp-in-any@1'){
            assert.equal(child.specialAbilitiesSuppressedUntilRoundEnd,true);
          }
          assert.equal(child.models[0].xInches,item.sourceParameters.coordinate.xMilliInches/1000);
          assert.equal(child.models[0].yInches,item.sourceParameters.coordinate.yMilliInches/1000);
        }
      }else if(isFireWallSummon(item)){
        const state=final.envelope.state,events=await signedEvents(item),child=state.pieces.find(piece=>piece.id===item.expectedChildId);
        const trigger=events.findIndex(event=>event.type==='fire_wall_triggered_before_movement');
        const damage=events.findIndex(event=>event.type==='automatic_hits_damage'&&event.targetId===child.id);
        const place=events.findIndex(event=>event.type==='summoned_unit_deployed'&&event.pieceId===child.id);
        assert.ok(trigger>=0&&damage>trigger);
        assert.equal(events[trigger].summonDefinitionId,item.placementDefinitionId);
        assert.equal(events[damage].stages.armourRolls.length,5);
        if(item.holoDecoy){
          const payments=events.filter(event=>event.type==='ability_resource_paid'
            &&event.exhaustedCardInstanceIds.includes('faction:player2'));
          assert.equal(payments.length,1);
          assert.equal(payments[0].resourceType,'CP');
          assert.equal(payments[0].resourceCost,1);
          assert.ok(events.indexOf(payments[0])<trigger);
          assert.equal(canOfficialUnitBeAbilityTargetV1(state,child),false);
        }else assert.equal(events[damage].stages.evadeEligible,true);
        assert.ok(!child.isInReserves&&!state.pendingOfficialFireWallMovement&&!state.pendingOfficialSummonedAction);
        assert.equal(state.selectedRosterActivationWindow.pieceId,item.fireWallMovingUnitId);
        if(child.isDestroyed){
          assert.ok(place===-1&&!child.isOnField);
          assert.ok(events.some(event=>event.type==='summoned_unit_destroyed_before_deployment'&&event.pieceId===child.id));
        }else{
          assert.ok(place>damage&&child.isOnField&&child.isSummoned);
          assert.equal(child.damageMarker,events[damage].postDamageMarker);
          assert.ok(trace.some(row=>row.actionType==='decline_summoned_move'));
        }
      }else if(item.respawnSet){
        const state=final.envelope.state,events=await signedEvents(item);
        const actor=state.pieces.find(piece=>piece.id===item.fireWallMovingUnitId);
        const sourcePayment=item.paidWith==='BM'?'ability_resource_paid':'tactical_card_exhausted';
        const trigger=events.findIndex(event=>event.type==='fire_wall_triggered_before_movement'&&event.respawnDefinitionId===item.placementDefinitionId);
        const damage=events.findIndex(event=>event.type==='automatic_hits_damage'&&event.targetId===actor.id);
        const place=events.findIndex(event=>event.type==='models_respawned'&&event.pieceId===actor.id);
        const payment=events.filter(event=>event.type===sourcePayment);
        assert.equal(payment.length,1);
        assert.ok(events.indexOf(payment[0])<trigger&&trigger>=0&&damage>trigger);
        assert.equal(events[damage].stages.armourRolls.length,5);
        assert.ok(!events[damage].casualtyModelIds.includes(item.expectedRespawnedModelId));
        assert.equal(actor.isDestroyed,item.expectedRespawnUnitDestroyed);
        assert.equal(state.pendingOfficialFireWallMovement,undefined);
        assert.equal(state.unitLifecycleUseHistory.filter(row=>row.definitionId===item.placementDefinitionId).length,1);
        if(actor.isDestroyed)assert.equal(place,-1);
        else {
          assert.ok(place>damage&&actor.models.find(model=>model.id===item.expectedRespawnedModelId).isOnField);
          assert.deepEqual(events[place].returnedModelIds,[item.expectedRespawnedModelId]);
        }
        if(item.replacementContactModelId){
          const replan=events.findIndex(event=>event.type==='fire_wall_set_replan_required');
          assert.ok(replan>damage&&place>replan&&events[damage].casualtyModelIds.includes(item.originalContactModelId));
          const placementLog=state.log.findLast(row=>row.events.some(event=>event.type==='models_respawned'));
          assert.equal(placementLog.action.unitLifecyclePlan.canonicalParameters.placementPlan.placements[0].contactModelId,
            item.replacementContactModelId);
        }
      }else if(item.onTableSetReplan){
        const {oldLeaderId,newLeaderId}=item.onTableSetReplan;
        const state=final.envelope.state;
        const unit=state.pieces.find(piece=>piece.id===item.fireWallMovingUnitId);
        const original=sourceState.pieces.find(piece=>piece.id===unit.id);
        assert.equal(sourceState.pendingOfficialFireWallMovement.stage,'set');
        assert.ok(original.isOnField&&!original.isInReserves);
        assert.ok(original.models.find(model=>model.id===oldLeaderId).isDestroyed);
        const receipts=await signedReceipts(item);
        assert.equal(receipts.length,1);
        const [receipt]=receipts;
        assert.equal(receipt.applyingSeatKey,unit.sideKey);
        assert.equal(unit.sideKey,item.phoneSide);
        assert.ok(receipt.confirmationProofHash&&receipt.refereeSignature);
        assert.deepEqual(receipt.events.map(event=>event.type),['relocation_ability_resolved','fire_wall_set_resumed']);
        assert.equal(receipt.events[0].leadingModelId,newLeaderId);
        assert.equal(unit.lastLeadingModelId,newLeaderId);
        assert.ok(unit.isOnField&&!unit.isInReserves);
        assert.deepEqual(unit.models.filter(model=>model.isOnField&&!model.isDestroyed).map(model=>model.id),[newLeaderId]);
        const survivor=unit.models.find(model=>model.id===newLeaderId);
        const [{xMilliInches,yMilliInches}]=item.sourceParameters.placements;
        assert.deepEqual([survivor.xInches,survivor.yInches],[xMilliInches/1000,yMilliInches/1000]);
        assert.deepEqual(state.cardResources[unit.sideKey],sourceState.cardResources[unit.sideKey]);
        assert.equal(state.officialRoundSupplyState.onTableSupplyBySide[unit.sideKey],
          sourceState.officialRoundSupplyState.onTableSupplyBySide[unit.sideKey]);
        assert.equal(state.pendingOfficialFireWallMovement,undefined);
      }else if(isFireWallSet(item)&&!isFireWallOverlap(item)){
        const state=final.envelope.state,events=await signedEvents(item);
        const sourcePayment=item.protossWarpGate?'tactical_card_exhausted':'ability_source_card_exhausted';
        const paymentEvents=events.filter(event=>['relocation_resource_paid',sourcePayment].includes(event.type));
        const trigger=events.findIndex(event=>event.type==='fire_wall_triggered_before_movement');
        const damage=events.findIndex(event=>event.type==='automatic_hits_damage'&&event.sourceDefinitionId===item.definitionId);
        const placeType=item.protossWarpGate?'non_entry_edge_ground_deployed':'relocation_ability_resolved';
        const place=events.findIndex(event=>event.type===placeType&&event.definitionId===item.placementDefinitionId);
        assert.ok(trigger>=0&&damage>trigger&&place>damage);
        assert.equal(paymentEvents.length,item.paidWith==='none'?0:1);
        if(paymentEvents.length){
          assert.equal(paymentEvents[0].type,item.paidWith==='PE'?'relocation_resource_paid':sourcePayment);
          assert.ok(events.indexOf(paymentEvents[0])<trigger);
        }
        assert.equal(events[trigger].leadingPathSegment,null);
        assert.equal(state.pendingOfficialFireWallMovement,undefined);
        assert.ok(!state.board.tokens.some(token=>token.tokenKind==='fire_wall'));
        if(item.entryFromReserves){
          const unit=state.pieces.find(row=>row.id===item.fireWallMovingUnitId);
          assert.equal(events[place].deploymentResolved,true);
          assert.ok(unit.isOnField&&!unit.isInReserves&&unit.activatedPhases.movement);
          assert.equal(state.reserveManifestBySide[unit.sideKey].find(row=>row.pieceId===unit.id).deploymentStatus,'deployed');
          const allySupply=item.anchorPieceId?state.pieces.find(row=>row.id===item.anchorPieceId).currentSupply:0;
          assert.equal(state.officialRoundSupplyState.onTableSupplyBySide[unit.sideKey],unit.currentSupply+allySupply);
          assert.equal(state.officialRoundSupplyState.reserveSupplyBySide[unit.sideKey],0);
        }
        if(item.reserveSetReplan){
          const replan=events.findIndex(event=>event.type==='fire_wall_set_replan_required');
          const originalLeader=item.sourceParameters.leadingModelId;
          assert.ok(replan>damage&&place>replan&&events[damage].casualtyModelIds.includes(originalLeader));
          assert.notEqual(events[place].leadingModelId,originalLeader);
        }
      }else if(isFireWallCloseRanks(item)){
        const state=final.envelope.state,events=await signedEvents(item);
        if(item.fireWallCloseRanksDisplacement){
          const {tokenId}=item.fireWallCloseRanksDisplacement;
          const original=sourceState.board.tokens.find(token=>token.tokenId===tokenId);
          const placed=state.board.tokens.find(token=>token.tokenId===tokenId);
          const move=events.findIndex(event=>event.type==='close_ranks_movement_committed');
          const displaced=events.findIndex(event=>event.type==='battlefield_token_displaced'&&event.tokenId===tokenId);
          const attack=events.findIndex(event=>event.type==='close_combat_attack'&&event.pieceId===item.fireWallMovingUnitId);
          const [{coordinate:{xMilliInches,yMilliInches}}]=item.fireWallFightParameters.tokenDisplacements;
          assert.equal(sourceState.pendingOfficialFireWallMovement.stage,'fight');
          assert.equal(sourceState.pendingOfficialFireWallMovement.closeRanksCommitted,false);
          assert.ok(original&&placed&&placed.tokenHash!==original.tokenHash);
          assert.deepEqual(placed.coordinate,{x:xMilliInches/1000,y:yMilliInches/1000});
          assert.ok(move>=0&&displaced>move&&attack>displaced);
          assert.equal(events.filter(event=>event.type==='battlefield_token_displaced').length,1);
          assert.ok(!events.some(event=>event.type==='automatic_hits_damage'||event.type==='fire_wall_triggered_before_movement'));
          const receipts=await signedReceipts(item);
          assert.equal(receipts[0].applyingSeatKey,item.phoneSide);
          assert.equal(receipts[0].action.chance,undefined);
          assert.ok(receipts.every(receipt=>receipt.refereeSignature&&receipt.confirmationProofHash));
          assert.equal(state.pendingOfficialDisplacedCloseRanksFight,undefined);
        }else if(item.fireWallCloseRanksReplan){
          const {oldLeaderId,newLeaderId}=item.fireWallCloseRanksReplan;
          const original=sourceState.pieces.find(piece=>piece.id===item.fireWallMovingUnitId);
          const mover=state.pieces.find(piece=>piece.id===original.id);
          const survivor=mover.models.find(model=>model.id===newLeaderId);
          const [{xMilliInches,yMilliInches,elevation,supportTerrainIds}]=item.fireWallFightParameters.path;
          assert.equal(sourceState.pendingOfficialFireWallMovement.stage,'fight');
          assert.equal(sourceState.pendingOfficialFireWallMovement.closeRanksCommitted,false);
          assert.ok(original.models.find(model=>model.id===oldLeaderId).isDestroyed);
          assert.ok(mover.models.find(model=>model.id===oldLeaderId).isDestroyed);
          assert.equal(mover.lastLeadingModelId,newLeaderId);
          assert.deepEqual([survivor.xInches,survivor.yInches],[xMilliInches/1000,yMilliInches/1000]);
          assert.equal(survivor.elevation,elevation);
          assert.deepEqual(survivor.supportTerrainIds,supportTerrainIds);
          const receipts=await signedReceipts(item);
          assert.equal(receipts[0].applyingSeatKey,item.phoneSide);
          assert.ok(receipts.every(receipt=>receipt.refereeSignature&&receipt.confirmationProofHash));
          let intent=receipts[0].action;
          while(intent&&!intent.fireWallFightContinuation)intent=intent.sourceAction;
          assert.ok(intent?.fireWallFightContinuation);
          const parameters=intent.fireWallFightContinuation.parameters;
          const path=parameters.path.map(point=>({elevation:'ground',supportTerrainIds:[],...point}));
          assert.deepEqual({...parameters,path},item.fireWallFightParameters);
          assert.equal(events.filter(event=>event.type==='close_combat_attack'&&event.pieceId===mover.id).length,1);
          assert.ok(!events.some(event=>event.type==='automatic_hits_damage'||event.type==='fire_wall_triggered_before_movement'));
        }else{
          const trigger=events.findIndex(event=>event.type==='fire_wall_triggered_before_movement');
          const damage=events.findIndex(event=>event.type==='automatic_hits_damage');
          const move=events.findIndex(event=>event.type==='close_ranks_movement_committed');
          const attack=events.findIndex(event=>event.type==='close_combat_attack'&&event.pieceId===item.fireWallMovingUnitId);
          assert.ok(trigger>=0&&damage>trigger&&move>damage&&attack>move);
          assert.equal(events[damage].stages.armourRolls.length,5);
          assert.equal(events[move].attackDiceRolled,false);
        }
        assert.equal(state.pendingOfficialFireWallMovement,undefined);
        assert.equal(state.pendingOfficialMeleePoolChoice,undefined);
        assert.ok(!state.board.tokens.some(token=>token.tokenKind==='fire_wall'));
      }else if(isFireWallOverlap(item)){
        const state=final.envelope.state,events=await signedEvents(item);
        const choiceIndex=events.findIndex(event=>event.type==='fire_wall_source_chosen');
        const trigger=events.findIndex(event=>event.type==='fire_wall_triggered_before_movement');
        const damage=events.findIndex(event=>event.type==='automatic_hits_damage');
        assert.ok(choiceIndex>=0&&trigger>choiceIndex&&damage>trigger);
        assert.equal(events[choiceIndex].chosenTokenId,item.chosenTokenId);
        assert.equal(events[choiceIndex].chosenBySideKey,item.phoneSide);
        assert.deepEqual(events[choiceIndex].retainedTokenIds,[item.retainedTokenId]);
        assert.equal(events[trigger].tokenId,item.chosenTokenId);
        assert.equal(events.filter(event=>event.type==='automatic_hits_damage').length,1);
        assert.equal(events[damage].sideKey,item.expectedWallSourceSideKey);
        assert.equal(events[damage].stages.armourRolls.length,5);
        assert.equal(state.pendingOfficialFireWallMovement,undefined);
        assert.deepEqual(state.board.tokens.filter(token=>token.tokenKind==='fire_wall').map(token=>token.tokenId),[item.retainedTokenId]);
        const mover=state.pieces.find(piece=>piece.id===item.fireWallMovingUnitId);
        assert.equal(mover.isDestroyed,item.destroyedBeforeMovement);
        if(!mover.isDestroyed){
          const target=item.sourceParameters.path?.at(-1)??item.sourceParameters.placements.at(-1);
          assert.equal(mover.models[0].xInches,target.xMilliInches/1000);
        }
        if(isFireWallSet(item)){
          const cost=events.filter(event=>event.type==='relocation_resource_paid');
          assert.equal(cost.length,1);
          assert.ok(events.indexOf(cost[0])<choiceIndex);
          assert.ok(events.findIndex(event=>event.type==='relocation_ability_resolved'&&event.definitionId===item.placementDefinitionId)>damage);
        }
      }else if(isFireWallMotion(item)){
        const state=final.envelope.state,events=await signedEvents(item);
        const motion=events.findIndex(event=>event.type==='unit_'+item.motionActionType+'_resolved');
        const unit=state.pieces.find(piece=>piece.id===item.fireWallMovingUnitId);
        if(item.fireWallMotionReplan){
          const replan=item.fireWallMotionReplan;
          assert.equal(sourceState.pendingOfficialFireWallMovement.stage,'replan');
          assert.equal(sourceState.officialRoundSupplyState.onTableSupplyBySide.player2,0);
          assert.equal(trace.length,1);
          assert.equal(trace[0].sideKey,'player2');
          assert.ok(motion>=0);
          assert.equal(unit.models.find(model=>model.id===replan.oldLeaderId).isDestroyed,true);
          const placements=[{modelId:replan.newLeaderId,...item.sourceParameters.path.at(-1)},...item.sourceParameters.placements];
          assert.deepEqual(unit.models.filter(model=>model.isOnField&&!model.isDestroyed).map(model=>model.id).sort(),replan.survivedModelIds);
          for(const {modelId,xMilliInches,yMilliInches} of placements){
            const model=unit.models.find(row=>row.id===modelId);
            assert.deepEqual([model.xInches,model.yInches],[xMilliInches/1000,yMilliInches/1000]);
          }
          assert.equal(state.officialRoundSupplyState.onTableSupplyBySide.player2,unit.currentSupply);
        }else{
          const trigger=events.findIndex(event=>event.type==='fire_wall_triggered_before_movement');
          const damage=events.findIndex(event=>event.type==='automatic_hits_damage'&&event.sourceDefinitionId===item.definitionId);
          assert.ok(trigger>=0&&damage>trigger&&motion>damage);
          assert.equal(events[damage].stages.armourRolls.length,5);
          assert.ok(events.some(event=>event.type==='fire_wall_movement_resumed'));
        }
        assert.equal(state.pendingOfficialFireWallMovement,undefined);
        assert.ok(!state.board.tokens.some(token=>token.tokenKind==='fire_wall'));
        assert.equal(unit.isOnField,true);
        if(item.motionActionType==='deploy')assert.equal(unit.deploymentStatus,'deployed');
        else assert.ok(unit.disengageAssaultRestriction);
      }else if(item.flow==='fire-wall-movement'){
        const state=final.envelope.state,events=await signedEvents(item);
        const damage=events.findIndex(event=>event.type==='automatic_hits_damage'&&event.sourceDefinitionId===item.definitionId);
        assert.ok(damage>=0);
        assert.equal(events[damage].stages.armourRolls.length,5);
        assert.ok(events.findIndex(event=>event.type==='unit_'+item.movementActionType+'_resolved')>damage);
        assert.ok(events.some(event=>event.type==='fire_wall_movement_resumed'));
        assert.equal(state.pendingOfficialFireWallMovement,undefined);
        assert.ok(!state.board.tokens.some(token=>token.tokenKind==='fire_wall'));
      }else if(item.flow==='fire-wall-placement'){
        const state=final.envelope.state,events=await signedEvents(item);
        const walls=state.board.tokens.filter(token=>token.tokenKind==='fire_wall');
        assert.equal(walls.length,1);
        assert.equal(events.filter(event=>event.type==='battlefield_asset_created'&&event.assetKind==='fire_wall').length,1);
        assert.deepEqual([walls[0].baseWidthMm,walls[0].baseDepthMm,walls[0].baseRotationDegrees],[100,40,30]);
        assert.equal(walls[0].createdByPieceId,'firebat');
        assert.ok(item.sourceParameters.paymentCardInstanceIds.every(id=>
          state.cardResources.player1.find(card=>card.cardInstanceId===id)?.readiness==='exhausted'));
      }else if(item.flow==='slayer-placement'){
        const state=final.envelope.state,events=await signedEvents(item);
        const marks=events.filter(event=>event.type==='bloodshard_blink_target_marked');
        assert.equal(marks.length,1);
        assert.equal(marks[0].targetPieceId,item.sourceParameters.bloodshardTargetUnitId);
        const actor=state.pieces.find(row=>row.id===marks[0].pieceId);
        for(const placement of item.sourceParameters.placements){
          const model=actor.models.find(row=>row.id===placement.modelId);
          assert.equal(Math.round(model.xInches*1000),placement.xMilliInches);
          assert.equal(Math.round(model.yInches*1000),placement.yMilliInches);
          assert.equal(model.elevation,placement.elevation);
          assert.deepEqual(model.supportTerrainIds,placement.supportTerrainIds);
        }
      }else if(item.flow==='firebat-flamer'){
        const state=final.envelope.state,events=await signedEvents(item);
        const batches=events.filter(event=>event.type==='ranged_attack');
        const declaration=events.find(event=>event.type==='firebat_flamer_declared');
        assert.deepEqual(declaration.flamerModelIds,item.sourceParameters.shots.map(row=>row.attackerModelId).sort());
        assert.equal(declaration.numericModelIds.length,4);
        assert.ok(batches.some(row=>row.firebatBatchKind==='numeric'&&row.stages.hit.dice===8));
        assert.ok(batches.some(row=>row.templateBatch?.mainTarget&&row.stages.effects.surgeRolls.length===0));
        assert.ok(batches.some(row=>row.targetId==='ally'&&row.firebatBatchKind==='flamer'&&row.stages.effects.surgeResults.length===0));
        assert.ok(batches.some(row=>row.casualtyModelIds.length||row.postDamageMarker>0));
        assert.equal(events.filter(event=>event.type==='ranged_weapon_completed').length,1);
        assert.ok(!state.pendingOfficialBlastTemplateAttack&&state.pieces.find(row=>row.id==='firebat').activatedPhases.assault);
      }else if(item.flow==='firebat-flamer-melee'){
        const state=final.envelope.state,events=await signedEvents(item);
        const declaration=events.find(event=>event.type==='firebat_flamer_fight_declared');
        const attacks=events.filter(event=>event.type==='close_combat_attack');
        assert.equal(declaration.templateModelId,item.sourceParameters.attackerModelId);
        assert.equal(declaration.numericModelIds.length,1);
        assert.equal(attacks.length,3);
        assert.ok(attacks.some(row=>!row.templateBatch&&row.stages.hitRolls.length===2));
        assert.ok(attacks.some(row=>row.templateBatch?.mainTarget&&row.stages.surgeRolls.length===0));
        assert.ok(attacks.some(row=>row.targetId==='ally'&&row.templateBatch?.mainTarget===false&&row.stages.surgeResult===0));
        assert.ok(attacks.some(row=>row.casualtyModelIds.length||row.postDamageMarker>0));
        assert.equal(events.filter(event=>event.type==='firebat_melee_weapon_completed').length,1);
        assert.ok(!state.pendingOfficialFirebatMeleeAttack&&state.pieces.find(row=>row.id==='firebat').activatedPhases.combat);
      }else if(item.flow==='scarab-infested-detonation'){
        const expected=item.originalScarabDetonation;
        const receipts=await signedReceipts(item);
        const events=receipts.flatMap(receipt=>receipt.events);
        const reactionReceipt=receipts.find(receipt=>receipt.events.some(event=>
          event.type==='reaction_ability_resolved'&&event.definitionId===expected.definitionId));
        assert.equal(reactionReceipt?.applyingSeatKey,'player2');
        assert.ok(reactionReceipt.refereeSignature&&reactionReceipt.confirmationProofHash);
        assert.equal(pages.player2.viewportSize().width,390);
        const payments=events.filter(event=>event.type==='reaction_resource_paid');
        assert.equal(payments.length,1);
        assert.deepEqual([payments[0].resourceType,payments[0].resourceCost],['BM',expected.biomassPaid]);
        const hits=events.findIndex(event=>event.type==='automatic_hits_damage'&&event.targetId===expected.scarabPieceId
          &&event.sourceDefinitionId===expected.definitionId);
        const attacks=events.filter(event=>event.type==='close_combat_attack');
        const completions=events.filter(event=>event.type==='scarab_detonation_source_removed');
        assert.equal(attacks.length,1);
        assert.equal(completions.length,1);
        const [attack]=attacks,[completion]=completions;
        assert.ok(hits>=0&&events.indexOf(attack)>hits&&events.indexOf(completion)>events.indexOf(attack));
        assert.deepEqual([attack.pieceId,attack.weaponName,attack.targetId,attack.resolutionHash],
          [expected.scarabPieceId,expected.weaponName,expected.targetPieceId,expected.originalResolutionHash]);
        assert.deepEqual(attack.casualtyModelIds,expected.originalCasualtyModelIds);
        assert.deepEqual(events.filter(event=>event.type==='supply_loss_recorded').map(event=>[event.unitId,event.supplyDelta]),
          [[expected.targetPieceId,expected.targetSupplyLost]]);
        assert.deepEqual(completion.attackResolutionHashes,[attack.resolutionHash]);
        assert.equal(completion.opponentKillAttribution,false);
        const state=final.envelope.state;
        assert.equal(state.pieces.find(piece=>piece.id===expected.scarabPieceId).isOnField,false);
        assert.ok(!state.pendingOfficialScarabDetonation&&!state.officialBeforeCasualtyContinuations?.length);
        scarabInfestedDetonationResult={biomassPaid:payments[0].resourceCost,reactionSeat:'player2',
          originalResolutionHash:attack.resolutionHash,casualtyModelIds:attack.casualtyModelIds,
          targetSupplyLost:expected.targetSupplyLost,completionRecordedOnce:true,
          scarabRemovedByReaction:events[hits].casualtyModelIds.includes(expected.scarabModelId)};
      }else if(isScarabFlow(item)){
        const state=final.envelope.state,events=await signedEvents(item);
        const attacks=events.filter(event=>event.type==='close_combat_attack');
        const removals=events.filter(event=>event.type==='scarab_detonation_source_removed');
        assert.equal(attacks.length,1);
        assert.equal(removals.length,1);
        assert.equal(attacks[0].weaponName,item.scarabAttackName||'Phase Blast');
        assert.equal(attacks[0].targetId,item.sourceParameters.allocations[0].targetUnitId);
        assert.equal(removals[0].pieceId,attacks[0].pieceId);
        assert.equal(removals[0].definitionId,item.definitionId);
        assert.equal(removals[0].opponentKillAttribution,false);
        assert.ok(events.indexOf(attacks[0])<events.indexOf(removals[0]));
        if(item.scarabTriggerActionType){
          const triggerCause=item.flow==='scarab-proximity'?'unit_activation_finished':'charge_succeeded';
          const cause=events.findIndex(event=>event.type===triggerCause);
          const trigger=events.findIndex(event=>event.type==='scarab_detonation_attack_required'
            &&event.opportunities.some(option=>option.definitionId===item.definitionId));
          assert.ok(cause>=0&&trigger>cause&&events.indexOf(attacks[0])>trigger);
        }
        assert.equal(state.pieces.find(piece=>piece.id===attacks[0].pieceId).isOnField,false);
        assert.equal(state.pendingOfficialScarabDetonation,undefined);
      }else if(item.flow==='slayer-seek'){
        const state=final.envelope.state, events=await signedEvents(item);
        const moves=events.filter(event=>event.seekBloodshedAuthorization);
        const payments=events.filter(event=>event.type==='reaction_resource_paid');
        assert.equal(moves.length,1);
        assert.equal(moves[0].seekBloodshedAuthorization.targetPieceId,item.sourceParameters.targetUnitId);
        assert.equal(moves[0].modelPositionCount,item.modelsMoved);
        assert.equal(Math.round(moves[0].distanceTravelledInches*1000),item.distanceMilliInches);
        assert.equal(moves[0].movementActivated,false);
        assert.equal(moves[0].assaultActivated,false);
        assert.equal(payments.length,1);
        assert.equal(payments[0].resourceType,'PE');
        assert.equal(payments[0].resourceCost,1);
        assert.equal(state.activeSideKey,'player2');
        assert.equal(state.pendingOfficialReactionWindow,undefined);
        if(item.seekSurface){
          assert.equal(moves[0].spatialPlanHash,item.sourceParameters.seekBloodshedMoveHash);
          if(item.seekSurface.premadeSeedId){
            assert.equal(state.officialCompetitiveMapRoomFreeze.seedId,item.seekSurface.premadeSeedId);
            assert.equal(state.officialCompetitiveMapRoomFreeze.roomFreezeHash,item.seekSurface.roomFreezeHash);
            assert.equal(state.officialReleaseRangedSightProjection,item.seekSurface.rangedSightProjection);
          }
          const slayer=state.pieces.find(piece=>piece.id===moves[0].pieceId);
          for(const expected of [{...item.seekSurface.position,modelId:moves[0].leadingModelId},...item.seekSurface.placements]){
            const model=slayer.models.find(row=>row.id===expected.modelId);
            assert.equal(Math.round(model.xInches*1000),expected.xMilliInches);
            assert.equal(Math.round(model.yInches*1000),expected.yMilliInches);
            assert.equal(model.elevation,expected.elevation);
            assert.deepEqual(model.supportTerrainIds,expected.supportTerrainIds);
          }
        }
      }else if(item.flow==='tal-darim-variant'){
        const state=final.envelope.state,pylon=state.pieces.find(piece=>piece.officialUnitRecordKey==='army_units:tal_darim_pylon');
        assert.ok(pylon?.isStructure&&pylon.isOnField&&!pylon.isSummoned);
        assert.equal(pylon.currentSupply,0);
        assert.equal(pylon.models[0].baseWidthInches,3.15);
        if(item.id==='slayer-blink'){
          assert.deepEqual(state.pieces.find(piece=>piece.id==='slayer').models.map(model=>model.xInches),[14,17.75]);
        }else{
          assert.equal(pylon.officialSpawnRoundAbilityLock.spawnRound,state.round);
          assert.equal(pylon.officialSpawnRoundAbilityLock.policy.definitionId,item.definitionId);
          assert.equal(pylon.xInches,item.sourceParameters.coordinate.xMilliInches/1000);
        }
      }else if(item.flow==='reaver-siege'){
        const state=final.envelope.state,child=state.pieces.find(p=>p.id===item.expectedChildId);
        assert.ok(child?.isSummoned&&child.isOnField&&child.summonParentPieceId==='parent');
        assert.equal(child.models[0].xInches,item.sourceParameters.placements[0].xMilliInches/1000);
        assert.equal(child.activatedPhases.assault,false);
        assert.equal(state.selectedRosterActivationWindow.pieceId,'parent');
        const events=await signedEvents(item);
        assert.ok(events.some(event=>event.type==='relocation_resource_paid'&&event.resourceType==='PE'&&event.resourceCost===1));
        assert.ok(events.some(event=>event.type==='relocation_ability_resolved'&&event.definitionId===item.definitionId
          &&event.pieceId===child.id&&event.parentPieceId==='parent'&&event.actionLimitConsumed===false));
      }else if(item.flow==='scarab-timed-life'){
        const state=final.envelope.state,child=state.pieces.find(p=>p.id===item.expectedChildId);
        assert.ok(child?.isSummoned&&child.isDestroyed&&child.isRemoved&&!child.isOnField);
        assert.equal(child.currentSupply,0);
        assert.equal(state.round,2);
        assert.equal(state.phase,'movement');
        const removal=(await signedEvents(item)).filter(event=>event.type==='unit_timed_life_removed'&&event.pieceId===child.id);
        assert.equal(removal.length,1);
        assert.equal(removal[0].opponentKillAttribution,false);
      }else if(item.flow==='reaver-summon'){
        const state=final.envelope.state,child=state.pieces.find(p=>p.summonSourceDefinitionId===item.definitionId);
        assert.ok(child?.isSummoned&&child.isOnField);
        assert.equal(child.currentSupply,0);
        assert.equal(child.summonParentPieceId,'parent');
        assert.equal(state.summonedActionHistory.at(-1).declined,!!item.declineChildMove);
        assert.equal(child.models[0].xInches,item.declineChildMove?15.938:16.938);
        assert.ok(!state.pendingOfficialSummonedAction&&!state.selectedRosterActivationWindow);
      }else if(item.flow==='terran-charge'){
        const state=final.envelope.state;assert.ok(!state.pendingOfficialTerranChargeImpact&&!state.pendingAction&&!state.selectedRosterActivationWindow);
        assert.equal(state.impactActionHistory.length,item.id==='terran-nova'?2:1);
        assert.equal(state.cardResources.player1.find(c=>c.officialCardRecordKey==='tactical_cards:barracks__reactor_').readiness,'exhausted');
      }else if(item.flow==='added-status-reaction'){
        const state=final.envelope.state,actor=state.pieces.find(p=>p.id==='actor'),enemy=state.pieces.find(p=>p.id==='enemy'),
          card=state.cardResources.player1.find(c=>c.officialCardRecordKey===item.sourceRecordKey),
          has=(p,n)=>p.statuses.some(s=>String(s.statusName||s).toLowerCase()===n);
        assert.equal(card.readiness,'exhausted');assert.ok(!state.selectedRosterActivationWindow&&!state.pendingOfficialReactionWindow&&!state.pendingOfficialAddedCardStatusReaction);
        if(item.id.startsWith('brutal')){assert.equal(has(actor,'burrowed'),item.id==='brutal-gain');assert.equal(has(actor,'hidden'),item.id==='brutal-gain');}
        else{assert.equal(has(enemy,'infestation'),item.id!=='parasite-restoration');if(item.id==='parasite-restoration')assert.ok(restorationUsed);}
      }else if(item.flow==='added-card'){
        const state=final.envelope.state,actor=state.pieces.find(p=>p.id==='actor'),card=state.cardResources.player1.find(c=>c.officialCardRecordKey===item.sourceRecordKey);
        assert.equal(card.readiness,'exhausted');assert.ok(!state.selectedRosterActivationWindow&&!state.pendingOfficialReactionWindow);
        if(item.id==='heal')assert.equal(actor.damageMarker,0);
        if(['reactor','swarm'].includes(item.id))for(const p of item.sourceParameters.placements){const m=actor.models.find(m=>m.id===p.modelId);
          assert.equal(Math.round(m.xInches*1000),p.xMilliInches);assert.equal(Math.round(m.yInches*1000),p.yMilliInches);}
        if(item.id==='creep'){const binding=state.officialBattlefieldAssetBindings.find(b=>b.sourceDefinitionId===item.definitionId);
          assert.ok(state.board.tokens.some(t=>t.tokenId===binding?.assetId&&t.tokenKind==='creep_tumor'));}
        if(item.id==='scanner'){
          assert.ok(!state.pieces.find(p=>p.id==='enemy').statuses.some(s=>String(s.statusName||s).toLowerCase()==='hidden'));
          assert.equal(state.officialDetectionHiddenLossHistory.filter(h=>h.detectingIndicatorSources.some(s=>s.definitionId===item.definitionId)).length,1);
        }
      }else if(item.kind==='growing-restoration-exception'||item.flow==='carrier-restoration') {
        if(item.flow==='carrier-restoration'){assert.equal(final.envelope.state.pieces.find(piece=>piece.id===item.healTarget).damageMarker,0);assert.equal(final.envelope.state.officialUniversalCarrierHistory.at(-1).healResolution.effectiveHeal,1);}
        const recipient=final.envelope.state.pieces.find(piece=>piece.id==='recipient');
        assert.equal(recipient.statuses.some(status=>String(status.statusName||status).toLowerCase()==='infestation'),false);
        assert.equal(restorationUsed,true);
      } else if(['corrode-armour','corrode-restoration'].includes(item.flow)){
        const state=final.envelope.state,target=state.pieces.find(p=>p.id==='infected');
        assert.equal(resolveOfficialEffectiveCombatProfileV1(state,target).armourThreshold,item.flow==='corrode-restoration'?4:5);
        assert.equal(target.statuses.some(s=>s.sourceDefinitionId===item.definitionId),item.flow==='corrode-armour');
        assert.ok(!state.pendingOfficialRangedLungeReaction&&!state.pendingOfficialCorrodeRestoration&&!state.pendingOfficialReactionWindow);
        if(item.flow==='corrode-restoration')assert.equal(restorationUsed,true);
      } else if(item.flow==='bio-kill-switch'){
        const state=final.envelope.state;assert.equal(state.officialInfestationDamageCleanupHistory.length,1);
        assert.deepEqual(state.officialInfestationDamageCleanupHistory[0].unitsThatSufferedDamage,['infected']);
        assert.ok(!state.pieces.find(p=>p.id==='infected').statuses.some(s=>String(typeof s==='string'?s:s.statusName).toLowerCase()==='infestation'));
        assert.equal(state.log.flatMap(l=>l.events||[]).filter(e=>e.type==='ability_direct_damage').length,1);
        assert.ok(!state.pendingOfficialInfestationDamageCleanup);
      } else if(item.flow==='detonation-khassar'){
        const state=final.envelope.state,events=state.log.flatMap(l=>l.events||[]),parentKey=item.khassarKind==='shot'?'pendingOfficialKhassarShot':'pendingOfficialKhassarFight';
        assert.ok(!state[parentKey]&&!state.selectedRosterActivationWindow&&!state.officialBeforeCasualtyContinuations?.length&&!state.pendingOfficialAutomaticHits);
        const completed=events.filter(e=>e.type==='khassar_non_lethal_damage_after_'+item.khassarKind);assert.equal(completed.length,1);
        assert.equal(state.cardResources.player1.find(c=>c.cardKind==='faction').readiness,'exhausted');
        assert.equal(state.activeAbilityUseHistory.filter(h=>h.pieceId==='actor'&&h.routeId==='card:templar_caste/khassar-de-templari-any@1').length,1);
        const original=events.filter(e=>['ranged_attack','close_combat_attack'].includes(e.type)&&(e.attackResolutionHash||e.resolutionHash)===item.expectedOriginalResolutionHash);assert.equal(original.length,1);
        assert.equal(completed[0].damage.reason==='recipient_destroyed',state.pieces.find(p=>p.id==='recipient').isDestroyed);
      } else if(['consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow)){
        const state=final.envelope.state,events=await signedEvents(item),p=item.expectedConsumeParameters;
        assert.ok(!state.pendingOfficialConsumePayment&&!state.pendingOfficialPaidPlague&&!state.pendingOfficialAutomaticHits&&!state.pendingOfficialReactionWindow
          &&!state.pendingOfficialAttackTargetReaction&&!state.officialBeforeCasualtyContinuations?.length
          &&!state.pendingCurrentProductRangedSequence&&!state.pendingAction&&!state.selectedRosterActivationWindow);
        const payments=state.officialConsumePaymentHistory.filter(r=>r.sacrificePieceId===p.sacrificePieceId&&r.sacrificeModelId===p.sacrificeModelId);
        assert.equal(payments.length,1);assert.equal(payments[0].generatedFromModel,1);assert.equal(payments[0].retainedAfterPayment,0);
        assert.equal(events.filter(e=>e.type==='consume_model_removed').length,1);originalRemovalVerified=true;
        if(item.flow==='consume-plague-initiation'){
          assert.equal(trace[0].actionType,'cast_plague');assert.equal(state.officialPlagueUseHistory.length,1);
          const cast=state.officialPlagueUseHistory[0];assert.equal(cast.consumePaymentReceiptHash,payments[0].paymentReceiptHash);
          assert.ok(cast.resolutions.some(r=>r.targetPieceId===item.expectedCastTargetId));
          assert.equal(events.filter(e=>e.type==='plague_complete').length,1);
          originalSourceDeathVerified=cast.sourceDestroyedByPayment;
        }else{
          assert.equal(trace[0].definitionId,item.definitionId);
          const casterConsumed=p.sacrificePieceId===item.expectedCasterId&&payments[0].unitDestroyed;
          assert.equal(Boolean(state.pieces.find(p=>p.id===item.expectedCasterId).isDestroyed),casterConsumed);
          const reaction=state.officialReactionHistory.filter(r=>r.definitionId===item.definitionId);assert.equal(reaction.length,1);
          const effect=state.officialReactionResolutionHistory.flatMap(r=>r.effects).find(e=>e.effectHash===reaction[0].effectHash);
          assert.equal(effect.consumePaymentReceiptHash,payments[0].paymentReceiptHash);
          assert.equal(state.officialReactionHistory.filter(r=>r.definitionId.includes('/detonation-')).length,0);
          const originalTargetConsumed=p.sacrificePieceId===item.expectedAttackTargetId&&payments[0].unitDestroyed;
          assert.equal(events.filter(e=>e.targetId===item.expectedAttackTargetId&&(originalTargetConsumed
            ?e.type==='ranged_batch_skipped'&&e.reason==='target_destroyed_by_consume_payment'
            :e.type==='ranged_attack')).length,1);
          originalSourceDeathVerified=casterConsumed;
        }
      } else if(['detonation-disengage','detonation-disengage-initiation','consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow)){
        const state=final.envelope.state,events=await signedEvents(item),actor=state.pieces.find(p=>p.id==='actor');
        assert.ok(!state.pendingOfficialAutomaticHits&&!state.pendingOfficialReactionWindow&&!state.officialBeforeCasualtyContinuations?.length&&!state.selectedRosterActivationWindow);
        const original=events.filter(e=>e.type==='unit_disengage_resolved'&&e.spatialPlanHash===item.expectedOriginalPlanHash);assert.equal(original.length,1);
        assert.deepEqual(original[0].casualtyModelIds,item.expectedCasualtyModelIds);assert.equal(original[0].leadingFailure,item.disengageKind!=='other');
        assert.deepEqual(actor.models.filter(m=>!m.isDestroyed&&m.isOnField!==false).map(m=>m.id).sort(),[...item.expectedSurvivorModelIds].sort());
        assert.ok(item.expectedCasualtyModelIds.every(id=>actor.models.find(m=>m.id===id).isDestroyed));
        assert.deepEqual(actor.models.map(m=>({id:m.id,xInches:m.xInches,yInches:m.yInches})),item.expectedActorLocations);originalRemovalVerified=true;
        if(item.disengageKind==='last'){
          assert.equal(actor.isDestroyed,true);
          assert.equal(actor.currentSupply,0);
          assert.equal(state.unitDestructionLifecycleHistory.filter(row=>
            row.schema==='starcraft_tmg_disengage_destruction_v1'&&row.pieceId===actor.id).length,1);
          const losses=events.filter(event=>event.type==='supply_loss_recorded'&&event.unitId===actor.id);
          assert.deepEqual(losses.map(event=>event.supplyDelta),item.expectedActorSupplyLoss?[item.expectedActorSupplyLoss]:[]);
        }
      } else if(item.flow==='detonation-storm-photon'){
        const state=final.envelope.state,events=await signedEvents(item);
        assert.ok(!state.pendingOfficialPsionicStormAssaultOrder&&!state.pendingOfficialPsionicStormMovementEnd&&!state.pendingOfficialPhotonOvercharge&&!state.pendingOfficialAutomaticHits&&!state.officialBeforeCasualtyContinuations?.length);
        assert.equal(events.filter(e=>['ability_direct_damage','automatic_hits_damage'].includes(e.type)&&e.stages.resolutionHash===item.expectedOriginalResolutionHash).length,1);
        const victim=item.continuationKind==='storm'?item.originalSourceId:item.counterTargetId;
        originalSourceDeathVerified=events.some(e=>e.type==='automatic_hits_damage'&&e.targetId===victim&&e.sourceDefinitionId===item.definitionId&&e.casualtyModelIds.length>0);
        assert.equal(originalSourceDeathVerified,true);
        if(item.continuationKind==='photon')assert.equal(events.filter(e=>e.type==='automatic_hits_complete'&&e.sourcePlanHash===item.expectedOriginalSourcePlanHash).length,1);
      } else if(item.flow==='detonation-delayed'){
        const state=final.envelope.state,events=await signedEvents(item);
        originalSourceDeathVerified=events.some(e=>e.type==='automatic_hits_damage'&&e.targetId===item.originalSourceId&&e.sourceDefinitionId===item.definitionId&&e.casualtyModelIds.length>0);
        if(item.requireOriginalSourceDeath)assert.equal(originalSourceDeathVerified,true);
        assert.ok(!state.pendingCorrosiveBileResolution&&!state.pendingSabotageDronePhaseEnd&&!state.officialBeforeCasualtyContinuations?.length&&!state.pendingOfficialAutomaticHits);
        assert.equal(events.filter(e=>e.type==='automatic_hits_damage'&&e.stages.resolutionHash===item.expectedOriginalResolutionHash).length,1);
        if(item.delayedKind==='bile'){assert.equal(state.resolvedCorrosiveBileEffects.length,1);assert.ok(!state.board.tokens.some(t=>t.tokenKind==='corrosive_bile'));}
        else assert.equal(events.filter(e=>e.type==='sabotage_drone_source_effect_completed').length,1);
      } else if(['detonation-declaration','detonation-target'].includes(item.flow)){
        const state=final.envelope.state,events=await signedEvents(item);
        assert.ok(!state.pendingOfficialAttackTargetReaction&&!state.pendingOfficialRangedAttackDeclaration
          &&!state.selectedRosterActivationWindow&&!state.officialBeforeCasualtyContinuations?.length&&!state.pendingOfficialAutomaticHits);
        assert.equal(events.filter(e=>e.type==='ranged_attack'&&e.attackResolutionHash===item.expectedOriginalResolutionHash).length,1);
        if(item.flow==='detonation-target')assert.equal(events.filter(e=>e.type==='attack_target_reaction_consumed').length,1);
        else assert.equal(events.filter(e=>e.type==='ranged_declaration_completed').length,1);
      } else if(item.flow==='tal-darim-warp-conduit'){
        const state=final.envelope.state,events=await signedEvents(item);
        const deployment=events.find(e=>e.type==='unit_deploy_resolved'&&e.pieceId==='reserve');
        assert.deepEqual(deployment?.entrySource,item.entrySource);
        assert.ok(events.some(e=>e.type==='unit_activation_finished'&&e.reason==='pylon_warp_conduit'&&e.pieceId==='reserve'));
        assert.equal(state.activeSideKey,'player2');
      } else if(item.flow==='tal-darim-overwatch'){
        const state=final.envelope.state,events=await signedEvents(item);
        assert.equal(state.officialTalDarimPylonOverwatchHistory.length,1);
        assert.equal(state.officialTalDarimPylonOverwatchHistory[0].outcome,'ranged_attack_completed');
        assert.equal(events.filter(event=>event.type==='ranged_attack'&&event.weaponName==='Overcharged Pylon'&&event.targetId==='enemy').length,1);
        assert.ok(!state.pendingOfficialAutoTurretOverwatch);
      } else if(item.flow==='coexisting-ocular'){
        const state=final.envelope.state;assert.ok(!state.pendingOfficialAutoTurretOverwatch&&!state.pendingOfficialReactionWindow);
        assert.equal(state.officialOcularOverwatchHistory.length,1);assert.equal(state.officialOcularOverwatchHistory[0].outcome,'ranged_attack_completed');
        assert.equal(state.rangedActionHistory.filter(r=>r.pieceId==='ocular'&&r.targetId==='creator').length,1);
        assert.equal(state.activeSideKey,'player1');assert.ok(!state.officialAutoTurretOverwatchHistory?.length);
      } else if(item.flow==='detonation-overwatch'){
        const state=final.envelope.state;assert.ok(!state.pendingOfficialAutoTurretOverwatch&&!state.officialBeforeCasualtyContinuations?.length&&!state.pendingOfficialAutomaticHits);
        assert.equal(state.officialAutoTurretOverwatchHistory.length,1);assert.equal(state.officialAutoTurretOverwatchHistory[0].outcome,'ranged_attack_completed');
        const shots=state.rangedActionHistory.filter(r=>r.pieceId==='turret');assert.equal(shots.length,1);assert.equal(shots[0].resolutionHash,item.expectedOriginalResolutionHash);
        assert.equal(state.activeSideKey,item.expectedResumeSideKey||'player2');assert.ok(!state.selectedRosterActivationWindow&&!state.pieces.some(p=>p.officialBeforeCasualtyReservations?.length));
      } else if(['detonation-template','detonation-outside'].includes(item.flow)){
        const state=final.envelope.state,events=state.log.flatMap(l=>l.events||[]);
        assert.ok(!state.officialBeforeCasualtyContinuations?.length&&!state.pendingOfficialAutomaticHits&&!state.pendingOfficialBlastTemplateAttack&&!state.pendingOfficialRavenSeekerPhaseEnd);
        assert.ok(!state.pieces.some(p=>p.officialBeforeCasualtyReservations?.length));
        assert.equal(events.filter(e=>e.type===(item.flow==='detonation-template'?'ranged_weapon_completed':'raven_seeker_missile_complete')).length,1);
        if(item.flow==='detonation-outside')assert.equal(state.officialRavenSeekerPhaseEndHistory.length,1);
        if(item.declarationDefinitionId){
          assert.ok(!state.pendingOfficialRangedAttackDeclaration&&!state.selectedRosterActivationWindow);
          assert.equal((await signedEvents(item)).filter(e=>e.type==='ranged_declaration_completed').length,1);
          assert.equal(state.officialReactionHistory.filter(h=>h.definitionId===item.declarationDefinitionId).length,1);
        }
      } else if(item.flow==='detonation-nested'){
        const state=final.envelope.state;assert.equal(Boolean(state.officialBeforeCasualtyContinuations?.length),false);
        assert.equal(state.fightActionHistory.length,1);assert.ok(state.pieces.every(p=>p.isDestroyed));
        assert.ok(!state.pieces.some(p=>p.officialBeforeCasualtyReservations?.length));
        assert.equal(state.log.flatMap(l=>l.events||[]).filter(e=>e.type==='close_combat_attack').length,1);
      } else if(item.flow==='detonation-ranged'){
        const state=final.envelope.state;assert.equal(Boolean(state.officialBeforeCasualtyContinuations?.length),false);
        assert.equal(state.rangedActionHistory.length,1);assert.equal(state.rangedActionHistory[0].resolutionHash,item.expectedOriginalResolutionHash);
        assert.ok(!state.pieces.some(p=>p.officialBeforeCasualtyReservations?.length));
      } else if(item.flow==='infantry-burrow'){
        const actor=final.envelope.state.pieces.find(p=>p.id==='actor');
        assert.equal(actor.isOnField,true);assert.equal(actor.currentModels,item.modelCount);
        assert.equal(actor.activatedPhases.movement,true);
      } else if(item.flow==='munitions-support'){
        const history=final.envelope.state.officialPlaguedMunitionsHistory;
        assert.equal(history.length,1);assert.equal(history[0].incomingNonLethalDamage,1);
        assert.ok(history[0].damagePool.appliedReduction>0);assert.equal(history[0].nonLethalResolution.casualtyModelIds.length,0);
      } else if(item.flow==='admiral-exchange'){
        const state=final.envelope.state,enemy=state.pieces.find(p=>p.id==='enemy');
        assert.equal(enemy.activatedPhases.movement,true);
        assert.ok(!enemy.statuses.some(s=>String(s.statusName||s).toLowerCase()==='infestation'));
        assert.equal(state.pieces.find(p=>p.id==='marine').activatedPhases.movement,false);
      } else if(['trooper-restoration','stukov-spread'].includes(item.flow)){
        const enemy=final.envelope.state.pieces.find(p=>p.id==='enemy');
        assert.equal(enemy.statuses.some(s=>String(s.statusName||s).toLowerCase()==='infestation'),item.flow==='stukov-spread');
        if(item.flow==='trooper-restoration')assert.equal(restorationUsed,true);
      } else if(item.flow==='creep-place'){
        const state=final.envelope.state;const token=state.board.tokens.find(t=>t.tokenKind==='creep_tumor');
        assert.ok(token);assert.equal(token.stayInPlay,true);
        assert.equal(state.officialBattlefieldAssetBindings.find(b=>b.assetId===token.tokenId).displacement,true);
        assert.ok(state.officialBattlefieldAssetFamilySourceBundle.definitionIds.includes(item.creepId));
      } else {
        const enemy=final.envelope.state.pieces.find(piece=>piece.id==='enemy');
        if(item.kind==='clean-recall')assert.equal(enemy.isInReserves,true);
        else assert.equal(enemy.models[0].xInches,25);
      }
      assert.deepEqual(errors,[]);
      for(const side of ['player1','player2']) {
        await pages[side].bringToFront();
        await pages[side].getByText('r'+final.stateRevision,{exact:true}).waitFor({timeout:20000});
        const ticket=await fetch(api+item.roomId+'/recovery-tickets',{method:'POST',
          headers:{authorization:auth[side],'content-type':'application/json'},body:'{}'}).then(r=>r.json());
        assert.equal(ticket.result.ok,true);
        await pages[side].goto('about:blank');
        await pages[side].goto(service.origin+'/room/'+item.roomId+'#recovery='+encodeURIComponent(ticket.result.recovery.recoveryToken));
        await pages[side].getByTestId('battlefield-map-contract-v1').waitFor({timeout:60000});
        if(item.flow==='fire-wall-placement'){
          const token=final.envelope.state.board.tokens.find(row=>row.tokenKind==='fire_wall');
          const glyph=pages[side].locator('[id="battlefield-token-'+token.tokenId+'"]');
          await glyph.scrollIntoViewIfNeeded();
          const bounds=await glyph.boundingBox();
          assert.ok(bounds?.width>0&&bounds.height>0);
          await pages[side].screenshot({path:path.join(directory,item.kind+'-board-'+side+'.png')});
        }
        if(scopedWitnessRooms){
          const replay=await fetch(api+item.roomId+'/replay',{headers:{authorization:auth[side]}}).then(r=>r.json());
          assert.equal(replay.result.matchesCurrent,true);
          assert.equal(replay.result.replay.envelope.stateHash,final.envelope.stateHash);
        }
        if(item.flow==='fire-wall-charge'){
          const {result}=await fetch(api+item.roomId+'/legal-space',{method:'POST',
            headers:{authorization:auth[side],'content-type':'application/json'},body:'{}'}).then(r=>r.json());
          assert.equal(result.ok,true);
          assert.ok(!result.legalSpace.parameterDomains.some(row=>row.actionType==='resolve_impact'));
        }
        const projected=await fetch(api+item.roomId,{headers:{authorization:auth[side]}}).then(r=>r.json());
        assert.equal(projected.result.projection.viewer.seatKey,side);
        assert.equal(projected.result.projection.room.stateHash,final.envelope.stateHash);
      }
      assert.equal((await current(item)).envelope.stateHash,final.envelope.stateHash);
      results.push({kind:item.kind,definitionId:item.definitionId,sourceRoomId:item.sourceRoomId,sourceStateHash:item.sourceStateHash,
        sourcePrefixReceipts:item.sourcePrefixReceipts,...(['detonation-disengage','detonation-disengage-initiation','consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow)?{originalRemovalVerified,disengageKind:item.disengageKind}:{}),...(['detonation-delayed','detonation-storm-photon','consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow)?{originalSourceDeathVerified}:{}),trace,signedActions:trace.length,twoSeatsVerified:true,
        ...(item.disengageKind==='last'?{lastModelDestructionVerified:true,originalActorSupplyLost:item.expectedActorSupplyLoss}:{}),
        ...(scopedWitnessRooms?{bothSeatsReplayVerified:true}:{}),
        explicitHumanConfirmation:true,previewReadOnly:true,replayMatchesCurrent:true,seatRecoveryReentryVerified:true,pageErrors:errors,
        ...(item.flow==='reaver-summon'?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),summonAndOriginalActivationVerified:true}:{}),
        ...(item.flow==='scarab-timed-life'?{timedLifeAndNextRoundVerified:true}:{}),
        ...(item.flow==='reaver-siege'?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          childMoveAndParentActivationVerified:true}:{}),
        ...(item.flow==='tal-darim-variant'?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          engineeringVariantGeometryVerified:true}:{}),
        ...(item.flow==='slayer-seek'?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          friendlySupplyLossPrefixVerified:true,modelsMoved:item.modelsMoved,distanceMilliInches:item.distanceMilliInches,
          psionicEnergyPaid:1,ordinaryPhaseActivationPreserved:true,
          ...(item.seekSurface?{accessPointIds:item.seekSurface.accessPointIds,
            signedNativeRouteAndElevationVerified:true,
            ...(item.seekSurface.premadeSeedId?{premadeSeedId:item.seekSurface.premadeSeedId,
              roomFreezeHash:item.seekSurface.roomFreezeHash,rangedSightProjection:item.seekSurface.rangedSightProjection}:{})}:{})}:{}),
        ...(isScarabFlow(item)?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          ...(item.scarabTriggerActionType?{triggerSignedInWeb:true,triggerActionType:item.scarabTriggerActionType}
            :item.flow==='scarab-proximity'?{enemyGroundActivationPrefixVerified:true}:{successfulChargePrefixVerified:true}),
          attackName:item.scarabAttackName||'Phase Blast',sourceRemovedAfterAttack:true}:{}),
        ...(scarabInfestedDetonationResult?{scarabInfestedDetonation:scarabInfestedDetonationResult}:{}),
        ...(item.flow==='slayer-placement'?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          modelsPlaced:item.sourceParameters.placements.length,bloodshardTargetMarked:true,
          settledElevation:item.sourceParameters.placements.map(({modelId,elevation,supportTerrainIds})=>
            ({modelId,elevation,supportTerrainIds}))}:{}),
        ...(item.flow==='firebat-flamer'?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          flamerModels:2,numericModels:4,friendlySpilloverSettled:true,weaponCompletions:1}:{}),
        ...(item.flow==='firebat-flamer-melee'?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          flamerModels:1,numericModels:1,friendlySpilloverSettled:true,weaponCompletions:1}:{}),
        ...(item.flow==='fire-wall-placement'?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          paidPlacementVerified:true,fireWallRenderedBothSeats:true,contourAuthority:'engineering_ellipse_from_product_photo'}:{}),
        ...(item.flow==='fire-wall-movement'?{defenderCasualtyFormVerified:true,movementResumedAfterDamage:true,
          declaredMotionRevision:item.declaredMotionRevision,movementActionType:item.movementActionType}:{}),
        ...(item.flow==='fire-wall-charge'?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          chargeResumedAfterDamage:true,mandatoryImpactSuppressed:true}:{}),
        ...(item.fireWallChargeReplan?{survivingFormationReplanned:true,originalChargeRollPreserved:true,
          additionalFireWallDamageSettlements:0,terranChargeSuppressed:true}:{}),
        ...(isFireWallOverlap(item)?{chosenTokenId:item.chosenTokenId,retainedTokenId:item.retainedTokenId,
          sourceSideKey:item.expectedWallSourceSideKey,affectedSideChoiceVerified:true,destroyedBeforeMovement:item.destroyedBeforeMovement,
          producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind)}: {}),
        ...(isFireWallMotion(item)&&!isFireWallOverlap(item)?{motionActionType:item.motionActionType,nativeMotionFormVerified:true,
          movementResumedAfterDamage:true,disengageRestrictionApplied:item.motionActionType==='disengage'}:{}),
        ...(item.fireWallMotionReplan?{reserveDeploymentReplan:true,originalLeaderId:item.fireWallMotionReplan.oldLeaderId,
          replacementLeaderId:item.fireWallMotionReplan.newLeaderId,survivingModelIds:item.fireWallMotionReplan.survivedModelIds}:{}),
        ...(isFireWallCloseRanks(item)?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          damageBeforeMovementAndFight:true,actualFightResolved:true}:{}),
        ...(item.fireWallCloseRanksReplan?{closeRanksCasualtyReplanVerified:true,wallDamageResolvedInSource:true,
          phoneViewportWidth:pages[item.phoneSide].viewportSize().width,
          replacementLeaderId:item.fireWallCloseRanksReplan.newLeaderId,
          replacementPosition:item.fireWallFightParameters.path[0]}:{}),
        ...(item.fireWallCloseRanksDisplacement?{displacedAfterWallBeforeFight:true,additionalWallSettlements:0,
          phoneViewportWidth:pages[item.phoneSide].viewportSize().width,
          tokenDisplacement:item.fireWallFightParameters.tokenDisplacements[0]}:{}),
        ...(isFireWallSummon(item)?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          placementDefinitionId:item.placementDefinitionId,offBoardSummonDamageVerified:true,parentActivationRetained:true,
          ...(item.holoDecoy?{decoyAbilityTargetRestrictionVerified:true,cpPayments:1}:{nimbleEvadeVerified:true}),
          destroyedBeforeDeployment:final.envelope.state.pieces.find(piece=>piece.id===item.expectedChildId).isDestroyed}:{}),
        ...(isFireWallSpecialSet(item)?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          placementDefinitionId:item.placementDefinitionId,paidWith:item.specialSetPayment,paymentCount:1,
          damageBeforePlacement:true,offBoardDuringHits:true,parentActivationRetained:true,
          destroyedBeforeDeployment:final.envelope.state.pieces.find(piece=>piece.id===item.expectedChildId).isDestroyed}:{}),
        ...(item.phasePrism?{placementDefinitionId:item.definitionId,
          producerFormChecks:producerFormChecks.filter(row=>row.kind===item.kind),
          withWall:item.phasePrism.withWall,
          destroyedBeforePlacement:final.envelope.state.pieces.find(piece=>piece.id===item.phasePrism.actorId).isDestroyed===true,
          phasePrismSettlementOrderVerified:true}:{}),
        ...(isFireWallMorph(item)?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          placementDefinitionId:item.placementDefinitionId,damageBeforePlacementAndSourceRemoval:true,
          sourceModelId:item.sourceModelId,survivingSourceModels:item.lastMorphSource?0:2,newUnitActivationLocked:true,
          ...(item.lastMorphSource?{sourceActivationFinishedOnce:true,nextSideKey:item.lastMorphSource.nextSideKey,
            nextLegalSpaceVerified:true,noSupplyLossCredited:true,
            ...(morphPassSeats?{mandatoryPassSeats:morphPassSeats,nextPhase:item.lastMorphSource.nextPhase}:{})}:{})}:{}),
        ...(isFireWallRoachling(item)?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          survivingRoachlingPlaced:true,sourcePaymentReused:true,noNewDamageRolls:true}:{}),
        ...(isFireWallSet(item)&&!isFireWallGeneratedSet(item)?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),
          placementDefinitionId:item.placementDefinitionId,paidWith:item.paidWith,paymentCount:item.paidWith==='none'?0:1,
          damageBeforePlacement:true,...(item.entryFromReserves?{reserveManifestAndSupplyVerified:true}: {}),
          ...(item.reserveSetReplan?{reserveCasualtyReplanVerified:true}: {}),
          ...(item.onTableSetReplan?{onTableCasualtyReplanVerified:true,newPayments:0,
            phoneViewportWidth:pages[item.phoneSide].viewportSize().width,
            originalLeaderId:item.onTableSetReplan.oldLeaderId,replacementLeaderId:item.onTableSetReplan.newLeaderId,
            replacementPosition:item.sourceParameters.placements[0]}:{}),
          ...(item.anchorPieceId?{anchorPieceId:item.anchorPieceId,anchorModelId:item.anchorModelId}:{}),
          ...(item.nonEntryEdge?{nonEntryEdge:item.nonEntryEdge}:{}),...(item.protossWarpGate?{protossWarpGate:true}:{}),
          ...(item.respawnSet?{respawnSet:true,originalContactModelId:item.originalContactModelId,
            restoredModelId:item.expectedRespawnedModelId,unitDestroyedBeforeRespawn:item.expectedRespawnUnitDestroyed,
            ...(item.replacementContactModelId?{replacementContactModelId:item.replacementContactModelId}:{})}: {})}:{}),
        ...(['added-card','added-status-reaction','terran-charge','consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow)?{producerFormChecks:producerFormChecks.filter(r=>r.kind===item.kind),fullWeaponSequenceAndActivationVerified:true}:{}),
        ...(process.argv.includes('--readable-casualties')?{readableCasualtyChecks:readableCasualtyChecks.filter(r=>r.kind===item.kind)}:{})});
      await atomicWrite(completedRef,JSON.stringify(results.at(-1),null,2));
      console.log(JSON.stringify({case:item.kind,status:'passed',signedActions:trace.length}));
    } finally {await Promise.all(contexts.map(context=>context.close()));}
  }
} finally {await browser.close();}
if(process.argv.includes('--readable-casualties'))assert.ok(readableCasualtyChecks.some(r=>r.viewportWidth===390),'READABLE_MOBILE_CASUALTY_REQUIRED');
const result={schema:'starcraft_tmg_wave4_virus_web_verification_v1',status:'passed_scoped',
  ...(reenterCompleted?{latestBundleReadOnlyReentry:true,newSignedActions:0}:{}),
  runRef:path.relative(root,directory),results,...(producerFormChecks.length?{producerFormChecks}:{}),...(process.argv.includes('--readable-casualties')?{readableCasualtyChecks}:{}),signedActions:results.reduce((sum,row)=>sum+row.signedActions,0),
  conditionalTurretGeometryInRestorationCaseOnly:service.rooms.some(item=>item.id==='growing-restoration-exception'||item.flow==='carrier-restoration'),sourceHeldDefinitions:39,
   engineeringEstimatedUnitGeometry:scopedWitnessRooms||service.rooms.some(item=>['tal-darim-variant','tal-darim-overwatch','tal-darim-warp-conduit','reaver-siege','scarab-timed-life','reaver-summon','admiral-exchange','trooper-restoration','stukov-spread','munitions-support','infantry-burrow','detonation-ranged','detonation-nested','bio-kill-switch','corrode-armour','corrode-restoration','detonation-template','detonation-outside','detonation-overwatch','coexisting-ocular','detonation-khassar','detonation-declaration','detonation-target','detonation-delayed','detonation-storm-photon','detonation-disengage','detonation-disengage-initiation','consume-plague-initiation','consume-dark-swarm-initiation'].includes(item.flow)),
  fullWave4LobbyBuilderAdmission:false,fullMatchAdmission:false,wave3PlayerRoomsTouched:false,modelCalls:0,trainingTruth:false};
await atomicWrite(path.join(directory,'web-result.public.json'),JSON.stringify(result,null,2)+'\n');
const virusCases=['infected-ordinary-move','clean-blink','clean-recall','growing-restoration-exception'];
const defaultVirusReport=results.length===virusCases.length&&virusCases.every(kind=>results.some(row=>row.kind===kind));
const reportName=process.argv.slice(3).find(arg=>!arg.startsWith('--'))
  ??(process.argv.length===3&&defaultVirusReport?'virus-web.public.json':null);
if(reportName)await atomicWrite(path.join(root,'docs/development/wave4/evidence',reportName),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({status:result.status,signedActions:result.signedActions,rooms:results.length}));
