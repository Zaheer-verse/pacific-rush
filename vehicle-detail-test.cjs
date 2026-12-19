'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.THREE=require('./vendor/three.js');
require('./vehicles.js');

for(const type of ['sport','gt','sedan','muscle','suv']){
  const car=createCar(0x8a3028,type);
  const driver=car.getObjectByName('Driver'),column=car.getObjectByName('Steering wheel');
  assert.ok(driver&&!driver.visible);
  car.userData.update(.1,16,.25,true,true,.6,.4,true);
  assert.ok(driver.visible&&column.rotation.z>0);
  assert.ok(car.getObjectByName('Front knuckle').rotation.y>0);
  assert.ok(car.getObjectByName('Front rim').rotation.x<0);
  assert.equal(car.getObjectByName('Rear knuckle').rotation.y,0);
  car.userData.update(.1,0,0,false,false,0,0,false);
  assert.equal(driver.visible,false);
  const glass=car.children[0].children.find(o=>o.material?.name==='Smoked windshield');
  assert.ok(glass.material.transparent&&!glass.material.depthWrite);

  const a=createCar(0x6a2932,type,true),b=createCar(0xff9012,type,true);
  const wa=a.getObjectByName('Rolling wheels'),wb=b.getObjectByName('Rolling wheels');
  assert.equal(wa.count,4);
  assert.equal(wa.geometry,wb.geometry);
  assert.notEqual(wa.instanceMatrix,wb.instanceMatrix);
  const lights=o=>o.getObjectByName('Lamp circuits');
  const led=(o,n)=>{
    const first=lights(o).userData.ranges.find(([slot])=>slot===n)[1];
    return lights(o).geometry.attributes.color.getX(first);
  };
  const idle=Array.from(wb.instanceMatrix.array);
  const off=led(b,2);
  a.userData.update(.1,7,.23,true,true,-1);
  assert.ok(led(a,0)>led(b,0)&&led(a,1)>led(b,1));
  assert.ok(led(a,2)>off&&led(a,3)===off);
  assert.deepEqual(Array.from(wb.instanceMatrix.array),idle);
  assert.notDeepEqual(Array.from(wa.instanceMatrix.array),idle);
  assert.ok(wa.instanceMatrix.array.every(Number.isFinite));
  a.userData.update(.1,0,.1,false,true,1);
  assert.ok(led(a,2)===off&&led(a,3)>off);
  a.userData.update(.1,0,.1,false,true,2);
  assert.ok(led(a,2)>off&&led(a,3)>off);
  assert.ok(led(b,2)===off&&led(b,3)===off);
  assert.notEqual(lights(a).geometry.attributes.color,lights(b).geometry.attributes.color);
  assert.equal(lights(a).geometry.attributes.position,lights(b).geometry.attributes.position);
}
console.log('Five cabins, steering, independent AI brake lamps, indicators, hazards and wheel transforms passed.');
