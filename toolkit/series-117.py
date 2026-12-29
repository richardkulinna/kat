"""Run each real editor fixture sequentially, retaining evidence and unavailable measurements."""
from pathlib import Path
import sys,subprocess,json,time
out=Path(sys.argv[1]).resolve()
for src in map(Path,sys.argv[2:]):
    src=src.resolve()
    here=Path(__file__).parent.resolve()
    name=src.parent.name
    target=out/name
    target.mkdir(exist_ok=True,parents=True)
    tasks={
       'switch':['measure-108.py','--count','20','--rounds','1',src],
       'write':['writer-091.browser.py',src],
       'jump':['jump-109.browser.py',src],
       'pdf':['speed-100.browser.py',src],
       'data':['data-perf-093.browser.py',src,'--repeat'],
       'invoice':['invoice-speed-111.browser.py',src,'--rounds','3'],
       'present':['speed-112.browser.py',src,target],
       'design':['speed-113.browser.py',src],
       'boards':['boards-094.browser.py',src],
       'backup':['load-115.browser.py',src,'full','1000','20']}
    if 'const archive115=' in src.read_text():
       tasks['archive']=['load-115.browser.py',src,'browse','1000','20']
    for k,cmd in tasks.items():
        with (target/(k+'.log')).open('wb') as f:
            start=time.monotonic()
            try:
                status=subprocess.run([sys.executable,'-u',*cmd],cwd=here,stdout=f,stderr=subprocess.STDOUT,timeout=240).returncode
            except subprocess.TimeoutExpired:
                status='timeout'
            print(json.dumps([name,k,status,round(time.monotonic()-start,1)]),flush=True)
