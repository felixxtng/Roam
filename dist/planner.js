const oldBoard=renderBoard;
let focusDate,wide=false,group="All",mini,markers,base,ideas,chosen,savedOnly=false;
const board=$("board");
board.innerHTML='<section id="studio"></section><details id="tools"><summary>Trip settings, stays & notes</summary>'+board.innerHTML+'</details>';
// Reattach legacy toolbar handlers after moving controls
$("morePlaces").onclick=()=>setView("explore");$("previewTrip").onclick=()=>setView("preview");$("editTrip").onclick=tripSettings;$("addStay").onclick=()=>stayModal();$("customPlace").onclick=customModal;$("addDayItem").onclick=()=>itemModal(focusDate);$("exportTrip").onclick=exportPlan;$("tripNotes").oninput=()=>{state.notes=$("tripNotes").value;save()};
$("studio").innerHTML='<div id="rail"></div><section id="spread"><div id="agenda"></div><div id="atlas"><div id="geo"></div><div id="chips"></div><div id="pop"></div></div></section><div id="shelf"></div>';
const btn=(s,action,cl="")=>'<button class="'+cl+'" data-act="'+action+'">'+s+'</button>';
function turn(n){let ds=days();focusDate=ds[(ds.indexOf(focusDate)+n+ds.length)%ds.length];chosen=null;renderBoard()}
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
 let radius=Math.min(innerWidth<650?2:4,Math.floor(ds.length/2));
 $("rail").innerHTML=btn(esc(state.dest.name)+" ⌄","city","city")+'<div id="dial">'+btn("‹","prev")+Array.from({length:radius*2+1},(_,j)=>{
 let n=j-radius,i=(k+n+ds.length)%ds.length,t=getDate(ds[i]);return '<button data-index="'+i+'" style="transform:translateY('+n*n*1.4+'px) rotate('+n*2.5+'deg);opacity:'+(1-Math.abs(n)*.12)+'" class="'+(!n?'current':'')+'"><small>'+t.toLocaleDateString("en",{weekday:"short"})+'</small>'+t.getDate()+(state.items.some(a=>a.date===ds[i])?'·':'')+'</button>'}).join("")+btn("›","next")+'</div>'+btn(fmt(state.start)+" – "+fmt(state.end),"dates","dates");
 $("rail").querySelectorAll("[data-index]").forEach(x=>drop(x,ds[x.dataset.index]));
 $("agenda").innerHTML='<div><strong>Day '+(k+1)+'</strong> '+longDate(d)+'</div>'+btn("⌂  "+esc(stay?.name||"Add a stay")+" ⌄","stay","stay")+'<div id="rows">'+(items.map((i,j)=>'<details draggable="true" data-item="'+i.id+'"><summary>'+ (i.time||String(j+1).padStart(2,"0"))+'　'+esc(i.title)+'</summary>'+renderItem(i)+btn("Edit or move","edit"+i.id)+'</details>').join("")||btn("◎　Explore nearby<br><small>or drop a place here</small>","map","emptyDay"))+'</div>'+btn("＋ Add activity","add","primary")+btn("＋ Note","note");
 $("agenda").querySelector('[data-act=stay]').onclick=()=>stayModal(stay?.id);
 drop($("agenda"),d);
 ideas=allPlaces().filter(p=>p.season!=="winter"||season()==="Winter").sort((a,b)=>dist(base,a)-dist(base,b));
 let list=(savedOnly?state.saved:ideas).filter(p=>!items.some(i=>i.placeId===p.id));
 if(!savedOnly){let picks=[list[0],...list.filter(p=>p.photo).slice(0,3),list.find(p=>p.cat==="Pop-ups")];list=[...new Set([...picks.filter(Boolean),...list])]}
 $("shelf").innerHTML=btn("For you","ideas",savedOnly?"":"activeTab")+btn("Saved · "+state.saved.length,"saved",savedOnly?"activeTab":"")+'<span>Drag onto a day or tap ＋ </span>'+btn("‹","left")+btn("›","right")+'<div id="strip">'+(list.map(p=>'<article draggable="true" data-place="'+esc(p.id)+'">'+btn((data.find(a=>a.id===p.id)?.photo?'<div style="background-image:url(photos/'+data.find(a=>a.id===p.id).photo+'.jpg)"></div>':'<div>'+esc(CAT[p.cat]||"◎")+'</div>')+'<b>'+esc(p.name)+'</b><small>'+esc(p.cat)+' · '+esc(priceLabel(p))+'</small>',"see"+esc(p.id))+btn("＋","put"+esc(p.id))+'</article>').join("")||btn("Explore places","map"))+'</div>';
 $("studio").querySelectorAll("[draggable=true]").forEach(x=>x.ondragstart=e=>{e.stopPropagation();e.dataTransfer.setData("text/plain",x.dataset.place||"item:"+(x.dataset.item||x.dataset.dragItem))});
 $("atlas").classList.toggle("wide",wide);
 $("chips").innerHTML=wide?btn("‹ Day "+(k+1)+" · "+items.length,"back","primary")+["All",...new Set(ideas.map(p=>p.cat)),"Saved"].map(c=>btn(esc(c),"cat"+esc(c),group===c?"primary":"")).join(""):btn("⤢　Open map","map");
 if(!mini){
 mini=L.map("geo",{zoomControl:true,scrollWheelZoom:false,dragging:false,attributionControl:true});
 L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap contributors"}).addTo(mini);
 markers=L.layerGroup().addTo(mini);mini.on("moveend zoomend",pinsDay);mini.on("click",()=>{if(!wide)expandDay();else{chosen=null;pinsDay()}})
 }
 mini.invalidateSize({animate:false});if(!wide){mini.setView([base.lat,base.lon],12,{animate:false});mini.dragging.disable();mini.scrollWheelZoom.disable()}else{mini.dragging.enable();mini.scrollWheelZoom.enable()}
 pinsDay()
};
function expandDay(p){wide=true;chosen=p;group="All";renderBoard();if(p)mini.setView([p.lat,p.lon],15)}
function pinsDay(){
 markers.clearLayers();let used=[],z=mini.getZoom(),size=mini.getSize(),places=ideas.filter(p=>group==="All"||(group==="Saved"?isSaved(p.id):p.cat===group));
 let planned=state.items.filter(i=>i.date===focusDate&&Number.isFinite(i.lat)&&Number.isFinite(i.lon));
 let route=[base,...planned].map(p=>[p.lat,p.lon]);if(route.length>1)L.polyline(route,{color:"#156657",dashArray:"5 8",weight:3}).addTo(markers);
 for(let p of [...(chosen?[chosen]:[]),base,...planned,...places]){
 let pos=mini.latLngToContainerPoint([p.lat,p.lon]);if(pos.x<0||pos.y<0||pos.x>size.x||pos.y>size.y)continue;
 let main=p===base||p.title||p===chosen;
 if(!main&&z<8)continue;
 if(used.some(q=>Math.abs(q.x-pos.x)<32&&Math.abs(q.y-pos.y)<32))continue;
 let label=main||z>=11&&!used.some(q=>Math.abs(q.x-pos.x)<145&&Math.abs(q.y-pos.y)<40);
 used.push(pos);
 let html='<div class="pinDay '+(main?'hot':'')+'">'+(p===base?'⌂':p.title?planned.indexOf(p)+1:CAT[p.cat]||'•')+(label?'<span>'+esc(p.name||p.title)+'</span>':'')+'</div>';
 L.marker([p.lat,p.lon],{icon:L.divIcon({className:"anchorDay",html,iconSize:[30,30]}),title:p.name||p.title}).addTo(markers).on("click",()=>{if(p.title)itemModal(focusDate,p.id);else if(p===base)expandDay();else if(!wide)expandDay(p);else{chosen=p;pinsDay()}})
 }
 $("pop").innerHTML=!wide?"":chosen?'<div class="popupDay">'+btn("×","dismiss")+'<b>'+esc(chosen.name)+'</b><p>'+esc(chosen.tag)+' · '+esc(priceLabel(chosen))+'</p>'+btn(planned.some(i=>i.placeId===chosen.id)?"Added ✓":"＋ Add to day","put"+esc(chosen.id),"primary")+btn(isSaved(chosen.id)?"♥ Saved":"♡ Save","like"+esc(chosen.id))+btn("Details","detail"+esc(chosen.id))+'</div>':places.sort((a,b)=>dist({lat:mini.getCenter().lat,lon:mini.getCenter().lng},a)-dist({lat:mini.getCenter().lat,lon:mini.getCenter().lng},b)).map(p=>btn(esc(p.name)+"<small>"+esc(priceLabel(p))+"</small>","see"+esc(p.id))).join("")||"No matches";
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
 if(a.startsWith("see"))return expandDay(getPlace(a.slice(3)));
 if(a.startsWith("like"))return toggleSave(a.slice(4));
 if(a.startsWith("detail"))return showDetail(a.slice(6));
 if(a.startsWith("put")){let id=a.slice(3);chosen=null;if(!state.items.some(i=>i.date===focusDate&&i.placeId===id))return addPlaceToDay(id,focusDate)}
 if(a==="back"){wide=false;chosen=null;group="All"}
 if(a==="dismiss")chosen=null;
 if(a.startsWith("cat")){group=a.slice(3);chosen=null;let p=ideas.find(p=>group==="Saved"?isSaved(p.id):p.cat===group);if(p)mini.setView([p.lat,p.lon],13)}
 if(a==="saved"||a==="ideas")savedOnly=a==="saved";
 renderBoard()
};
let lastTurn=0,suppress=0,startX;
$("rail").onwheel=e=>{e.preventDefault();if(Date.now()-lastTurn>250){turn(Math.sign(e.deltaY||e.deltaX));lastTurn=Date.now()}};
$("studio").onpointerdown=e=>{startX=e.target.closest("#rail,#agenda")?e.clientX:null};
$("studio").onpointerup=e=>{if(startX!=null&&Math.abs(e.clientX-startX)>50){suppress=Date.now()+300;turn(e.clientX<startX?1:-1)}startX=null};
document.addEventListener("keydown",e=>{if(currentView!=="board"||!$("overlay").hidden)return;if(wide&&e.key==="Escape")$("chips").firstChild.click();else if(!wide&&e.target.tagName==="BUTTON"&&["ArrowLeft","ArrowRight"].includes(e.key))turn(e.key==="ArrowRight"?1:-1)});
setView("board");
