'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.THREE=require('./vendor/three.js');
const {models,makeWorld,spawn,tick}=require('./drive.js');
require('./f80.js');
require('./chiron.js');
require('./vehicles.js');

const world=makeWorld();
world.box(2,0,15,1);
let tested=0;
for(const [type,spec] of Object.entries(models)){
 if(spec.bike)continue;
 const mesh=createCar(0xff4b13,type);
 // Lights, trim and panels are batched separately. Inspect every rigid body
 // mesh, leaving the rotating wheels and moving wing out of local dent tests.
 const panels=mesh.children[0].children.filter(m=>m.isMesh&&!m.material.transparent)
  .map(m=>{
   const pos=m.geometry.attributes.position.array;
   return {m,pos,base:pos.slice()};
  });
 assert.ok(panels.some(({m})=>m.material.name==='Lacquer'),type+' painted body');
 for(const sign of [-1,1]){
  const end=type+(sign<0?' front':' rear');
  const p=spawn(2,10,sign<0?0:Math.PI,type);
  p.v=-sign*26;
  for(let i=0;i<100&&!p.hit;i++)tick(p,{gas:0,turn:0,drift:false},1/120,world,[]);
  assert.ok(p.hit?.speed>9,end+' impact');
  assert.ok(sign*p.hit.contactZ>0,end+' contact');
  // Keep the first dent when adding the second. The opposite end should
  // remain exactly as it was just before each collision.
  const before=panels.map(({pos})=>pos.slice());
  mesh.userData.damage(p.hit);
  let dented=0,max=0;
  panels.forEach(({m,pos,base},i)=>{
   let touched=false;
   for(let j=0;j<base.length;j+=3){
    const x=(base[j]*m.scale.x+m.position.x)*mesh.scale.x;
    const y=base[j+1]*m.scale.y+m.position.y;
    const z=(base[j+2]*m.scale.z+m.position.z)*mesh.scale.z;
    const dz=pos[j+2]-before[i][j+2];
    if(sign*z<0){
     for(let k=0;k<3;k++)assert.equal(pos[j+k],before[i][j+k],end+' moved opposite end');
    }
    if(Math.hypot(x-p.hit.contactX,y-.53,z-p.hit.contactZ)<.7)
     assert.ok(sign*dz<0,end+' missed nearby fitting '+i);
    if(dz!==0)touched=true;
    // The Chiron uses a contrasting dark rear shell, so paint alone
    // cannot stand in for every model's bumper.
    max=Math.max(max,-sign*dz);
   }
   if(touched)dented++;
  });
  assert.ok(dented>1,end+' should deform trim as well as bodywork');
  assert.ok(max>.03&&max<=.251,end+' dent depth '+max);
  const after=panels.map(({pos})=>pos.slice());
  mesh.userData.damage(p.hit);
  panels.forEach(({pos},i)=>assert.deepEqual(pos,after[i],end+' single impact applied twice'));
 }
 mesh.userData.damage(null);
 for(const {pos,base} of panels)assert.deepEqual(pos,base,type+' recovery did not restore geometry');
 tested++;
}
console.log('All '+tested+' player cars retain local front and rear dents together and recover their original panel geometry.');
