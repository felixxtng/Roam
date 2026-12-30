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
   if(["F&B","Restaurants","Bars","Cafés","Desserts","Activities","Stays","Shops"].includes(category))return 16;
   if(["Essentials","Other","Transport"].includes(category))return 17;
   return category==="All"||category==="Saved"?0:13;
 }
 function spread(m,places){
   // Pick one marker per small screen cell. Keep every match in the tray.
   if(m.getZoom()>=13&&places.length<140)return places;
   if(m.getZoom()<13){
     const z=m.getZoom(),size=m.getSize(),bins=new Map(),out=[],occupied=[];
     const radius=z<8?34:z<10?49:z<11?68:73;
     for(const p of places){
       const pt=m.latLngToContainerPoint([p.lat,p.lon]);
       if(pt.x<16||pt.y<16||pt.x>size.x-16||pt.y>size.y-16)continue;
       const group=Pins.color(p.cat);
       if(!bins.has(group))bins.set(group,[]);
       bins.get(group).push({p,pt,rank:isSaved(p.id)||p.id===selectedId?-1:p.photo?0:p.highlight?1:p.regional?3:2})
     }
     const queues=[...bins.values()].map(list=>list.sort((a,b)=>a.rank-b.rank||(a.p.prominence||0)-(b.p.prominence||0))).sort((a,b)=>a[0].rank-b[0].rank);
     const cap=z<11?20:z<12?23:Math.max(18,Math.min(30,Math.round(size.x*size.y/43000)));
     for(let added=true;added&&out.length<cap;){
       added=false;
       for(const q of queues){
         if(out.length>=cap)break;
         while(q.length){
           const {p,pt}=q.shift();
           if(occupied.some(t=>t.distanceTo(pt)<radius))continue;
           occupied.push(pt);out.push(p);added=true;break
         }
       }
     }
     return out
   }
   const used=new Set(),size=m.getZoom()>=19?25:m.getZoom()>=18?39:m.getZoom()>=16?53:84;
   return places.filter(p=>{
     if(isSaved(p.id)||p.id===selectedId)return true;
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
   const [,values]=await Promise.all([metadata(),reader("highlights.bin")]);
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
           const rendered=padded.toBBoxString()+"|"+z+"|"+m.getSize().x+"|"+m.getSize().y;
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
   const canvas=L.DomUtil.create("canvas","localMap leaflet-zoom-animated",m.getPane("tilePane"));
   canvas.style.cssText="position:absolute;pointer-events:none;z-index:230";
   let at,level;
   function position(){
     if(!at)return;
     const scale=m.getZoomScale(m.getZoom(),level);
     L.DomUtil.setTransform(canvas,m.latLngToLayerPoint(at),scale);
   }
   m.on("zoomanim",e=>{if(at)L.DomUtil.setTransform(canvas,m._latLngToNewLayerPoint(at,e.zoom,e.center),m.getZoomScale(e.zoom,level))});
   m.on("zoom moveend",()=>{position();if(m.getZoom()<11)canvas.hidden=true});
   // Outside the detailed Melbourne extract, use standard public PNG map files.
   const background=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{className:"contextMap",maxZoom:20,maxNativeZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="credits.html">Sources</a>'});
   const sync=()=>{
     const b=m.getBounds();
     const local=m.getZoom()>=11&&inMel(b.getWest(),b.getNorth())&&inMel(b.getEast(),b.getSouth());
     if(!local&&s.layer.enabled&&!m.hasLayer(background))background.addTo(m);
     if(local&&m.hasLayer(background))background.remove();
     if(!local)canvas.hidden=true;
   };
   s.layer={enabled:true,visible:()=>!canvas.hidden&&!!at,
     coversView(){
       if(!at||canvas.hidden||level!==m.getZoom())return false;
       const pt=m.latLngToContainerPoint(at),size=m.getSize();
       return pt.x<=0&&pt.y<=0&&pt.x+canvas.clientWidth>=size.x&&pt.y+canvas.clientHeight>=size.y
     },clear(){canvas.hidden=true},remove(){this.enabled=false;canvas.hidden=true;background.remove();s.refresh()},
     addTo(){this.enabled=true;sync();s.refresh();return this},
     paint(parts,names,margin){
       const size=m.getSize(),w=size.x+margin*2,h=size.y+margin*2,ratio=Math.min(2,devicePixelRatio||1,4096/w,4096/h);
       level=m.getZoom();at=m.containerPointToLatLng([-margin,-margin]);
       canvas.width=w*ratio;canvas.height=h*ratio;canvas.style.width=w+"px";canvas.style.height=h+"px";
       const ctx=canvas.getContext("2d",{alpha:false,willReadFrequently:true});ctx.scale(ratio,ratio);
       draw(m,ctx,w,h,parts,names,at);
       canvas.hidden=false;position();
     }
   };
   m.on("moveend resize",sync);sync();s.refresh();return s.layer;
 }
 function draw(m,c,w,h,parts,names,at){
   const z=m.getZoom(),world=256*2**z,origin=m.project(at,z);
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
   c.lineCap="round";c.lineJoin="round";
   for(const [k,color] of [[11,"#cfe6cc"],[10,"#acd9ec"],[12,"#dfded9"]]){c.fillStyle=color;for(const path of groups[k])c.fill(path)}
   const stroke=(k,color,width)=>{c.lineWidth=width;c.strokeStyle=color;for(const path of groups[k])c.stroke(path)};
   const f=Math.min(6,Math.max(.55,2**((z-14)*.52)));
   stroke(9,"#a2d4e9",2.5*f);
   c.setLineDash([3,4]);stroke(8,"#c4bfc1",1.3*f);stroke(7,"#cecac1",.85*f);c.setLineDash([]);
   for(let k=6;k>=1;k--)stroke(k,"#dedbd2",([0,6,5,4,3,2.4,1.5][k]*f)+1.3);
   for(let k=6;k>=1;k--)stroke(k,k===1?"#f9d898":k===2?"#fff2ce":"#fff",[0,6,5,4,3,2.4,1.5][k]*f);
   const boxes=[];
   c.textAlign="center";c.textBaseline="middle";
   function write(text,x,y,angle,font,color){
     if(x<0||y<0||x>w||y>h||used.has(text))return;
     c.font=font;const width=c.measureText(text).width*.54;
     const dx=Math.abs(Math.cos(angle))*width+10,dy=Math.abs(Math.sin(angle))*width+10;
     if(boxes.some(a=>Math.abs(x-a[0])<a[2]+dx&&Math.abs(y-a[1])<a[3]+dy))return;
     boxes.push([x,y,dx,dy]);used.add(text);c.save();c.translate(x,y);c.rotate(angle);c.lineWidth=3;c.strokeStyle="#ffffffcf";c.strokeText(text,0,0);c.fillStyle=color;c.fillText(text,0,0);c.restore();
   }
   if(z<16)for(const [name,x,y,type] of names)if(type!=="locality"&&type!=="neighbourhood")write(name,X(x*1e5),Y(y*1e5),0,"600 14px system-ui","#556565");
   for(const [k,name,x,y,a] of labels.sort((a,b)=>a[0]-b[0]))write(name,x,y,a,z>=16?"500 12px system-ui":"500 10px system-ui","#72787a");
 }
 return {loadPicks,watch,layer,minZoom,spread,placeRank,inMel,categoryNames,reader,refresh:m=>active.get(m)?.refresh(),rows:m=>active.get(m)?.rows||[],towns:()=>index?.names||[]};
})();
