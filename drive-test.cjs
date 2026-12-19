const assert = require('node:assert/strict');
const D = require('./drive.js');
const {makeWorld, spawn, tick, races, passGate, traffic, moveTraffic, green} = D;
const world=makeWorld(), dt=1/120;
const run=(car,t,gas,turn=0,drift=false,w=world)=>{for(let i=0;i<t*120;i++) tick(car,{gas,turn,drift},dt,w,[]);};
let car=spawn(2.25,65,0);
run(car,3,1);
assert(car.v>18 && car.z<40 && car.x===2.25);
run(car,.5,-1);
assert(car.v>0 && car.v<20);
run(car,4,-1);
assert(car.v<0 && car.v>=-14);
car=spawn(2.25,65,0);
run(car,1,1);
run(car,.4,1,1);
assert(car.yaw>0 && car.x<2.25);
run(car,3,0,-1,true);
assert(Math.abs(car.v)<1 && Number.isFinite(car.yaw));
const wall=makeWorld();
wall.box(2,15,15,2);
car=spawn(2.25,65,0);
run(car,6,1,0,false,wall);
assert(car.z>=18 && car.z<25 && car.v<2, JSON.stringify(car));
car=spawn(2,65,0);
const npc={x:2,z:40,yaw:0,v:0};
for(let i=0;i<360;i++) tick(car,{gas:1,turn:0,drift:false},dt,world,[npc]);
assert(car.z>=44 && car.v<2);
for(let t=0;t<100;t+=.1) assert(!(green(1,1,'x',t)&&green(1,1,'z',t)));
const cars=traffic(world);
for(let i=0;i<2400;i++) moveTraffic(cars,world,spawn(2,65,0),1/30,i/30);
assert(cars.length>=18 && cars.every(a=>Number.isFinite(a.x+a.z+a.yaw) && a.x>=-11 && a.x<=635 && Math.abs(a.z)<=635));
assert(races.length>=3);
for(const race of races) {
 let index=0;
 assert.equal(passGate(race,index,{x:950,z:-950}),0);
 for(const [x,z] of race.points){
   assert(x>=-11 && x<=635 && Math.abs(z)<=635);
   assert(Math.min(Math.abs(x-Math.round(x/104)*104),Math.abs(z-Math.round(z/104)*104))<=9);
   assert.equal(passGate(race,index,{x,z}),index+1);
   index++;
 }
 assert.equal(passGate(race,index,{x:0,z:0}),index);
}
console.log('Driving, braking, reverse, turning, obstacles, traffic, signals and race courses passed.');
