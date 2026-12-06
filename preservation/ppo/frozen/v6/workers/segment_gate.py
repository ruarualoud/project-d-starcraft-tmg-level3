"""Stage the exact signed sample, then gate the next native decision."""
import json,os,sys,time
from pathlib import Path
from checkpoint import stage,atomic,encode

room,spool,revision,state,receipt=sys.argv[1:6];terminal=sys.argv[6:]==["terminal"];room=Path(room);spool=Path(spool);revision=int(revision)
attempt=Path(os.environ['PAIR_RECOVERY_ATTEMPT']);deadline=float(os.environ['PAIR_RECOVERY_DEADLINE']);cutoff=float(os.environ['SEGMENT_GENERATION_CUTOFF'])
row=stage(room,spool,revision,state,receipt)
boundary={'room':room.name,'revision':revision,'stateHash':state,'receiptHash':receipt,'pid':os.getpid(),'ppid':os.getppid(),'utc':time.time(),'terminal':terminal}
atomic(attempt/'native-boundary.json',encode(boundary))
while time.time()<deadline:
    stop=(attempt/'stop-generation.json').exists() or time.time()>=cutoff
    if (not stop or terminal) and (attempt/'continue'/f'r{revision+1:06}.json').exists():break
    if stop and (spool/'acks'/f'r{revision:06}.json').exists():atomic(attempt/'pause-ready.json',encode(boundary))
    time.sleep(.25)
else:raise TimeoutError('bounded segment checkpoint gate expired')
