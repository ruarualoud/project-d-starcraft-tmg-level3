"""Rearm the finite observer after the exact recorded R318 failure was recovered."""
import json
import os
from pathlib import Path
import runpy
import sys

base=Path(__file__).resolve().parents[2]/'starcraft-cloud-selfplay-20261205-pair01'
sys.path.insert(0,str(base))
watch=runpy.run_path(str(base/'watch-archive-status.py'))['observe']
parse=watch.__globals__['parse_event']
old=json.loads((base/'r271-monitor/A_NATIVE_EXITED-r318.json').read_bytes())


def read_event(row,run,room,now):
    event=parse(row,run,room,now)
    if (event['kind']=='failed' and event['revision']==old['revision'] and
        event['code']==old['code'] and abs(event['utc']-old['sourceUtc'])<0.001):
        return dict(event,kind='previously_recorded_failure')
    return event


watch.__globals__['parse_event']=read_event
if __name__=='__main__':
    os.umask(0o077)
    with os.fdopen(int(sys.argv[1])) as stream:
        config=json.load(stream)
    watch(config,Path(sys.argv[2]))
