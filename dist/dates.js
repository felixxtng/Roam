// Plan and Preview share the same selection, drag and edge-scroll behaviour.
// Keep the strip mounted when the itinerary changes so layout never moves
// underneath the pointer and snow keeps falling through day changes.
function createDateStrip(host,{preview=false,choose}){
 const active=preview?"picked":"current",key=preview?"dayIndex":"index";
 const reduce=matchMedia("(prefers-reduced-motion: reduce)");
 const cells=[];
 let ds=[],first=0,selected=0,gesture=null,lastWheel=0,blockClick=false;
 host.classList.add("tripStrip");
 host.innerHTML='<button type="button" class="dateArrow" aria-label="Previous day">‹</button><button type="button" class="dateArrow" aria-label="Next day">›</button><span class="dateSnow" aria-hidden="true"></span>';
 const [prev,next,snow]=host.children;
 for(let i=0;i<(preview?20:38);i++){
   const flake=document.createElement("i"),speed=4+Math.random()*5;
   flake.style.cssText="left:"+((i+Math.random())*100/(preview?20:38))+"%;animation-duration:"+speed+"s;animation-delay:"+(-speed*Math.random())+"s;--breeze:"+(Math.random()*18-9)+"px";
   snow.append(flake)
 }
 function position(){
   const slot=cells[selected-first];
   if(!slot||!slot.offsetWidth)return;
   host.style.setProperty("--slot-x",(slot.offsetLeft+slot.offsetWidth/2)+"px");
   host.style.setProperty("--slot-w",slot.offsetWidth+"px")
 }
 function highlight(index){
   selected=index;
   cells.forEach((b,j)=>{
     const picked=j+first===index;
     b.classList.toggle(active,picked);
     b.setAttribute("aria-pressed",String(picked))
   });
   prev.disabled=index===0;next.disabled=index===ds.length-1;
   snow.hidden=!winterScene(ds[index],state.dest);
   position()
 }
 function paint(index,direction=0){
   cells.forEach((b,j)=>{
     const i=first+j,day=ds[i],t=getDate(day);
     b.dataset[key]=i;
     const label=t.toLocaleDateString("en",{weekday:"short"});
     b.querySelector("small").textContent=label;
     b.querySelector("strong").textContent=t.getDate();
     b.setAttribute("aria-label",label+" "+t.getDate()+" "+t.toLocaleDateString("en",{month:"short"}));
     if(!preview){
       b.querySelector(".hasStops").hidden=!state.items.some(p=>p.date===day);
       drop(b,day)
     }
     if(direction&&!reduce.matches)b.querySelector(".dateText").animate(
       [{opacity:.25,translate:direction*16+"px 0"},{opacity:1,translate:"0 0"}],
       {duration:225,easing:"cubic-bezier(.16,.79,.33,1)"})
   });
   highlight(index)
 }
 function render(dates,index){
   if(gesture?.moved&&ds[0]===dates[0]&&ds.length===dates.length)return;
   const count=Math.min(preview||innerWidth<860?5:9,dates.length);
   const rebuild=count!==cells.length||ds[0]!==dates[0]||ds.length!==dates.length;
   ds=dates;
   if(rebuild){
     for(const b of cells)b.remove();
     cells.length=0;
     for(let j=0;j<count;j++){
       const b=document.createElement("button");
       b.type="button";b.className="dateCell";
       b.innerHTML='<span class="dateText"><small></small><strong></strong></span>'+(preview?'':'<i class="hasStops"></i>');
       cells.push(b);host.insertBefore(b,next)
     }
   }
   const old=first;
   if(rebuild)first=Math.max(0,Math.min(ds.length-count,index-Math.floor(count/2)));
   else if(index<first)first=index;
   else if(index>=first+count)first=index-count+1;
   paint(index,rebuild?0:Math.sign(first-old))
 }
 function navigate(index){
   if(!ds[index]||ds[index]===focusDate)return;
   choose(index)
 }
 function edge(g,dir){
   clearTimeout(g.timer);
   if(!dir)return;
   function shift(){
     if(g!==gesture)return;
     const start=Math.max(0,Math.min(ds.length-cells.length,first+dir));
     if(start===first)return;
     first=start;
     paint(first+g.slot,dir);
     g.timer=setTimeout(shift,420)
   }
   g.timer=setTimeout(shift,590)
 }
 function track(e){
   const g=gesture;
   if(!g||e.pointerId!==g.id)return;
   if(!g.moved){
     if(Math.abs(e.clientX-g.x)<4)return;
     g.moved=true;host.classList.add("isDragging");
     if(preview)stopPlay()
   }
   const x=e.clientX;
   const slot=g.centres.reduce((i,c,j)=>Math.abs(c-x)<Math.abs(g.centres[i]-x)?j:i,0);
   if(slot!==g.slot){
     g.slot=slot;highlight(first+slot);
     edge(g,slot===0?-1:slot===cells.length-1?1:0)
   }
 }
 host.addEventListener("pointerdown",e=>{
   blockClick=false;
   if(e.button!==0||gesture||!e.target.closest(".dateCell"))return;
   const button=e.target.closest(".dateCell");
   gesture={id:e.pointerId,x:e.clientX,centres:cells.map(b=>{
     const r=b.getBoundingClientRect();return r.left+r.width/2
   })};
   button.setPointerCapture(e.pointerId)
 });
 host.addEventListener("pointermove",track);
 function finish(e){
   const g=gesture;
   if(!g||g.id!==e.pointerId)return;
   // The last pointermove may have been coalesced into the release event.
   if(e.type==="pointerup")track(e);
   clearTimeout(g.timer);gesture=null;host.classList.remove("isDragging");
   if(!g.moved)return;
   blockClick=true;
   if(e.type==="pointercancel"){render(ds,ds.indexOf(focusDate));return}
   navigate(first+g.slot)
 }
 for(const name of ["pointerup","pointercancel","lostpointercapture"])host.addEventListener(name,finish);
 host.onclick=e=>{
   e.stopPropagation();
   const b=e.target.closest("button");
   if(!b||gesture||blockClick&&e.detail)return;
   navigate(b===prev?selected-1:b===next?selected+1:+b.dataset[key])
 };
 host.onwheel=e=>{
   e.preventDefault();
   if(!gesture&&Date.now()-lastWheel>240){
     lastWheel=Date.now();navigate(selected+Math.sign(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY))
   }
 };
 host.onkeydown=e=>{
   if(!["ArrowRight","ArrowLeft","Home","End"].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   navigate(e.key==="Home"?0:e.key==="End"?ds.length-1:selected+(e.key==="ArrowRight"?1:-1));
   cells[selected-first]?.focus({preventScroll:true})
 };
 new ResizeObserver(()=>{
   if(!host.offsetWidth)return;
   if(ds.length&&cells.length!==Math.min(preview||innerWidth<860?5:9,ds.length))render(ds,selected);
   position()
 }).observe(host);
 return {render}
}
