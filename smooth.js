// The simulator advances in fixed steps. Only the view samples the interval
// between the last two poses so 60, 90 and 144 Hz displays get even motion.
(function(root){
'use strict';
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
function poses(){
 const last={};
 let out;
 const fields=['x','z','ground','pitch','yaw','v','steer','spin','side','lat','acc'];
 let source;
 function save(p){
  source=p;
  for(const name of fields)last[name]=p[name]||0;
 }
 function read(p,alpha,reset=false){
  if(reset||p!==source||p.hit&&p.impact>3||Math.abs(p.x-last.x)+Math.abs(p.z-last.z)>4){
   source=null;return p;
  }
  // Keep non-interpolated state (lights, hits, surfaces) on the simulation.
  if(!out||Object.getPrototypeOf(out)!==p)out=Object.create(p);
  const a=clamp(alpha,0,1);
  for(const name of fields)out[name]=last[name]+a*((p[name]||0)-last[name]);
  return out;
 }
 return {save,read};
}

// Keep short presses in order even if both events arrived during one render.
// The RAF timestamp and DOM event times use the browser performance clock.
function controls(){
 const down=new Set(),physical=new Set(),pending=[],touched=new Set();
 const keySet=new Set(['KeyW','KeyA','KeyS','KeyD','KeyB','KeyZ','KeyX','Space','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
 let cursor=0;
 function push(code,value,time){
  if(!keySet.has(code)||physical.has(code)===value)return;
  if(value)physical.add(code);else physical.delete(code);
  const at=Number.isFinite(time)?time:0;
  pending.push({code,value,at});
 }
 function sample(time){
  if(!pending.length)return false;
  let changed=false;
  touched.clear();
  while(cursor<pending.length&&pending[cursor].at<=time+1e-5){
   // Preserve at least one fixed step for a press and release, even
   // after a frame stall longer than the catch-up limit.
   const {code,value}=pending[cursor];
   if(touched.has(code))break;
   touched.add(code);cursor++;
   if(value)down.add(code);else down.delete(code);
   changed=true;
  }
  if(cursor===pending.length)pending.length=cursor=0;
  return changed;
 }
 return {push,sample,has:code=>down.has(code),clear(){
  pending.length=cursor=0;down.clear();physical.clear();
 }};
}

// Rebalance at frame boundaries. A single shader compile or a trip to the
// pause menu cannot trigger a downshift. Recovery needs sustained headroom.
function pacing(){
 let seconds=0,count=0,slow=0,verySlow=0,fast=0;
 const s={fps:60,pressure:0,reset,step};
 function reset(){
  seconds=count=slow=verySlow=fast=0;s.pressure=0;
 }
 function step(dt,quality,adaptive){
  if(!Number.isFinite(dt)||dt<=0||dt>.25)return false;
  count++;seconds+=dt;
  if(dt>.023)slow++;
  if(dt>.036)verySlow++;
  if(seconds<.66||count<7)return false;
  const hz=count/seconds;
  s.fps=hz;
  let next=s.pressure;
  if(adaptive&&(quality==='Ultra'||quality==='Auto')){
   const limit=quality==='Ultra'?1:.76;
   if(verySlow>count*.38||slow>count*.62||hz<36&&slow>2){
    next=Math.min(limit,next+(verySlow>count*.38?.40:.16));fast=0;
   }else if(hz>54&&slow<count*.08){
    if(++fast>=4){next=Math.max(0,next-.08);fast=0}
   }else fast=0;
  }
  seconds=count=slow=verySlow=0;
  next=+next.toFixed(2);
  if(next===s.pressure)return false;
  s.pressure=next;return true;
 }
 return s;
}

function pixelRatio(quality,width,height,dpr,pressure,limit){
 const area=Math.max(1,width*height),p=clamp(pressure,0,1);
 const base=Math.min(dpr,Math.sqrt(2073600/area));
 const high=Math.min(dpr,1.65,Math.sqrt(6200000/area));
 const full=Math.min(2.1,high*1.38,Math.sqrt(7600000/area));
 // Scale the world, never the instrument panel or the text. Keep a floor
 // for small displays and a pixel budget for large fullscreen viewports.
 const min=Math.min(full,Math.min(Math.max(.78,Math.min(dpr,1.1)*.78),Math.sqrt(990000/area)));
 const ultra=full*Math.pow(min/full,p);
 const ratio=quality==='Ultra'?ultra:quality==='High'?high:
  quality==='Light'?Math.min(.77,base):base*(1-.42*p);
 return Math.min(ratio,limit/Math.max(width,height));
}
// Integrate the ramp between consecutive headings. A slowly rendered
// frame should not pull the camera closer to a turning car than a fast one.
function chase(){
 let lastYaw=0,arm=0,ready=false;
 const state={yaw:0,look:0,speed:0,update,clearance};
 function update(p,dt,reset,rigid=false){
  const speed=Math.hypot(p.v,p.side);
  if(reset||!ready||Math.abs(p.yaw-lastYaw)>1.25){
   lastYaw=state.yaw=p.yaw;state.look=0;arm=0;
   state.speed=speed;ready=true;
  }else{
   const h=dt*(rigid?33:12+Math.min(5,speed*.1)),alpha=-Math.expm1(-h);
   const ramp=h>.00001?1-alpha/h:h*.5;
   state.yaw+=alpha*(lastYaw-state.yaw)+(p.yaw-lastYaw)*ramp;
   lastYaw=p.yaw;
   state.speed+=(speed-state.speed)*-Math.expm1(-dt*7);
   const lead=rigid?0:clamp(p.spin*.048,-.072,.072)*clamp((p.v-2)/7,0,1);
   state.look+=(lead-state.look)*-Math.expm1(-dt*9);
  }
  if(rigid)arm=0;
  return state;
 }
 function clearance(world,p,yaw,length,dt){
  if(!world||length<=0){arm=0;return length}
  const dx=Math.sin(yaw),dz=Math.cos(yaw);
  let free=length,prev=null;
  // The spatial index includes overlapping margins. For each nearby set
  // find the exact point where the arm hits the first facade.
  for(let at=0;at<free+3;at+=3){
   const j=Math.min(free,at);
   const boxes=world.near(p.x+dx*j,p.z+dz*j,p.ground);
   if(boxes===prev)continue;
   prev=boxes;
   for(const o of boxes){
    if(o.r||o.a>=300||o.b>=300)continue;
    const x=o.x-p.x,z=o.z-p.z,w=o.a+.25,d=o.b+.25;
    if(Math.abs(x)>free+w||Math.abs(z)>free+d)continue;
    if(Math.abs(dx)<1e-7&&Math.abs(x)>w||Math.abs(dz)<1e-7&&Math.abs(z)>d)continue;
    const ax=Math.abs(dx)<1e-7?-Infinity:(x-Math.sign(dx)*w)/dx;
    const bx=Math.abs(dx)<1e-7?Infinity:(x+Math.sign(dx)*w)/dx;
    const az=Math.abs(dz)<1e-7?-Infinity:(z-Math.sign(dz)*d)/dz;
    const bz=Math.abs(dz)<1e-7?Infinity:(z+Math.sign(dz)*d)/dz;
    const entry=Math.max(ax,az);
    if(Math.min(bx,bz)>=Math.max(entry,.3))free=Math.min(free,Math.max(1.28,entry-.13));
   }
  }
  // Move in immediately to stay on this side of walls, return gradually.
  arm=arm<=0||arm>=free?free:arm+(free-arm)*-Math.expm1(-9*dt);
  return arm;
 }
 return state;
}
const api={poses,controls,pacing,pixelRatio,chase};
if(typeof module!=='undefined')module.exports=api;
else root.Motion=api;
})(globalThis);
