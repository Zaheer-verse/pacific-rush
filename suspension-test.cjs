'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.THREE=require('./vendor/three.js');
const {models}=require('./drive.js');
for(const file of ['f80','chiron','superbikes','vehicles'])require('./'+file+'.js');

const close=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-6,label+' '+a+' vs '+b);
const lean={};
for(const [type,spec] of Object.entries(models)){
  const car=createCar(0x9a2326,type),body=car.children[0];
  const preview=()=>car.userData.update(0,0,0,false,true,0,0,false);
  const corner=(dt,turn=.32)=>car.userData.update(dt,28,turn,true,true,.85,-.75,true);
  preview();
  // Check both body pose and moving parts such as the retractable air brake.
  const resting=body.children.filter(o=>o.isGroup&&o.visible&&!o.name.includes('wheel')).map(o=>[o,o.position.clone(),o.quaternion.clone()]);
  for(let n=0;n<24;n++)corner(1/60);
  assert(body.rotation.x<0&&(spec.bike?body.rotation.z>0:body.rotation.z<0),type+' braking and lean');
  const held=body.quaternion.clone();
  corner(0);
  close(held.angleTo(body.quaternion),0,type+' held result pose');
  preview();
  close(body.rotation.x,0,type+' preview pitch');
  close(body.rotation.z,0,type+' preview roll');
  close(body.position.length(),0,type+' preview position');
  for(const [o,pos,rot] of resting){
    close(pos.distanceTo(o.position),0,type+' '+o.name+' preview position');
    close(rot.angleTo(o.quaternion),0,type+' '+o.name+' preview angle');
  }
  if(spec.bike)continue;
  for(let n=0;n<4;n++)corner(1/20);
  const {x,z}=body.rotation;
  preview();
  for(let n=0;n<24;n++)corner(1/120);
  close(body.rotation.x,x,type+' pitch across frame rates');
  close(body.rotation.z,z,type+' roll across frame rates');
  lean[type]=Math.abs(z);
  const front=car.children.filter(o=>o.name==='Front knuckle').sort((a,b)=>a.position.x-b.position.x);
  const rear=car.getObjectByName('Rear knuckle');
  const axle=(rear.position.z-front[0].position.z)*car.scale.z;
  for(const turn of [.46,-.46]){
    corner(1/60,turn);
    car.updateMatrixWorld();
    for(const hub of front){
      const heading=new THREE.Vector3(0,0,-1).transformDirection(hub.matrixWorld);
      const centre=hub.position.x*car.scale.x-axle*heading.z/heading.x;
      close(centre,-axle/Math.tan(turn),type+' steering centre');
      close(hub.getWorldPosition(new THREE.Vector3()).y,hub.position.y,type+' tyre contact');
    }
    assert.equal(rear.rotation.y,0);
  }
}
assert(lean.suv>lean.sport&&lean.sport>lean.f80);
console.log('Garage reset, damped body motion, wheel contact and Ackermann steering passed.');
