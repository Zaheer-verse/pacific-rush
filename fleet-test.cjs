const assert = require('node:assert/strict');
global.window = global;
global.THREE = require('./vendor/three.js');
require('./f80.js');
require('./chiron.js');
require('./superbikes.js');
require('./vehicles.js');

// Parked mesh dimensions in metres, including mirrors or winglets and screens.
// The F80 mirror span is wider than its specified body width.
const models = {
  f80:      { span: 2.256, height: 1.138, length: 4.835, base: 2.665 },
  chiron:   { span: 2.183, height: 1.212, length: 4.733, base: 2.711 },
  chiron300: { span: 2.183, height: 1.212, length: 4.733, base: 2.711 },
  h2r:      { span: .850, height: 1.160, length: 2.070, base: 1.450, cycle: true },
  m1000rr:  { span: .899, height: 1.224, length: 2.085, base: 1.457, cycle: true },
  s1000rr:  { span: .848, height: 1.205, length: 2.073, base: 1.457, cycle: true }
};
function close(label, actual, expected, tolerance) {
  assert(Math.abs(actual - expected) < tolerance, `${label} measured ${actual}, expected ${expected} ± ${tolerance}`);
}
for (const type of ['bike', 'scrambler', 'sedan', 'muscle', 'suv', ...Object.keys(models)]) {
  const spec = models[type];
  const cycle = type === 'bike' || type === 'scrambler' || spec?.cycle;
  const car = createCar(0x337acc, type);
  const update = car.userData.update;
  update(0, 0, 0, false, false, 0, 0, false);
  car.updateMatrixWorld();
  let draws = 0, triangles = 0, painted = 0, orange = 0;
  const box = new THREE.Box3();
  const vertex = new THREE.Vector3();
  car.traverseVisible(o => {
    if (!o.isMesh) return;
    const g = o.geometry;
    const p = g.getAttribute('position');
    assert(p.array.every(Number.isFinite) && g.getAttribute('normal').array.every(Number.isFinite));
    draws++;
    triangles += (g.index ? g.index.count : p.count) / 3;
    if (o.material.name === 'Lacquer' && o.material.color.getHex() === 0x337acc) painted += p.count;
    if (o.material.color.getHex() === 0xff6112) orange += p.count;
    // Exclude projected shadows and light planes, but keep glass. Transform
    // vertices individually so a tilted screen's empty corners add no height.
    if (g.type !== 'PlaneGeometry') {
      for (let i = 0; i < p.count; i++) {
        box.expandByPoint(vertex.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
      }
    }
  });
  const { x, y, z } = box.getSize(new THREE.Vector3());
  console.log(type, [x, y, z].map(n => n.toFixed(3)).join(' x '), draws, 'parked draws,', triangles, 'triangles');
  const limit = type.startsWith('chiron') ? 50000 : 40000;
  assert(Math.abs(box.min.y) < .01 && draws < 60 && triangles < limit, type + ' floor or mesh budget');
  if (spec) {
    close(type + ' width', x, spec.span, .008);
    close(type + ' height', y, spec.height, .008);
    close(type + ' length', z, spec.length, .005);
    const axle = end => car.getObjectByName(end + (cycle ? ' wheel' : ' knuckle')).getWorldPosition(vertex).z;
    close(type + ' wheelbase', axle('Rear') - axle('Front'), spec.base, .001);
    assert(painted > 100, type + ' garage paint applied');
    if (type.startsWith('chiron')) assert.equal(orange > 300, type === 'chiron300', type + ' record stripes');
  } else {
    assert(cycle ? x > .65 && x < 1.1 && z > 2 && z < 2.3 : x > 2 && x < 2.5 && z > 4.7 && z < 5.1);
  }
  const rider = car.getObjectByName(cycle ? 'Rider' : 'Driver');
  if (cycle || spec) assert(rider && !rider.visible, type + ' empty when parked');
  update(.12, 13, .31, true, true, 1.1, -.7, true);
  if (cycle) {
    assert(rider.visible);
    const fork = car.getObjectByName('Fork');
    assert(fork.rotation.y > 0 && fork.parent.rotation.z > 0);
    assert(car.getObjectByName('Rear wheel').rotation.x < 0);
    if (spec) {
      assert(car.getObjectByName('Front wheel').rotation.x < 0);
      const torso = car.getObjectByName('Racing tuck');
      const angle = torso.rotation.x;
      update(.2, 55, 0, false, true, 0, 0, true);
      assert(torso.rotation.x < angle - .05, type + ' rider tucks forward');
    }
    update(.3, 15, -.31, false, true, -1.1, .4, true);
    assert(fork.rotation.y < 0 && fork.parent.rotation.z < 0);
  } else if (spec) {
    assert(rider.visible);
    assert(car.getObjectByName('Front knuckle').rotation.y > 0);
    for (const rim of ['Rear rim', 'Front rim']) assert(car.getObjectByName(rim).rotation.x < 0);
    const aero = [];
    car.traverse(o => {
      if (o.isGroup && o.position.z > 2) aero.push({ part: o, rest: o.position.y });
    });
    for (let i = 0; i < 30; i++) update(1/60, 55, -.31, true, true, -1, -.7, true);
    assert(car.getObjectByName('Front knuckle').rotation.y < 0);
    assert(aero.some(({part, rest}) => part.position.y > rest + .08 && Math.abs(part.rotation.x) > .05),
      type + ' rear wing raises and rotates');
  }
  car.updateMatrixWorld();
  car.traverse(o => assert(o.matrixWorld.elements.every(Number.isFinite), type + ' animated transforms'));
  if (spec) {
    update(.1, 0, 0, false, false, 0, 0, false);
    assert(!rider.visible, type + ' empty after exit');
  }
}
