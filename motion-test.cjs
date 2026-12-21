'use strict';
const assert=require('node:assert/strict');
const {controls,poses,pacing,pixelRatio,chase}=require('./smooth.js');
const D=require('./drive.js');
const q=controls();
q.push('KeyA',true,1);q.push('KeyA',true,2);q.push('ArrowUp',true,3);q.push('KeyA',false,4);
q.sample(310);assert(q.has('KeyA')&&q.has('ArrowUp'));
q.sample(319);assert(!q.has('KeyA')&&q.has('ArrowUp'));
q.push('KeyZ',true,324);q.clear();q.sample(333);assert(!q.has('KeyZ')&&!q.has('ArrowUp'));
function driving(fps){
 const p=D.spawn(4000,0),keys=controls(),world={near:()=>[],region:{settle(){}}};
 p.v=21;
 const history=[[140,true],[193,false],[534,true],[652,false]];
 let physics=0,frame=0;
 for(;frame<fps;frame++){
  const end=(frame+1)*1000/fps;
  while(history.length&&history[0][0]<=end){
   const [at,on]=history.shift();keys.push('KeyA',on,at);
  }
  while((physics+1)*1000/120<=end+1e-6){
   keys.sample(++physics*1000/120);
   D.tick(p,{turn:+keys.has('KeyA'),gas:0},1/120,world,[]);
  }
 }
 assert(p.yaw>.02);return p;
}
for(const hz of [20,30,50,60,75,90,120,144])assert.deepEqual(driving(hz),driving(120));
const p=D.spawn(1,2,0),poseset=poses();
poseset.save(p);p.x=2;p.yaw=.08;
const view=poseset.read(p,.25);
assert.equal(view.x,1.25);assert.equal(view.yaw,.02);assert.equal(p.x,2);
assert.equal(view.type,'sport');
p.x+=150;assert.equal(poseset.read(p,.5),p);
const rig=chase(),wall={near:()=>[{x:p.x,z:p.z+4,a:1,b:.5}]},empty={near:()=>[]};
assert.equal(rig.clearance(empty,p,0,7,.02),7);
const near=rig.clearance(wall,p,0,7,.02);assert(near<3.5&&near>3);
const back=rig.clearance(empty,p,0,7,.02);assert(back>near&&back<5);
function pan(hz){
 const rig=chase(),car=D.spawn();car.v=18;
 rig.update(car,0,true);
 for(let i=1;i<=hz;i++){car.yaw=i/hz;rig.update(car,1/hz,false)}
 return rig.yaw;
}
assert(Math.abs(pan(20)-pan(144))<1e-7);
const pace=pacing();
for(let i=0;i<55;i++)pace.step(i===3?.12:1/60,'Ultra',true);
assert.equal(pace.pressure,0);
for(let i=0;i<110;i++)pace.step(1/24,'Ultra',true);
assert.equal(pace.pressure,1);
for(let i=0;i<360;i++)pace.step(1/60,'Ultra',true);
assert(pace.pressure<1);
pace.reset();
for(let i=0;i<90;i++)pace.step(1/20,'Ultra',false);
assert.equal(pace.pressure,0);
for(const [w,h] of [[1280,800],[1920,1080],[3840,2160],[390,844]]){
 const r=pressure=>pixelRatio('Ultra',w,h,1,pressure,8192);
 assert(r(0)>r(.5)&&r(.5)>r(1)&&r(1)>0);
 assert(w*h*r(0)**2<=7600001);
}
console.log('Timed inputs, interpolation, camera collision, steering at 20–144 Hz and Ultra resolution scaling passed.');
