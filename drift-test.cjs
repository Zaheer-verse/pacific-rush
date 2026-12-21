'use strict';
const assert=require('node:assert/strict');
const {tick,models,spawn}=require('./drive.js');

// A flat, empty test pad keeps every trajectory on the same surface.
const dt=1/120,traffic=[],speed=p=>Math.hypot(p.v,p.side);
const idle={gas:0,turn:0,drift:false};
const angles=[{bike:[],car:[]},{bike:[],car:[]}];
function advance(p,world,control,seconds,observe){
 for(let i=0;i*dt<seconds-1e-9;i++){
  const before=speed(p),step=Math.min(dt,seconds-i*dt);
  tick(p,control,step,world,traffic);
  const after=speed(p);
  assert(Number.isFinite(after+p.yaw+p.spin+p.slide+p.x+p.z),p.type+' unstable motion');
  // Without throttle, rotating the chassis cannot add energy. The throttle
  // check allows acceleration but still catches speed jumps during a slide.
  assert(after<=before+(control.gas?25:0)*step+1e-7,p.type+' unexplained energy gain');
  if(observe)observe(i);
 }
}

for(const wetness of [0,1])for(const type of Object.keys(models)){
 const world={wetness,near:()=>[],region:{settle(){}}};
 const car=()=>spawn(8000,0,0,type);
 const label=type+(wetness?' wet':' dry');
 const parked=car();
 advance(parked,world,{...idle,turn:1,drift:true},1);
 assert.equal(speed(parked)+Math.abs(parked.yaw)+parked.slide,0,label+' slid while stationary');

 for(const turn of [-1,1]){
  const p=car(),grip=car();
  p.v=grip.v=22;
  let early=0,peak=0,firstSlide=0,peakSlide=0;
  advance(p,world,{gas:1,turn,drift:true},.62,i=>{
   if(i===0)firstSlide=p.slide;
   if(i*dt<.1)early=Math.max(early,Math.abs(p.side));
   peak=Math.max(peak,Math.abs(p.side));
   peakSlide=Math.max(peakSlide,p.slide);
  });
  advance(grip,world,{gas:1,turn,drift:false},.62);
  assert(peak>early&&turn*p.side>turn*grip.side,label+' drift should develop more slip than a normal corner');
  assert(peakSlide>firstSlide,label+' skid effects should build instead of snapping to maximum');
  assert(p.v>0&&turn*p.yaw>0,label+' lost forward motion or turned the wrong way');
  angles[wetness][models[type].bike?'bike':'car'].push(Math.atan2(Math.abs(p.side),p.v));

  // Compare releasing all controls with steering against the exact same slide.
  const counter={...p},handbrake={...p};
  advance(p,world,idle,.25);
  advance(counter,world,{...idle,turn:-turn},.25);
  assert(turn*counter.yaw<turn*p.yaw&&turn*counter.side<turn*p.side,label+' countersteering should arrest the slide');
  for(const driver of [p,counter]){
   advance(driver,world,idle,2);
   assert(Math.abs(driver.side)<.1&&Math.abs(driver.spin)<.05&&driver.slide<.1,label+' failed to regain grip');
  }
  advance(handbrake,world,{...idle,drift:true},6);
  assert(speed(handbrake)<.01,label+' handbrake failed to stop');
  advance(p,world,idle,45);
  assert(speed(p)<.01,label+' coast never settled');
 }
}
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
for(const {bike,car} of angles)assert(mean(bike)<mean(car),'Motorcycles should carry less slip angle than cars');
console.log('Drift entry, countersteer, grip recovery and stopping passed on dry and wet pavement for '+Object.keys(models).length+' vehicles.');
