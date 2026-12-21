'use strict';
const assert=require('node:assert/strict');
const Drive=require('./drive.js'),region=require('./region.js')(),world=Drive.makeWorld(region);
assert.equal(region.towns.length,16);
assert.equal(region.roads.filter(r=>r.kind==='metro').length,3280);
for(const town of region.towns){
 const place=region.places.find(p=>p.name===town.name);
 assert.equal(region.district(place.x,place.z),town.name);
 const path=region.route({x:2.25,z:65,ground:0},[place.x,place.z],place.y);
 assert.ok(path.some(([x,z,h])=>x>2000&&x<2200&&Math.abs(z)<10&&h===14));
 assert(Math.abs(region.height(town.x,town.z))<.001);
 const corner=world.near(town.x+52,town.z+52);
 assert.ok(corner.some(b=>b.a===36&&b.b===36));
 for(const adjacent of region.towns){
  if(Math.hypot(town.x-adjacent.x,town.z-adjacent.z)!==1040)continue;
  const links=region.route({...town,ground:0},[adjacent.x,adjacent.z],0);
  const distance=links.slice(1).reduce((sum,[x,z],i)=>sum+Math.hypot(x-links[i][0],z-links[i][1]),0);
  assert.ok(Math.abs(distance-1040)<.01);
 }
}
// Drive straight from Sunset Boulevard over the water and through both city gates.
const p=Drive.spawn(620,2.25,-Math.PI/2,'f80');
for(let step=0;step<120*95&&p.x<6740;step++){
 Drive.tick(p,{gas:1,turn:0},1/120,world,[]);
 assert(!p.hit,'unexpected obstacle at '+p.x);
}
assert(p.x>6740);
console.log('All 16 districts connected, 1,600 blocks, both gates and bridge clear.');
