(function(root){
'use strict';
const patterns={
 // Overcast fraction, rainfall, extra fog density
 Clear:[0,0,0],Cloudy:[.68,0,.0008],Rain:[.88,.64,.0032],Storm:[1,1,.0053],Fog:[.54,0,.014]
};
const names=Object.keys(patterns),cycle=['Clear','Cloudy','Rain','Storm','Rain','Cloudy','Clear','Fog'];
const clamp=x=>Math.min(1,Math.max(0,x));
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
function create(){
 const c={minutes:1042,weather:'Clear',night:0,cloud:0,fog:0,rain:0,flash:0,wet:0};
 let index=0,remaining=154,bolt=9;
 function set(name,manual=false){
  c.weather=name;remaining=manual?180:110+Math.random()*100;
  if(manual){index=cycle.indexOf(name);bolt=4}
 }
 function step(dt,snap=false){
  // One minute passes for each real second spent in the world.
  c.minutes=(c.minutes+dt)%1440;
  const hour=c.minutes/60;
  c.angle=(hour-6)*Math.PI/12;
  c.alt=Math.sin(c.angle);
  c.night=1-smooth((c.alt+.165)/.24);
  c.warm=1-smooth((Math.abs(c.alt)-.19)/.48);
  if((remaining-=dt)<=0){index=(index+1)%cycle.length;set(cycle[index])}
  const [cloud,rain,fog]=patterns[c.weather];
  const blend=snap?1:1-Math.exp(-dt*.11);
  c.cloud+=(cloud-c.cloud)*blend;c.rain+=(rain-c.rain)*blend;c.fog+=(fog-c.fog)*blend;
  c.wet+=(Math.min(1,c.rain*1.5)-c.wet)*(snap&&rain?1:1-Math.exp(-dt*(rain?.35:.035)));
  c.flash=Math.max(0,c.flash-3*dt);
  if(c.weather==='Storm'){
   if((bolt-=dt)<=0){bolt=8+Math.random()*21;c.flash=.84}
  }else c.flash=0;
 }
 c.nextWeather=()=>{set(names[(names.indexOf(c.weather)+1)%names.length],true);step(0,true)};
 c.nextTime=()=>{c.minutes=[370,750,1042,1320].find(t=>t>c.minutes+1)??370;step(0)};
 c.time=()=>[Math.floor(c.minutes/60),Math.floor(c.minutes%60)].map(t=>String(t).padStart(2,'0')).join(':');
 c.step=step;step(0);
 return c;
}
root.Weather={create};
if(typeof module!=='undefined')module.exports=root.Weather;
})(globalThis);
