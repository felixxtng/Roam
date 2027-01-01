function grip(id){return '<button type="button" class="grip" aria-label="Reorder stop" title="Drag or use ↑ ↓" data-grip="'+esc(id)+'"><svg viewBox="0 0 16 24" width="16" height="24" fill="currentColor">'+[5,12,19].map(y=>'<circle cx="5" cy="'+y+'" r="1.6"/><circle cx="11" cy="'+y+'" r="1.6"/>').join("")+'</svg></button>'}
const oldBoard=renderBoard;
let focusDate,wide=false,group="All",mini,markers,base,ideas,chosen,savedOnly=false;
const board=$("board");
board.innerHTML='<section id="studio"></section><div id="tools" hidden>'+board.innerHTML+'</div>';
// Reattach legacy toolbar handlers after moving controls
$("morePlaces").onclick=()=>setView("explore");$("previewTrip").onclick=()=>setView("preview");$("editTrip").onclick=tripSettings;$("addStay").onclick=()=>stayModal();$("customPlace").onclick=customModal;$("addDayItem").onclick=()=>itemModal(focusDate);$("exportTrip").onclick=exportPlan;$("tripNotes").oninput=()=>{state.notes=$("tripNotes").value;save()};
$("studio").innerHTML='<div id="rail"><div id="dial"></div></div><section id="spread"><div id="agenda"></div><div id="atlas"><div id="geo"></div><div id="chips"></div><button class="mapPreview" data-act="watch">Preview ↗</button><div id="stopBubble"></div><div id="pop"></div></div></section><div id="shelf"></div>';
const btn=(s,action,cl="")=>'<button class="'+cl+'" data-act="'+action+'">'+s+'</button>';
let detailed=true,openDay;
const openVisits=new Set();
$("agenda").addEventListener("toggle",e=>{
 const el=e.target;
 if(!el.isConnected||!el.matches(".visit,.dayOptions"))return;
 const id=el.dataset.stop||"options";
 if(el.open)openVisits.add(id);else openVisits.delete(id);
},true);
const locationHints=new Map();
async function locateVisit(detail){
 const node=detail.querySelector(".visitAddress");
 if(!node||!detail.open)return;
 const p=state.items.find(i=>i.id===detail.dataset.stop);
 if(!mapped(p)||!Streets.inMel(p.lon,p.lat))return;
 const key=[p.placeId,p.lat,p.lon].join("/");
 if(!locationHints.has(key)){
   const x=p.lon*1e5,y=p.lat*1e5;
   const file="p"+Math.floor(p.lon*10)+"_"+Math.floor(p.lat*10)+".bin";
   const records=await Streets.reader(file).catch(()=>[]);
   const exact=records.find(r=>"osm-"+r[0]===p.placeId)?.[7];
   let best=170,near="";
   for(const [,a,b,,,,,addr] of records){
     if(!addr||!/[a-z]/i.test(addr))continue;
     const metres=1.112*Math.hypot((a-x)*Math.cos(deg(p.lat)),b-y);
     if(metres<best){best=metres;near=addr}
   }
   if(exact||near)locationHints.set(key,exact||"Near "+near)
 }
 if(locationHints.has(key))node.textContent=locationHints.get(key)
}
$("agenda").addEventListener("toggle",e=>{
 if(e.target.matches(".visit[open]"))locateVisit(e.target)
},true);
function visitLocation(p){
 if(p.address)return '<span>'+esc(p.address)+'</span>';
 if(!mapped(p))return "";
 return '<span class="visitAddress">'+p.lat.toFixed(5)+', '+p.lon.toFixed(5)+'</span>'
}
function dayEditor(){
 const rows=dayPlan(),d=focusDate;
 const opts=[["","Tonight’s stay"],["last","Last activity"],...(isMel()?[["airport","Melbourne Airport"]]:[]),...state.stays.map(s=>[s.id,s.name])];
 const start=rows.find(p=>p.role==="Start")||{role:"Start",title:"Choose a stay",when:state.depart?.[d]||"09:00"};
 const end=rows.find(p=>p.role==="End")||{role:"End",title:state.finish?.[d]==="last"?"Last activity":state.stays.find(s=>s.start<=d&&s.end>d)?.name||"Choose destination",when:rows.at(-1)?clock(rows.at(-1).finish):"—"};
 const depart='<label>Departure time<input '+clockAttributes+' data-setting="depart" value="'+(state.depart?.[d]||"09:00")+'"></label>'+btn(state.stays.some(s=>s.id===start.id)?"Edit stay":"Add stay","stay");
 const finish='<label>Finish at<select data-setting="finish">'+opts.map(([v,n])=>'<option value="'+esc(v)+'" '+((state.finish?.[d]||"")===v?'selected':'')+'>'+esc(n)+'</option>').join("")+'</select></label>';
 const wrapper=$("rows");
 const summary=p=>'<span class="stopBadge">'+(p.role||p.num)+'</span><span class="stopName">'+esc(p.title)+(p.travel?'<small class="legTime">'+esc(timeText(p.travel))+" · "+esc(modeName[p.mode])+"</small>":"")+'</span><time>'+p.when+(p.clash?' ⚠':'')+'</time>';
 const endpoint=(p,editor)=>'<details class="dayOptions" data-stop="'+p.role+'" '+(openVisits.has(p.role)?"open":"")+'><summary class="stopLine edge">'+summary(p)+'</summary><div class="visitForm">'+editor+'</div></details>';
 wrapper.innerHTML=endpoint(start,depart)+rows.filter(p=>!p.role).map(p=>
 '<div class="stepShell" data-order="'+esc(p.id)+'">'+grip(p.id)+'<details class="visit" data-stop="'+esc(p.id)+'" '+(openVisits.has(p.id)?'open':'')+'><summary class="stopLine">'+summary(p)+'</summary><div class="visitForm">'+btn("Edit","edit"+p.id)+'<div class="visitFacts">'+visitLocation(p)+'<span>'+esc(p.leg||"Travel estimate unavailable")+(p.clash?' · Timing conflict':'')+'</span></div>'+
 '<div class="pair"><label>Start time<input data-field="time" '+clockAttributes+' value="'+clock(p.begin).slice(0,5)+'"></label><label>End time<input '+clockAttributes+' data-field="end" value="'+clock(p.finish).slice(0,5)+'"></label></div>'+
 (p.time?btn("Use arrival time","auto"+p.id,"resetTime"):"")+
 '<label>Notes<textarea data-field="notes" rows="2" placeholder="Bookings, reminders…">'+esc(p.notes)+'</textarea></label></div></details></div>').join("")+
 (rows.some(p=>p.num)?"":'<p class="dayHint">Add an activity whenever you’re ready, or drag a place here.</p>')+
 '<button type="button" data-act="add" aria-label="Add activity" title="Add activity" class="insertStop">+</button>'+endpoint(end,finish)+
 state.items.filter(p=>p.date===d&&p.type==="note").map(p=>btn(esc(p.title),"edit"+p.id)).join("");
}
$("agenda").addEventListener("change",e=>{
 const t=e.target,{field,setting}=t.dataset;
 if(setting)(state[setting]??={})[focusDate]=t.value;
 else if(field){
  const item=state.items.find(i=>i.id===t.closest("[data-stop]").dataset.stop);
  if(field==="end"){
   const row=dayPlan().find(p=>p.id===item.id&&!p.role);
   if(t.value)item.duration=(minutes(t.value)-row.begin%1440+1440)%1440;
  }else item[field]=t.value;
 }else return;
 save();
 if(field==="notes")return;

 requestAnimationFrame(()=>{
  if(!detailed||currentView!=="board")return;
  const active=document.activeElement,field=active.dataset.field,id=active.closest("[data-stop]")?.dataset.stop;
  dayEditor();pinsDay();
  if(id&&field)$("rows").querySelector('[data-stop="'+CSS.escape(id)+'"] [data-field="'+field+'"]')?.focus({preventScroll:true})
 })
});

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
 let items=state.items.filter(i=>i.date===d);
 planDates.render(ds,k);
 $("agenda").innerHTML='<div><strong>Day '+(k+1)+'</strong> '+longDate(d)+'</div><div id="rows"></div><div class="dayActions">'+btn("＋ Note","note")+'</div>';
 $("spread").classList.add("detailed");
 if(openDay!==d){openVisits.clear();openDay=d}
 dayEditor();

 drop($("agenda"),d);
 if($("agenda").dataset.day!==d){
   const dir=$("agenda").dataset.day>d?-1:1;
   if($("agenda").dataset.day&&!matchMedia("(prefers-reduced-motion: reduce)").matches)
     $("agenda").animate([{opacity:.4,transform:"translateX("+dir*13+"px)"},{opacity:1,transform:"none"}],{duration:240});
   $("agenda").dataset.day=d
 }
 ideas=allPlaces().filter(p=>p.season!=="winter"||season(focusDate)==="Winter").sort((a,b)=>dist(base,a)-dist(base,b));
 let list=(savedOnly?state.saved:ideas).filter(p=>!items.some(i=>i.placeId===p.id));
 if(!savedOnly)list=list.filter(p=>p.photo||p.img);
 if(!savedOnly)list.sort((a,b)=>Streets.placeRank(a)-Streets.placeRank(b))
 $("shelf").innerHTML=btn("For you","ideas",savedOnly?"":"activeTab")+btn("Saved · "+state.saved.length,"saved",savedOnly?"activeTab":"")+'<span>Drag to a day </span>'+btn("‹","left")+btn("›","right")+'<div id="strip">'+(list.map(p=>'<article data-place="'+esc(p.id)+'">'+btn((p.img?'<div>'+photo(p)+'</div>':data.find(a=>a.id===p.id)?.photo?'<div style="background-image:url(photos/'+data.find(a=>a.id===p.id).photo+'.jpg)"></div>':'')+'<b>'+esc(p.name)+'</b><small>'+esc(p.cat)+' · '+esc(priceLabel(p))+'</small>',"see"+esc(p.id))+btn("＋","put"+esc(p.id))+'</article>').join("")||btn("Explore places","map"))+'</div>';
 if(!list.length&&!savedOnly){
   $("shelf").classList.add("emptyBelt");
   $("shelf").innerHTML=btn("Find places on map","map")+btn("Saved · "+state.saved.length,"saved")+'<div id="strip"></div>'
 }else $("shelf").classList.remove("emptyBelt");
 if(!savedOnly&&list.length){
   const strip=$("strip"),cards=strip.innerHTML;
   const repeats=Math.ceil(7/list.length);
   strip.innerHTML=cards.repeat(repeats*3);
   const step=list.length*repeats;
   function loop(){
     const width=strip.children[step].offsetLeft-strip.firstElementChild.offsetLeft;
     if(!width)return;
     if(strip.scrollLeft<width*.5)strip.scrollLeft+=width;
     else if(strip.scrollLeft>width*1.5)strip.scrollLeft-=width
   }
   loop();strip.onscroll=loop;
   strip.onwheel=e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();strip.scrollLeft+=e.deltaY}}
 }
 $("studio").querySelectorAll("[draggable=true]").forEach(x=>x.ondragstart=e=>{e.stopPropagation();e.dataTransfer.setData("text/plain",x.dataset.place||"item:"+(x.dataset.item||x.dataset.dragItem))});
 $("atlas").classList.toggle("wide",wide);
 const chipOffset=wide?$("chips").scrollLeft:0;
 if(!wide)$("chips").classList.remove("showCats");
 $("chips").innerHTML=wide?btn("‹ Day "+(k+1)+" · "+items.length,"back","primary")+btn((group==="All"?"Filters":esc(group))+" ⌄","moreCats")+["All",...new Set([...Streets.categoryNames.slice(1),...ideas.map(p=>p.cat)]),"Saved"].map(c=>btn(Pins.key(c)+esc(c),"cat"+esc(c),group===c?"primary":"")).join(""):btn("⤢　Open map","map");
 $("chips").scrollLeft=chipOffset;
 if(!mini){
 mini=L.map("geo",{maxZoom:20,minZoom:3,zoomControl:false,scrollWheelZoom:false,dragging:true,attributionControl:true});
 L.control.zoom({position:"bottomright"}).addTo(mini);mini.setView([base.lat,base.lon],12);Streets.watch(mini,()=>{if(currentView==="board")pinsDay()});Streets.layer(mini);
 markers=L.layerGroup().addTo(mini);mini.on("click",()=>{if(!wide)expandDay();else{chosen=null;pinsDay()}})
 }
 mini.invalidateSize({animate:false});Streets.refresh(mini);if(!wide){centerGlassMap();mini.dragging.disable();mini.touchZoom.disable();mini.doubleClickZoom.disable();mini.scrollWheelZoom.disable()}else{mini.dragging.enable();mini.touchZoom.enable();mini.doubleClickZoom.enable();mini.scrollWheelZoom.enable()}
 pinsDay()
};
function expandDay(p){morphMap(()=>{wide=true;chosen=p;group="All";renderBoard();mini.setView(p?[p.lat,p.lon]:[base.lat,base.lon],p?Math.max(16,mini.getZoom()):base===state.dest?(isMel()?13:15):16,{animate:false})})}
function pinsDay(){
 markers.clearLayers();const bounds=mini.getBounds();let used=[],z=mini.getZoom(),size=mini.getSize(),places=localPlaces(mini).filter(p=>bounds.contains([p.lat,p.lon])&&(p.season!=="winter"||season(focusDate)==="Winter")&&(group==="All"?z<13||p.regional||Streets.placeRank(p)<=z:(group==="Saved"?isSaved(p.id):Pins.matches(p.cat,group))));
 const center=mini.getCenter(),pivot={lat:center.lat,lon:center.lng};
 const distances=new Map(places.map(p=>[p,dist(pivot,p)]));
 places.sort((a,b)=>Streets.placeRank(a)-Streets.placeRank(b)||distances.get(a)-distances.get(b));
 let planned=dayPlan().filter(i=>(i.num||i.role==="End"&&i.id!==base.id)&&mapped(i));
 let route=routePoints().map(p=>[p.lat,p.lon]);if(route.length>1)L.polyline(route,{color:"#156657",dashArray:"5 8",weight:3}).addTo(markers);
 function nearLabel(q,pos){
  const t=mini.latLngToContainerPoint([q.lat,q.lon]);
  return t.x>pos.x&&t.x-pos.x<155&&Math.abs(t.y-pos.y)<25
 }
 const pins=Streets.spread(mini,places).filter(p=>!planned.some(q=>q.placeId===p.id)&&p.id!==chosen?.id);
 const labels=[];
 for(let p of [...(chosen?[chosen]:[]),base,...planned,...pins]){
 let pos=mini.latLngToContainerPoint([p.lat,p.lon]);if(pos.x<0||pos.y<0||pos.x>size.x||pos.y>size.y)continue;
 let main=p===base||p.title||p===chosen;

 const gap=main?35:z<13?32:z>=19?48:z>=18?65:80;const crowded=used.some(q=>!q.small&&Math.abs(q.x-pos.x)<gap&&Math.abs(q.y-pos.y)<gap);
 if(!main&&labels.some(t=>pos.x>t.x&&pos.x<t.x+185&&Math.abs(t.y-pos.y)<34))continue;
 if((p.compactPin||crowded)&&!main){
   if(p.compactPin&&!used.some(q=>q.distanceTo(pos)<(q.small?22:31))){
     const html='<div class="mapMini" style="--tone:'+Pins.color(p.cat)+'" ></div>';
     L.marker([p.lat,p.lon],{title:p.name,icon:L.divIcon({className:"anchorMini",html,iconSize:[22,22]})}).addTo(markers).on("click",()=>{if(!wide)expandDay(p);else{chosen=p;pinsDay()}});
     pos.small=true;used.push(pos)
   }else if(!p.compactPin&&z>=15&&!used.some(q=>Math.abs(q.x-pos.x)<14&&Math.abs(q.y-pos.y)<14)){
     L.circleMarker([p.lat,p.lon],{radius:3.5,weight:1,color:"white",fillColor:Pins.color(p.cat),fillOpacity:.92}).addTo(markers).bindTooltip(esc(p.name)).on("click",()=>{chosen=p;pinsDay()});
     pos.small=true;used.push(pos);
   }
   continue;
 }
 let label=(main||z>=11)&&pos.x<size.x-152&&!used.some(q=>Math.abs(q.x-pos.x)<162&&Math.abs(q.y-pos.y)<42)&&(main||!pins.some(q=>!q.compactPin&&q!==p&&nearLabel(q,pos)));
 if(label)labels.push(pos);
 used.push(pos);
 let color=Pins.color(p===base?"Stays":p.cat||getPlace(p.placeId)?.cat);
 let html='<div style="--tone:'+color+'" class="pinDay '+(main?'hot':'')+'">'+(p===base?pinGlyph('Stays'):p.title?(p.num||pinGlyph(p.airport?"Transport":"Stays")):pinGlyph(p.cat))+(label?'<span>'+esc(p.name||p.title)+'</span>':'')+'</div>';
 if(!main&&!label){html='<div class="mapMini" style="--tone:'+color+'"></div>';pos.small=true}
 const pin=L.marker([p.lat,p.lon],{zIndexOffset:p.num?900:p===base?500:0,icon:L.divIcon({className:"anchorDay",html,iconSize:[32,32]}),title:p.title||p.name||""}).addTo(markers).on("click",()=>{if(p.role){if(p.id)stayModal(p.id);return;}if(p.title)itemModal(focusDate,p.id);else if(!wide)expandDay(p===base?null:p);else if(p===base)mini.setView([base.lat,base.lon],17);else{chosen=p;pinsDay()}});if(!main)pin.getElement().dataset.venue=p.id
 }
 const stops=planned.filter(p=>p.num);
 $("stopBubble").innerHTML=wide?stops.map(p=>'<button data-act="jump'+p.num+'" title="'+esc(p.title)+'" aria-label="Stop '+p.num+' '+esc(p.title)+'"><b>'+p.num+'</b><span>'+esc(p.title)+'</span></button>').join(""):"";
 $("pop").innerHTML=!wide?"":chosen?'<div class="popupDay">'+btn("×","dismiss")+'<b>'+esc(chosen.name)+'</b><p>'+esc(chosen.tag)+(chosen.price==null?'':' · '+esc(priceLabel(chosen)))+'</p>'+btn(planned.some(i=>i.placeId===chosen.id)?"Added ✓":"＋ Add to day","put"+esc(chosen.id),"primary")+btn(isSaved(chosen.id)?"♥ Saved":"♡ Save","like"+esc(chosen.id))+btn("Details","detail"+esc(chosen.id))+'</div>':"";
 $("atlas").dataset.count=places.length;
}
for(const el of [$("pop"),$("chips"),$("categories"),$("strip")]){
 if(!el)continue;
 el.addEventListener("wheel",e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&el.scrollWidth>el.clientWidth){e.preventDefault();el.scrollLeft+=e.deltaY}},{passive:false});
}
$("studio").onclick=e=>{
 let x=e.target.closest("button");if(!x||Date.now()<suppress)return;
 if(x.closest("#strip"))e.stopPropagation();

 let a=x.dataset.act;if(!a)return;
 if(a==="stay"){stayModal(state.stays.find(s=>s.id===dayPlan().find(p=>p.role==="Start")?.id)?.id);return}
 if(a.startsWith("jump")){
   const p=dayPlan().find(p=>p.num===+a.slice(4));
   if(mapped(p)){chosen=null;mini.flyTo([p.lat,p.lon],17,{duration:.5});pinsDay()}
   return
 }
 if(a==="watch"){setView("preview");return}
 if(a==="next"||a==="prev")return turn(a==="next"?1:-1);
 if(a==="left"||a==="right")return $("strip").scrollBy({left:(a==="left"?-1:1)*$("strip").clientWidth*.8,behavior:"smooth"});
 if(a==="city"){setView("explore");window.openTrip?.();$("destinationSearch").hidden=false;$("searchCity").focus();return}
 if(a==="dates")return tripSettings();
 if(a==="map")return expandDay();
 if(a==="add"||a==="note"){itemModal(focusDate);if(a==="note")$("itemType").value="note";return}
 if(a.startsWith("auto")){state.items.find(i=>i.id===a.slice(4)).time="";save();dayEditor();return}
 if(a.startsWith("edit"))return itemModal(focusDate,a.slice(4));
 if(a.startsWith("see")){
   if(!wide){showDetail(a.slice(3));return}
   const p=getPlace(a.slice(3));if(!p)return;

   chosen=p;mini.panTo([p.lat,p.lon]);pinsDay();return;
 }
 if(a.startsWith("like"))return toggleSave(a.slice(4));
 if(a.startsWith("detail"))return showDetail(a.slice(6));
 if(a.startsWith("put")){let id=a.slice(3);if(!state.items.some(i=>i.date===focusDate&&i.placeId===id)){addPlaceToDay(id,focusDate);chosen=null;pinsDay()}return}
 if(a==="back")return morphMap(()=>{wide=false;chosen=null;group="All";renderBoard()})
 if(a==="dismiss")chosen=null;
 if(a==="moreCats"){$("chips").classList.toggle("showCats");$("chips").scrollLeft=0;return}
 if(a.startsWith("cat")){$("chips").classList.remove("showCats");group=a.slice(3);chosen=null;if(mini.getZoom()<Streets.minZoom(group))mini.setZoom(Streets.minZoom(group),{animate:false})}
 if(a==="saved"||a==="ideas")savedOnly=a==="saved";
 renderBoard()
};
const planDates=createDateStrip($("dial"),{choose:index=>turn(index-days().indexOf(focusDate))});
let suppress=0,startX;
$("studio").onpointerdown=e=>{startX=!e.target.closest("input,select,textarea,.grip")&&e.target.closest("#agenda")?e.clientX:null};
$("studio").onpointerup=e=>{if(startX!=null&&Math.abs(e.clientX-startX)>50){suppress=Date.now()+300;turn(e.clientX<startX?1:-1)}startX=null};
document.addEventListener("keydown",e=>{if(currentView!=="board"||!$("overlay").hidden)return;if(wide&&e.key==="Escape")$("chips").firstChild.click();else if(!wide&&e.target.tagName==="BUTTON"&&["ArrowLeft","ArrowRight"].includes(e.key))turn(e.key==="ArrowRight"?1:-1)});
setView("board");

const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
function morphMap(change){
 // Avoid a full-page snapshot blocking map gestures during expansion.
 change();
 if(!reducedMotion.matches)$("geo").animate([{opacity:.72,scale:".97"},{opacity:1,scale:"1"}],{duration:300,easing:"cubic-bezier(.2,.8,.2,1)"});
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
   strip.onscroll?.()
 }
 requestAnimationFrame(tick);
})();

function centerGlassMap(){
 const panel=$("agenda"), mobile=matchMedia("(max-width:800px)").matches;
 if(detailed){
   const coords=routePoints().map(p=>[p.lat,p.lon]);
   if(coords.length){mini.fitBounds(coords,{padding:[42,55],maxZoom:15,animate:false});return}
 }
 const offset=detailed?[0,0]:mobile?[0,panel.offsetHeight/2]:[panel.offsetWidth/2,0];
 const level=isMel()?12:14;
 const center=mini.unproject(mini.project([base.lat,base.lon],level).subtract(offset),level);
 mini.setView(center,level,{animate:false});
}
new ResizeObserver(()=>{
 if(mini&&currentView==="board"){
   mini.invalidateSize({animate:false});
   if(!wide)centerGlassMap();
 }
}).observe($("geo"));

Streets.loadPicks().then(()=>{
 if(currentView==="board"&&!wide&&!$("studio").matches(":focus-within"))renderBoard();
 if(currentView==="explore")renderExplore()
}).catch(()=>console.warn("Tour highlights unavailable"));
