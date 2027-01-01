// Online basemap. OpenFreeMap publishes a versioned tile template in TileJSON.
// Only request visible tiles. Browser HTTP caching handles provider expiry.
const WorldMap=(()=>{
 const endpoint="https://tiles.openfreemap.org/planet";
 const attribution='<a href="https://openfreemap.org/">OpenFreeMap</a> · © <a href="https://openmaptiles.org/">OpenMapTiles</a>';
 let catalog;
 const downloads=new Map();
 async function read(url,format){
   const res=await fetch(url,{signal:AbortSignal.timeout(6000)});
   if(!res.ok)throw Error("Tile service "+res.status);
   return res[format]()
 }
 function source(){
   return catalog??=read(endpoint,"json").then(data=>{
     const url=data.tiles[0];
     if(!url.startsWith("https://tiles.openfreemap.org/"))throw Error("Unexpected map source");
     return {url,limit:Math.min(data.maxzoom||14,15)}
   }).catch(e=>{catalog=null;throw e})
 }
 // Read the subset of Mapbox Vector Tile protobuf used for street cartography.
 const decoder=new TextDecoder();
 class Reader{
   constructor(bytes){this.bytes=bytes;this.i=0}
   get more(){return this.i<this.bytes.length}
   num(){
     let value=0;
     for(let mul=1;mul<2**70&&this.more;mul*=128){
       const b=this.bytes[this.i++];value+=(b&127)*mul;
       if(b<128)return value
     }
     throw Error("Invalid vector tile")
   }
   block(){
     const len=this.num(),start=this.i;
     this.i+=len;
     if(this.i>this.bytes.length)throw Error("Short vector tile");
     return this.bytes.subarray(start,this.i)
   }
   fields(fn){
     while(this.more){
       const tag=this.num(),type=tag&7,key=tag>>>3;
       if(type===2)fn(key,this.block());
       else if(type===0)fn(key,this.num());
       else if(type===1||type===5)this.i+=type===1?8:4;
       else throw Error("Unsupported tile format")
     }
   }
 }
 const supported=new Set(["poi","water","waterway","park","landcover","landuse","building","transportation","transportation_name","place","boundary","water_name","aeroway"]);
 function decode(bytes){
   const out=[];
   new Reader(bytes).fields((field,raw)=>{
     if(field!==3)return;
     let name,extent=4096;
     const keys=[],values=[],features=[];
     new Reader(raw).fields((k,v)=>{
       if(k===1)name=decoder.decode(v);
       if(k===2)features.push(v);
       if(k===3)keys.push(decoder.decode(v));
       if(k===4)values.push(v);
       if(k===5)extent=v
     });
     if(!supported.has(name)||extent<=0)return;
     const props=keys.map(k=>["name","name:en","name_en","class","subclass","rank","admin_level","brunnel"].includes(k)?k:null);
     const strings=new Map();
     for(const feature of features){
       const obj={layer:name,extent};
       new Reader(feature).fields((k,v)=>{
         if(k===1)obj.osm=v;
         if(k===4)obj.geometry=v;
         if(k===3)obj.type=v;
         if(k!==2)return;
         const tags=new Reader(v);
         while(tags.more){
           const key=props[tags.num()],i=tags.num();
           if(!key||!values[i])continue;
           if(!strings.has(i))new Reader(values[i]).fields((kind,val)=>strings.set(i,kind===1?decoder.decode(val):val));
           obj[key]=strings.get(i)
         }
       });
       if(obj.geometry)out.push(obj)
     }
   });
   return out
 }
 const recent=new Map();
 function load(url){
   if(recent.has(url))return Promise.resolve(recent.get(url));
   if(!downloads.has(url)){
     const job=read(url,"arrayBuffer").then(b=>{
       const features=decode(new Uint8Array(b));
       recent.set(url,features);
       if(recent.size>12)recent.delete(recent.keys().next().value);
       return features
     }).finally(()=>downloads.delete(url));
     downloads.set(url,job)
   }
   return downloads.get(url)
 }
 const delta=n=>(n>>>1)^-(n&1);
 function path(feature,scale,ox,oy,caption){
   const stream=new Reader(feature.geometry),p=new Path2D();
   let x=0,y=0,lastX,lastY,best=0,mark;
   while(stream.more){
     const cmd=stream.num(),id=cmd&7,n=cmd>>>3;
     if(id===7){p.closePath();continue}
     if(id!==1&&id!==2)break;
     for(let i=0;i<n;i++){
       x+=delta(stream.num());y+=delta(stream.num());
       const px=x*scale-ox,py=y*scale-oy;
       if(id===1)p.moveTo(px,py);else p.lineTo(px,py);
       if(caption){
         if(feature.type===1)mark=[px,py,0];
         else if(id===2){
           const dx=px-lastX,dy=py-lastY,len=Math.hypot(dx,dy);
           const t=Math.min(.85,Math.max(.15,((256-lastX)*dx+(256-lastY)*dy)/(len*len)));
           const mx=lastX+t*dx,my=lastY+t*dy;
           if(len>best&&mx>0&&mx<512&&my>0&&my<512){best=len;mark=[mx,my,Math.atan(dy/dx)]}
         }
       }
       lastX=px;lastY=py
     }
   }
   return {p,mark,best}
 }
 const roadClass={motorway:0,trunk:0,primary:1,secondary:2,tertiary:3,minor:4,residential:4,unclassified:4,service:5,track:6,path:6,steps:6,pedestrian:5};
 const parks=new Set(["wood","forest","grass","park","meadow","recreation_ground","village_green","garden","cemetery","golf_course","pitch","grassland"]);
 function paint(tile,features,coords,z){
   const level=coords.z,factor=2**(level-z-1),ox=coords.x%factor*512,oy=coords.y%factor*512;
   const ratio=tile.width/512,c=tile.getContext("2d",{alpha:false});
   c.scale(ratio,ratio);c.fillStyle="#f2f1ec";c.fillRect(0,0,512,512);
   const groups=Array.from({length:14},()=>new Path2D()),labels=[];
   for(const f of features){
     const layer=f.layer,kind=f.class,road=roadClass[kind],text=f["name:en"]||f.name_en||f.name;
     let index=-1,priority=0;
     if((layer==="park"&&kind!=="protected_area"&&kind!=="national_park")||(["landcover","landuse"].includes(layer)&&parks.has(kind)))index=0;
     else if(layer==="water")index=1;
     else if(layer==="building"&&level>=16)index=2;
     else if(layer==="waterway"&&level>=12)index=3;
     else if(layer==="boundary"&&f.admin_level<=2)index=4;
     else if(layer==="transportation"&&f.type===2){
       if(road!=null&&[3,5,7,10,12,15,16][road]<=level)index=5+road;
       else if(["rail","transit"].includes(kind)&&level>=14)index=12
     }else if(layer==="aeroway"&&f.type===2&&level>=12)index=13;
     else if(text&&layer==="place"){
       if(({country:3,state:6,city:6,town:10,suburb:12,borough:12,quarter:14,neighbourhood:15,village:13}[kind]??30)>level)continue;
       if(level>({country:6,state:9,city:13,town:15}[kind]??17))continue;
       priority=(kind==="country"?1:kind==="city"?2:3)+(f.rank||0)*.001
     }else if(text&&layer==="transportation_name"&&road!=null&&level>=[11,12,13,14,15,17,18][road])priority=10+road;
     else if(text&&layer==="water_name"&&level>=9&&f.type===1)priority=8;
     if(index<0&&!priority)continue;
     const {p,mark,best}=path(f,512*factor/f.extent,ox,oy,priority);
     if(priority){
       if(mark&&(f.type===1||best>(level>=15?36:55)))labels.push({text,priority,mark});
     }else groups[index].addPath(p)
   }
   for(const [i,col] of [[0,"#cfe6cc"],[1,"#acd9ec"],[2,"#e3e1db"]]){
     c.fillStyle=col;c.fill(groups[i])
   }
   const stroke=(i,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke(groups[i])};
   c.lineCap="round";c.lineJoin="round";
   const k=Math.min(5,Math.max(.45,2**((level-14)*.45)));
   stroke(3,"#acd9ec",2*k);stroke(13,"#dad9d4",5*k);
   c.setLineDash([4,4]);stroke(4,"#bdb4bf",1.3);stroke(12,"#b5baba",1.5);stroke(11,"#cecec6",Math.min(2.25,1.1*k));c.setLineDash([]);
   const widths=[6,5,4,3,2.35,1.5];
   for(let i=5;i>=0;i--)stroke(5+i,"#deddd7",widths[i]*k+1.25);
   for(let i=5;i>=0;i--)stroke(5+i,["#f8d58c","#ffe8ad","#fff7e3"][i]||"#fff",widths[i]*k);
   const used=[],names=new Set();
   c.textAlign="center";c.textBaseline="middle";
   for(const {text,priority,mark:[x,y,a]} of labels.sort((a,b)=>a.priority-b.priority)){
     if(names.has(text)||text.length>58)continue;
     const road=priority>=10,major=priority<3;
     c.font=road?(level>=15?"500 13px system-ui":"500 11px system-ui"):major?"600 15px system-ui":"550 12px system-ui";
     const w=c.measureText(text).width/2,dx=Math.abs(Math.cos(a))*w+10,dy=Math.abs(Math.sin(a))*w+10;
     if(x<dx||x>512-dx||y<dy||y>512-dy)continue;
     if(used.some(([u,v,s,t])=>Math.abs(u-x)<dx+s&&Math.abs(v-y)<dy+t))continue;
     names.add(text);used.push([x,y,road?dx+12:Math.max(115,dx),road?dy+10:62]);
     c.save();c.translate(x,y);c.rotate(a);c.strokeStyle="#ffffffda";c.lineWidth=3;c.strokeText(text,0,0);
     c.fillStyle=priority===8?"#447e9d":road?"#747d80":"#566c69";c.fillText(text,0,0);c.restore()
   }
 }
 const World=L.GridLayer.extend({
   createTile(coords,done){
     const tile=document.createElement("canvas");
     tile.width=tile.height=Math.round(512*Math.min(1.5,devicePixelRatio||1));
     source().then(async({url,limit})=>{
       const z=Math.min(limit,coords.z-1),factor=2**(coords.z-z-1);
       const address=L.Util.template(url,{z,x:Math.floor(coords.x/factor),y:Math.floor(coords.y/factor)});
       const features=await load(address);
       if(tile.isConnected){
         paint(tile,features,coords,z);tile.dataset.layer="streets";
         const version=url.match(/planet\/([0-9_~-]+)/)?.[1];
         if(version)tile.dataset.edition=version
       }
       done(null,tile)
     }).catch(e=>{
       if(!tile.isConnected)return done(e,tile);
       // Request one standard tile covering the same bounds if vectors fail.
       const image=new Image();
       image.onload=()=>{
         const ctx=tile.getContext("2d");
         ctx.filter="saturate(.45) brightness(1.04)";
         ctx.drawImage(image,0,0,tile.width,tile.height);
         tile.dataset.layer="fallback";done(null,tile)
       };
       image.onerror=()=>done(e,tile);
       image.src="https://tile.openstreetmap.org/"+(coords.z-1)+"/"+coords.x+"/"+coords.y+".png"
     });
     return tile
   }
 });
 function create(){
   const layer=new World({attribution,tileSize:512,keepBuffer:1,updateWhenIdle:true,updateWhenZooming:false,className:"worldStreets"});
   return layer
 }
 // Index only named points. Tile geometry is already in Web Mercator,
 // so no additional geocoding, API key or persistent place store is needed.
 const kinds={
   Restaurants:"restaurant fast_food food_court hawker_centre food",
   "Cafés":"cafe coffee_shop coffee tea bubble_tea",
   Desserts:"bakery ice_cream confectionery chocolate pastry",
   Bars:"bar pub biergarten nightclub brewery wine",
   Sights:"attraction viewpoint monument memorial tower castle archaeological_site historic lighthouse fort artwork tourism ruins fountain",
   Culture:"museum gallery arts_centre library place_of_worship temple shrine church cathedral mosque synagogue community_centre",
   Nature:"park garden nature_reserve beach waterfall peak national_park picnic_site forest",
   Activities:"zoo aquarium theme_park attraction_ride water_park sports_centre swimming_pool golf_course leisure playground fitness_centre amusement_arcade cinema",
   Events:"theatre events_venue music_venue concert_hall stadium conference_centre",
   Transport:"parking taxi bicycle_parking bicycle_rental car_rental station railway bus_station bus_stop ferry_terminal tram_stop subway_entrance airport aerodrome halt rail light_rail",
   Stays:"hotel motel hostel guest_house apartment chalet lodging camp_site resort accommodation",
   Essentials:"atm bank clinic hospital doctors dentist pharmacy fuel toilets police post_office convenience supermarket laundry",
   Shops:"shop mall department_store marketplace clothes shoes boutique jewellery watches cosmetics books sports gift electronics bags optician fashion toys hairdresser florist outdoor variety_store clothing_store grocery"
 };
 const lookup=new Map(Object.entries(kinds).flatMap(([cat,types])=>types.split(" ").map(type=>[type,cat])));
 const topPicks=new Set("attraction viewpoint castle monument museum gallery theatre aquarium zoo theme_park garden national_park marketplace mall".split(" "));
 function venues(features,x,y,z){
   const results=[],roads=[];
   const n=2**z;
   const english=f=>f["name:en"]||f.name_en||f.name;
   // A nearby street is a hint, never a fabricated postal address.
   if(z>=14)for(const f of features){
     if(f.layer!=="transportation_name"||f.type!==2||!english(f))continue;
     const r=new Reader(f.geometry);let u=0,v=0;
     while(r.more){
       const cmd=r.num(),k=cmd&7;
       if(k!==1&&k!==2)break;
       for(let j=cmd>>>3;j;j--){
         const dx=delta(r.num())/f.extent,dy=delta(r.num())/f.extent;
         if(k===2&&(dx||dy))roads.push({u,v,dx,dy,name:english(f)});
         u+=dx;v+=dy
       }
     }
   }
   for(const f of features){
     if(f.layer!=="poi"||f.type!==1||!english(f))continue;
     const r=new Reader(f.geometry);
     if((r.num()&7)!==1)continue;
     const u=delta(r.num())/f.extent,v=delta(r.num())/f.extent;
     if(u<0||v<0||u>=1||v>=1)continue;
     const lon=(x+u)/n*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*(y+v)/n)))*180/Math.PI;
     const name=english(f),kind=f.subclass||f.class||"place";
     const cat=lookup.get(kind)||lookup.get(f.class)||"Other";
     const type=kind.replaceAll("_"," ").replace(/^./,s=>s.toUpperCase());
     let road="",best=(90*n/(40075017*Math.cos(lat*Math.PI/180)))**2;
     for(const a of roads){
       const hx=u-a.u,hy=v-a.v;
       const t=Math.max(0,Math.min(1,(hx*a.dx+hy*a.dy)/(a.dx*a.dx+a.dy*a.dy)));
       const d=(hx-t*a.dx)**2+(hy-t*a.dy)**2;
       if(d<best){best=d;road=a.name}
     }
     const address=road&&road!==name?"Near "+road:"";
     const tag=[type,f.name!==name&&f.name,address].filter(Boolean).join(" · ");
     const source="https://www.openstreetmap.org/?mlat="+lat+"&mlon="+lon+"#map=19/"+lat+"/"+lon;
     const url="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(name+" "+lat.toFixed(5)+","+lon.toFixed(5));
     const landmark=["Sights","Nature","Culture","Activities","Events","Stays"].includes(cat)&&/\b(national (museum|gallery|park)|botanic(al)? gardens?|art museum|observation deck|marina bay sands|gardens by the bay|merlion|victoria peak|peak tower|avenue of stars|statue of liberty|eiffel tower|tokyo tower|opera house|tower bridge|colosseum|louvre|disneyland|universal studios|grand palace|burj khalifa|big ben)\b/i.test(name);
     const flagship=cat==="Shops"&&/^(nike|ysl|saint laurent|prada|chanel|louis vuitton|gucci|apple|uniqlo|dior|hermès|adidas)\b/i.test(name);
     const highlight=landmark||flagship||topPicks.has(kind)||topPicks.has(f.class);
     const id="poi-"+(f.osm||[lat.toFixed(5),lon.toFixed(5)].join("-"))+"-"+encodeURIComponent(name);
     results.push({id,name,lat,lon,cat,tag,address,desc:tag,source,url,globalVenue:true,regional:true,
       highlight,landmark,prominence:landmark?-1:Number(f.rank)||100,z:landmark?8:flagship?11:highlight?10:cat==="Other"?17:cat==="Essentials"?16:14,
       price:null,season:"all"})
   }
   return results
 }
 async function nearby(m,bounds,current,update){
   const zoom=m.getZoom();
   if(zoom<10)return [];
   const {url,limit}=await source();
   if(!current())return [];
   // Low zoom vector layers mainly carry transit stops. Sample detailed
   // cells across the screen to keep all categories represented.
   const z=Math.min(limit,14);
   const a=m.project(bounds.getNorthWest(),z).divideBy(256);
   const b=m.project(bounds.getSouthEast(),z).divideBy(256);
   const tiles=new Map(),n=2**z;
   // Limit work for wide views. At street scale these are the same tiles
   // as the map, including overzoom. Start with the centre of the viewport.
   const cols=Math.min(zoom<14?5:7,Math.floor(b.x)-Math.floor(a.x)+1);
   const rows=Math.min(zoom<14?3:5,Math.floor(b.y)-Math.floor(a.y)+1);
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
     const sample=(lo,hi,i,count)=>count===1?Math.floor(lo):
       Math.round(Math.floor(lo)+(Math.floor(hi)-Math.floor(lo))*i/(count-1));
     const x=zoom<14?Math.floor(a.x+(i+.5+(i===2?0:(j%2?-.15:.15)))*(b.x-a.x)/cols):sample(a.x,b.x,i,cols);
     const y=zoom<14?Math.floor(a.y+(j+.5)*(b.y-a.y)/rows):sample(a.y,b.y,j,rows);
     if(y<0||y>=n)continue;
     tiles.set(x+"/"+y,{x:(x+n)%n,y,d:Math.hypot(x+.5-(a.x+b.x)/2,y+.5-(a.y+b.y)/2)})
   }
   const queue=[...tiles.values()].sort((a,b)=>a.d-b.d);
   const found=new Map(),names=new Map();
   let success=0,partial=false;
   async function worker(){
     while(current()&&queue.length){
       const {x,y}=queue.shift();
       let features;
       try{features=await load(L.Util.template(url,{x,y,z}))}catch{continue}
       if(!current())return;
       success++;
       const points=venues(features,x,y,z);
       if(zoom<14)points.sort((a,b)=>a.z-b.z||a.prominence-b.prominence);
       const buckets=new Map();
       for(const p of points){
         if(zoom<14){
           const limit=p.highlight?30:10;
           if((buckets.get(p.cat)||0)>=limit)continue;
           buckets.set(p.cat,(buckets.get(p.cat)||0)+1)
         }
         if(!bounds.contains([p.lat,p.lon])||found.has(p.id))continue;
         const key=p.name.toLowerCase(),near=names.get(key)||[];
         if(near.some(other=>Math.abs(other.lat-p.lat)<.00025&&Math.abs(other.lon-p.lon)<.00025))continue;
         near.push(p);names.set(key,near);found.set(p.id,p)
       }
       if(found.size&&!partial&&queue.length){partial=true;update([...found.values()])}
     }
   }
   await Promise.all(Array.from({length:4},worker));
   if(!success&&current()){update([]);throw Error("Place tiles unavailable")}
   return [...found.values()]
 }
 // Optional photo suggestions come from a single city query. Validate each
 // thumbnail before putting it on the belt. Discovery never waits for these.
 let highlights=[],cityKey="",generation=0;
 const categories=[
   ["Culture",/museum|art gallery|cathedral|temple|shrine|palace|mosque|church|cultural centre/i],
   ["Nature",/public park|national park|botanic|garden|nature reserve|beach/i],
   ["Sights",/landmark|monument|observation|tourist attraction|fountain|memorial|historic site|castle|fortress|sculpture|ferris wheel|statue/i],
   ["Activities",/aquarium|theme park|amusement park|zoo\b/i],
   ["Events",/theatre|opera house|concert hall|stadium/i],
   ["Shops",/shopping (mall|cent[er]+)|street market/i]
 ];
 async function cityPicks(dest,refresh){
   const key=dest.lat+","+dest.lon;
   if(cityKey===key)return;
   const request=++generation;
   highlights=[];cityKey=key;
   if(Streets.inMel(dest.lon,dest.lat))return;
   try{
     const params=new URLSearchParams({action:"query",format:"json",formatversion:2,origin:"*",
       generator:"geosearch",ggscoord:dest.lat+"|"+dest.lon,ggsradius:10000,ggslimit:100,
       ggsnamespace:0,prop:"coordinates|pageimages|description",colimit:100,pilimit:100,
       piprop:"thumbnail|name",pithumbsize:400,pilicense:"free"});
     const data=await read("https://en.wikipedia.org/w/api.php?"+params,"json");
     if(request!==generation)return;
     const list=[];
     for(const page of data.query?.pages||[]){
       const c=page.coordinates?.[0],img=page.thumbnail?.source;
       const text=page.title+" "+(page.description||"");
       const cat=categories.find(([,pattern])=>pattern.test(text))?.[0];
       if(!c||!cat||!page.pageimage||!img?.startsWith("https://upload.wikimedia.org/")||
         /former |demolished|defunct|disused|proposed|destroyed|closed in |under construction/i.test(text))continue;
       const url="https://en.wikipedia.org/?curid="+page.pageid;
       const credit="https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(page.pageimage);
       list.push({id:"wiki-"+page.pageid,name:page.title,lat:c.lat,lon:c.lon,cat,tag:page.description||cat,
         desc:page.description||cat,price:null,season:"all",globalVenue:true,url,source:url,credit,img,highlight:true,z:9})
     }
     const valid=await Promise.all(list.slice(0,12).map(async place=>{
       const img=new Image();img.src=place.img;
       try{await img.decode();return place}catch{return null}
     }));
     if(request===generation&&valid.some(Boolean)){highlights=valid.filter(Boolean);refresh()}
   }catch{ /* The street POIs remain fully independent of the photo service. */ }
 }
 return {create,nearby,cityPicks,picks:()=>highlights}
})();
