import assert from 'node:assert/strict';

// Inspect precisely the objective the frozen policy would see, without taking an optimizer step.
export function inspectEpisodeGradient({policy, steps, advantages, evaluate, lossAndGradient}) {
  const scored = advantages(steps);
  const count = scored.length;
  const mean = scored.reduce((sum, step) => sum + step.advantage, 0) / count;
  const variance = scored.reduce((sum, step) => sum + (step.advantage - mean) ** 2, 0) / count;
  const deviation = Math.sqrt(variance);
  assert.ok(Number.isFinite(deviation) && scored.every(step => Number.isFinite(step.returnTarget)));

  const normalized = scored.map(step => {
    assert.equal(step.policyId, policy.policyId);
    const previous = evaluate(policy, step.observation);
    assert.ok(Math.abs(previous.logProbabilities[step.actionIndex] - step.oldLogProb) < 1e-10);
    assert.ok(Math.abs(previous.value - step.oldValue) < 1e-10);
    return {...step, advantage: (step.advantage - mean) / (deviation + 1e-8)};
  });
  const loss = lossAndGradient(policy, normalized, {entropyWeight: 0});
  const norm = values => Math.sqrt(values.reduce((sum, x) => sum + x * x, 0));
  const actor = norm(loss.gradients.actor), critic = norm(loss.gradients.critic);
  const metrics = [actor, critic, loss.kl, loss.loss, loss.policyLoss, loss.valueLoss];
  assert.ok(metrics.every(Number.isFinite));
  assert.ok(Math.abs(loss.kl) < 1e-10);
  return {
    policyId: policy.policyId, decisionsChecked: count, fullTrajectoryAdvantageStd: deviation,
    multiChoice: scored.filter(step => step.candidateOrder.length > 1).length,
    terminalReward: scored.at(-1).reward, terminalSeat: scored.at(-1).toPlay,
    discount: 0.99, gaeLambda: 0.95, entropyWeightInDiagnostic: 0,
    actorGradientNorm: actor, criticGradientNorm: critic, oldPolicyKl: loss.kl,
    policyLoss: loss.policyLoss, valueLoss: loss.valueLoss, loss: loss.loss, checkpointUnchanged: true,
  };
}
