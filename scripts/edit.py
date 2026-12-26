"""Print source paragraphs or save translations written by a reader. No translation engine."""
from shared import *
records=read(DATA/'articles.json')
byid={r['id']:r for r in records}
def inputs(id):
    return read(WORK/'inputs'/(id+'.json'))['blocks']
def dest(id):return WORK/'books'/(id+'.json')
def progress(id):
    version=read(dest(id),{})
    return version.get('blocks',[]) if isinstance(version,dict) else []
def store_segments(id,start,lines):
    records=inputs(id)
    previous=progress(id)
    if start>len(previous):raise ValueError('missing paragraphs '+str(len(previous)))
    if start+len(lines)>len(records):raise ValueError('too many paragraphs '+str(len(lines)))
    result=previous[:]
    for i,line in enumerate(lines,start):
        kind,original=records[i]
        if line=='=':line=original
        if not line.strip():raise ValueError(i)
        if line==original and kind!='code' and len(original.split())>12:raise ValueError('untranslated prose '+str(i))
        if i<len(result):result[i]=line
        else:result.append(line)
    saved={'id':id,'method':'direct','count':len(records),'blocks':result}
    save(dest(id),saved)
    print(id,len(result),'/',len(records), 'done' if len(result)==len(records) else 'next '+str(len(result)))
if __name__=='__main__':
    mode,id=sys.argv[1:3]
    if mode=='queue':
        for entry in read(WORK/('queue'+id+'.json')):
            if len(progress(entry))<len(inputs(entry)):print(entry,len(inputs(entry)),byid[entry]['en'])
        sys.exit()
    start=int(sys.argv[3]) if len(sys.argv)>3 else len(progress(id))
    if mode=='show':
        source=inputs(id)
        print(byid[id]['en'] if id in byid else read(WORK/'inputs'/(id+'.json'))['title'],len(source), 'blocks')
        for i,(kind,t) in enumerate(source[start:int(sys.argv[4]) if len(sys.argv)>4 else None],start):
            print(i,kind,re.sub(r'\s+',' ',t) if kind!='code' else '[code: use =]')
    elif mode=='save':
        parts=[x.strip() for x in sys.stdin.read().splitlines() if x.strip()]
        store_segments(id,start,parts)
    else: raise ValueError(mode)
