const assert = require('node:assert/strict');
global.window=global;
global.THREE=require('./vendor/three.js');
require('./vehicles.js');
require('./interiors.js');

// Exercise the procedural artwork without requiring a GPU or browser.
const labels=[];
const gradient=()=>({addColorStop(){}});
const context=new Proxy({
 createLinearGradient:gradient,createRadialGradient:gradient,
 fillText(text){labels.push(text)}
},{get:(ctx,key)=>ctx[key]??(()=>{})});
global.document={createElement:()=>({getContext:()=>context})};

assert.deepEqual(Interiors.rooms.map(room=>room.id),['cafe','hotel','showroom','diner','market','gym']);
for(const room of Interiors.rooms){
 labels.length=0;
 const scene=new THREE.Scene();
 const {spawn,door,walls,update}=Interiors.build(scene,room);
 const sun=scene.children.find(light=>light.isDirectionalLight);
 const day=sun.intensity;
 update({minutes:1300,night:1,rain:1,cloud:1});
 assert(sun.intensity<day);
 const storm=sun.intensity;
 update({minutes:1301,night:1,rain:1,cloud:1,flash:.81});
 assert(sun.intensity>storm);
 update();
 assert.equal(sun.intensity,day);
 assert(labels.includes('E X I T'));
 if(['diner','market','gym'].includes(room.id)){
  assert(labels.some(s=>s.toLowerCase()===room.name.toLowerCase()),'missing name for '+room.id);
 }
 assert.equal(spawn.yaw,0);
 assert(door.z>spawn.z&&door.z-spawn.z<=2);
 assert(walls.length>10);
 for(const wall of walls){
  const {x,z,a,b,r}=wall;
  assert([x,z,a,b].every(Number.isFinite)&&a>0&&b>0&&r===0);
  for(let pz=door.z-.24;pz>=0;pz-=.08){
   assert(Math.hypot(Math.max(0,Math.abs(x)-a),Math.max(0,Math.abs(z-pz)-b))>=.32,
    room.id+' has an obstruction between entrance and room center');
  }
 }
 let parts=0,lights=0;
 scene.traverse(mesh=>{
  if(mesh.isLight)lights++;
  if(mesh.isInstancedMesh){
   parts+=mesh.count;
   assert(mesh.instanceMatrix.array.every(Number.isFinite));
  }
 });
 assert(parts>100&&lights>=4);
 if(room.id==='showroom'){
  assert(scene.environment);
  assert.equal(scene.children.filter(o=>o.userData.update).length,4);
 }
 const bounds=new THREE.Box3().setFromObject(scene);
 assert(bounds.min.y>=-.02&&bounds.max.y<=room.height+.02);
 assert(bounds.min.x>=-room.width/2-.02&&bounds.max.x<=room.width/2+.02);
 assert(bounds.min.z>=-room.depth/2-.02&&bounds.max.z<=room.depth/2+.02);
 console.log(room.name,parts,'fittings,',walls.length,'obstacles');
}
