'use strict';
const assert=require('node:assert/strict');
const {spawn,models,makeWorld,tick,moveTraffic}=require('./drive.js');
const Weather=require('./weather.js');

const dt=1/120, dry=makeWorld(), wet=makeWorld();
wet.wetness=1;
const types=['sport','gt','muscle','sedan','suv','bike','scrambler'];
function step(p,turn=0,gas=0,w=dry,cars=[]){
 tick(p,{turn,gas,drift:false},dt,w,cars);
}
function corner(type,turn,world,speed=12){
 const p=spawn(2.25,65,0,type);
 p.v=speed;
 for(let i=0;i<30;i++)step(p,turn,0,world);
 return p;
}
function stop(type,world){
 const p=spawn(2.25,65,0,type);
 p.v=20;
 for(let i=0;i<500&&p.v>0;i++)step(p,0,-1,world);
 assert.equal(Math.abs(p.v),0,type+' must stop before reversing');
 return 65-p.z;
}
const momentum=new Map();
for(const type of types){
 const left=corner(type,1,dry),right=corner(type,-1,dry);
 assert(left.x<2.25&&right.x>2.25);
 assert(Math.abs(left.yaw+right.yaw)<1e-8,type+' steering symmetry');
 assert(corner(type,1,dry,-3).yaw<0,type+' reverse steering');
 assert(corner(type,1,wet).yaw<left.yaw*.90,type+' wet grip');
 assert(corner(type,1,dry,36).yaw<left.yaw*.6,type+' high speed steering');
 const angle=left.yaw*180/Math.PI;
 assert(angle>12&&angle<22,type+' quarter-second heading change');
 let n=0;
 while(n<24&&left.spin>0){step(left,-1);n++}
 assert(left.spin<0&&n*dt<.1,type+' countersteering delay');
 const dryStop=stop(type,dry),wetStop=stop(type,wet);
 assert(wetStop>dryStop*1.2&&wetStop<dryStop*1.5,type+' wet braking distance');

 // The first longitudinal impulse transfers momentum to the struck car.
 // Use approach speed at contact, after rolling resistance.
 const p=spawn(2,60,0,type),other={x:2,z:50,v:0,yaw:0,axis:'z',type:'sedan'};
 p.v=16;
 for(let i=0;i<100&&!p.hit;i++)step(p,0,0,dry,[other]);
 assert(p.hit?.vehicle&&p.hit.speed>15&&other.stun>0&&other.v>p.v,type+' rear-end impact');
 const m=models[type].mass,b=models.sedan.mass;
 assert(Math.abs(m*(p.hit.speed-p.v)-b*other.v)<1e-5,type+' impulse balance');
 assert(m*p.v**2+b*other.v**2<m*p.hit.speed**2,type+' dissipative impact');
 momentum.set(type,b*other.v);
 console.log(type,angle.toFixed(1)+' degrees in 250 ms, '+Math.round(n*dt*1000)+' ms to reverse turn, '+
  dryStop.toFixed(1)+' / '+wetStop.toFixed(1)+' m braking from 72 km/h dry / wet');
}
assert(momentum.get('suv')>momentum.get('sport')&&momentum.get('sport')>momentum.get('bike'));

// A wall should bring the front bumper (or front tyre) to the near face.
// Vary starting distance to hit at different points within a physics step.
const wall=makeWorld();
wall.box(2,3,8,2);
for(const type of types){
 const {reach,width}=models[type];
 for(const speed of [48,56,72])for(let i=0;i<60;i++){
  const p=spawn(2,12+i*.01,0,type);
  p.v=speed;
  for(let j=0;j<40&&!p.hit;j++)step(p,0,1,wall);
  assert(p.hit&&!p.hit.vehicle&&p.v<0,type+' wall rebound at '+speed+' m/s, offset '+i);
  // A split step may already have advanced the rebound a few centimetres.
  const clearance=p.z-(4+reach+width);
  assert(clearance>=-1e-5&&clearance<.05,type+' front contact at '+speed+' m/s, offset '+i);
 }
}

// Glancing side contact should turn the player and displace the other car
// in the impact direction. The latter should gradually rejoin its lane.
for(const sign of [-1,1]){
 const p=spawn(.42*sign,10);
 p.v=16;
 const car={x:0,z:2.25,yaw:-Math.PI/2,axis:'x',dir:1,index:6,v:0,cruise:12,type:'sedan'};
 for(let i=0;i<100&&!p.hit;i++)step(p,0,0,dry,[car]);
 assert(p.hit?.vehicle&&p.spin*sign<-.5&&car.shove<0);
 const observer=spawn(104,105);
 for(let i=0;i<720;i++){
  moveTraffic([car],dry,observer,dt,i*dt);
  if(i===30)assert(car.z<2.05&&car.braking);
 }
 assert(Math.abs(car.z-2.25)<.003&&car.v>0,'After-impact lane recovery');
}

// Automatic time and weather keep advancing independently. Exercise a
// full day plus enough seconds to cover even the slowest random forecast.
const clock=Weather.create(),start=clock.time(),seen=new Set();
let darkest=0,brightest=1;
for(let second=1;second<=1700;second++){
 clock.step(1);
 if(second===1440)assert.equal(clock.time(),start);
 seen.add(clock.weather);
 darkest=Math.max(darkest,clock.night);
 brightest=Math.min(brightest,clock.night);
 for(const k of ['night','rain','cloud','wet','flash'])assert(clock[k]>=0&&clock[k]<=1,k);
}
assert.equal(darkest,1);
assert.equal(brightest,0);
assert.deepEqual(seen,new Set(['Clear','Cloudy','Rain','Storm','Fog']));

const c=Weather.create();
c.nextTime();assert.equal(c.night,1);
c.nextTime();c.nextTime();assert.equal(c.night,0);
c.nextTime();assert.equal(c.time(),start);
c.nextWeather();assert(c.cloud>0&&c.rain===0);
c.nextWeather();assert(c.rain>0&&c.wet>0);
c.nextWeather();c.step(4);assert(c.flash>0&&c.rain===1);
c.nextWeather();assert(c.fog>.01&&c.rain===0&&c.flash===0);
c.nextWeather();assert(c.weather==='Clear'&&c.wet>0);
c.step(70);assert(c.wet<.1,'Surface dries after rain');
console.log('Seven vehicles, impact impulses, traffic recovery, full day, weather cycle and manual overrides passed.');
