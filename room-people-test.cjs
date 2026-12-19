'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.THREE=require('./vendor/three.js');
const Drive=require('./drive.js'),Foot=require('./foot.js');
require('./interiors.js');
require('./room-people.js');
for(const room of Interiors.rooms){
 const scene=new THREE.Scene(),layout=Interiors.build(scene,room);
 const props=scene.children.slice(),before=layout.walls.length;
 const update=buildRoomPeople(scene,room,layout);
 const guests=layout.walls.slice(before);
 assert(guests.length>=2);
 const world={indoor:true,near:()=>layout.walls};
 const {spawn}=layout,player=Drive.spawn(spawn.x,spawn.z,spawn.yaw);
 scene.updateMatrixWorld();
 const eye=new THREE.Vector3(player.x,1.66,player.z);
 for(const g of guests){
  const target=new THREE.Vector3(g.x,1.66,g.z);
  const ray=new THREE.Raycaster(eye,target.clone().sub(eye).normalize(),0,eye.distanceTo(target));
  assert.equal(ray.intersectObjects(props).length,0,room.id+' has a hidden face at '+g.x+', '+g.z);
  // Walk directly toward each person from behind and check their footprint.
  const probe=Drive.spawn(g.x,g.z-.81,Math.PI);
  for(let i=0;i<100;i++)Foot.walk(probe,null,[],world,1/120,{forward:1});
  assert(Math.abs(Math.hypot(probe.x-g.x,probe.z-g.z)-g.r-.32)<1e-5);
 }
 const parts=scene.children.filter(o=>o.name.startsWith('Residents'));
 assert.equal(parts.length,3);
 const initial=parts[0].instanceMatrix.array.slice();
 // The first treadmill faces the doorway. Track the two running shoes
 // through several steps, including the airborne phase and foot strikes.
 const shoes=parts[0].instanceMatrix.array,strikes=[false,false];
 let bothLifted=false;
 for(let i=0;i<240;i++){
  Foot.walk(player,null,[],world,1/120,{forward:1,run:true});
  update(1/120,player);
  if(room.id==='gym'){
   let grounded=false;
   for(let j=12;j<shoes.length;j+=16){
    const x=shoes[j],y=shoes[j+1],z=shoes[j+2];
    if(Math.abs(x+3.13)>.44||y>.39)continue;
    assert(y>.255&&Math.abs(z-1.4)<.9,'runner left treadmill');
    if(y<.286){strikes[x< -3.13?0:1]=true;grounded=true}
   }
   bothLifted||=!grounded;
  }
 }
 if(room.id==='gym')assert(bothLifted&&strikes.every(Boolean),'expected alternating foot strikes with flight');
 assert(player.z<0&&Math.abs(player.x)<.001&&player.ground===0);
 assert.notDeepEqual(parts[0].instanceMatrix.array,initial);
 assert(parts.every(o=>o.visible&&o.instanceMatrix.array.every(Number.isFinite)));
 console.log(room.name,'resident animation, visibility, walking and collision checks passed.');
}
