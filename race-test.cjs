// A repeatable keyboard-only benchmark for the medal times. Ambient traffic
// is excluded so driving skill and vehicle performance determine the result.
const assert = require('node:assert/strict');
const {spawn, tick, races, passGate, nearStreet, makeWorld} = require('./drive.js');
const dt = 1 / 120;
const world = makeWorld();
const cornerSpeed = 11.5;

// Let the actual city and road generators register every static collider.
// Only texture painting is stubbed, since Node has no browser canvas.
global.window = global;
global.THREE = require('./vendor/three.js');
global.document = {createElement: () => ({
  getContext() {
    const pixels = (w,h) => ({data:new Uint8ClampedArray(w*h*4)});
    const gradient = () => ({addColorStop(){}});
    return new Proxy({
      canvas:this, createImageData:pixels, getImageData:(x,y,w,h)=>pixels(w,h),
      createLinearGradient:gradient, createRadialGradient:gradient
    },{get:(o,k)=>o[k] ?? (()=>{})});
  }
})};
require('./coast.js');
require('./architecture.js');
const scene = new THREE.Scene();
buildCoast(scene,world);
buildCity(scene,world);

function drive(race, type) {
  const p = spawn(...race.start, type);
  let input, gate = 0, ticks = 0;
  while (gate < race.points.length && ticks < 240 / dt) {
    // At 30 Hz, pick a look-ahead point and use the same three steering
    // inputs as a keyboard user. Never modify the car or skip a gate.
    if (ticks % 4 === 0) {
      const prev = race.points[gate - 1] || race.start;
      const [x,z] = race.points[gate];
      const next = race.points[gate + 1] || [x,z];
      const dx = x - p.x, dz = z - p.z;
      const sx = x - prev[0], sz = z - prev[1];
      const length = Math.hypot(sx,sz);
      const remaining = Math.hypot(dx,dz);
      const lead = Math.min(length, Math.max(0,remaining - 10 - p.v * .45)) / length;
      const yaw = Math.atan2(sx * lead - dx, sz * lead - dz) - p.yaw - p.spin * .196;
      const error = Math.atan2(Math.sin(yaw),Math.cos(yaw));
      const turn = Math.abs(error) < .014 ? 0 : Math.sign(error);
      const corner = Math.abs(sx*(next[1]-z)-sz*(next[0]-x)) > 1500;
      // Brake before an intersection. Keep the speed low until aligned
      // with the next straight, avoiding the sidewalks on tight corners.
      let speed = corner ? Math.sqrt(cornerSpeed**2 + 21 * Math.max(0,remaining-15)) : 80;
      if (Math.cos(Math.atan2(-sx,-sz)-p.yaw) < .90) speed = cornerSpeed;
      const gas = p.v < speed-.08 ? 1 : p.v > speed+.12 ? -1 : 0;
      input = {gas,turn,drift:false};
    }
    tick(p,input,dt,world,[]);
    const offset = Math.min(Math.abs(p.x-nearStreet(p.x)),Math.abs(p.z-nearStreet(p.z)));
    assert(offset < 7.4, `${race.name} / ${type} left the road at gate ${gate+1}`);
    assert.equal(p.impact,0,'Hit a fixed obstacle or map boundary');
    gate = passGate(race,gate,p);
    ticks++;
  }
  assert.equal(gate,race.points.length,'Did not finish all gates in four minutes');
  return ticks * dt;
}

for (const race of races) {
  for (const type of ['sport','gt']) {
    const seconds = drive(race,type);
    console.log(race.name, type, seconds.toFixed(2), 's. Gold',race.gold,'s');
    assert(seconds <= race.gold, `${type} cannot reach ${race.name} gold in a clean benchmark run`);
  }
}
