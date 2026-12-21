'use strict';
const assert=require('node:assert/strict');
const Drive=require('./drive.js'),region=require('./region.js')();
function bridge(type,z,yaw=-Math.PI/2){
 const p=Drive.spawn(2100,z,yaw,type);
 p.ground=14.022;p.v=25;
 return p;
}
const bike=bridge('h2r',7.9),car=bridge('sport',7.9);
for(const p of [bike,car]){
 p.side=1.5;
 region.settle(p,p.x-.2,p.z-.02);
}
assert.equal(bike.side,1.5);
assert.equal(bike.z,7.9);
assert(car.z<7.9&&Math.abs(car.side)<.01&&car.v>24&&car.v<25);
assert(Math.abs(car.spin)<1e-10);
for(const sign of [-1,1]){
 const p=bridge('f80',sign*7.55,-Math.PI/2-sign*.22);
 const {width,reach}=Drive.models.f80;
 const inertia=(width**2+(width+reach)**2)/3;
 const energy=()=>p.v**2+p.side**2+inertia*p.spin**2;
 const before=energy();
 region.settle(p,p.x-.21,p.z-sign*.05);
 assert(p.hit&&p.spin*sign>0&&energy()<before);
 assert(Math.abs(p.z)+width+reach*Math.sin(.22)<=8.81+1e-8);
}
const walk=bridge('sport',8.36);
region.settle(walk,walk.x,walk.z-.05,true);
assert(walk.z<8.36&&!walk.hit);
const grade=x=>{
 const p=bridge('sport',2.25);p.x=x;
 region.settle(p,x-.15,p.z);return p.grade;
};
assert(Math.abs(grade(1919.999)-grade(1920.001))<.0001);
console.log('Vehicle clearance, glancing guardrail impacts, walking and crest transition passed.');
