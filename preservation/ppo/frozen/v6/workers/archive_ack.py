"""Discard only a staged payload whose remote fixed-commit receipt has been authenticated."""
import json
from pathlib import Path
import re
from checkpoint import atomic,encode,file_sha
BATCH='cloud-selfplay-20261205-pair01'

def confirm(spool,lane,queued,receipt):
    name=queued['file']
    if not re.fullmatch(r'r[0-9]{6}\.zip|final\.zip',name) or lane not in ('A','B'):
        raise ValueError('unexpected staged file')
    if (receipt.get('batch'),receipt.get('lane'),receipt.get('verified'))!=(BATCH,lane,True):
        raise ValueError('wrong receipt scope')
    if not re.fullmatch('[a-f0-9]{40}',receipt.get('commit','')):
        raise ValueError('fixed HF commit required')
    for key in ('revision','kind','room','sha256','size','stateHash','receiptHash','previousFileSha256'):
        if receipt.get(key)!=queued[key]:raise ValueError('archive receipt mismatch: '+key)
    target=spool/'queue'/name
    marker=spool/'acks'/(Path(name).stem+'.json')
    new=encode(receipt)
    if marker.exists() and marker.read_bytes()!=new:
        old=json.loads(marker.read_bytes())
        if any(old[k]!=receipt[k] for k in ('sha256','size','room','revision','kind','stateHash','receiptHash','previousFileSha256','lane','batch')):raise ValueError('conflicting fixed receipt')
    if target.exists() and (target.is_symlink() or target.stat().st_size!=queued['size'] or file_sha(target)!=queued['sha256']):
        raise ValueError('staged bytes differ at cleanup')
    if not target.exists() and not marker.exists():raise ValueError('unverified staged object is missing')
    if not marker.exists():atomic(marker,new)
    if target.exists():target.unlink()
    ticket=target.with_suffix('.json')
    if ticket.exists():ticket.unlink()
    return marker

