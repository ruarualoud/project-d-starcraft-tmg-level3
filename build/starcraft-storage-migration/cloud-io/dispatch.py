"""Build, send and retrieve one registered request group on the verified Cloud Shell."""
import pathlib as pl,sys,subprocess,json
d=pl.Path(__file__).resolve().parent;batch=sys.argv[1]
def run(file,*args):subprocess.run([sys.executable,str(d/file),*map(str,args)],check=True)
if not (d/(batch+'-index.json')).exists():run('prepare.py',*sys.argv[1:])
files=[p for p in d.glob(batch+'-*.command') if p.stem.split('-')[-1].isdigit()]
run('send-commands.py',batch,len(files))
# Start retrieval only after the issuer has completed in this same terminal. Shell
# commands are submitted sequentially; no credential or signed URL is printed.
run('pieces.py',batch)
