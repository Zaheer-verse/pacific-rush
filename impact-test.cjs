'use strict';
const assert=require('node:assert/strict');
const {spawn,tick,moveTraffic,makeWorld,transferTraffic}=require('./drive.js');
const idle={gas:0,turn:0,drift:false},dt=1/120;
const driver=(z,x=2.25)=>({x,z,yaw:0,dir:-1,index:0,axis:'z',cruise:13,v:0,type:'sedan',stun:4});
const w=makeWorld();
// A struck sedan carries a smaller impulse into the next vehicle.
const pair=[driver(49),driver(42.6)],p=spawn(2.25,62,0,'suv');
p.v=26;
let first=0,second=0;
for(let i=0;i<60;i++){
 tick(p,idle,dt,w,pair);
 moveTraffic(pair,w,p,dt,i*dt);
 if(pair[0].hazard&&!first)first=pair[0].v;
 if(pair[1].hazard&&!second)second=pair[1].v;
 assert(pair[0].z-pair[1].z>4.80);
}
assert(first>10&&second>3&&second<first);
assert(pair.every(a=>a.hazard>0&&a.braking));
const over=driver(50),under=driver(50);
over.ground=8;over.hazard=2;over.v=15;
transferTraffic([over,under],0);
assert.equal(under.v,0);assert.equal(over.v,15);
// When a post catches the front bumper, braking just that side turns
// the car towards it. On a graze, the lateral impulse deflects it away.
for(const sign of [-1,1])for(const offset of [.74,1.01]){
 const city=makeWorld(),car=spawn(2.25,62);
 city.pole(2.25+sign*offset,54,.17);car.v=18;
 for(let i=0;i<90&&!car.hit;i++)tick(car,idle,dt,city,[]);
 assert(car.hit&&!car.hit.vehicle&&car.spin*sign*(offset>.96?1:-1)>.4);
 assert(car.hit.contactX*sign>.52&&Number.isFinite(car.hit.contactZ));
}
// A corner already embedded in geometry must resolve even at zero speed.
const edge=makeWorld(),car=spawn(2,24);
edge.box(3.5,24,2,20);
tick(car,idle,dt,edge,[]);
assert(car.x<=1.541&&car.impact===0);
console.log('Queue impact, grade separation, offset post strikes and overlapping wall recovery passed.');
