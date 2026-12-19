'use strict';
const assert=require('node:assert/strict');
const Drive=require('./drive.js');
const region=require('./region.js')(),world=Drive.makeWorld(region);
global.window=global;
global.THREE=require('./vendor/three.js');
global.document={createElement:()=>({
  getContext(){
    const gradient=()=>({addColorStop(){}});
    const image=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
    return new Proxy({canvas:this,createLinearGradient:gradient,createRadialGradient:gradient,
      createImageData:image,getImageData:(x,y,w,h)=>image(w,h)},
      {get:(o,k)=>o[k]??(()=>{})});
  }
})};
require('./coast.js');
require('./architecture.js');
const scene=new THREE.Scene();
buildCoast(scene,world);
const city=buildCity(scene,world),towns=buildCountryPeople(scene,world);
const streets=scene.getObjectByName('Pacific · architecture');
const rural=scene.getObjectByName('Pacific · town residents');
assert.deepEqual(world.entries.map(e=>e.kind).sort(),['cafe','diner','gym','hotel','market','showroom']);
for(const e of world.entries){
  const objects=world.near(e.x,e.z);
  assert(objects.every(o=>Math.abs(o.x-e.x)>o.a+.34||Math.abs(o.z-e.z)>o.b+.34),
    e.name+' approach is blocked');
  assert(objects.some(o=>Math.abs(o.x-o.a-e.x-1.85)<.01&&Math.abs(o.z-e.z)<o.b),
    e.name+' door is detached');
  assert.equal(e.parkX,Drive.nearStreet(e.x)+6.68);
  assert.equal(e.parkZ,e.z);
  assert(world.near(e.parkX,e.parkZ).every(o=>Math.abs(o.x-e.parkX)>o.a+1.12||
    Math.abs(o.z-e.parkZ)>o.b+2.58),e.name+' curb is blocked');
}
function verify(group,wet){
  const bodies=group.getObjectByName('Pedestrians'),people=group.getObjectByName('Foot shadows');
  const distant=group.getObjectByName('Distant pedestrians');
  const umbrellas=group.getObjectByName('Umbrellas');
  assert(people.count>0&&bodies.count+distant.count>=people.count*15);
  assert(distant.geometry.index.count<bodies.geometry.index.count*.5&&!distant.castShadow);
  assert.equal(umbrellas.count>0,wet);
  for(const batch of [bodies,distant,people,umbrellas]){
    assert(batch.count<=batch.instanceMatrix.count);
    assert(batch.instanceMatrix.array.subarray(0,batch.count*16).every(Number.isFinite));
  }
}
const state={p:Drive.spawn(11,65,0),parked:null};
state.p.v=12;
for(const weather of ['Clear','Rain','Fog','Storm']){
  const wet=weather==='Rain'||weather==='Storm';
  for(let i=0;i<96;i++){
    city(1/30,11,65,i/30,i/96,weather,state);
    verify(streets,wet);
  }
  for(const {x,z} of region.towns){
    towns(1/30,x-300,z,0,.3,weather);
    verify(rural,wet);
  }
}
towns(.01,0,65);
assert(!rural.getObjectByName('Pedestrians').visible);
let previous=null,travel=0;
const crossingList=world.crossings;
for(let i=0;i<240;i++){
  const clock=i/10;
  city(.1,0,0,clock,0,'Clear',{p:Drive.spawn(2,65,0),cars:[]});
  assert.equal(world.crossings,crossingList);
  const person=crossingList.find(p=>p.axis==='x'&&Math.abs(p.z)<14&&Math.abs(p.x)<12);
  if(!person){previous=null;continue}
  assert(Drive.green(0,6,'x',clock),'pedestrian in crosswalk on red');
  if(previous!==null){
    const distance=Math.abs(person.x-previous);
    assert(distance<.6,'crossing teleported');
    travel+=distance;
  }
  previous=person.x;
}
assert(travel>21,'did not complete a full street crossing');
require('./walker.js');
const driver=createWalker();
for(const speed of [0,1.2,-1.5,5.6,0]){
  for(let i=0;i<40;i++){
    driver.userData.pose(1/60,speed,i/24);
    driver.updateMatrixWorld();
    driver.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
  }
}
console.log('Checked shop entrances, urban and regional crowds, weather, instance buffers',world.entries);
