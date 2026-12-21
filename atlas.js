// Costa Dorada. Coordinates on this north-up chart match the driving simulation.
(() => {
 'use strict';
 const extent=96000, half=extent/2, gold='#ffca28';
 const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const km=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km';

 // Sample a fixed amount of terrain regardless of the size of the region.
 // Refresh a local inset only after the player finishes moving the map.
 function relief(region,x0,z0,span,size) {
  const tex=document.createElement('canvas');
  tex.width=tex.height=size;
  const ctx=tex.getContext('2d'),pixels=ctx.createImageData(size,size);
  const palette={coast:[49,68,72],orchard:[57,74,60],forest:[34,65,61],desert:[87,72,61],highlands:[63,66,76]};
  const prev=new Float32Array(size),step=span/size;
  for(let row=0,i=0;row<size;row++){
   let left=0;
   for(let col=0;col<size;col++,i+=4){
    const x=x0+(col+.5)*step,z=z0+(row+.5)*step;
    const h=region.height(x,z),water=h< -1.9;
    const tint=water?[23,66,93]:palette[region.biome(x,z)]||palette.coast;
    const gradient=((col?h-left:0)+(row?h-prev[col]:0))/step;
    const shade=water?0:clamp(gradient*235,-19,23)+Math.min(h*.04,13);
    const contour=!water&&h>5&&Math.floor(h/65)!==Math.floor(left/65)?7:0;
    for(let j=0;j<3;j++)pixels.data[i+j]=tint[j]+shade+contour;
    pixels.data[i+3]=255;
    prev[col]=left=h;
   }
  }
  ctx.putImageData(pixels,0,0);
  return tex;
 }
 // Separate local batches let the camera skip distant sections at street zoom.
 function roadPaths(roads){
  const batches=[];
  for(const {points,kind} of roads)for(let i=0;i<points.length-1;i+=96){
   let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
   const end=Math.min(points.length-1,i+96),path=new Path2D(),coarse=new Path2D();
   for(let j=i;j<=end;j++){
    const [x,z]=points[j];
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,z);bottom=Math.max(bottom,z);
    if(j===i){path.moveTo(x,z);coarse.moveTo(x,z)}
    else{path.lineTo(x,z);if((j-i)%6===0||j===end)coarse.lineTo(x,z)}
   }
   batches.push({left,top,right,bottom,path,coarse,kind});
  }
  return batches;
 }

 window.createAtlas=function(region,actions){
  const panel=document.createElement('article');
  panel.id='regionPanel';panel.hidden=true;
  panel.setAttribute('aria-label','Costa Dorada regional map');
  panel.innerHTML=`
   <div class="atlasSidebar">
    <div class="atlasNav">
     <button id="atlasCity"><svg><use href="#i-arrow"/></svg>City map</button>
     <button id="atlasClose">Back <kbd>ESC</kbd></button>
    </div>
    <div class="atlasHeading"><small>REGION MAP &nbsp; / &nbsp; 96 × 96 KM</small><h1>Costa Dorada</h1></div>
    <div class="atlasList" aria-label="Destinations"></div>
    <div class="atlasChoice" aria-live="polite"><h2></h2><p></p></div>
    <div class="atlasActions">
     <button id="atlasRoute"><svg><use href="#i-pin"/></svg>Set waypoint</button>
     <button id="atlasTravel" class="primary">Fast travel <svg><use href="#i-arrow"/></svg></button>
    </div>
   </div>
   <div class="atlasSheet">
    <canvas id="regionCanvas" aria-label="Region roads. Drag to pan, scroll or pinch to zoom, tap to mark a destination."></canvas>
    <div class="atlasScope" role="group" aria-label="Map extent">
     <button id="atlasMetro" title="Show Santa Palma and downtown districts">Metro</button>
     <button id="atlasFit" title="Show whole region" aria-label="Show whole region">Country</button>
    </div>
    <div class="atlasTools">
     <button id="atlasIn" title="Zoom in" aria-label="Zoom in">+</button>
     <button id="atlasOut" title="Zoom out" aria-label="Zoom out">−</button>
     <button id="atlasLocate" title="Center on player" aria-label="Center on player"><svg><use href="#i-nav"/></svg></button>
    </div>
    <div class="atlasNote">Drag to pan &nbsp; · &nbsp; Select a stop or mark a road</div>
   </div>`;
  document.getElementById('overlay').appendChild(panel);
  const $=q=>panel.querySelector(q);
  const canvas=$('#regionCanvas'),ctx=canvas.getContext('2d'),list=$('.atlasList');
  const places=region.places, center={x:half,z:0};
  let state,chosen,overview,batches,detail,points=[],route=[];
  let zoom=1,scale=0,width=0,height=0,pending=0,fineTimer=0,scope='metro';
  // Fit both ends of the bridge and every downtown district. The terrain and
  // GPS layers retain the same coordinates at every zoom.
  const metroBounds=[0,-2400,7000,2400];
  for(const town of region.towns){
   metroBounds[0]=Math.min(metroBounds[0],town.x-100);
   metroBounds[1]=Math.min(metroBounds[1],town.z-260);
   metroBounds[2]=Math.max(metroBounds[2],town.x+280);
   metroBounds[3]=Math.max(metroBounds[3],town.z+260);
  }
  const baseScale=()=>Math.max(1,Math.min(width,height)-58)/extent;
  function frame(l,t,r,b,limit){
   const availableX=Math.max(80,width-120),availableY=Math.max(80,height-114);
   zoom=clamp(Math.min(availableX/Math.max(1,r-l),availableY/Math.max(1,b-t))/baseScale(),1,limit);
   center.x=(l+r)/2+12/(zoom*baseScale());
   center.z=(t+b)/2-10/(zoom*baseScale());
  }
  function preset(name){
   scope=name;
   if(name==='metro')frame(...metroBounds,192);
   else if(name==='country'){zoom=1;center.x=half;center.z=0}
   redraw();
  }
  const rows=places.map((place,i)=>{
   const b=document.createElement('button');
   b.className='atlasPlace';b.dataset.index=i;
   b.innerHTML='<strong></strong><span></span><em></em>';
   b.children[0].textContent=String(i+1).padStart(2,'0');
   b.children[1].textContent=place.name;
   b.title=place.name;
   b.onclick=()=>choose(place,true);
   list.appendChild(b);return b;
  });
  const project=p=>({x:width/2+scale*(p.x-center.x),z:height/2+scale*(p.z-center.z)});
  const world=p=>({x:center.x+(p.x-width/2)/scale,z:center.z+(p.z-height/2)/scale});
  function choose(place,focus){
   chosen=place;
   const index=places.indexOf(place);
   route=state.active?[]:region.route(state.p,[place.x,place.z],place.y);
   let meters=0;
   for(let i=1;i<route.length;i++)meters+=Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]);
   rows.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
   $('.atlasChoice h2').textContent=place.name||'Map pin';
   $('.atlasChoice p').textContent=state.active?'Finish or end your time trial to travel.':
     (meters>0?km(meters)+' by road · ':'')+(place.description||'Nearest road');
   $('#atlasTravel').disabled=index<0||!!state.active;
   $('#atlasRoute').disabled=!!state.active;
   if(focus){
    if(index>=0){
     const b=rows[index];
     if(innerWidth<=760&&innerHeight>560)list.scrollLeft=b.offsetLeft-rows[0].offsetLeft;
     else list.scrollTop=b.offsetTop-rows[0].offsetTop-list.clientHeight/2+b.clientHeight/2;
     // Fit the route and its endpoints with space left for the map labels.
     let l=place.x,r=place.x,t=place.z,bottom=place.z;
     for(const [x,z] of route){
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);bottom=Math.max(bottom,z);
     }
     scope=null;frame(l,t,r,bottom,52);
    }
    redraw();
   }
  }
  function marker(p,r,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(p.x,p.z,r,0,2*Math.PI);ctx.fill();
  }
  function roads(){
   const dx=(width/2+12)/scale,dz=(height/2+12)/scale;
   const paths={highway:new Path2D(),street:new Path2D(),ramp:new Path2D(),bridge:new Path2D(),metro:new Path2D()};
   const stride=scale*104<1.6?6:scale*104<4?3:1;
   for(const b of batches){
    if(b.right<center.x-dx||b.left>center.x+dx||b.bottom<center.z-dz||b.top>center.z+dz)continue;
    // Avoid filling the whole metro with a solid block of pavement at country scale.
    if(b.kind==='metro'&&stride>1&&Math.round((b.right-b.left>b.bottom-b.top?b.top:b.left)/104)%stride)continue;
    (paths[b.kind]||paths.street).addPath(zoom<3?b.coarse:b.path);
   }
   const rgba={metro:'#7da2ae',street:'#9bb1bb',ramp:'#cbd6da',highway:'#f2d68a',bridge:'#82ecff'};
   ctx.lineJoin=ctx.lineCap='round';
   for(const border of [true,false])for(const key of ['metro','street','ramp','highway','bridge']){
    const broad=key==='highway'||key==='bridge';
    const weight=key==='metro'?Math.max(.85,scale*18):Math.max(broad?2.3:1.05,Math.log2(zoom)*.65+(broad?2:.1),scale*(broad?18:10));
    ctx.strokeStyle=border?'#142332':rgba[key];
    ctx.lineWidth=(weight+(border?1.7:0))/scale;
    ctx.stroke(paths[key]);
   }
   if(route.length){
    ctx.beginPath();
    ctx.moveTo(route[0][0],route[0][1]);
    for(const [x,z] of route)ctx.lineTo(x,z);
    ctx.lineWidth=7/scale;ctx.strokeStyle='#16212a';ctx.stroke();
    ctx.lineWidth=4/scale;ctx.strokeStyle=gold;ctx.stroke();
   }
  }
  function labels(){
   const player=project(state.p),selected=project(chosen);
   const all=places.map((p,i)=>({...project(p),place:p,i}));
   all.sort((a,b)=>Number(b.place===chosen)-Number(a.place===chosen));
   points=[];
   ctx.font='bold 12px Bahnschrift, Arial';ctx.textBaseline='middle';ctx.textAlign='center';
   const blocked=[[player.x-14,player.z-16,player.x+14,player.z+16],[0,0,42,52],
    [width/2-92,0,width/2+92,56],[width-61,0,width,167]];
   for(const p of all){
    if(p.x<0||p.z<0||p.x>width||p.z>height||points.some(q=>distance(p,q)<30))continue;
    const active=p.place===chosen;
    blocked.push([p.x-18,p.z-18,p.x+18,p.z+18]);
    if(active)marker(p,24,'#ffca284d');
    marker(p,15,'#101b28');marker(p,12,active?gold:'#f4f9fa');
    ctx.fillStyle='#132332';ctx.fillText(p.i+1,p.x,p.z+1);points.push(p);
   }
   if(places.indexOf(chosen)<0||state.goal){
    const pin=places.indexOf(chosen)<0?selected:project({x:state.goal[0],z:state.goal[1]});
    marker(pin,11,'#101b28');marker(pin,8,gold);marker(pin,4,'#101b28');
   }
   ctx.save();ctx.translate(player.x,player.z);ctx.rotate(-state.p.yaw);
   ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(11,12);ctx.lineTo(0,7);ctx.lineTo(-11,12);ctx.closePath();
   ctx.lineWidth=3;ctx.strokeStyle='#0d1b29';ctx.stroke();ctx.fillStyle='#6df4ff';ctx.fill();ctx.restore();
   ctx.font='600 13px Bahnschrift, Arial';ctx.textAlign='left';ctx.lineJoin='round';
   for(const p of points){
    const text=p.place.name,w=ctx.measureText(text).width;
    const mid=clamp(p.x-w/2,10,width-w-10);
    for(const [x,y] of [[mid,p.z+26],[mid,p.z-26],[p.x+19,p.z],[p.x-w-19,p.z]]){
     if(x<8||x+w>width-8||y<14||y>height-34)continue;
     if(blocked.some(([l,t,r,b])=>x<r&&x+w>l&&y-9<b&&y+9>t))continue;
     ctx.fillStyle='#0c1b29e8';ctx.fillRect(x-4,y-10,w+8,19);
     ctx.fillStyle=p.place===chosen?gold:'#fff';ctx.fillText(text,x,y);
     blocked.push([x-6,y-11,x+w+6,y+11]);break;
    }
   }
  }
  function paint(){
   pending=0;
   if(panel.hidden||!width||!height)return;
   scale=zoom*baseScale();
   $('#atlasMetro').setAttribute('aria-pressed',String(scope==='metro'));
   $('#atlasFit').setAttribute('aria-pressed',String(scope==='country'));
   center.x=clamp(center.x,0,extent);center.z=clamp(center.z,-half,half);
   ctx.fillStyle='#132533';ctx.fillRect(0,0,width,height);
   ctx.save();ctx.translate(width/2,height/2);ctx.scale(scale,scale);ctx.translate(-center.x,-center.z);
   ctx.drawImage(overview,0,-half,extent,extent);
   if(detail)ctx.drawImage(detail.tex,detail.x,detail.z,detail.span,detail.span);
   const step=[100,250,500,1000,2000,5000,10000,20000].find(s=>s*scale>57)||20000;
   ctx.lineWidth=1/scale;ctx.strokeStyle='#d6f4ff13';ctx.beginPath();
   for(let i=0;i<=extent;i+=step){
    ctx.moveTo(i,-half);ctx.lineTo(i,half);
    ctx.moveTo(0,i-half);ctx.lineTo(extent,i-half);
   }
   ctx.stroke();roads();ctx.restore();
   labels();
   ctx.fillStyle='#edf6fc';ctx.strokeStyle='#edf6fc';ctx.lineWidth=2;
   ctx.font='bold 12px Bahnschrift, Arial';ctx.textAlign='center';
   ctx.fillText('N',28,21);ctx.beginPath();ctx.moveTo(23,42);ctx.lineTo(28,29);ctx.lineTo(33,42);ctx.stroke();
   ctx.textAlign='left';ctx.fillText(km(step),18,height-30);
   ctx.beginPath();ctx.moveTo(18,height-20);ctx.lineTo(18,height-15);ctx.lineTo(18+step*scale,height-15);ctx.lineTo(18+step*scale,height-20);ctx.stroke();
   $('#atlasIn').disabled=zoom>=192;$('#atlasOut').disabled=zoom<=1;
  }
  function redraw(){
   if(!pending)pending=requestAnimationFrame(paint);
   clearTimeout(fineTimer);
   if(zoom<=2){detail=null;return}
   fineTimer=setTimeout(()=>{
    const span=Math.min(extent,Math.max(width,height)/scale);
    const x=clamp(center.x-span/2,0,extent-span),z=clamp(center.z-span/2,-half,half-span);
    detail={x,z,span,tex:relief(region,x,z,span,240)};
    paint();
   },140);
  }
  function resize(){
   if(panel.hidden)return;
   const dpi=Math.min(2,devicePixelRatio||1);
   width=canvas.clientWidth;height=canvas.clientHeight;
   canvas.width=Math.round(width*dpi);canvas.height=Math.round(height*dpi);
   ctx.setTransform(dpi,0,0,dpi,0,0);preset(scope);
  }
  function adjust(factor,from,to=from){
   if(!scale)return;
   const pt=world(from);
   scope=null;zoom=clamp(zoom*factor,1,192);scale=zoom*baseScale();
   center.x=pt.x-(to.x-width/2)/scale;
   center.z=pt.z-(to.z-height/2)/scale;
   redraw();
  }
  const fingers=new Map();
  const pos=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,z:e.clientY-r.top}};
  const midpoint=(a,b)=>({x:(a.x+b.x)/2,z:(a.z+b.z)/2});
  let pressed=null;
  canvas.onpointerdown=e=>{
   if(e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,pos(e));
   pressed=fingers.size===1?pos(e):null;
  };
  canvas.onpointermove=e=>{
   if(!fingers.has(e.pointerId))return;
   const [a,b]=fingers.values();
   fingers.set(e.pointerId,pos(e));const [u,v]=fingers.values();
   if(pressed&&distance(pressed,u)>5)pressed=null;
   if(b&&v)adjust(distance(u,v)/Math.max(1,distance(a,b)),midpoint(a,b),midpoint(u,v));
   else if(!pressed)adjust(1,a,u);
  };
  canvas.onpointerup=e=>{
   const here=pos(e);
   if(pressed&&distance(pressed,here)<6&&scale){
    const hit=points.find(p=>distance(p,here)<20),p=world(here);
    if(hit)choose(hit.place,true);
    else if(p.x>=0&&p.x<=extent&&Math.abs(p.z)<=half)choose(p,true);
   }
   pressed=null;fingers.delete(e.pointerId);
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{pressed=null;fingers.delete(e.pointerId)};
  canvas.addEventListener('wheel',e=>{
   e.preventDefault();adjust(Math.exp(-clamp(e.deltaY,-240,240)*.0035),pos(e));
  },{passive:false});
  $('#atlasIn').onclick=()=>adjust(2,{x:width/2,z:height/2});
  $('#atlasOut').onclick=()=>adjust(.5,{x:width/2,z:height/2});
  $('#atlasFit').onclick=()=>preset('country');
  $('#atlasMetro').onclick=()=>preset('metro');
  $('#atlasLocate').onclick=()=>{scope=null;zoom=56;center.x=state.p.x;center.z=state.p.z;redraw()};
  $('#atlasCity').onclick=()=>actions.city();
  $('#atlasClose').onclick=()=>actions.close();
  $('#atlasTravel').onclick=()=>actions.travel(chosen);
  $('#atlasRoute').onclick=()=>actions.waypoint(chosen.x,chosen.z,chosen.y);
  window.addEventListener('resize',resize);
  return {
   get visible(){return !panel.hidden},
   open(s){
    state=s;panel.hidden=false;
    overview??=relief(region,0,-half,extent,320);
    batches??=roadPaths(region.roads);
    rows.forEach((button,i)=>button.lastElementChild.textContent=km(distance(s.p,places[i])));
    const goal=!s.active&&s.goal?{x:s.goal[0],z:s.goal[1],y:s.goal[2]}:null;
    choose(goal?(places.find(p=>distance(p,goal)<10)||goal):(places[1]||places[0]),false);
    list.scrollTop=list.scrollLeft=0;scope='metro';resize();
   },
   hide(){
    panel.hidden=true;fingers.clear();pressed=null;
    clearTimeout(fineTimer);cancelAnimationFrame(pending);pending=0;detail=null;
   }
  };
 };
})();
