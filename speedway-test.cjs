'use strict';
const assert=require('node:assert/strict');
global.window=global;
const {spawn,models}=require('./drive.js');
const Weather=require('./weather.js');
require('./speedway.js');
const dt=1/120;
for(const [id,spec] of Object.entries(models)){
 const city=spawn(23,327,.42,id),goal=[420,300],climate=Weather.create();
 climate.nextWeather();climate.nextWeather();
 const s={p:city,climate,goal,driving:true,time:752};
 SpeedRun.start(s);
 for(let i=0;i<120;i++)SpeedRun.step(s,0,0,false,dt);
 assert.equal(s.test.elapsed,0);
 assert.equal(s.climate.wet,0);
 assert.equal(s.goal,null);
 let completions=0;
 for(let i=0;i<420/dt;i++){
  if(SpeedRun.step(s,1,0,false,dt))completions++;
  if(s.test.finished&&s.p.v===0)break;
 }
 assert.equal(completions,1,id);
 assert.equal(s.p.v,0,id);
 assert.ok(s.p.z<=-SpeedRun.distance&&s.p.z>-13100,id);
 if(spec.top){
  assert.ok(Math.abs(s.test.peak-spec.top)<.001,id+' peak');
  assert.ok(Math.abs(s.test.hundred-spec.curve[0][1])<.01,id+' launch');
 }
 const result={...s.test};
 // Holding the accelerator past the finish cannot relaunch the vehicle.
 // The chassis must return to its neutral pitch without changing the result.
 for(let i=0;i<120;i++)assert.equal(SpeedRun.step(s,1,0,false,dt),false);
 assert.equal(s.p.v,0,id+' stopped');
 assert.ok(Math.abs(s.p.acc)<.01,id+' suspension settled');
 assert.deepEqual(s.test,result);
 SpeedRun.start(s);
 assert.equal(s.p.z,0);assert.equal(s.test.peak,0);
 // A vehicle crossing the line backwards must also brake to rest.
 s.p.z=-SpeedRun.distance+.01;s.p.yaw=Math.PI;s.p.v=-3;
 assert.equal(SpeedRun.step(s,-1,0,false,dt),true,id+' reverse finish');
 for(let i=0;i<240;i++)SpeedRun.step(s,-1,0,false,dt);
 assert.ok(Math.abs(s.p.v)<1e-8&&Math.abs(s.p.acc)<.01,id+' reverse stop');
 SpeedRun.leave(s);
 assert.equal(s.p,city);assert.equal(s.goal,goal);assert.equal(s.climate,climate);assert.equal(s.time,752);
}
console.log('All 13 garage entries completed 12 km, stopped, restarted and returned to their original location and weather.');
