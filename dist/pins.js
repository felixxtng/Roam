"use strict";
function pinGlyph(c){
 const shapes={
 "Events":"M4 5h16v16H4ZM8 3v4m8-4v4M4 10h16M9 15l2 2 4-4",
 "Stays":"M3 19V6M3 16h18v3M3 12h18v4M6 12V9h5v3M13 12V9h5v3",
 "Transport":"M5 16V6q0-3 7-3t7 3v10q0 2-2 2H7q-2 0-2-2ZM5 11h14M8 14h1m6 0h1M8 18l-3 3m11-3 3 3",
 "Winter":"M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3",
 "Coast":"M2 7q3-4 6 0t6 0t7 0M2 12q3-4 6 0t6 0t7 0M2 17q3-4 6 0t6 0t7 0",
 "Adventure":"M2 20 11 4l5 8 2-4 5 12ZM7 12l4-1 3 2",
 "Cafés":"M3 6h14v7a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 8h2a3 3 0 0 1 0 6h-2M6 2v1m4-1v1m4-1v1",
 "Restaurants":"M3 3v6q3 4 6 0V3M6 3v18M18 21V3q-6 3-5 11h5",
 "Shops":"M4 10v11h16V10M2 10l3-7h14l3 7Q20 14 17 10Q14 14 12 10Q9 14 7 10Q4 14 2 10M10 21v-6h4v6",
 "Desserts":"M6 11a6 6 0 1 1 12 0M5 11h14l-7 11Z",
 "Bars":"M3 3h18l-9 10ZM12 13v8M7 21h10M7 7h10",
 "Nature":"M12 2L5 12h3l-5 6h18l-5-6h3ZM12 18v4",
 "Essentials":"M12 5v14M5 12h14",
 "Culture":"M2 8l10-6 10 6ZM5 11v7M12 11v7M19 11v7M3 21h18"
 };
 return '<svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+(shapes[c]||shapes[{"F&B":"Restaurants",Food:"Restaurants",Attractions:"Culture",Sights:"Culture",City:"Culture",Wildlife:"Nature",Activities:"Adventure","Pop-ups":"Events",Stay:"Stays"}[c]]||"M12 22Q-3 6 12 2Q27 6 12 22ZM15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0")+'"/></svg>'
}
// A marker's outer element belongs to the map engine. Only its child animates.
const Pins=(()=>{
 const entries=new Map();
 const groups=[
   ["F&B","#c45821",["Restaurants","Food","Cafés","Desserts","Bars"]],
   ["Attractions","#3162bf",["Sights","Culture","City","Activities","Adventure","Winter"]],
   ["Events","#9145bd",["Pop-ups"]],
   ["Nature","#208258",["Coast","Wildlife"]],
   ["Shops","#bd416a",[]],
   ["Stays","#18524b",["Stay"]],
   ["Transport","#007d92",[]],
   ["Essentials","#57667b",["Other"]]
 ];
 const color=cat=>groups.find(([name,,items])=>cat===name||items.includes(cat))?.[1]||"#405770";
 const matches=(cat,filter)=>cat===filter||(["F&B","Attractions","Events"].includes(filter)&&groups.find(([name])=>name===filter)[2].includes(cat));
 const key=cat=>cat==="All"||cat==="Saved"?"":'<i aria-hidden="true" class="tone" style="--tone:'+color(cat)+'"></i>';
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
   for(const ev of ["resize","zoomend","moveend"])target.on(ev,schedule);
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
   // Let Leaflet start a pan anywhere, even over a crowded marker.
   // A completed drag must not open the place under the pointer.
   button.addEventListener("pointerenter",()=>{
     if(entry.stage==="dot")button.dataset.flip=button.getBoundingClientRect().right+205>innerWidth?"yes":"no"
   });
   let down;
   button.addEventListener("pointerdown",ev=>{down=[ev.clientX,ev.clientY]});
   button.addEventListener("click",ev=>{
     ev.stopPropagation();
     if(ev.detail&&down&&(Math.hypot(ev.clientX-down[0],ev.clientY-down[1])>5||leaf?.dragging?.moved()))return;
     let a=entry.p;
     if(entry.stage==="dot"&&map.getZoom()<18.9){selectedId=a.id;schedule();map.flyTo({center:[a.lon,a.lat],zoom:Math.min(19,map.getZoom()+1.6),duration:720,padding:padding()});return}
     if(entry.peers.length&&a.kind==="route"){
       const all=[a,...entry.peers];
       modal(mh("Itinerary stops")+all.map(t=>"<button class='preview-step' data-route-key='"+esc(t.key)+"'><span class='step-num'>"+t.order+"</span><span>"+esc(t.name)+" · "+esc(fmt(t.date))+"</span></button>").join(""),()=>{
         $("modal").querySelectorAll("[data-route-key]").forEach(b=>b.onclick=()=>{closeModal();entries.get(b.dataset.routeKey)?.p.click()});
       });return;
     }
     a.click();
   });
   button.addEventListener("dblclick",e=>e.stopPropagation());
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
     button.classList.toggle("smallVenue",!!p.compactPin);
     button.classList.toggle("is-home",p.home===true);
     button.classList.toggle("is-saved",!!p.saved);
     const title=p.short||p.name;
     if(caption.textContent!==title){caption.textContent=title;e.width=null}
     const category=p.home?"Stays":p.cat;
     button.style.setProperty("--tone",color(category));
     button.dataset.category=category||"Other";
     if(p.number)face.textContent=p.number;
     else if(e.glyph!==category||!face.firstChild)face.innerHTML=pinGlyph(category);
     e.glyph=category;
     face.classList.toggle("numbered",!!p.number);
     button.removeAttribute("title");button.setAttribute("aria-label",p.name);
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
   if(!mapLoaded||currentView==="board")return;
   const z=zoom(),width=$("map").clientWidth,height=$("map").clientHeight;
   const descending=z<lastZoom;lastZoom=z;
   const places=[],taken=[],dots=[];
   const panel=$("discovery");
   const cover=panel.hidden?null:panel.getBoundingClientRect(),mapBox=$("map").getBoundingClientRect();
   // Read all caption widths before any writes to avoid one layout per marker.
   for(const e of entries.values())if(!e.width)e.width=e.caption.offsetWidth+6;
   for(const e of entries.values()){
     const p=e.p;
     e.peers=[];
     const priority=p.kind==="route"?(focused===p.key?-1000:p.order):p.kind==="city"?-900:p.home?-800:p.id===hovered?-700:p.id===selectedId?-600:p.saved?-500:p.rank;
     const level=p.kind==="place"&&z<13?0:p.kind==="route"?0:p.kind==="city"?3.7:p.home?5.6:p.saved||p.id===hovered||p.id===selectedId?5.9:p.level;
     if(z<level||(p.kind==="city"&&z>=6.8)){
       stage(e,"hidden");continue;
     }
     const {x,y}=project(p);
     if(!Number.isFinite(x+y)||x< -170||x>width+170||y< -50||y>height+50){stage(e,"hidden");continue}
     if(cover&&mapBox.x+x>cover.left-10&&mapBox.x+x<cover.right+10&&mapBox.y+y>cover.top-10&&mapBox.y+y<cover.bottom+10){stage(e,"hidden");continue}
     places.push({x,y,e,priority});
   }
   places.sort((a,b)=>a.priority-b.priority||a.e.p.key.localeCompare(b.e.p.key));
   let n=0;
   for(const pt of places){
     const {e,x,y}=pt,p=e.p,route=p.kind==="route";
     if(p.compactPin&&p.id!==hovered&&p.id!==selectedId){dots.push(pt);continue}
     const separation=route?39:z<15?32:z>=19?56:z>=18?73:z>=16?94:105;
     const near=taken.find(t=>Math.hypot(t.x-x,t.y-y)<separation);
     if(near){
       if(route)near.e.peers.push(p);
       dots.push(pt);continue;
     }
     const isNew=e.stage!=="full";
     pt.delay=descending?0:Math.min(135,n*16);
     if(isNew)n++;
     taken.push(pt);
     e.button.classList.toggle("is-current",p.id===hovered||p.id===selectedId||p.key===focused);
     e.host.style.setProperty("z-index",p.home?"650":p.id===hovered||p.key===focused?"720":"500");
   }
   const small=[];
   for(const pt of dots){
     if(pt.e.p.kind==="route"){stage(pt.e,"hidden");continue;}
     if(taken.some(t=>Math.hypot(t.x-pt.x,t.y-pt.y)<32)||small.some(t=>Math.hypot(t.x-pt.x,t.y-pt.y)<22)){stage(pt.e,"hidden");continue;}
     stage(pt.e,"dot",Math.min(180,small.length*5));pt.e.host.style.zIndex="200";small.push(pt);
   }
   // Measure label text separately so it can never move the geographic anchor.
   const occupied=[...taken,...small].map(({x,y},i)=>{let r=i<taken.length?21:6;return [x-r,y-r,x+r,y+r]});
   const rect=$("map").getBoundingClientRect();
   for(const node of document.querySelectorAll(".map-top,.map-right,.topbar nav,.topright,#tripChip,.discovery,.preview-panel,.reopen")){
     if(node.hidden)continue;
     let r=node.getBoundingClientRect();
     if(r.width>0)occupied.push([r.left-rect.left-4,r.top-rect.top-4,r.right-rect.left+4,r.bottom-rect.top+4]);
   }
   for(const {e,x,y,delay} of taken){
     const p=e.p,b=e.button;
     const count=e.peers.length;
     const extra=count?"+"+count:"";if(b.dataset.extra!==extra)b.dataset.extra=extra;
     let title=count?p.name+" and "+count+" more stops":p.name;
     if(b.getAttribute("aria-label")!==title)b.setAttribute("aria-label",title);
     let side="";
     {
       let w=e.width||(e.width=e.caption.offsetWidth+6);
       for(const dir of [1,-1]){
         const left=dir===1?x+22:x-22-w,right=left+w;
         if(left<4||right>width-4||y<15||y>height-15)continue;
         if(occupied.some(([a,b,c,d])=>left<c&&right>a&&y-15<d&&y+15>b))continue;
         side=dir===1?"right":"left";occupied.push([left,y-15,right,y+15]);break;
       }
     }
     stage(e,side||p.kind==="route"?"full":"dot",delay);
     if(b.dataset.side!==side)b.dataset.side=side;
   }
 }
 function explore(arr){
   if(!mapLoaded||currentView!=="explore")return;
   focused="";
   const list=arr.map(p=>{
     const i=landmarks.indexOf(p.id),rank=p.landmark?0:p.globalVenue&&p.highlight?5:p.brand?(p.z===9?2:10):i<0?20+(Number(String(p.id).replace(/\D/g,"").slice(-3))||0)%60:i;
     return {...p,key:"place-"+p.id,kind:"place",short:shortNames[p.id],saved:isSaved(p.id),rank,
       level:leaf.getZoom()<13?0:p.z?5:arr.length<=3?6.2:i<0?7.1+(rank%6)*.35:i<7?6.35+i*.12:7.25+(i-7)*.175, click:()=>showDetail(p.id)};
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
   sync(points.map((p,i)=>({...p,key:"stop-"+i,order:i+1,name:p.title,kind:"route",cat:p.cat||getPlace(p.placeId)?.cat,home:p.type==="stay",number:p.type==="stay"?"":String(p.num||i+1),short:p.title.split(" · ")[0],click:()=>focusPoint(p)})));
 }
 function select(p){
   if(!p){focused="";schedule();return}
   const e=[...entries.values()].find(({p:a})=>a.kind==="route"&&a.role===p.role&&a.name===p.title&&a.date===p.date&&a.lon===p.lon&&a.lat===p.lat);
   focused=e?.p.key||"";schedule();
 }
 return {explore,preview,schedule,select,color,key,matches};
})();
