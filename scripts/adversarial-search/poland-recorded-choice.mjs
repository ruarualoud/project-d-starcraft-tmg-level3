import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {describe} from './poland-long-policy.mjs';

export function mapChoiceToMenu(sourceSpace, proposal, targetSpace) {
  if (proposal.kind === 'finite') {
    const original = sourceSpace.finiteActions.find(a => a.actionKey === proposal.actionKey);
    assert(original, 'Recorded action is absent from its original menu');
    const matches = targetSpace.finiteActions.filter(a => hash(a.action) === hash(original.action));
    assert.equal(matches.length, 1, 'Expected one equivalent finite action in study');
    return {kind: 'finite', actionKey: matches[0].actionKey};
  }
  const original = sourceSpace.parameterDomains.find(a => a.domainId === proposal.domainId);
  assert(original?.humanConfirmationSourceDomainId, 'Recorded domain lacks native confirmation identity');
  const matches = targetSpace.parameterDomains.filter(a =>
    a.humanConfirmationSourceDomainId === original.humanConfirmationSourceDomainId &&
    a.actionType === original.actionType && a.pieceId === original.pieceId &&
    a.definitionId === original.definitionId && hash(a.parameterSchema) === hash(original.parameterSchema));
  assert.equal(matches.length, 1, 'Expected one equivalent parameter domain in study');
  return {kind: 'parameterized', domainId: matches[0].domainId, parameters: proposal.parameters};
}

function preview(room, envelope, decision, proposal) {
  const checked = room.engine.preview({envelope, seatAuthority: room.auth[decision.side], proposal,
    expectedStateHash: envelope.stateHash, expectedStateRevision: envelope.stateRevision,
    expectedMatchBindingHash: envelope.matchBindingHash, expectedLegalSpaceHash: decision.space.legalSpaceHash});
  assert(checked.ok, JSON.stringify(checked.error));
  return checked.preview.core;
}

export function previewRecordedChoice({source, study, original, current, menu, choice}) {
  assert.equal(original.stateHash, current.stateHash, 'Study position differs from recorded position');
  assert.equal(original.journalHeadHash, menu.root.journal, 'Recorded journal differs');
  assert.equal(original.matchBindingHash, menu.root.binding, 'Recorded match binding differs');
  const option = menu.moves.find(move => move.action === choice);
  if (!option) return null;
  const d = source.menu(original), trial = study.menu(current);
  assert.equal(d.space.legalSpaceHash, menu.root.legalSpace, 'Recorded legal menu differs');
  assert.equal(trial.side, d.side);
  assert.equal(trial.side, menu.root.side);
  const proposal = mapChoiceToMenu(d.space, option.proposal, trial.space);
  const originalCore = preview(source, original, d, option.proposal);
  const core = preview(study, current, trial, proposal);
  assert.equal(originalCore.proposalHash, choice, 'Original proposal differs');
  const ruleActionHash = hash(originalCore.action);
  assert.equal(hash(core.action), ruleActionHash, 'Native resolved action differs');
  assert.equal(core.preStateHash, originalCore.preStateHash, 'Native pre-state differs');
  assert.equal(!!core.result.chancePending, !!originalCore.result.chancePending, 'Chance requirement differs');
  if (!core.result.chancePending) {
    // The rules clock stamps the post-state with the room's next revision. Replay
    // this preview at the source revision to compare the entire post-state. The
    // actual player room keeps its own revision and never applies a move here.
    let alignedCore = core;
    if (current.stateRevision !== original.stateRevision) {
      const aligned = study.engine.createEnvelope({...current, stateRevision: original.stateRevision,
        privateJournalSequence: original.privateJournalSequence});
      assert.equal(aligned.stateHash, current.stateHash, 'Revision alignment changed the input position');
      const decision = study.menu(aligned);
      assert.equal(decision.side, trial.side);
      alignedCore = preview(study, aligned, decision, mapChoiceToMenu(d.space, option.proposal, decision.space));
      assert.equal(hash(alignedCore.action), ruleActionHash, 'Aligned study resolved another action');
    }
    assert.equal(alignedCore.result.postStateHash, originalCore.result.postStateHash, 'Aligned post-state differs');
    assert.equal(alignedCore.result.eventsHash, originalCore.result.eventsHash, 'Aligned rule events differ');
  }
  const description = {...describe(trial, core.proposal), ruleActionHash, ability: option.ability,
    payment: proposal.parameters?.paymentCardInstanceIds, sourceProposal: choice, sourceJournal: original.journalHeadHash, sourceBinding: original.matchBindingHash};
  return {core, description};
}
