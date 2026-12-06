"""Isolated one-step regression hook; no remote ACKs are fabricated."""
import os,sys,time
from pathlib import Path
from checkpoint import stage,atomic,encode
room,spool,revision,state,receipt=sys.argv[1:6];room=Path(room);revision=int(revision)
assert revision==271 and 'segment-v6-prep-' in str(room)
row=stage(room,Path(spool),revision,state,receipt)
attempt=Path(os.environ['PAIR_RECOVERY_ATTEMPT'])
atomic(attempt/'offline-step.ready.json',encode({'room':room.name,'revision':revision,'pid':os.getpid(),'ppid':os.getppid(),'stateHash':state,'receiptHash':receipt,'utc':time.time(),'fixtureOnly':True}))
until=float(os.environ['PAIR_RECOVERY_DEADLINE'])
while time.time()<until:time.sleep(.25)
raise TimeoutError('offline fixture wait expired')
