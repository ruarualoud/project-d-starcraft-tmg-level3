import collections
import datetime
import hashlib
import json
import math
import sqlite3
import statistics
import sys
from contextlib import closing
from pathlib import Path

def read_uri(directory):
    db = directory/'room.sqlite'
    wal = directory/'room.sqlite-wal'
    result = directory/'result.public.json'
    if result.is_file() and not wal.exists():
        final = json.loads(result.read_bytes())
        if final.get('terminated') is True and final.get('truncated') is False:
            return db.as_uri()+'?mode=ro&immutable=1'
    return db.as_uri()+'?mode=ro'

def summarize(directory):
    room = directory.name
    with closing(sqlite3.connect(read_uri(directory),uri=True,timeout=5)) as db:
        db.execute('BEGIN')
        head = db.execute('SELECT state_revision FROM sc_rooms WHERE room_id=?',(room,)).fetchone()[0]
        rows = list(db.execute("""SELECT
            json_extract(payload_json,'$.payload.preStateHash'), json_extract(payload_json,'$.payload.postStateHash'),
            json_extract(payload_json,'$.payload.action.sideKey'), json_extract(payload_json,'$.payload.legalSpaceHash'),
            json_extract(payload_json,'$.payload.journalHash'), json_extract(payload_json,'$.payload.preStateRevision'),
            json_extract(payload_json,'$.payload.postStateRevision'),json_extract(payload_json,'$.payload.action.phase')
            FROM sc_public_journal WHERE room_id=? AND json_extract(payload_json,'$.type')='accepted_transition'
            ORDER BY sequence""",(room,)))
    assert len(rows) == head and head > 0
    prefix = hashlib.sha256()
    sizes, distances, entropy = [], [], []
    by_phase = collections.defaultdict(lambda: collections.Counter())
    seat_counts = collections.Counter()
    selected = collections.Counter()
    policy_ids = set()
    last_seat = None
    switches = 0
    unset_rewards = 0
    with (directory/'samples.ndjson').open('rb') as stream:
        for i, (pre,post,seat,leg,receipt,pre_revision,post_revision,signed_phase) in enumerate(rows):
            line = stream.readline()
            assert line.endswith(b'\n')
            prefix.update(line)
            step = json.loads(line)
            assert i == step['stateRevision'] == pre_revision and post_revision == i+1
            assert step['toPlay'] == seat and pre == step['stateHash'] and leg == step['legalSpaceHash']
            if i: assert rows[i-1][1] == pre
            order, probs, proposals, index = (step[k] for k in ('candidateOrder','probabilities','candidateProposals','actionIndex'))
            n = len(order)
            assert 0 <= index < n and len(probs) == len(proposals) == n and len(set(order)) == n
            assert order[index] == step['actionKey'] and proposals[index] == step['proposal']
            assert all(math.isfinite(v) and 0 <= v <= 1 for v in probs)
            assert abs(math.fsum(probs)-1) < 1e-9 and probs[index] > 0
            assert abs(step['oldLogProb']-math.log(probs[index])) < 1e-9 and math.isfinite(step['oldValue'])
            policy_ids.add(step['policyId'])
            sizes.append(n)
            phase = signed_phase or step['semantic'].get('phase','unspecified')
            label = 'multiChoice' if n > 1 else 'forced'
            by_phase[phase][label] += 1
            seat_counts[seat] += 1
            selected[step['semantic']['actionType']] += 1
            if n > 1:
                distances.append(math.fsum(abs(v-1/n) for v in probs)/2)
                entropy.append(-math.fsum(v*math.log(v) for v in probs if v)/math.log(n))
            switches += int(last_seat is not None and seat != last_seat)
            last_seat = seat
            unset_rewards += int(step.get('reward') is None)
    assert len(policy_ids)==1
    return {'room':room,'committed':head,'receiptHash':rows[-1][4],'samplePrefixSha256':prefix.hexdigest(),
        'policyId':next(iter(policy_ids)),'validatedSampleReceiptLinks':head,'rawRewardsUnset':unset_rewards,
        'multiChoice':len(distances),'forced':head-len(distances),'medianMenuSize':statistics.median(sizes),
        'maximumMenuSize':max(sizes),'meanTvFromUniformMultiChoice':statistics.mean(distances) if distances else None,
        'meanNormalizedEntropyMultiChoice':statistics.mean(entropy) if entropy else None,'byPhase':dict(by_phase),
        'bySeat':dict(seat_counts),'distinctChosenActionTypes':len(selected),'sameSeatTransitions':head-1-switches,'seatSwitches':switches}

if __name__ == '__main__':
    s, output = map(Path,sys.argv[1:])
    records=[]
    for job in json.loads((s/'live-collectors.public.json').read_bytes()):
        room=s/'campaign-games-active'/job['job']/job['room']
        row=summarize(room)
        row['informationMode']=job['mode']
        records.append(row)
    report={'at':datetime.datetime.now().astimezone().isoformat(),'stage':'committed_prefix','rooms':records,
        'coldReplayCompleted':False,'independentGameOutcomes':0,'trainingTruth':False}
    with output.open('x') as f:json.dump(report,f,indent=2)
    print([(x['informationMode'],x['committed'],x['multiChoice'],x['forced'],x['sameSeatTransitions']) for x in records])
