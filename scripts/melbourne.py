import osmium as o,sys,json,gzip,math,os,time
from collections import defaultdict,Counter
from shapely.geometry import Polygon,LineString,box,Point
from shapely.ops import polygonize,unary_union
start=time.time()
file=sys.argv[1]
root='mel/'
os.makedirs(root,exist_ok=True)
tiles=defaultdict(list)
counts=Counter()
coast=[]
towns=[]
roads={'motorway':1,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'residential':5,'unclassified':5,'living_street':5,'service':6,'pedestrian':6,'footway':7,'steps':7,'cycleway':7,'path':7,'track':7}
def dump(name,rows):
 with gzip.open(root+name+'.bin','wt',compresslevel=5) as f:json.dump(rows,f,ensure_ascii=False,separators=(',',':'))
def cell(x,y):return str(int(x*10))+'_'+str(math.floor(y*10))
def add(x,y,s,record):tiles[s+cell(x,y)].append(record)
def poi(t,x,y,ident):
 if t.get('access') in ['private','no'] or t.get('disused')=='yes':return
 name=t.get('name:en') or t.get('name')
 a=t.get('amenity','');l=t.get('leisure','');u=t.get('tourism','');sh=t.get('shop','')
 kind=u or a or sh or l or t.get('historic') or t.get('craft') or t.get('office') or t.get('sport') or t.get('healthcare') or t.get('natural') or t.get('railway') or t.get('highway') or t.get('public_transport')
 if not kind or kind in ('yes','no','bench','waste_basket','parking_space','traffic_signals','crossing','tree','platform','stop_position','turning_circle','street_lamp','bicycle_parking','parking_entrance','toilets:wheelchair'):return
 if not name and kind not in ('toilets','drinking_water','atm','pharmacy','parking','bicycle_repair_station','fuel','charging_station','post_box','picnic_table','playground','shelter','bus_stop','tram_stop','taxi','public_bookcase','bbq','shower','defibrillator'):return
 cat='Other';z=18
 if a in ('restaurant','fast_food','food_court'):cat='Restaurants';z=16
 elif a=='cafe':cat='Cafés';z=16
 elif a in ('pub','bar','nightclub','biergarten'):cat='Bars';z=16
 elif a=='ice_cream' or sh in ('bakery','pastry','chocolate','confectionery','ice_cream'):cat='Desserts';z=16
 elif u in ('museum','gallery') or a in ('arts_centre','theatre','cinema','library','music_venue'):cat='Culture';z=14 if u else 15
 elif u in ('attraction','viewpoint','aquarium','zoo','theme_park') or l in ('water_park','garden'):cat='Sights';z=13
 elif u in ('hotel','hostel','apartment','motel','guest_house','camp_site','caravan_site'):cat='Stays';z=16
 elif sh or a=='marketplace':cat='Shops';z=14 if sh=='mall' or a=='marketplace' else 17
 elif l in ('park','nature_reserve') or kind in ('beach','peak','waterfall'):cat='Nature';z=14 if kind!='park' else 15
 elif t.get('railway') in ('station','tram_stop','halt') or kind in ('bus_stop','ferry_terminal','bus_station','taxi'):cat='Transport';z=15 if kind=='station' else 18
 elif u or t.get('historic'):cat='Sights';z=16
 elif l or t.get('sport'):cat='Activities';z=17
 elif a in ('pharmacy','drinking_water','atm','bank','fuel','toilets','charging_station','parking','hospital','clinic','post_office','police','doctors','dentist') or not name:cat='Essentials'
 elif not (a or t.get('craft') or t.get('office') or t.get('healthcare')):return
 address=' '.join(filter(None,[t.get('addr:housenumber'),t.get('addr:street'),t.get('addr:suburb')]))
 add(x,y,'p',[ident,round(x*1e5),round(y*1e5),name or '',cat,kind,z,address,t.get('cuisine',''),t.get('opening_hours',''),t.get('website','') or t.get('contact:website','')])
 counts[cat]+=1
def draw(kind,name,pts,layer):
 if len(pts)<2:return
 xs,ys=zip(*pts)
 rec=[kind,name,[round(n*1e5) for p in pts for n in p]]
 if layer=='overview':tiles[layer].append(rec);return
 for i in range(int(min(xs)*10),int(max(xs)*10)+1):
  for j in range(math.floor(min(ys)*10),math.floor(max(ys)*10)+1):tiles[f'{layer}{i}_{j}'].append(rec)
def inside(x,y):return 144.45<x<145.58 and -38.32<y<-37.48
keys='place amenity shop tourism leisure historic craft office sport healthcare railway highway public_transport natural landuse waterway building'.split()
proc=o.FileProcessor(file,o.osm.NODE|o.osm.WAY).with_locations('flex_mem').with_filter(o.filter.KeyFilter(*keys))
ways=False
for obj in proc:
 if obj.is_node():
  x,y=obj.lon,obj.lat
  if not inside(x,y):continue
  t=dict(obj.tags)
  if t.get('place') in ('city','town','suburb','village','neighbourhood','locality') and 'name' in t:towns.append([t['name'],x,y,t['place']])
  poi(t,x,y,'n'+str(obj.id))
  continue
 if not ways:print('nodes',sum(counts.values()),time.time()-start,flush=True);ways=True
 if len(obj.nodes)<2 or not obj.nodes[0].location.valid():continue
 x,y=obj.nodes[0].lon,obj.nodes[0].lat
 if not inside(x,y) and obj.tags.get('natural')!='coastline':continue
 t=dict(obj.tags);name=t.get('name','')
 pts=[(n.lon,n.lat) for n in obj.nodes if n.location.valid()]
 if len(pts)<2:continue
 if t.get('natural')=='coastline':coast.append(LineString(pts));continue
 closed=pts[0]==pts[-1] and len(pts)>3
 if closed and (name or 'amenity' in t or 'shop' in t):
  c=Polygon(pts).representative_point()
  poi(t,c.x,c.y,'w'+str(obj.id))
 road=roads.get(t.get('highway','').replace('_link',''))
 if road:
  draw(road,name,pts,'overview' if road<=3 else 'r' if road<=5 else 'd')
 elif t.get('railway') in ('rail','tram','light_rail'):draw(8,'',pts,'r')
 elif t.get('waterway') in ('river','stream','canal'):draw(9,'',pts,'overview' if t['waterway']=='river' else 'r')
 elif closed:
  if t.get('natural') in ('water','bay','wetland') or 'water' in t:k=10
  elif t.get('leisure') in ('park','garden','pitch','nature_reserve','golf_course','recreation_ground','playground') or t.get('landuse') in ('forest','grass','recreation_ground','cemetery') or t.get('natural') in ('wood','scrub','grassland'):k=11
  elif 'building' in t and (144.91<x<145.02 and -37.85<y<-37.77 or 145.09<x<145.17 and -37.95<y<-37.86 or t.get('building') in ('retail','commercial','university','school','hospital','train_station','supermarket','mall','public')):k=12
  else:continue
  draw(k,'',pts,'d' if k==12 else 'overview' if Polygon(pts).area>.00002 else 'r')
print('ways',time.time()-start,counts,flush=True)
extent=box(144.46,-38.30,145.56,-37.50)
lines=[g.intersection(extent) for g in coast if g.intersects(extent)]+[extent.boundary]
for poly in polygonize(unary_union(lines)):
 if poly.contains(Point(144.88,-38.03)) or poly.contains(Point(145.33,-38.29)):
  draw(10,'',list(poly.exterior.coords),'overview')
for key,rows in tiles.items():dump(key,rows)
with open(root+'index.json','w') as f:json.dump(dict(date=o.io.Reader(file).header().get('osmosis_replication_timestamp')[:10],names=towns,counts=counts,files=list(tiles)),f)
print('done',time.time()-start,len(tiles))
