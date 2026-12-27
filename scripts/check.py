"""Audit local, paragraph-aligned translations. No automatic translation or substitutions."""
from shared import *
from collections import Counter
from datetime import date
from urllib.parse import urlsplit
def check(write=False):
    items=read(DATA/'articles.json');stats=Counter()
    pages=read(DATA/'pages.json',{}).get('articles',{})
    for more in read(DATA/'supplements.json',{}).values():
        labels={key:t for kind,key,t in more.get('extra',[]) if kind=='label'}
        for chart in more.get('charts',[]):
            assert chart['title'] in labels
            assert all(key in labels for k,key in chart.items() if k.endswith('Label'))
            assert all(group in labels and (series is None or series in labels) and 0<=value<=100 for group,series,value,n in chart['rows'])
            assert len({(row[0],row[1]) for row in chart['rows']})==len(chart['rows'])
    for info in pages.values():
        for refs in info.get('refs',{}).values():
            assert all(str(n) in info.get('notes',{}) for n in refs),refs
    assert len(items)==len({x['id'] for x in items})==len({x['url'] for x in items})
    assert items==sorted(items,key=lambda r:r['date'],reverse=True)
    ranks=[i['rank'] for i in items if i.get('classic')]
    assert sorted(ranks)==list(range(len(ranks)))
    for entry in items:
        id=entry['id']
        assert key(entry['url'])==id
        assert entry['site'] in ('openai','anthropic','google','fields')
        assert urlsplit(entry['url']).hostname in ('www.anthropic.com','institute.anthropic.com','alignment.anthropic.com','openai.com','deploymentsafety.openai.com','deepmind.google','research.google','antigravity.google','blog.google','developers.googleblog.com','cloud.google.com','www.cia.gov','www.hhmi.org','www.imec-int.com','www.janelia.org','www.aboutamazon.com','aws.amazon.com','go.dev','plato.stanford.edu','www.cos.io')
        released=entry['date']
        date.fromisoformat(released+'-01' if entry.get('channel')=='intel' and len(released)==7 else released)
        if entry['site']=='fields':
            assert entry['channel'] in ('cos','intel','imec','janelia','amazon','sep','aws','go')
            assert released<=END and entry['group'] and entry.get('fieldRank') is not None
            if entry.get('excerpt'):
                assert entry['listing'] and entry['count']==0 and pages[id]['excerpt']['zh']
                stats['excerpts']+=1
            else:
                assert entry['count']>0
                assert not entry.get('listing')
                assert all(src.startswith('https://') and 0<=n<=entry['count'] for n,src,ratio in pages[id]['figures'])
                assert all(src.startswith('https://') and 0<=n<entry['count'] for n,src in pages[id].get('sources',[]))
        elif entry.get('classic'):
            assert released<START and entry.get('reason') and isinstance(entry.get('rank'),int)
            stats['classics']+=1
        else:assert START<=released<=END
        assert entry['title'] and (entry['count']>0 or entry.get('listing'))
        if entry['site']=='google':
            assert entry['channel'] in ('research','deepmind','antigravity')
            if entry.get('listing'):
                assert entry['count']==0
            else:
                assert 0<=entry['jump']<entry['count']
                assert urlsplit(entry['url']).netloc==entry['channel']+'.google'
                assert all(0<=n<=entry['count'] and src.startswith('https://') for n,src,ratio in pages[id]['figures'])
        doc=read(WORK/'inputs'/(id+'.json'))
        stats[entry['site']]+=1
        if not doc:continue
        assert doc['url']==entry['url'] and len(doc['blocks'])==entry['count'],(id,entry['url'])
        assert all(k and t for k,t in doc['blocks'])
        if 'jump' in entry:assert doc['blocks'][entry['jump']][0]=='h'
        stats['english']+=1
        stats['paragraphs']+=len(doc['blocks'])
        stats['words']+=sum(len(t.split()) for k,t in doc['blocks'] if k!='code')
        v=read(WORK/'books'/(id+'.json'))
        if v is None:continue
        assert v['id']==id and v['method']=='direct' and v['count']==entry['count']
        assert len(v['blocks'])<=v['count']
        for n,(line,(kind,original)) in enumerate(zip(v['blocks'],doc['blocks'])):
            assert line.strip() and line!='=' and not (kind!='code' and original==line and len(original.split())>12),(id,n)
            if kind=='tr' and entry['slug'] in ('how-agents-are-transforming-work','how-ai-is-expanding-what-people-do-at-work'):
                a,b=([v.strip() for v in text.split('|')] for text in (line,original))
                assert len(a)==len(b) and all(a[1:]) and (not b[1].endswith('%') or a[1:]==b[1:])
        stats['translated_paragraphs']+=len(v['blocks'])
        stats['translated_words']+=sum(len(t.split()) for k,t in doc['blocks'][:len(v['blocks'])] if k!='code')
        skipped=sum('未译' in s for s in v['blocks'])
        inserts=pages.get(id,{}).get('prefaces',[])
        if inserts:
            assert all(n<entry['count'] and t.strip() for n,k,t in inserts)
            stats['additional_list_texts']+=sum(n<len(v['blocks']) for n,k,t in inserts)
            skipped+=sum(n<len(v['blocks']) and '未译' in t for n,k,t in inserts)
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
