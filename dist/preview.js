// Project the planned route once. On each camera or clock frame the dashed
// route, travelled portion and rider share one subpixel screen projection.
function previewRoute(stops){
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.classList.add("routeSurface");svg.setAttribute("aria-hidden","true");
 const add=cls=>{
   const path=document.createElementNS(svg.namespaceURI,"path");
   path.setAttribute("class",cls);svg.append(path);return path
 };
 const outline=add("routeOutline"),plan=add("routePlan"),done=add("routeDone");
 leaf.getPane("overlayPane").append(svg);
 const holder=L.DomUtil.create("div","traveller",leaf.getPane("markerPane"));
 const badge=L.DomUtil.create("div","rider",holder);
 const positions=stops.map(p=>leaf.project([p.lat,p.lon],0));
 let index=-1,progress=null,show=false,points=[],prefix=[];
 function progressFrame(){
   if(index<0||!points.length){holder.hidden=true;done.removeAttribute("d");return}
   const end=points[index],start=points[index-1];
   const moving=progress!=null&&start;
   const head=moving?start.add(end.subtract(start).multiplyBy(progress)):end;
   const segment=moving?prefix[index-1]+"L"+head.x+","+head.y:prefix[index];
   done.setAttribute("d",segment);
   holder.hidden=!show;
   holder.style.transform="translate3d("+(head.x-20)+"px,"+(head.y-20)+"px,0)"
 }
 function redraw(){
   const scale=leaf.getZoomScale(leaf.getZoom(),0),origin=leaf.getPixelOrigin();
   points=positions.map(p=>p.multiplyBy(scale).subtract(origin));
   let path="";
   prefix=points.map(({x,y},i)=>path+=(i?"L":"M")+x+","+y);
   outline.setAttribute("d",path);plan.setAttribute("d",path);
   progressFrame()
 }
 leaf.on("zoom viewreset moveend resize",redraw);
 redraw();
 return {
   badge,
   seek(i,f,visible){
     index=i;progress=f;show=visible;progressFrame()
   },
   reset(){
     index=-1;progress=null;holder.hidden=true;badge.replaceChildren();
     svg.classList.remove("playing");done.removeAttribute("d")
   },
   start(){svg.classList.add("playing");redraw()},
   remove(){leaf.off("zoom viewreset moveend resize",redraw);holder.remove();svg.remove()}
 }
}
// Map playback time to local itinerary time. The transport affects screen
// duration, never arrival times or the actual number of travel minutes.
const travelMs={walk:3000,car:4500,train:5000,tram:5000,bus:5000};
// Divide the ten-second base among actual visits and waits, including gaps
// before a fixed booking. Do not charge the clock twice for travel.
function buildReplay(rows){
 const segments=[];
 const push=(index,from,to,moving=false)=>{
   if(to>from||moving)segments.push({index,from,to,moving})
 };
 for(const [i,p] of rows.entries()){
   let arrival=p.begin;
   if(i){
     const last=rows[i-1],depart=last.finish;
     const leg=mapped(last)&&mapped(p)&&(last.lat!==p.lat||last.lon!==p.lon);
     if(leg){
       arrival=Math.min(p.begin,depart+Math.max(0,p.travel));
       push(i,depart,arrival,true)
     }else arrival=depart
   }
   push(i,arrival,p.finish)
 }
 const stationary=segments.reduce((sum,s)=>sum+(s.moving?0:s.to-s.from),0);
 if(!stationary){
   const end=rows.at(-1).finish;
   segments.push({index:rows.length-1,from:end,to:end,moving:false})
 }
 let duration=0;
 for(const part of segments){
   part.start=duration;
   part.ms=part.moving?(travelMs[rows[part.index].mode]??5000):
     stationary?10000*(part.to-part.from)/stationary:10000;
   duration+=part.ms
 }
 function moment(elapsed){
   const part=segments.find(s=>elapsed<s.start+s.ms);
   if(!part)return {at:rows.at(-1).finish,index:rows.length-1};
   const fraction=Math.max(0,(elapsed-part.start)/part.ms);
   // Ease into and out of each journey without changing the arrival time.
   const progress=part.moving?fraction*fraction*fraction*(10+fraction*(6*fraction-15)):undefined;
   return {index:part.index,at:part.from+(part.to-part.from)*fraction,progress,remaining:part.start+part.ms-elapsed}
 }
 return {duration,moment}
}
const PreviewUI=(()=>{
 const rail=$("previewDates"),list=$("previewTimeline"),clockBox=$("localTime");
 const legInfo=document.createElement("span"),meter=document.createElement("i");
 legInfo.className="legInfo";legInfo.title="Estimated straight-line distance";meter.className="dayMeter";
 clockBox.append(legInfo,meter);
 let editor;
 const previewDates=createDateStrip(rail,{preview:true,choose:switchDay});
 const distance=p=>p.km==null?"":p.km===0&&p.travel?"<50 m":p.km<1?Math.round(p.km*1000)+" m":p.km+" km";
 const summary=rows=>{
   const total=prop=>timeText(rows.reduce((sum,p)=>sum+(+p[prop]||0),0)).trim();
   $("previewDescription").textContent=rows.length?total("duration")+" planned · "+total("travel")+" travel ":"This day is open."
 };
 function facts(p){
   return [p.travel?timeText(p.travel).trim()+" · "+modeName[p.mode]:"",p.address,p.notes,p.clash?"Timing conflict":"",mapped(p)?"":"Location missing"].filter(Boolean).join(" · ")
 }
 function render(rows,ds,k){
   editor=null;summary(rows);
   previewDates.render(ds,k);
   let pin=-1;
   list.innerHTML=rows.map((p,i)=>{
     const target=mapped(p)?' data-preview-step="'+(++pin)+'"':' disabled';
     const time=p.role==="End"?'<time>'+p.when+'</time>':'<button class="editClock" data-time-row="'+i+'" title="Edit time">'+p.when+'</button>';
     return '<div class="stepShell" '+(p.num?'data-order="'+esc(p.id)+'"':'')+'>'+(p.num?grip(p.id):'')+
       '<div class="preview-step"><button class="step-num" aria-label="Show '+esc(p.title)+' on map"'+target+'>'+(p.num||p.role)+'</button>'+
       '<div class="stopText">'+time+'<button class="stopTitle"'+target+'>'+esc(p.title)+'</button><small>'+esc(facts(p))+'</small></div></div></div>'
   }).join("")+(rows.some(p=>p.num)?"":'<p>Add activities on the planning board.</p>');
   list.scrollTop=0
 }
 function select(i,p){
   list.querySelectorAll(".preview-step").forEach((step,j)=>{
     step.classList.toggle("playing",i===j);
     if(i===j&&step.offsetWidth)step.scrollIntoView({block:"nearest"})
   });
   legInfo.textContent=p?.km?modeName[p.mode]+" · "+distance(p):""
 }
 // Edit the timestamp in place. Preserve automatic starts when only the end changes.
 function closeEditor(apply){
   if(!editor)return;
   const {box,button,row,index}=editor;
   editor=null;
   const [start,end]=box.querySelectorAll("input");
   if(apply&&(!finishClock(start)||end&&!finishClock(end)))apply=false;
   button.hidden=false;box.remove();
   if(!apply||!start.value||(end&&!end.value))return;
   const startChanged=start.value!==clock(row.begin).slice(0,5);
   if(!startChanged&&(!end||end.value===clock(row.finish).slice(0,5)))return;
   if(row.role==="Start")(state.depart??={})[focusDate]=start.value;
   else{
     const item=state.items.find(p=>p.id===row.id);
     if(!item)return;
     if(startChanged)item.time=start.value;
     item.duration=(minutes(end.value)-minutes(start.value)+1440)%1440
   }
   save();
   const rows=dayPlan();summary(rows);
   list.querySelectorAll(".stopText").forEach((el,j)=>{
     el.querySelector("time,.editClock").textContent=rows[j].when;
     el.querySelector("small").textContent=facts(rows[j])
   });
   $("playTrip").disabled=!rows.some(mapped)||!rows.some(p=>p.num)||rows.at(-1).finish<=rows[0].begin;
   Sky.seek(rows[index].begin);select(index,rows[index])
 }
 list.addEventListener("click",e=>{
   const button=e.target.closest("[data-time-row]");if(!button)return;
   closeEditor(true);stopPlay();
   const index=+button.dataset.timeRow,row=dayPlan()[index];
   const box=document.createElement("div");box.className="clockPair";
   const field=(label,value)=>'<label>'+label+'<input '+clockAttributes+' value="'+clock(value).slice(0,5)+'"></label>';
   box.innerHTML=field(row.role?"Departure":"Start",row.begin)+(row.role?"":field("End",row.finish));
   button.hidden=true;button.after(box);editor={box,button,index,row};
   const [start,end]=box.querySelectorAll("input");
   if(end){
     let touched=false;
     end.oninput=()=>touched=true;
     start.oninput=()=>{const value=parseClock(start.value);if(value&&!touched)end.value=clock(minutes(value)+(+row.duration||0)).slice(0,5)}
   }
   box.onkeydown=ev=>{
     if(["Escape","Enter"].includes(ev.key)){
       ev.preventDefault();ev.stopPropagation();closeEditor(ev.key==="Enter");button.focus()
     }
   };
   box.onfocusout=()=>requestAnimationFrame(()=>{if(editor?.box===box&&!box.contains(document.activeElement))closeEditor(true)});
   start.focus();box.scrollIntoView({block:"nearest"})
 });
 document.addEventListener("pointerdown",e=>{
   if(editor&&!editor.box.contains(e.target))closeEditor(true)
 },true);
 // Each glyph has a distinct silhouette even during a short leg.
 const icons={
   walk:'<circle cx="13" cy="4" r="2.1" fill="currentColor" stroke="none"/><path d="m12 8-1 6"/><path class="strideA" d="m11 14-2 4-4 2"/><path class="strideB" d="m11 14 5 2 2 5"/><path class="reach" d="m6 13 2-4 4-1 3 4 4 1"/>',
   car:'<path class="ride" d="M3 16v-5l3-1 3-4h6l4 5 2 1v4h-2m-4 0H9m-4 0H3M7 10h11m-6-4v4"/><circle cx="7" cy="16" r="2"/><circle cx="17" cy="16" r="2"/>',
   bus:'<rect class="ride" x="2" y="5" width="20" height="12" rx="3"/><path d="M3 11h18M8 6v5m6-5v5"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
   train:'<rect class="ride" x="5" y="3" width="14" height="15" rx="4"/><path d="M5 11h14M12 4v7M8 18l-3 4m11-4 3 4M9 14h.1m5.9 0h.1"/>',
   tram:'<path d="M3 2h18m-12 0 3 4m3-4-3 4M5 12h14m-10 3h.1m5.9 0h.1M8 19l-2 3m10-3 2 3"/><rect class="ride" x="5" y="6" width="14" height="13" rx="3"/>'
 };
 // Keep the route in the unobstructed part of the screen. The framed
 // journey and the closer arrival view both run within the timed leg.
 function replayCamera(targets,automatic=true){
   const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
   let active=automatic,approaching=false,arrivalZoom=16.5,approachMs=0;
   function move(point,z,ms){
     if(!active||still)return;
     const pad=padding();
     pad.bottom=Math.max(pad.bottom,innerWidth<=700?122:60);
     pad.top=Math.max(pad.top,innerWidth<=700?0:142);
     const offset=L.point((pad.right-pad.left)/2,(pad.bottom-pad.top)/2);
     const target=leaf.unproject(leaf.project(point,z).add(offset),z);
     if(targets){targets.push({target,z});return}
     if(Math.abs(leaf.getZoom()-z)<.05&&leaf.latLngToContainerPoint(target).distanceTo(leaf.getSize().divideBy(2))<5)return;
     streetLayer?.blend(target,z);
     leaf.flyTo(target,z,{duration:ms/1000})
   }
   function leg(from,p){
     if(still||!active)return;
     const bounds=L.latLngBounds([from.lat,from.lon],[p.lat,p.lon]);
     const size=leaf.getSize(),pad=padding(),mobile=innerWidth<=700;
     const space=L.point(Math.min(size.x-95,pad.left+pad.right+(mobile?64:158)),
       Math.min(size.y-85,Math.max(pad.top,mobile?0:142)+(mobile?122:60)+(mobile?54:112)));
     const fit=leaf.getBoundsZoom(bounds,false,space);
     const zoom=Math.max(4,Math.min(17.25,fit));
     arrivalZoom=Math.min(18,Math.max(zoom+1,Math.min(16.5,zoom+3.5)));
     const time=travelMs[p.mode]??5000;
     approachMs=Math.min(1050,time*.25);
     approaching=false;
     const center=leaf.unproject(leaf.project(bounds.getNorthWest(),zoom).add(leaf.project(bounds.getSouthEast(),zoom)).divideBy(2),zoom);
     move(center,zoom,Math.min(1060,time*.26))
   }
   function arrive(p,remaining){
     if(approaching||remaining>approachMs)return;
     approaching=true;
     move([p.lat,p.lon],arrivalZoom,Math.max(80,remaining-65))
   }
   function stay(p){
     if(mapped(p)&&!approaching)move([p.lat,p.lon],arrivalZoom,740)
   }
   if(targets)return {leg,arrive,stay};
   function pause(){active=false;leaf.stop();streetLayer?.releaseOverview()}
   const el=leaf.getContainer();
   el.addEventListener("pointerdown",pause);
   el.addEventListener("wheel",pause,{passive:true});
   function release(){
     el.removeEventListener("pointerdown",pause);
     el.removeEventListener("wheel",pause);
     if(active)leaf.stop();
     streetLayer?.releaseOverview()
   }
   return {leg,arrive,stay,release}
 }
 let camera,preparation;
 function stop(){
   preparation?.abort();preparation=null;
   camera?.release();camera=null;
   leafRoute?.reset();
   legInfo.textContent="";clockBox.classList.remove("running");

 }
 async function play(rows){
   const points=rows.filter(mapped);
   if(!points.length)return;
   const conflict=rows.findIndex(p=>p.clash);
   if(conflict!==-1){
     select(conflict,rows[conflict]);
     toast("Check the start time at "+rows[conflict].title+" — there isn’t enough travel time.");
     return
   }
   stop();showLeaf();fitPreview(points);
   let automatic=false;
   // Plan camera targets with exactly the same padding and zoom as playback.
   if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
     const frames=[{target:leaf.getCenter(),z:leaf.getZoom()}],scout=replayCamera(frames);
     rows.forEach((p,i)=>{
       const prev=rows[i-1];
       if(!mapped(p))return;
       if(mapped(prev)&&(p.lat!==prev.lat||p.lon!==prev.lon)){
         scout.leg(prev,p);scout.arrive(p,0)
       }else scout.stay(p)
     });
     preparation=new AbortController();
     const {signal}=preparation;
     $("playTrip").textContent="Preparing map…";playTimer=-1;
     try{automatic=await streetLayer.prepare(frames,signal)}
     catch(err){console.warn("Preview will use the current map",err)}
     if(signal.aborted)return;
     preparation=null
   }
   if(automatic)streetLayer?.holdOverview();
   camera=replayCamera(null,automatic);
   $("playTrip").textContent="■ Stop";
   clockBox.classList.add("running");
   const total=rows.some(p=>p.km!=null)?distance({km:+rows.reduce((n,p)=>n+(p.km||0),0).toFixed(1)})+" total":"";
   const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
   const badge=leafRoute.badge;
   const indices=[];
   let last=-1;
   for(const row of rows)indices.push(mapped(row)?++last:last);
   leafRoute.start();
   const replay=buildReplay(rows);
   const started=performance.now();

   let previous="";
   function tick(now){
     const elapsed=Math.max(0,now-started),f=Math.min(1,elapsed/replay.duration);
     const {at,index,progress,remaining}=replay.moment(elapsed);
     const p=rows[index],from=rows[index-1],moving=progress!=null&&mapped(from)&&mapped(p);
     Sky.set(at);
     meter.style.transform="scaleX("+f+")";
     const key=index+"-"+moving;
     if(key!==previous){
       previous=key;
       select(index,p);Pins.select(mapped(p)?p:null);
       if(moving){
         camera.leg(from,p);
         legInfo.textContent=modeName[p.mode]+" · "+distance(p)+" · "+timeText(p.travel).trim();
         badge.className="rider "+(from.lon>p.lon?"reverse":"");
         badge.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(icons[p.mode]||icons.car)+'</svg>';
       }else{
         camera.stay(p);
         badge.innerHTML="";badge.style.translate="";badge.className="rider resting";
         legInfo.textContent=p.role==="Start"?total:p.role==="End"?"Arrived":p.title;
       }
     }
     if(moving)camera.arrive(p,remaining);
     leafRoute.seek(indices[index],moving?(reduced?1:progress):null,mapped(p));
     if(f<1)playTimer=requestAnimationFrame(tick);
     else{
       stopPlay();
       legInfo.textContent=total
     }
   }
   tick(started)
 }
 return {render,select,stop,play}
})();
