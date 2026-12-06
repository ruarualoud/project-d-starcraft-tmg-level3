"""Validate producer artifacts and measure the full window, including failed attempts."""
import json
from pathlib import Path
from statistics import median
import sys

BASE = Path(__file__).resolve().parent
REFERENCE = BASE.parent / 'r31-42-stream-20261204-2314'
sys.path.insert(0, str(REFERENCE))
from summarize import distribution, peak


def load(path):
    return json.loads(path.read_bytes())


def producer_rows(first, recovery, expected):
    completed_later = {r['revision']: r for r in recovery['rows']} if recovery else {}
    failed = [r['revision'] for r in first['rows'] if not r['success']]
    assert set(failed) == set(completed_later)
    assert first['newGamesStarted'] == 0 and first['nativeExitCode'] == 0
    if recovery:
        assert recovery['nativeReplayInvocations'] == recovery['newMarkerGenerations'] == 0
        assert recovery['originalReadyFilesUnchanged'] and recovery['success']
    rows = []
    for x, e in zip(first['rows'], expected, strict=True):
        rev = x['revision']
        y = completed_later.get(rev, x)
        assert rev == e['revision'] == y['revision']
        assert x['requestId'] == y['requestId'] and x['permitRequestSha256'] == y['permitRequestSha256']
        assert x['archiveWrittenMonotonic'] <= x['objectHashStartedMonotonic'] <= x['readyMonotonic'] <= x['requestStartMonotonic']
        assert x['nativeSha256'] == e['rawSha256'] and x['bytes'] == e['rawBytes'] + 38
        assert x['sha256'] not in (e['rawSha256'], e['wireSha256'])
        assert x['sha256'] == y['sha256'] == y['actualWrittenSha256'] and x['bytes'] == y['actualWrittenBytes']
        assert x['decompressedBytesEqual'] and x['markerBytes'] == 32 and x['gzipExtraSubfield'] == 'PD'
        assert all(x[k] == e[k] for k in ('stateHash','checkpointHash','journalHash'))
        assert y['success'] and y['httpStatus'] == 200 and y['accountAuthorizationSent'] is False
        rows.append(dict(revision=rev, genStart=x['genStartUtc'], nativeReady=x['nativeGeneratedUtc'],
                         ready=x['readyUtc'], firstRequest=x['requestStartUtc'],
                         requestStart=y['requestStartUtc'], grantReceived=y['grantReceivedUtc'],
                         putStart=y['putStartUtc'], putEnd=y['putEndUtc'], recovered=rev in completed_later,
                         firstPermitAttempts=x['permitAttempts'], recoveryPermitAttempts=y['permitAttempts'] if rev in completed_later else 0,
                         requestId=x['requestId'], sha256=x['sha256'], size=x['bytes']))
    assert len(set(r['sha256'] for r in rows)) == len(set(r['requestId'] for r in rows)) == 12
    return rows


def full_window(rows, baseline):
    assert [r['revision'] for r in rows] == [r['revision'] for r in baseline] == list(range(31, 43))
    assert len(set(r['commit'] for r in rows)) == len(rows)
    for r in rows:
        assert r['genStart'] <= r['nativeReady'] <= r['ready'] <= r['firstRequest'] <= r['requestStart'] <= r['grantReceived'] <= r['putStart'] <= r['putEnd']
        assert r['receiveStart'] <= r['received'] <= r['ack'] and r['ready'] < r['ack']
    last_ready = max(r['ready'] for r in rows)
    last_ack = max(r['ack'] for r in rows)
    total = last_ack - min(r['genStart'] for r in rows)
    out = dict(wallSeconds=total, secondsPerArchive=total/len(rows), tailSeconds=last_ack-last_ready,
               peakReadyUnverified=peak([(r['ready'],r['ack']) for r in rows]),
               peakUploadedAwaitingReceive=peak([(r['putEnd'],r['receiveStart']) for r in rows]),
               outstandingAtLastReady=sum(r['ready'] <= last_ready < r['ack'] for r in rows),
               outstandingAtEnd=sum(r['ready'] <= last_ack < r['ack'] for r in rows))
    for label, cur, ref in [('all12',rows,baseline),('warm11',rows[1:],baseline[1:])]:
        out[label] = {}
        for key in ('genStart','ready'):
            times = [r['ack']-r[key] for r in cur]
            old = [r['ack']-r[key] for r in ref]
            out[label][key+'ToAck'] = dict(current=distribution(times), baseline=distribution(old),
                        medianDifference=median(times)-median(old), paired=distribution([a-b for a,b in zip(times,old,strict=True)]))
        out[label]['lastSuccessfulPermitRTT'] = distribution([r['grantReceived']-r['requestStart'] for r in cur])
    return out

def clock_range(samples):
    bounds = []
    for r in samples:
        if r.get('eligibleForClockEstimate', r.get('usableForClockEstimate')):
            assert r['httpStatus'] == 200 and not r['accountAuthorizationSent']
            date = r.get('serverDateUtc', r.get('serverDateUnixSeconds'))
            bounds.append((r['requestStartUtc']-date-1, r['responseEndUtc']-date))
    assert len(bounds) >= 2
    lo, hi = max(x[0] for x in bounds), min(x[1] for x in bounds)
    assert lo <= hi
    return [lo, hi]


def audit_archive(rows, b, expected):
    report = b['report']
    audit = report['audit']
    assert b['complete'] and b['allChecksPassed'] and report['allChecksPassed'] and audit['allChecksPassed']
    assert b['trainingRuns'] == b['newGames'] == report['precomputedTargetHashes'] == 0
    assert report['uniquePermits'] == 12 and report['grantWorkers'] == report['archiveWorkers'] == 1
    assert audit['before'] == audit['after'] and audit['outsidePerformanceWindow']
    tree = audit['after']
    assert tree['states'] == tree['receiptsB'] == 12
    assert set(tree['paths']) == {f"{b['scope']}/{folder}/r{rev}.json" for folder in ('states','receipts/B') for rev in range(31,43)}
    assert [r['revision'] for r in audit['redeliveries']] == [36,42]
    for x in audit['redeliveries']:
        assert x['archiveSuppressed'] and x['permitRecordUnchanged']
        assert x['headAfter'] == x['headBefore'] == tree['commit']
        assert x['newFiles'] == 0
        if 'deliveries' in report:
            assert any(d['requestId'] == x['requestId'] and d['duplicateRequest'] and d['reusedPermit'] for d in report['deliveries'])
        else:
            assert x['reusedIdenticalPermit'] and x['newPermits'] == 0
    for i,(row, step, grant, e) in enumerate(zip(rows, report['steps'],report['grants'],expected,strict=True)):
        assert row['revision'] == step['revision'] == grant['revision'] == e['revision']
        assert row['requestId'] == step['requestId'] == grant['requestId'] and row['sha256'] == step['sha256'] == grant['sha256']
        assert row['size'] == step['bytes'] == grant['bytes'] == step['download']['bytes']
        assert step['allChecksPassed'] and step['fextraSubfields'] == [{'bytes':32, 'idHex':'5044'}]
        assert all(step['identity'][k] == e[k] for k in ('stateHash','journalHash','checkpointHash'))
        if 'fixedReadbacks' in audit:
            check = audit['fixedReadbacks'][i]
            assert check['revision'] == e['revision'] and check['oldNativeJsonIdentical'] and check['fextra']
            assert (check['sha256'],check['bytes']) == (row['sha256'],row['size'])
            assert step['commit'] == check['fixedStepCommit'] and check['commit'] == tree['commit']
            receipt_sha = check['receiptSha256']
        else:
            assert step['fresh'] and step['archiveSource'] == 'actual authorized network gzip'
            assert step['formalCommitEnd'] <= step['fixedReadbackStart'] <= step['ackUtc']
            assert len(step['stateFileSha256']) == len(step['receiptSha256']) == 64
            if i:
                assert step['parentCommit'] == report['steps'][i-1]['commit']
            receipt_sha = step['receiptSha256']
        assert grant['scope'] == b['scope'].split('/')[-1] and grant['freshIssue']
        assert grant['requestReceivedUtc'] <= grant['issueStart'] <= grant['issueEnd']
        row.update(commit=step['commit'], ack=step['ackUtc'], receiveStart=step['download']['startUtc'],
                   received=step['download']['endUtc'], requestAtB=grant['requestReceivedUtc'],
                   grantStartAtB=grant['issueStart'], grantEndAtB=grant['issueEnd'],
                   receiptSha256=receipt_sha, stateHash=e['stateHash'], journalHash=e['journalHash'],
                   checkpointHash=e['checkpointHash'])
    assert report['steps'][-1]['commit'] == tree['commit']
    return tree['commit']


def save(name, data):
    path = BASE / name
    raw = (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode()
    if path.exists():
        assert path.read_bytes() == raw
    else:
        path.write_bytes(raw)


def verify(first_name='A-first.json', b_name='B-first.json', recovery_name='A-recovery.json', prefix='first'):
    reference = load(REFERENCE/'expected.json')
    a, b = load(BASE/first_name), load(BASE/b_name)
    recovery = load(BASE/recovery_name) if recovery_name else None
    rows = producer_rows(a, recovery, reference)
    assert b['scope'].split('/')[-1] == a['scope']
    head = audit_archive(rows, b, reference)
    summary = full_window(rows,load(REFERENCE/'timeline.json'))
    paths = ['A-clock.json','B-clock.json'] if prefix == 'first' else ['repeat-A-clock.json','repeat-B-clock.json']
    ca,cb = (clock_range(load(BASE/f)) for f in paths)
    summary.update(scope=a['scope'],performanceWindowClean=b['report']['performanceWindowClean'],stateCommit=head,
                   metricsCommit=b['metricsCommit'],successfulFirstPUTs=a['uploadedCount'],
                   recoveredRevisions=recovery['recoveredRevisions'] if recovery else [],
                   bTimestampCorrectionToASeconds=[ca[0]-cb[1],ca[1]-cb[0]],
                   warmIssuerSeconds=distribution([r['grantEndAtB']-r['grantStartAtB'] for r in rows[1:]]),
                   stateCount=12,receiptCount=12,duplicateArchiveCount=0,newGames=0,trainingRuns=0)
    save(prefix+'-timeline.json',rows)
    save(prefix+'-summary.json',summary)
    return summary


if __name__ == '__main__':
    print(json.dumps(verify(*sys.argv[1:]),indent=2))


