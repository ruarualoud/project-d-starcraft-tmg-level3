"""Cross-check the two cloud reports, immutable commit audit and prior fixture."""
import hashlib
import json
from pathlib import Path

from summarize import distribution, peak, summarize


BASE = Path(__file__).resolve().parent
read = lambda name: json.loads((BASE / name).read_bytes())


def store(name, data):
    content = (json.dumps(data, indent=2, ensure_ascii=False) + "\n").encode()
    path = BASE / name
    if path.exists():
        assert path.read_bytes() == content
    else:
        path.write_bytes(content)


def clock_bounds(name):
    bounds = []
    for row in read(name):
        assert row["outsidePerformanceWindow"] and row["httpStatus"] == 200
        if row.get("eligibleForClockEstimate", row.get("usableForClockEstimate")):
            date = row.get("serverDateUtc", row.get("serverDateUnixSeconds"))
            bounds.append((row["requestStartUtc"] - date - 1, row["responseEndUtc"] - date))
    assert len(bounds) == 8
    low, high = max(x[0] for x in bounds), min(x[1] for x in bounds)
    assert low <= high
    return low, high


def verify():
    a, b, expected = read("A.json"), read("B.json"), read("expected.json")
    assert a["scope"] == b["scope"].split("/")[-1] == BASE.name
    assert a["newGamesStarted"] == b["newGames"] == b["trainingRuns"] == 0
    assert a["success"] and a["nativeExitCode"] == 0 and b["allChecksPassed"] and b["performanceWindowClean"]
    assert a["uploaderWorkers"] == b["workerCount"] == 1 and a["queueCapacity"] >= len(expected)
    assert b["audit"]["outsidePerformanceWindow"] and b["audit"]["allChecksPassed"]
    assert [r["revision"] for r in b["audit"]["redeliveries"]] == [36, 42]
    for row in b["audit"]["redeliveries"]:
        assert row["suppressed"] and row["newFiles"] == 0
        assert row["headBefore"] == row["headAfter"] == b["finalStateCommit"]
    assert b["audit"]["before"] == b["audit"]["after"]
    audit = b["audit"]["after"]
    assert audit["fileCount"] == 24 and audit["stateCount"] == audit["receiptBCount"] == 12
    assert set(audit["paths"]) == {
        f"experiments/old-room-phase1/{a['scope']}/{folder}/r{rev}.json"
        for folder in ("states", "receipts/B") for rev in range(31, 43)
    }
    rows = []
    for x, y, e, commit in zip(a["rows"], b["steps"], expected, b["audit"]["stepFixedCommitsVerified"], strict=True):
        for name in ["revision", "rawSha256", "wireSha256", "checkpointHash", "stateHash", "journalHash"]:
            assert x[name] == y[name] == e[name]
        for key in ("raw", "wire"):
            assert x[key+"Bytes"] == y[key+"Size"] == e[key+"Bytes"]
        assert x["actualWrittenBytes"] == y["download"]["bytes"] == e["wireBytes"]
        assert x["actualWrittenSha256"] == e["wireSha256"]
        assert x["success"] and x["httpStatus"] == y["download"]["httpStatus"] == 200
        assert not x["accountAuthorizationSent"]
        assert y["commit"] == commit and y["fresh"] and y["newFiles"] == 2 and y["allChecksPassed"]
        rows.append(dict(revision=e["revision"], genStart=x["genStartUtc"], ready=x["generatedUtc"],
                         putStart=x["putStartUtc"], putEnd=x["putEndUtc"], receiveStart=y["download"]["startUtc"],
                         received=y["download"]["endUtc"], ack=y["ackUtc"], commit=commit))
    summary = summarize(rows)
    ca, cb = clock_bounds("A-clock.json"), clock_bounds("B-clock.json")
    shifts = [ca[0] - cb[1], ca[1] - cb[0]]
    sensitivity = []
    for shift in shifts:
        shifted = [dict(r, receiveStart=r["receiveStart"]+shift, received=r["received"]+shift, ack=r["ack"]+shift) for r in rows]
        alt = summarize(shifted)
        sensitivity.append({k: alt[k] for k in ("maxGeneratedButNotYetVerified", "maxStagedWaitingForBDownload", "outstandingWhenLastCheckpointReady")})
    summary.update({
        "scope": a["scope"], "finalStateCommit": b["finalStateCommit"], "bMetricsCommit": b["metricsCommit"],
        "clockLocalMinusHttpDateSeconds": {"A": ca, "B": cb}, "bTimestampCorrectionToASeconds": shifts,
        "backlogAtClockBounds": sensitivity, "clockNote": "Raw UTC timestamps for reported cross-VM latencies. Clock check after the run.",
        "stagedWhileBIsFinishingEarlierRevisionPeak": peak([(r["putEnd"], prev["ack"]) for prev, r in zip(rows, rows[1:])]),
        "warmBFormalCommitSeconds": distribution([r["formalCommit"]["seconds"] for r in b["steps"][1:]]),
        "warmBFixedReadbackSeconds": distribution([r["readback"]["seconds"] for r in b["steps"][1:]]),
        "transportBytes": sum(r["wireBytes"] for r in expected), "nativeCheckpointBytes": sum(r["rawBytes"] for r in expected),
        "aUploadRetries": sum(r["retries"] for r in a["rows"]), "bConflicts": sum(r["conflicts"] for r in b["steps"]),
        "bReportedWaitRetries": sum(r["wait"]["retries"] for r in b["steps"]),
        "overlaps": a["consecutiveGenerationUploadOverlaps"], "producerDurationSeconds": a["secondsFromFirstGen"],
        "bFirstObjectPolls": b["steps"][0]["wait"]["polls"],
        "receiverStartToFirstGenSeconds": rows[0]["genStart"] - b["performance"]["startUtc"],
        "stateFiles": audit["stateCount"], "receipts": audit["receiptBCount"], "redeliveriesSuppressed": 2,
        "newGames": b["newGames"], "trainingRuns": b["trainingRuns"],
        "inputsSha256": {name: hashlib.sha256((BASE/name).read_bytes()).hexdigest() for name in ("A.json", "B.json", "A-clock.json", "B-clock.json", "expected.json")},
    })
    store("timeline.json", rows)
    store("summary.json", summary)
    return summary


if __name__ == "__main__":
    print(json.dumps(verify(), indent=2))
