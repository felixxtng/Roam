// The welcome globe uses local day and night textures.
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
       if(!Drafts.write(key(state.dest),state))throw new Error("Unable to save your current trip. Check browser storage.");
       const old=Drafts.load(key(dest),defaults);
       state=old||{...structuredClone(defaults),dest,origin:"destination",stays:dest===MEL?[structuredClone(MONASH)]:[],items:[],saved:[],custom:[]};
     }catch(error){matches.hidden=false;matches.textContent=error.message;return}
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
 const day=new Image(),night=new Image();
 night.onerror=()=>invalidate();
 day.onload=night.onload=()=>invalidate();
 day.src="vendor/earth.jpg";night.src="vendor/earth-night.jpg";
 // Share the twilight width, colour and strength between both renderers.
 // Moving the centre past each limb keeps the endpoints fully day or night.
 const twilightWidth=.21, gold=[255,190,87],goldStrength=.58;
 const goldPixel=(255<<24)|(gold[2]<<16)|(gold[1]<<8)|gold[0];
 function sphere(canvas){
   let gl;
   try{
     gl=canvas.getContext("webgl",{antialias:false,alpha:false,powerPreference:"low-power"});
     if(gl&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096){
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
         uniform sampler2D earth,lights;
         uniform vec3 rotation;
         uniform float phase;
         void main(){
           float z=sqrt(max(0.,1.-dot(uv,uv)));
           float lat=asin(clamp(uv.y*rotation.y+z*rotation.x,-1.,1.));
           float lon=rotation.z+atan(uv.x,z*rotation.y-uv.y*rotation.x);
           vec2 point=vec2(.5+lon/6.2831853,.5-lat/3.14159265);
           vec3 day=texture2D(earth,point,-.4).rgb;
           vec3 night=texture2D(lights,point,-.55).rgb;
           float axis=dot(uv,vec2(.878,-.475));
           float horizon=.5+atan(axis,max(.00001,z))/3.14159265;
           const float width=${twilightWidth};
           float light=1.-smoothstep(horizon,horizon+2.*width,phase*(1.+2.*width));
           float rim=pow(1.-z,4.);
           vec3 afterDark=vec3(.012,.045,.09)+night*vec3(1.75,1.48,1.12)+day*.068;
           vec3 col=mix(afterDark,day*(.86+.17*z),light);
           float glow=4.*light*(1.-light);
           const vec3 gold=vec3(${gold.map(c=>c.toFixed(1)).join(",")})/255.;
           col=mix(col,gold,glow*${goldStrength});
           col=mix(col,vec3(.53,.80,1.),rim*.45);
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
       const phaseUniform=gl.getUniformLocation(program,"phase");
       let loaded=false;
       const maxSize=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
       function upload(name,unit,image){
         gl.activeTexture(gl.TEXTURE0+unit);
         gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
         gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
         gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
         gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
         gl.generateMipmap(gl.TEXTURE_2D);
         gl.uniform1i(gl.getUniformLocation(program,name),unit)
       }
       return (lat,lon)=>{
         if(!day.complete||!day.naturalWidth||!night.complete)return;
         if(!loaded){
           upload("earth",0,day);
           upload("lights",1,night.naturalWidth?night:day);
           loaded=true
         }
         // Allocate in resolution steps so a pinch doesn't resize every frame.
         const size=Math.min(maxSize,Math.ceil(width*zoom*Math.max(1.5,devicePixelRatio)/256)*256);
         if(size&&canvas.width!==size){
           canvas.width=canvas.height=size;
           gl.viewport(0,0,size,size)
         }
         gl.uniform3f(rotation,Math.sin(lat),Math.cos(lat),lon);
         gl.uniform1f(phaseUniform,phase);
         gl.drawArrays(gl.TRIANGLES,0,3)
       }
     }
   }catch(e){console.warn("Using software globe",e.message)}
   if(gl){const copy=canvas.cloneNode();canvas.replaceWith(copy);canvas=copy}
   // Software path caches the expensive spherical lookup during idle spin.
   canvas.classList.add("software");
   const ctx=canvas.getContext("2d",{alpha:false});
   let source,lights,output,lookup,buffer,tilt,phaseMask;
   const sunMap=new Uint16Array(1025),warmth=new Uint8Array(1025);
   function pixels(image,w){
     const c=document.createElement("canvas");
     c.width=w;c.height=w/2;
     const cx=c.getContext("2d");
     cx.drawImage(image,0,0,w,w/2);
     const pixels=cx.getImageData(0,0,w,w/2).data;
     c.width=c.height=0;
     return pixels
   }
   function sample(data,i,offset,t,mask){
     const x=(i+offset)&mask,row=i&~mask;
     const a=data[row+x],b=data[row+((x+1)&mask)];
     return mix(a,b,t)
   }
   // Parallel interpolation of packed colour channels with 8-bit weights.
   function mix(a,b,t){
     const w=256-t;
     return 0xff000000|((((a&0xff00ff)*w+(b&0xff00ff)*t)>>>8)&0xff00ff)|
       ((((a&0xff00)*w+(b&0xff00)*t)>>>8)&0xff00)
   }
   return (lat,lon,fast)=>{
     if(!day.complete||!day.naturalWidth||!night.complete)return;
     if(!source){
       source=new Uint32Array(pixels(day,4096).buffer);
       const dark=pixels(night.naturalWidth?night:day,2048);
       for(let i=0;i<dark.length;i+=4){
         dark[i]=dark[i]*1.75+5;
         dark[i+1]=dark[i+1]*1.48+17;
         dark[i+2]=dark[i+2]*1.12+31
       }
       lights=new Uint32Array(dark.buffer)
     }
     const sz=fast?Math.min(560,width):Math.min(1152,Math.ceil(width*zoom*Math.max(1.15,devicePixelRatio)/128)*128);
     if(!sz)return;
     if(sz!==output?.width){
       canvas.width=canvas.height=sz;
       output=ctx.createImageData(sz,sz);buffer=new Uint32Array(output.data.buffer);
       lookup=new Uint32Array(sz*sz);phaseMask=new Uint16Array(sz*sz);tilt=null
     }
     if(tilt!==lat){
       const c=Math.cos(lat),s=Math.sin(lat);
       for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
         const u=(2*x+1)/sz-1,v=1-(2*y+1)/sz,r2=u*u+v*v;
         if(r2>1)continue;
         const z=Math.sqrt(1-r2),i=y*sz+x;
         const a=Math.asin(Math.min(1,Math.max(-1,v*c+z*s))),b=Math.atan2(u,z*c-v*s);
         lookup[i]=Math.min(2047,Math.floor(1024-2048*a/Math.PI))*4096+(Math.floor(2048+2048*b/Math.PI)&4095);
         if(tilt===null){
           phaseMask[i]=Math.round(1024*(.5+Math.atan2(.878*u-.475*v,z)/Math.PI))
         }
       }
       tilt=lat
     }
     const texel=lon*2048/Math.PI,offset=Math.floor(texel),t=Math.floor((texel-offset)*256);
     const half=offset>>1,ht=((offset&1)*256+t)>>1;
     // Only compute colour weights for the 1,025 possible sunset angles.
     const changing=phase>0&&phase<1;
     if(changing){
       for(let i=0;i<=1024;i++){
         const horizon=i/1024;
         const f=1-ramp(horizon,horizon+2*twilightWidth,phase*(1+2*twilightWidth));
         sunMap[i]=Math.round(f*256);
         const glow=4*f*(1-f);
         warmth[i]=Math.round(256*glow*goldStrength)
       }
     }
     for(let i=0;i<buffer.length;i++){
       const a=lookup[i],angle=phaseMask[i],f=changing?sunMap[angle]:phase===0?256:0;
       const lit=f?sample(source,a,offset,t,4095):0;
       // Each night texel covers two rows and two columns of the day map.
       const fraction=ht+((a&1)<<7);
       const dim=f<256?sample(lights,((a>>13)<<11)|((a>>1)&2047),half+(fraction>>8),fraction&255,2047):0;
       buffer[i]=f===256?lit:f===0?dim:mix(mix(dim,lit,f),goldPixel,warmth[angle])
     }
     ctx.putImageData(output,0,0)
   }
 }
 const planet=$("planet"),draw=sphere($("planetImage")),motion=matchMedia("(prefers-reduced-motion: reduce)");
 const destinations=["Melbourne","Singapore","Tokyo","London","Paris","New York City","Sydney","Cape Town","Dubai","Rio de Janeiro","San Francisco","Vancouver","Honolulu","Auckland","Seoul","Bangkok","Mexico City","Cairo","Rome","Istanbul","Lisbon","Marrakesh","Nairobi","Mumbai","Beijing","Hong Kong","Taipei","Perth","Brisbane","Denpasar","Manila","Kathmandu","Osaka","Reykjavík","Buenos Aires","Lima","Santiago","Cancún","Toronto","Chicago","Los Angeles","Miami","Madrid","Berlin","Stockholm","Athens","Casablanca","Dakar","Accra","Zanzibar","Muscat","Delhi","Ulaanbaatar","Jakarta","Hanoi","Helsinki","Boston","Bogotá","Las Vegas","Suva","Anchorage","Seattle","Oslo","Papeete","Apia","Guam","Sapporo"];
 let lat=1,lon=130,velocity=0,tiltVelocity=0,drag=null,hover=null,last=0,frame=0,pausedUntil=0;
 const touches=new Map();
 let zoom=1,targetZoom=1,pinch=0;
 function magnify(factor){
   targetZoom=clamp(targetZoom*factor,.65,2.35);
   invalidate()
 }
 planet.addEventListener("wheel",e=>{
   e.preventDefault();
   const unit=e.deltaMode===1?16:e.deltaMode===2?width:1;
   if(e.ctrlKey||e.metaKey){
     magnify(Math.exp(-clamp(e.deltaY*unit*.009,-.35,.35)));
     return
   }
   if(drag)return;
   const delta=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*unit;
   hover=null;
   if(motion.matches)lon+=delta*.25;
   else velocity=clamp(velocity+delta*.84,-maxSpin,maxSpin);
   invalidate()
 },{passive:false});
 function span(){
   const [a,b]=touches.values();
   return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
 }
 let width=0,pins=[],suppressUntil=0;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 // Measure a revolution before wrapping longitude. A swipe or keyboard
 // rotation counts too, but reversing direction unwinds the current turn.
 const turnSpeed=360/81,twilightMs=10000,maxSpin=480;
 let spinPeak=0,transitionRate=1,elapsed=0;
 let rotation=0,previousLon=lon,transitionStart=null,nightTime=false,phase=0;
 const smooth=t=>t*t*(3-2*t);
 const ramp=(a,b,t)=>smooth(clamp((t-a)/(b-a),0,1));
 function atmosphere(t){
   const style=screen.style;
   // Hold the golden sky under the deepening blue right through nightfall.
   // This keeps white from leaking back in as the gold fades.
   style.setProperty("--dusk",ramp(0,.46,t));
   style.setProperty("--blue-hour",ramp(.32,.78,t));
   style.setProperty("--dark",ramp(.49,1,t));
   style.setProperty("--stars",ramp(.62,1,t));
   // Give the lettering a soft edge while the sky passes through midtones.
   const ink=ramp(.53,.69,t);
   style.setProperty("--ink",ink*100+"%");
   style.setProperty("--contrast",4*ink*(1-ink));
   style.setProperty("--glass",ramp(.25,.91,t)*100+"%")
 }
 function daylight(now,dt){
   // Remember the flick that carried us across the seam, even as it slows.
   spinPeak=Math.max(Math.abs(velocity),spinPeak*Math.exp(-dt*.65));
   const rate=1+Math.min(5,Math.max(0,spinPeak-turnSpeed)/65);
   if(transitionStart===null){
     rotation+=lon-previousLon;
     if(Math.abs(rotation)>=360){
       transitionStart=now;
       elapsed=0;
       transitionRate=rate;
       rotation=0
     }
   }
   if(transitionStart!==null){
     // Integrate the rate so a second flick can accelerate dusk without a jump.
     transitionRate+=Math.max(0,rate-transitionRate)*(1-Math.exp(-dt*9));
     elapsed+=Math.max(0,now-transitionStart)*transitionRate;
     transitionStart=now;
     const t=motion.matches?1:Math.min(elapsed/twilightMs,1);
     // Keep the terminator moving across the sphere at dawn and dusk.
     // A long, nearly linear glide avoids spending most of dusk at the edges.
     const progress=.75*t+.25*smooth(t);
     phase=nightTime?1-progress:progress;
     atmosphere(phase);
     if(t===1){
       spinPeak=0;nightTime=!nightTime;
       transitionStart=null
     }
   }
 }
 // A sparse, stationary sky fades in only after sunset.
 const stars=document.createElement("div");
 stars.className="nightSky";stars.setAttribute("aria-hidden","true");
 for(let i=1;i<=42;i++){
   const star=document.createElement("i");
   const size=i%6===0?2:1.25;
   star.style.cssText="left:"+(i*61.8034%100)+"%;top:"+(i*i*13.213%99)+"%;width:"+size+"px;height:"+size+"px;opacity:"+(0.28+(i%5)*.10);
   stars.append(star)
 }
 const blueHour=document.createElement("div");
 blueHour.className="blueHour";blueHour.setAttribute("aria-hidden","true");
 screen.prepend(blueHour,stars);
 function addPins(){
   const selected=new Set(destinations);
   const byName=new Map();
   for(const d of cities)if(selected.has(d.name)&&!byName.has(d.name))byName.set(d.name,d);
   $("cityPins").replaceChildren();pins=[];
   for(const name of selected){
     const d=byName.get(name);if(!d)continue;
     const el=button(name==="New York City"?"New York":name,()=>{if(performance.now()>suppressUntil)enter(d)});
     el.onpointermove=()=>{if(!drag&&Math.abs(velocity)<=turnSpeed+1)hover=el};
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
   const dt=Math.min(.1,Math.max(.001,(now-(last||now-16))/1000));last=now;
   if(!drag&&!motion.matches){
     const idle=now>pausedUntil&&!hover&&!$("cityPins").contains(document.activeElement)?turnSpeed:0;
     const damping=Math.exp(-dt*(hover?18:Math.abs(velocity)>6?1.12:2.6));
     velocity=idle+(velocity-idle)*damping;tiltVelocity*=Math.exp(-dt*3);
     if(Math.abs(tiltVelocity)<.5)tiltVelocity=0;
     lon+=velocity*dt;lat=clamp(lat+tiltVelocity*dt,-82,82)
   }
   if(zoom!==targetZoom){
     zoom+= (targetZoom-zoom)*(motion.matches?1:1-Math.exp(-dt*(pinch?32:16)));
     if(Math.abs(zoom-targetZoom)<.001)zoom=targetZoom;
     planet.style.scale=zoom
   }
   daylight(now,dt);
   lon=((lon+180)%360+360)%360-180;
   previousLon=lon;
   draw(deg(lat),deg(lon),!!drag||Math.abs(tiltVelocity)>0);
   labels(deg(lat),deg(lon),motion.matches?1:dt);
   if(!motion.matches)invalidate()
 }
 planet.onpointerdown=e=>{
   if(e.button!==0||touches.size>=2)return;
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
   velocity=clamp(velocity*.45-dx*gain*.55/t,-maxSpin,maxSpin);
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
   e.preventDefault();lon+=move[0];lat=clamp(lat+move[1],-82,82);pausedUntil=performance.now()+1700;invalidate()
 };
 new ResizeObserver(()=>{width=planet.clientWidth;invalidate()}).observe(planet);
 motion.addEventListener("change",invalidate);document.addEventListener("visibilitychange",()=>{
   if(!document.hidden&&transitionStart!==null&&last)transitionStart+=performance.now()-last;
   if(!document.hidden){last=0;invalidate()}
 });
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
 input.oninput=()=>{search()};input.onfocus=()=>search();
 $("cityForm").onsubmit=e=>{e.preventDefault();search(true)};
 screen.onclick=e=>{if(!e.target.closest("#cityForm"))clear()};
 screen.onkeydown=e=>{e.stopPropagation();if(e.key==="Escape"&&!matches.hidden){e.preventDefault();clear()}};
 function welcome(){
   stopPlay();input.value="";clear();
   document.body.classList.add("welcoming");screen.showModal();
   spinPeak=0;previousLon=lon;rotation=0;nightTime=false;phase=0;transitionStart=null;atmosphere(0);
   touches.clear();pinch=0;zoom=targetZoom=1;planet.style.scale=1;velocity=turnSpeed;tiltVelocity=0;pausedUntil=0;planet.classList.remove("spinning");width=planet.clientWidth;last=0;hover=null;drag=null;invalidate()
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
