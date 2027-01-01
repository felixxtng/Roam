// Refract a copy of the actual heading only while the pointer disturbs it.
// Native text stays in the accessibility tree and handles all idle rendering.
(()=>{
 const title=document.getElementById("welcomeTitle"),dialog=document.getElementById("welcome");
 const canvas=title.querySelector("canvas"),ctx=canvas.getContext("2d");
 const plate=document.createElement("canvas"),ink=plate.getContext("2d",{willReadFrequently:true});
 const motion=matchMedia("(prefers-reduced-motion: reduce)");
 if(!ctx||!ink||!("letterSpacing" in ink))return;
 const first=title.querySelector("strong"),second=title.querySelector("em"),dot=second.querySelector("span");
 let grid,pointer,previous,splash,frame=0,last=0,carry=0,release=0;

 function imprint(){
   const box=title.getBoundingClientRect(),scale=Math.min(2,devicePixelRatio);
   const size=Math.max(3,Math.min(6,parseFloat(getComputedStyle(first).fontSize)/18));
   const cell=Math.round(size*scale),pad=6*cell;
   const cols=Math.ceil(box.width*scale/cell)+12,rows=Math.ceil(box.height*scale/cell)+12;
   const w=canvas.width=plate.width=cols*cell,h=canvas.height=plate.height=rows*cell;
   Object.assign(canvas.style,{width:w/scale+"px",height:h/scale+"px",left:-pad/scale+"px",top:-pad/scale+"px"});
   // Inline zero-height markers give the real baselines, even with a fallback font.
   const lines=[first,second,dot].map(el=>{
     const style=getComputedStyle(el),anchor=(el.querySelector("i")||el).getBoundingClientRect();
     return {text:el===second?el.firstElementChild.nextSibling.data:el.textContent,
       x:(anchor.left-box.left)*scale+pad,y:((el===dot?second.querySelector("i").getBoundingClientRect():anchor).top-box.top)*scale+pad,
       font:style.fontStyle+" "+style.fontWeight+" "+parseFloat(style.fontSize)*scale+"px "+style.fontFamily,
       spacing:parseFloat(style.letterSpacing)*scale+"px"}
   });
   const count=rows*cols;
   grid={w,h,cols,rows,cell,pad,scale,lines,points:[],surface:new Float32Array(count),prior:new Float32Array(count)};
   tint();
   const data=ink.getImageData(0,0,w,h).data;
   for(let y=cell;y<h-cell;y+=cell)for(let x=cell;x<w-cell;x+=cell){
     let coverage=0;
     for(let j=y;j<y+cell;j++)for(let i=x;i<x+cell;i++)coverage+=data[4*(j*w+i)+3];
     if(!coverage)continue;
     const index=(y*cols+x)/cell;
     grid.points.push({index,x,y,side:Math.sqrt(coverage/255),accent:x+cell/2>=lines[2].x&&y>lines[1].y-cell*5,
       dx:0,dy:0,strength:0})
   }
 }
 function tint(){
   const palette=dialog.style.getPropertyValue("--ink");
   if(grid.palette===palette)return;
   grid.palette=palette;
   const color=getComputedStyle(title).color,accent=getComputedStyle(dot).color;
   grid.color=color;grid.accent=accent;
   ink.clearRect(0,0,grid.w,grid.h);
   grid.lines.forEach(({text,x,y,font,spacing},i)=>{
     ink.font=font;ink.letterSpacing=spacing;
     ink.fillStyle=i===2?accent:color;
     ink.fillText(text,x,y)
   })
 }

 // Damped two-dimensional wave equation. Use fixed substeps so a fast mouse
 // and a slow frame have the same wave speed. The border absorbs the waves.
 function step(x,y,push){
   const {cols,rows,surface:a,prior:b}=grid;
   if(push){
     for(let j=Math.max(1,Math.floor(y)-7);j<Math.min(rows-1,y+8);j++)
       for(let i=Math.max(1,Math.floor(x)-7);i<Math.min(cols-1,x+8);i++){
         const r2=(x-i)**2+(y-j)**2;
         a[j*cols+i]+=push*Math.exp(-r2/10)
       }
   }
   for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
     const k=j*cols+i;
     const lap=a[k-1]+a[k+1]+a[k-cols]+a[k+cols]-4*a[k];
     b[k]=(a[k]+.93*(a[k]-b[k])+.36*lap)*.998;
   }
   grid.prior=a;grid.surface=b
 }
 function draw(now){
   frame=0;
   if(!dialog.open||motion.matches||document.hidden||(!pointer&&now-release>1200))return stop();
   if(!grid)imprint();
   else tint();
   const {w,h,cols,cell,pad,scale,points}=grid;
   const dt=Math.min(.05,Math.max(.001,(now-(last||now-16))/1000));last=now;
   const cursor=pointer&&{x:(pointer.x*scale+pad)/cell-.5,y:(pointer.y*scale+pad)/cell-.5};
   const from=previous||cursor;
   const dx=cursor?cursor.x-from.x:0,dy=cursor?cursor.y-from.y:0;
   const speed=Math.min(1,Math.hypot(dx,dy)/(dt*155));
   carry+=dt*90;
   const steps=Math.floor(carry);carry-=steps;
   for(let i=1;i<=steps;i++){
     const push=!cursor?0:!previous&&i===1?2.6:.032*Math.sin(now*.008)+speed*.31;
     step(cursor?from.x+dx*i/steps:0,cursor?from.y+dy*i/steps:0,push)
   }
   if(splash&&steps){
     step((splash.x*scale+pad)/cell-.5,(splash.y*scale+pad)/cell-.5,3.8);
     splash=null
   }
   previous=cursor;
   const a=grid.surface;
   ctx.clearRect(0,0,w,h);ctx.drawImage(plate,0,0);
   const active=[];
   for(const p of points){
     const k=p.index;
     const x=cursor?p.x/cell-cursor.x:0,y=cursor?p.y/cell-cursor.y:0;
     const d=Math.hypot(x,y);
     const near=cursor?Math.max(0,1-d/18):0;
     const amount=Math.min(1,near*1.85);
     p.strength+=(amount-p.strength)*(1-Math.exp(-dt*(amount>p.strength?22:6)));
     const rise=1-Math.exp(-dt*21);
     const radial=near*near*3.7/(d+1.6);
     const gx=a[k-1]-a[k+1],gy=a[k-cols]-a[k+cols];
     p.dx+=(Math.tanh(.58*gx+x*radial+near*dx*.25)*2.2-p.dx)*rise;
     p.dy+=(Math.tanh(.58*gy+y*radial+near*dy*.25)*2.2-p.dy)*rise;
     p.blend=Math.min(1,p.strength+.35*(Math.abs(p.dx)+Math.abs(p.dy)));
     if(p.blend<.014)continue;
     ctx.clearRect(p.x,p.y,cell,cell);
     active.push(p)
   }
   // Draw after clearing all disturbed cells, so adjacent ripples can overlap.
   for(const p of active){
     const x=p.x+p.dx*cell,y=p.y+p.dy*cell;
     if(p.blend<1){
       ctx.globalAlpha=Math.min(1,2*(1-p.blend));
       ctx.drawImage(plate,p.x,p.y,cell,cell,x,y,cell,cell)
     }
     const side=p.side*(1-.13*p.blend),inset=(cell-side)/2;
     ctx.fillStyle=p.accent?grid.accent:grid.color;
     ctx.globalAlpha=Math.min(1,p.blend*2);ctx.fillRect(x+inset,y+inset,side,side)
   }
   ctx.globalAlpha=1;
   title.classList.add("rippling");
   frame=requestAnimationFrame(draw)
 }
 function move(e){
   if(motion.matches||!e.isPrimary)return;
   const r=title.getBoundingClientRect();
   pointer={x:e.clientX-r.left,y:e.clientY-r.top};
   if(e.type==="pointerdown")splash=pointer;
   if(!frame)frame=requestAnimationFrame(draw)
 }
 function leave(){pointer=previous=null;release=performance.now()}
 function stop(){
   if(frame)cancelAnimationFrame(frame);
   frame=last=carry=0;grid=pointer=previous=splash=null;
   title.classList.remove("rippling")
 }
 title.addEventListener("pointermove",move);
 title.addEventListener("pointerdown",move);
 title.addEventListener("pointerleave",leave);
 title.addEventListener("pointercancel",leave);
 title.addEventListener("pointerup",e=>{if(e.pointerType==="touch")leave()});
 dialog.addEventListener("close",stop);
 motion.addEventListener("change",stop);
 window.addEventListener("resize",stop);
 document.addEventListener("visibilitychange",stop)
})();
