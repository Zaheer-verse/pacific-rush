'use strict';
const assert=require('node:assert/strict');
const {spawn,models,tick,transmission}=require('./drive.js');

const dt=1/120, dry={near:()=>[],wetness:0};
const throttle={gas:1,turn:0,drift:false},brake={...throttle,gas:-1};
const limits={f80:350,chiron:440,chiron300:490.484,h2r:400,m1000rr:314,s1000rr:303};

for(const [type,top] of Object.entries(limits)){
 const spec=models[type],p=spawn(0,0,0,type);
 assert.equal(spec.top,top,type+' speed rating');
 assert.equal(spec.curve.at(-1)[0],top,type+' final timed split');
 assert.equal(spec.gears.at(-1),top,type+' final gear');
 // The road runs down -Z. Hold full throttle for a further second to
 // catch overshoot, oscillation at the limiter and missed upshifts.
 const splits=[];
 let gear=0,rpm=0;
 const frames=Math.ceil((spec.curve.at(-1)[1]+1)/dt);
 for(let frame=1;frame<=frames;frame++){
  const previous=p.v;
  tick(p,throttle,dt,dry,[]);
  const speed=p.v*3.6;
  assert(p.v>=previous-1e-8&&speed<=top+1e-8,type+' speed outside acceleration envelope');
  const drive=transmission(type,p.v,1);
  assert(drive.gear===gear||drive.gear===gear+1,type+' skipped gear');
  assert(drive.rpm>0&&drive.rpm<=spec.redline,type+' invalid engine speed');
  if(gear&&drive.gear!==gear)assert(drive.rpm<rpm,type+' revs should drop at upshift');
  gear=drive.gear;rpm=drive.rpm;
  const next=spec.curve[splits.length];
  if(next&&speed>=next[0]-1e-8){
   const time=frame*dt;
   assert(Math.abs(time-next[1])<=.05,type+' reached '+next[0]+' km/h at '+time+' s, expected '+next[1]+' s');
   splits.push(time.toFixed(3));
  }
 }
 assert.equal(splits.length,spec.curve.length,type+' unreachable timed split');
 assert(Math.abs(p.v*3.6-top)<1e-8,type+' top speed');
 assert.equal(gear,spec.gears.length,type+' final gear unused');
 assert(Math.abs(rpm-spec.redline)<.01,type+' redline at full speed');

 const start=p.z,ideal=p.v**2/(2*spec.brake);
 for(let frame=0;frame<frames&&p.v>0;frame++){
  const previous=p.v;
  tick(p,brake,dt,dry,[]);
  assert(p.v>=0&&p.v<previous,type+' braking must slow without reversing');
 }
 assert.equal(Math.abs(p.v),0,type+' failed to stop');
 // Drag shortens stopping distance relative to brake force alone.
 const distance=start-p.z;
 assert(distance>ideal*.65&&distance<=ideal,type+' braking distance '+distance);

 // A five-centimetre wall, struck just after a frame boundary. Even at
 // maximum speed the front edge must remain on the approach side.
 const test=spawn(0,0,0,type),nose=spec.reach+spec.width;
 test.v=top/3.6;
 const wall={x:0,z:-(nose+.025+test.v*dt*6.01),a:8,b:.025};
 const course={near:()=>[wall],wetness:0};
 for(let frame=0;frame<12&&!test.hit;frame++){
  tick(test,throttle,dt,course,[]);
  assert(test.z-nose>=wall.z+wall.b-1e-8,type+' crossed thin wall');
 }
 assert(test.hit?.speed>top/3.6*.95,type+' missing high-speed impact');
 assert(test.v<=0&&Math.abs(test.v)<top/3.6*.2,type+' excessive wall rebound');
 console.log(type,top+' km/h',gear+' gears',splits.join(' / ')+' s',distance.toFixed(1)+' m braking, wall OK');
}
