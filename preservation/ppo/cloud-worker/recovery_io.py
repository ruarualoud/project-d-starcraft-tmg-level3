"""Durable two-phase upload and backpressure for continuing existing rooms."""
import http.client
import json
import os
import shutil
import subprocess
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from archive_ack import confirm
from checkpoint import atomic, encode

def temporary_error(exc):
    if isinstance(exc, HTTPError):
        return exc.code in (408, 409, 412, 425, 429, 500, 502, 503, 504)
    if isinstance(exc,(TimeoutError, ConnectionError, URLError, http.client.IncompleteRead, subprocess.TimeoutExpired)):
        return True
    return isinstance(exc, RuntimeError) and str(exc).startswith('object PUT failed:')

def wait_capacity(spool, attempt, deadline):
    queue=spool/'queue'
    while time.time()<deadline:
        if (attempt/'archive-failure.json').exists():raise RuntimeError('archive stopped; preserving queued data')
        files=list(queue.glob('*.zip'))
        try:size=sum(p.stat().st_size for p in files)
        except FileNotFoundError:continue
        if len(files)<8 and size<256*1024**2 and shutil.disk_usage(spool).free>=512*1024**2:return
        atomic(attempt/'backpressure.json',encode(dict(utc=time.time(),count=len(files),bytes=size)))
        time.sleep(4)
    raise TimeoutError('attempt deadline while waiting for archive capacity')

def archive_ticket(route,spool,attempt,lane,row):
    path=spool/'queue'/row['file']
    marker=attempt/'sent'/(row['sha256']+'.json')
    if not marker.is_file():
        # The original SHA and room ticket survive either a failed PUT or a lost commit ACK.
        from checkpoint import file_sha
        if path.stat().st_size!=row['size'] or file_sha(path)!=row['sha256']:raise ValueError('local spool identity changed')
        route.upload(row,path)
        atomic(marker,encode({'sha256':row['sha256'],'size':row['size']}))
    else:
        if json.loads(marker.read_bytes())!={'sha256':row['sha256'],'size':row['size']}:raise ValueError('PUT marker conflict')
    receipt=route.verify(row)
    return confirm(spool,lane,row,receipt)

def retry(fn,attempt,step,deadline):
    start=time.time()
    delay=5
    while True:
        try:return fn()
        except Exception as error:
            if not temporary_error(error):raise
            if time.time()>=min(start+5400,deadline):raise TimeoutError('archive retry budget exhausted') from None
            retry_after=error.headers.get('Retry-After') if isinstance(error,HTTPError) else None
            wait=max(delay,int(retry_after or 0)) if str(retry_after or '0').isdigit() else delay
            wait=max(wait,getattr(error,'retry_at',0)-time.time())
            atomic(attempt/'retry.json',encode(dict(revision=step,since=start,utc=time.time(),after=wait,error=type(error).__name__,status=getattr(error,'code',None))))
            time.sleep(min(wait,max(0,min(start+5400,deadline)-time.time())))
            delay=min(120,delay*2)
