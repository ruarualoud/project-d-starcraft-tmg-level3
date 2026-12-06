"""Verify a cold checkpoint reload, per-edge evidence, and the untouched R30 restore."""
import argparse
import hashlib
import json
import sqlite3
from pathlib import Path


def read(file):
    return json.loads(file.read_bytes())


def verify_case(directory, native_file, search_file, reload_file):
    raw = (directory / search_file).read_bytes()
    assert (directory / reload_file).read_bytes() == raw
    search = json.loads(raw)
    native = read(directory / native_file)
    assert search["treeSha256"] == hashlib.sha256((directory / native_file).read_bytes()).hexdigest()
    assert native["archivedHeadUnchanged"] and search["candidateOrderInvariant"]
    assert sum(b["visits"] for b in search["branches"]) == search["budget"]
    assert sum(c["visits"] for b in search["branches"] for c in b["second"]) == search["reachedDepth2"]
    assert search["reachedDepth2"] == search["budget"] - len(native["branches"])
    assert search["signCounts"]["sameSeat"] > 0 and search["signCounts"]["handoff"] > 0
    assert search["maxIndependentBackupError"] < 1e-12
    rows = []
    for b in native["branches"]:
        observed = next(v for v in search["branches"] if v["key"] == b["rootKey"])
        assert b["nativeRootEdgeReplay"] and all(l["verifiedReplay"] for l in b["leaves"])
        assert all(l["stateHash"] != b["stateHash"] for l in b["leaves"])
        assert len(b["child"]["offeredKeys"]) == observed["fullChildMenu"]
        assert all(l["key"] == b["child"]["offeredKeys"][l["childIndex"]] for l in b["leaves"])
        assert {r["key"] for r in observed["second"]} == {l["key"] for l in b["leaves"]}
        rows.append({"rootIndex": b["rootIndex"], "actionType": b["actionType"], "rootVisits": observed["visits"],
                     "childSeat": b["child"]["seat"], "offeredCandidates": observed["fullChildMenu"],
                     "childActionTypes": b["child"]["types"],
                     "testedActions": [{"type": l["actionType"], "toPlayAfter": l["seat"], "visits":
                                       next(c["visits"] for c in observed["second"] if c["key"] == l["key"])}
                                      for l in b["leaves"]]})
    played = [b for b in native["branches"] if b.get("originalChildReproduced")]
    assert len(played) == 1 and any(l.get("originalGrandchildReproduced") for l in played[0]["leaves"])
    return {"rootCandidates": native["root"]["menuSize"], "rootSeat": native["root"]["seat"], "simulations": search["budget"],
            "depthTwoSimulations": search["reachedDepth2"], "branches": rows, "signedReplayOnEveryTestedEdge": True,
            "historicalTwoActionsReproduced": True, "coldReloadByteIdentical": True, "candidateOrderInvariant": True,
            "sameSeatAndHandoffBackups": search["signCounts"], "maxIndependentBackupError": search["maxIndependentBackupError"],
            "searchFileSha256": hashlib.sha256(raw).hexdigest()}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("directory", type=Path)
    p.add_argument("--extra-finite", action="store_true")
    args = p.parse_args()
    root = args.directory
    original = read(root / "restored.public.json")
    with sqlite3.connect((Path(original["restoredRoom"]) / "room.sqlite").as_uri() + "?mode=ro&immutable=1", uri=True) as db:
        assert db.execute("SELECT state_revision FROM sc_rooms WHERE room_id=?", (original["room"],)).fetchone() == (30,)
        payload = json.loads(db.execute("SELECT payload_json FROM sc_public_journal WHERE room_id=? AND sequence=?",
                                        (original["room"], 31)).fetchone()[0])["payload"]
        assert payload["postStateHash"] == original["stateHash"] and payload["journalHash"] == original["receiptHash"]
    out = {"originalRoom": original["room"], "originalArchiveStateRevision": 30, "originalArchiveStateHash": original["stateHash"],
           "weightsUpdated": False, "trainingTruth": False, "twoBranches": verify_case(root, "native-tree.public.json",
               "search.public.json", "reloaded.public.json")}
    if args.extra_finite:
        out["threeBranches"] = verify_case(root, "native-tree-with-finite.public.json", "three-branches.public.json",
                                           "three-branches-reloaded.public.json")
    with (root / "verification.public.json").open("x") as f:
        json.dump(out, f, indent=2)
    print(json.dumps(out))


if __name__ == "__main__":
    main()
