'use strict';
const assert = require('node:assert/strict');
const {makeWorld, spawn, tick, traffic, moveTraffic} = require('./drive.js');
const world = makeWorld();
const dt = 1 / 120;
const idle = {gas: 0, turn: 0, drift: false};

// Accelerate on a clear straight, brake, then reverse. Both vehicles should
// reach a full stop before reverse drive engages.
for (const type of ['sport', 'gt']) {
  const p = spawn(2.25, 580, 0, type);
  for (let i = 0; i < 15 / dt; i++) tick(p, {...idle, gas: 1}, dt, world, []);
  assert(p.v > 40 && p.v < 65);
  const at = p.z;
  for (let i = 0; i < 6 / dt && p.v > 0; i++) {
    const previous = p.v;
    tick(p, {...idle, gas: -1}, dt, world, []);
    assert(p.v < previous && p.v >= 0);
  }
  assert(Math.abs(p.v) === 0 && at - p.z > 45 && at - p.z < 125);
  for (let i = 0; i < 4 / dt; i++) tick(p, {...idle, gas: -1}, dt, world, []);
  assert(p.v < -5 && p.v >= -14);
}

// Repeated signal cycles should neither send traffic through the player nor
// permanently immobilize a cross street when an NPC queues behind the player.
{
  const p = spawn();
  const cars = traffic(world);
  const queue = cars.find(a => a.axis === 'z' && a.x === p.x && a.z > p.z && a.dir < 0);
  assert(queue, 'Default avenue must have a following car');
  const stopped = new Set(), resumed = new Set();
  const wait = new Map();
  const duration = 180;
  for (let i = 0; i < duration * 30; i++) {
    moveTraffic(cars, world, p, 1 / 30, i / 30);
    for (const car of cars) {
      assert(Number.isFinite(car.v) && car.v >= 0 && car.v <= car.cruise + .1);
      assert(car.x >= -11 && car.x <= 635 && Math.abs(car.z) <= 635);
      assert(Math.hypot(car.x - p.x, car.z - p.z) >= 4.5);
      if (car.v < .05) stopped.add(car);
      if (car.v > 4 && stopped.has(car)) resumed.add(car);
      const delay = car.v < .05 ? (wait.get(car) || 0) + 1 : 0;
      wait.set(car, delay);
      assert(car === queue || delay < 30 * 22,
        'Vehicle stuck longer than a signal cycle near ' + car.x + ', ' + car.z);
    }
  }
  assert(stopped.size > 10 && resumed.size > 10);
  assert(queue.v < .05 && queue.z > p.z + 4.5 && queue.z < p.z + 12);
  p.x = -4;
  for (let i = 0; i < 60; i++) moveTraffic(cars, world, p, 1 / 30, duration + i / 30);
  assert(queue.v > 2, 'Queue should move when the player leaves the lane');
}

// Test all four world limits at maximum speed. Keep accelerating after impact
// to catch thin-obstacle tunnelling and constant-contact drift.
for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
  const p = spawn(312, 0, yaw);
  p.v = 72;
  let hit = false;
  for (let i = 0; i < 24 / dt; i++) {
    tick(p, {...idle, gas: 1}, dt, world, []);
    hit ||= p.impact > 5;
    assert(p.x > -11 && p.x < 635 && Math.abs(p.z) < 635);
  }
  assert(hit, 'No impact at map edge');
}

// A reappearing vehicle must not materialize inside a parked player.
for (const [x, z, axis, dir, end] of [
  [-6, 2.25, 'x', 1, 630.99],
  [630, -6.75, 'x', -1, -6.99],
  [2.25, 631, 'z', -1, -630.99]
]) {
  const p = spawn(x, z);
  const lateral = axis === 'x' ? 'z' : 'x';
  const a = traffic(world).find(a => a.axis === axis && a.dir === dir && a[lateral] === p[lateral]);
  a[axis] = end;
  moveTraffic([a], world, p, dt, 1);
  tick(p, idle, dt, world, [a]);
  assert.deepEqual([p.x, p.z], [x, z], 'Traffic wrapped onto an occupied lane at ' + x + ', ' + z);
}
console.log('Braking, traffic signals, queuing, perimeter impacts and occupied re-entry passed.');
