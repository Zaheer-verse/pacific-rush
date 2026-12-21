'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.THREE=require('./vendor/three.js');
const {models}=require('./drive.js');
for(const file of ['f80','chiron','superbikes','vehicles'])require('./'+file+'.js');

for(const [type,spec] of Object.entries(models)){
 const car=createCar(0x2d324f,type);
 const frame=car.children[0],brakes=[];
 car.traverse(o=>{
  if(o.isMesh&&o.material.blending===THREE.AdditiveBlending)brakes.push(o);
 });
 const glow=brakes.find(o=>o.parent===frame),pool=brakes.find(o=>o.parent===car);
 assert.ok(glow&&pool,type+' separate tail and pavement illumination');
 const update=(brake,lights,g,ridden=true)=>{
  for(let n=0;n<72;n++)car.userData.update(1/60,brake?33:0,0,brake,lights,0,g,ridden);
  car.updateMatrixWorld();
 };
 update(false,false,0);
 const dim=glow.material.opacity;
 const wheels=['Front','Rear'].map(end=>car.getObjectByName(end+(spec.bike?' wheel':' knuckle')));
 const heights=()=>wheels.map(o=>o.getWorldPosition(new THREE.Vector3()).y);
 const rest=heights();
 update(false,true,0);
 const night=glow.material.opacity;
 assert.ok(night>dim);
 update(true,true,-1.93);
 assert.ok(frame.rotation.x<-.01&&frame.rotation.x>-.065,type+' controlled brake dive');
 assert.ok(glow.material.opacity>night&&pool.material.opacity>.1,type+' stop lamps');
 assert.equal(pool.rotation.x,-Math.PI/2);
 heights().forEach((v,i)=>assert.ok(Math.abs(v-rest[i])<.001,type+' wheel lifted'));
 if(spec.bike){
  const lens=frame.children.find(o=>o.material?.color.getHex()===0xff6456);
  assert.ok(lens,type+' tail LED');
  lens.geometry.computeBoundingBox();
  assert.ok(glow.position.z>=lens.geometry.boundingBox.max.z,type+' glow hidden by LED');
 }
 update(false,false,0);
 assert.equal(glow.material.opacity,dim);assert.equal(pool.material.opacity,0);
 assert.ok(Math.abs(frame.rotation.x)<.0001,type+' pitch fails to settle');
}
console.log('Brake light intensity, suspension dive, wheel contact and release passed for all garage entries.');
