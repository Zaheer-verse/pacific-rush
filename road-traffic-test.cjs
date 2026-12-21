'use strict';
const assert=require('node:assert/strict');
const Drive=require('./drive.js');
const region=require('./region.js')();
const makeRoadTraffic=require('./regional-traffic.js');
const {abs,hypot}=Math;
const world=Drive.makeWorld(region);
const dt=1/30;

function sample(place){
 const p=Drive.spawn(place.x,place.z,place.yaw);
 p.ground=place.y;
 return p;
}

// The city has its own traffic. Outside it the same pool of 14 regional
// models should move to the player's new area when the player travels.
const flow=makeRoadTraffic(region),models=flow.cars.slice();
for(const place of region.places){
 const p=sample(place);
 flow.update(dt,p);
 const active=flow.cars.filter(a=>!a.hidden);
 if(place.x<633){assert.equal(active.length,0);continue}
 assert(active.length>=5,place.name+' has no traffic');
 for(const a of active){
  assert(hypot(a.x-p.x,a.z-p.z)>50,'Car spawned on top of player');
  assert(hypot(a.x-p.x,a.z-p.z)<510,'Car left behind after travel');
 }
 for(let i=0;i<600;i++){
  flow.update(dt,p);
  for(const a of flow.cars){
   assert.equal(a,models[a.id]);
   if(a.hidden)continue;
   assert(Number.isFinite(a.ground+a.pitch+a.x+a.z+a.v+a.yaw));
   assert(a.x>=650,'Regional car entered the city streets');
   assert(a.v>=0&&a.v<28);
   if(abs(p.ground-a.ground)<2.2)assert(hypot(a.x-p.x,a.z-p.z)>2.4,place.name+' spawn hit');
  }
 }
}

// The Route 1 connector is a genuine road. Westbound traffic must reach
// the turn-around just east of town rather than reverse at the first ramp.
{
 const flow=makeRoadTraffic(region),p=Drive.spawn(897,45,-Math.PI/2);
 let entered=false,approaching=false;
 for(let i=0;i<90/dt;i++){
  flow.update(dt,p);
  for(const a of flow.cars){
   if(!a.hidden&&a.road.name==='Route 1'&&a.fx<-.9&&a.x>965&&a.x<1180){
    approaching=true;
    assert(a.next.cosAngle>.95,'Unnecessary U-turn at the flyover entrance');
   }
  }
  if(flow.cars.some(a=>!a.hidden&&a.x<740&&a.fx<-.9))entered=true;
 }
 assert(entered,'Westbound traffic never reached the Sunset connector');
 assert(approaching,'No westbound traffic encountered on Route 1');
}

// A three-car column follows a moving driver, then approaches a stopped
// oncoming car on a straight, level highway. No lane changes or spawning.
for(const wet of [0,1]){
 const flow=makeRoadTraffic({inMetro:()=>false,segments:()=>[]});
 const p=Drive.spawn(1256,2,-Math.PI/2);
 const road={points:[[1000,0,0],[1700,0,0]],half:8,len:700,kind:'highway'};
 flow.update(dt,p);
 const column=flow.cars.slice(0,3),speed=23*(1-.18*wet);
 column.forEach((a,i)=>Object.assign(a,{
  x:1220-36*i,z:2,d:220-36*i,dir:1,fx:1,fz:0,yaw:-Math.PI/2,accel:0,
  v:speed,speed:1,next:{cosAngle:1},road,end:700,turnRadius:8,hidden:false
 }));
 p.v=speed;
 flow.update(dt,p,null,wet);
 assert(column.every(a=>a.v===speed&&!a.braking),'Moving leader caused unnecessary braking');
 p.v=0;p.yaw=Math.PI/2;p.x=1320;
 let lit=false;
 for(let step=0;step<20/dt;step++){
  const old=column[0].v;
  flow.update(dt,p,null,wet);
  if(old-column[0].v>dt){lit=true;assert(column[0].braking,'Brake lamps missed deceleration')}
  assert(old-column[0].v<6.1*dt,'Panic braking despite a clear sight line');
  column.forEach((a,i)=>assert((i?column[i-1]:p).x-a.x>5.8,'Queue overlap'));
 }
 assert(lit&&column.every(a=>a.v===0),'Traffic failed to settle behind stopped player');
}

// A car overhead must not collide with one at grade. Test with both
// elevation orders, with a moving player body and an occupied crossing.
for(const high of [true,false]){
 const p=Drive.spawn(1250,0,high?-Math.PI/2:0);
 p.ground=high?10:0;
 const a=Drive.spawn(1250,0,high?0:-Math.PI/2);
 a.ground=high?0:10;
 p.v=12;
 Drive.tick(p,{gas:0,turn:0,drift:false},1/120,world,[a]);
 assert.equal(p.impact,0);
 assert(abs(p.ground-(high?10:0))<.05);
 assert(p.v>11.9);
}
console.log('Regional traffic, city handoff, travel, parked player and grade separation passed.');
