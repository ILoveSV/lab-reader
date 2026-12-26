"""Audit local, paragraph-aligned translations. No automatic translation or substitutions."""
from shared import *
from collections import Counter
from datetime import date
from urllib.parse import urlsplit
def check(write=False):
    items=read(DATA/'articles.json');stats=Counter()
    assert len(items)==len({x['id'] for x in items})==len({x['url'] for x in items})
    assert items==sorted(items,key=lambda r:r['date'],reverse=True)
    for entry in items:
        id=entry['id']
        assert key(entry['url'])==id
        assert entry['site'] in ('openai','anthropic')
        assert urlsplit(entry['url']).hostname in ('www.anthropic.com','institute.anthropic.com','alignment.anthropic.com','openai.com','deploymentsafety.openai.com')
        assert START<=str(date.fromisoformat(entry['date']))<=END
        assert entry['title'] and entry['count']>0
        doc=read(WORK/'inputs'/(id+'.json'))
        stats[entry['site']]+=1
        if not doc:continue
        assert doc['url']==entry['url'] and len(doc['blocks'])==entry['count'],(id,entry['url'])
        assert all(k and t for k,t in doc['blocks'])
        stats['english']+=1
        stats['paragraphs']+=len(doc['blocks'])
        stats['words']+=sum(len(t.split()) for k,t in doc['blocks'] if k!='code')
        v=read(WORK/'books'/(id+'.json'))
        if v is None:continue
        assert v['id']==id and v['method']=='direct' and v['count']==entry['count']
        assert len(v['blocks'])<=v['count']
        for n,(line,(kind,original)) in enumerate(zip(v['blocks'],doc['blocks'])):
            assert line.strip() and line!='=' and not (kind!='code' and original==line and len(original.split())>12),(id,n)
        stats['translated_paragraphs']+=len(v['blocks'])
        stats['translated_words']+=sum(len(t.split()) for k,t in doc['blocks'][:len(v['blocks'])] if k!='code')
        skipped=sum('未译' in s for s in v['blocks'])
        if skipped:stats['omitted_blocks']+=skipped
        if v['count']==len(v['blocks']):
            if skipped:stats['abridged']+=1
            stats['complete']+=1;stats[entry['site']+'_complete']+=1
            if write:
                # Save only locally authored Chinese text, never raw pages, code or original English transcripts.
                pack={'id':id,'method':'direct','count':len(v['blocks']),'rows':[]}
                for line,(kind,original) in zip(v['blocks'],doc['blocks']):
                    if line==original and (kind=='code' or (not re.search('[一-龥]',line) and len(line)>70)):
                        line='〔原文内容请在对应英文页查看〕'
                    pack['rows'].append([kind,line])
                (ROOT/'translations').mkdir(exist_ok=True)
                save(ROOT/'translations'/(id+'.json'),pack)
        else:stats['working']+=1
    print(dict(stats))
if __name__=='__main__':check('--snapshot' in sys.argv)
