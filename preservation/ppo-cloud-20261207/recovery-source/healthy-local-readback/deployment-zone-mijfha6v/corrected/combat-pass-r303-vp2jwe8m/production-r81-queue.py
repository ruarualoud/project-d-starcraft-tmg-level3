import json,os,signal,subprocess,sys,time
from pathlib import Path
root,case=map(Path,sys.argv[1:])
def alive(pid,script):
    p=subprocess.run(['ps','-p',str(pid),'-o','command='],capture_output=True,text=True)
    return p.returncode==0 and script in p.stdout
def record(name,x):
    with (case/name).open('x') as f:json.dump(x,f,indent=2);f.write('\n')
record('production-r81-queue.public.json',{'pid':os.getpid(),'precedingArchiveWorkers':[8937,27063],'room':'original seed 2102 archive','anchor':80,'through':81,'maxActiveSecondsPer53':8,'trainingTruth':False})
while alive(8937,'native-empty-queue.py') or alive(27063,'retry-cold.py'): time.sleep(30)
try:
    with (case/'production-r81.log').open('x') as out:
        child=subprocess.Popen(['nice','-n','19','node',str(case/'production-resume-r81.mjs'),str(root),str(case)],cwd=root,stdout=out,stderr=subprocess.STDOUT,start_new_session=True)
        while True:
            try:
                rc=child.wait(timeout=8)
                if rc:raise RuntimeError('production resume validation exited '+str(rc))
                break
            except subprocess.TimeoutExpired:
                try:os.killpg(child.pid,signal.SIGSTOP)
                except ProcessLookupError:continue
                try:time.sleep(45)
                finally:
                    try:os.killpg(child.pid,signal.SIGCONT)
                    except ProcessLookupError:pass
except Exception as e:
    record('production-r81-failure.public.json',{'error':str(e),'trainingTruth':False})
    raise