// Costa Dorada. Metres throughout. The map, terrain, traffic and player sample
// the same road centre lines. Only the geometry near the camera gets meshed.
(function(root){
'use strict';
// One source of collision footprints for the mainland and the chase circuit.
function cityBlock(x,z,i,j){
 const list=[{x,z,a:36,b:36}];
 for(let k=0;k<4;k++){
  const c=[1,0,-1,0][k],s=[0,1,0,-1][k];
  const along=(u,v,a,b,r=0)=>list.push({x:x+c*u+s*v,z:z+c*v-s*u,a:c?a:b,b:c?b:a,r});
  for(const d of [-26,0,26]){
   along(41.93,d,.15,.15,.15);
   along(39.49,d+8,1.02,1.18);
   along(39.56,d-6,.38,1.28);
  }
  if(c&&(i+(c>0?1:0))%5===0||s&&(j+(s<0?1:0))%4===0)along(40.16,0,1,1.08);
 }
 return list;
}
function makeRegion(){
 const {sin,cos,PI,hypot,abs,min,max,floor}=Math;
 const clamp=(x,a,b)=>min(b,max(a,x));
 function smooth(t){t=clamp(t,0,1);return t*t*(3-2*t)}
 const roads=[],towns=[],places=[],nodes=new Map(),bins=new Map();
 let dirty=true;
 const props=new class extends Map{
  set(k,v){dirty=true;return super.set(k,v)}
  delete(k){dirty=true;return super.delete(k)}
 }();
 const propGrid=new Map();
 function nearby(x,z){
  const urban=cityProps(x,z);
  if(urban)return urban;
  if(dirty){
   propGrid.clear();
   for(const objects of props.values())for(const o of objects){
    for(let i=floor((o.x-o.a-5)/32);i<=floor((o.x+o.a+5)/32);i++)
     for(let j=floor((o.z-o.b-5)/32);j<=floor((o.z+o.b+5)/32);j++){
      const k=i*4096+j;
      if(!propGrid.has(k))propGrid.set(k,[]);
      propGrid.get(k).push(o);
     }
   }
   dirty=false;
  }
  return propGrid.get(floor(x/32)*4096+floor(z/32))||[];
 }
 let total=0,serial=0;
 const river=z=>48100+900*sin(z/4100)+210*cos(z/1490);
 function geology(x,z){
  if(x<4000)return 0;
  // Flat reclaimed mainland. Blend back into the foothills outside the ring road.
  const apron=smooth(max(x-6780,abs(z)-2200)/1200);
  const roll=sin(x/1240)*cos(z/851)*6+sin(x/501+z/688)*2.6;
  const hills=(1+sin(x/2840+cos(z/3630))*.42+cos(z/1680)*.21)*57;
  return apron*smooth((x-4000)/3900)*(14+roll+smooth((x-18300)/18700)*hills);
 }
 function height(x,z){
  if(x<4000){
   const depth=smooth((x-1770)/120)*smooth((2480-x)/125)*smooth((5140-abs(z))/730);
   return -depth*9;
  }
  const h=geology(x,z);
  if(x<46500||x>49700)return h;
  const edge=abs(x-river(z));
  return h-(h+12)*smooth((310-edge)/145);
 }
 function biome(x,z){
  if(x<6100 || abs(x-river(z))<620)return 'coast';
  if(x>69100 && z> -12100)return 'desert';
  if(z< -21500||x>49000&&z<0)return 'highlands';
  return z>12500||x>32000?'forest':'orchard';
 }
 function place(name,x,z,yaw,description,y=geology(x,z)){
  places.push({name,x,z,yaw,description,y});
 }
 const east=-PI/2;
 place('Santa Palma',2.25,65,0,'Pacific Ave · Beachfront and time trials');
 place('Solana Bay Bridge',1754,2.3,east,'Route 1 · Eastbound over the bay',0);
 place('Vista Underpass',1252.5,164,0,'Bay Road · Lower level below Route 1',0);
 place('Route 1 Flyover',830,2.25,east,'Sunset Blvd · Elevated expressway',0);
 function node(x,z,y){
  const key=Math.round(x*10)+','+Math.round(z*10)+','+Math.round(y*10);
  if(!nodes.has(key))nodes.set(key,{x,z,y,links:[]});
  return nodes.get(key);
 }
 const binKey=(x,z)=>x*2048+z;
 function add(name,kind,half,points){
  const id=roads.length;
  const a=node(...points[0]),b=node(...points[points.length-1]);
  const road={name,kind,half,points,id,a,b,len:0};
  roads.push(road);
  a.links.push([b,road]);b.links.push([a,road]);
  for(let i=1;i<points.length;i++){
   const [ax,az,ay]=points[i-1],[bx,bz,by]=points[i];
   const len=hypot(bx-ax,bz-az);
   if(len<.0001)continue;
   const seg={ax,az,ay,bx,bz,by,len,road,id:serial++,i,start:road.len};
   road.len+=len;total+=len;
   const k=binKey(floor((ax+bx)/512),floor((az+bz)/512));
   if(!bins.has(k))bins.set(k,[]);
   bins.get(k).push(seg);
  }
 }
 function draw(name,kind,half,length,step,fn){
  const n=Math.ceil(length/step),points=[];
  for(let i=0;i<=n;i++){
   const [x,z,y]=fn(i/n);
   points.push([x,z,y??geology(x,z)]);
  }
  add(name,kind,half,points);
 }
 function straight(name,kind,half,x,z,b,d,step=38){
  draw(name,kind,half,hypot(b-x,d-z),step,t=>[x+(b-x)*t,z+(d-z)*t]);
 }
 // The inbound carriageway rises above Bay Road. Its four curved slip roads
 // connect only at grade, so driving below the deck never selects it.
 const freeway='Route 1',local='Bay Road';
 const rise=x=>10*smooth((x-900)/220)*smooth((1550-x)/170);
 const span=x=>14*smooth((x-1750)/170)*smooth((2500-x)/170);
 for(const [a,b] of [[633,830],[830,1590],[1590,1750]]){
  draw(freeway,'highway',9,b-a,10,t=>{const x=a+(b-a)*t;return [x,0,rise(x)]});
 }
 draw('Solana Bay Bridge','bridge',9,750,10,t=>{const x=1750+750*t;return [x,0,span(x)]});
 for(const s of [-1,1]){
  for(const start of [830,1590]){
   draw('Vista Interchange','ramp',5.4,610,12,t=>{
    const a=t*PI*.5;
    return [start+(1250-start)*sin(a),s*(235*(1-cos(a))+120*sin(a)*cos(a)),0];
   });
  }
  straight(local,'street',7.8,1250,0,1250,s*235);
 }
 // Junctions span the mainland. Between towns, each route gets a distinct
 // combination of sweeping bends, rolling grades and long open straights.
 const X=[1250,4640,8200,15400,24200,32600,43000,52100,63200,75800,87500,95200];
 const Z=[-47200,-39100,-32500,-25300,-17600,-9600,-6000,-2080,0,2080,6000,9600,17600,25300,32500,39100,47200];
 // The former satellite towns adjoin on one 40 by 40 block street network.
 // All coordinates use the same frame as the flyover, bridge and scenic routes.
 const metro={x:4640,z:0,radius:2080,step:104};
 const districts=[
  'Bahia Norte','Alpine Springs','Pinecrest','Vista Alta',
  'Belle Isle','Lago Norte','Valle Verde','Mesa Roja',
  'Port Azure','Rio Claro','Redwood Junction','Sol Vista',
  'Coral Point','Southport','Fern Valley','Dry Creek'];
 function inMetro(x,z,margin=0){return max(abs(x-metro.x),abs(z))<=2080+margin}
 function borough(x,z){
  const i=clamp(floor((x-2560)/1040),0,3),j=clamp(floor((z+2080)/1040),0,3);
  return districts[j*4+i];
 }
 for(const k of [8,4,9,5,0,1,2,3,6,7,10,11,12,13,14,15]){
  const x=3080+k%4*1040,z=-1560+floor(k/4)*1040,name=districts[k];
  towns.push({name,x,z,metro:true});
  place(name,x-67,z+2.25,east,'Mainland · '+name+' Boulevard',0);
 }
 const avenues=['Harbor','Grand','Lexington','Market','Crown','Queens','Beacon','Lake','Union','Pearl'];
 for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++){
  const x=4640+104*i,z=j*104;
  if(i<20)straight(j===0?'Sunset Promenade':borough(x+52,z)+' Blvd','metro',9,x,z,x+104,z,26);
  if(j<20)straight(avenues[(i+20)%10]+' Ave','metro',9,x,z,x,z+104,26);
 }
 // Podiums and retaining walls use the same dimensions as the visible blocks.
 const podiums=new Map(),edges=[];
 for(let i=-20;i<20;i++)for(let j=-20;j<20;j++){
  podiums.set(100*i+j,cityBlock(4640+104*i+52,104*j+52,i,j));
 }
 for(const sign of [-1,1])for(const end of [-1,1]){
  edges.push({x:4640+2090*sign,z:end*1040,a:.33,b:1031},
             {x:4640+1049.5*end,z:2090*sign,a:1040.5,b:.33});
 }
 function cityProps(x,z){
  if(!inMetro(x,z,18))return;
  if(!inMetro(x,z))return edges;
  return podiums.get(floor((x-4640)/104)*100+floor(z/104))||edges;
 }
 const grid=X.map((x,i)=>Z.map((z,j)=>{
  if(i<2||i===X.length-1||j===8||j===0||j===Z.length-1)return {x,z};
  return {x:x+Math.round(620*sin(i*8.3+j*2.5)),z:z+Math.round(526*cos(i*2.2-j*3.8))};
 }));
 // Diamond interchanges. A descending road runs in a cutting through each
 // upper span. Routing sees the four ramp junctions, never a false turn
 // between decks where their horizontal coordinates cross.
 for(const [i,j,label] of [[4,8,'Emerald Cut'],[7,11,'Cedar Crossing'],[10,5,'Mesa Pass'],[4,2,'Summit Gap']]){
  const hub=grid[i][j],{x,z}=hub;
  hub.split=true;
  draw(label+' Viaduct','highway',9,920,12,t=>{
   const u=920*t-460;
   return [x+u,z,geology(x+u,z)+7*smooth((360-abs(u))/210)];
  });
  draw(label,'street',9,520,10,t=>{
   const v=520*t-260;
   return [x,z+v,geology(x,z+v)-4*smooth((208-abs(v))/138)];
  });
  roads[roads.length-1].cut=true;
  for(const dx of [-1,1])for(const dz of [-1,1]){
   draw(label+' Exit','ramp',5.4,710,14,t=>{
    const f=PI*.5*t;
    return [x+dx*460*(1-sin(f)),z+dz*(260*(1-cos(f))+130*sin(f)*cos(f))];
   });
  }
  place(label,x+2.25,z+240,0,'Sunken highway · Lower road');
 }
 function link(a,b,i,j,alongX){
  if(alongX&&i===0&&j===8){
   straight(freeway,'highway',9,2500,0,2560,0);return;
  }
  if(!alongX&&i===1&&(j===7||j===8))return;
  const origin=alongX?i:j;
  const major=alongX?[2,5,8,11,14].includes(j):[1,4,7,10].includes(i);
  const kind=major?'highway':'street',half=major?9:5.5;
  const name=alongX?(j===8?freeway:'Route '+(2*j+3)):(i===0?local:'Route '+(i*2+2));
  const start=a.split?(alongX?460:260):alongX&&i===1&&j>=7&&j<=9?2080:(!alongX&&i===0&&j===8?235:0);
  const end=b.split?(alongX?460:260):alongX&&i===0&&j>=7&&j<=9?2080:(!alongX&&i===0&&j===7?235:0);
  const sx=a.x+(alongX?start:0),sz=a.z+(alongX?0:start);
  const ex=b.x-(alongX?end:0),ez=b.z-(alongX?0:end);
  const length=hypot(ex-sx,ez-sz);
  const bend=(!alongX&&i===0||alongX&&i===0)?0:min(length*.088,410)*(sin(47*i+j*71)+.12);
  const amplitude=major?.77:1;
  const at=t=>{
   const w=smooth(t);
   const offset=bend*amplitude*(sin(t*PI)**2)*(1+.37*sin(t*PI*3+origin));
   const x=sx+(ex-sx)*(alongX?t:w)+(alongX?0:offset);
   const z=sz+(ez-sz)*(alongX?w:t)+(alongX?offset:0);
   return [x,z,geology(x,z)];
  };
  if(alongX&&i===0&&abs(a.z)<4400){
   straight(name,kind,half,sx,sz,1750,sz);
   draw('Bay Crossing','bridge',half,750,12,t=>[1750+750*t,sz,span(1750+750*t)*.65]);
   straight(name,kind,half,2500,sz,ex,sz);return;
  }
  if(alongX&&i===6){
   let lo=0,hi=1;
   for(let k=0;k<18;k++){
    const t=(lo+hi)/2,[x,z]=at(t);
    if(x<river(z))lo=t;else hi=t;
   }
   const t=(lo+hi)*.5, l=t-480/length,r=t+480/length;
   draw(name,kind,half,length*l,30,u=>at(u*l));
   draw('Rio Claro Crossing','bridge',half,960,15,u=>at(l+u*(r-l)));
   draw(name,kind,half,length*(1-r),30,u=>at(r+u*(1-r)));
   return;
  }
  draw(name,kind,half,length,32,at);
 }
 for(let i=0;i<X.length;i++)for(let j=0;j<Z.length;j++){
  const a=grid[i][j];
  if(i<X.length-1)link(a,grid[i+1][j],i,j,true);
  if(j<Z.length-1)link(a,grid[i][j+1],i,j,false);
 }
 // Diagonal back roads bend between the arterial roads, avoiding the gorge.
 for(let i=1;i<X.length-1;i++)for(let j=0;j<Z.length-1;j++){
  if(i===1&&j>=6&&j<=9||i===6||((i*31+j*17)%7)>2)continue;
  const sign=sin(i*137+j*79)>0?1:-1;
  const a=grid[i][j+(sign<0?1:0)],b=grid[i+1][j+(sign>0?1:0)];
  if(a.town||a.split||b.town||b.split)continue;
  const dx=b.x-a.x,dz=b.z-a.z,len=hypot(dx,dz);
  const bend=min(abs(dx),abs(dz))*.135;
  draw(['Hillcrest Trail','Coyote Way','Orchard Lane','Cypress Road'][j%4],'street',4.9,len,19,t=>{
   const u=sin(PI*t)**2*bend*(sin(4*PI*t+i)+.33*sin(9*PI*t+j));
   return [a.x+t*dx-u*dz/len,a.z+t*dz+u*dx/len];
  });
 }
 // Include the original street grid for turn-by-turn routing only. Its
 // pavement and signals already have a dedicated renderer.
 for(let x=0;x<=624;x+=104)for(let z=-624;z<=624;z+=104){
  if(x<624)straight('Santa Palma','city',9,x,z,x+104,z);
  if(z<624)straight('Santa Palma','city',9,x,z,x,z+104);
 }
 straight('Sunset Blvd','city',9,624,0,633,0);
 function segments(x,z,r,includeCity=false){
  const result=[];
  const reach=r+28;
  for(let i=floor((x-reach)/256);i<=floor((x+reach)/256);i++){
   for(let j=floor((z-reach)/256);j<=floor((z+reach)/256);j++){
    const cell=bins.get(binKey(i,j));if(!cell)continue;
    for(const s of cell){
     if(!includeCity&&s.road.kind==='city')continue;
     if(((s.ax+s.bx)*.5-x)**2+((s.az+s.bz)*.5-z)**2<=reach*reach)result.push(s);
    }
   }
  }
  return result;
 }
 function project(x,z,oldY,r,strict){
  let best=null,score=Infinity;
  for(const seg of segments(x,z,r,!strict)){
   const {ax,az,ay,bx,bz,by,len}=seg,dx=bx-ax,dz=bz-az;
   const t=clamp(((x-ax)*dx+(z-az)*dz)/(len*len),0,1);
   const px=ax+dx*t,pz=az+dz*t,h=ay+(by-ay)*t;
   const d=hypot(x-px,z-pz),dy=Number.isFinite(oldY)?abs(oldY-h):0;
   if(strict&&(dy>1.75||d>seg.road.half+1.8))continue;
   const cost=d+(strict?(d>seg.road.half?100:0):min(50,dy)*.8);
   if(cost>=score)continue;
   score=cost;
   best={seg,x:px,z:pz,d,t,h,heading:Math.atan2(-dx,-dz),side:((z-pz)*dx-(x-px)*dz)/len};
  }
  return best;
 }
 function nearest(x,z,oldY){
  for(const r of [32,360,1600,5000,12000]){
   const result=project(x,z,oldY,r,false);if(result)return result;
  }
  return null;
 }
 function surface(x,z,oldY){
  const ground=height(x,z),result=project(x,z,oldY,18,true);
  if(result)return {...result,ground,onRoad:result.d<=result.seg.road.half};
  return {ground,h:ground,d:Infinity,seg:null,onRoad:false};
 }
 function settle(p,oldX,oldZ,walk=false){
  const spec=walk?null:root.Drive?.models[p.type];
  const r=walk?.5:spec?.width??1.16;
  const ground=p.ground;
  const floor=surface(p.x,p.z,ground);
  const hit=()=>{
   p.impact=Math.max(p.impact||0,abs(p.v));p.v*=-.14;p.side=0;
   p.x=oldX;p.z=oldZ;
  };
  if(p.x>96000-r||abs(p.z)>48000-r||
    (p.x<722+r&&abs(p.z)>9-r&&p.x>633)||
    floor.h< -1.5||(!floor.seg&&abs(ground-floor.h)>1.75)){
   hit();return;
  }
  const reach=spec?.reach||0;
  if(floor.seg&&abs(floor.side)>floor.seg.road.half-r-reach-.19){
   const {ax,az,bx,bz,ay,by,len,road}=floor.seg;
   // Match the guardrails in highway.js segment by segment. Leave at-grade
   // ramp junctions open and keep the other deck out of the collision.
   const deck=road.kind==='highway'||road.kind==='bridge'||road.kind==='ramp';
   const rise=(deck||road.cut)?(ay+by)*.5-height((ax+bx)*.5,(az+bz)*.5):0;
   if(deck&&rise>1.5||road.cut&&rise<-.1){
    const sign=Math.sign(floor.side),nx=sign*(az-bz)/len,nz=sign*(bx-ax)/len;
    const a=-sin(p.yaw)*nx-cos(p.yaw)*nz,b=cos(p.yaw)*nx-sin(p.yaw)*nz;
    const depth=abs(floor.side)-road.half+(road.cut?.18:.19)+r+reach*abs(a);
    if(depth>0){
     // Limit correction at the very first section of a new rail.
     const shift=min(depth,hypot(p.x-oldX,p.z-oldZ)+.05);
     p.x-=nx*shift;p.z-=nz*shift;
     // The end of the capsule nearest the rail takes the impulse. A
     // flush side scrape shares the load across both axles, avoiding yaw.
     const arm=reach*clamp(a/.04,-1,1),lever=-arm*b,spin=p.spin||0;
     const inertia=(r*r+(reach+r)**2)/3;
     const lateral=p.side||0,normal=p.v*a+lateral*b;
     const strike=normal+spin*lever;
     if(!walk&&strike>0){
      const bounce=clamp((strike-1.5)*.027,0,.12);
      const impulse=strike*(1+bounce)/(1+lever*lever/inertia);
      const drag=clamp(p.v*b-lateral*a,-.21*impulse,.21*impulse);
      p.v-=impulse*a+drag*b;p.side=lateral-impulse*b+drag*a;
      p.spin=clamp(spin-impulse*lever/inertia,-3.6,3.6);
      if(strike>(p.impact||0)){
       p.impact=strike;
       if(strike>3)p.hit={x:p.x-arm*sin(p.yaw)+r*nx,z:p.z-arm*cos(p.yaw)+r*nz,
        contactX:r*b,contactZ:-arm-r*a,y:p.ground+.52,nx:-nx,nz:-nz,speed:strike,
        vehicle:false,localX:-b,localZ:a,arm:arm+r*a,radius:r};
      }
     }
    }
   }
  }
  const urban=inMetro(p.x,p.z,10);
  p.ground=urban?(floor.onRoad?0:.115):floor.h+(floor.onRoad?.022:0);
  p.paved=floor.onRoad;
  p.roadName=floor.onRoad?floor.seg.road.name:urban?'Sidewalk':'Backcountry';
  let grade=0;
  if(floor.seg&&floor.onRoad){
   const {ay,by,len,road,i}=floor.seg,along=cos(p.yaw-floor.heading);
   grade=(by-ay)/len*along;
   // Blend the two axle heights across a grade break without sampling
   // unrelated ramps or a lower level at an overpass.
   const half=(spec?.base||0)*.5*abs(along);
   const gap=min(floor.t,1-floor.t)*len;
   if(half>gap){
    const ahead=floor.t>.5,j=ahead?i:i-1;
    const u=road.points[j],v=road.points[j+(ahead?1:-1)];
    if(v){
     const slope=(v[2]-u[2])*(ahead?1:-1)/hypot(v[0]-u[0],v[1]-u[1]);
     grade+=(slope*along-grade)*(.5-.5*gap/half);
    }
   }
  }else if(!floor.onRoad){
   grade=clamp(height(p.x-sin(p.yaw),p.z-cos(p.yaw))-floor.ground,-.22,.22);
  }
  p.grade=grade;
  p.pitch=(p.pitch||0)*.88+Math.atan(grade)*.12;
 }
 // Find the least-distance path on an elevation-aware junction graph. A
 // junction at the same X/Z on another deck is deliberately a different node.
 function route(p,goal,goalY){
  const first=nearest(p.x,p.z,p.ground??p.y),last=nearest(goal[0],goal[1],goalY);
  if(!first||!last)return [];
  const u=first.seg.road,v=last.seg.road;
  const start=first.seg.start+first.seg.len*first.t,end=last.seg.start+last.seg.len*last.t;
  const path=[[first.x,first.z,first.h]];
  if(u===v){
   if(start<=end)path.push(...u.points.slice(first.seg.i,last.seg.i));
   else path.push(...u.points.slice(last.seg.i,first.seg.i).reverse());
  }else{
   const dist=new Map([[u.a,start],[u.b,u.len-start]]),prev=new Map(),queue=new Set([u.a,u.b]);
   let cost=Infinity,stop;
   while(queue.size){
    let n,low=Infinity;
    for(const a of queue)if(dist.get(a)<low){n=a;low=dist.get(a)}
    if(low>=cost)break;
    queue.delete(n);
    if(n===v.a||n===v.b){
     const total=low+(n===v.a?end:v.len-end);
     if(total<cost){cost=total;stop=n}
    }
    for(const [to,road] of n.links){
     const nd=low+road.len;
     if(nd>=(dist.get(to)??Infinity))continue;
     dist.set(to,nd);prev.set(to,[n,road]);queue.add(to);
    }
   }
   if(!stop)return [];
   const sequence=[];let a=stop;
   while(prev.has(a)){
    const [n,road]=prev.get(a);sequence.push([n,road]);a=n;
   }
   path.push(...(a===u.a?u.points.slice(0,first.seg.i).reverse():u.points.slice(first.seg.i)));
   for(const [n,road] of sequence.reverse())path.push(...(n===road.a?road.points.slice(1):road.points.slice(0,-1).reverse()));
   path.push(...(stop===v.a?v.points.slice(0,last.seg.i):v.points.slice(last.seg.i).reverse()));
  }
  path.push([last.x,last.z,last.h]);
  return path;
 }
 function district(x,z){
  if(inMetro(x,z,12))return borough(x,z);
  if(x<1700&&abs(z)<530)return 'Vista Junction';
  if(x<2600&&abs(z)<4400)return 'Solana Bay';
  return ({coast:'Costa Dorada',orchard:'Citrus Valley',forest:'Cedar Wilds',highlands:'Sierra Azul',desert:'Red Mesa'})[biome(x,z)];
 }
 return {roads,places,towns,metro,inMetro,props,segments,nearest,route,surface,height,biome,district,settle,nearby,km:Math.round(total/1000)};
}
makeRegion.cityBlock=cityBlock;
root.makeRegion=makeRegion;
if(typeof module!=='undefined')module.exports=makeRegion;
})(globalThis);
