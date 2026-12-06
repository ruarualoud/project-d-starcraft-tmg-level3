"""One-ply, CPU-only MuZero search on a frozen StarCraft player-view menu.

The leaf value and incoming reward use the root seat's perspective. Successor
action generation and player handoff are outside this one-ply diagnostic.
"""
import argparse
import hashlib
import json
import math
import platform
from pathlib import Path

import torch
from torch import nn


SEED = 210130
WIDTH = 32
DISCOUNT = 0.99
EXPLORATION = 1.25


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def load_observation(raw, proof):
    if sha256(raw) != proof["inputFileSha256"]:
        raise ValueError("archived observation digest mismatch")
    obs = json.loads(raw)
    if set(obs) != {"encoderVersion", "freezeHash", "global", "candidates"}:
        raise ValueError("unexpected observation fields")
    if any(set(option) != {"key", "features"} for option in obs["candidates"]):
        raise ValueError("unexpected candidate fields")
    keys = [option["key"] for option in obs["candidates"]]
    if len(keys) != proof["candidateCount"] or len(set(keys)) != len(keys) or not keys:
        raise ValueError("invalid root candidate keys")
    state = torch.tensor(obs["global"], dtype=torch.float32)
    features = torch.tensor([option["features"] for option in obs["candidates"]], dtype=torch.float32)
    if state.ndim != 1 or features.ndim != 2 or not state.isfinite().all() or not features.isfinite().all():
        raise ValueError("invalid numeric input")
    return keys, state, features


class DiagnosticModel(nn.Module):
    def __init__(self, state_width, action_width):
        super().__init__()
        self.representation = nn.Linear(state_width, WIDTH)
        self.action_encoder = nn.Linear(action_width, WIDTH)
        self.dynamics = nn.Linear(2 * WIDTH, WIDTH)
        self.reward_head = nn.Linear(WIDTH, 1)
        self.value_head = nn.Linear(WIDTH, 1)
        self.policy_head = nn.Linear(WIDTH, WIDTH)

    def root(self, state, actions):
        hidden = self.representation(state).tanh()
        encoded_actions = self.action_encoder(actions).tanh()
        priors = (encoded_actions @ self.policy_head(hidden) / math.sqrt(WIDTH)).softmax(0)
        return hidden, encoded_actions, priors.tolist()

    def expand_leaf(self, parent, action):
        successor = self.dynamics(torch.cat((parent, action))).tanh()
        reward = self.reward_head(successor).tanh().item()
        value = self.value_head(successor).tanh().item()
        return successor, reward, value


def search(model, keys, state, actions, simulations):
    hidden, encodings, priors = model.root(state, actions)
    visits = [0] * len(keys)
    totals = [0.0] * len(keys)
    leaves = {}
    order = sorted(range(len(keys)), key=lambda i: keys[i])
    for simulation in range(simulations):
        def score(i):
            mean = totals[i] / visits[i] if visits[i] else 0.0
            bonus = EXPLORATION * priors[i] * math.sqrt(simulation + 1) / (1 + visits[i])
            return mean + bonus

        chosen = max(order, key=score)
        if chosen not in leaves:
            leaves[chosen] = model.expand_leaf(hidden, encodings[chosen])
        _, reward, value = leaves[chosen]
        totals[chosen] += reward + DISCOUNT * value
        visits[chosen] += 1

    rows = []
    for i, key in enumerate(keys):
        row = {"key": key, "prior": priors[i], "visits": visits[i],
               "visitFraction": visits[i] / simulations}
        if i in leaves:
            successor, reward, value = leaves[i]
            row.update(reward=reward, leafValue=value, meanReturn=totals[i]/visits[i],
                       latentSha256=sha256(successor.contiguous().numpy().tobytes()))
            assert abs(row["meanReturn"] - (reward + DISCOUNT * value)) < 1e-10
        rows.append(row)
    assert sum(visits) == simulations
    assert abs(sum(r["visitFraction"] for r in rows) - 1.0) < 1e-12
    assert abs(sum(priors) - 1) < 1e-6
    return rows


def counts(rows):
    return {r["key"]: r["visits"] for r in rows}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--checkpoint", type=Path)
    parser.add_argument("--simulations", type=int, default=512)
    args = parser.parse_args()
    if args.simulations < 1:
        parser.error("simulations must be positive")
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    torch.manual_seed(SEED)
    proof = json.loads((args.root / "root-check.public.json").read_bytes())
    raw = (args.root / "root-input.json").read_bytes()
    keys, state, actions = load_observation(raw, proof)
    args.out.mkdir(exist_ok=False)
    model = DiagnosticModel(state.numel(), actions.shape[1]).eval()
    checkpoint = args.checkpoint or (args.out / "untrained-smoke.pt")
    if args.checkpoint is None:
        torch.save(model.state_dict(), checkpoint)
    checkpoint_hash = sha256(checkpoint.read_bytes())
    model.load_state_dict(torch.load(checkpoint, map_location="cpu", weights_only=True), strict=True)
    with torch.inference_mode():
        results = search(model, keys, state, actions, args.simulations)
        reverse = torch.arange(len(keys) - 1, -1, -1)
        shuffled = search(model, list(reversed(keys)), state, actions[reverse], args.simulations)
        assert counts(results) == counts(shuffled), "search depended on candidate presentation order"

    for extras in [{"winner": "player1"}, {"postStateHash": proof["stateHash"]}, {"opponentPrivateHand": []}, {"oldLogProb": -1}]:
        modified = json.dumps(dict(json.loads(raw), **extras)).encode()
        try:
            load_observation(modified, dict(proof, inputFileSha256=sha256(modified)))
        except ValueError as e:
            assert str(e) == "unexpected observation fields"
        else:
            raise AssertionError("unexpected extra model input")
    try:
        load_observation(raw + b" ", proof)
    except ValueError as e:
        assert str(e) == "archived observation digest mismatch"
    else:
        raise AssertionError("damaged input accepted")

    visited = [row for row in results if row["visits"]]
    assert len({row["latentSha256"] for row in visited}) > 1, "no distinct action-conditioned leaf states"
    assert len({round(row["meanReturn"], 8) for row in visited}) > 1, "leaf returns did not distinguish actions"
    assert sha256(checkpoint.read_bytes()) == checkpoint_hash
    report = {"kind": "archived_player_view_untrained_muzero_root_search", "maxDepth": 1,
              "room": proof["room"], "revision": proof["revision"], "seat": proof["seat"],
              "observationHash": proof["observationHash"], "legalSpaceHash": proof["legalSpaceHash"],
              "rootInputSha256": sha256(raw), "checkpointSha256": checkpoint_hash,
              "checkpointSeed": SEED, "torchVersion": str(torch.__version__), "python": platform.python_version(),
              "cPuct": EXPLORATION, "discount": DISCOUNT, "simulations": args.simulations,
              "rootMenu": len(keys), "visitedActions": len(visited), "dynamicsCalls": len(visited),
              "visitTotal": sum(r["visits"] for r in results),
              "mostVisited": max(visited, key=lambda row: (row["visits"], row["key"])),
              "orderInvariantVisitCounts": True, "tamperedObservationRejected": True,
              "unexpectedModelFieldsRejected": ["winner", "postStateHash", "opponentPrivateHand", "oldLogProb"],
              "weightsUpdated": False, "trainingTruth": False, "rows": results}
    (args.out / "search.public.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({k: report[k] for k in
                      ("revision", "simulations", "visitedActions", "visitTotal", "checkpointSha256", "mostVisited")}))


if __name__ == "__main__":
    main()
