"""Independently check search visits and summarize the archived movement after search."""
import argparse
import hashlib
import json
import math
from pathlib import Path


def load(file):
    return json.loads(file.read_bytes())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("test_dir", type=Path)
    parser.add_argument("archive_review", type=Path)
    args = parser.parse_args()
    directory = args.test_dir
    first_file = directory / "initial/search.public.json"
    second_file = directory / "reload/search.public.json"
    assert first_file.read_bytes() == second_file.read_bytes(), "cold checkpoint reload changed the result"
    report = load(first_file)
    assert report["maxDepth"] == 1
    keys = [a["key"] for a in report["rows"]]
    priors = [a["prior"] for a in report["rows"]]
    only_prior = [0] * len(keys)
    order = sorted(range(len(keys)), key=lambda i: keys[i])
    for n in range(report["simulations"]):
        i = max(order, key=lambda i: report["cPuct"] * priors[i] * math.sqrt(n + 1) / (1 + only_prior[i]))
        only_prior[i] += 1
    final_visits = [row["visits"] for row in report["rows"]]
    changed = sum(a != b for a, b in zip(only_prior, final_visits))
    assert changed > 0
    archive = load(args.archive_review / "first-terminal-external-readback.public.json")
    source = Path(archive["restoredRoom"]) / "samples.ndjson"
    with source.open("rb") as stream:
        sample = next(s for line in stream if (s := json.loads(line))["stateRevision"] == report["revision"])
    assert sample["candidateOrder"] == keys
    idx = keys.index(report["mostVisited"]["key"])
    move = next((r["relationships"] for r in sample.get("movementOptions", []) if r["index"] == idx), None)
    result = {
        "room": report["room"], "revision": report["revision"], "seat": report["seat"],
        "rootCandidates": len(keys), "movementOptions": len(sample.get("movementOptions", [])),
        "simulations": sum(final_visits), "visitedActions": report["visitedActions"],
        "differentCountsAfterZeroingLeafReturns": changed, "mostVisitedRootIndex": idx,
        "mostVisitedCount": final_visits[idx], "sameIndexPriorOnlyCount": only_prior[idx],
        "archivedChoiceIndex": sample["actionIndex"], "archivedActionType": sample["semantic"]["actionType"],
        "mostVisitedMovement": None if move is None else {
            k: move[k] for k in ("round", "phase", "travelledMilliInches", "speedBudgetMilliInches")},
        "identicalBytesAfterColdCheckpointReload": True, "candidateOrderInvariance": True,
        "maxSearchDepth": report["maxDepth"], "weightsUpdated": False, "trainingTruth": False,
        "searchResultSha256": hashlib.sha256(first_file.read_bytes()).hexdigest(),
        "checkpointSha256": report["checkpointSha256"]
    }
    with (directory / "verification.public.json").open("x") as output:
        json.dump(result, output, indent=2)
    print(json.dumps(result))


if __name__ == "__main__":
    main()
