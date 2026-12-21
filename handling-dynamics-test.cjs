'use strict';
const assert=require('node:assert/strict');
const {spawn,models,tick}=require('./drive.js');
const pad={near:()=>[],region:{settle(){}}},dt=1/120;
function drive(p,steps,turn=0,gas=0){
 for(let i=0;i<steps;i++){
  const speed=Math.hypot(p.v,p.side);
  tick(p,{turn,gas},dt,pad,[]);
  if(!gas)assert(Math.hypot(p.v,p.side)<=speed+1e-8,p.type+' gained energy while coasting');
 }
 return p;
}
const headings={};
for(const [type,spec] of Object.entries(models)){
 if(spec.bike)continue;
 const start=v=>Object.assign(spawn(4000,0,0,type),{v});
 // The centre follows the inside front wheel at walking speed. Backing
 // through the same steering angle reverses the direction of travel.
 const forward=drive(start(4),60,1),reverse=drive(start(-4),60,1);
 assert(forward.side<0&&forward.yaw>0&&reverse.side>0&&reverse.yaw<0,type+' parking geometry');
 // At 130 km/h half a stick should still leave room to tighten the turn.
 const sweep=turn=>drive(start(36),30,turn).yaw;
 const full=sweep(1),half=sweep(.5),trim=sweep(.1);
 assert(trim>0&&trim<.18*full&&half>.35*full&&half<.72*full,type+' analog steering range');
 assert(Math.abs(sweep(-.5)+half)<1e-8,type+' steering bias');
 headings[type]=full;
 // A short correction at top speed must release predictably. Compare the
 // final headings after exactly the same time spent centring the steering.
 const tap=n=>drive(drive(start(spec.top?spec.top/3.6:70),n,1),60);
 const short=tap(6),held=tap(30);
 assert(short.yaw>0&&short.yaw<held.yaw*.32,type+' tap versus held key');
 assert(Math.abs(short.spin)<.005&&Math.abs(short.side)<.02,type+' steering did not settle');
 // Feathering the brake cannot reduce the deceleration from a closed
 // throttle, and touching the gas should not disable engine braking.
 const pedal=gas=>drive(start(23),30,0,gas).v;
 const coast=pedal(0),light=pedal(.001),brake=pedal(-.001);
 assert(brake<coast&&coast<light&&light-brake<.012,type+' pedal continuity');
 const turn=drive(start(17),42,.45,1);
 const lift=drive({...turn},48,.45,0),power=drive({...turn},48,.45,1);
 assert(lift.spin/lift.v>power.spin/power.v,type+' lifting off should tighten the line');
}
assert(headings.f80>headings.sport&&headings.sport>headings.suv);
console.log('Eight cars passed parking, steering range, high-speed corrections, pedal continuity and lift-off.');
