"""Install the two I/O hooks on a verified copy of the native runner."""
import hashlib
import json
from pathlib import Path
import sys
ROOT=Path(sys.argv[1]).resolve()
entry=ROOT/'starcraft-tmg-level3/scripts/run-starcraft-ppo-v31.mjs'
expected=dict(line.split('  ',1)[::-1] for line in (ROOT/'SHA256SUMS').read_text().splitlines())
src=entry.read_bytes()
assert hashlib.sha256(src).hexdigest()==expected[str(entry.relative_to(ROOT))]
code=src.decode()
intro="""import {execFileSync as cloudExec} from 'node:child_process';
function cloudStage(dir, rev, state, journal) {
  cloudExec('python3',[process.env.PAIR_CHECKPOINT_TOOL,dir,process.env.PAIR_SPOOL,String(rev),state,journal || ''],{stdio:['ignore','ignore','inherit'],timeout:600000});
}
"""
opening="    const maximum=Number(args.maxSteps||96);"
signed="        console.log(JSON.stringify(progress));"
assert code.count(opening)==1 and code.count(signed)==1
code=code.replace(opening,"    if(!args.resume){const opening=await native.store.loadOwnedRoom(roomId);cloudStage(directory,0,opening.envelope.stateHash,opening.envelope.journalHeadHash); }\n"+opening)
code=code.replace(signed,"        cloudStage(directory,after.stateRevision,after.envelope.stateHash,record.receiptHash);\n"+signed)
out=entry.with_name('cloud-collect-one.mjs')
data=(intro+code).encode()
if out.exists():
    assert out.read_bytes()==data
else:
    out.write_bytes(data)
print(json.dumps({'sourceSha256':hashlib.sha256(src).hexdigest(),'resultSha256':hashlib.sha256(data).hexdigest()}))

