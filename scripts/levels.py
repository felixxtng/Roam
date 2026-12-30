"""Build scale-specific street files. Run in dist after scripts/verify.py."""
from collections import defaultdict
from pathlib import Path
import gzip, json

root=Path("mel")
manifest=json.loads((root/"index.json").read_text())
levels=defaultdict(list)
seen=set()
nearby=[]
split=[]
def add(prefix,step,row):
    p=row[2]
    for x in range(min(p[::2])//step,max(p[::2])//step+1):
        for y in range(min(p[1::2])//step,max(p[1::2])//step+1):
            levels[f"{prefix}{x}_{y}"].append(row)
def simplify(p,n):
    result=[]
    for x,y in zip(p[::2],p[1::2]):
        pair=[round(x/n)*n,round(y/n)*n]
        if result[-2:]!=pair:
            result.extend(pair)
    return result

for key in manifest['files']:
    if key.startswith('p'):
        nearby.extend(p for p in json.load(gzip.open(root/(key+'.bin'))) if p[6]<=14)
        continue
    if key[0] not in 'brd':continue
    path=root/(key+'.bin')
    if key[0]=='d':
        if path.stat().st_size<430000:continue
        split.append(key)
        for row in json.load(gzip.open(path)):
            add('f',2500,row)
        continue
    for k,name,p in json.load(gzip.open(path)):
        ident=(k,tuple(p))
        if ident in seen:continue
        seen.add(ident)
        if k<=5 or k>=8:
            # Keep residential streets for neighbourhood views.
            q=simplify(p,6)
            if len(q)>=(8 if k>=10 else 4):
                add('m',10000,[k,name if k<=4 else '',q])
        if k in (4,5,8):continue
        q=simplify(p,32)
        if len(q)<(8 if k>=10 else 4):continue
        if k>=10 and (max(q[::2])-min(q[::2]))*(max(q[1::2])-min(q[1::2]))<8500:continue
        add('l',20000,[k,name if k<=2 else '',q])
levels['nearby']=nearby
for key,rows in levels.items():
    with open(root/(key+'.bin'),'wb') as f:
        f.write(gzip.compress(json.dumps(rows,separators=(',',':'),ensure_ascii=False).encode(),compresslevel=6,mtime=0))
manifest.update(levels=list(levels),split=split)
(root/'index.json').write_text(json.dumps(manifest,separators=(',',':'),ensure_ascii=False))
print(len(levels),'map cells',len(split),'dense regions')
