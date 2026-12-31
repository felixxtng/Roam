# Run in dist/ after melbourne.py, supplying a GeoNames cities15000.zip.
import json, gzip, zipfile, sys
from collections import defaultdict
def save(key,rows):
 with gzip.open('mel/'+key+'.bin','wt',compresslevel=6) as f: json.dump(rows,f,ensure_ascii=False,separators=(',',':'))
cities=[]
with zipfile.ZipFile(sys.argv[1]).open('cities15000.txt') as f:
 for l in f:
  a=l.decode().split('\t')
  cities.append([a[1],a[8],float(a[5]),float(a[4]),int(a[14]),a[2],a[17]])
save('cities',sorted(cities,key=lambda c:-c[4]))
manifest=json.load(open('mel/index.json'))
new=defaultdict(list)
for k,name,p in json.load(gzip.open('mel/overview.bin')):
 xs,ys=p[::2],p[1::2]
 if k==10 and len(p)>5000:
  new['sea'].append([k,name,p]);continue
 for x in range(min(xs)//10000,max(xs)//10000+1):
  for y in range(min(ys)//10000,max(ys)//10000+1):
   new[f'b{x}_{y}'].append([k,name,p])
for k,rows in new.items():save(k,rows)
manifest['files'].remove('overview')
manifest['files']+=list(new)
json.dump(manifest,open('mel/index.json','w'))
from pathlib import Path
Path('mel/overview.bin').unlink()
# Named highlights are editorial selections. No review counts or ratings inferred.
from glob import glob
picks=set("""Melbourne Skydeck
Old Treasury Building Museum
Australian Music Vault
The Australian Sports Museum
Bourke Street Mall
Royal Exhibition Building
Immigration Museum
Shrine of Remembrance
Hellenic Museum
Flagstaff Gardens
Princess Theatre
Australian Centre for Contemporary Art
SEA LIFE Melbourne Aquarium
Old Melbourne Gaol
Koorie Heritage Trust
Chinese Museum
Science Gallery
La Trobe Reading Room
Melbourne Zoo
Werribee Open Range Zoo
Scienceworks
Luna Park
LEGOLAND Discovery Centre
Melbourne Cricket Ground
Chinatown
South Melbourne Market
Brighton Bathing Boxes
Fitzroy Gardens
St Paul's Cathedral
Melbourne Central
St Kilda Pier
Carlton Gardens
Abbotsford Convent
Queen Victoria Market
ACMI
Federation Square
Fitzroy Market""".splitlines())
highlights={}
for filename in sorted(glob('mel/p*.bin')):
 for row in json.load(gzip.open(filename)):
  if row[3] in picks and row[4] not in ('Transport','Other','Essentials'):
   highlights[row[3]]=row
save('highlights',list(highlights.values()))
print(len(highlights),'highlights')
