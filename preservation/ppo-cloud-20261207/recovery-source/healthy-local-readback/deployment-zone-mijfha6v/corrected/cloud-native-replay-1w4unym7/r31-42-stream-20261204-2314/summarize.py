"""Summarize a paired cloud run from normalized per-revision UTC timestamps."""
import argparse
import json
import math
from pathlib import Path
from statistics import median


def distribution(samples):
    ordered = sorted(samples)
    return {
        "n": len(samples),
        "min": ordered[0],
        "p50": median(ordered),
        "p95NearestRank": ordered[math.ceil(.95 * len(ordered)) - 1],
        "max": ordered[-1],
    }


def peak(intervals):
    # Half-open intervals exclude zero-duration waits. End events go first on ties.
    events = [(t, change) for start, end in intervals if end > start
              for t, change in ((start, 1), (end, -1))]
    current = highest = 0
    for _, change in sorted(events):
        current += change
        highest = max(highest, current)
    assert current == 0
    return highest


def summarize(rows):
    assert [r["revision"] for r in rows] == list(range(31, 43))
    assert len({r["commit"] for r in rows}) == len(rows)
    for i, r in enumerate(rows):
        assert r["genStart"] <= r["ready"] <= r["putStart"] <= r["putEnd"]
        assert r["receiveStart"] <= r["received"] <= r["ack"]
        assert r["ack"] >= r["ready"]
        if i:
            prev = rows[i - 1]
            assert prev["ready"] <= r["genStart"] and prev["putEnd"] <= r["putStart"]
            assert prev["ack"] <= r["ack"]
    inflight = [(r["ready"], r["ack"]) for r in rows]
    b_wait = [(r["putEnd"], r["receiveStart"]) for r in rows]
    put_wait = [(r["ready"], r["putStart"]) for r in rows]
    for r in rows:
        r["genStartToAckSeconds"] = r["ack"] - r["genStart"]
        r["readyToAckSeconds"] = r["ack"] - r["ready"]
        r["outstandingAtReady"] = sum(a <= r["ready"] < b for a, b in inflight)
        r["bWaitingAtPutEnd"] = sum(a <= r["putEnd"] < b for a, b in b_wait)
    def section(values):
        return {
            "fromGenerationStartToVerifiedArchiveSeconds": distribution([r["genStartToAckSeconds"] for r in values]),
            "fromCheckpointReadyToVerifiedArchiveSeconds": distribution([r["readyToAckSeconds"] for r in values]),
            "nativeGenerationSeconds": distribution([r["ready"] - r["genStart"] for r in values]),
            "aReadyToUploadStartSeconds": distribution([r["putStart"] - r["ready"] for r in values]),
            "aUploadSeconds": distribution([r["putEnd"] - r["putStart"] for r in values]),
            "stagedUntilBStartsReceivingSeconds": distribution([max(0, r["receiveStart"] - r["putEnd"]) for r in values]),
            "bReceiveSeconds": distribution([r["received"] - r["receiveStart"] for r in values]),
            "bReceivedToVerifiedArchiveSeconds": distribution([r["ack"] - r["received"] for r in values]),
        }
    wall = rows[-1]["ack"] - rows[0]["genStart"]
    return {
        "all12": section(rows),
        "warm11": section(rows[1:]),
        "maxGeneratedButNotYetVerified": peak(inflight),
        "maxStagedWaitingForBDownload": peak(b_wait),
        "maxAwaitingAUploadStart": peak(put_wait),
        "outstandingWhenLastCheckpointReady": rows[-1]["outstandingAtReady"],
        "outstandingAfterLastAck": sum(a <= rows[-1]["ack"] < b for a, b in inflight),
        "drainFromLastCheckpointReadySeconds": rows[-1]["readyToAckSeconds"],
        "wallFirstGenStartToLastAckSeconds": wall,
        "effectiveSecondsPerArchivedStep": wall / len(rows),
        "first6ReadyToAckMedianSeconds": median(r["readyToAckSeconds"] for r in rows[:6]),
        "last6ReadyToAckMedianSeconds": median(r["readyToAckSeconds"] for r in rows[6:]),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("timeline", type=Path)
    args = parser.parse_args()
    print(json.dumps(summarize(json.loads(args.timeline.read_text())), indent=2))
