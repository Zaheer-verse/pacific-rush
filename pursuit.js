// Hydrated Sea. Each pair of legs uses the same start with the seats swapped.
(function(root){
'use strict';
const {spawn,tick,models,clamp}=root.Drive;
const hz=120,dt=1/hz;
const duration={count:3,live:60,result:3,over:0};
const starts=[
 // Intersection, approach distance and starting headings.
 [2.25,2.25,67,0,-Math.PI/2],
 [312-2.25,-208-2.25,78,Math.PI/2,Math.PI],
 [-416+2.25,312-2.25,86,Math.PI/2,0]
];
const empty=[];
function controls(p,input){
 const axis=n=>Number.isFinite(n)?clamp(n,-1,1):0;
 const brake=!!input?.brake,drift=!!input?.drift;
 const gas=brake?-Math.sign(p.v):axis(input?.gas);
 p.braking=brake||drift||gas*p.v<0;
 return {turn:axis(input?.turn),gas,brake,drift};
}

// Test the segment between contact points against solid objects. Use the same
// axis-aligned footprints and circular posts as Drive.contacts.
function obstructed(world,x,z,u,v,y){
 const dx=u-x,dz=v-z;
 for(const o of world.near((x+u)/2,(z+v)/2,y)){
  if(o.r){
   const t=clamp(((o.x-x)*dx+(o.z-z)*dz)/(dx*dx+dz*dz||1),0,1);
   if((x+dx*t-o.x)**2+(z+dz*t-o.z)**2<o.r**2)return true;
  }else{
   let lo=0,hi=1;
   for(const [a,d,r] of [[o.x-x,dx,o.a],[o.z-z,dz,o.b]]){
    if(Math.abs(d)<1e-9){if(Math.abs(a)>r){hi=-1;break}}
    else{
     const t=a/d,span=r/Math.abs(d);
     lo=Math.max(lo,t-span);hi=Math.min(hi,t+span);
    }
   }
   if(lo<=hi)return true;
  }
 }
 return false;
}

// Match the three overlapping bumper/cabin circles used for traffic.
// Sweep both cars across the same physics step, including glancing contacts.
function contact(world,a,b,ax,az,ay,bx,bz,by){
 if(Math.abs(a.ground-b.ground)>2.2)return false;
 const {width,reach}=models.sport;
 const bound=2*(reach+width);
 if(Math.min(Math.abs(ax-bx),Math.abs(a.x-b.x))>bound||
    Math.min(Math.abs(az-bz),Math.abs(a.z-b.z))>bound)return false;
 for(let i=-1;i<=1;i++){
  const x=ax-i*reach*Math.sin(ay),z=az-i*reach*Math.cos(ay);
  const dx=a.x-i*reach*Math.sin(a.yaw)-x,dz=a.z-i*reach*Math.cos(a.yaw)-z;
  for(let j=-1;j<=1;j++){
   const u=bx-j*reach*Math.sin(by),v=bz-j*reach*Math.cos(by);
   const du=b.x-j*reach*Math.sin(b.yaw)-u,dv=b.z-j*reach*Math.cos(b.yaw)-v;
   const rx=x-u,rz=z-v,vx=dx-du,vz=dz-dv;
   const t=clamp(-(rx*vx+rz*vz)/(vx*vx+vz*vz||1),0,1);
   if((rx+t*vx)**2+(rz+t*vz)**2>(2*width)**2)continue;
   if(!obstructed(world,x+t*dx,z+t*dz,u+t*du,v+t*dv,a.ground))return true;
  }
 }
 return false;
}

function create(world,rematch=0){
 const s={players:[],police:0,round:1,leg:1,phase:'count',remaining:3,elapsed:0,
  scores:[0,0],times:[0,0],history:[[],[]],winner:null,caught:false,step};
 const ticks=[0,0];
 let left=0,debt=0;
 function phase(name){
  s.phase=name;s.remaining=duration[name];left=s.remaining*hz;
 }
 function reset(){
  s.police=s.leg-1;
  // Move both legs of a rematch to another district while keeping
  // the intersection, lane offsets and approach distance identical.
  const [ox,oz,d,cop,thief]=starts[s.round-1];
  const [dx,dz]=[[0,0],[-3,4],[3,-3],[-1,-4],[4,1]][rematch%5];
  const x=ox+dx*104,z=oz+dz*104;
  function car(yaw){
   return spawn(x+Math.sin(yaw)*d,z+Math.cos(yaw)*d,yaw,'sport');
  }
  s.players[s.police]=car(cop);s.players[1-s.police]=car(thief);
  s.caught=false;s.elapsed=0;
  phase('count');
 }
 function next(){
  if(s.leg===1)s.leg=2;
  else if(s.round<starts.length){s.round++;s.leg=1}
  else{
   const diff=s.scores[0]-s.scores[1]||ticks[1]-ticks[0];
   s.winner=diff===0?-1:diff>0?0:1;
   phase('over');return;
  }
  reset();
 }
 function step(seconds,inputs=empty,cars=empty){
  if(!Number.isFinite(seconds)||seconds<=0||s.phase==='over')return;
  debt+=seconds*hz;
  while(debt>=1-1e-8&&s.phase!=='over'){
   debt--;s.remaining=--left/hz;
   if(s.phase==='count'){if(!left)phase('live');continue}
   if(s.phase==='result'){if(!left)next();continue}
   const [a,b]=s.players,ax=a.x,az=a.z,ay=a.yaw,bx=b.x,bz=b.z,by=b.yaw;
   tick(a,controls(a,inputs[0]),dt,world,cars);
   tick(b,controls(b,inputs[1]),dt,world,cars);
   const played=duration.live*hz-left;
   s.elapsed=played/hz;
   s.caught=contact(world,a,b,ax,az,ay,bx,bz,by);
   if(s.caught){
    s.scores[s.police]++;
    ticks[s.police]+=played;
    s.times[s.police]=ticks[s.police]/hz;
   }
   if(!left||s.caught){
    s.history[s.police].push(s.caught?s.elapsed:null);
    phase('result');
   }
  }
 }
 reset();
 return s;
}
root.Pursuit={create};
if(typeof module!=='undefined')module.exports=root.Pursuit;
})(globalThis);
