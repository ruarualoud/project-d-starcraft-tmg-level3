import { hashStarcraftTmgContract } from
  "../authoritative-engine/referee-crypto-v1.mjs";
import { ARMY_BUILDER_ROSTER_VERDICT_SCHEMA,
  verifyArmyBuilderRosterVerdictV1 } from
  "./army-builder-query-port-v1.mjs";

export const ROSTER_EXACT_BUDGET_REPAIR_SEARCH_V1 =
  "starcraft_tmg_roster_exact_budget_repair_search_v1";

import {boundedFullGasAdditionsV1} from './roster-resource-choice-v1.mjs';

const clone = (value) => structuredClone(value);
const integer = (value) => value === null || value === undefined
  || value === "" ? null : Number.isSafeInteger(Number(value))
    ? Number(value) : null;

function packageChoices(menu) {
  const choices = [];
  for (const unit of menu.unitCandidates) {
    for (const composition of unit.compositionOptions) {
      const base = integer(composition.mineralCost);
      if (base === null || !Number.isSafeInteger(
        composition.occupiedArmySlots)) continue;
      const upgrades = unit.purchasableUpgrades.flatMap((upgrade) => {
        const cost = integer(upgrade.mineralCostByComposition
          ?.[composition.compositionKind]);
        return upgrade.specialistAssignmentRequired === true
          || cost === null ? [] : [{ upgradeName: upgrade.upgradeName,
            mineralCost: cost }];
      });
      if (upgrades.length > 12) continue;
      for (let mask = 0; mask < 2 ** upgrades.length; mask += 1) {
        const selected = upgrades.filter((_, index) =>
          (mask & (1 << index)) !== 0);
        choices.push({ recordKey: unit.recordKey,
          compositionKind: composition.compositionKind,
          armySlotType: unit.armySlotType,
          occupiedArmySlots: composition.occupiedArmySlots,
          mineralCost: base + selected.reduce((sum, entry) =>
            sum + entry.mineralCost, 0),
          upgrades: selected.map((entry) => ({
            upgradeName: entry.upgradeName })) });
      }
    }
  }
  return choices.sort((a, b) => b.mineralCost - a.mineralCost
    || a.recordKey.localeCompare(b.recordKey)
    || a.compositionKind.localeCompare(b.compositionKind)
    || a.upgrades.length - b.upgrades.length);
}

function cardAdditions(menu, selectedCards, gasBudget) {
  const cardByKey = new Map(menu.tacticalCandidates.map((entry) =>
    [entry.recordKey, entry]));
  const selectedGas = selectedCards.reduce((sum, key) =>
    sum + (integer(cardByKey.get(key)?.vespeneGasCost) ?? gasBudget + 1), 0);
  const available = menu.tacticalCandidates.filter((entry) =>
    !selectedCards.includes(entry.recordKey));
  const combinations = [[]];
  const visit = (start, chosen, gas) => {
    if (chosen.length >= 3) return;
    for (let index = start; index < available.length; index += 1) {
      const cost = integer(available[index].vespeneGasCost);
      if (cost === null || selectedGas + gas + cost > gasBudget) continue;
      const next = [...chosen, available[index].recordKey];
      combinations.push(next);
      visit(index + 1, next, gas + cost);
    }
  };
  visit(0, [], 0);
  return combinations.sort((a, b) => a.length - b.length
    || a.join("|").localeCompare(b.join("|")));
}

function freeArmySlots(menu, candidate, addedCards) {
  const available = { ...menu.faction.startingArmySlots };
  const cardByKey = new Map(menu.tacticalCandidates.map((entry) =>
    [entry.recordKey, entry]));
  for (const key of [...candidate.tacticalCardRecordKeys, ...addedCards]) {
    const card = cardByKey.get(key);
    if (!card) return null;
    for (const [kind, count] of Object.entries(card.armySlotsAdded || {})) {
      available[kind] = (available[kind] || 0) + count;
    }
  }
  const unitByKey = new Map(menu.unitCandidates.map((entry) =>
    [entry.recordKey, entry]));
  for (const selected of candidate.units) {
    const unit = unitByKey.get(selected.recordKey);
    const composition = unit?.compositionOptions.find((entry) =>
      entry.compositionKind === selected.compositionKind);
    if (!unit?.armySlotType || !Number.isSafeInteger(
      composition?.occupiedArmySlots)) return null;
    available[unit.armySlotType] = (available[unit.armySlotType] || 0)
      - composition.occupiedArmySlots;
  }
  return Object.values(available).some((count) => count < 0)
    ? null : available;
}

// Menu arithmetic prunes candidates only. Each returned roster has also
// passed the complete official Builder, including card-family restrictions,
// upgrade interactions, slot limits, gas, and exact mineral spending.
export function searchRosterExactBudgetRepairsV1(input = {}) {
  const port = input.armyBuilderPort;
  if (typeof port?.evaluateRosterCandidate !== "function"
    || typeof port?.enumerateArmyBuildingChoices !== "function") {
    throw new Error("ROSTER_EXACT_REPAIR_BUILDER_REQUIRED");
  }
  const source = clone(input.sourceCandidateInput);
  if (!source?.units?.length || !Array.isArray(
    source.tacticalCardRecordKeys)) {
    throw new Error("ROSTER_EXACT_REPAIR_SOURCE_INVALID");
  }
  const baseline = port.evaluateRosterCandidate(source);
  if (baseline.schema !== ARMY_BUILDER_ROSTER_VERDICT_SCHEMA) {
    throw new Error("ROSTER_EXACT_REPAIR_SOURCE_NOT_LEGAL");
  }
  verifyArmyBuilderRosterVerdictV1(baseline);
  const shortfall = source.mineralBudget - baseline.summary.mineralSpent;
  const menu = port.enumerateArmyBuildingChoices({
    factionRecordKey: source.factionRecordKey,
    scaleId: source.scaleId,
    mineralBudget: source.mineralBudget,
  });
  const ratio = menu.scale.vespeneRatio;
  const gasBudget = Math.floor(source.mineralBudget * ratio.numerator
    / ratio.denominator);
  const lockCards=input.lockTacticalCards===true;
  const cardSets = lockCards ? [[]] : cardAdditions(menu, source.tacticalCardRecordKeys,gasBudget);
  const packages = packageChoices(menu).filter((entry) =>
    entry.mineralCost > 0 && entry.mineralCost <= shortfall);
  const maxMatches = Math.min(Math.max(integer(input.maximumMatches) ?? 3, 1),
    8);
  const maxBuilderEvaluations = Math.min(Math.max(
    integer(input.maximumBuilderEvaluations) ?? 12, 1), 32);
  const maxMenuNodes = Math.min(Math.max(integer(input.maximumMenuNodes)
    ?? 250_000, 1), 2_000_000);
  const maxAddedUnits = Math.min(Math.max(integer(input.maximumAddedUnits)
    ?? 6, 1), 8);
  const matches = [];
  const matchedShapes = new Set();
  let menuNodes = 0;
  let builderEvaluations = 0;
  let exactMenuPaths = 0;
  let truncated = false;
  const existingIds = new Set(source.units.map((entry) =>
    entry.unitInstanceId));

  for (const addedCards of cardSets) {
    if (matches.length >= maxMatches || builderEvaluations
      >= maxBuilderEvaluations || menuNodes >= maxMenuNodes) break;
    const free = freeArmySlots(menu, source, addedCards);
    if (!free) continue;
    const path = [];
    const visit = (start, remaining, slots) => {
      if (matches.length >= maxMatches
        || builderEvaluations >= maxBuilderEvaluations
        || menuNodes >= maxMenuNodes) {
        truncated = true;
        return;
      }
      menuNodes += 1;
      if (remaining === 0) {
        exactMenuPaths += 1;
        const shape = hashStarcraftTmgContract({ addedCards,
          addedUnits: path.map((entry) => ({
            recordKey: entry.recordKey,
            compositionKind: entry.compositionKind })).sort((a, b) =>
            a.recordKey.localeCompare(b.recordKey)
              || a.compositionKind.localeCompare(b.compositionKind)) });
        if (matchedShapes.has(shape)) return;
        const candidate = clone(source);
        candidate.tacticalCardRecordKeys.push(...addedCards);
        for (let index = 0; index < path.length; index += 1) {
          let unitInstanceId = `${source.sideKey}-exact-repair-${index + 1}`;
          while (existingIds.has(unitInstanceId)
            || candidate.units.some((entry) =>
              entry.unitInstanceId === unitInstanceId)) {
            unitInstanceId += "-next";
          }
          const selected = path[index];
          candidate.units.push({ unitInstanceId,
            recordKey: selected.recordKey,
            compositionKind: selected.compositionKind,
            upgrades: clone(selected.upgrades) });
        }
        const verdict = port.evaluateRosterCandidate(candidate);
        builderEvaluations += 1;
        if (verdict.schema !== ARMY_BUILDER_ROSTER_VERDICT_SCHEMA) return;
        verifyArmyBuilderRosterVerdictV1(verdict);
        if (verdict.summary.mineralSpent !== source.mineralBudget) return;
        matchedShapes.add(shape);
        matches.push({ candidateInput: candidate,
          candidateHash: verdict.candidateHash,
          mineralSpent: verdict.summary.mineralSpent,
          rulesAuditResultHash: verdict.auditResultHash,
          rulesVerdictHash: verdict.verdictHash,
          addedTacticalCardRecordKeys: addedCards,
          addedUnitPackages: clone(path),
        });
        return;
      }
      if (path.length >= maxAddedUnits) return;
      for (let index = start; index < packages.length; index += 1) {
        const selected = packages[index];
        const kind = selected.armySlotType;
        if (selected.mineralCost > remaining
          || selected.occupiedArmySlots > (slots[kind] || 0)) continue;
        path.push(selected);
        slots[kind] -= selected.occupiedArmySlots;
        visit(index, remaining - selected.mineralCost, slots);
        slots[kind] += selected.occupiedArmySlots;
        path.pop();
        if (matches.length >= maxMatches
          || builderEvaluations >= maxBuilderEvaluations
          || menuNodes >= maxMenuNodes) break;
      }
    };
    visit(0, shortfall, { ...free });
  }
  const body = { schema: ROSTER_EXACT_BUDGET_REPAIR_SEARCH_V1,
    sourceCandidateHash: baseline.candidateHash,
    sourceBuilderVerdictHash: baseline.verdictHash,
    sourceMineralSpent: baseline.summary.mineralSpent,
    mineralBudget: source.mineralBudget,
    sourceMineralShortfall: shortfall,
    menuReceiptHash: menu.receiptHash,
    searchScope: { kind: 'bounded_add_only', existingSelections: 'fixed',
      includedOperations: ['add_unit_package', 'add_tactical_card'],
      excludedOperations: ['remove_unit', 'replace_tactical_card',
        'change_existing_composition', 'change_existing_upgrades',
        'specialist_assignment', 'unknown_price_package', 'composition_with_over_12_upgrades'],
      bounds: { maximumAddedUnits: maxAddedUnits, maximumAddedCards: lockCards ? 0 : 3,
        maximumMatches: maxMatches, maximumBuilderEvaluations: maxBuilderEvaluations,
        maximumMenuNodes: maxMenuNodes },
      emptyResultMeaning: 'No certified completion within this additive scope; replacing existing selections remains possible.' },
    menuPathsVisited: menuNodes,
    exactMenuPaths, builderEvaluations,
    searchTruncated: truncated || menuNodes >= maxMenuNodes
      || builderEvaluations >= maxBuilderEvaluations,
    exactBudgetImpossibilityClaimed: false,
    strategyRankingPerformed: false,
    matches,
  };
  return Object.freeze({ ...body,
    receiptHash: hashStarcraftTmgContract(body) });
}

// Search the two target resources together. Cards can expand army slots, so a
// mineral-only neighborhood with a small card limit may miss a legal completion.
export function searchRosterJointBudgetRepairsV1({sourceCandidateInput:source,armyBuilderPort:port,verdict}){
  if(verdict?.status!=='legal'||verdict.candidateHash!==hashStarcraftTmgContract(source))
    throw Error('ROSTER_JOINT_REPAIR_SOURCE_MISMATCH');
  const menu=port.enumerateArmyBuildingChoices({factionRecordKey:source.factionRecordKey,
    scaleId:source.scaleId,mineralBudget:source.mineralBudget});
  const ratio=menu.scale.vespeneRatio,limit=Math.floor(source.mineralBudget*ratio.numerator/ratio.denominator);
  const selected=new Set(source.tacticalCardRecordKeys);
  const exclusive=(menu.armyBuildingConstraints??[]).filter(rule=>rule.kind==='exactly_one_tactical_group'
    &&rule.factionRecordKey===source.factionRecordKey&&rule.recordKeys.some(key=>selected.has(key)));
  const offers=menu.tacticalCandidates.filter(card=>!selected.has(card.recordKey)
    &&!exclusive.some(rule=>rule.recordKeys.includes(card.recordKey)))
    .map(card=>({recordKey:card.recordKey,purchaseCost:{amount:card.vespeneGasCost}}));
  const cardSets=boundedFullGasAdditionsV1(offers,limit-verdict.summary.vespeneSpent);
  const removals=[null,...source.units.flatMap((unit,u)=>(unit.upgrades??[]).map((upgrade,i)=>({u,i,
    unitInstanceId:unit.unitInstanceId,upgradeName:upgrade.upgradeName}))).slice(0,3)];
  const matches=[],sameDeckAlternatives=[],trials=[];
  for(const addedCards of cardSets){
    for(const removal of removals){
      if(trials.length>=8||matches.length>=2)break;
      const candidate=clone(source);
      candidate.tacticalCardRecordKeys.push(...addedCards);
      if(removal)candidate.units[removal.u].upgrades.splice(removal.i,1);
      const audit=port.evaluateRosterCandidate(candidate);
      const trial={addedCards:[...addedCards],removedUpgrade:removal?{unitInstanceId:removal.unitInstanceId,
        upgradeName:removal.upgradeName}:null,baselineStatus:audit.status,baselineCandidateHash:audit.candidateHash,
        nativeVerdictHash:audit.verdictHash??null};
      trials.push(trial);
      if(audit.status!=='legal'||audit.summary.vespeneSpent!==limit)continue;
      const result=searchRosterExactBudgetRepairsV1({sourceCandidateInput:candidate,armyBuilderPort:port,
        lockTacticalCards:true,maximumMatches:2,maximumBuilderEvaluations:10,maximumMenuNodes:24000});
      trial.searchReceiptHash=result.receiptHash;
      trial.exactSearchTruncated=result.searchTruncated;
      if(result.matches.length){
        const [first,...others]=result.matches.map(match=>({...match,vespeneSpent:limit,
          removedUpgrade:trial.removedUpgrade,addedTacticalCardRecordKeys:[...addedCards,...match.addedTacticalCardRecordKeys]}));
        matches.push(first);
        sameDeckAlternatives.push(...others);
        break;
      }
    }
    if(trials.length>=8||matches.length>=2)break;
  }
  const distinctCardSets=matches.length;
  if(matches.length===1&&sameDeckAlternatives.length)matches.push(sameDeckAlternatives[0]);
  const body={distinctCardSets,sourceCandidateHash:verdict.candidateHash,sourceMineralSpent:verdict.summary.mineralSpent,
    mineralBudget:source.mineralBudget,vespeneTarget:limit,menuReceiptHash:menu.receiptHash,
    searchScope:{kind:'bounded_joint_resource_completion',maximumCardSets:8,maximumRebaselines:8,
      maximumExistingUpgradeRemovalsPerCandidate:1,maximumExistingUpgradesConsidered:3,maximumMatches:2},
    trials,matches,exhaustive:false,strategyRankingPerformed:false};
  return {...body,receiptHash:hashStarcraftTmgContract(body)};
}
