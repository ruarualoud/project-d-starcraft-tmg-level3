"""Check independent replay reports against archived native receipts."""
import argparse
import gzip
import hashlib
import json
import math
import statistics
from pathlib import Path

def rows(file):
    data=file.read_bytes()
    return json.loads(data),hashlib.sha256(data).hexdigest()

def distribution(values):
    sorted_values=sorted(values)
    return {'min':sorted_values[0],'median':statistics.median(values),
            'p95NearestRank':sorted_values[math.ceil(.95*len(values))-1],'max':sorted_values[-1]}

def main():
    parser=argparse.ArgumentParser()
    for k in ('fixture','a','b','output'): parser.add_argument(k,type=Path)
    args=parser.parse_args()
    fixture=json.loads(gzip.decompress(args.fixture.read_bytes()))
    expected={r['postStateRevision']:(r['postStateHash'],r['journalHash']) for r in fixture['receipts']}
    lanes={};results={};checkpoints={}
    for lane,p in zip('AB',(args.a,args.b)):
        data,file_sha=rows(p); assert data['lane']==lane
        steps=data['steps'];assert [x['revision'] for x in steps]==list(expected)==list(range(31,43))
        assert data['fixtureSha256']==hashlib.sha256(args.fixture.read_bytes()).hexdigest()
        assert all(expected[x['revision']]==(x['stateHash'],x['journalHash']) for x in steps)
        assert all(x['stepStartedUtc']<=x['stepEndedUtc'] for x in steps)
        ck=[x['checkpointHash'] for x in steps]
        if lane=='A':checkpoints=ck
        else:assert ck==checkpoints
        results[lane]={'reportSha256':file_sha,'stepSeconds':distribution([x['endToEndSeconds'] for x in steps]),
                       'rulesReplaySeconds':distribution([x['replayMs']/1000 for x in steps]),
                       'localCheckpointSeconds':distribution([x['localCheckpointMs']/1000 for x in steps]),
                       'hfSaveAndReadbackSeconds':distribution([x['hubSeconds'] for x in steps]),
                       'workerPeakRSSMiB':max(x['maxRssKiB'] for x in steps)/1024,
                       'driverPeakRSSMiB':max(x['driverPeakRssKiB'] for x in steps)/1024,
                       'endCgroupBytes':data['cgroupAtEndBytes']}
        lanes[lane]=data
    a,b=lanes['A'],lanes['B'];assert a['scope']==b['scope']
    overlap=0
    for x in a['steps']:
        for y in b['steps']:
            overlap+=max(0,min(x['stepEndedUtc'],y['stepEndedUtc'])-max(x['stepStartedUtc'],y['stepStartedUtc']))
    ev=b['events']
    assert any(x['event']=='interrupted_after_commit' and x['exitCode']==-9 and x['revision']==36 for x in ev)
    assert any(x['event']=='restored_from_hub' and x['checkpointHash']==checkpoints[5] for x in ev)
    assert any(x['event']=='duplicate_suppressed' and x['revision']==36 for x in ev)
    boots=[x for x in ev if x['event']=='worker_ready']
    assert [x['revision'] for x in boots]==[30,36] and boots[0]['pid']!=boots[1]['pid']
    assert boots[-1]['stateHash']==expected[36][0]
    assert overlap>0
    out={'scope':a['scope'],'lanes':results,'actualStepOverlapSeconds':overlap,'revisionsCheckedPerLane':12,
         'all24StateAndJournalHashesMatch':True,'checkpointHashesAgree':True,'recoveryRevision':36,'duplicateRedeliverySuppressed':True,
         'otherAttemptOverlapsIncluded':False}
    with args.output.open('x') as fh:json.dump(out,fh,indent=2)
    print(json.dumps(out))

if __name__=='__main__':main()

