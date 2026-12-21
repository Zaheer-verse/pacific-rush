'use strict';
const assert=require('node:assert/strict');
const {models,spawn,tick}=require('./drive.js');
const dt=1/120,initial=100/3.6;
// Freeze the previous service-brake values so changes to the live tuning do
// not shift the reference distances. Both use the same fixed-step integrator.
const previous={
 f80:13.9,chiron:13.2,chiron300:13.2,h2r:12.4,m1000rr:13.1,s1000rr:12.9,
 sport:12.2,gt:12,muscle:11.8,sedan:11,suv:10.7,bike:12.8,scrambler:11.5
};
function baseline(type){
 const drag=models[type].top?.0004:.00073;
 let v=initial,z=0;
 while(v>0){
  v=Math.max(0,v-dt*(previous[type]+.22+v*v*drag));
  z+=dt*v;
 }
 return z;
}
function stop(type,wetness,brake){
 const world={near:()=>[],wetness};
 const p=spawn(2.25,0,0,type);
 const input={gas:brake?1:-1,turn:0,drift:false,brake};
 p.v=initial;
 for(let i=0;i<5/dt&&p.v>0;i++){
  const v=p.v;
  tick(p,input,dt,world,[]);
  assert(p.v>=0&&p.v<v,type+' must decelerate monotonically to zero');
 }
 assert.equal(p.v,0,type+' failed to stop');
 const metres=-p.z;
 if(brake){
  // Holding the dedicated brake must override either throttle direction.
  for(const gas of [1,-1,0]){
   input.gas=gas;
   for(let i=0;i<120;i++)tick(p,input,dt,world,[]);
   assert.equal(p.v,0,type+' brake-hold speed');
   assert.equal(-p.z,metres,type+' brake-hold position');
  }
  input.brake=false;input.gas=-1;
  for(let i=0;i<60;i++)tick(p,input,dt,world,[]);
  assert(p.v<0&&-p.z<metres,type+' reverse after brake release');
  input.brake=true;
  for(let i=0;i<120;i++)tick(p,input,dt,world,[]);
  assert(p.v===0,type+' dedicated brake must also stop reverse travel');
 }
 return metres;
}
const fleet=Object.keys(previous);
let oldTotal=0,dryTotal=0,wetTotal=0;
for(const type of fleet){
 const old=baseline(type),dry=stop(type,0,false),wet=stop(type,1,false);
 oldTotal+=old;dryTotal+=dry;wetTotal+=wet;
 const gain=(1-dry/old)*100;
 console.log(type,'100–0 km/h, metres: old',old.toFixed(2),'dry',dry.toFixed(2),
  'wet',wet.toFixed(2),'shorter by',gain.toFixed(1)+'%');
 assert(gain>=20,type+' dry braking improvement below 20%');
 assert(wet>dry,type+' wet road must increase stopping distance');
 const held=stop(type,0,true);
 assert(held<=.8*old,type+' weak dedicated brake');
 assert(stop(type,1,true)>held,type+' brake hold ignores wet traction');
}
const mean=total=>(total/fleet.length).toFixed(2);
console.log('Fleet averages (m)',mean(oldTotal),'previous,',mean(dryTotal),'dry,',mean(wetTotal),'wet.');
