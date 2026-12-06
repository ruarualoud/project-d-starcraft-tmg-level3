import pathlib
import concurrent.futures
import subprocess
import sys
root=pathlib.Path(__file__).resolve().parent
def run(args):
    r = subprocess.run(['node',*map(str,args)],cwd=root,capture_output=True,text=True)
    print(' '.join(args),r.returncode,r.stdout[-200:],r.stderr[-800:] if r.returncode else '',flush=True)
    return r.returncode
assert (root/'far-proof.public.json').exists()
codes=[run(['trial.mjs','Far',model,'preflight']) for model in ('mini','luna','sol') if not (root/('Far-'+model)/'preflight/checked.json').exists()]
if any(codes):sys.exit(1)
sys.exit(run(['qualify.mjs']))
