// Traffic follows the very same lane centre lines as the road renderer and GPS.
(function(root){
 'use strict';
 const {hypot,abs,min,max,atan2,cos,sin,PI}=Math;
 const clamp=(v,a,b)=>max(a,min(v,b));
 const lerp=(a,b,t)=>a+(b-a)*t;
 const cumulative=new WeakMap();
 function lengths(road){
  let result=cumulative.get(road);
  if(result)return result;
  result=[0];
  const pts=road.points;
  for(let i=1;i<pts.length;i++){
   result.push(result[i-1]+hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  }
  cumulative.set(road,result);return result;
 }
 // d increases in the direction of travel, regardless of layout in the graph.
 function position(road,dir,d,outer){
  const points=road.points,acc=lengths(road),last=points.length-1;
  const s=clamp(dir>0?d:road.len-d,0,road.len);
  let low=0,high=last;
  while(high-low>1){const i=(high+low)>>1;if(acc[i]<s)low=i;else high=i}
  const from=points[low],to=points[high],len=acc[high]-acc[low],t=(s-acc[low])/len;
  const fx=dir*(to[0]-from[0])/len,fz=dir*(to[1]-from[1])/len;
  const offset=road.half*(road.half>=7?(outer?.75:.25):.475);
  return {x:lerp(from[0],to[0],t)-fz*offset,z:lerp(from[1],to[1],t)+fx*offset,
   ground:lerp(from[2],to[2],t),fx,fz,pitch:atan2((to[2]-from[2])*dir,len),offset};
 }
 function itinerary(a){
  const road=a.road,end=a.dir>0?road.b:road.a;
  const point=position(road,a.dir,road.len,a.outer);
  let best=-1,following=null;
  for(const [,r] of end.links){
   // The west approach terminates at x=633, but the approach itself is
   // regional. Reject only city streets, not links that lead to the city.
   if(r===road || r.kind==='city')continue;
   const dir=r.a===end?1:-1,p=position(r,dir,0,a.outer);
   const cosAngle=p.fx*point.fx+p.fz*point.fz;
   if(cosAngle<-.95)continue;
   const score=cosAngle+(road.name===r.name?.4:0);
   if(score>best){best=score;following={road:r,dir,cosAngle,signal:Math.sign(point.fx*p.fz-point.fz*p.fx)}}
  }
  // Turn around at a dead end, or before the handoff to city traffic.
  a.next=following||{road,dir:-a.dir,cosAngle:-1,signal:-1};
  a.end=road.len-(end.x<650?30:0);
  a.turnRadius=a.next.cosAngle<-.95?7:a.next.cosAngle<.96?13:8;
 }
 function pose(a){
  const d=a.d,len=a.end,radius=a.turnRadius;
  let p=position(a.road,a.dir,d,a.outer);
  let {x,z,ground,fx,fz,pitch}=p;
  if(d>=len-radius){
   const t=clamp((d-len+radius)/(2*radius),0,1);
   const next=a.next;
   if(next.cosAngle<-.95){
    const center=position(a.road,a.dir,len-radius,a.outer),angle=t*PI;
    const h=center.offset*sin(angle),l=center.offset*(cos(angle)-1);
    x=center.x+h*center.fx-l*center.fz;z=center.z+h*center.fz+l*center.fx;
    fx=cos(angle)*center.fx+sin(angle)*center.fz;fz=cos(angle)*center.fz-sin(angle)*center.fx;
   }else{
    const u=position(a.road,a.dir,len-radius,a.outer),v=position(next.road,next.dir,radius,a.outer);
    const w=1-t;
    // Cubic connection tangent to both roads reduces lateral jumps on turns.
    const h=radius*(next.cosAngle>.95?2/3:1.08);
    const k=3*t*t-2*t*t*t;
    x=lerp(u.x,v.x,k)+3*h*t*w*(w*u.fx-t*v.fx);
    z=lerp(u.z,v.z,k)+3*h*t*w*(w*u.fz-t*v.fz);
    fx=6*t*w*(v.x-u.x)+3*h*(w*(1-3*t)*u.fx+t*(3*t-2)*v.fx);
    fz=6*t*w*(v.z-u.z)+3*h*(w*(1-3*t)*u.fz+t*(3*t-2)*v.fz);
    ground=lerp(u.ground,v.ground,t);pitch=lerp(u.pitch,v.pitch,t);
   }
  }
  a.x=x;a.z=z;a.yaw=atan2(-fx,-fz);a.ground=ground;a.pitch=pitch;
  a.fx=-sin(a.yaw);a.fz=-cos(a.yaw);
 }
 function clearOf(a,b,margin){
  return !b || b.hidden || abs(a.ground-b.ground)>3 || (b.x-a.x)**2+(b.z-a.z)**2>margin*margin;
 }
 function makeRoadTraffic(region){
  let seed=5099,lastX=Infinity,lastZ=Infinity,resupply=0;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const cars=Array.from({length:36},(_,id)=>({
   id,type:['gt','sedan','suv','sport','muscle'][id%5],x:-1e5,z:-1e5,v:0,ground:0,pitch:0,yaw:0,braking:false,hidden:true,speed:.91+rand()*.18
  }));
  function replenish(p,parked,teleport){
   const city=region.inMetro(p.x,p.z);
   const radius=city?310:475;
   const limit=city?cars.length:14;
   const available=region.segments(p.x,p.z,radius);
   if(!available.length)return;
   // At warm start a few drivers are already oncoming. During travel, only
   // populate segments beyond the view range so a car cannot pop into a lane.
   let slot=0;
   for(let trial=0;trial<(city?200:105);trial++){
    while(slot<limit&&!cars[slot].hidden)slot++;
    if(slot===limit)break;
    const a=cars[slot],s=available[Math.floor(rand()*available.length)];
    const x=(s.ax+s.bx)*.5,z=(s.az+s.bz)*.5;
    if(x<674 || s.road.kind==='ramp' && rand()<.66) continue;
    const dist=hypot(x-p.x,z-p.z);
    if(dist<(teleport?70:city?202:258)||dist>radius-5)continue;
    a.dir=rand()<.5?-1:1;
    a.outer=rand()>.5;
    a.road=s.road;a.d=s.start+.5*s.len;
    if(a.dir<0)a.d=s.road.len-a.d;
    if(a.d<13||a.d>a.road.len-13)continue;
    itinerary(a);pose(a);
    if(dist<196&&(-sin(p.yaw)*a.fx-cos(p.yaw)*a.fz)>.2)continue;
    if(!clearOf(a,parked,26)||cars.some(b=>!clearOf(a,b,24)))continue;
    a.hidden=false;a.braking=false;a.accel=a.shove=a.offset=a.stun=a.twist=a.skew=a.hazard=a.indicator=a.steer=0;a.v=12*a.speed;
   }
  }
  function update(dt,p,parked,wet=0){
   const teleport=(p.x-lastX)**2+(p.z-lastZ)**2>140**2;
   lastX=p.x;lastZ=p.z;
   const city=region.inMetro(p.x,p.z);
   let missing=false;
   const grip=1-.22*wet,headway=1.36+.47*wet;
   for(const a of cars){
    if(teleport || (a.x-p.x)**2+(a.z-p.z)**2>(city?360:557)**2 || p.x<248)a.hidden=true;
    missing||=a.hidden&&(city||a.id<14);
   }
   if(p.x<248){resupply=0;return}
   resupply-=dt;
   if(missing&&(teleport||resupply<=0)){
    replenish(p,parked,teleport);resupply=.59;
   }
   for(const a of cars){
    if(a.hidden)continue;
    root.Drive.dampImpact(a,dt);
    a.indicator=a.next.cosAngle<.9&&a.end-a.d<a.turnRadius+Math.max(18,a.v*2.1)?a.next.signal:0;
    const urban=a.road.len<=135,fast=a.road.kind==='highway'||a.road.kind==='bridge';
    let target=a.speed*(1-.18*wet)*(urban?12:fast?23:a.road.kind==='ramp'?15:18),urgent=false;
    if(a.next.cosAngle<.93){
     target=min(target,Math.sqrt((a.next.cosAngle<-.95?14:47)+10*max(0,a.end-a.d-a.turnRadius)));
    }
    function avoid(b,player){
     if(!b||b===a||b.hidden||abs(a.ground-b.ground)>3.4)return;
     const dx=b.x-a.x,dz=b.z-a.z,forward=dx*a.fx+dz*a.fz,across=abs(dx*a.fz-dz*a.fx);
     if(forward<0||forward>110||across>30)return;
     // A car sideways across a lane occupies more of its width. Project
     // moving leaders onto this lane so cruising players don't look parked.
     const bx=player?-sin(b.yaw||0):b.fx,bz=player?-cos(b.yaw||0):b.fz;
     const along=bx*a.fx+bz*a.fz,side=bx*a.fz-bz*a.fx;
     if(across<(player?2.55:2.35)+1.05*abs(side)){
      const free=max(0,forward-(player?7:6.35));
      const lead=max(0,(b.v||0)*along+(b.side||0)*side);
      // Plan a comfortable stop at 3.5 m/s². Reserve full braking for
      // late cut-ins or sudden stops inside the safe stopping distance.
      target=min(target,Math.sqrt(lead*lead+7*grip*free),lead*.27+free/headway);
      if(a.v>0&&a.v*a.v>lead*lead+15*grip*free)urgent=true;
     }else if(!player && across<30 && abs(b.fx*a.fx+b.fz*a.fz)<.5 && a.id>b.id){
      const approach=-dx*b.fx-dz*b.fz;
      if(approach>0&&abs(approach/max(2,b.v)-forward/max(2,a.v))<1.3)
       target=min(target,Math.sqrt(9*max(0,forward-8)));
     }
    }
    avoid(p,true);avoid(parked,true);
    for(const b of cars)avoid(b,false);
    if(a.stun>0){a.stun-=dt;target=0;urgent=true}
    const delta=target-a.v;
    const requested=clamp(delta*3.6,-6*grip,3.6);
    if(urgent||a.v<0)a.accel=clamp(delta/max(dt,1e-6),-14.49*grip,3.6);
    else a.accel+=clamp(requested-a.accel,-9*dt,8*dt);
    a.braking=a.accel<-.55||target<.5;
    a.v+=clamp(a.accel*dt,min(0,delta),max(0,delta));
    if(a.v>=0&&a.v<.05&&target<.05)a.v=0;
    a.d+=dt*a.v;
    if(a.d>=a.end+a.turnRadius){
     a.d-=a.end;
     if(a.next.cosAngle<-.95)a.d+=a.road.len-a.end;
     a.dir=a.next.dir;a.road=a.next.road;itinerary(a);
    }
    const oldYaw=a.yaw;
    pose(a);
    const arc=Math.atan2(sin(a.yaw-oldYaw),cos(a.yaw-oldYaw));
    a.steer=lerp(a.steer,clamp(arc*2.85/max(.045,a.v*dt),-.53,.53),1-Math.exp(-dt*10));
    if(a.shove||a.offset){
     root.Drive.recoverLane(a,dt);
     a.x-=a.fz*a.offset;a.z+=a.fx*a.offset;
    }
   }
   root.Drive.transferTraffic(cars,wet);
  }
  return {cars,update};
 }
 root.makeRoadTraffic=makeRoadTraffic;
 if(typeof module!=='undefined')module.exports=makeRoadTraffic;
})(globalThis);
