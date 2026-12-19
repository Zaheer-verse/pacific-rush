(function(root) {
'use strict';
const {spawn,clamp,follow,nearStreet}=root.Drive;
const radius=.32;
function ground(x,z) {
 const street=Math.min(Math.abs(x-nearStreet(x)), Math.abs(z-nearStreet(z)))<=9;
 return street && x>=-9 && x<=633 && Math.abs(z)<=633 ? 0 : .12;
}

// Resolve a circular footprint against a rectangle in its own local axes.
// The nearest face is also defined for an overlapping moving car.
function box(p,x,z,a,b,yaw=0) {
 const dx=p.x-x,dz=p.z-z;
 if(Math.abs(dx)>a+b+radius || Math.abs(dz)>a+b+radius)return;
 const s=Math.sin(yaw),c=Math.cos(yaw);
 const u=dx*c-dz*s,v=dx*s+dz*c;
 const du=u-clamp(u,-a,a),dv=v-clamp(v,-b,b);
 const dist=Math.hypot(du,dv);
 if(dist>=radius)return;
 let tx=0,tz=0;
 if(dist>1e-8){
  tx=du*(radius/dist-1);
  tz=dv*(radius/dist-1);
 }else if(a-Math.abs(u)<b-Math.abs(v)){
  tx=(u<0?-1:1)*(a+radius)-u;
 }else{
  tz=(v<0?-1:1)*(b+radius)-v;
 }
 p.x+=tx*c+tz*s;
 p.z+=tz*c-tx*s;
}
function resolve(p,parked,cars,world) {
 for(let n=0;n<3;n++){
  const x=p.x,z=p.z;
  for(const a of cars)if(!a.hidden&&Math.abs((a.ground||0)-p.ground)<2.2){
   const shape=root.Drive.models[a.type]||root.Drive.models.sport;
   box(p,a.x,a.z,shape.width,shape.width+shape.reach,a.yaw+(a.skew||0));
  }
  if(parked&&Math.abs(parked.ground-p.ground)<2.2){
   const spec=root.Drive.models[parked.type];
   box(p,parked.x,parked.z,spec.width+.03,spec.width+spec.reach,parked.yaw);
  }
  for(const o of world.near(p.x,p.z,p.ground)){
   // West vehicle limit sits inside the walkable promenade.
   if(o.x===-21 && o.a===10 && o.b===750)continue;
   if(!o.r){box(p,o.x,o.z,o.a,o.b);continue}
   const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz);
   if(d>=radius+o.r)continue;
   p.x=o.x+(d?dx/d:1)*(radius+o.r);
   p.z=o.z+(d?dz/d:0)*(radius+o.r);
  }
  if(world.indoor)continue;
  if(p.x< -11.7)box(p,-12.37,Math.round((p.z+48)/72)*72-48,.27,1.25);
  if(!world.region||p.x<633){
   p.x=clamp(p.x,-12.75+radius,635-radius);
   p.z=clamp(p.z,-635+radius,635-radius);
  }
  if(Math.abs(x-p.x)+Math.abs(z-p.z)<1e-7)break;
 }
}
function exit(parked,world,cars) {
 const {x,z,yaw,type}=parked,c=Math.cos(yaw),s=Math.sin(yaw);
 for(const side of [-1.68,1.68])for(const offset of [0,.8,-.8]){
  const px=x+side*c+offset*s,pz=z-side*s+offset*c;
  const p=spawn(px,pz,yaw,type);
  p.ground=parked.ground;
  resolve(p,parked,cars,world);
  if(Math.hypot(px-p.x,pz-p.z)>.001)continue;
  if(world.region&&px>633)world.region.settle(p,x,z,true);
  else p.ground=ground(px,pz);
  p.onFoot=true;
  return p;
 }
 return null;
}
function walk(p,parked,cars,world,dt,{forward=0,turn=0,run=false}) {
 if(dt<=0)return;
 const x=p.x,z=p.z;
 const target=clamp(forward,-1,1)*(run?5.6:2.1);
 // Keep stride speed separate from displacement so a glancing collision
 // cancels only the component of the step perpendicular to a wall.
 p.stride=follow(p.stride??p.v,target,forward?10:16,dt);
 if(Math.abs(p.stride)<.003)p.stride=0;
 p.yaw+=clamp(turn,-1,1)*dt*2.72;
 p.x-=Math.sin(p.yaw)*dt*p.stride;
 p.z-=Math.cos(p.yaw)*dt*p.stride;
 resolve(p,parked,cars,world);
 const travel=Math.hypot(p.x-x,p.z-z);
 p.mileage+=travel;
 // Do not animate a walk cycle at full speed when pushing against a wall.
 p.v=Math.sign(p.stride)*Math.min(Math.abs(p.stride),travel/dt);
 if(world.indoor)return;
 if(world.region&&p.x>633)world.region.settle(p,x,z,true);
 else p.ground=follow(p.ground,ground(p.x,p.z),27,dt);
}
function near(p,parked) {
 return !!parked && Math.hypot(p.x-parked.x,p.z-parked.z,p.ground-parked.ground)<=4.5;
}
root.Foot={exit,walk,near};
if(typeof module!=='undefined')module.exports=root.Foot;
})(globalThis);
