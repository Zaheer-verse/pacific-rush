'use strict';
const assert=require('node:assert/strict');
const Drive=require('./drive.js');
const Pursuit=require('./pursuit.js');
const world={near:()=>[]},dt=1/120;
const drive={gas:1,turn:0};
const gas=[drive,drive];
function start(game){
 assert.equal(game.phase,'count');
 const positions=game.players.map(p=>[p.x,p.z]);
 game.step(3,gas);
 assert.deepEqual(game.players.map(p=>[p.x,p.z]),positions);
 assert.equal(game.phase,'live');
 assert.equal(game.remaining,60);
}
function contact(game){
 const [p,q]=game.players;
 Object.assign(p,Drive.spawn(0,0,0,'sport'));
 Object.assign(q,Drive.spawn(0,-5,Math.PI,'sport'));
 p.v=q.v=70;
 game.step(dt,[]);
}

// Head-on interception at top speed, score only once and retain the result.
{
 const game=Pursuit.create(world);
 start(game);
 contact(game);
 assert.equal(game.caught,true);
 assert.equal(game.phase,'result');
 assert.deepEqual(game.scores,[1,0]);
 assert.ok(game.times[0]>0&&game.times[0]<=dt);
 const result=JSON.stringify(game.players);
 game.step(2.9,gas);
 assert.equal(JSON.stringify(game.players),result);
 assert.deepEqual(game.scores,[1,0]);
}

// A wall separating two cars cannot be counted as body contact.
{
 const game=Pursuit.create({near:()=>[{x:0,z:-2.5,a:12,b:.05,r:0}]});
 start(game);contact(game);
 assert.equal(game.phase,'live');
 assert.equal(game.caught,false);
}

// Cross the narrowest margin of a bumper between two 120 Hz samples.
// Neither endpoint overlaps the other car, but the swept bumper does.
{
 const game=Pursuit.create(world);
 start(game);
 const [p,q]=game.players;
 Object.assign(p,Drive.spawn(0,.275,0),{v:70});
 Object.assign(q,Drive.spawn(1.90,-.275,Math.PI),{v:70});
 game.step(dt,[]);
 assert.equal(game.caught,true);
}

// No capture for a close parallel pass, and a narrow divider blocks the
// swept contact even when a wall correction pushes two cars apart.
{
 const wall={x:0,z:0,a:.02,b:10,r:0};
 const game=Pursuit.create({near:()=>[wall]});
 start(game);
 const [p,q]=game.players;
 Object.assign(p,Drive.spawn(-.945,0,0));
 Object.assign(q,Drive.spawn(.945,0,0));
 game.step(dt,[]);
 assert.equal(game.phase,'live');
 game.step(1,gas);
 assert.equal(game.phase,'live');
}

// Both brakes override held throttle and stop in either direction without reversal.
{
 const game=Pursuit.create(world);
 start(game);
 game.players[0].v=20;
 game.players[1].v=-10;
 const brake={gas:1,brake:true};
 game.step(3,[brake,brake]);
 for(const p of game.players){
  assert.equal(Math.abs(p.v),0);
  assert.equal(p.braking,true);
 }
 game.step(1,[{turn:NaN,gas:Infinity}]);
 assert.ok(game.players.every(p=>Number.isFinite(p.x+p.z+p.yaw)));
}

// Identical high-speed openings meet at a common intercept, regardless of FPS.
{
 const game=Pursuit.create(world),starts=new Set();
 for(let round=1;round<=3;round++){
  let first;
  for(let police=0;police<2;police++){
   assert.equal(game.police,police);
   assert.equal(game.round,round);
   assert.equal(game.leg,police+1);
   start(game);
   const ordered=[game.players[police],game.players[1-police]];
   assert.ok(ordered.every(p=>p.type==='sport'));
   if(!police){first=JSON.stringify(ordered);starts.add(first)}
   else assert.equal(JSON.stringify(ordered),first);
   for(let frame=0;frame<1440&&game.phase==='live';frame++)game.step(police?1/144:1/30,gas);
   assert.equal(game.phase,'result');
   assert.equal(game.caught,true);
   assert.ok(game.elapsed>2&&game.elapsed<8);
   game.step(game.remaining,[]);
  }
 }
 assert.equal(starts.size,3);
 assert.equal(game.phase,'over');
 assert.deepEqual(game.scores,[3,3]);
 assert.equal(game.times[0],game.times[1]);
 assert.equal(game.winner,-1);
 const frozen=JSON.stringify(game);
 game.step(100,gas);assert.equal(JSON.stringify(game),frozen);
}

// Unequal scores take precedence over catch time. No capture on timeout.
function play(delays){
 const game=Pursuit.create(world);
 for(const seconds of delays){
  start(game);
  game.step(seconds,[]);
  if(seconds===60)assert.equal(game.caught,false);
  else contact(game);
  assert.equal(game.phase,'result');
  game.step(3,[]);
 }
 assert.equal(game.phase,'over');
 return game;
}
const a=play([60,60,60,60,60,60]);
assert.equal(a.winner,-1);assert.deepEqual(a.scores,[0,0]);
assert.equal(play([5,2,60,60,60,60]).winner,1);
assert.equal(play([7,1,30,60,60,60]).winner,0);
console.log('Hydrated Sea controls, physical captures, timing, alternating starts, scores and tiebreaks passed.');
