// The welcome screen and the map use the same local Earth texture.
(()=>{
 const screen=$("welcome"),input=$("cityQuery"),matches=$("cityMatches");
 const areas={
   "Oceania":[-21,151,"Melbourne","Sydney","Auckland","Perth"],
   "Asia":[20,107,"Tokyo","Singapore","Bangkok","Seoul"],
   "Europe":[48,12,"London","Paris","Rome","Lisbon"],
   "Africa":[0,20,"Cairo","Cape Town","Nairobi","Lagos"],
   "North America":[37,-100,"New York City","Vancouver","Mexico City","Toronto"],
   "South America":[-18,-61,"Buenos Aires","Lima","Rio de Janeiro","Bogotá"]
 };
 const cities=[MEL],display=new Intl.DisplayNames(["en"],{type:"region"});
 let center=[-6,125],pins=[],region="",version=0;
 const key=d=>"roam-trip:"+[d.name,d.lat,d.lon].join("|");
 const normalize=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().trim();
 function button(label,fn){
   const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;return b
 }
 function enter(dest){
   const change=key(dest)!==key(state.dest);
   if(change){
     try{
       localStorage.setItem(key(state.dest),JSON.stringify(state));
       const old=JSON.parse(localStorage.getItem(key(dest)));
       state=old||{...structuredClone(defaults),dest,origin:"destination",stays:dest===MEL?[structuredClone(MONASH)]:[],items:[],saved:[],custom:[]};
     }catch{matches.hidden=false;matches.textContent="Allow local storage to switch trips.";return}
     focusDate=state.start;chosen=null;selectedId=null;openVisits.clear();
     oldBoard();
   }
   screen.close();document.body.classList.remove("welcoming");
   if(mapKind!=="street"){mapKind="street";setLeafTiles()}
   setView("explore");showLeaf();leaf.invalidateSize();
   leaf.setView([dest.lat,dest.lon],12,{animate:false});
   if(change){chooseDest(state.dest);window.resetTripHistory()}
   else{refreshTripLabels();renderExplore();flyDestination()}
 }
 function renderGlobe(){
   if(!screen.open)return;
   paintEarth($("planetImage"),860,...center);
   const [a,b]=center.map(deg),positions=[];
   $("cityPins").replaceChildren();
   for(const d of pins){
     const la=deg(d.lat),lo=deg(d.lon)-b;
     const x=50+50*Math.cos(la)*Math.sin(lo);
     const y=50-50*(Math.sin(la)*Math.cos(a)-Math.cos(la)*Math.cos(lo)*Math.sin(a));
     const w=$("planet").offsetWidth;
     if(positions.some(([px,py])=>Math.abs(px-x)*w<13000&&Math.abs(py-y)*w<4600))continue;
     const el=button(d.name,()=>enter(d));el.style.left=x+"%";el.style.top=y+"%";
     if(x>67)el.className="west";
     $("cityPins").append(el);positions.push([x,y])
   }
 }
 window.paintWelcome=renderGlobe;
 function browse(name){
   region=name;
   const [lat,lon,...names]=areas[name]||[-6,125,"Melbourne","Singapore","Tokyo"];
   center=[lat,lon];pins=names.map(n=>cities.find(d=>normalize(d.name)===normalize(n))).filter(Boolean);
   $("areaCities").replaceChildren(...(region?pins:[]).map(d=>button(d.name,()=>enter(d))));
   for(const el of $("areas").children)el.setAttribute("aria-pressed",String(el.textContent===region));
   renderGlobe()
 }
 for(const name in areas)$("areas").append(button(name,()=>{input.value="";clear();browse(region===name?"":name)}));
 const terms=new Map();
 const ready=Streets.reader("cities.bin").then(rows=>{
   const countries=new Map();
   for(const [name,code,lon,lat,,ascii,timezone] of rows){
     if(name===MEL.name&&code==="AU")continue;
     if(!countries.has(code))countries.set(code,display.of(code));
     cities.push({name,code,lon,lat,ascii,timezone,country:countries.get(code),region:countries.get(code),
       currency:({AU:"AUD",SG:"SGD",US:"USD",GB:"GBP",JP:"JPY",NZ:"NZD",FR:"EUR",DE:"EUR",IT:"EUR",ES:"EUR",TH:"THB",MY:"MYR"})[code]||""})
   }
   for(const d of cities)terms.set(d,[normalize(d.ascii||d.name),normalize(d.name)]);
   browse(region)
 }).catch(()=>{ $("areaCities").textContent="City search is offline. Melbourne is available." });
 function clear(){version++;matches.hidden=true;matches.replaceChildren()}
 async function search(go=false){
   clear();const token=version,q=normalize(input.value);
   if(!q){input.focus();return}
   await ready;if(token!==version)return;
   const results=[],exact=[];
   for(const d of cities){
     const [n,local]=terms.get(d)||[normalize(d.name),normalize(d.name)];
     if(n===q||local===q)exact.push(d);
     else if(results.length<7&&(n.startsWith(q)||local.startsWith(q)))results.push(d)
   }
   const list=[...exact,...results].slice(0,6);
   if(go&&list.length)return enter(list[0]);
   matches.hidden=false;
   if(!list.length)matches.textContent="No matching city. Try a nearby city.";
   for(const d of list)matches.append(button(d.name+" · "+d.country,()=>enter(d)))
 }
 input.oninput=()=>search();input.onfocus=()=>search();
 $("cityForm").onsubmit=e=>{e.preventDefault();search(true)};
 screen.onclick=e=>{if(!e.target.closest("#cityForm"))clear()};
 screen.onkeydown=e=>{e.stopPropagation();if(e.key==="Escape"&&!matches.hidden){e.preventDefault();clear()}};
 function welcome(){
   stopPlay();input.value="";clear();
   $("resumeTrip").textContent="Open "+state.dest.name+" trip  ↗";
   $("resumeTrip").onclick=()=>{screen.close();document.body.classList.remove("welcoming");setView("board")};
   document.body.classList.add("welcoming");screen.showModal();browse("");
 }
 screen.oncancel=e=>{e.preventDefault();$("resumeTrip").click()};
 $("brand").onclick=e=>{e.preventDefault();welcome()};
 $("brand").title="Choose a destination";
 $("tripMenu").append(button("Change trip ↗",welcome));
 window.switchDestination=d=>{
   if(Streets.inMel(d.lon,d.lat)&&isMel())chooseDest(d);
   else enter(d)
 };
 window.addEventListener("resize",()=>{if(screen.open)renderGlobe()});
 welcome()
})();
