"""PUCT to depth two on an archived, referee-checked subset of real actions."""
import argparse
import hashlib
import importlib.util
import json
import math
import sys
from pathlib import Path

import torch


def read(file):
    return json.loads(file.read_bytes())


def sha(data):
    return hashlib.sha256(data).hexdigest()


def orient(value, from_seat, to_seat):
    if from_seat not in ("player1", "player2") or to_seat not in ("player1", "player2"):
        raise ValueError("expected two known seats")
    return value if from_seat == to_seat else -value


def reference_total(root, child, leaf, r0, r1, v2, discount):
    # Add rewards in a fixed player-one frame, independently of edge-by-edge backup.
    def in_player_one(value, seat):
        return {"player1": value, "player2": -value}[seat]
    first = in_player_one(r0, root) + discount * in_player_one(r1, child)
    if leaf is not None:
        first += discount ** 2 * in_player_one(v2, leaf)
    return first if root == "player1" else -first


class Edge:
    def __init__(self, key, prior, encoded):
        self.key, self.prior, self.encoded = key, prior, encoded
        self.visits, self.total = 0, 0.0
        self.expansion = None
        self.next_edges = []

    def record(self, value):
        self.visits += 1
        self.total += value

    @property
    def q(self):
        return self.total / self.visits if self.visits else 0.0


def select(edges, exploration):
    n = sum(edge.visits for edge in edges)
    return max(sorted(edges, key=lambda edge: edge.key),
               key=lambda edge: edge.q + exploration * edge.prior * math.sqrt(n + 1) / (1 + edge.visits))


def edges_for(model, hidden, keys, actions, chosen, reverse):
    indices = list(reversed(chosen)) if reverse else list(chosen)
    assert indices and len(indices) == len(set(indices))
    encoded = model.action_encoder(actions[indices]).tanh()
    priors = (encoded @ model.policy_head(hidden) / math.sqrt(hidden.numel())).softmax(0).tolist()
    return [Edge(keys[i], p, vector) for i, p, vector in zip(indices, priors, encoded)]


def load_branches(directory, tree, root_keys):
    branches = {}
    for b in tree["branches"]:
        assert root_keys[b["rootIndex"]] == b["rootKey"]
        raw = (directory / b["featureFile"]).read_bytes()
        assert sha(raw) == b["featureSha256"]
        actions = json.loads(raw)
        keys = [option["key"] for option in actions]
        assert keys == b["child"]["offeredKeys"] and len(keys) == len(set(keys)) == b["child"]["menuSize"]
        assert b["child"]["legalSpaceHash"] != tree["root"]["legalSpaceHash"]
        for option in actions:
            assert set(option) == {"key", "features"}
        leaves = {}
        indices = []
        for leaf in b["leaves"]:
            i = leaf["childIndex"]
            assert keys[i] == leaf["key"] and leaf["verifiedReplay"]
            indices.append(i)
            leaves[keys[i]] = None if leaf["terminal"] else leaf["seat"]
        features = torch.tensor([a["features"] for a in actions], dtype=torch.float32)
        assert features.isfinite().all()
        branches[b["rootKey"]] = {
            "index": b["rootIndex"], "seat": b["child"]["seat"], "keys": keys, "features": features,
            "selected": indices, "leaf_seats": leaves,
        }
    return branches


def search(model, root_seat, keys, state, actions, branches, budget, gamma, exploration, reverse=False):
    hidden = model.representation(state).tanh()
    root_edges = edges_for(model, hidden, keys, actions, [b["index"] for b in branches.values()], reverse)
    max_error = 0.0
    reached_two = 0
    sign_counts = {"sameSeat": 0, "handoff": 0}

    def count_sign(a, b):
        if b is not None:
            sign_counts["sameSeat" if a == b else "handoff"] += 1

    for _ in range(budget):
        first = select(root_edges, exploration)
        b = branches[first.key]
        child_seat = b["seat"]
        if first.expansion is None:
            first.expansion = model.expand_leaf(hidden, first.encoded)
            h1, r0, v1 = first.expansion
            first.next_edges = edges_for(model, h1, b["keys"], b["features"], b["selected"], reverse)
            first.record(r0 + gamma * orient(v1, child_seat, root_seat))
            count_sign(root_seat, child_seat)
            continue
        h1, r0, _ = first.expansion
        second = select(first.next_edges, exploration)
        if second.expansion is None:
            second.expansion = model.expand_leaf(h1, second.encoded)
        _, r1, v2 = second.expansion
        leaf_seat = b["leaf_seats"][second.key]
        child_value = r1 if leaf_seat is None else r1 + gamma * orient(v2, leaf_seat, child_seat)
        root_value = r0 + gamma * orient(child_value, child_seat, root_seat)
        err = abs(root_value - reference_total(root_seat, child_seat, leaf_seat, r0, r1, v2, gamma))
        max_error = max(max_error, err)
        assert err < 1e-12
        second.record(child_value)
        first.record(root_value)
        count_sign(root_seat, child_seat)
        count_sign(child_seat, leaf_seat)
        reached_two += 1
    assert sum(e.visits for e in root_edges) == budget
    assert all(e.expansion is not None and e.visits == 1 + sum(c.visits for c in e.next_edges) for e in root_edges)
    assert reached_two == budget - len(root_edges)
    rows = []
    for e in sorted(root_edges, key=lambda edge: edge.key):
        b = branches[e.key]
        rows.append({"index": b["index"], "key": e.key, "visits": e.visits, "mean": e.q,
                     "childSeat": b["seat"], "fullChildMenu": len(b["keys"]), "sampled": len(e.next_edges),
                     "second": [{"key": c.key, "index": b["keys"].index(c.key), "visits": c.visits,
                                 "mean": c.q, "nextSeat": b["leaf_seats"][c.key]} for c in sorted(e.next_edges, key=lambda c: c.key)]})
    return {"budget": budget, "reachedDepth2": reached_two, "signCounts": sign_counts,
            "maxIndependentBackupError": max_error, "branches": rows}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("prior", type=Path)
    parser.add_argument("tree", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--native-tree", default="native-tree.public.json")
    args = parser.parse_args()
    sys.dont_write_bytecode = True
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    spec = importlib.util.spec_from_file_location("first_ply", args.prior / "search-smoke.py")
    old = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(old)
    proof = read(args.prior / "root-check.public.json")
    native = read(args.tree / args.native_tree)
    assert proof["room"] == native["room"] and proof["stateHash"] == native["rootStateHash"]
    assert proof["observationHash"] == native["root"]["observationHash"] and native["archivedHeadUnchanged"]
    keys, state, features = old.load_observation((args.prior / "root-input.json").read_bytes(), proof)
    branches = load_branches(args.tree, native, keys)
    checkpoint = args.prior / "initial/untrained-smoke.pt"
    checkpoint_id = sha(checkpoint.read_bytes())
    assert checkpoint_id == read(args.prior / "verification.public.json")["checkpointSha256"]
    model = old.DiagnosticModel(state.numel(), features.shape[1]).eval()
    model.load_state_dict(torch.load(checkpoint, map_location="cpu", weights_only=True))
    with torch.inference_mode():
        params = (model, proof["seat"], keys, state, features, branches, 512, old.DISCOUNT, old.EXPLORATION)
        main_run = search(*params)
        other_order = search(*params, reverse=True)
    def visits(run):
        return {b["key"]: (b["visits"], {c["key"]: c["visits"] for c in b["second"]}) for b in run["branches"]}
    assert visits(main_run) == visits(other_order)
    assert sha(checkpoint.read_bytes()) == checkpoint_id
    report = {"schema": "native_menu_assisted_muzero_depth2_smoke", "checkpointSha256": checkpoint_id,
              "rootObservationHash": proof["observationHash"], "rootMenu": len(keys),
              "treeSha256": sha((args.tree / args.native_tree).read_bytes()),
              "candidateOrderInvariant": True, "weightsUpdated": False, "trainingTruth": False, **main_run}
    with args.output.open("x") as fh:
        json.dump(report, fh, indent=2)
    print(json.dumps(report))


if __name__ == "__main__":
    main()
