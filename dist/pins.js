"use strict";
// A marker's outer element belongs to the map engine. Only its child animates.
const Pins=(()=>{
 const entries=new Map();
 const icons={Nature:"trees",Winter:"snowflake",Wildlife:"paw-print",Culture:"landmark",Food:"utensils",Restaurants:"utensils","Cafés":"utensils",Bars:"utensils",Desserts:"utensils",Coast:"waves",Adventure:"mountain",City:"building-2",Stay:"bed-double"};
 const shortNames={penguin:"Penguin Parade",lake:"Lake Mountain",steps:"1000 Steps",puffing:"Puffing Billy",ngv:"NGV",garden:"Botanic Gardens",healesville:"Healesville",library:"State Library",market:"Queen Victoria Market"};
 const landmarks=["buller","penguin","road","daylesford","wilsons","lake","federation","puffing","healesville","st-kilda","yarra","brighton","market","museum","garden","ngv","library","steps"];
 let frame=0, watched=null, hovered="",focused="", lastZoom=0;
 const zoom=()=>map.getZoom()+(fallback?0:1);
 function project(p){
   return fallback?leaf.latLngToContainerPoint([p.lat,p.lon]):map.project([p.lon,p.lat]);
 }
 function schedule(){
   if(!frame)frame=requestAnimationFrame(layout);
 }
 function watch(){
   const target=fallback?leaf:map;
   if(watched===target)return;
   watched=target;
   for(const ev of ["move","zoom","resize","rotate","pitch","zoomend","moveend"])target.on(ev,schedule);
   window.addEventListener("resize",schedule);
   const list=$("activityList");
   const highlight=e=>{
     const id=e.target.closest("[data-place]")?.dataset.place||"";
     if(hovered!==id){hovered=id;schedule()}
   };
   list.addEventListener("pointerover",highlight);
   list.addEventListener("focusin",highlight);
   for(const event of ["pointerleave","focusout"])list.addEventListener(event,()=>{hovered="";schedule()});
 }
 function create(p){
   const button=document.createElement("button");
   button.type="button";button.className="geo-pin";button.tabIndex=-1;button.dataset.stage="hidden";button.setAttribute("aria-hidden","true");
   const face=document.createElement("span"),caption=document.createElement("span");
   face.className="geo-face";caption.className="geo-caption";
   button.append(face,caption);
   let m;
   if(fallback){
     const icon=L.divIcon({className:"geo-anchor",html:button,iconSize:[36,36],iconAnchor:[18,18]});
     m=L.marker([p.lat,p.lon],{icon,keyboard:false,interactive:false,riseOnHover:false}).addTo(leaf);
   }else{
     const host=document.createElement("div");host.className="geo-anchor";host.append(button);
     m=new maplibregl.Marker({element:host,anchor:"center",subpixelPositioning:true,rotationAlignment:"viewport",pitchAlignment:"viewport"}).setLngLat([p.lon,p.lat]).addTo(map);
   }
   let entry={p,m,button,face,caption,host:m.getElement(),stage:"hidden",peers:[]};
   button.addEventListener("click",ev=>{
     ev.stopPropagation();let a=entry.p;
     if(entry.stage==="dot"){selectedId=a.id;schedule();map.flyTo({center:[a.lon,a.lat],zoom:Math.min(19,map.getZoom()+1.6),duration:720,padding:padding()});return}
     if(entry.peers.length&&a.kind==="route"){
       const all=[a,...entry.peers];
       modal(mh("Itinerary stops")+all.map(t=>"<button class='preview-step' data-route-key='"+esc(t.key)+"'><span class='step-num'>"+t.order+"</span><span>"+esc(t.name)+" · "+esc(fmt(t.date))+"</span></button>").join(""),()=>{
         $("modal").querySelectorAll("[data-route-key]").forEach(b=>b.onclick=()=>{closeModal();entries.get(b.dataset.routeKey)?.p.click()});
       });return;
     }
     a.click();
   });
   for(const name of ["dblclick","mousedown","pointerdown"])button.addEventListener(name,e=>e.stopPropagation());
   return entry;
 }
 function sync(points){
   watch();
   let keep=new Set();
   for(const p of points){
     if(!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180)continue;
     keep.add(p.key);
     let e=entries.get(p.key);
     if(!e){e=create(p);entries.set(p.key,e)}
     if(e.p.lat!==p.lat||e.p.lon!==p.lon){
       if(fallback)e.m.setLatLng([p.lat,p.lon]);else e.m.setLngLat([p.lon,p.lat]);
     }
     e.p=p;
     let {button,caption,face}=e;
     button.dataset.key=p.key;
     button.dataset.kind=p.kind;
     button.classList.toggle("is-home",p.home===true);
     button.classList.toggle("is-saved",!!p.saved);
     caption.textContent=p.short||p.name;e.width=null;
     const glyph=p.home?"bed-double":icons[p.cat]||"map-pin";
     face.style.setProperty("--glyph",'url("vendor/icons/'+glyph+'.svg")');
     face.textContent=p.number||"";
     face.classList.toggle("numbered",!!p.number);
     button.title=p.name;button.setAttribute("aria-label",p.name);
   }
   for(const [key,e] of entries)if(!keep.has(key)){e.m.remove();entries.delete(key)}
   schedule();
 }
 function stage(e,next,delay=0){
   if(e.stage===next)return;
   const b=e.button;
   b.style.setProperty("--delay",delay+"ms");
   e.stage=next;b.dataset.stage=next;
   const interactive=next==="full"||next==="dot";
   b.tabIndex=interactive?0:-1;
   b.setAttribute("aria-hidden",String(!interactive));
 }
 function layout(){
   frame=0;
   if(!mapLoaded||currentView==="board"||globeMode)return;
   const z=zoom(),width=$("map").clientWidth,height=$("map").clientHeight;
   const descending=z<lastZoom;lastZoom=z;
   const places=[],taken=[],dots=[];
   for(const e of entries.values()){
     const p=e.p;
     e.peers=[];
     const priority=p.kind==="route"?(focused===p.key?-1000:p.order):p.kind==="city"?-900:p.home?-800:p.id===hovered?-700:p.id===selectedId?-600:p.saved?-500:p.rank;
     const level=p.kind==="route"?0:p.kind==="city"?3.7:p.home?5.6:p.saved||p.id===hovered||p.id===selectedId?5.9:p.level;
     if(z<level||(p.kind==="city"&&z>=6.8)){
       stage(e,"hidden");continue;
     }
     const {x,y}=project(p);
     if(!Number.isFinite(x+y)||x< -170||x>width+170||y< -50||y>height+50){stage(e,"hidden");continue}
     places.push({x,y,e,priority});
   }
   places.sort((a,b)=>a.priority-b.priority||a.e.p.key.localeCompare(b.e.p.key));
   let n=0;
   for(const pt of places){
     const {e,x,y}=pt,p=e.p,route=p.kind==="route";
     const separation=route||z>=18?46:z>=16?85:105;
     const near=taken.find(t=>Math.hypot(t.x-x,t.y-y)<separation);
     if(near){
       if(route)near.e.peers.push(p);
       dots.push(pt);continue;
     }
     const isNew=e.stage!=="full";
     stage(e,"full",descending?0:Math.min(150,n*27));
     if(isNew)n++;
     taken.push(pt);
     e.button.classList.toggle("is-current",p.id===hovered||p.id===selectedId||p.key===focused);
     e.host.style.setProperty("z-index",p.home?"650":p.id===hovered||p.key===focused?"720":"500");
   }
   const small=[];
   for(const pt of dots){
     if(pt.e.p.kind==="route"){stage(pt.e,"hidden");continue;}
     if(taken.some(t=>Math.hypot(t.x-pt.x,t.y-pt.y)<29)||small.some(t=>Math.hypot(t.x-pt.x,t.y-pt.y)<16)){stage(pt.e,"hidden");continue;}
     stage(pt.e,"dot");pt.e.host.style.zIndex="200";small.push(pt);
   }
   // Measure label text separately so it can never move the geographic anchor.
   const occupied=[...taken,...small].map(({x,y,e})=>{let r=e.stage==="full"?21:6;return [x-r,y-r,x+r,y+r]});
   const rect=$("map").getBoundingClientRect();
   for(const node of document.querySelectorAll(".map-top,.map-right,.map-legend,.discovery,.preview-panel,.reopen")){
     if(node.hidden)continue;
     let r=node.getBoundingClientRect();
     if(r.width>0)occupied.push([r.left-rect.left-4,r.top-rect.top-4,r.right-rect.left+4,r.bottom-rect.top+4]);
   }
   for(const {e,x,y} of taken){
     const p=e.p,b=e.button;
     const count=e.peers.length;
     const extra=count?"+"+count:"";if(b.dataset.extra!==extra)b.dataset.extra=extra;
     let title=count?p.name+" and "+count+" more stops":p.name;
     if(b.title!==title){b.setAttribute("aria-label",title);b.title=title;}
     let side="";
     const labelAt=p.kind==="city"?0:p.home?7.5:p.kind==="route"?6:p.rank<6?7.45:p.rank<12?9.1:11;
     if(z>=labelAt||p.id===hovered||p.key===focused){
       let w=e.width||(e.width=e.caption.offsetWidth+6);
       for(const dir of [1,-1]){
         const left=dir===1?x+22:x-22-w,right=left+w;
         if(left<4||right>width-4||y<15||y>height-15)continue;
         if(occupied.some(([a,b,c,d])=>left<c&&right>a&&y-15<d&&y+15>b))continue;
         side=dir===1?"right":"left";occupied.push([left,y-15,right,y+15]);break;
       }
     }
     if(b.dataset.side!==side)b.dataset.side=side;
   }
 }
 function explore(arr){
   if(!mapLoaded||currentView!=="explore")return;
   focused="";
   const list=arr.map(p=>{
     const i=landmarks.indexOf(p.id),rank=i<0?20+(Number(String(p.id).replace(/\D/g,"").slice(-3))||0)%60:i;
     return {...p,key:"place-"+p.id,kind:"place",short:shortNames[p.id],saved:isSaved(p.id),rank,
       level:p.z?5:arr.length<=3?6.2:i<0?7.1+(rank%6)*.35:i<7?6.35+i*.12:7.25+(i-7)*.175, click:()=>showDetail(p.id)};
   });
   list.push({...state.dest,key:"destination",kind:"city",click:flyDestination});
   for(const s of state.stays){
     if(s.lat==null||s.lon==null||dist(s,state.dest)>=600)continue;
     list.push({...s,key:"stay-"+s.id,kind:"stay",home:true,short:s.name.split(" · ")[0],click:()=>{
       const content="<b>"+esc(s.name)+"</b><br>"+fmt(s.start)+" – "+fmt(s.end);
       if(fallback)L.popup().setLatLng([s.lat,s.lon]).setContent(content).openOn(leaf);
       else new maplibregl.Popup({offset:20}).setLngLat([s.lon,s.lat]).setHTML(content).addTo(map)
     }});
   }
   sync(list);
 }
 function preview(points){
   focused="";
   sync(points.map((p,i)=>({...p,key:"stop-"+i,order:i+1,name:p.title,kind:"route",home:p.type==="stay",number:p.type==="stay"?"":String(i+1),short:p.title.split(" · ")[0],click:()=>focusPoint(p)})));
 }
 function select(p){
   if(!p){focused="";schedule();return}
   const e=[...entries.values()].find(({p:a})=>a.kind==="route"&&a.name===p.title&&a.date===p.date&&a.lon===p.lon&&a.lat===p.lat);
   focused=e?.p.key||"";schedule();
 }
 return {explore,preview,schedule,select};
})();
