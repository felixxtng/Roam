const oldBoard=renderBoard;
let focusDate,wide=false,group="All",mini,markers,base,ideas,chosen,savedOnly=false;
const board=$("board");
board.innerHTML='<section id="studio"></section><details id="tools"><summary>Trip settings, stays & notes</summary>'+board.innerHTML+'</details>';
// Reattach legacy toolbar handlers after moving controls
$("morePlaces").onclick=()=>setView("explore");$("previewTrip").onclick=()=>setView("preview");$("editTrip").onclick=tripSettings;$("addStay").onclick=()=>stayModal();$("customPlace").onclick=customModal;$("addDayItem").onclick=()=>itemModal(focusDate);$("exportTrip").onclick=exportPlan;$("tripNotes").oninput=()=>{state.notes=$("tripNotes").value;save()};
$("studio").innerHTML='<div id="rail"></div><section id="spread"><div id="agenda"></div><div id="atlas"><div id="geo"></div><div id="chips"></div><div id="pop"></div></div></section><div id="shelf"></div>';
const btn=(s,action,cl="")=>'<button class="'+cl+'" data-act="'+action+'">'+s+'</button>';
function turn(n){let ds=days();const next=ds[ds.indexOf(focusDate)+n];if(!next||next===focusDate)return;focusDate=next;chosen=null;renderBoard()}
function drop(el,date){
 el.ondragover=e=>{e.preventDefault();el.style.outline="2px dashed #47a988"};
 el.ondragleave=()=>el.style.outline="";
 el.ondrop=e=>{e.preventDefault();el.style.outline="";let id=e.dataTransfer.getData("text/plain");let item=state.items.find(i=>"item:"+i.id===id);if(item){item.date=date;save();renderBoard()}else if(getPlace(id))addPlaceToDay(id,date)}
}
renderBoard=function(){
 oldBoard();
 let ds=days();if(!ds.includes(focusDate))focusDate=ds[0];
 selectedDay=focusDate;let k=ds.indexOf(focusDate),d=focusDate,night=ds[k-1]||d;
 let stay=state.stays.find(s=>s.start<=night&&s.end>night)||state.stays.find(s=>s.start<=d&&s.end>d);
 base=stay&&Number.isFinite(stay.lat)&&Number.isFinite(stay.lon)?stay:state.dest;
 let items=state.items.filter(i=>i.date===d).sort((a,b)=>(a.time||"99").localeCompare(b.time||"99"));
 let count=Math.min(innerWidth<860?5:9,ds.length), first=Math.max(0,Math.min(k-Math.floor(count/2),ds.length-count));
 $("rail").innerHTML=btn(esc(state.dest.name)+" ⌄","city","city")+'<div id="dial">'+btn("‹","prev")+Array.from({length:count},(_,j)=>{
 let i=first+j,n=i-k,t=getDate(ds[i]);return '<button data-index="'+i+'" style="opacity:'+(Math.max(.68,1-Math.abs(n)*.08))+'" class="'+(!n?'current':'')+'"><small>'+t.toLocaleDateString("en",{weekday:"short"})+'</small>'+t.getDate()+(state.items.some(a=>a.date===ds[i])?'·':'')+'</button>'}).join("")+btn("›","next")+'</div>'+btn(fmt(state.start)+" – "+fmt(state.end),"dates","dates");
 const prev=$("dial").firstElementChild,next=$("dial").lastElementChild;
 prev.disabled=k===0;next.disabled=k===ds.length-1;
 prev.setAttribute("aria-label","Previous day");next.setAttribute("aria-label","Next day");
 $("rail").querySelectorAll("[data-index]").forEach(x=>drop(x,ds[x.dataset.index]));
 $("agenda").innerHTML='<div><strong>Day '+(k+1)+'</strong> '+longDate(d)+'</div>'+btn("⌂  "+esc(stay?.name||"Add a stay")+" ⌄","stay","stay")+'<div id="rows">'+(items.map((i,j)=>'<details draggable="true" data-item="'+i.id+'"><summary>'+ (i.time||String(j+1).padStart(2,"0"))+'　'+esc(i.title)+'</summary>'+renderItem(i)+btn("Edit or move","edit"+i.id)+'</details>').join("")||btn("◎　Explore nearby<br><small>or drop a place here</small>","map","emptyDay"))+'</div>'+btn("＋ Add activity","add","primary")+btn("＋ Note","note");
 $("agenda").querySelector('[data-act=stay]').onclick=()=>stayModal(stay?.id);
 drop($("agenda"),d);
 ideas=allPlaces().filter(p=>p.season!=="winter"||season()==="Winter").sort((a,b)=>dist(base,a)-dist(base,b));
 let list=(savedOnly?state.saved:ideas).filter(p=>!items.some(i=>i.placeId===p.id));
 if(!savedOnly)list.sort((a,b)=>Number(!!b.photo)-Number(!!a.photo)||Streets.placeRank(a)-Streets.placeRank(b))
 $("shelf").innerHTML=btn("For you","ideas",savedOnly?"":"activeTab")+btn("Saved · "+state.saved.length,"saved",savedOnly?"activeTab":"")+'<span>Drag onto a day or tap ＋ </span>'+btn("‹","left")+btn("›","right")+'<div id="strip">'+(list.map(p=>'<article draggable="true" data-place="'+esc(p.id)+'">'+btn((data.find(a=>a.id===p.id)?.photo?'<div style="background-image:url(photos/'+data.find(a=>a.id===p.id).photo+'.jpg)"></div>':'')+'<b>'+esc(p.name)+'</b><small>'+esc(p.cat)+' · '+esc(priceLabel(p))+'</small>',"see"+esc(p.id))+btn("＋","put"+esc(p.id))+'</article>').join("")||btn("Explore places","map"))+'</div>';
 $("studio").querySelectorAll("[draggable=true]").forEach(x=>x.ondragstart=e=>{e.stopPropagation();e.dataTransfer.setData("text/plain",x.dataset.place||"item:"+(x.dataset.item||x.dataset.dragItem))});
 $("atlas").classList.toggle("wide",wide);
 const chipOffset=wide?$("chips").scrollLeft:0;
 $("chips").innerHTML=wide?btn("‹ Day "+(k+1)+" · "+items.length,"back","primary")+["All",...new Set([...Streets.categoryNames.slice(1),...ideas.map(p=>p.cat)]),"Saved"].map(c=>btn(esc(c),"cat"+esc(c),group===c?"primary":"")).join(""):btn("⤢　Open map","map");
 $("chips").scrollLeft=chipOffset;
 if(!mini){
 mini=L.map("geo",{maxZoom:20,minZoom:3,zoomControl:true,scrollWheelZoom:false,dragging:false,attributionControl:true});
 mini.setView([base.lat,base.lon],12);Streets.watch(mini,()=>{if(currentView==="board")pinsDay()});Streets.layer(mini);
 markers=L.layerGroup().addTo(mini);mini.on("click",()=>{if(!wide)expandDay();else{chosen=null;pinsDay()}})
 }
 mini.invalidateSize({animate:false});Streets.refresh(mini);if(!wide){centerGlassMap();mini.dragging.disable();mini.scrollWheelZoom.disable()}else{mini.dragging.enable();mini.scrollWheelZoom.enable()}
 pinsDay()
};
function expandDay(p){morphMap(()=>{wide=true;chosen=p;group="All";renderBoard();mini.setView(p?[p.lat,p.lon]:[base.lat,base.lon],p?Math.max(16,mini.getZoom()):base===state.dest?13:16,{animate:false})})}
function pinGlyph(c){
 const shapes={
 "Cafés":"M3 6h14v7a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 8h2a3 3 0 0 1 0 6h-2M6 2v1m4-1v1m4-1v1",
 "Restaurants":"M3 3v6q3 4 6 0V3M6 3v18M18 21V3q-6 3-5 11h5",
 "Shops":"M4 10v11h16V10M2 10l3-7h14l3 7Q20 14 17 10Q14 14 12 10Q9 14 7 10Q4 14 2 10M10 21v-6h4v6",
 "Desserts":"M6 11a6 6 0 1 1 12 0M5 11h14l-7 11Z",
 "Bars":"M3 3h18l-9 10ZM12 13v8M7 21h10M7 7h10",
 "Nature":"M12 2L5 12h3l-5 6h18l-5-6h3ZM12 18v4",
 "Essentials":"M12 5v14M5 12h14",
 "Culture":"M2 8l10-6 10 6ZM5 11v7M12 11v7M19 11v7M3 21h18"
 };
 return '<svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+(shapes[c]||"M12 22Q-3 6 12 2Q27 6 12 22ZM15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0")+'"/></svg>'
}
function pinsDay(){
 markers.clearLayers();let used=[],z=mini.getZoom(),size=mini.getSize(),places=localPlaces(mini).filter(p=>mini.getBounds().contains([p.lat,p.lon])&&(p.season!=="winter"||season()==="Winter")&&(group==="All"?Streets.placeRank(p)<=z:(group==="Saved"?isSaved(p.id):p.cat===group)));
 const center=mini.getCenter(),pivot={lat:center.lat,lon:center.lng};
 places.sort((a,b)=>Streets.placeRank(a)-Streets.placeRank(b)||dist(pivot,a)-dist(pivot,b));
 let planned=state.items.filter(i=>i.date===focusDate&&Number.isFinite(i.lat)&&Number.isFinite(i.lon));
 let route=[base,...planned].map(p=>[p.lat,p.lon]);if(route.length>1)L.polyline(route,{color:"#156657",dashArray:"5 8",weight:3}).addTo(markers);
 function nearLabel(q,pos){
  const t=mini.latLngToContainerPoint([q.lat,q.lon]);
  return t.x>pos.x&&t.x-pos.x<155&&Math.abs(t.y-pos.y)<25
 }
 const pins=Streets.spread(mini,places);
 const labels=[];
 for(let p of [...(chosen?[chosen]:[]),base,...planned,...pins]){
 let pos=mini.latLngToContainerPoint([p.lat,p.lon]);if(pos.x<0||pos.y<0||pos.x>size.x||pos.y>size.y)continue;
 let main=p===base||p.title||p===chosen;
 if(!main&&z<8)continue;
 const gap=main?35:z>=18?47:76;const crowded=used.some(q=>!q.small&&Math.abs(q.x-pos.x)<gap&&Math.abs(q.y-pos.y)<gap);
 if(labels.some(t=>pos.x>t.x&&pos.x<t.x+185&&Math.abs(t.y-pos.y)<34))continue;
 if(crowded){
   if(!main&&z>=15&&!used.some(q=>Math.abs(q.x-pos.x)<14&&Math.abs(q.y-pos.y)<14)){
     L.circleMarker([p.lat,p.lon],{radius:5,weight:1.6,color:"white",fillColor:"#246d64",fillOpacity:.92}).addTo(markers).bindTooltip(esc(p.name)).on("click",()=>{chosen=p;pinsDay()});
     pos.small=true;used.push(pos);
   }
   continue;
 }
 let label=(main||z>=11)&&pos.x<size.x-152&&!used.some(q=>Math.abs(q.x-pos.x)<162&&Math.abs(q.y-pos.y)<42)&&(main||!pins.some(q=>q!==p&&nearLabel(q,pos)));
 if(label)labels.push(pos);
 used.push(pos);
 let html='<div class="pinDay '+(main?'hot':'')+'">'+(p===base?'⌂':p.title?planned.indexOf(p)+1:pinGlyph(p.cat))+(label?'<span>'+esc(p.name||p.title)+'</span>':'')+'</div>';
 L.marker([p.lat,p.lon],{icon:L.divIcon({className:"anchorDay",html,iconSize:[30,30]}),title:p.name||p.title}).addTo(markers).on("click",()=>{if(p.title)itemModal(focusDate,p.id);else if(p===base)mini.setView([base.lat,base.lon],17);else if(!wide)expandDay(p);else{chosen=p;pinsDay()}})
 }
 const entry=p=>btn(esc(p.name)+"<small>"+esc(p.cat)+" · "+esc(p.z?Math.round(mini.distance(center,[p.lat,p.lon]))+" m":priceLabel(p))+"</small>","see"+esc(p.id));
 let shown=50;
 $("pop").onscroll=()=>{const tray=$("pop");if(wide&&!chosen&&shown<places.length&&tray.scrollLeft+tray.clientWidth+500>tray.scrollWidth){tray.insertAdjacentHTML("beforeend",places.slice(shown,shown+50).map(entry).join(""));shown+=50}};
 $("pop").innerHTML=!wide?"":chosen?'<div class="popupDay">'+btn("×","dismiss")+'<b>'+esc(chosen.name)+'</b><p>'+esc(chosen.tag)+' · '+esc(priceLabel(chosen))+'</p>'+btn(planned.some(i=>i.placeId===chosen.id)?"Added ✓":"＋ Add to day","put"+esc(chosen.id),"primary")+btn(isSaved(chosen.id)?"♥ Saved":"♡ Save","like"+esc(chosen.id))+btn("Details","detail"+esc(chosen.id))+'</div>':places.slice(0,50).map(entry).join("")||'<div class="emptyMap">Zoom in or move to another area</div>';
 if(wide&&!chosen)$("pop").scrollLeft=0;
 $("atlas").dataset.count=places.length;
}
for(const el of [$("pop"),$("chips"),$("categories"),$("strip")]){
 if(!el)continue;
 el.addEventListener("wheel",e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&el.scrollWidth>el.clientWidth){e.preventDefault();el.scrollLeft+=e.deltaY}},{passive:false});
}
$("studio").onclick=e=>{
 let x=e.target.closest("button");if(!x||Date.now()<suppress)return;
 if(x.dataset.index)return turn(+x.dataset.index-days().indexOf(focusDate));
 let a=x.dataset.act;if(!a)return;
 if(a==="next"||a==="prev")return turn(a==="next"?1:-1);
 if(a==="left"||a==="right")return $("strip").scrollBy({left:(a==="left"?-1:1)*$("strip").clientWidth*.8,behavior:"smooth"});
 if(a==="city"){setView("explore");$("destinationSearch").hidden=false;$("searchCity").focus();return}
 if(a==="dates")return tripSettings();
 if(a==="map")return expandDay();
 if(a==="add"||a==="note"){itemModal(focusDate);if(a==="note")$("itemType").value="note";return}
 if(a.startsWith("edit"))return itemModal(focusDate,a.slice(4));
 if(a.startsWith("see")){
   const p=getPlace(a.slice(3));if(!p)return;
   if(!wide)return expandDay(p);
   chosen=p;mini.panTo([p.lat,p.lon]);pinsDay();return;
 }
 if(a.startsWith("like"))return toggleSave(a.slice(4));
 if(a.startsWith("detail"))return showDetail(a.slice(6));
 if(a.startsWith("put")){let id=a.slice(3);chosen=null;if(!state.items.some(i=>i.date===focusDate&&i.placeId===id))return addPlaceToDay(id,focusDate)}
 if(a==="back")return morphMap(()=>{wide=false;chosen=null;group="All";renderBoard()})
 if(a==="dismiss")chosen=null;
 if(a.startsWith("cat")){group=a.slice(3);chosen=null;if(mini.getZoom()<Streets.minZoom(group))mini.setZoom(Streets.minZoom(group),{animate:false})}
 if(a==="saved"||a==="ideas")savedOnly=a==="saved";
 renderBoard()
};
let lastTurn=0,suppress=0,startX;
$("rail").onwheel=e=>{e.preventDefault();if(Date.now()-lastTurn>250){turn(Math.sign(e.deltaY||e.deltaX));lastTurn=Date.now()}};
$("studio").onpointerdown=e=>{if(e.target.closest("#dial button"))e.target.closest("button").setPointerCapture(e.pointerId);startX=e.target.closest("#rail,#agenda")?e.clientX:null};
$("studio").onpointerup=e=>{if(startX!=null&&Math.abs(e.clientX-startX)>50){suppress=Date.now()+300;turn(e.clientX<startX?1:-1)}startX=null};
document.addEventListener("keydown",e=>{if(currentView!=="board"||!$("overlay").hidden)return;if(wide&&e.key==="Escape")$("chips").firstChild.click();else if(!wide&&e.target.tagName==="BUTTON"&&["ArrowLeft","ArrowRight"].includes(e.key))turn(e.key==="ArrowRight"?1:-1)});
setView("board");

const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
function morphMap(change){
 if(!document.startViewTransition||reducedMotion.matches)return change();
 document.startViewTransition(change);
}
(()=>{
 const shelf=$("shelf");
 let delayUntil=performance.now()+1800,held=false,previous=0,offset=0,direction=1,lastStrip;
 function pause(){delayUntil=performance.now()+3200}
 for(const event of ["wheel","touchmove","keydown","click","pointerleave","focusout"])
   shelf.addEventListener(event,pause,{passive:true});
 for(const event of ["pointerdown","dragstart"])shelf.addEventListener(event,()=>{held=true;pause()});
 for(const event of ["pointerup","pointercancel","dragend","blur"])window.addEventListener(event,()=>{held=false;pause()});
 function tick(now){
   requestAnimationFrame(tick);
   const elapsed=Math.min(50,now-previous);previous=now;
   if(currentView!=="board"||wide||savedOnly||held||reducedMotion.matches||!$("overlay").hidden||now<delayUntil)return;
   const strip=$("strip");
   if(!strip||shelf.matches(":focus-visible, :has(:focus-visible)")||(matchMedia("(hover:hover)").matches&&shelf.matches(":hover")))return;
   if(strip!==lastStrip){lastStrip=strip;direction=1;offset=0}
   const end=strip.scrollWidth-strip.clientWidth;
   if(end<=1)return;
   offset+=elapsed*.028;
   if(offset<1)return;
   strip.scrollLeft+=direction*Math.floor(offset);
   offset%=1;
   if(strip.scrollLeft>=end-1||strip.scrollLeft<=0){direction=strip.scrollLeft<=0?1:-1;delayUntil=now+1200}
 }
 requestAnimationFrame(tick);
})();

function centerGlassMap(){
 const panel=$("agenda"), mobile=matchMedia("(max-width:800px)").matches;
 const offset=mobile?[0,panel.offsetHeight/2]:[panel.offsetWidth/2,0];
 const center=mini.unproject(mini.project([base.lat,base.lon],12).subtract(offset),12);
 mini.setView(center,12,{animate:false});
}
new ResizeObserver(()=>{
 if(mini&&!wide&&currentView==="board"){
   mini.invalidateSize({animate:false});
   centerGlassMap();
 }
}).observe($("spread"));

Streets.loadPicks().then(()=>{
 if(currentView==="board"&&!wide&&!$("studio").matches(":focus-within"))renderBoard();
 if(currentView==="explore")renderExplore()
}).catch(()=>console.warn("Tour highlights unavailable"));
