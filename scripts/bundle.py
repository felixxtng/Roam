"""Assemble the private site's first response. Run from dist/ after levels.py."""
import base64, gzip, json, re
from pathlib import Path

data = Path('mel')
manifest = json.loads((data/'index.json').read_text())
files = set(manifest['files'] + manifest['levels'])
embedded = {}

def encode(rows):
    raw = json.dumps(rows, separators=(',',':'),ensure_ascii=False).encode()
    return base64.b64encode(gzip.compress(raw,compresslevel=7,mtime=0)).decode()

def read(key):
    with gzip.open(data/(key+'.bin')) as f:
        return json.load(f)

def put(key,rows):
    embedded[key+'.bin'] = encode(rows)

# Encode short coordinate differences instead of repeated longitude/latitude digits.
# The original coordinates are reconstructed exactly, including closed polygons.
def pack(rows,unit=1):
    for row in rows:
        coords=row[2]
        for i in range(len(coords)-1,1,-1):
            coords[i]=(coords[i]-coords[i-2])//unit
    return [unit,rows]

for k in sorted(files):
    if k.startswith('l'):
        put(k,pack(read(k),32))
put('sea',pack(read('sea')))
print("Overview",sum(map(len,embedded.values())))
for k in ['highlights','nearby']:
    put(k,read(k))

# Small representative sample for wide views. Prefer named visitor destinations,
# stations and public venues with more complete listings within each grid cell.
# Surface recognizable shopping destinations without fetching street-level tiles.
brands=set("prada|nike|saint laurent|ysl|dior|chanel|gucci|louis vuitton|tiffany & company|burberry|cartier|hermès|balenciaga|celine|rolex|uniqlo|sephora|patagonia|adidas|lululemon|coach|arc'teryx|zara|apple store|aesop|mecca|new balance|onitsuka tiger|the north face|muji|moncler|fendi|ralph lauren|omega|jordan|levis|vans|birkenstock|dr. martens|converse|asics|lego store|swarovski|longchamp|salomon".split('|'))
shopping=[]
candidates={}
for k in sorted(files):
    if not re.fullmatch(r'p[0-9]+_-?[0-9]+',k):continue
    for row in read(k):
        _,x,y,name,cat,kind,level,addr,food,hours,site=row
        if not name or cat=='Other':continue
        if cat=='Shops' and name.casefold() in brands:
            shopping.append(row)
        if cat=='Transport' and kind not in ('station','ferry_terminal','aerodrome','bus_station'):continue
        score=4*(kind in ('museum','zoo','gallery','station','theatre','aquarium','marketplace','mall','theme_park','national_park','viewpoint','attraction','nature_reserve','stadium','cinema','hotel','brewery'))+2*bool(site)+bool(hours)+bool(addr)-2*(kind in ('fast_food','hairdresser','pitch'))
        key=x//6500,y//5000,cat
        if key not in candidates or candidates[key][0]<score:candidates[key]=(score,row)
sample=[r for score,r in sorted(candidates.values(),reverse=True)]
print('Regional listings',len(sample))
put('regional',sample)
put('shopping',shopping)
print('Shopping listings',len(shopping))

# Provide complete streets, buildings and the visible venue records around
# the two initial centres without a second round trip through site auth.
zones=[]
for name,x,y in [('city',14496310,-3781360),('campus',14513620,-3791050)]:
    west,south,east,north=x-2750,y-1550,x+2750,y+1550
    zones.append([name,west,south,east,north])
    roads,detail,places=[],[],[]
    seen=set()
    for i in range(west//10000,east//10000+1):
        for j in range(south//10000,north//10000+1):
            for prefix in 'brdp':
                key=f'{prefix}{i}_{j}'
                if key not in files:continue
                for row in read(key):
                    if prefix=='p':
                        if west<=row[1]<=east and south<=row[2]<=north:
                            places.append(row)
                        continue
                    k,title,coords=row
                    xs,ys=coords[::2],coords[1::2]
                    if max(xs)<west or min(xs)>east or max(ys)<south or min(ys)>north:continue
                    tag=k,title,tuple(coords)
                    if tag in seen:continue
                    seen.add(tag)
                    (detail if prefix=='d' else roads).append(row)
    put(name,pack(roads))
    put(name+'-fine',pack(detail))
    put(name+'-places',places)
    print(name,len(places),[(k,len(s)) for k,s in embedded.items() if k.startswith(name)])
manifest['zones']=zones
embedded['index.json']=encode(manifest)
html=Path('../scripts/index.template.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+Path(m[1]).read_text()+'</style>',html)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>\n'+Path(m[1]).read_text()+'\n</script>',html)
html=html.replace('</head>','<script id="roam-pack" type="application/json">'+json.dumps(embedded,separators=(',',':'))+'</script></head>')
Path('index.html').write_text(html)
print('Page',len(html.encode()))
