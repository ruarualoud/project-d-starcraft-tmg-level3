from common import *
import subprocess,time
labels=['daelaam-source','daelaam-cont','daybreak-source','daybreak-cont']
for label in labels:
 gate=B/(label+'-healthy-turn.ready')
 if not gate.exists():dump(gate,{'allocation':'healthy-wave1-05','rate':4194304})
 subprocess.run(['python3','-B',str(B/'run-room.py'),label,'limited'],check=False)
 native=B/(label+'-native.json'); chain=B/(label+'-chain.json')
 result=read(native) if native.exists() else {'ok':False,'error':'see private diagnostic'}
 if chain.exists(): c=read(chain);result=dict(result,lastStateHash=c['stateHash'],signedThrough=c['revision'],ed25519Verified=c['ed25519Reverified'])
 f=P/'build/starcraft-storage-migration/receipts/old-table-observer'/(B.name+'-'+label+'-local.json')
 if not f.exists():dump(f,result)
 print(label,result.get('ok'),flush=True)
