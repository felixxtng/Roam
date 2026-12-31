"use strict";
const $=id=>document.getElementById(id), esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])), uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const defaults={dest:MEL,start:"2027-08-09",end:"2027-08-25",stays:[MONASH],saved:[],items:[],notes:"",custom:[],origin:"monash",dayBudget:0,tripBudget:0};
let state;try{state={...defaults,...JSON.parse(localStorage.getItem("roam-v2")||"{}")}}catch{state=structuredClone(defaults)}
// Update only unchanged catalogue positions in existing drafts. Custom locations stay intact.
const previousCoords={"buller": [-37.145, 146.45], "penguin": [-38.508, 145.149], "puffing": [-37.909, 145.354], "steps": [-37.89, 145.311], "brighton": [-37.9197, 144.9862], "lake": [-37.495, 145.874], "ngv": [-37.8225, 144.9687], "market": [-37.8076, 144.9568], "federation": [-37.8179, 144.9691], "garden": [-37.8302, 144.9796], "museum": [-37.8032, 144.9717], "healesville": [-37.682, 145.531]};
for(const item of [...state.saved,...state.items]){
 const id=item.placeId||item.id,old=previousCoords[id];
 if(old&&item.lat===old[0]&&item.lon===old[1]){
   const place=data.find(p=>p.id===id);
   if(place){item.lat=place.lat;item.lon=place.lon}
 }
}
let initialFlight,interacted=false,detailPlace;
let fallback=false,leaf=null,leafTiles=null,leafRoute=null,globeMode=false,globeLat=0,globeLon=0,globeZoom=1.4,texture=null;
let currentView="explore",cat="All",mode="any",remote=[],remoteLoading=false,selectedId=null,map,mapLoaded=false,mapKind="street",playTimer=null,searchTimer,searchSeq=0,selectedDay=null;
const save=()=>{window.trackDraft?.();localStorage.setItem("roam-v2",JSON.stringify(state));$("cartCount").textContent=state.saved.length};
const toast=s=>{$("toast").textContent=s;$("toast").hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$("toast").hidden=true,2200)};
const money=(n,c=state.dest.currency)=>n==null?"Price unknown":Number(n)===0?"Free":(c==="AUD"?"A$":c?c+" ":"")+Number(n).toLocaleString("en",{maximumFractionDigits:2});
const isMel=()=>Streets.inMel(state.dest.lon,state.dest.lat);
const getDate=s=>new Date(s+"T12:00:00"),fmt=s=>getDate(s).toLocaleDateString("en-AU",{day:"numeric",month:"short"}),longDate=s=>getDate(s).toLocaleDateString("en-AU",{weekday:"short",day:"numeric",month:"short"});
const days=()=>{let a=[],d=getDate(state.start),end=getDate(state.end);while(d<=end&&a.length<120){a.push(d.toISOString().slice(0,10));d.setDate(d.getDate()+1)}return a};
const season=(date=state.start,lat=state.dest.lat)=>{let month=getDate(date).getMonth()+1,south=lat<0;return [12,1,2].includes(month)?south?"Summer":"Winter":[3,4,5].includes(month)?south?"Autumn":"Spring":[6,7,8].includes(month)?south?"Winter":"Summer":south?"Spring":"Autumn"};
const origin=()=>state.stays.find(s=>s.id===state.origin&&Number.isFinite(s.lat)&&Number.isFinite(s.lon))||state.dest;
const deg=x=>x*Math.PI/180;
function dist(a,b){let h=Math.sin(deg(b.lat-a.lat)/2)**2+Math.cos(deg(a.lat))*Math.cos(deg(b.lat))*Math.sin(deg(b.lon-a.lon)/2)**2;return Math.round(6371*2*Math.asin(Math.min(1,Math.sqrt(h)))*10)/10}
function travel(p,m=mode){let km=dist(currentView==="board"&&base?base:origin(),p),modes=[...(p.modes||["car","train","bus","tram"])];if(km<=8)modes.push("walk");let choices=m==="any"?modes:modes.includes(m)?[m]:[];if(!choices.length)return null;const time={walk:Math.round(km*14),car:Math.round(km*1.36+8),bus:Math.round(km*2.25+20),train:Math.round(km*1.65+18),tram:Math.round(km*4+15)};let mt=choices.sort((a,b)=>time[a]-time[b])[0];if(mt==="walk"&&km>8)return null;let cost=mt==="walk"?0:mt==="car"?Math.round(km*.65):isMel()?12:null; if(isMel()&&p.id==="buller"&&mt==="bus"){time.bus=270;cost=100}if(isMel()&&p.id==="penguin"&&mt==="bus"){time.bus=200;cost=18}if(isMel()&&p.id==="penguin"&&mt==="car"){time.car=110;cost=60}return {mode:mt,min:Math.max(3,time[mt]),km,cost}}
const timeText=mins=>mins>=60?Math.floor(mins/60)+"h "+(mins%60?mins%60+"m":""):mins+" min";
const modeName={any:"Any",train:"Train",bus:"Bus",tram:"Tram",walk:"Walk",car:"Car"};
const allPlaces=()=>[...new Map([...state.saved,...state.custom,...(isMel()?data:[])].filter(p=>p&&p.lat!=null&&p.lon!=null).map(p=>[p.id,p])).values()];
function localPlaces(m){
 // A saved venue may also be present in the editorial sample under a
 // different ID. Keep saved IDs addressable and show just one nearby result.
 const byName=new Map();
 const curated=allPlaces().filter(p=>{
   const name=p.name.trim().toLowerCase(),near=byName.get(name)||[];
   if(near.some(q=>dist(q,p)<.1))return false;
   near.push(p);byName.set(name,near);return true
 });
 const ids=new Set(curated.map(p=>p.id));
 const names=new Map(curated.map(p=>[p.name.toLowerCase(),p]));
 const matches=Streets.rows(m).filter(p=>{
   const q=names.get(p.name.toLowerCase());
   return !ids.has(p.id)&&(!q||dist(q,p)>=.4)
 });
 return curated.concat(matches)
}
const itemTotal=i=>(+i.cost||0)+(+i.transportCost||0);
const getPlace=id=>allPlaces().find(p=>p.id===id)||Streets.rows(leaf).find(p=>p.id===id)||Streets.rows(mini).find(p=>p.id===id)||(chosen?.id===id?chosen:detailPlace?.id===id?detailPlace:null);
const isSaved=id=>state.saved.some(p=>p.id===id);
const budgetMoney=n=>n===0?(state.dest.currency==="AUD"?"A$0":(state.dest.currency||"")+" 0"):money(n);
const priceLabel=p=>p.price===0?(["buller","lake","yarra","daylesford"].includes(p.id)?"Free area · extras":"Free"):p.price==null?"Price unknown":money(p.price,p.currency);
const photo=p=>p.photo?"<img loading='lazy' src='photos/"+esc(p.photo)+".jpg' alt='' onerror='this.remove()'>":p.img?"<img loading='lazy' src='"+esc(p.img)+"' alt='' onerror='this.remove()'>":"";
function categoryButtons(){$("categories").innerHTML=[...new Set([...Streets.categoryNames,...Object.keys(CAT)])].map(c=>"<button class='chip "+(cat===c?"active":"")+"' data-cat='"+c+"'>"+Pins.key(c)+esc(c)+"</button>").join("");$("transportOptions").innerHTML=Object.entries(modeName).map(([k,v])=>"<button class='chip "+(mode===k?"active":"")+"' data-mode='"+k+"'>"+v+"</button>").join("")}
function refreshTripLabels(){$("destName").textContent=state.dest.name;$("destCountry").textContent=state.dest.region||state.dest.country||"";$("dateLabel").textContent=fmt(state.start)+" – "+fmt(state.end)+" "+getDate(state.end).getFullYear();$("originLabel").textContent=origin().name.replace(" · Clayton","");window.updateTripChip?.();const s=season();$("seasonBanner").innerHTML="<span class='weather'>"+({Winter:"❄",Summer:"☀",Spring:"✿",Autumn:"◈"}[s])+"</span><div><strong>"+s+" in "+esc(state.dest.name)+"</strong>"+(isMel()&&s==="Winter"?"Snow trips, cosy galleries & winter walks":"Explore experiences suitable for your travel dates")+"</div>";$("dayBudget").value=state.dayBudget||"";$("tripBudget").value=state.tripBudget||"";save()}
function getFiltered(){const query=$("localSearch").value.toLowerCase().trim();let distance=+$("distance").value,time=+$("time").value,price=+$("price").value,seasonal=$("seasonOnly").checked,viewport=$("viewportOnly").checked;let total=state.items.reduce((a,i)=>a+itemTotal(i),0)+state.stays.reduce((a,s)=>a+(+s.cost||0),0);const visible=viewport&&mapLoaded&&!globeMode?leaf.getBounds():null;let arr=localPlaces(leaf).filter(p=>{if(visible&&!visible.contains([p.lat,p.lon]))return false;
 if(query&&!(p.brand?shopMatches(p,query):[p.name,p.tag,p.desc,p.cat].some(v=>v?.toLowerCase().includes(query))))return false;if(!query&&!isSaved(p.id)&&cat==="All"&&!p.regional&&(leaf?.getZoom()||12)>=13&&Streets.placeRank(p)>leaf.getZoom())return false;if(cat!=="All"&&!Pins.matches(p.cat,cat))return false;let t=travel(p);if(!t||t.km>distance||t.min>time)return false;if(seasonal&&p.season!==season().toLowerCase())return false;if(p.cat==="Winter"&&season()!=="Winter"&&cat!=="Winter")return false;if(p.price!=null&&(p.price>price||state.dayBudget&&p.price+(t.cost||0)>state.dayBudget||state.tripBudget&&p.price+(t.cost||0)>Math.max(0,state.tripBudget-total)))return false;if(p.price==null&&(price<300||state.dayBudget||state.tripBudget))return false;return true});let sort=$("sort").value;
const start=origin(),km=new Map(arr.map(p=>[p,dist(start,p)]));
if(sort==="distance")arr.sort((a,b)=>km.get(a)-km.get(b));else if(sort==="price")arr.sort((a,b)=>(a.price??99999)-(b.price??99999));else if(sort==="time")arr.sort((a,b)=>travel(a).min-travel(b).min);else arr.sort((a,b)=>Number(!!a.regional)-Number(!!b.regional)||Streets.placeRank(a)-Streets.placeRank(b)||(a.prominence||0)-(b.prominence||0)||km.get(a)-km.get(b));return arr}
function renderExplore(){
 window.updateFilters?.();const arr=getFiltered();
 const container=$("activityList");
 let count=0;
$("distValue").textContent=$("distance").value+" km";$("timeValue").textContent=timeText(+$("time").value);$("priceValue").textContent=money(+$("price").value);$("filterSummary").textContent=modeName[mode]+" · "+$("distance").value+" km";$("resultCount").textContent=remoteLoading?"Finding places…":arr.length+" places";const card=p=>{if(window.placeCard)return window.placeCard(p);let t=travel(p);return "<article class='activity-card "+(p.photo?"":"slim")+"' data-place='"+esc(p.id)+"' role='button' tabindex='0'><div class='thumb'>"+(CAT[p.cat]||"•")+photo(p)+"</div><div class='activity-info'><div class='category'>"+Pins.key(p.cat)+esc(p.cat)+(p.season===season().toLowerCase()?" · "+season()+" pick":"")+"</div><h3>"+esc(p.name)+"</h3><p>"+t.km+" km · "+timeText(t.min)+" "+modeName[t.mode].toLowerCase()+"<br>"+esc(p.tag||"Nearby attraction")+"</p><div class='price'>"+esc(priceLabel(p))+(t.cost!=null?" · "+money(t.cost)+" transport est.":"")+"</div></div><button class='save-icon "+(isSaved(p.id)?"is-saved":"")+"' aria-label='"+(isSaved(p.id)?"Remove from saved":"Save place")+"' data-save='"+esc(p.id)+"'>"+(isSaved(p.id)?"♥":"♡")+"</button></article>"};
 function more(){
   const next=arr.slice(count,count+45);
   count+=next.length;
   container.insertAdjacentHTML("beforeend",next.map(card).join(""));
 }
 container.innerHTML=arr.length?"":"<div class='empty'>"+(remoteLoading?"Discovering real places nearby…":"Zoom closer for neighbourhoods and shops, or reset filters.")+"</div>";container.scrollTop=0;
 more();
 container.onscroll=()=>{if(count<arr.length&&container.scrollTop+container.clientHeight+300>=container.scrollHeight)more()};
 if(currentView==="explore"&&mapLoaded)renderMarkers(Streets.spread(leaf,arr))
}
function toggleSave(id){const p=getPlace(id);if(!p)return;if(isSaved(id)){state.saved=state.saved.filter(x=>x.id!==id);toast("Removed from saved places")}else{state.saved.push({...p});toast("Added to your saved places")}save();renderExplore();if(currentView==="board")renderBoard()}
const setView=v=>{clearTimeout(initialFlight);stopPlay();currentView=v;if(v!=="preview")Sky.leave();document.body.dataset.view=v;window.onRoamView?.(v);document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.view===v));$("board").hidden=v!=="board";$("explore").hidden=v==="board";$("discovery").hidden=v!=="explore";$("previewPanel").hidden=v!=="preview";$("reopen").hidden=true;if(v==="board"){renderBoard();}else{requestAnimationFrame(()=>{if(currentView!==v)return;map?.resize();Streets.refresh(leaf);if(v==="preview")renderPreview();else{renderExplore();clearRoute()}})}window.scrollTo(0,0)};
function modal(html,fn){$("overlay").classList.remove("venue");$("modal").innerHTML=html;$("overlay").hidden=false;$("modal").querySelectorAll("[data-close]").forEach(b=>b.onclick=closeModal);if(fn)fn();window.foldFields?.()}
function closeModal(){$("overlay").classList.remove("venue");$("overlay").hidden=true;$("modal").innerHTML=""}
const mh=t=>"<div class='modal-head'><h2>"+esc(t)+"</h2><button class='icon-button' data-close aria-label='Close'>×</button></div>";
// Store one canonical local clock value regardless of the device locale.
function parseClock(raw){
 const value=raw.trim().toLowerCase().replace(/\s+/g,"");
 const parts=value.match(/^(?:(\d{1,2})(?::|\.)(\d{2})|(\d{1,2})(\d{2})?)(am|pm)?$/);
 if(!parts)return "";
 let hour=Number(parts[1]??parts[3]),min=Number(parts[2]??parts[4]??0);
 if(min>59||hour>23||parts[5]&&(hour<1||hour>12))return "";
 if(parts[5])hour=hour%12+(parts[5]==="pm"?12:0);
 return String(hour).padStart(2,"0")+":"+String(min).padStart(2,"0")
}
const clockAttributes='type="text" data-clock inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="10" placeholder="HH:MM"';
function finishClock(field){
 const value=parseClock(field.value);
 if(!value){
   field.value=field.dataset.lastClock||field.defaultValue;
   toast("Enter a time like 0930 or 09:30");
   return false
 }
 field.value=value;field.dataset.lastClock=value;return true
}
document.addEventListener("focusin",e=>{
 const field=e.target;
 if(field.matches("input[data-clock]")){field.dataset.lastClock=field.value;field.select()}
});
document.addEventListener("change",e=>{
 if(e.target.matches("input[data-clock]")&&!finishClock(e.target))e.stopImmediatePropagation()
},true);
document.addEventListener("keydown",e=>{
 const field=e.target;
 if(!field.matches("input[data-clock]")||field.closest(".clockPair"))return;
 if(e.key==="Escape"){e.stopPropagation();field.value=field.dataset.lastClock||field.defaultValue}
 if(e.key==="Enter"||e.key==="Escape"){e.preventDefault();field.blur()}
});
const formField=(label,id,type,value,extra="")=>"<div class='field'><label for='"+id+"'>"+esc(label)+"</label><input id='"+id+"' "+(type==="time"?clockAttributes:"type='"+type+"'")+" value='"+esc(value??"")+"' "+extra+"></div>";
const optionsDates=(selected="")=>"<option value=''>Unscheduled</option>"+days().map(d=>"<option value='"+d+"' "+(d===selected?"selected":"")+">"+longDate(d)+"</option>").join("");
function showDetail(id){clearTimeout(initialFlight);const p=getPlace(id);if(!p)return;detailPlace=p;selectedId=id;window.hidePeek?.();const t=travel(p)||travel(p,"any");if(mapLoaded&&currentView==="explore"){Pins.schedule();map.flyTo({center:[p.lon,p.lat],zoom:Math.max(map.getZoom(),fallback?13:12),duration:850,padding:innerWidth>700?{left:Math.min(410,innerWidth*.43),right:65,top:85,bottom:40}:{left:28,right:28,top:90,bottom:innerHeight*.52}})}
 let dir="https://www.google.com/maps/dir/?api=1&origin="+encodeURIComponent(origin().lat+","+origin().lon)+"&destination="+encodeURIComponent(p.lat+","+p.lon)+"&travelmode="+(t?.mode==="car"?"driving":t?.mode==="walk"?"walking":"transit");
 modal(mh(p.name)+"<div class='thumb' style='width:100%;height:160px'>"+(CAT[p.cat]||"•")+photo(p)+"</div><div class='detail-data'><span>"+esc(priceLabel(p))+"</span>"+(t?"<span>"+t.km+" km straight-line</span><span>"+timeText(t.min)+" "+modeName[t.mode]+" est.</span><span>"+(t.cost==null?"Transport price unknown":money(t.cost)+" transport est.")+"</span>":"")+"</div><p>"+esc(p.desc||p.tag||"")+"</p><div class='routes-info'>Travel times and transport prices are planning estimates from "+esc(origin().name)+", not live journeys. Attraction prices may change; check official information for your dates.</div><p><a class='source-link' href='"+esc(p.url||"https://en.wikipedia.org/wiki/"+encodeURIComponent(p.name))+"' target='_blank' rel='noopener'>Attraction information</a> · <a class='source-link' href='"+dir+"' target='_blank' rel='noopener'>Route & actual transfers</a>"+(p.wiki?" · <a class='source-link' href='https://en.wikipedia.org/wiki/"+encodeURIComponent(p.wiki.replaceAll(" ","_"))+"' target='_blank' rel='noopener'>Wikipedia</a>":"")+" · <a class='source-link' href='credits.html' target='_blank'>Image credits</a></p><div class='field'><label>Add directly to a day</label><select id='detailDay'>"+optionsDates(selectedDay)+"</select></div><div class='modal-actions'><button id='detailSave' class='btn'>"+(isSaved(id)?"♥ Saved":"♡ Save idea")+"</button><button id='detailAdd' class='primary'>Add to plan</button></div>",()=>{$("detailSave").onclick=()=>{toggleSave(id);$("detailSave").textContent=isSaved(id)?"♥ Saved":"♡ Save idea"};$("detailAdd").onclick=()=>{if(!isSaved(id))state.saved.push({...p});const date=$("detailDay").value;if(date)addPlaceToDay(id,date);else{save();renderExplore();toast("Saved for later planning")}closeModal()}});window.presentPlace?.(p)
}
function addPlaceToDay(id,date){const p=getPlace(id);if(!p||!date)return;const chosenMode=currentView==="explore"?mode:"any";const t=travel(p,chosenMode);state.items.push({id:uid(),type:"activity",title:p.name,address:p.address||"",cat:p.cat,placeId:id,lat:p.lat,lon:p.lon,date,time:"",duration:60,cost:p.price??0,notes:"",transport:chosenMode==="any"?"":chosenMode,travelTime:t?.min||0,transportCost:t?.cost??0,unknownCost:p.price==null});save();if(currentView==="board")renderBoard();if(currentView==="preview")renderPreview();renderExplore();toast("Added to "+fmt(date))}
function tripSettings(){modal(mh("Trip settings")+"<form id='tripForm'><div class='two'>"+formField("Start date","tripStart","date",state.start,"required")+formField("End date","tripEnd","date",state.end,"required")+"</div><div class='two'>"+formField("Daily budget ("+(state.dest.currency||"local")+")","tripDaily","number",state.dayBudget||"","min='0' placeholder='Optional'")+formField("Trip budget","tripTotal","number",state.tripBudget||"","min='0' placeholder='Optional'")+"</div><p class='small muted'>Dates update seasonal suggestions. Existing planned items remain saved even if dates change.</p><div class='modal-actions'><button type='button' class='btn' data-close>Cancel</button><button class='primary'>Save trip</button></div></form>",()=>{$("tripForm").onsubmit=e=>{e.preventDefault();let s=$("tripStart").value,en=$("tripEnd").value;if(en<s){toast("End date must follow start date");return}state.start=s;state.end=en;state.dayBudget=+$("tripDaily").value;state.tripBudget=+$("tripTotal").value;save();refreshTripLabels();closeModal();renderExplore();if(currentView==="board")renderBoard();else if(currentView==="preview")renderPreview()}})}
function originModal(){modal(mh("Starting point")+"<p class='muted'>Discover attractions from your destination or a saved accommodation.</p><div class='field'><label>Calculate from</label><select id='originChoice'><option value='destination'>"+esc(state.dest.name)+" city centre</option>"+state.stays.filter(s=>s.lat!=null&&s.lon!=null).map(s=>"<option value='"+esc(s.id)+"' "+(state.origin===s.id?"selected":"")+">"+esc(s.name)+"</option>").join("")+"</select></div><p class='small muted'>You can add optional stays on the planning board.</p><div class='modal-actions'><button class='btn' id='originStay'>Add accommodation</button><button class='primary' id='setOrigin'>Apply</button></div>",()=>{$("originStay").onclick=()=>stayModal();$("setOrigin").onclick=()=>{state.origin=$("originChoice").value;save();refreshTripLabels();renderExplore();closeModal()}})}
function cart(){modal(mh("Saved places · "+state.saved.length)+"<p class='muted'>Collect inspiration here before assigning places to dates.</p><div>"+(state.saved.length?state.saved.map(p=>"<div class='cart-row'><div><b>"+esc(p.name)+"</b><p>"+esc(p.cat)+" · "+esc(priceLabel(p))+"</p></div><button data-remove='"+esc(p.id)+"'>Remove</button></div>").join(""):"<div class='empty'>Nothing saved yet. Tap the heart on an attraction to collect it.</div>")+"</div><div class='modal-actions'><button class='btn' data-close>Keep exploring</button><button class='primary' id='cartBoard'>Planning board</button></div>",()=>{document.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{toggleSave(b.dataset.remove);cart()});$("cartBoard").onclick=()=>{closeModal();setView("board")}})}
function renderBoard(){let ds=days(),amount=state.items.reduce((a,i)=>a+itemTotal(i),0)+state.stays.reduce((a,i)=>a+(+i.cost||0),0);$("boardTitle").textContent=state.dest.name+" trip";$("boardSubtitle").textContent=fmt(state.start)+" – "+fmt(state.end)+" "+getDate(state.end).getFullYear()+" · "+ds.length+" days · "+season();let booked=ds.filter(d=>state.stays.some(s=>d>=s.start&&d<s.end)).length;let scheduled=state.items.filter(i=>ds.includes(i.date));$("boardMetrics").innerHTML=[["Trip days",ds.length],["Planned items",scheduled.length],["Nights covered",booked],["Estimated spend",budgetMoney(amount)]].map(([label,value])=>"<div class='metric'><span>"+label+"</span><b>"+esc(value)+"</b></div>").join("");$("boardSavedCount").textContent=state.saved.length;$("savedList").innerHTML=state.saved.length?state.saved.map(p=>"<div class='saved-tile' draggable='true' data-drag-place='"+esc(p.id)+"'><b>"+esc(p.name)+"</b><p>"+esc(p.cat)+" · "+esc(priceLabel(p))+"</p><button class='remove-small' data-un-save='"+esc(p.id)+"' title='Remove saved place'>×</button><select aria-label='Assign "+esc(p.name)+" to day' data-assign='"+esc(p.id)+"'><option value=''>Add to a day…</option>"+ds.map(d=>"<option value='"+d+"'>"+longDate(d)+"</option>").join("")+"</select></div>").join(""):"<div class='empty'>Save places from Explore to build your collection.</div>";$("stays").innerHTML=state.stays.length?state.stays.map(s=>"<div class='stay-card'><b>⌂ "+esc(s.name)+"</b><p>"+fmt(s.start)+" – "+fmt(s.end)+" · "+(s.cost?money(s.cost):"Cost not set")+"</p><button data-edit-stay='"+esc(s.id)+"'>Edit stay</button></div>").join(""):"<div class='empty'>No accommodation needed to start.</div>";$("tripNotes").value=state.notes;
 $("days").innerHTML=ds.map((d,i)=>{let items=state.items.filter(x=>x.date===d).sort((a,b)=>(a.time||"23:59").localeCompare(b.time||"23:59"));let stays=state.stays.filter(s=>d>=s.start&&d<s.end);let cost=items.reduce((a,x)=>a+itemTotal(x),0);return "<section class='day' data-day='"+d+"'><div class='day-head'><div><b>"+longDate(d)+"</b><small>Day "+(i+1)+(stays.length?" · ⌂ "+esc(stays[0].name.split("·")[0].trim()):" · No stay")+"</small></div><span class='small "+(state.dayBudget&&cost>state.dayBudget?"error":"muted")+"'>"+money(cost)+"</span></div><div class='day-items'>"+(items.length?items.map(renderItem).join(""):"<div class='day-empty'>Drop a saved place here</div>")+"</div><div class='day-footer'><button class='btn wide' data-add-item='"+d+"'>+ Add activity, travel or note</button></div></section>"}).join("");let uns=state.items.filter(i=>!ds.includes(i.date));if(uns.length)$("days").insertAdjacentHTML("beforeend","<section class='day'><div class='day-head'><b>Outside trip dates</b></div><div class='day-items'>"+uns.map(renderItem).join("")+"</div></section>");
 document.querySelectorAll("[data-drag-place]").forEach(x=>x.ondragstart=e=>e.dataTransfer.setData("text/plain","place:"+x.dataset.dragPlace));document.querySelectorAll("[data-drag-item]").forEach(x=>x.ondragstart=e=>e.dataTransfer.setData("text/plain","item:"+x.dataset.dragItem));document.querySelectorAll("[data-day]").forEach(x=>{x.ondragover=e=>{e.preventDefault();x.classList.add("dragover")};x.ondragleave=()=>x.classList.remove("dragover");x.ondrop=e=>{e.preventDefault();let [type,id]=e.dataTransfer.getData("text/plain").split(":");if(type==="place")addPlaceToDay(id,x.dataset.day);else if(type==="item"){let i=state.items.find(i=>i.id===id);if(i){i.date=x.dataset.day;save();renderBoard()}}}});
}
function renderItem(i){return "<div class='item "+esc(i.type)+"' draggable='true' data-drag-item='"+esc(i.id)+"'><b>"+({activity:"◉",travel:"⌁",note:"✎",accommodation:"⌂"}[i.type]||"•")+" "+esc(i.title)+"</b><p>"+(i.time?esc(i.time)+" · ":"")+(i.duration?i.duration+" min · ":"")+(i.unknownCost&&!i.cost?"Entry cost unknown":esc(budgetMoney(itemTotal(i))))+(i.transport?" · "+esc(modeName[i.transport]||i.transport):"")+(i.travelTime?" · "+timeText(i.travelTime)+" travel":"")+"</p>"+(i.notes?"<p>"+esc(i.notes)+"</p>":"")+"<button class='edit-item' data-edit-item='"+esc(i.id)+"' title='Edit item'>⋯</button></div>"}
function itemModal(date,id){let item=state.items.find(i=>i.id===id)||{type:"activity",title:"",date:date||state.start,time:"",duration:60,cost:0,notes:"",transport:"",travelTime:0};const visits=dayPlan(item.date).filter(p=>!p.role),scheduled=visits.find(p=>p.id===id);
 const startValue=item.time||clock(scheduled?.begin??visits.at(-1)?.finish??minutes(state.depart?.[item.date]||"09:00")).slice(0,5);
 modal(mh(id?"Edit plan item":"Add plan item")+"<form id='itemForm'><div class='two'><div class='field'><label>Type</label><select id='itemType'>"+["activity","travel","accommodation","note"].map(t=>"<option "+(item.type===t?"selected":"")+" value='"+t+"'>"+t[0].toUpperCase()+t.slice(1)+"</option>").join("")+"</select></div><div class='field'><label>Day</label><select id='itemDate'>"+optionsDates(item.date)+"</select></div></div>"+formField("Title / destination","itemTitle","text",item.title,"required placeholder='e.g. Train to Melbourne CBD'")+"<div class='two'>"+formField("Start time","itemTime","time",startValue)+formField("End time","itemEnd","time",clock(minutes(startValue)+(+item.duration||0)).slice(0,5))+"</div>"+"<div class='two'>"+formField("Activity / item cost","itemCost","number",item.cost,"min='0' step='.01'")+formField("Transport cost estimate","itemTransportCost","number",item.transportCost??0,"min='0' step='.01'")+"</div><div class='field'><label>Notes / reservations</label><textarea id='itemNotes' placeholder='Transfers, tickets, inspiration…'>"+esc(item.notes)+"</textarea></div><div class='two'>"+formField("Latitude (optional)","itemLat","number",item.lat??"","step='any' min='-90' max='90'")+formField("Longitude (optional)","itemLon","number",item.lon??"","step='any' min='-180' max='180'")+"</div><button type='button' class='btn wide' id='locateItem'>Find location from title</button><div class='modal-actions'>"+(id?"<button type='button' class='btn' id='deleteItem'>Delete</button>":"")+"<button class='primary'>Save item</button></div></form>",()=>{$("itemTime").onchange=()=>{$("itemEnd").value=clock(minutes($("itemTime").value||startValue)+(+item.duration||0)).slice(0,5)};$("locateItem").onclick=async()=>{let r=await geocode($("itemTitle").value);if(r.length){$("itemLat").value=r[0].lat;$("itemLon").value=r[0].lon;toast("Location found — verify it matches")}else toast("Location not found; use coordinates")};if(id)$("deleteItem").onclick=()=>{state.items=state.items.filter(i=>i.id!==id);save();closeModal();renderBoard()};$("itemForm").onsubmit=e=>{e.preventDefault();let next={...item,id:id||uid(),type:$("itemType").value,date:$("itemDate").value,title:$("itemTitle").value,time:$("itemTime").value===startValue?item.time:$("itemTime").value,duration:$("itemEnd").value?(minutes($("itemEnd").value)-minutes($("itemTime").value||startValue)+1440)%1440:item.duration,cost:+$("itemCost").value,transportCost:+$("itemTransportCost").value,notes:$("itemNotes").value,lat:$("itemLat").value===""?null:+$("itemLat").value,lon:$("itemLon").value===""?null:+$("itemLon").value};if(id)state.items=state.items.map(i=>i.id===id?next:i);else state.items.push(next);save();closeModal();renderBoard()}})}
function stayModal(id){let s=state.stays.find(x=>x.id===id)||{name:"",start:state.start,end:state.end,cost:0,notes:"",lat:null,lon:null};modal(mh(id?"Edit accommodation":"Add accommodation")+"<form id='stayForm'>"+formField("Accommodation name","stayName","text",s.name,"required placeholder='Hotel, hostel or campus'")+"<div class='two'>"+formField("Check in","stayStart","date",s.start,"required")+formField("Check out","stayEnd","date",s.end,"required")+"</div>"+formField("Total cost","stayCost","number",s.cost,"min='0' step='.01'")+"<div class='two'>"+formField("Latitude (optional)","stayLat","number",s.lat??"","step='any' min='-90' max='90'")+formField("Longitude (optional)","stayLon","number",s.lon??"","step='any' min='-180' max='180'")+"</div><button type='button' class='btn wide' id='findStay'>Find location</button><div class='field'><label>Notes</label><textarea id='stayNote'>"+esc(s.notes)+"</textarea></div><div class='modal-actions'>"+(id?"<button type='button' class='btn' id='deleteStay'>Remove stay</button>":"")+"<button class='primary'>Save accommodation</button></div></form>",()=>{$("findStay").onclick=async()=>{let r=await geocode($("stayName").value);if(r.length){$("stayLat").value=r[0].lat;$("stayLon").value=r[0].lon;toast("Location found — verify it matches")}else toast("Try the suburb or enter coordinates")};if(id)$("deleteStay").onclick=()=>{state.stays=state.stays.filter(x=>x.id!==id);if(state.origin===id)state.origin="destination";save();closeModal();refreshTripLabels();renderBoard();renderExplore()};$("stayForm").onsubmit=e=>{e.preventDefault();if($("stayEnd").value<=$("stayStart").value){toast("Check-out must be after check-in");return}let x={id:id||uid(),name:$("stayName").value,start:$("stayStart").value,end:$("stayEnd").value,cost:+$("stayCost").value,notes:$("stayNote").value,lat:$("stayLat").value===""?null:+$("stayLat").value,lon:$("stayLon").value===""?null:+$("stayLon").value};if(id)state.stays=state.stays.map(y=>y.id===id?x:y);else state.stays.push(x);if(x.lat!=null&&x.lon!=null)state.origin=x.id;save();closeModal();refreshTripLabels();renderExplore();if(currentView==="board")renderBoard();else if(currentView==="preview")renderPreview()}})}
function customModal(){modal(mh("Add custom place")+"<form id='customForm'>"+formField("Place name","customName","text","","required")+"<div class='two'>"+formField("Latitude","customLat","number","","step='any' min='-90' max='90' required")+formField("Longitude","customLon","number","","step='any' min='-180' max='180' required")+"</div><button id='findCustom' type='button' class='btn wide'>Find location</button>"+formField("Estimated price","customCost","number","","min='0' placeholder='Unknown'")+"<div class='field'><label>Notes</label><textarea id='customNotes'></textarea></div><div class='modal-actions'><button class='primary'>Save place</button></div></form>",()=>{$("findCustom").onclick=async()=>{let r=await geocode($("customName").value);if(r.length){$("customLat").value=r[0].lat;$("customLon").value=r[0].lon;toast("Location found — verify it matches")}else toast("Location unavailable; enter coordinates")};$("customForm").onsubmit=e=>{e.preventDefault();let p={id:uid(),name:$("customName").value,cat:"Other",lat:+$("customLat").value,lon:+$("customLon").value,price:$("customCost").value===""?null:+$("customCost").value,desc:$("customNotes").value,tag:"Custom place",currency:state.dest.currency};state.custom.push(p);state.saved.push(p);save();closeModal();renderBoard();renderExplore()}})}
function initMap(){initFallback()}
function padding(){
 const panel=currentView==="preview"?$("previewPanel"):$("discovery");
 const area=$("map").getBoundingClientRect(), rect=panel.getBoundingClientRect();
 const phone=window.innerWidth<=700;
 const top=phone?currentView==="preview"?Math.min(rect.bottom+8,area.height*.56):125:90,bottom=phone?76:48;
 return {left:phone||panel.hidden||panel.classList.contains("compact")?24:Math.round(rect.right-area.left+24),right:phone?52:72,top,bottom:Math.round(Math.min(bottom,area.height*.65))};
}
function stepZoom(delta){
 if(!mapLoaded)return;
 if(globeMode){delta>0?map.zoomIn():map.zoomOut();return}
 const bounds=padding(),box=$("map");
 const x=(box.clientWidth+bounds.left-bounds.right)/2;
 const y=(box.clientHeight+bounds.top-bounds.bottom)/2;
 if(fallback){
   leaf.stop();
   const level=leaf.getZoom()+delta;
   if(level<=3.25){
     const at=leaf.containerPointToLatLng([x,y]);showGlobe(at.lat,at.lng,1.4);
   }else leaf.setZoomAround(L.point(x,y),level,{animate:true});
 }else{
   const around=map.getZoom()<4?map.getCenter():map.unproject([x,y]);
   map.easeTo({around,zoom:map.getZoom()+delta,duration:380});
 }
}
function flyDestination(){
 if(!mapLoaded)return;
 selectedId=null;
 const d=state.dest;
 map.flyTo({center:[d.lon,d.lat],zoom:(d.name==="Melbourne"?12:15),duration:1650,padding:padding(),essential:false});
 Pins.schedule();
}
function renderMarkers(arr){Pins.explore(arr)}
function clearRoute(){if(fallback){if(leafRoute){leafRoute.remove();leafRoute=null}return}if(mapLoaded&&map.getSource("trip-route")){if(map.getLayer("trip-route-layer"))map.removeLayer("trip-route-layer");map.removeSource("trip-route")}}
const mapped=p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lon);
const clock=t=>String(Math.floor(t/60)%24).padStart(2,"0")+":"+String(t%60).padStart(2,"0")+(t>=1440?" +"+Math.floor(t/1440):"");
const minutes=t=>t.split(":").reduce((h,m)=>+h*60+ +m);
function dayPlan(date=focusDate){
 const ds=days(),prev=ds[ds.indexOf(date)-1]||date;
 const night=d=>state.stays.find(s=>s.start<=d&&s.end>d);
 const start=night(prev)||night(date),end=night(date);
 const endpoint=(s,role)=>s&&({...s,title:s.name,date,type:"stay",role});
 let first=endpoint(start,"Start"),last=endpoint(end,"End"),from=first,t=minutes(state.depart?.[date]||"09:00"),count=0;
 const rows=state.items.filter(a=>a.date===date&&a.type!=="note").map(i=>({...i,num:++count}));
 if(state.finish?.[date]){
   const target=state.finish[date];
   if(target==="airport")last={title:"Melbourne Airport",type:"stay",role:"End",lat:-37.669,lon:144.841,date,airport:true};
   else if(target==="last")last=null;
   else last=endpoint(state.stays.find(x=>x.id===target),"End")
 }
 if(!rows.length&&(!last||last.id===first?.id))last=null;
 return [first,...rows,last].filter(Boolean).map(i=>{
   const km=i!==first&&mapped(i)&&mapped(from)?dist(i,from):null;
   const mode=i.transport||(km!=null&&km<=1.5?"walk":"car");
   const leg=km==null?0:km===0?(i.lat!==from.lat||i.lon!==from.lon?1:0):Math.max(1,Math.round(km*({walk:14,car:1.36,tram:4,train:1.65,bus:2.25}[mode]||2)+(mode==="walk"?0:mode==="car"?8:15)));
   const travel=i.manualTravel?+i.travelTime:leg;
   const arrival=t+travel;
   const begin=i.time?minutes(i.time)+1440*Math.floor(arrival/1440):arrival,finish=begin+(+i.duration||0);
   const clash=!!i.time&&arrival>begin&&(i!==rows[0]||!!first);
   t=finish;from=i;
   return {...i,begin,finish,address:i.address||(!i.role&&i.placeId&&getPlace(i.placeId)?.address)||"",mode,travel,km,clash,when:clock(begin)+(i.duration?" – "+clock(finish):""),leg:i===first?"":(km==null?"":km+" km · ")+(travel||km!=null?timeText(travel)+" "+modeName[mode]+(i.manualTravel?"":" est."):"")};
 })
}
function routePoints(){return dayPlan().filter(mapped)}
function renderPreview(){
 stopPlay();
 const ds=days();if(!ds.includes(focusDate))focusDate=ds[0];const k=ds.indexOf(focusDate),rows=dayPlan(),ps=rows.filter(mapped);
 $("previewTitle").textContent="Day "+(k+1)+" · "+longDate(focusDate);
 PreviewUI.render(rows,ds,k);
 $("playTrip").disabled=!ps.length||!rows.some(p=>p.num)||rows.at(-1).finish<=rows[0].begin;
 showLeaf();leaf.stop();clearRoute();Pins.preview(ps);Sky.open(rows);
 fitPreview(ps)
}
function fitPreview(ps){
 leaf.stop();
 const coords=ps.map(p=>[p.lat,p.lon]),pad=padding();
 if(ps.length>1&&!leafRoute)leafRoute=L.polyline(coords,{color:"#176454",weight:4,dashArray:"6 8"}).addTo(leaf);
 leaf.fitBounds(coords.length?coords:[[state.dest.lat,state.dest.lon]],{paddingTopLeft:[pad.left+18,pad.top+20],paddingBottomRight:[pad.right+20,pad.bottom+20],maxZoom:ps.length>1?16:12,animate:false});
}
function focusPoint(p){
 if(!p)return;
 stopPlay();Sky.seek(p.begin);Pins.select(p);
 PreviewUI.select(dayPlan().findIndex(q=>q.id===p.id&&q.role===p.role),p);
 map.flyTo({center:[p.lon,p.lat],zoom:16,padding:padding(),duration:760})
}
function stopPlay(){
 cancelAnimationFrame(playTimer);playTimer=null;
 $("playTrip").textContent="▶ Play day";
 PreviewUI.stop()
}
function play(){
 if(playTimer){stopPlay();return}
 PreviewUI.play(dayPlan())
}
function switchDay(i){if(days()[i]){focusDate=days()[i];renderPreview()}}
async function geocode(q){
 const query=q.toLowerCase().trim();
 if(!query)return [];
 if(/^monash( uni(versity)?)?( clayton)?$/.test(query))return [{...MEL,name:"Monash University · Clayton",lat:MONASH.lat,lon:MONASH.lon}];
 if(query==="melbourne")return [MEL];
 const local=[...allPlaces(),...Streets.rows(leaf),...Streets.rows(mini)].filter(p=>p.name.toLowerCase().includes(query)).map(p=>({...MEL,name:p.name,lat:p.lat,lon:p.lon}));
 const suburbs=Streets.towns().filter(p=>p[0].toLowerCase().startsWith(query)).map(([name,lon,lat])=>({...MEL,name,lon,lat}));
 try{
   const cities=await Streets.reader("cities.bin");
   const display=new Intl.DisplayNames(["en"],{type:"region"});
   const results=cities.filter(c=>[c[0],c[5]].some(n=>n.toLowerCase().startsWith(query))).slice(0,12).map(([name,code,lon,lat,,,timezone])=>{
     const country=display.of(code);return {name,region:country,country,code,timezone,lon,lat,currency:({AU:"AUD",SG:"SGD",US:"USD",GB:"GBP",JP:"JPY",NZ:"NZD",FR:"EUR",DE:"EUR",IT:"EUR",ES:"EUR",TH:"THB",MY:"MYR"})[code]||""}
   });
   return [...suburbs,...local,...results].sort((a,b)=>Number(b.name.toLowerCase()===query)-Number(a.name.toLowerCase()===query)).slice(0,12)
 }catch{return [...suburbs,...local].slice(0,10)}
}
function loadRemote(){renderExplore();if(!isMel())toast("Detailed listings currently cover Melbourne. You can still add custom places.")}
function chooseDest(d){if(currentView!=="explore")setView("explore");$("localSearch").value="";clearTimeout(initialFlight);state.dest=d;state.origin="destination";cat="All";mode="any";$("destinationSearch").hidden=true;$("distance").value=300;$("time").value=480;$("price").value=300;$("seasonOnly").checked=false;$("viewportOnly").checked=true;save();categoryButtons();refreshTripLabels();renderExplore();flyDestination();loadRemote()}
function exportPlan(){let out={destination:state.dest,dates:[state.start,state.end],currency:state.dest.currency,accommodation:state.stays,notes:state.notes,depart:state.depart,finish:state.finish,savedPlaces:state.saved,itinerary:state.items.slice().sort((a,b)=>a.date.localeCompare(b.date)),budgets:{day:state.dayBudget,trip:state.tripBudget}};let blob=new Blob([JSON.stringify(out,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="roam-"+state.dest.name.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"-itinerary.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Trip draft exported")}
document.querySelectorAll(".nav").forEach(x=>x.onclick=()=>setView(x.dataset.view));$("brand").onclick=e=>{e.preventDefault();setView("explore")};$("planFromExplore").onclick=()=>setView("board");$("morePlaces").onclick=()=>setView("explore");$("previewTrip").onclick=()=>setView("preview");$("backBoard").onclick=()=>setView("board");$("openCart").onclick=cart;$("dateButton").onclick=tripSettings;$("editTrip").onclick=tripSettings;$("originButton").onclick=originModal;$("addStay").onclick=()=>stayModal();$("customPlace").onclick=customModal;$("addDayItem").onclick=()=>itemModal();$("exportTrip").onclick=exportPlan;$("tripNotes").oninput=()=>{state.notes=$("tripNotes").value;save()};$("overlay").onclick=e=>{if(e.target===$("overlay"))closeModal()};document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeModal();$("destinationSearch").hidden=true}});
$("collapse").onclick=()=>{$("discovery").hidden=true;$("reopen").hidden=false;Pins.schedule()};$("reopen").onclick=()=>{$("discovery").hidden=false;$("reopen").hidden=true;Pins.schedule()};$("filterToggle").onclick=()=>{$("filterPanel").hidden=!$("filterPanel").hidden};$("resetFilters").onclick=()=>{$("localSearch").value="";cat="All";mode="any";$("distance").value=300;$("time").value=480;$("price").value=300;$("seasonOnly").checked=false;$("viewportOnly").checked=true;state.dayBudget=0;state.tripBudget=0;refreshTripLabels();categoryButtons();renderExplore()};["distance","time","price","seasonOnly","viewportOnly","sort"].forEach(id=>$(id).addEventListener("input",renderExplore));["dayBudget","tripBudget"].forEach(id=>$(id).oninput=()=>{state[id]=+$(id).value;save();renderExplore()});
$("destinationButton").onclick=()=>{$("destinationSearch").hidden=!$("destinationSearch").hidden;if(!$("destinationSearch").hidden){$("searchCity").focus();$("searchCity").value="";$("searchResults").innerHTML="<div class='loading'>Search cities or Melbourne suburbs.</div>"}};
$("searchCity").oninput=()=>{clearTimeout(searchTimer);let q=$("searchCity").value,seq=++searchSeq;if(q.length<2)return;$("searchResults").innerHTML="<div class='loading'>Searching…</div>";searchTimer=setTimeout(async()=>{let rs=await geocode(q);if(seq!==searchSeq)return;$("searchResults").innerHTML=rs.length?"":"<div class='loading'>No results. Try a city or region.</div>";rs.forEach(d=>{let b=document.createElement("button");b.className="search-result";b.innerHTML=esc(d.name)+"<small>"+esc(d.region)+"</small>";b.onclick=()=>window.switchDestination(d);$("searchResults").append(b)})},350)};
$("globeBtn").onclick=()=>mapLoaded&&map.flyTo({center:[state.dest.lon,state.dest.lat],zoom:1.4,pitch:0,bearing:0,padding:{left:0,right:0,top:0,bottom:0},duration:1800});$("localBtn").onclick=flyDestination;$("mapType").onclick=()=>{if(mapLoaded){mapKind=mapKind==="satellite"?"street":"satellite";$("mapType").textContent=mapKind==="satellite"?"◈ Street":"◈ Satellite";showLeaf();setLeafTiles()}};$("zoomIn").onclick=()=>stepZoom(1);$("zoomOut").onclick=()=>stepZoom(-1);$("north").onclick=()=>mapLoaded&&map.easeTo({bearing:0,pitch:0});$("tilt").onclick=()=>mapLoaded&&map.easeTo({pitch:map.getPitch()>20?0:55,duration:600});$("playTrip").onclick=play;
document.addEventListener("click",e=>{let b=e.target.closest("button");if(b?.dataset.cat){cat=b.dataset.cat;categoryButtons();
 $("categories").querySelector(".active")?.scrollIntoView({block:"nearest",inline:"nearest"});
 const level=Streets.minZoom(cat);
 if(level>leaf.getZoom()&&mapKind==="street"&&!globeMode){
   const pads=padding(),size=leaf.getSize();
   const at=leaf.containerPointToLatLng([(size.x+pads.left-pads.right)/2,(size.y+pads.top-pads.bottom)/2]);
   const target=leaf.getZoom()<=12.1&&leaf.distance(leaf.getCenter(),[state.dest.lat,state.dest.lon])<100?state.dest:{lat:at.lat,lon:at.lng};
   map.flyTo({center:[target.lon,target.lat],zoom:level,padding:pads,duration:650});
 }
 if(leaf.getZoom()>=13&&leaf.getZoom()<15&&level<=leaf.getZoom())Streets.refresh(leaf);renderExplore();return}if(b?.dataset.mode){mode=b.dataset.mode;categoryButtons();renderExplore();return}if(b?.dataset.save){toggleSave(b.dataset.save);return}if(b?.dataset.unSave){toggleSave(b.dataset.unSave);renderBoard();return}if(b?.dataset.editStay){stayModal(b.dataset.editStay);return}if(b?.dataset.addItem){itemModal(b.dataset.addItem);return}if(b?.dataset.editItem){itemModal(null,b.dataset.editItem);return}if(b?.dataset.previewStep!=null){focusPoint(routePoints()[+b.dataset.previewStep]);return}let c=e.target.closest("[data-place]");if(c)showDetail(c.dataset.place)});
document.addEventListener("change",e=>{if(e.target.dataset.assign&&e.target.value)addPlaceToDay(e.target.dataset.assign,e.target.value)});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.dataset.place)showDetail(e.target.dataset.place)});
function initFallback(){
 fallback=true;$("map").innerHTML="";$("map").className="";$("mapFallback").hidden=true;
 leaf=L.map("map",{zoomControl:false,attributionControl:true,zoomSnap:.25,wheelPxPerZoomLevel:110,minZoom:2,maxZoom:20,worldCopyJump:true}).setView([state.dest.lat,state.dest.lon],12);
 Streets.watch(leaf,()=>{if(currentView==="explore"&&!globeMode)renderExplore()});
 setLeafTiles();L.control.scale({position:"bottomright",imperial:false}).addTo(leaf);
 const textureImage=new Image();textureImage.onload=()=>{let c=document.createElement("canvas");c.width=2048;c.height=1024;let cx=c.getContext("2d",{willReadFrequently:true});cx.drawImage(textureImage,0,0,2048,1024);texture=cx.getImageData(0,0,2048,1024);window.paintWelcome?.();if(globeMode)drawGlobe()};textureImage.src="vendor/earth.jpg";
 map={
 resize:()=>{leaf.invalidateSize();if(globeMode)drawGlobe()},
 flyTo:o=>{
   clearTimeout(initialFlight);leaf.stop();
   if(o.zoom<=3){showGlobe(o.center[1],o.center[0],o.zoom);return}
   showLeaf();
   const p=o.padding||{},z=Math.round(Math.max(4,o.zoom||8)*4)/4;
   const anchor=leaf.project([o.center[1],o.center[0]],z);
   const offset=L.point(((p.right||0)-(p.left||0))/2,((p.bottom||0)-(p.top||0))/2);
   const target=leaf.unproject(anchor.add(offset),z);
   leaf.flyTo(target,z,{duration:Math.min(1.35,(o.duration||900)/1000),animate:!matchMedia("(prefers-reduced-motion: reduce)").matches});
 },
 zoomIn:()=>{if(globeMode){globeZoom+=.6;if(globeZoom>2.9)map.flyTo({center:[globeLon,globeLat],zoom:5,padding:padding()});else drawGlobe()}else leaf.zoomIn()},
 zoomOut:()=>{if(globeMode){globeZoom=Math.max(.5,globeZoom-.5);drawGlobe()}else if(leaf.getZoom()<=4.25){let c=leaf.getCenter();showGlobe(c.lat,c.lng,1.4)}else leaf.zoomOut()},
 getZoom:()=>globeMode?globeZoom:leaf.getZoom(),getPitch:()=>0,easeTo:()=>{if(globeMode)drawGlobe();else toast("Tilt is available on WebGL-capable devices")},
 getBounds:()=>({contains:([lon,lat])=>globeMode||leaf.getBounds().contains([lat,lon])})
 };
 leaf.on("zoomstart",()=>{if(!globeMode)Pins.schedule()});mapLoaded=true;leaf.on("moveend",()=>{if(currentView==="explore"&&!globeMode)$("resultCount").textContent="Updating…"});leaf.on("zoomend",()=>{if(leaf.getZoom()<=3.25&&!globeMode){let c=leaf.getCenter();showGlobe(c.lat,c.lng,1.4)}});
 const g=$("globeSurface");let drag=null;g.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,lat:globeLat,lon:globeLon};g.setPointerCapture(e.pointerId)};g.onpointermove=e=>{if(drag){globeLon=drag.lon-(e.clientX-drag.x)*.37;globeLat=Math.max(-85,Math.min(85,drag.lat+(e.clientY-drag.y)*.37));drawGlobe()}};g.onpointerup=()=>drag=null;g.onpointercancel=()=>drag=null;g.onwheel=e=>{e.preventDefault();if(e.deltaY<0)map.zoomIn();else map.zoomOut()};g.ondblclick=()=>map.flyTo({center:[globeLon,globeLat],zoom:5,padding:padding()});
 renderExplore();showLeaf()
}
let streetLayer,lastStreet;
function setLeafTiles(){
 if(leafTiles)leafTiles.remove();
 if(!streetLayer)streetLayer=Streets.layer(leaf);
 leafTiles=streetLayer;
 if(mapKind==="street"){streetLayer.addTo(leaf);if(lastStreet){leaf.setView(lastStreet.center,lastStreet.zoom,{animate:false});lastStreet=null}return}
 lastStreet={center:leaf.getCenter(),zoom:leaf.getZoom()};
 streetLayer.remove();
 const sw=L.CRS.EPSG3857.unproject(L.point(15816547.670521494,-4764735.5561688635)),ne=L.CRS.EPSG3857.unproject(L.point(16499500.506765826,-4218373.2871733988));
 leafTiles=L.imageOverlay("vendor/victoria.jpg",L.latLngBounds(sw,ne),{attribution:"Regional image © Esri, Maxar, Earthstar Geographics"}).addTo(leaf);
 leaf.setView([MEL.lat,MEL.lon],9);
 toast("Victoria satellite overview · switch to Street for detail")
}
function showLeaf(){globeMode=false;Pins.schedule();$("globeSurface").hidden=true;$("map").style.visibility="visible";leaf.invalidateSize()}
function showGlobe(lat,lon,zoom){leaf.stop();globeMode=true;globeLat=lat;globeLon=lon;globeZoom=zoom;$("map").style.visibility="hidden";$("globeSurface").hidden=false;drawGlobe()}
function drawGlobe(){let g=$("globeSurface"),canvas=$("earthCanvas");let w=g.clientWidth,h=g.clientHeight;if(!w||!h)return;let radius=Math.min(h*.42,w*.34)*(0.8+globeZoom*.13),sz=Math.max(160,Math.min(600,Math.round(radius*2)));canvas.width=sz;canvas.height=sz;canvas.style.width=(radius*2)+"px";canvas.style.height=(radius*2)+"px";paintEarth(canvas,sz,globeLat,globeLon)}
function paintEarth(canvas,sz,globeLat,globeLon){let ctx=canvas.getContext("2d");let img=ctx.createImageData(sz,sz),out=img.data;let la=deg(globeLat),lo=deg(globeLon),s=Math.sin(la),c=Math.cos(la);if(texture){let src=texture.data,tw=texture.width,th=texture.height;for(let y=0;y<sz;y++){let v=(sz/2-y)/(sz/2);for(let x=0;x<sz;x++){let u=(x-sz/2)/(sz/2),r=u*u+v*v;if(r>1)continue;let z=Math.sqrt(1-r),lat=Math.asin(v*c+z*s),lon=lo+Math.atan2(u,z*c-v*s),tx=((Math.floor((lon/(2*Math.PI)+.5)*tw)%tw)+tw)%tw,ty=Math.max(0,Math.min(th-1,Math.floor((.5-lat/Math.PI)*th))),from=(ty*tw+tx)*4,to=(y*sz+x)*4,shade=.70+.3*Math.max(0,(-u*.38+v*.26+z*.9));out[to]=src[from]*shade;out[to+1]=src[from+1]*shade;out[to+2]=src[from+2]*shade;out[to+3]=255}}ctx.putImageData(img,0,0)}else{let grad=ctx.createRadialGradient(sz*.35,sz*.3,5,sz/2,sz/2,sz/2);grad.addColorStop(0,"#7598a9");grad.addColorStop(1,"#23435a");ctx.fillStyle=grad;ctx.beginPath();ctx.arc(sz/2,sz/2,sz/2,0,Math.PI*2);ctx.fill()}}


categoryButtons();refreshTripLabels();renderExplore();initMap();
let typing;
function shopMatches(p,query){
 const text=[p.name,p.tag,p.address,p.desc,p.cat].join(" ").toLowerCase();
 return query.split(/\s+/).every(token=>text.includes(token))
}
$("localSearch").oninput=()=>{
 clearTimeout(typing);
 typing=setTimeout(()=>{
  const query=$("localSearch").value.toLowerCase().trim();
  const shops=query.length>=2&&["All","Shops"].includes(cat)?allPlaces().filter(p=>p.brand&&shopMatches(p,query)&&
    query.split(/\s+/).some(word=>(p.name+" "+(p.name==="Saint Laurent"?"YSL Yves":"")).toLowerCase().includes(word))):[];
  if(shops.length){
    const pad=padding();
    if(globeMode)showLeaf();
    const coords=shops.map(p=>[p.lat,p.lon]);
    if(!shops.every(p=>leaf.getBounds().contains([p.lat,p.lon]))||leaf.getZoom()<13||shops.length===1){
      leaf.fitBounds(coords,{maxZoom:17,paddingTopLeft:[pad.left+22,pad.top+30],paddingBottomRight:[pad.right+22,pad.bottom+30],animate:false})
    }
    renderExplore();return
  }
  if(query&&leaf.getZoom()<13&&mapKind==="street"){
    leaf.setZoom(14);return
  }
  if(leaf.getZoom()>=13&&leaf.getZoom()<15)Streets.refresh(leaf);
  renderExplore()
 },220);
};
