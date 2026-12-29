"use strict";
// Files are regenerated from the dated Geofabrik Victoria extract. Only the
// active viewport is kept in memory. No location query leaves the browser.
const Streets=(()=>{
 const categoryNames=["All","Sights","Restaurants","Cafés","Bars","Desserts","Shops","Nature","Culture","Activities","Stays","Transport","Essentials","Other"];
 const reader=async (name,signal)=>{
   const response=await fetch("mel/"+name,{cache:"no-store",signal});
   if(!response.ok)throw Error("Missing "+name);
   if(name.endsWith(".json"))return response.json();
   return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();
 };
 const inMel=(lon,lat)=>lon>144.45&&lon<145.58&&lat>-38.32&&lat<-37.48;
 const normal=s=>s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g,"");
 const placeRank=p=>p.z||(["Sights","Culture","City","Nature","Wildlife","Adventure","Coast","Winter"].includes(p.cat)?9:15);
 function decode(list,bounds,z){
   const result=[],seen=new Map();
   for(const [key,x,y,title,cat,type,min,addr,food,hours,site] of list){
     if(!bounds.contains([y/1e5,x/1e5]))continue;
     let label=type.replaceAll("_"," ").replace(/^./,s=>s.toUpperCase());
     const name=title||label,lat=y/1e5,lon=x/1e5;
     const norm=normal(name)||name,near=seen.get(norm)||[];
     if(near.some(p=>Math.hypot(p.x-x,p.y-y)<(title?32:3)))continue;
     near.push({x,y});seen.set(norm,near);
     const id="osm-"+key;
     const source="https://www.openstreetmap.org/"+(key[0]==="n"?"node/":"way/")+key.slice(1);
     result.push({id,name,lat,lon,z:min,cat,price:null,season:"all",currency:"AUD",
       tag:[label,addr||food.split(";").join(" · ").replaceAll("_"," ")].filter(Boolean).join(" · "),
       desc:[addr,food.replaceAll("_"," ").replaceAll("; ",", "),hours&&"Listed hours — "+hours,"OpenStreetMap · "+index.date+" extract. Check details before visiting."].filter(Boolean).join(" · "),
       url:/^https?:\/\//i.test(site)?site:source,source});
   }
   return result;
 }
 function minZoom(category){
   if(["Restaurants","Bars","Cafés","Desserts","Activities","Stays","Shops"].includes(category))return 16;
   if(["Essentials","Other","Transport"].includes(category))return 17;
   return category==="All"||category==="Saved"?0:13;
 }
 function spread(m,places){
   // Pick one marker per small screen cell. Keep every match in the tray.
   if(places.length<200)return places;
   const used=new Set(),size=m.getZoom()>=18?18:m.getZoom()>=16?48:84;
   return places.filter(p=>{
     const point=m.latLngToContainerPoint([p.lat,p.lon]);
     const key=Math.floor(point.x/size)+":"+Math.floor(point.y/size);
     if(used.has(key))return false;
     used.add(key);return true
   });
 }
 let index;
 async function loadPicks(){
   const meta=await reader("index.json");
   index=meta;
   const rows=decode(await reader("highlights.bin"),{contains:()=>true},12);
   for(const p of rows){
     if(data.some(q=>normal(q.name)===normal(p.name)&&dist(p,q)<.8))continue;
     data.push({...p,z:10,highlight:true})
   }
 }
 const active=new WeakMap();
 function watch(m,update){
   const s={timer:0,active:null,stamp:0,rows:[],layer:null};
   active.set(m,s);
   const refresh=()=>{
     clearTimeout(s.timer);s.active?.abort();const stamp=++s.stamp;
     s.timer=setTimeout(async()=>{
       if(!m.getContainer().offsetWidth||!m.getSize().x)return;
       const bounds=m.getBounds(),center=m.getCenter(),z=m.getZoom();
       const ac=new AbortController();s.active=ac;
       try{
         index=await reader("index.json",ac.signal);
         const files=new Set(index.files),keys=[];
         const inside=inMel(center.lng,center.lat)&&z>=11;
         const useStreet=inside&&s.layer?.enabled&&inMel(bounds.getWest(),bounds.getNorth())&&inMel(bounds.getEast(),bounds.getSouth());
         if(useStreet)keys.push("sea");
         if(inside){
           for(let x=Math.floor(bounds.getWest()*10);x<=Math.floor(bounds.getEast()*10);x++)
             for(let y=Math.floor(bounds.getSouth()*10);y<=Math.floor(bounds.getNorth()*10);y++){
               const tile=x+"_"+y;
               if(useStreet&&files.has("b"+tile))keys.push("b"+tile);
               if(z>=13&&files.has("p"+tile))keys.push("p"+tile);
               if(useStreet&&z>=12&&files.has("r"+tile))keys.push("r"+tile);
               if(useStreet&&z>=15&&files.has("d"+tile))keys.push("d"+tile);
             }
         }
         const parts=await Promise.all(keys.map(async key=>[key,await reader(key+".bin",ac.signal)]));
         if(stamp!==s.stamp||!m.getContainer().offsetWidth)return;
         const rows=[],geometry=[];
         for(const [key,values] of parts){
           if(key.startsWith("p"))rows.push(...decode(values,bounds,z));
           else geometry.push(values);
         }
         if(useStreet)s.layer.paint(geometry,index.names);else if(s.layer)s.layer.clear();
         s.rows=rows;
         update(rows);
       }catch(e){if(e.name!=="AbortError"){console.warn(e);toast("Map files unavailable. Move the map to retry.")}}
     },500);
   };
   s.refresh=refresh;
   m.on("movestart",()=>{clearTimeout(s.timer);s.active?.abort();s.stamp++});
   m.on("moveend resize",refresh);refresh();
 }
 function layer(m){
   const s=active.get(m);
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
     if(!local&&(!inMel(m.getCenter().lng,m.getCenter().lat)||m.getZoom()<11))canvas.hidden=true;
   };
   s.layer={enabled:true,clear(){canvas.hidden=true},remove(){this.enabled=false;canvas.hidden=true;background.remove();s.refresh()},
     addTo(){this.enabled=true;sync();s.refresh();return this},
     paint(parts,names){
       const size=m.getSize(),w=size.x,h=size.y,ratio=Math.min(2,devicePixelRatio||1);
       level=m.getZoom();at=m.containerPointToLatLng([0,0]);
       canvas.width=w*ratio;canvas.height=h*ratio;canvas.style.width=w+"px";canvas.style.height=h+"px";
       const ctx=canvas.getContext("2d");ctx.scale(ratio,ratio);
       draw(m,ctx,w,h,parts,names);
       canvas.hidden=false;position();
     }
   };
   m.on("moveend resize",sync);sync();s.refresh();return s.layer;
 }
 function draw(m,c,w,h,parts,names){
   const z=m.getZoom(),world=256*2**z,origin=m.project(m.containerPointToLatLng([0,0]),z);
   const X=x=>world*(.5+x/36000000)-origin.x;
   const Y=y=>world*(.5-Math.asinh(Math.tan(y*Math.PI/18000000))/(Math.PI*2))-origin.y;
   c.fillStyle="#f2f1ec";c.fillRect(0,0,w,h);
   const groups=Array.from({length:13},()=>new Path2D()),labels=[],used=new Set();
   for(const rows of parts)for(const [kind,name,p] of rows){
     if(kind===5&&z<13||kind===12&&z<16||kind===7&&z<16)continue;
     const x0=X(p[0]),y0=Y(p[1]);
     if(kind>=10&&(x0<0||x0>w||y0<0||y0>h)){
       let west=true,east=true,north=true,south=true;
       for(let i=0;i<p.length;i+=2){
         const xx=X(p[i]),yy=Y(p[i+1]);
         west=west&&xx<0;east=east&&xx>w;north=north&&yy<0;south=south&&yy>h;
         if(!west&&!east&&!north&&!south)break;
       }
       if(west||east||north||south)continue;
     }
     if((x0< -400||x0>w+400||y0< -400||y0>h+400)){
       let outside=true;
       for(let i=2;i<p.length;i+=2){const x=X(p[i]),y=Y(p[i+1]);if(x>=-400&&x<=w+400&&y>=-400&&y<=h+400){outside=false;break}}
       if(outside&&kind<9)continue;
     }
     let path=groups[kind],x=x0,y=y0,best=0,mark;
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
   for(const [k,color] of [[11,"#cfe6cc"],[10,"#acd9ec"],[12,"#dfded9"]]){c.fillStyle=color;c.fill(groups[k])}
   const stroke=(k,color,width)=>{c.lineWidth=width;c.strokeStyle=color;c.stroke(groups[k])};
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
