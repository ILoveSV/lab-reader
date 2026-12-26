"""Rebuild the private English reading cache from the bounded public URL list."""
from extract import *
from concurrent.futures import ThreadPoolExecutor

def prepare(entry):
    url=entry['url']
    dest=WORK/'inputs'/(entry['id']+'.json')
    if entry.get('listing') or dest.exists(): return
    try:
        get(url)
        item=dict(url=url,title=entry['en'],cat=entry['topic'],date=entry['date'])
        post=extract(item,entry['site'])
        if not post or len(post['blocks'])!=entry['count']:
            print('页面已变化，请手动核对段落', url,flush=True)
    except Exception as e: print('读取失败',url,str(e)[:110],flush=True)
if __name__=='__main__':
    (WORK/'inputs').mkdir(exist_ok=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        for i,_ in enumerate(pool.map(prepare,read(DATA/'articles.json')),1):
            if i%25==0:print('已检查',i,flush=True)
