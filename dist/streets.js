"use strict";
// Files are regenerated from the dated Geofabrik Victoria extract. The two maps
// share recent road geometry. Place records are scoped to the active view.
const Streets=(()=>{
 const categoryNames=["All","F&B","Attractions","Events","Restaurants","Cafés","Bars","Desserts","Sights","Shops","Nature","Culture","Activities","Stays","Transport","Essentials","Other"];
 // The first response contains an overview and two complete street areas.
 // Never wait for a second authenticated request to show the opening map.
 const packNode=document.getElementById("roam-pack");
 const packed=JSON.parse(packNode?.textContent||"{}");
 packNode?.remove();
 async function unpack(bytes){
   if(bytes[0]!==31)return JSON.parse(new TextDecoder().decode(bytes));
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
   return new Response(stream).json()
 }
 async function reader(name,signal){
   if(packed[name]){
     const binary=atob(packed[name]);
     const bytes=new Uint8Array(binary.length);
     for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
     const result=await unpack(bytes);
     if(Array.isArray(result)&&typeof result[0]==="number"){
       const [unit,rows]=result;
       for(const [,,p] of rows)for(let i=2;i<p.length;i++)p[i]=p[i-2]+unit*p[i];
       return rows
     }
     return result
   }
   const places=/^(p[0-9]|nearby|highlights)/.test(name);
   const controller=new AbortController();
   const cancel=()=>controller.abort();
   if(signal?.aborted)cancel();
   signal?.addEventListener("abort",cancel,{once:true});
   const timer=setTimeout(()=>controller.abort(new DOMException("Slow map response","TimeoutError")),20000);
   try{
     const response=await fetch("mel/"+name,{cache:places?"no-store":"default",signal:controller.signal});
     if(!response.ok)throw Error("Missing "+name);
     if(name.endsWith(".json"))return await response.json();
     return await unpack(new Uint8Array(await response.arrayBuffer()))
   }finally{
     clearTimeout(timer);
     signal?.removeEventListener("abort",cancel)
   }
 }
 const inMel=(lon,lat)=>lon>144.45&&lon<145.58&&lat>-38.32&&lat<-37.48;
 const normal=s=>s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g,"");
 const placeRank=p=>p.z||(["Sights","Culture","City","Nature","Wildlife","Adventure","Coast","Winter"].includes(p.cat)?9:15);
 function decode(list,bounds){
   const result=[],seen=new Map();
   for(const [key,x,y,title,cat,type,min,addr,food,hours,site] of list){
     if(x<bounds.getWest()*1e5||x>bounds.getEast()*1e5||y<bounds.getSouth()*1e5||y>bounds.getNorth()*1e5)continue;
     let label=type.replaceAll("_"," ").replace(/^./,s=>s.toUpperCase());
     const name=title||label,lat=y/1e5,lon=x/1e5;
     const norm=normal(name)||name,near=seen.get(norm)||[];
     if(near.some(p=>Math.hypot(p.x-x,p.y-y)<(title?32:3)))continue;
     near.push({x,y});seen.set(norm,near);
     const id="osm-"+key;
     const source="https://www.openstreetmap.org/"+(key[0]==="n"?"node/":"way/")+key.slice(1);
     result.push({id,name,address:addr,lat,lon,z:min,cat,price:null,season:"all",currency:"AUD",
       tag:[label,addr||food.split(";").join(" · ").replaceAll("_"," ")].filter(Boolean).join(" · "),
       desc:[addr,food.replaceAll("_"," ").replaceAll("; ",", "),hours&&"Listed hours — "+hours,"OpenStreetMap · "+index.date+" extract. Check details before visiting."].filter(Boolean).join(" · "),
       url:/^https?:\/\//i.test(site)?site:source,source});
   }
   return result;
 }
 function minZoom(category){
   if(category==="Shops")return 0;
   if(["F&B","Restaurants","Bars","Cafés","Desserts","Activities","Stays"].includes(category))return 16;
   if(["Essentials","Other","Transport"].includes(category))return 17;
   return category==="All"||category==="Saved"?0:13;
 }
 function spread(m,places){
   // City scale has two independent budgets. Keep the editorial pins sparse
   // while allowing small, tappable groups to reveal busy neighbourhoods.
   const z=m.getZoom();
   if(z<15){
     const size=m.getSize(),bins=new Map(),out=[],occupied=[],small=[];
     const scale=Math.min(1,Math.sqrt(size.x*size.y/660000));
     const cap=Math.max(4,Math.round((z<11?12:z<12?14:z<13?15:z<14?17:20)*scale));
     const dots=Math.round((z<14?40:48)*scale);
     const radius=z<9?50:z<12?78:88;
     const bounds=m.getContainer().getBoundingClientRect();
     const overlays=m===leaf?".topbar nav,.topright,#tripChip,.brand,.discovery,.map-top,.map-right":"#chips,.mapPreview,#stopBubble";
     const avoid=[...document.querySelectorAll(overlays)].map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height);
     for(const p of places){
       const pt=m.latLngToContainerPoint([p.lat,p.lon]);
       if(pt.x<14||pt.y<14||pt.x>size.x-14||pt.y>size.y-14)continue;
       const x=pt.x+bounds.left,y=pt.y+bounds.top;
       if(avoid.some(r=>x>r.left-12&&x<r.right+12&&y>r.top-12&&y<r.bottom+12))continue;
       const group=Pins.color(p.cat);
       if(!bins.has(group))bins.set(group,[]);
       const rank=p.id===selectedId?-2:isSaved(p.id)?-1:p.brand&&!p.centre?(p.z===9?0:2):p.landmark?0:p.photo||p.img?1:p.highlight?2:
         ["Sights","Culture","Nature","Events","City","Activities","Adventure","Wildlife","Coast"].includes(p.cat)?3:
         p.cat==="Essentials"?7:["Stays","Transport","Other"].includes(p.cat)?6:p.regional?5:4;
       bins.get(group).push({p,pt,rank})
     }
     const queues=[...bins.values()].map(list=>list.sort((a,b)=>a.rank-b.rank||(a.p.prominence||0)-(b.p.prominence||0))).sort((a,b)=>a[0].rank-b[0].rank);
     const candidates=[];
     for(let i=0,more=true;more;i++){
       more=false;
       for(const q of queues)if(q[i]){candidates.push(q[i]);more=true}
       if(candidates.length>=1800)break
     }
     const mixed=bins.size>3;
     const chosen=new Set();
     const ordered=candidates.slice().sort((a,b)=>a.rank-b.rank);
     // Give landmark labels first choice, then fill gaps with nearby amenities.
     const featured=ordered.filter(({p,rank})=>rank<0||!mixed||!["Essentials","Other"].includes(p.cat));
     const counts=new Map();
     for(const {p,pt,rank} of featured){
       if(out.length>=cap)break;
       const group=Pins.color(p.cat),count=counts.get(group)||0;
       if(mixed&&rank>=0&&count>=(["Transport","Stays"].includes(p.cat)?1:4))continue;
       if(occupied.some(t=>t.distanceTo(pt)<radius))continue;
       counts.set(group,count+1);occupied.push(pt);out.push(p);chosen.add(p.id)
     }
     // Start with a mix of categories, then backfill sparse areas from any group.
     const secondary=new Map();
     const pool=[...ordered.filter(({rank})=>rank<=2),...candidates];
     for(const {p,pt,backfill} of pool){
       if(small.length>=dots)break;
       if(chosen.has(p.id)||occupied.some(t=>t.distanceTo(pt)<33)||small.some(t=>t.distanceTo(pt)<23))continue;
       const group=Pins.color(p.cat),count=secondary.get(group)||0;
       if(mixed&&count>=8&&!backfill){
         pool.push({p,pt,backfill:true});continue
       }
       secondary.set(group,count+1);chosen.add(p.id);
       small.push(pt);out.push({...p,compactPin:true})
     }
     return out
   }
   if(places.length<140)return places;
   const used=new Set(),size=m.getZoom()>=19?25:m.getZoom()>=18?39:m.getZoom()>=16?53:84;
   return places.filter(p=>{
     if(isSaved(p.id)||p.id===selectedId||p.brand)return true;
     const point=m.latLngToContainerPoint([p.lat,p.lon]);
     const key=Math.floor(point.x/size)+":"+Math.floor(point.y/size);
     if(used.has(key))return false;
     used.add(key);return true
   });
 }
 // Both maps share bounded geometry and in-flight downloads. Place files are
 // discarded upon decoding, never persisted or added to the geometry cache.
 let index,manifest;
 const geometry=new Map(),pending=new Map();
 let weight=0;
 function metadata(){
   return manifest??=reader("index.json").then(meta=>{
     meta.files=new Set([...meta.files,...(meta.levels||[])]);
     meta.split=new Set(meta.split);index=meta;return meta
   }).catch(e=>{manifest=null;throw e});
 }
 function streets(key){
   const hit=geometry.get(key);
   if(hit){geometry.delete(key);geometry.set(key,hit);return Promise.resolve(hit.rows)}
   if(pending.has(key))return pending.get(key);
   const load=reader(key+".bin").then(rows=>{
     // Compute a cheap geographic rejection test once, in integer coordinates.
     // This avoids projecting every point in a large district at street zoom.
     for(const row of rows){
       const p=row[2];let left=p[0],right=p[0],bottom=p[1],top=p[1];
       for(let i=2;i<p.length;i+=2){
         left=Math.min(left,p[i]);right=Math.max(right,p[i]);
         bottom=Math.min(bottom,p[i+1]);top=Math.max(top,p[i+1])
       }
       row.push(left,bottom,right,top)
     }
     // Rough allocation allowance for JS arrays, names and coordinates.
     let size=0;
     for(const row of rows)size+=240+row[1].length*2+row[2].length*10;
     geometry.set(key,{rows,size});weight+=size;
     while(weight>44*1024*1024&&geometry.size>1){
       const oldest=geometry.keys().next().value;
       weight-=geometry.get(oldest).size;geometry.delete(oldest)
     }
     return rows
   }).finally(()=>pending.delete(key));
   pending.set(key,load);return load
 }
 async function loadPicks(){
   const [,values,shops]=await Promise.all([metadata(),reader("highlights.bin"),reader("shopping.bin")]);
   const official={
     "osm-n13789079428":["80 Collins Street, Melbourne","https://www.ysl.com/en-au/stores/melbourne-collins-street-37012"],
     "osm-n13789079433":["77 Collins Street, Melbourne","https://www.prada.com/ww/en/store-locator/australia/prada_australia_melbourne_collins_st/S530.html"],
     "osm-n8639133683":["Emporium Melbourne, 287 Lonsdale Street","https://www.nike.com/au/retail/s/nike-emporium"]
   };
   const branches=[
     ["prada","Prada","https://www.prada.com/ww/en/store-locator/australia/prada_australia_melbourne_chadstone/S531.html",""],
     ["ysl","Saint Laurent","https://www.ysl.com/en-au/stores/chadstone-37002","G044, "],
     ["nike","Nike","https://www.nike.com/au/retail/s/nike-chadstone","Shop 328, "]
   ];
   // With no indoor unit coordinates use the centre's pin, never a fabricated offset.
   const mall=data.find(p=>p.id==="chad");
   const retailers=decode(shops,L.latLngBounds([-90,-180],[90,180]));
   if(mall)for(const [key,name,url,unit] of branches){
     retailers.push({id:"chad-"+key,name,lat:mall.lat,lon:mall.lon,cat:"Shops",address:unit+"Chadstone, 1341 Dandenong Road",
       price:null,currency:"AUD",season:"all",url,desc:"Pin marks Chadstone shopping centre. Check the centre directory for the store entrance.",centre:true})
   }
   for(const p of retailers){
     if(official[p.id])[p.address,p.url]=official[p.id];
     const alias={"Saint Laurent":"YSL · Yves Saint Laurent","Louis Vuitton":"LV","Tiffany & Company":"Tiffany & Co"}[p.name]||"";
     if(!p.address&&p.lon>145.079&&p.lon<145.086&&p.lat>-37.89&&p.lat< -37.88)p.address="Chadstone, 1341 Dandenong Road";
     p.tag=[alias,p.address||p.tag||"Shopping"].filter(Boolean).join(" · ");
     p.brand=true;p.z=official[p.id]?9:11;
     p.branch=p.centre?"Chadstone":p.address?.startsWith("Emporium")?"Emporium Melbourne":p.address||
       (p.lon>144.948&&p.lon<144.98&&p.lat> -37.83&&p.lat< -37.798?(p.lat< -37.82?"Southbank":"Melbourne CBD"):"");
     data.push(p)
   }
   for(const p of decode(values,L.latLngBounds([-90,-180],[90,180]))){
     if(data.some(q=>normal(q.name)===normal(p.name)&&dist(p,q)<.8))continue;
     data.push({...p,z:10,highlight:true})
   }
 }
 function cells(bounds,prefix,n){
   const keys=[];
   for(let x=Math.floor(bounds.getWest()*n);x<=Math.floor(bounds.getEast()*n);x++)
     for(let y=Math.floor(bounds.getSouth()*n);y<=Math.floor(bounds.getNorth()*n);y++){
       const k=prefix+x+"_"+y;
       if(index.files.has(k))keys.push(k)
     }
   return keys
 }
 function local(m){
   const b=m.getBounds();
   return m.getZoom()>=11&&inMel(b.getWest(),b.getNorth())&&inMel(b.getEast(),b.getSouth())
 }
 function zoneFor(bounds){
   return index.zones?.find(([,w,s,e,n])=>bounds.getWest()*1e5>=w&&bounds.getEast()*1e5<=e&&bounds.getSouth()*1e5>=s&&bounds.getNorth()*1e5<=n)?.[0]
 }
 function mapFiles(bounds,z,zone){
   if(zone&&z>=15)return {base:[zone],detail:[zone+"-fine"]};
   const base=["sea"],detail=[];
   if(z<13)base.push(...cells(bounds,"l",5));
   else if(z<15)base.push(...cells(bounds,"m",10));
   else{
     base.push(...cells(bounds,"b",10),...cells(bounds,"r",10));
     for(const key of cells(bounds,"d",10))if(!index.split.has(key))detail.push(key);
     for(const key of cells(bounds,"f",40)){
       const [x,y]=key.slice(1).split("_").map(Number);
       if(index.split.has("d"+Math.floor(x/4)+"_"+Math.floor(y/4)))detail.push(key)
     }
   }
   return {base,detail}
 }
 const active=new WeakMap();
 function watch(m,update){
   const s={stamp:0,rows:[],layer:null},el=m.getContainer();
   active.set(m,s);
   const status=L.DomUtil.create("div","streetStatus",el);
   status.hidden=true;
   status.setAttribute("role","status");
   L.DomEvent.disableClickPropagation(status);
   L.DomEvent.disableScrollPropagation(status);
   const cancel=()=>{
     status.hidden=true;clearTimeout(s.notice);
     clearTimeout(s.timer);clearTimeout(s.retry);s.active?.abort();s.stamp++
   };
   const refresh=(retry=false)=>{
     cancel();
     const stamp=s.stamp;
     const current=()=>stamp===s.stamp&&el.offsetWidth>0;
     if(!current())return;
     if(s.layer?.showFrame()){
       s.rendered=null;el.dataset.load="ready";return
     }
     const start=performance.now();
     s.notice=setTimeout(()=>{
       if(current()&&s.layer?.enabled&&local(m)){
         status.textContent="Loading street details…";status.hidden=false
       }
     },800);
     el.dataset.load="queued";
     s.timer=setTimeout(async()=>{
       if(!current()||!m.getSize().x)return;
       const bounds=m.getBounds(),center=m.getCenter(),z=m.getZoom();
       const street=s.layer?.enabled&&local(m);
       const ac=new AbortController();s.active=ac;
       const failed=e=>{
         if(!current()||ac.signal.aborted)return;
         if(!retry){clearTimeout(s.retry);s.retry=setTimeout(()=>refresh(true),290);return}
         console.warn(e);el.dataset.load="incomplete";
         if(m===leaf)$("resultCount").textContent="Some map data unavailable";
         clearTimeout(s.notice);
         status.textContent="Some details unavailable ";
         const button=document.createElement("button");button.textContent="Retry";
         button.onclick=()=>refresh();status.append(button);status.hidden=false
       };
       try{
         el.dataset.load="loading";
         await metadata();if(!current())return;
         const drawRoads=async()=>{
           if(!street){s.layer?.clear();return}
           const margin=Math.min(112,Math.ceil(m.getSize().x*.09));
           const padded=L.latLngBounds(m.containerPointToLatLng([-margin,-margin]),m.containerPointToLatLng(m.getSize().add([margin,margin])));
           const rendered=currentView+"|"+padded.toBBoxString()+"|"+z+"|"+m.getSize().x+"|"+m.getSize().y;
           if(s.rendered===rendered&&s.layer.visible())return;
           s.rendered=null;
           const zone=zoneFor(bounds);
           const {base,detail}=mapFiles(padded,z,zone);
           // When fine data needs a network trip, redraw the overview at
           // the new position first. An incomplete tile cannot erase it.
           let complete=false;
           const offSite=base.some(k=>!packed[k+".bin"]&&!geometry.has(k));
           if(offSite&&!s.layer.coversView()){
             const rough=mapFiles(padded,12).base;
             Promise.all(rough.map(streets)).then(rows=>{
               if(current()&&!complete)s.layer.paint(rows,index.names,margin)
             }).catch(e=>console.warn("Overview unavailable",e))
           }
           const missing=[];
           const partial=[];
           let partialTimer,waiting=true;
           const fetchParts=(keys,early=false)=>Promise.all(keys.map(async k=>{
             try{
               const rows=await streets(k);
               if(!offSite&&early&&k!=="sea"&&current()&&waiting){
                 partial.push(rows);
                 if(!partialTimer)partialTimer=setTimeout(()=>{
                   partialTimer=null;
                   if(waiting&&current()&&partial.some(rows=>rows.length))s.layer.paint(partial,index.names,margin)
                 },200)
               }
               return rows
             }catch(e){missing.push(e);return []}
           }));
           const baseReady=fetchParts(base,true),fineReady=fetchParts(detail);
           const parts=await baseReady;waiting=false;clearTimeout(partialTimer);
           if(!current())return;
           if(base.some((k,i)=>k!=="sea"&&!parts[i].length)&&missing.length)throw missing[0];
           complete=true;
           if((!detail.length||!detail.every(k=>geometry.has(k)))&&(!missing.length||parts.slice(1).some(part=>part.length))){
             s.layer.paint(parts,index.names,margin);
             el.dataset.roadsMs=Math.round(performance.now()-start)
           }
           if(detail.length){
             const fine=await fineReady;
             if(!current())return;
             s.layer.paint(parts.concat(fine),index.names,margin)
           }
           if(missing.length)throw missing[0];
           s.rendered=rendered
         };
         const discover=async()=>{
           if(!inMel(center.lng,center.lat)&&!(m===leaf&&currentView==="preview")){
             const key="world|"+z+"|"+bounds.toBBoxString();
             if(s.signature===key){update(s.rows);return}
             s.signature=null;
             const show=rows=>{if(current()){s.rows=rows;update(rows)}};
             const rows=await WorldMap.nearby(m,bounds,current,show);
             if(current()){s.signature=key;show(rows)}
             return
           }
           if(z<13&&inMel(center.lng,center.lat)&&!(m===leaf&&currentView==="preview")){
             const regional=await reader("regional.bin",ac.signal);
             if(!current())return;
             s.rows=decode(regional,bounds).map((p,i)=>({...p,regional:true,prominence:i}));
             s.signature=null;
             update(s.rows);return
           }
           const rows=[];
           if(z>=13&&inMel(center.lng,center.lat)&&!(m===leaf&&currentView==="preview")){
             // Skip IO for an unchanged view, e.g. a day edit or chip change.
             const boundsKey=bounds.toBBoxString();
             const all=m===leaf?cat==="All"&&!$("localSearch").value:group==="All";
             const zone=zoneFor(bounds);
             const keys=zone?[zone+"-places"]:z<15&&all&&index.files.has("nearby")?["nearby","regional"]:cells(bounds,"p",10);
             const signature=boundsKey+"|"+keys.join(",");
             if(s.signature===signature){update(s.rows);return}
             const parts=await Promise.allSettled(keys.map(k=>reader(k+".bin",ac.signal)));
             if(!current())return;
             for(const [i,part] of parts.entries())if(part.status==="fulfilled"){
               const decoded=decode(part.value,bounds);
               if(keys[i]==="regional"){
                 const ids=new Set(rows.map(p=>p.id));
                 rows.push(...decoded.filter(p=>!ids.has(p.id)).map(p=>({...p,regional:true})))
               }else rows.push(...decoded)
             }
             const bad=parts.find(p=>p.status==="rejected");
             if(bad){s.signature=null;s.rows=rows;update(rows);throw bad.reason}
             s.signature=signature;
           }else s.signature=null;
           if(!current())return;
           s.rows=rows;update(rows)
         };
         await Promise.all([drawRoads(),discover()]);
         el.dataset.drawMs=Math.round(performance.now()-start);
         await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
         if(current()){
           clearTimeout(s.notice);status.hidden=true;el.dataset.load="ready";
           el.dataset.readyMs=Math.round(performance.now()-start)
         }
       }catch(e){failed(e)}
     },32);
   };
   s.refresh=()=>refresh();
   m.on("movestart",cancel);m.on("moveend resize",s.refresh);refresh();
 }
 function layer(m){
   const s=active.get(m);
   m.attributionControl?.addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="credits.html">Sources</a>');
   const canvas=L.DomUtil.create("div","localMap leaflet-zoom-animated",m.getPane("tilePane"));
   const day=L.DomUtil.create("canvas","daySurface",canvas);
   const night=L.DomUtil.create("canvas","nightSurface",canvas);
   canvas.style.cssText="position:absolute;pointer-events:none;z-index:230";
   let at,level,overview;
   // Hold one low-resolution copy of the route overview behind the current
   // street layer. Zooming out then has geography to reveal immediately.
   function holdOverview(){
     if(overview||!at||canvas.hidden||m!==leaf||!s.layer.enabled||!night.width)return;
     const el=L.DomUtil.create("div","localMap leaflet-zoom-animated",m.getPane("tilePane"));
     el.style.cssText=canvas.style.cssText;el.style.zIndex=215;
     for(const surface of [day,night]){
       const copy=L.DomUtil.create("canvas",surface.className,el);
       copy.width=canvas.clientWidth;copy.height=canvas.clientHeight;
       copy.getContext("2d").drawImage(surface,0,0,copy.width,copy.height)
     }
     overview={at,level,el}
   }
   // Cache rendered views, not just geometry. No path construction or label
   // placement needs to run between the prepared camera moves.
   let frames=[],incoming;
   function clearBlend(){incoming?.el.remove();incoming=null}
   function blend(target,z){
     clearBlend();
     const f=frames.find(v=>v.z===z&&m.project(target,z).distanceTo(m.project(v.target,z))<5);
     if(!f)return;
     const el=L.DomUtil.create("div","localMap leaflet-zoom-animated",m.getPane("tilePane"));
     el.style.cssText="position:absolute;pointer-events:none;z-index:235;opacity:0;width:"+f.w+"px;height:"+f.h+"px";
     f.light.className="daySurface";f.dark.className="nightSurface";
     el.append(f.light,f.dark);
     incoming={el,f,from:m.getZoom(),origin:m.project(m.getCenter(),z)};
     position()
   }
   function releaseOverview(){
     clearBlend();overview?.el.remove();overview=null;frames=[];
     delete m.getContainer().dataset.prepared
   }
   function showFrame(){
     if(!frames.length||!s.layer.enabled||currentView!=="preview")return false;
     const z=m.getZoom(),center=m.project(m.getCenter(),z),size=m.getSize();
     const f=frames.find(v=>v.z===z&&v.w>=size.x&&v.h>=size.y&&center.distanceTo(m.project(v.target,z))<5);
     if(!f)return false;
     clearBlend();at=f.at;level=z;
     canvas.style.width=f.w+"px";canvas.style.height=f.h+"px";
     for(const [node,copy] of [[day,f.light],[night,f.dark]]){
       node.width=copy.width;node.height=copy.height;
       node.getContext("2d").drawImage(copy,0,0)
     }
     canvas.hidden=false;position();return true
   }
   async function prepare(targets,signal){
     if(!s.layer.enabled||!local(m))return false;
     await metadata();
     const size=m.getSize(),w=size.x+160,h=size.y+160;
     // Keep one steady overview on routes that would need live tile downloads.
     if(targets.some(({target,z})=>{
       const center=m.project(target,z),half=size.divideBy(2);
       return z<11||[center.subtract(half),center.add(half)].some(point=>{
         const {lng,lat}=m.unproject(point,z);return !inMel(lng,lat)
       })
     }))return false;
     const unique=targets.filter(({target,z},i)=>
       !targets.slice(0,i).some(t=>t.z===z&&m.project(target,z).distanceTo(m.project(t.target,z))<3));
     // Two palettes, at most ~96 MB of raster data across the entire day.
     const ratio=Math.min(1,Math.sqrt(12000000/(unique.length*w*h)),4096/w,4096/h);
     const result=[];
     const surface=()=>{
       const node=document.createElement("canvas");
       node.width=Math.ceil(w*ratio);node.height=Math.ceil(h*ratio);
       const ctx=node.getContext("2d",{alpha:false});ctx.scale(node.width/w,node.height/h);
       return ctx
     };
     for(const {target,z} of unique){
       if(signal.aborted)return;
       const origin=m.project(target,z).subtract([w/2,h/2]);
       const at=m.unproject(origin,z),bounds=L.latLngBounds(at,m.unproject(origin.add([w,h]),z));
       const {base,detail}=mapFiles(bounds,z,zoneFor(bounds));
       const parts=await Promise.all([...base,...detail].map(key=>streets(key).catch(()=>[])));
       if(signal.aborted)return;
       if(!parts.some((part,i)=>base[i]!=="sea"&&part.length))continue;
       await new Promise(requestAnimationFrame);
       if(signal.aborted)return;
       const light=surface(),dark=surface();
       draw(m,light,w,h,parts,index.names,at,dark,z);
       result.push({target,z,w,h,at,light:light.canvas,dark:dark.canvas})
     }
     if(signal.aborted)return;
     if(result.length!==unique.length)return false;
     frames=result;m.getContainer().dataset.prepared=String(frames.length);
     s.refresh();return true
   }
   function position(){
     if(!at)return;
     if(incoming){
       const {el,f,from,origin}=incoming;
       L.DomUtil.setTransform(el,m.latLngToLayerPoint(f.at),m.getZoomScale(m.getZoom(),f.z));
       const progress=from===f.z?origin.distanceTo(m.project(m.getCenter(),f.z))/Math.max(1,origin.distanceTo(m.project(f.target,f.z))):(m.getZoom()-from)/(f.z-from);
       const a=Math.min(1,Math.max(0,(progress-.32)/.64));
       el.style.opacity=a*a*(3-2*a)
     }
     if(overview)L.DomUtil.setTransform(overview.el,m.latLngToLayerPoint(overview.at),m.getZoomScale(m.getZoom(),overview.level));
     const scale=m.getZoomScale(m.getZoom(),level);
     L.DomUtil.setTransform(canvas,m.latLngToLayerPoint(at),scale);
   }
   m.on("zoomanim",e=>{if(at)L.DomUtil.setTransform(canvas,m._latLngToNewLayerPoint(at,e.zoom,e.center),m.getZoomScale(e.zoom,level))});
   m.on("zoom moveend",()=>{position();if(m.getZoom()<11)canvas.hidden=true});
   const background=WorldMap.create();
   const sync=()=>{
     const b=m.getBounds();
     const local=m.getZoom()>=11&&inMel(b.getWest(),b.getNorth())&&inMel(b.getEast(),b.getSouth());
     if(!local&&s.layer.enabled&&!m.hasLayer(background))background.addTo(m);
     if(local&&m.hasLayer(background))background.remove();
     if(!local)canvas.hidden=true;
   };
   s.layer={holdOverview,releaseOverview,prepare,blend,showFrame,enabled:true,visible:()=>!canvas.hidden&&!!at,
     coversView(){
       if(!at||canvas.hidden||level!==m.getZoom())return false;
       const pt=m.latLngToContainerPoint(at),size=m.getSize();
       return pt.x<=0&&pt.y<=0&&pt.x+canvas.clientWidth>=size.x&&pt.y+canvas.clientHeight>=size.y
     },clear(){canvas.hidden=true},remove(){this.enabled=false;canvas.hidden=true;background.remove();s.refresh()},
     addTo(){this.enabled=true;sync();s.refresh();return this},
     paint(parts,names,margin){
       const size=m.getSize(),w=size.x+margin*2,h=size.y+margin*2,ratio=Math.min(2,devicePixelRatio||1,4096/w,4096/h);
       level=m.getZoom();at=m.containerPointToLatLng([-margin,-margin]);
       canvas.style.width=w+"px";canvas.style.height=h+"px";
       function surface(node){
         node.width=w*ratio;node.height=h*ratio;
         const ctx=node.getContext("2d",{alpha:false});
         ctx.scale(ratio,ratio);return ctx
       }
       const both=m===leaf&&currentView==="preview";
       if(!both&&night.width)night.width=0;
       draw(m,surface(day),w,h,parts,names,at,both?surface(night):null);
       canvas.hidden=false;position();
     }
   };
   m.on("moveend resize",sync);sync();s.refresh();return s.layer;
 }
 function draw(m,c,w,h,parts,names,at,dark,z=m.getZoom()){
   const world=256*2**z,origin=m.project(at,z);
   const X=x=>world*(.5+x/36000000)-origin.x;
   const Y=y=>world*(.5-Math.asinh(Math.tan(y*Math.PI/18000000))/(Math.PI*2))-origin.y;
   c.fillStyle="#f2f1ec";c.fillRect(0,0,w,h);
   // Bound path complexity so dense streets rasterise in small batches.
   const groups=Array.from({length:13},()=>[]),labels=[],used=new Set();
   const counts=new Int32Array(13);
   const end=m.unproject(origin.add([w,h]),z);
   const west=at.lng*1e5,east=end.lng*1e5,north=at.lat*1e5,south=end.lat*1e5;
   for(const rows of parts)for(const [kind,name,p,left,bottom,right,top] of rows){
     if(right<west||left>east||bottom>north||top<south)continue;
     if(kind===5&&z<13||kind===12&&z<16||kind===7&&z<16)continue;
     const x0=X(p[0]),y0=Y(p[1]);
     const group=groups[kind];
     if(!group.length||counts[kind]>1024){
       group.push(new Path2D());counts[kind]=0
     }
     counts[kind]+=p.length;
     let path=group[group.length-1],x=x0,y=y0,best=0,mark;
     path.moveTo(x,y);
     for(let i=2;i<p.length;i+=2){
       const nx=X(p[i]),ny=Y(p[i+1]);path.lineTo(nx,ny);
       if(name&&kind<=6){
         const dx=nx-x,dy=ny-y,len=dx*dx+dy*dy;
         const mx=Math.max(60,Math.min(w-60,(x+nx)/2)),my=Math.max(16,Math.min(h-16,(y+ny)/2));
         const u=Math.max(0,Math.min(1,((mx-x)*dx+(my-y)*dy)/len));
         if(len>best&&x+u*dx>25&&x+u*dx<w-25&&y+u*dy>14&&y+u*dy<h-14){best=len;mark=[kind,name,x+u*dx,y+u*dy,Math.atan(dy/dx)]}
       }
       x=nx;y=ny;
     }
     if(mark&&kind<=z-9&&best>120)labels.push(mark);
   }
   // Reuse exactly the same paths and labels for both palettes during twilight.
   paintPalette(c,false);
   if(dark)paintPalette(dark,true);
   function paintPalette(c,isNight){
   used.clear();
   if(isNight){c.fillStyle="#132135";c.fillRect(0,0,w,h)}
   c.lineCap="round";c.lineJoin="round";
   for(const [k,color] of [[11,"#cfe6cc"],[10,"#acd9ec"],[12,"#dfded9"]]){c.fillStyle=isNight?({11:"#183a39",10:"#081827",12:"#213148"})[k]:color;for(const path of groups[k])c.fill(path)}
   const stroke=(k,color,width)=>{c.lineWidth=width;c.strokeStyle=isNight?(k===9?"#285578":k>=7?"#384961":color==="#dedbd2"?"#182538":k===1?"#b28c63":k===2?"#806d62":k<=4?"#4c6078":"#354962"):color;for(const path of groups[k])c.stroke(path)};
   const f=Math.min(6,Math.max(.55,2**((z-14)*.52)));
   stroke(9,"#a2d4e9",2.5*f);
   c.setLineDash([3,4]);stroke(8,"#c4bfc1",1.3*f);stroke(7,"#cecac1",.85*f);c.setLineDash([]);
   for(let k=6;k>=1;k--)stroke(k,"#dedbd2",([0,6,5,4,3,2.4,1.5][k]*f)+1.3);
   for(let k=6;k>=1;k--)stroke(k,k===1?"#f9d898":k===2?"#fff2ce":"#fff",[0,6,5,4,3,2.4,1.5][k]*f);
   const boxes=[],towns=[];
   c.textAlign="center";c.textBaseline="middle";
   function write(text,x,y,angle,font,color){
     if(x<0||y<0||x>w||y>h||used.has(text))return;
     c.font=font;const width=c.measureText(text).width*.54;
     const dx=Math.abs(Math.cos(angle))*width+22,dy=Math.abs(Math.sin(angle))*width+18;
     if(boxes.some(a=>Math.abs(x-a[0])<a[2]+dx&&Math.abs(y-a[1])<a[3]+dy))return;
     boxes.push([x,y,dx,dy]);used.add(text);c.save();c.translate(x,y);c.rotate(angle);c.lineWidth=3;c.strokeStyle=isNight?"#101d30cf":"#ffffffcf";c.strokeText(text,0,0);c.fillStyle=isNight?"#c3cfdf":color;c.fillText(text,0,0);c.restore();
   }
   if(z<16)for(const [name,x,y,type] of names){
     if(type==="locality"||type==="neighbourhood")continue;
     const px=X(x*1e5),py=Y(y*1e5);
     if(towns.some(([a,b])=>Math.abs(a-px)<240&&Math.abs(b-py)<130))continue;
     write(name,px,py,0,"550 12px system-ui","#758480");
     if(used.has(name))towns.push([px,py])
   }
   for(const [k,name,x,y,a] of labels.sort((a,b)=>a[0]-b[0]))write(name,x,y,a,z>=16?"500 12px system-ui":"500 10px system-ui","#72787a");
 }
 }
 return {loadPicks,watch,layer,minZoom,spread,placeRank,inMel,categoryNames,reader,refresh:m=>active.get(m)?.refresh(),rows:m=>active.get(m)?.rows||[],towns:()=>index?.names||[]};
})();
