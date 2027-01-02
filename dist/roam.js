(()=>{
"use strict";
const one=s=>document.querySelector(s);
const svg=path=>'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
const icon=d=>svg('<path d="'+d+'"/>');
const down=icon("m6 9 6 6 6-6"),heart=icon("M20.8 5.7a5.6 5.6 0 0 0-8 .1L12 7l-1-1.2a5.6 5.6 0 0 0-8 7.8L12 22l9-8.4a5.6 5.6 0 0 0-.2-7.9Z");
const grid=icon("M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z");
const list=icon("M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11");
const glass=svg('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>');
const path=icon("M7 6h9a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h8M3 6a2 2 0 1 0 4 0 2 2 0 0 0-4 0M17 20a2 2 0 1 0 4 0 2 2 0 0 0-4 0");
one('[data-view="explore"].nav span').innerHTML=svg('<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/>');
one('[data-view="board"].nav span').innerHTML=icon("M4 5h16v16H4zM4 10h16M8 3v4m8-4v4m-8 7h3");
one('[data-view="preview"].nav span').innerHTML=path;
one('#openCart span').innerHTML=heart;
$("undo").innerHTML=icon("m8 5-5 5 5 5M3 10h12a6 6 0 0 1 0 12");
$("redo").innerHTML=icon("m16 5 5 5-5 5m5-5H9a6 6 0 0 0 0 12");
$("localBtn").title="Centre on destination";
$("localBtn").innerHTML=svg('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>');
$("lens").innerHTML=glass;
$("gallery").innerHTML=grid;
$("filterToggle").innerHTML=icon("M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z");
$("filterToggle").setAttribute("aria-label","Filters");
$("filterToggle").title="Filters";
$("filterToggle").append(Object.assign(document.createElement('span'),{id:"filterSummary",hidden:true}));
$("collapse").innerHTML=down;
$("collapse").setAttribute("aria-label","Toggle nearby places");
const discovery=$("discovery"),panel=$("filterPanel"),drawer=$("collection"),trip=$("tripMenu");
one(".searchLine").append($("localSearch"),$("filterToggle"),$("collapse"));
trip.append(one(".discovery-head"));
const extras=document.createElement("div");
extras.className="tripExtras";
trip.append(extras);
const releaseLabel=document.createElement("small");
releaseLabel.textContent="Roam v0.1.0 Beta";
releaseLabel.style.cssText="display:block;margin:0 20px 12px;opacity:.72";
trip.append(releaseLabel);
extras.append($("addStay").parentElement,$("stays"),$("tripNotes"),$("customPlace"),$("exportTrip"));
$("originButton").innerHTML=icon("M3 11l9-8 9 8v10h-6v-7H9v7H3z");
$("tripNotes").placeholder="Trip notes…";
$("tripNotes").setAttribute("aria-label","Trip notes");
panel.prepend(one(".discover-controls .section-row"),$("categories"));
const typeToggle=document.createElement("button");typeToggle.id="typeToggle";typeToggle.textContent="More categories ⌄";$("categories").after(typeToggle);typeToggle.onclick=()=>{const expanded=$("categories").classList.toggle("allTypes");typeToggle.textContent=expanded?"Fewer categories ⌃":"More categories ⌄"};
one(".discoverBar").insertBefore(one('.results-line'),$("gallery"));
const extra=document.createElement("details");
extra.innerHTML="<summary>More options</summary>";
extra.append(...[...panel.querySelectorAll(".filter-line")].filter((_,i)=>i===2||i===4),...panel.querySelectorAll(".check"));
panel.append(extra);
const done=document.createElement("button");
done.className="primary";done.textContent="Show places";panel.append(done);
$("destinationButton").title="Change destination";
window.updateTripChip=()=>{
 $("tripChip").innerHTML='<b>'+esc(state.dest.name)+'</b><span>'+fmt(state.start)+' – '+fmt(state.end)+'</span>'+down;
 $("seasonChip").innerHTML='<span>'+(winterScene(state.start,state.dest)?"❄":({Summer:"☀",Spring:"✿",Tropical:"☀",Monsoon:"☂","Inter-monsoon":"☂"}[season()]||"◈"))+'</span>'+season();
};
function tripOpen(on){
 trip.hidden=!on;$("tripChip").setAttribute("aria-expanded",String(on));
 if(!on)$("destinationSearch").hidden=true;
 if(on){drawer.hidden=true;oldBoard()}
}
window.openTrip=()=>tripOpen(true);
$("tripChip").onclick=()=>tripOpen(trip.hidden);
for(const id of ["dateButton","originButton"])$(id).addEventListener("click",()=>tripOpen(false));
$("searchResults").addEventListener("click",()=>tripOpen(false));
function results(on){
 discovery.classList.toggle("compact",!on);
 $("collapse").setAttribute("aria-expanded",String(on));
 if(!on)toggleFilters(false);
 Pins.schedule()
}
function toggleFilters(on){
 panel.hidden=!on;discovery.classList.toggle("filtering",on);
 $("filterToggle").setAttribute("aria-expanded",String(on));
 if(on)results(true)
}
$("collapse").onclick=()=>results(discovery.classList.contains("compact"));
$("localSearch").onfocus=()=>{toggleFilters(false);results(true)};
$("filterToggle").onclick=()=>toggleFilters(panel.hidden);
done.onclick=()=>toggleFilters(false);
$("gallery").onclick=()=>{
 const on=$("activityList").classList.toggle("gallery");
 $("gallery").innerHTML=on?list:grid;$("gallery").title=on?"List":"Gallery";
 $("gallery").setAttribute("aria-label",$("gallery").title)
};
let seasonalViewport=true;
$("seasonChip").onclick=()=>{
 const on=$("seasonOnly").checked=!$("seasonOnly").checked;
 if(on)seasonalViewport=$("viewportOnly").checked;
 $("viewportOnly").checked=on?false:seasonalViewport;
 renderExplore();
 if(on&&getFiltered().length===0)toast("No seasonal picks for these filters")
};
window.updateFilters=()=>{
 $("seasonChip").classList.toggle("on",$("seasonOnly").checked);
 $("filterToggle").classList.toggle("on",cat!=="All"||mode!=="any"||+$("distance").value!==300||+$("price").value!==300||+$("time").value!==480||!!state.dayBudget||!!state.tripBudget||!$("viewportOnly").checked||$("seasonOnly").checked)
};
function media(p){
 return p.photo||p.img?'<div class="thumb">'+photo(p)+'</div>':''
}
const sub=p=>[p.globalVenue?p.tag.split(" · ")[0]:p.branch,dist(origin(),p)+" km",p.price==null?"":priceLabel(p)].filter(Boolean).join(" · ");
window.placeCard=p=>'<article class="activity-card" role="button" tabindex="0" data-place="'+esc(p.id)+'">'+media(p)+'<div class="activity-info"><h3>'+esc(p.name)+'</h3><p>'+esc(sub(p))+'</p></div><button class="save-icon '+(isSaved(p.id)?"is-saved":"")+'" aria-label="'+(isSaved(p.id)?"Unsave":"Save")+'" data-save="'+esc(p.id)+'">'+heart+'</button></article>';
let sourceRect;
document.addEventListener("click",e=>{
 const node=e.target.closest(".activity-card,.geo-pin,#peek,.savedPlace,#strip article");
 sourceRect=node?.getBoundingClientRect();
 if(!e.target.closest("#tripChip,#tripMenu"))tripOpen(false);
 if(!e.target.closest("#collection,#openCart")&&!drag)drawer.hidden=true;
},true);
window.presentPlace=p=>{
 drawer.hidden=true;
 const modalEl=$("modal");
 $("overlay").classList.add("venue");
 const image=modalEl.querySelector(".thumb");
 if(!p.img&&!p.photo)image.remove();else image.innerHTML=photo(p);
 if(p.globalVenue){
   const links=modalEl.querySelectorAll(".source-link");
   const last=links[links.length-1];
   last.href=p.credit||p.source;
   last.textContent=p.credit?"Photo & licence":"OpenStreetMap";
   links[0].textContent=p.credit?"Wikipedia":"Find on Google Maps";
   const facts=modalEl.querySelector(".detail-data");
   for(const el of facts.children)if(el.textContent.includes("unknown"))el.hidden=true;
   const tag=document.createElement("p");
   tag.className="venueContext";tag.textContent=p.tag;
   facts.before(tag);
   modalEl.querySelector(".detail-data + p")?.remove();
   modalEl.querySelector(".routes-info").textContent="Travel time is an estimate from "+origin().name+". Check current prices and hours before you go.";
 }
 const more=document.createElement("details");
 more.innerHTML="<summary>About & directions</summary>";
 const info=modalEl.querySelector(".detail-data");
 more.append(...modalEl.querySelectorAll("p:not(.venueContext),.routes-info"));
 info.after(more);
 if(sourceRect&&!reducedMotion.matches){
   const r=modalEl.getBoundingClientRect();
   modalEl.animate([{transform:'translate('+(sourceRect.x+sourceRect.width/2-r.x-r.width/2)+'px,'+(sourceRect.y+sourceRect.height/2-r.y-r.height/2)+'px) scale(.4)',opacity:.18},{transform:"none",opacity:1}],{duration:380,easing:'cubic-bezier(.19,1,.28,1)'})
 }
};
const peek=$("peek");
let enter,leave;
window.hidePeek=()=>{clearTimeout(enter);clearTimeout(leave);peek.hidden=true};
function miniCard(p,el){
 if(!p||!el.isConnected||!$("overlay").hidden)return;
 const r=el.getBoundingClientRect();
 peek.innerHTML=window.placeCard(p);peek.hidden=false;
 peek.style.left=Math.max(10,Math.min(innerWidth-peek.offsetWidth-10,r.x+18-peek.offsetWidth/2))+"px";
 peek.style.top=(r.y>peek.offsetHeight+88?r.y-peek.offsetHeight-5:r.y+39)+"px"
}
document.addEventListener("pointerover",e=>{
 if(e.pointerType==="touch")return;
 const el=e.target.closest('.geo-pin[data-kind="place"][data-stage="full"],.anchorDay[data-venue]');
 if(!el||el.contains(e.relatedTarget))return;
 hidePeek();
 enter=setTimeout(()=>miniCard(getPlace(el.dataset.venue||el.dataset.key.slice(6)),el),240)
});
document.addEventListener("pointerout",e=>{
 const el=e.target.closest(".geo-pin,.anchorDay,#peek");
 if(el&&!el.contains(e.relatedTarget)){clearTimeout(enter);leave=setTimeout(hidePeek,250)}
});
peek.onpointerenter=()=>clearTimeout(leave);
for(const m of [leaf,mini])m?.on("movestart",hidePeek);
$("board").addEventListener("scroll",hidePeek);
function showSaved(){
 $("savedBody").innerHTML=state.saved.map(p=>'<div class="savedPlace" data-saved="'+esc(p.id)+'">'+window.placeCard(p)+(currentView==="board"?'<button class="quick" data-quick="'+esc(p.id)+'">＋ Day '+(days().indexOf(focusDate)+1)+'</button>':"")+'</div>').join("")||'<p class="empty">Tap ♡ to save a place.</p>';
 $("toBoard").hidden=currentView==="board";
}
$("openCart").onclick=()=>{
 tripOpen(false);drawer.hidden=!drawer.hidden;if(!drawer.hidden)showSaved()
};
// Pointer capture keeps drags intact when a card leaves the floating drawer.
let carry=null,blockClick=0;
document.addEventListener("click",e=>{
 if(e.detail&&performance.now()<blockClick){e.stopImmediatePropagation();e.preventDefault()}
},true);
document.addEventListener("pointerdown",e=>{
 const row=e.target.closest(".savedPlace,#strip article[data-place]");
 if(!row||e.button!==0||currentView!=="board"||e.target.closest(".save-icon,.quick,#strip button+button"))return;
 const id=row.dataset.saved||row.dataset.place;
 if(!id)return;
 carry={row,id,x:e.clientX,y:e.clientY,pointer:e.pointerId}
},true);
document.addEventListener("dragstart",e=>{
 if(carry)e.preventDefault()
},true);
function destination(x,y){
 const target=document.elementFromPoint(x,y)?.closest("#dial [data-index],#agenda,#atlas:not(.wide)");
 if(!target)return null;
 return {target,date:target.hasAttribute("data-index")?days()[+target.dataset.index]:focusDate}
}
document.addEventListener("pointermove",e=>{
 if(!carry||carry.pointer!==e.pointerId)return;
 if(!carry.ghost){
   if(Math.hypot(e.clientX-carry.x,e.clientY-carry.y)<7)return;
   const p=getPlace(carry.id);
   if(!p||!carry.row.isConnected){carry=null;return}
   carry.row.setPointerCapture(e.pointerId);
   const ghost=carry.ghost=document.createElement("div");
   ghost.className="floatingPlace";
   ghost.textContent=p.name;
   document.body.append(ghost);drawer.classList.add("carrying");
   document.body.classList.add("sorting")
 }
 carry.ghost.style.transform='translate('+(e.clientX+8)+'px,'+(e.clientY+9)+'px)';
 carry.over?.target.classList.remove("accepting");
 carry.over=destination(e.clientX,e.clientY);
 carry.over?.target.classList.add("accepting")
},true);
function finishCarry(e){
 if(!carry||carry.pointer!==e.pointerId)return;
 const {id,ghost,over}=carry;carry=null;
 if(!ghost)return;
 ghost.remove();over?.target.classList.remove("accepting");
 drawer.classList.remove("carrying");document.body.classList.remove("sorting");
 blockClick=performance.now()+320;
 if(e.type!=="pointerup")return;
 const to=destination(e.clientX,e.clientY);
 if(!to)return;
 if(state.items.some(i=>i.date===to.date&&i.placeId===id)){toast("Already on this day");return}
 drawer.hidden=true;addPlaceToDay(id,to.date)
}
for(const name of ["pointerup","pointercancel","lostpointercapture"])document.addEventListener(name,finishCarry,true);
$("savedBody").onclick=e=>{
 const b=e.target.closest("[data-quick]");
 if(b){if(state.items.some(i=>i.date===focusDate&&i.placeId===b.dataset.quick)){toast("Already on this day");return}addPlaceToDay(b.dataset.quick,focusDate);drawer.hidden=true}
};
$("closeSaved").onclick=()=>drawer.hidden=true;
$("toBoard").onclick=()=>{setView("board");drawer.hidden=false;showSaved()};
$("foldPreview").onclick=()=>{
 const on=$("previewPanel").classList.toggle("folded");
 $("foldPreview").setAttribute("aria-expanded",String(!on));
 $("foldPreview").textContent=on?"Show stops":"Hide stops";
 renderPreview()
};
$("foldPreview").textContent="Hide stops";
window.onRoamView=v=>{
 hidePeek();drawer.hidden=true;tripOpen(false);
 if(v!=="board")wide=false;
 if(v==="explore")results(false)
};
const back=[],forward=[];
let snapshot=JSON.stringify(state),applying=false;
window.resetTripHistory=()=>{back.length=0;forward.length=0;snapshot=JSON.stringify(state);buttons()};
function buttons(){
 $("undo").disabled=!back.length;$("redo").disabled=!forward.length
}
window.trackDraft=()=>{
 if(applying)return;
 const s=JSON.stringify(state);
 if(snapshot!==s){
   back.push(snapshot);if(back.length>50)back.shift();
   snapshot=s;forward.length=0;buttons();
   if(!drawer.hidden)showSaved();
   if(!peek.hidden)hidePeek()
 }
};
function restore(src,dest){
 if(!src.length)return;
 applying=true;dest.push(snapshot);snapshot=src.pop();state=JSON.parse(snapshot);
 if(!days().includes(focusDate))focusDate=days()[0];
 closeModal();hidePeek();refreshTripLabels();renderExplore();
 if(currentView==="board")renderBoard();
 else if(currentView==="preview")renderPreview();
 if(!drawer.hidden)showSaved();
 buttons();applying=false
}
$("undo").onclick=()=>restore(back,forward);
$("redo").onclick=()=>restore(forward,back);
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"){hidePeek();tripOpen(false);drawer.hidden=true;toggleFilters(false)}
 if(e.target.closest("input,textarea,select,[contenteditable]")||!$("overlay").hidden)return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){
   e.preventDefault();$(e.shiftKey?"redo":"undo").click()
 }
});
function reorder(id,target){
 const items=state.items,from=items.findIndex(p=>p.id===id),to=items.findIndex(p=>p.id===target);
 if(from<0||to<0||from===to||items[from].date!==items[to].date)return;
 const [moved]=items.splice(from,1);items.splice(to,0,moved);
 save();currentView==="preview"?renderPreview():renderBoard()
}
let drag;
document.addEventListener("pointerdown",e=>{
 const g=e.target.closest("[data-grip]");if(!g||e.button!==0)return;
 e.preventDefault();e.stopPropagation();g.setPointerCapture(e.pointerId);
 stopPlay();
 const row=g.closest(".stepShell");
 drag={g,row,id:g.dataset.grip,rows:[...row.parentNode.querySelectorAll("[data-order]")],target:row,y:e.clientY};
 row.classList.add("held");document.body.classList.add("sorting")
},true);
document.addEventListener("pointermove",e=>{
 if(!drag)return;
 const {row,rows,y}=drag;
 row.style.transform="translateY("+(e.clientY-y)+"px)";
 const scroller=currentView==="preview"?$("previewTimeline"):$("rows").scrollHeight>$("rows").clientHeight?$("rows"):$("board"),bounds=scroller.getBoundingClientRect();
 if(e.clientY<bounds.top+55)scroller.scrollTop-=15;
 if(e.clientY>bounds.bottom-55)scroller.scrollTop+=15;
 drag.target=row;
 for(const el of rows){
   if(el===row)continue;
   el.classList.remove("before","after");
   const rect=el.getBoundingClientRect();
   const later=rows.indexOf(el)>rows.indexOf(row);
   if(later&&e.clientY>rect.top+12||!later&&e.clientY<rect.bottom-12){
      if(drag.target===row||later)drag.target=el
   }
 }
 if(drag.target!==row)drag.target.classList.add(rows.indexOf(drag.target)>rows.indexOf(row)?"after":"before")
});
function release(e){
 if(!drag)return;
 const {row,rows,id,target}=drag;
 drag=null;row.style.transform="";document.body.classList.remove("sorting");
 for(const el of rows)el.classList.remove("held","before","after");
 if(e.type==="pointerup")reorder(id,target.dataset.order)
}
for(const ev of ["pointerup","pointercancel","lostpointercapture"])document.addEventListener(ev,release,true);
document.addEventListener("keydown",e=>{
 const g=e.target.closest("[data-grip]");if(!g||!["ArrowUp","ArrowDown"].includes(e.key))return;
 e.preventDefault();
 const all=[...g.closest(".stepShell").parentNode.querySelectorAll("[data-grip]")];
 const next=all[all.indexOf(g)+(e.key==="ArrowDown"?1:-1)];
 if(next){
   reorder(g.dataset.grip,next.dataset.grip);
   document.querySelector('[data-grip="'+CSS.escape(g.dataset.grip)+'"]')?.focus()
 }
});
updateTripChip();results(false);renderExplore();buttons();
})();
window.foldFields=()=>{
 const form=$("itemForm")||$("stayForm");
 if(!form)return;
 const fold=(label,...nodes)=>{
   const el=document.createElement("details");
   el.innerHTML="<summary>"+label+"</summary>";
   nodes[0].before(el);el.append(...nodes)
 };
 if($("itemForm")){
   const timing=$("itemTime").closest(".two");
   fold("Costs",$("itemCost").closest(".two"));
   fold("Map location",$("itemLat").closest(".two"),$("locateItem"));
   const type=$("itemType");
   const update=()=>{
     timing.hidden=type.value==="note";
     form.querySelectorAll("details").forEach(el=>el.hidden=timing.hidden)
   };
   type.onchange=update;queueMicrotask(update)
 }else{
   fold("Map location",$("stayLat").closest(".two"),$("findStay"));
   fold("Cost & notes",$("stayCost").closest(".field"),$("stayNote").closest(".field"))
 }
};
