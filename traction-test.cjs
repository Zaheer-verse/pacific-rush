'use strict';
const assert=require('node:assert/strict');
const {spawn,models,tick}=require('./drive.js');
const dt=1/120;
function test(type,speed,turn,brake,wetness=0,loose=false,steps=32){
 const p=spawn(4000,0,0,type);
 p.paved=!loose;p.v=speed;
 const pad={wetness,near:()=>[],region:{settle(){}}};
 for(let i=0;i<steps;i++){
  const initial=Math.hypot(p.v,p.side);
  tick(p,{gas:0,turn,brake},dt,pad,[]);
  assert(Math.hypot(p.v,p.side)<=initial+1e-8,type+' gained speed without power');
 }
 return p;
}
for(const type of Object.keys(models)){
 for(const wet of [0,.45,1]){
  const straight=test(type,27,0,true,wet);
  const left=test(type,27,1,true,wet),right=test(type,27,-1,true,wet);
  const coast=test(type,27,1,false,wet);
  assert(left.v>straight.v&&left.v<coast.v,type+' should share grip between braking and turning');
  assert(left.yaw<coast.yaw*.92&&left.yaw>coast.yaw*.35,type+' braking must preserve some steering');
  assert(Math.abs(left.yaw+right.yaw)<1e-8&&Math.abs(left.v-right.v)<1e-8,type+' asymmetric steering');
  const stop=test(type,27,1,true,wet,false,600);
  assert(Math.hypot(stop.v,stop.side)<.001,type+' brake and turn must settle');
 }
 const wetLoss=speed=>(test(type,speed,0,true,1).v-test(type,speed,0,true).v);
 assert(wetLoss(54)>wetLoss(17)*1.22,type+' grip loss in standing water should increase at high speed');
 const tarmac=test(type,19,0,true),loose=test(type,19,0,true,0,true);
 assert(loose.v>tarmac.v,type+' off-road stop must be longer');
}
console.log('Combined cornering, surface grip, energy and wet braking passed across all models.');
