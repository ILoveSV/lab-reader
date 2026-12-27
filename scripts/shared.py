"""Public-source import. Personal reading copies belong exclusively in .cache/."""
from pathlib import Path
from urllib.parse import urlsplit
from concurrent.futures import ThreadPoolExecutor, as_completed
import json, os, sys, re, subprocess, hashlib, time
ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT/'.cache'
DATA = ROOT/'data'
START, END = '2026-06-26', '2026-12-26'
for name in ['html','sources','inputs','books']:
    (WORK/name).mkdir(parents=True,exist_ok=True)
def save(path,v):
    dest=path.with_suffix('.writing'+str(os.getpid()))
    dest.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n', encoding='utf8')
    dest.replace(path)
def read(path,default=None):
    if not path.exists(): return default
    return json.loads(path.read_text(encoding='utf8'))
def key(s):
    return hashlib.sha256(s.rstrip('/').encode('utf8')).hexdigest()[:16]
def page(url):
    return WORK/'html'/(key(url)+'.html')
def get(url,dest=None):
    if not dest: dest=page(url)
    if dest.exists(): return dest
    host=urlsplit(url).hostname
    if urlsplit(url).scheme!='https' or host not in ['www.anthropic.com','openai.com','alignment.anthropic.com','institute.anthropic.com','claude.com','www.claude.com','deploymentsafety.openai.com','deepmind.google','research.google','antigravity.google','www.imec-int.com','www.janelia.org','www.aboutamazon.com','aws.amazon.com','go.dev','plato.stanford.edu','www.cos.io']:
        raise ValueError('Unexpected host')
    tmp=dest.with_suffix('.tmp'+str(os.getpid()))
    try:
        result=subprocess.run(['curl','-fsSL','--retry','1','--retry-max-time','45','--connect-timeout','10','--max-time','42','--max-redirs','5','--proto','=https','--max-filesize','18000000','--compressed','-o',str(tmp),'-w','%{url_effective}',url],capture_output=True,text=True,timeout=105)
        if result.returncode!=0 or tmp.stat().st_size<200: raise ValueError(result.stderr.strip()[:120] or 'empty body')
        if 'Just a moment...' in tmp.read_text(errors='replace')[:400]: raise ValueError('challenge')
        tmp.replace(dest)
        return dest
    finally:
        tmp.unlink(missing_ok=True)
def batch(urls,workers=4):
    urls=list(dict.fromkeys(urls)); todo=[u for u in urls if not page(u).exists()]
    print('sources',len(urls),'pending',len(todo),flush=True)
    def task(u):
        time.sleep(.3)
        return get(u)
    with ThreadPoolExecutor(max_workers=workers) as pool:
        work={pool.submit(task,u):u for u in todo}
        for i,f in enumerate(as_completed(work),1):
            try: f.result()
            except Exception as e: print('ERR',work[f],str(e)[:100],flush=True)
            if i%20==0 or i==len(todo): print('finished',i,len(todo),flush=True)
