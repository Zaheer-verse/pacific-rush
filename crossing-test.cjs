'use strict';
const assert = require('node:assert/strict');
const {makeWorld, spawn, tick} = require('./drive.js');
const Foot = require('./foot.js');
const region = require('./region.js')();
const world = makeWorld(region);
const dt = 1/120;
const east = -Math.PI/2;
const throttle = {gas:1,turn:0,drift:false};

// Build the actual streamed colliders. Paint operations are irrelevant to
// this CPU-only test, so substitute the 2D drawing context, not the models.
global.window = global;
global.THREE = require('./vendor/three.js');
global.document = {createElement:()=>({
  getContext(){
    const image = (w,h)=>({data:new Uint8ClampedArray(w*h*4)});
    const gradient = ()=>({addColorStop(){}});
    return new Proxy({canvas:this,createImageData:image,getImageData:(x,y,w,h)=>image(w,h),
      createLinearGradient:gradient,createRadialGradient:gradient},
      {get:(o,k)=>o[k] ?? (()=>{})});
  }
})};
require('./coast.js');
require('./architecture.js');
require('./land.js');
require('./highway.js');
const scene = new THREE.Scene();
buildCoast(scene,world);
buildCity(scene,world);
const land = buildLand(scene,region);
const highway = buildHighways(scene,region);
function load(x,z){
  for(let i=0;i<12;i++)land(1/60,x,z,i/60);
  highway(1/60,x,z,0);
}

// A car stopped on the other road must not obstruct the crossing.
const above = spawn(1250,0,east), below = spawn(1250,0,0);
above.ground = 10.022;
below.ground = .022;

// Through lanes must remain on the viaduct where the exit ramps diverge.
// Exercise both lanes in both directions, including the city seam.
for(const direction of [1,-1])for(const lane of [2.25,6.75]){
  const p = spawn(direction>0 ? 5 : 3150,direction*lane,direction*east);
  let viaduct = false, bay = false, windingUp = false, windingDown = false;
  for(let i=0;i<120*115 && (direction>0?p.x<3150:p.x>5);i++){
    if(i%360===0)load(p.x,p.z);
    const old = p.ground;
    tick(p,throttle,dt,world,[below]);
    const where = ' at x='+p.x.toFixed(2)+', z='+p.z.toFixed(2);
    assert.equal(p.impact,0,'Unexpected obstacle'+where);
    assert(Math.abs(p.ground-old)<.11,'Abrupt elevation change'+where);
    if(p.x>633)assert(p.paved,'Lost asphalt'+where);
    if(Math.abs(p.x-1250)<.5){
      assert(Math.abs(p.ground-10.022)<.03,'Missed viaduct'+where);
      viaduct=true;
    }
    if(Math.abs(p.x-2125)<.5){
      assert(Math.abs(p.ground-14.022)<.03 && region.height(p.x,p.z)<-1.9,'Missed bridge'+where);
      bay=true;
    }
    windingUp ||= p.grade>.08 && p.pitch>.06;
    windingDown ||= p.grade<-.08 && p.pitch<-.06;
  }
  assert(direction>0?p.x>=3150:p.x<=5,'Failed to reach the other town');
  assert(viaduct && bay && windingUp && windingDown);
}

load(1250,0);
assert(region.props.size>0);

// Drive all slip roads under steering and throttle alone. Use a look-ahead
// point and correct the heading at 30Hz, matching the keyboard benchmark.
const ramps = region.roads.filter(r=>r.kind==='ramp' && r.name==='Vista Interchange');
assert.equal(ramps.length,4);
for(const ramp of ramps){
  const points=ramp.points;
  const [x,z]=points[0];
  const p=spawn(x,z,Math.atan2(x-points[1][0],z-points[1][1]));
  let target=1,input;
  for(let i=0;i<120*60 && target<points.length;i++){
    if(i%4===0){
      const [tx,tz]=points[target];
      const dx=tx-p.x,dz=tz-p.z;
      if(Math.hypot(dx,dz)<12){
        if(++target===points.length)break;
      }
      const error=Math.atan2(-dx,-dz)-p.yaw-p.spin*.19;
      const angle=Math.atan2(Math.sin(error),Math.cos(error));
      input={gas:p.v<15?1:0,turn:Math.abs(angle)<.012?0:Math.sign(angle),drift:false};
    }
    tick(p,input,dt,world,[]);
    assert(p.paved && p.ground<.05 && !p.impact,'Lost ramp at '+[p.x,p.z]);
  }
  assert.equal(target,points.length,'Missed the slip road exit');
}
const north=spawn(1252.5,164,0);
for(let i=0;i<120*20 && north.z> -164;i++){
  tick(north,throttle,dt,world,[above]);
  assert(Math.abs(north.ground)<.04 && north.paved,'Switched to bridge deck');
  assert.equal(north.impact,0);
}
assert(north.z<=-164,'Failed to pass under the flyover');

// Walking keeps the driver on the selected layer, even beside a parked
// vehicle on the other level at the same horizontal position.
for(const [car,obstacle] of [[above,below],[below,above]]){
  const person = Foot.exit(car,world,[obstacle]);
  assert(person && Foot.near(person,car) && !Foot.near(person,obstacle));
  for(let i=0;i<120*4;i++){
    Foot.walk(person,car,[obstacle],world,dt,{forward:1,turn:0,run:true});
    assert(Math.abs(person.ground-car.ground)<.04);
  }
  assert(person.mileage>19);
}

// Cross the bridge at speed toward both rails. Neither a pedestrian nor
// a car should drop through the deck or pass through a parapet.
load(2125,0);
for(const side of [-1,1]){
  const p = spawn(2125,0,side<0?0:Math.PI);
  p.ground = 14.022;
  p.v = 45;
  let hit = false;
  for(let i=0;i<120*3;i++){
    tick(p,throttle,dt,world,[]);
    hit ||= p.impact>5;
    assert(Math.abs(p.z)<8.1 && p.ground>14);
  }
  assert(hit);
  const parked = spawn(2125,0,side<0?0:Math.PI);
  parked.ground=14.022;
  const person = Foot.exit(parked,world,[]);
  assert(person);
  for(let i=0;i<120*4;i++)Foot.walk(person,parked,[],world,dt,{forward:1,run:true});
  assert(person.ground>14 && person.z*side>=8 && person.z*side<9);
}
const cuts=region.roads.filter(r=>r.cut);
assert.equal(cuts.length,4);
for(const cut of cuts){
  const cx=cut.a.x,cz=(cut.a.z+cut.b.z)/2;
  load(cx,cz);
  for(const upper of [true,false])for(const lane of [2.25,6.75]){
    const x=upper?cx-445:cx+lane,z=upper?cz+lane:cz+245;
    const p=spawn(x,z,upper?east:0);
    p.ground=region.height(x,z);
    let crossed=false;
    for(let i=0;i<120*40;i++){
      tick(p,throttle,dt,world,[]);
      assert.equal(p.impact,0,cut.name+' unexpected collision at '+[p.x,p.z]);
      assert(p.paved);
      const d=upper?p.x-cx:cz-p.z;
      if(Math.abs(d)<.4){
        crossed=true;
        const elevation=p.ground-region.height(p.x,p.z);
        assert(Math.abs(elevation-(upper?7:-4))<.52,cut.name+' wrong layer at '+[p.x,p.z]);
      }
      if(d>200)break;
    }
    assert(crossed,cut.name+' missed centre');
  }
}
console.log('City seam, through lanes, grades, ramps, stacked roads, sunken highways, walking and bridge rails passed.');
