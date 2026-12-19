'use strict';
const assert=require('node:assert/strict');
const {makeWorld,moveTraffic,spawn,traffic,green}=require('./drive.js');
const dt=1/30,observer=spawn(312,312);
// Northbound curb lane at Pacific and Sunset. This driver's next route
// is eastbound, and its initial signal is green.
function approach(outer=true){
 return {id:2,type:'sedan',outer,axis:'z',index:0,dir:-1,x:outer?6.75:2.25,
  z:36,v:10,cruise:12,yaw:0};
}
function run(a,w,t,seconds){
 for(let i=0;i<seconds/dt;i++)moveTraffic([a],w,observer,dt,t+i*dt);
}
assert(green(0,6,'z',0)&&!green(0,6,'z',9));
for(const wetness of [0,1]){
 const w=makeWorld();w.wetness=wetness;
 const a=approach();
 let indicated=false,corner=false;
 for(let i=0;i<6/dt;i++){
  const {x,z,yaw}=a;
  moveTraffic([a],w,observer,dt,i*dt);
  assert(Math.hypot(a.x-x,a.z-z)<=a.cruise*dt+.001,'Discontinuous turn');
  assert(a.yaw<=yaw && yaw-a.yaw<.05,'Abrupt or reversed turning');
  if(!a.curve&&a.indicator===1)indicated=true;
  if(a.curve){
   assert(indicated&&a.indicator===1&&a.steer<0&&a.v<6);
   corner=true;
  }
 }
 assert(corner&&a.turns===1&&a.axis==='x'&&a.dir===1);
 assert(a.x>13&&a.z===6.75&&a.indicator===0&&a.steer===0);

 // Hold for a red light and separately for a pedestrian on a green
 // light. A pedestrian waiting clear of the lane should not block it.
 const red=approach();
 run(red,w,9,6);
 assert(red.braking&&red.v<.05&&red.z>15&&red.z<16);
 const driver=approach(false);
 w.crossings=[{x:2.25,z:10.5,axis:'x'}];
 run(driver,w,0,5);
 assert(driver.v<.5&&driver.z>14,'Pedestrian crossing occupied');
 w.crossings[0].x=10;
 run(driver,w,5,1);
 assert(driver.v>2,'Driver failed to resume after pedestrian crossed');
 const blocked=approach();
 w.crossings=[{x:14,z:6.75,axis:'z'}];
 run(blocked,w,0,5);
 assert(!blocked.curve&&blocked.v<.1&&blocked.z>15,'Blocked turning exit');
}

const dry=makeWorld(),wet=makeWorld();
wet.wetness=1;
// At the same amber signal, the distant car can stop normally but the
// near car would have to slam on its brakes. Exercise both decisions.
assert(green(0,6,'z',6.2)&&!green(0,6,'z',7.7));
const far=approach(false),near=approach(false);
near.z=20;
run(far,dry,6.2,4);
run(near,dry,6.2,4);
assert(far.z>15&&far.braking&&near.z<0,'Unsafe amber-light decision');
const fast=approach(false),slow=approach(false),beside=approach(false);
run(fast,dry,0,1);
run(slow,wet,0,1);
assert(slow.v<fast.v&&slow.z>fast.z,'Rain should slow traffic');
const parked=spawn(6.75,28);
for(let i=0;i<30;i++)moveTraffic([beside],dry,observer,dt,i*dt,parked);
assert.equal(beside.z,fast.z,'Unnecessary braking for an adjacent lane');

// Mix straight and turning vehicles across multiple full signal cycles.
const fleet=traffic(dry),player=spawn();
let turns=0;
for(let frame=0;frame<60/dt;frame++){
 moveTraffic(fleet,dry,player,dt,frame*dt);
 for(let j=0;j<fleet.length;j++){
  const a=fleet[j];
  for(let k=0;k<j;k++){
   const b=fleet[k],dx=b.x-a.x,dz=b.z-a.z;
   if(Math.abs(dx)>=4||Math.abs(dz)>=4)continue;
   assert(dx*dx+dz*dz>=16,'Traffic overlap between drivers '+j+' and '+k);
  }
 }
}
for(const a of fleet)turns+=a.turns||0;
assert(turns>30);
console.log('Checked wet and dry corners, indicators, signals, crosswalks and lane clearance,',turns,'city turns');
