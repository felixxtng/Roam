# Rebucket coordinates at tile edges after rounding to five decimal places.
import json,gzip
from collections import Counter,defaultdict
from pathlib import Path
index=json.load(open('mel/index.json'))
by_cell=defaultdict(list)
changed=set()
counts=Counter()
ids=set()
for key in index['files']+['highlights','cities']:
 rows=json.load(gzip.open('mel/'+key+'.bin'))
 if key.startswith('p'):
  for p in rows:
   assert len(p)==11 and p[0] not in ids
   ids.add(p[0])
   target=f'p{p[1]//10000}_{p[2]//10000}'
   if key!=target:changed.update([key,target])
   by_cell[target].append(p)
   counts[p[4]]+=1
for key in changed:
 with gzip.open('mel/'+key+'.bin','wt') as f:json.dump(by_cell[key],f,separators=(',',':'))
 if key not in index['files']:index['files'].append(key)
if changed:json.dump(index,open('mel/index.json','w'))
assert counts==index['counts']
print('Verified',len(ids),'IDs and',len(index['files']),'files. Repaired',len(changed),'tiles')
