#!/usr/bin/env python3
"""Loopback-only reading room. Local text. Only official images may load from outside."""
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlsplit, parse_qs
from pathlib import Path
from functools import lru_cache
import os, tempfile, argparse, webbrowser, json, threading, re, unicodedata, sys, urllib.request
ROOT=Path(__file__).resolve().parent
CACHE=ROOT/'.cache'
def load(path, fallback=None):
    if not path.is_file(): return fallback
    return json.loads(path.read_text('utf8'))
articles=load(ROOT/'data/articles.json',[])
index={d['id']:d for d in articles}
supplements=load(ROOT/'data/supplements.json',{})
extra_english=load(CACHE/'supp.en.json',{})
side_text=load(CACHE/'nested.json',{})
side_zh=load(CACHE/'nested.zh.json',{})
published=load(ROOT/'data/pages.json',{}).get('articles',{})
PRIVATE=Path(os.environ.get('LAB_PRIVATE_DIR') or ROOT/'private')
FAVORITES=PRIVATE/'favorites.json'
favorites_lock=threading.Lock()

def favorites(update=None):
    with favorites_lock:
        ids=load(FAVORITES,[]) if FAVORITES.exists() else []
        if not isinstance(ids,list) or not all(isinstance(i,str) for i in ids):
            raise RuntimeError('Invalid favorites file')
        if update is not None:
            before=list(ids)
            if 'import' in update:
                for i in update['import']:
                    if i in index and i not in ids: ids.append(i)
            elif update['saved']:
                if update['id'] not in ids: ids.insert(0,update['id'])
            elif update['id'] in ids:
                ids.remove(update['id'])
            if before!=ids:
                PRIVATE.mkdir(mode=0o700,parents=True,exist_ok=True)
                # Replace the entire file only after the new version is on disk.
                with tempfile.NamedTemporaryFile(mode='w',encoding='utf8',dir=PRIVATE,delete=False) as file:
                    try:
                        json.dump(ids,file,indent=2)
                        file.write('\n')
                        file.flush()
                        os.fsync(file.fileno())
                        file.close()
                        os.replace(file.name,FAVORITES)
                    finally:
                        Path(file.name).unlink(missing_ok=True)
        return {'ids':[i for i in ids if i in index]}


def manuscript(id):
    v=load(CACHE/'books'/(id+'.json'))
    if not v:
        v=load(ROOT/'translations'/(id+'.json'),{})
        if v and 'rows' in v:
            v['blocks']=[t for k,t in v['rows']]
    if not isinstance(v,dict) or v.get('id')!=id or v.get('method')!='direct':
        return {}
    return v
def omitted(id,n,t):
    return (id=='f87e14ef06b6e708' and n in (43,44)) or '未译' in t
def status(item):
    v=manuscript(item['id'])
    done=len(v.get('blocks',[]));count=item['count']
    ready=bool(count and done==count and count==v.get('count'))
    skipped=sum(omitted(item['id'],n,t) for n,t in enumerate(v.get('blocks',[])))
    skipped+=sum('未译' in t for n,k,t in published.get(item['id'],{}).get('prefaces',[]) if n<done)
    state=dict(ready=ready,done=done,count=count,skipped=skipped)
    if 'jump' in item and done>item['jump']:
        state['heading']=v['blocks'][item['jump']]
    return state
def body(id):
    if index[id].get('listing'): return None
    raw=load(CACHE/'inputs'/(id+'.json'))
    v=manuscript(id)
    if not raw and not v:return None
    ready=status(index[id])
    ts=v.get('blocks',[])
    english=raw['blocks'] if raw and len(raw['blocks'])==index[id]['count'] else []
    if english:
        doc=[[k,ts[n] if n<len(ts) else '',text] for n,(k,text) in enumerate(english)]
    elif v.get('rows'):
        doc=[[k,t,''] for k,t in v['rows']]
    else:return None
    for n,(k,t,o) in enumerate(doc):
        if omitted(id,n,t): doc[n]=['caption',t or '〔该段未译〕','〔该段有删节〕']
    more=supplements.get(id,{})
    extras=[[k,t,extra_english.get(key,'') if english else ''] for k,key,t in more.get('extra',[])]
    prefaces={}
    if english:
        for (n,_,t),(m,_,o) in zip(side_zh.get(id,[]),side_text.get(id,[])):
            if n==m and '未译' not in t:prefaces[n]=o
    chartLabels={key:[t,extra_english.get(key,'') if english else ''] for kind,key,t in more.get('extra',[]) if kind=='label'}
    return dict(id=id,blocks=doc,chartLabels=chartLabels,charts=more.get('charts',[]),prefaces=prefaces,english=bool(english),author=more.get('author',''),extras=extras,**ready)
def normalize(t):
    return re.sub(r'\s+','',unicodedata.normalize('NFKC',t).casefold())
def signature(id):
    files=[CACHE/'books'/(id+'.json'),CACHE/'inputs'/(id+'.json'),ROOT/'translations'/(id+'.json')]
    return tuple(f.stat().st_mtime_ns if f.is_file() else 0 for f in files)
@lru_cache(maxsize=650)
def searchable(id,times):
    excerpt=published.get(id,{}).get('excerpt')
    if excerpt:return normalize(json.dumps(excerpt,ensure_ascii=False))
    d=body(id)
    if not d:return ''
    preface=' '.join(t for n,k,t in published.get(id,{}).get('prefaces',[]))
    notes=' '.join(published.get(id,{}).get('imageNotes',{}).values())
    return normalize(d.get('author','')+' '+preface+' '+notes)+'\n'+'\n'.join(normalize(s) for k,t,o in d['blocks']+d['extras'] for s in (t,o) if s)
def find(q):
    q=normalize(q)[:100]
    if not q:return []
    result=[]
    for item in articles:
        if q in normalize(item['title']+' '+item['en']+' '+item['group']+' '+item['topic']+' '+' '.join(item['tags'])):
            result.append(item['id']); continue
        if q in searchable(item['id'],signature(item['id'])):result.append(item['id'])
    return result
class ReadingServer(ThreadingHTTPServer):
    request_queue_size=96
class Reader(BaseHTTPRequestHandler):
    def reply(self, data,mime,code=200):
        if not isinstance(data,bytes): data=json.dumps(data,ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type',mime+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; img-src 'self' data: https://assets.claude.com https://images.ctfassets.net https://alignment.anthropic.com https://cdn.openai.com https://cdn.sanity.io https://www.anthropic.com https://institute.anthropic.com https://openai.com https://deploymentsafety.openai.com https://antigravity.google https://lh3.googleusercontent.com https://storage.googleapis.com https://research.google https://deepmind.google https://img.youtube.com https://blogger.googleusercontent.com https://assets.aboutamazon.com https://www.imec-int.com https://www.cos.io https://www.janelia.org https://prod-assets.cosmic.aws.dev; media-src https://storage.googleapis.com https://antigravity.google; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'")
        self.end_headers()
        if self.command!='HEAD': self.wfile.write(data)
    def api(self,data,code=200):self.reply(data,'application/json',code)
    def favorites_reply(self,update=None):
        try: result=favorites(update)
        except (ValueError,OSError,RuntimeError):
            return self.api({'error':'无法读取或保存本机收藏，原文件已保留'},500)
        self.api(result)
    def do_POST(self):
        if self.path!='/api/favorites':return self.api({},404)
        host=self.headers.get('Host','')
        expected={f'{name}:{self.server.server_port}' for name in ('localhost','127.0.0.1')}
        if host not in expected or self.headers.get('Origin')!='http://'+host:return self.api({},403)
        if self.headers.get_content_type()!='application/json':return self.api({},415)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=128000:return self.api({},413)
            value=json.loads(self.rfile.read(size))
        except (ValueError,RecursionError):return self.api({},400)
        if not isinstance(value,dict):return self.api({},400)
        if set(value)=={'import'}:
            values=value['import']
            if not isinstance(values,list) or not all(isinstance(i,str) for i in values):return self.api({},400)
        elif set(value)=={'id','saved'}:
            if type(value['saved'])!=bool or not isinstance(value['id'],str) or value['id'] not in index:return self.api({},400)
        else:return self.api({},400)
        return self.favorites_reply(value)

    def do_HEAD(self): self.do_GET()
    def do_GET(self):
        path=urlsplit(self.path)
        if self.headers.get('Host','').split(':')[0] not in {'localhost','127.0.0.1'}:return self.api({},403)
        p=path.path
        assets={'/fields.js':('fields.js','text/javascript'),'/fields.css':('fields.css','text/css'),'/library.js':('library.js','text/javascript'),'/library.css':('library.css','text/css'),'/pages.json':('../data/pages.json','application/json'),'/':('index.html','text/html'),'/reader.js':('reader.js','text/javascript'),'/art.js':('art.js','text/javascript'),'/style.css':('style.css','text/css'),'/icon.svg':('icon.svg','image/svg+xml'),'/articles.json':('../data/articles.json','application/json')}
        if p in assets:
            filename,mime=assets[p]
            return self.reply((ROOT/'public'/filename).read_bytes(),mime)
        if p=='/api/favorites':return self.favorites_reply()
        if p=='/api/health':return self.api({'name':'lab-reader','count':len(articles)})
        if p=='/api/library':return self.api([dict(x,**status(x)) for x in articles])
        if p=='/api/search':return self.api(find(parse_qs(path.query).get('q',[''])[0]))
        if p.startswith('/api/read/'):
            id=p.split('/')[-1]
            if id in index:
                doc=body(id)
                if doc:return self.api(doc)
        self.api({'error':'页面不存在'},404)
    def log_message(self,*args):pass
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8765)
    parser.add_argument('--open',action='store_true')
    args=parser.parse_args()
    url='http://127.0.0.1:%d/'%args.port
    try: server=ReadingServer(('127.0.0.1',args.port),Reader)
    except OSError:
        try:
            with urllib.request.urlopen(url+'api/health',timeout=2) as resp:
                if json.load(resp)['name']=='lab-reader':
                    if args.open:webbrowser.open(url)
                    print('本地阅读站已启动',url);sys.exit(0)
        except Exception:pass
        sys.exit('端口已占用，请用 --port 8766 选择其他端口。')
    url='http://127.0.0.1:%d/'%server.server_port
    print('私人中文阅读站',url,'· 按 Control+C 退出',flush=True)
    if args.open: threading.Timer(.45,webbrowser.open,args=(url,)).start()
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
