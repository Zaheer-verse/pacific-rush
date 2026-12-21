'use strict';
const assert=require('node:assert/strict');
const {models,tick,spawn}=require('./drive.js');
const dt=1/120,empty=[];
// Constant-speed steering sweeps on a flat pad. Measure velocity at
// the rear contact instead of confusing body rotation with tyre slip.
function sweep(type,speed,wetness=0,turn=.35){
 const pad={near:()=>empty,region:{settle(){}},wetness};
 const p=spawn(4096,0,0,type);
 const control={gas:0,turn};
 const arm=.46*models[type].base;
 const slip=()=>Math.atan2(p.side+arm*p.spin,p.v);
 let held=0;
 for(let i=0;i<240;i++){
  p.v=speed;
  tick(p,control,dt,pad,empty);
  if(i===180)held=slip();
 }
 assert(Math.abs(held-slip())<.0001,type+' unsettled corner');
 assert.equal(p.slide,0,type+' unexpected skid in a mild turn');
 const degrees=slip()*180/Math.PI;
 control.turn=0;
 for(let i=0;i<120;i++)tick(p,control,dt,pad,empty);
 assert(Math.abs(p.side)<.005&&Math.abs(p.spin)<.001,type+' failed to straighten');
 return degrees;
}
for(const [type,model] of Object.entries(models)){
 if(model.bike)continue;
 const slow=sweep(type,8),road=sweep(type,16),wet=sweep(type,16,1);
 const fast=sweep(type,36),opposite=sweep(type,16,1,-.35);
 assert(slow>0&&slow<1.5&&slow<road,type+' rear axle must roll through a slow bend');
 assert(wet>road*1.2&&wet<road*2,type+' wet grip response');
 assert(fast>road*.4&&fast<road*1.5,type+' high-speed stability');
 assert(Math.abs(wet+opposite)<1e-8,type+' asymmetric turn');
}
console.log('All eight cars passed steady corner, wet slip, symmetry and steering release checks.');
