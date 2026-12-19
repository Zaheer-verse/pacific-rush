'use strict';
const assert=require('node:assert/strict');
const R=require('./region.js')();
const upper=R.surface(1250,0,10),lower=R.surface(1250,0,0);
assert(upper.h>=9.8 && lower.h===0);
assert.equal(R.surface(2100,2,14).h,14);
assert(R.height(2100,0)<-1.9);
assert(R.segments(95000,47000,800).length>0);
for(const place of R.places){
 const road=R.nearest(place.x,place.z,place.y||0);
 assert(road && road.d<=9.1,place.name);
 assert(R.route({x:635,z:2,y:0},[place.x,place.z],place.y||0).length,place.name);
}
for(const road of R.roads){
 for(let i=1;i<road.points.length;i++){
  const [x,z,y]=road.points[i],[a,b,c]=road.points[i-1];
  const d=Math.hypot(x-a,z-b);
  assert(d>0 && d<55 && Math.abs(y-c)/d<.14,[road.name,x,z,y,c,d]);
 }
}
console.log('Connected country, slopes, multiple levels and bridge water passed.',R.roads.length,'roads',R.km,'km',R.places.length,'destinations');
