"""Compare matched revisions of the on-demand and pre-signed cloud runs."""
import json
import hashlib
from pathlib import Path
from statistics import median
import sys


BASE = Path(__file__).resolve().parent
PRESIGNED = BASE.parent / "r31-42-stream-20261204-2314"
sys.path.insert(0, str(PRESIGNED))
from summarize import distribution, peak, summarize


def compare(dynamic, baseline):
    assert [r["revision"] for r in dynamic] == [r["revision"] for r in baseline] == list(range(31, 43))
    for r in dynamic:
        assert r["genStart"] <= r["nativeReady"] <= r["ready"] <= r["requestStart"] <= r["grantReceived"] <= r["putStart"]
        assert r["requestAtB"] <= r["grantStartAtB"] <= r["grantEndAtB"]
    current = summarize(dynamic)
    prior = summarize(baseline)
    for section, new_rows, old_rows in (("all12", dynamic, baseline), ("warm11", dynamic[1:], baseline[1:])):
        current[section]["permitRoundTripSeconds"] = distribution([r["grantReceived"] - r["requestStart"] for r in new_rows])
        current[section]["issuerSeconds"] = distribution([r["grantEndAtB"] - r["grantStartAtB"] for r in new_rows])
        current[section]["gzipMarkAndValidationSeconds"] = distribution([r["ready"] - r["nativeReady"] for r in new_rows])
        current[section]["readyToRequestSeconds"] = distribution([r["requestStart"] - r["ready"] for r in new_rows])
        for label, field in (("generationToAck", "genStartToAckSeconds"), ("readyToAck", "readyToAckSeconds")):
            a = [r[field] for r in new_rows]
            b = [r[field] for r in old_rows]
            current[section][label+"ComparisonSeconds"] = {
                "onDemandMedian": median(a),
                "presignedMedian": median(b),
                "differenceOfMedians": median(a) - median(b),
                "pairedDifferences": distribution([x-y for x, y in zip(a, b, strict=True)]),
            }
    current["peakReadyButWithoutPermit"] = peak([(r["ready"], r["grantReceived"]) for r in dynamic])
    current["peakReadyWaitingToSendRequest"] = peak([(r["ready"], r["requestStart"]) for r in dynamic])
    keys = ("effectiveSecondsPerArchivedStep", "wallFirstGenStartToLastAckSeconds",
            "drainFromLastCheckpointReadySeconds", "maxGeneratedButNotYetVerified", "maxStagedWaitingForBDownload")
    current["presignedReference"] = {k: prior[k] for k in keys}
    return current


def paired_report():
    def read(name):
        return json.loads((BASE / name).read_bytes())

    rows = read("repeat-timeline.json")
    first = read("first-timeline.json")
    baseline_path = "../r31-42-stream-20261204-2314/timeline.json"
    out = compare(rows, read(baseline_path))
    producer = read("repeat-A.json")
    archive = read("repeat-B.json")["report"]
    start, end = rows[0]["genStart"], rows[-1]["ack"]
    limits = [event for event in archive["ntfyHttpTrace"] if event["httpStatus"] == 429]
    window = archive["performance"]
    out["relay429"] = {
        "wholeTrace": len(limits),
        "withinBWindow": sum(window["startUtc"] <= e["startUtc"] <= window["endUtc"] for e in limits),
        "withinGenerationToLastAck": sum(start <= e["startUtc"] <= end for e in limits),
        "retryAfterSeconds": sorted(set(e["retryAfter"] for e in limits)),
        "serviceCode": sorted(set(e["serviceCode"] for e in limits)),
    }
    assert [r["receiptSha256"] for r in rows] == [r["receiptSha256"] for r in first]
    assert len({r["sha256"] for r in rows + first}) == 24
    out["fileHashesDistinctAcrossTrials"] = 24
    out["matchingSemanticReceiptsAcrossTrials"] = 12
    out["rateLimitEvidenceCommit"] = "16507f2bfa0cc42b90cc8a925f1a4be6250da9bd"
    inputs = ["A-first.json", "A-recovery.json", "B-first.json", "A-clock.json", "B-clock.json",
              "repeat-A.json", "repeat-B.json", "repeat-A-clock.json", "repeat-B-clock.json",
              "first-timeline.json", "repeat-timeline.json", baseline_path]
    out["inputsSha256"] = {n: hashlib.sha256((BASE/n).read_bytes()).hexdigest() for n in inputs}
    out["urlScope"] = archive["scope"]
    out["bWindowSeconds"] = window["endUtc"] - window["startUtc"]
    out["repeatBCommitMedianSeconds"] = median(r["formalCommitEnd"]-r["formalCommitStart"] for r in archive["steps"][1:])
    out["aWindowSeconds"] = producer["secondsFromFirstGen"]
    out["hfCASconflicts"] = sum(r["conflicts"] for r in archive["steps"])
    out["firstIssueRequestSuccesses"] = sum(r["permitAttempts"] == 1 and r["success"] for r in producer["rows"])
    out["singleAttemptUploads"] = sum(r["attempts"] == 1 and r["success"] for r in producer["rows"])
    return out


if __name__ == "__main__":
    print(json.dumps(paired_report(), indent=2))
