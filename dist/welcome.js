// The welcome globe uses a local Earth texture.
(()=>{
 const screen=$("welcome"),input=$("cityQuery"),matches=$("cityMatches");
 const cities=[MEL],display=new Intl.DisplayNames(["en"],{type:"region"});
 let version=0;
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
     focusDate=selectedDay=state.start;group="All";savedOnly=false;wide=false;chosen=null;selectedId=null;openVisits.clear();
     oldBoard();
   }
   screen.close();document.body.classList.remove("welcoming");
   WorldMap.cityPicks(state.dest,()=>{
     if(currentView==="explore")renderExplore();
     if(currentView==="board"&&!wide)renderBoard()
   });

   setView("explore");showLeaf();leaf.invalidateSize();
   leaf.setView([dest.lat,dest.lon],12,{animate:false});
   if(change){chooseDest(state.dest);window.resetTripHistory()}
   else{refreshTripLabels();renderExplore();flyDestination()}
 }
 // A single textured sphere. The label positions use the forward transform
 // of the same orthographic projection used to sample the Earth texture.
 function sphere(canvas){
   let gl;
   try{
     gl=canvas.getContext("webgl",{antialias:false,alpha:false,powerPreference:"low-power"});
     if(gl){
       const program=gl.createProgram();
       function shader(kind,src){
         const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
         if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
         gl.attachShader(program,sh)
       }
       shader(gl.VERTEX_SHADER,`
         attribute vec2 xy;
         varying vec2 uv;
         void main(){uv=xy;gl_Position=vec4(xy,0.,1.);}
       `);
       shader(gl.FRAGMENT_SHADER,`
         precision highp float;
         varying vec2 uv;
         uniform sampler2D earth;
         uniform vec3 rotation;
         void main(){
           float z=sqrt(max(0.,1.-dot(uv,uv)));
           float lat=asin(clamp(uv.y*rotation.y+z*rotation.x,-1.,1.));
           float lon=rotation.z+atan(uv.x,z*rotation.y-uv.y*rotation.x);
           vec2 point=vec2(.5+lon/6.2831853,.5-lat/3.14159265);
           vec3 col=texture2D(earth,point).rgb;
           float sun=dot(vec3(uv,z),normalize(vec3(-.55,.6,.92)));
           float rim=pow(1.-z,3.);
           col*=.66+.42*max(0.,sun);
           col=mix(col,vec3(.70,.88,1.),rim*.55);
           gl_FragColor=vec4(col,1.);
         }
       `);
       gl.linkProgram(program);
       if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
       gl.useProgram(program);
       const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
       gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
       const xy=gl.getAttribLocation(program,"xy");
       gl.enableVertexAttribArray(xy);gl.vertexAttribPointer(xy,2,gl.FLOAT,false,0,0);
       const rotation=gl.getUniformLocation(program,"rotation");
       gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
       let loaded=false;
       return (lat,lon)=>{
         if(!texture)return;
         if(!loaded){
           gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture);
           gl.generateMipmap(gl.TEXTURE_2D);loaded=true
         }
         gl.uniform3f(rotation,Math.sin(lat),Math.cos(lat),lon);
         gl.drawArrays(gl.TRIANGLES,0,3)
       }
     }
   }catch(e){console.warn("Using software globe",e.message)}
   if(gl){const copy=canvas.cloneNode();canvas.replaceWith(copy);canvas=copy}
   // Software path caches the expensive spherical lookup during idle spin.
   const ctx=canvas.getContext("2d",{alpha:false});
   let width,source,output,lookup,buffer,tilt;
   return (lat,lon,fast)=>{
     if(!texture)return;
     const sz=fast?388:640;
     if(sz!==width){
       width=canvas.width=canvas.height=sz;
       source=new Uint32Array(texture.data.buffer);
       output=ctx.createImageData(sz,sz);buffer=new Uint32Array(output.data.buffer);
       lookup=new Uint32Array(sz*sz);tilt=null
     }
     if(tilt!==lat){
       tilt=lat;
       const c=Math.cos(lat),s=Math.sin(lat);
       for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
         const u=(2*x+1)/sz-1,v=1-(2*y+1)/sz,z=Math.sqrt(Math.max(0,1-u*u-v*v));
         const a=Math.asin(v*c+z*s),b=Math.atan2(u,z*c-v*s);
         lookup[y*sz+x]=Math.min(1023,Math.floor(512-1024*a/Math.PI))*2048+(Math.floor(1024+1024*b/Math.PI)&2047)
       }
     }
     const phase=lon*1024/Math.PI,offset=Math.floor(phase),t=Math.floor((phase-offset)*256);
     // Sub-texel interpolation avoids visible stepping at idle speed.
     const blend=(u,v,mask)=>(((u&mask)*(256-t)+(v&mask)*t)>>>8)&mask;
     for(let i=0;i<buffer.length;i++){
       const a=lookup[i],row=a&~2047,x=(a+offset)&2047,u=source[row+x];
       if(fast)buffer[i]=u;
       else{
         const v=source[row+((x+1)&2047)];
         buffer[i]=0xff000000|blend(u,v,0xff00ff)|blend(u,v,0xff00)
       }
     }
     ctx.putImageData(output,0,0)
   }
 }
 const planet=$("planet"),draw=sphere($("planetImage")),motion=matchMedia("(prefers-reduced-motion: reduce)");
 const destinations=["Melbourne","Singapore","Tokyo","London","Paris","New York City","Sydney","Cape Town","Dubai","Rio de Janeiro","San Francisco","Vancouver","Honolulu","Auckland","Seoul","Bangkok","Mexico City","Cairo","Rome","Istanbul","Lisbon","Marrakesh","Nairobi","Mumbai","Beijing","Hong Kong","Taipei","Perth","Brisbane","Denpasar","Manila","Kathmandu","Osaka","Reykjavík","Buenos Aires","Lima","Santiago","Cancún","Toronto","Chicago","Los Angeles","Miami","Madrid","Berlin","Stockholm","Athens","Casablanca","Dakar","Accra","Zanzibar","Muscat","Delhi","Ulaanbaatar","Jakarta","Hanoi","Helsinki","Boston","Bogotá","Las Vegas","Suva","Anchorage","Seattle","Oslo","Papeete","Apia","Guam","Sapporo"];
 let lat=-5,lon=120,velocity=0,tiltVelocity=0,drag=null,hover=null,last=0,frame=0,pausedUntil=0;
 const touches=new Map();
 let zoom=1,targetZoom=1,pinch=0;
 let flight=null,suggestion=null;
 function resetSuggestion(){
   flight=null;suggestion=null;
   $("suggestion").textContent="";
   for(const p of pins)p.el.classList.remove("suggested")
 }
 $("surprise").onclick=async()=>{
   await ready;
   clear();
   const options=pins.filter(p=>p.d!==suggestion&&Math.abs((p.d.lon-lon+540)%360-180)>47);
   const pick=options[Math.floor(Math.random()*options.length)]||pins[0];
   if(!pick)return;
   resetSuggestion();
   suggestion=pick.d;
   input.value=suggestion.name;
   $("suggestion").textContent=suggestion.name+", "+suggestion.country;
   pick.el.classList.add("suggested");
   pins.splice(pins.indexOf(pick),1);pins.unshift(pick);
   velocity=tiltVelocity=0;targetZoom=1;
   flight={start:performance.now(),lat,lon,delta:(suggestion.lon-lon+540)%360-180};
   pausedUntil=flight.start+7500;
   invalidate()
 };
 function magnify(factor){
   targetZoom=clamp(targetZoom*factor,.65,2.35);
   invalidate()
 }
 planet.addEventListener("wheel",e=>{
   e.preventDefault();
   magnify(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1)*(e.ctrlKey?.009:.0016),-.35,.35)))
 },{passive:false});
 function span(){
   const [a,b]=touches.values();
   return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
 }
 let width=0,pins=[],suppressUntil=0;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 function addPins(){
   const selected=new Set(destinations);
   const byName=new Map();
   for(const d of cities)if(selected.has(d.name)&&!byName.has(d.name))byName.set(d.name,d);
   $("cityPins").replaceChildren();pins=[];
   for(const name of selected){
     const d=byName.get(name);if(!d)continue;
     const el=button(name==="New York City"?"New York":name,()=>{if(performance.now()>suppressUntil)enter(d)});
     el.onpointerenter=()=>{if(!drag&&Math.abs(velocity)<6)hover=el};
     el.onpointerleave=()=>{if(hover===el)hover=null};
     el.tabIndex=-1;el.setAttribute("aria-hidden","true");
     const a=deg(d.lat);
     pins.push({el,d,s:Math.sin(a),c:Math.cos(a),b:deg(d.lon),opacity:0,shown:false});
     $("cityPins").append(el)
   }
   invalidate()
 }
 function labels(a,b,dt){
   const shown=[],c=Math.cos(a),s=Math.sin(a),r=width/2;
   for(const p of pins){
     const cos=p.c*Math.cos(p.b-b),z=p.s*s+cos*c;
     const x=p.c*Math.sin(p.b-b)*r,y=(cos*s-p.s*c)*r;
     const edge=clamp((z-.42)/.28,0,1);
     const limit=width*zoom<380?4:zoom>1.2?11:7;
     const visible=edge>0&&Math.hypot(Math.abs(x)+Math.min(55,p.el.textContent.length*4),Math.abs(y+10)+17)<r&&shown.length<limit&&!shown.some(q=>Math.abs(q.x-x)*zoom<(width<380?94:116)&&Math.abs(q.y-y)*zoom<(width<380?42:53));
     if(visible)shown.push({x,y});
     const target=visible?edge:0;
     p.opacity+=(target-p.opacity)*(1-Math.exp(-dt*(visible?7:12)));
     if(!visible&&(z<=.05||p.opacity<.01))p.opacity=0;
     if(!p.opacity&&!p.shown)continue;
     const el=p.el;
     p.shown=p.opacity>0;
     el.style.transform="translate3d("+x+"px,"+y+"px,0) translate(-50%,-8px) scale("+(0.88+.12*p.opacity)/zoom+")";
     el.style.opacity=p.opacity;
     const active=visible&&p.opacity>.48;
     if(el.tabIndex!==(active?0:-1)){
       el.tabIndex=active?0:-1;el.style.pointerEvents=active?"auto":"none";el.setAttribute("aria-hidden",String(!active))
     }
   }
 }
 function invalidate(){
   if(!frame&&screen.open&&!document.hidden)frame=requestAnimationFrame(tick)
 }
 function tick(now){
   frame=0;
   if(!screen.open||document.hidden)return;
   const dt=Math.min(.055,Math.max(.001,(now-(last||now-16))/1000));last=now;
   if(flight){
     const t=motion.matches?1:clamp((now-flight.start)/1150,0,1);
     const ease=t*t*(3-2*t);
     lat=flight.lat+(suggestion.lat-flight.lat)*ease;
     lon=flight.lon+flight.delta*ease;
     if(t===1)flight=null
   }else if(!drag&&!motion.matches){
     const idle=now>pausedUntil&&!hover&&!$("cityPins").contains(document.activeElement)?1.7:0;
     const damping=Math.exp(-dt*(Math.abs(velocity)>6?1.12:2.6));
     velocity=idle+(velocity-idle)*damping;tiltVelocity*=Math.exp(-dt*3);
     if(Math.abs(tiltVelocity)<.5)tiltVelocity=0;
     lon+=velocity*dt;lat=clamp(lat+tiltVelocity*dt,-82,82)
   }
   if(zoom!==targetZoom){
     zoom+= (targetZoom-zoom)*(motion.matches?1:1-Math.exp(-dt*(pinch?32:16)));
     if(Math.abs(zoom-targetZoom)<.001)zoom=targetZoom;
     planet.style.scale=zoom
   }
   lon=(lon+540)%360-180;
   draw(deg(lat),deg(lon),!!flight||!!drag||Math.abs(tiltVelocity)>0);
   labels(deg(lat),deg(lon),motion.matches?1:dt);
   if(!motion.matches)invalidate()
 }
 planet.onpointerdown=e=>{
   if(e.button!==0||touches.size>=2)return;
   flight=null;
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(touches.size===2){
     planet.setPointerCapture(e.pointerId);
     pinch=span();drag.moved=true;velocity=tiltVelocity=0;return
   }
   hover=null;velocity=tiltVelocity=0;
   drag={x:e.clientX,y:e.clientY,id:e.pointerId,at:e.timeStamp,moved:false};
   e.target.setPointerCapture(e.pointerId);planet.classList.add("spinning")
 };
 planet.onpointermove=e=>{
   if(!touches.has(e.pointerId))return;
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pinch){const dist=span();magnify(dist/pinch);pinch=dist;return}
   if(drag?.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<4)return;
   if(!drag.moved)planet.focus({preventScroll:true});
   drag.moved=true;
   const gain=130/(width*zoom),t=Math.max(8,e.timeStamp-drag.at)/1000;
   lon-=dx*gain;lat=clamp(lat+dy*gain,-82,82);
   velocity=clamp(velocity*.45-dx*gain*.55/t,-350,350);
   tiltVelocity=clamp(tiltVelocity*.45+dy*gain*.55/t,-110,110);
   Object.assign(drag,{x:e.clientX,y:e.clientY,at:e.timeStamp});invalidate()
 };
 planet.onlostpointercapture=planet.onpointercancel=planet.onpointerup=e=>{
   if(!touches.delete(e.pointerId))return;
   if(pinch){
     pinch=0;suppressUntil=performance.now()+350;
     const [[id,pt]]=touches;
     drag={...pt,id,moved:true,at:e.timeStamp};return
   }
   if(drag.moved)suppressUntil=performance.now()+250;
   if(e.timeStamp-drag.at>95||motion.matches)velocity=tiltVelocity=0;
   drag=null;planet.classList.remove("spinning");pausedUntil=performance.now()+700;invalidate()
 };
 planet.onkeydown=e=>{
   if(["+","=","-","0"].includes(e.key)){
     e.preventDefault();magnify(e.key==="0"?1/targetZoom:e.key==="-"?.8:1.25);return
   }
   const move={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key];
   if(!move)return;
   e.preventDefault();flight=null;lon+=move[0];lat=clamp(lat+move[1],-82,82);pausedUntil=performance.now()+1700;invalidate()
 };
 new ResizeObserver(()=>{width=planet.clientWidth;invalidate()}).observe(planet);
 motion.addEventListener("change",invalidate);document.addEventListener("visibilitychange",invalidate);
 window.paintWelcome=invalidate;
 const terms=new Map();
 const ready=Streets.reader("cities.bin").then(rows=>{
   const countries=new Map();
   for(const [name,code,lon,lat,,ascii,timezone] of rows){
     if(name===MEL.name&&code==="AU")continue;
     if(!countries.has(code))countries.set(code,display.of(code));
     cities.push({name,code,lon,lat,ascii,timezone,country:countries.get(code),region:countries.get(code),
       currency:currencyFor(code)})
   }
   for(const d of cities)terms.set(d,[normalize(d.ascii||d.name),normalize(d.name)]);
   addPins()
 }).catch(()=>{addPins();input.placeholder="Offline · Melbourne available"});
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
 input.oninput=()=>{resetSuggestion();search()};input.onfocus=()=>search();
 $("cityForm").onsubmit=e=>{e.preventDefault();if(suggestion&&input.value===suggestion.name)enter(suggestion);else search(true)};
 screen.onclick=e=>{if(!e.target.closest("#cityForm"))clear()};
 screen.onkeydown=e=>{e.stopPropagation();if(e.key==="Escape"&&!matches.hidden){e.preventDefault();clear()}};
 function welcome(){
   stopPlay();input.value="";clear();resetSuggestion();
   document.body.classList.add("welcoming");screen.showModal();
   touches.clear();pinch=0;zoom=targetZoom=1;planet.style.scale=1;velocity=tiltVelocity=0;planet.classList.remove("spinning");width=planet.clientWidth;last=0;hover=null;drag=null;invalidate()
 }
 screen.oncancel=e=>{e.preventDefault();screen.close();document.body.classList.remove("welcoming");setView("board")};
 screen.onclose=()=>{cancelAnimationFrame(frame);frame=0};
 $("brand").onclick=e=>{e.preventDefault();welcome()};
 $("brand").title="Choose a destination";
 $("tripMenu").append(button("Change trip ↗",welcome));
 window.switchDestination=d=>{
   if(Streets.inMel(d.lon,d.lat)&&isMel())chooseDest(d);
   else enter(d)
 };
 addPins();
 welcome()
})();
