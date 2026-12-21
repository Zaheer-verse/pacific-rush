(function(root) {
'use strict';
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const mix=(a,b,f)=>a+(b-a)*f;
const follow=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt));
const nearStreet=x=>Math.round(x/104)*104;
const xs=Array.from({length:7},(_,i)=>i*104), zs=Array.from({length:13},(_,i)=>i*104-624);
const streetX=['Pacific Ave','Palm Ave','Coral Way','Central Ave','Canyon Rd','Vista Dr','Summit Ave'];
const streetZ=['Marina Pkwy','Wharf St','Bayside Dr','Pier St','Harbor St','Ocean St','Sunset Blvd','Grand Blvd','Market St','Civic Blvd','Park St','Riviera Rd','Laguna Dr'];
const green=(ix,iz,axis,t)=>{
 const phase=(t+ix*3+iz*2+11)%21;
 return axis==='z' ? phase<9.5 : phase>10.5 && phase<20;
};
function street(x,z){
 const dx=nearStreet(x), dz=nearStreet(z);
 return Math.abs(dx-x)<=Math.abs(dz-z)?streetX[dx/104]:streetZ[6+dz/104];
}
function district(x,z) {
 return x>470?'Sierra Heights':z< -350?'North Marina':x<130?'Sunset Beach':z>300?'Palm Gardens':'Downtown';
}
function makeWorld(region=null){
 const bins=new Map(),blocks=[];
 const id=(x,z)=>Math.floor(x/32)*10000+Math.floor(z/32);
 function add(x,z,w,d,r=0){
  const o={x,z,a:w/2,b:d/2,r};
  if(w>3&&d>3&&w<100&&d<100)blocks.push(o);
  for(let i=Math.floor((x-w/2-4)/32);i<=Math.floor((x+w/2+4)/32);i++)
   for(let j=Math.floor((z-d/2-4)/32);j<=Math.floor((z+d/2+4)/32);j++){
    const k=i*10000+j;
    if(!bins.has(k)) bins.set(k,[]);
    bins.get(k).push(o);
   }
 }
 add(-21,0,20,1500);
 if(region){add(645,-381,20,744);add(645,381,20,744)}
 else add(645,0,20,1500);
 add(312,-645,750,20);add(312,645,750,20);
 function near(x,z,y=0){
  const local=bins.get(id(x,z))||[];
  if(!region||x<720||y-region.height(x,z)>1.5)return local;
  const rural=region.nearby(x,z);
  return local.length?local.concat(rural):rural;
 }
 return {xs,zs,streetX,streetZ,green,blocks,region,box:add,pole:(x,z,r=.24)=>add(x,z,r*2,r*2,r),near};
}
function spawn(x=2.25,z=65,yaw=0,type='sport'){
 return {x,z,yaw,type,v:0,side:0,steer:0,spin:0,impact:0,lat:0,acc:0,slide:0,drift:0,mileage:0,stop:0,ground:0};
}
// Wheelbase, collision half-width and axle-to-bumper capsule reach are metres.
// Timed full-throttle splits [km/h, seconds] on a dry level road.
// Interpolate within each split using dv/dt linear in speed. The integral
// over a full interval equals its specified duration. Gear speeds are km/h.
const models={
 f80:{name:'Ferrari F80',short:'Ferrari F80',label:'Hybrid V6',mass:1525,base:2.665,width:1.03,reach:1.39,brake:13.9,grip:13.65,
  top:350,paint:7,redline:9200,gears:[95,137,178,219,260,300,330,350],curve:[[100,2.15],[200,5.75],[300,14],[350,25]]},
 chiron:{name:'Bugatti Chiron Super Sport',short:'Chiron Super Sport',label:'Quad-turbo W16',mass:1995,base:2.711,width:1.019,reach:1.3475,brake:13.2,grip:12.4,
  top:440,paint:6,redline:7100,gears:[100,160,210,280,340,415,440],curve:[[100,2.4],[200,5.8],[300,12.1],[400,28.6],[440,43]]},
 chiron300:{name:'Bugatti Chiron Super Sport 300+',short:'Chiron 300+',label:'Quad-turbo W16',mass:1995,base:2.711,width:1.019,reach:1.3475,brake:13.2,grip:12.4,
  top:490.484,record:true,paint:4,redline:7100,gears:[100,160,210,280,340,415,490.484],curve:[[100,2.4],[200,5.8],[300,12.1],[400,28.6],[440,43],[490.484,67]]},
 // Moving mass includes a 75 kg rider.
 h2r:{name:'Kawasaki Ninja H2R',short:'Ninja H2R',label:'Supercharged I4',bike:true,mass:291,base:1.45,width:.425,reach:.61,brake:12.4,grip:12.6,
  top:400,record:true,paint:4,redline:14000,gears:[140,183,234,284,335,400],curve:[[100,2.8],[200,6.4],[300,12],[400,26]]},
 m1000rr:{name:'BMW M 1000 RR',short:'BMW M 1000 RR',label:'Inline four · 2023',bike:true,mass:268,base:1.457,width:.4495,reach:.593,brake:13.1,grip:12.8,
  top:314,paint:2,redline:15100,gears:[140,185,223,261,291,314],curve:[[100,3.1],[200,6.7],[280,13.5],[314,23]]},
 s1000rr:{name:'BMW S 1000 RR',short:'BMW S 1000 RR',label:'Inline four · 2025',bike:true,mass:273,base:1.457,width:.424,reach:.6125,brake:12.9,grip:12.5,
  top:303,paint:2,redline:14600,gears:[136,179,216,251,279,303],curve:[[100,3.21],[200,6.95],[280,14.3],[303,22]]},
 sport:{name:'Veloce S',label:'Sport coupe',mass:1400,base:2.61,width:.96,reach:1.35,power:9.1,brake:12.2,grip:11.55},
 gt:{name:'Ventura GT',label:'Grand tourer',mass:1650,base:2.82,width:.99,reach:1.41,power:8.0,brake:12,grip:10.9},
 muscle:{name:'Tempest V8',label:'Muscle',mass:1820,base:3.066,width:1.045,reach:1.475,power:10.3,brake:11.8,grip:10.6},
 sedan:{name:'Aster LX',label:'Sedan',mass:1510,base:2.966,width:.97,reach:1.47,power:7.35,brake:11,grip:10.45},
 suv:{name:'Mesa 4X4',label:'Off-road',mass:2210,base:3.066,width:1.09,reach:1.435,power:7.65,brake:10.7,grip:9.95,trail:true},
 bike:{name:'Kestrel R',label:'Superbike',mass:278,base:1.44,width:.455,reach:.59,power:12.6,brake:12.8,grip:12.2,bike:true},
 scrambler:{name:'Dune 650',label:'Scrambler',mass:259,base:1.50,width:.455,reach:.68,power:9.35,brake:11.5,grip:11.3,trail:true,bike:true}
};
// Service brakes are tuned for short urban stops. Give every chassis the
// same proportional increase, retaining mass and wet-surface differences.
for(const spec of Object.values(models))spec.brake*=1.38;
// Car handling calibration. Response scales steering and yaw damping,
// aero is the extra fraction of lateral grip at 60 m/s. Lift adds
// engine braking in m/s² at road speed with the throttle closed.
const chassis={
 sport:    {response:1.05,aero:.045,lift:.49},
 gt:       {response:.99,aero:.04,lift:.39},
 muscle:   {response:.96,aero:.02,lift:.67},
 sedan:    {response:.94,aero:.01,lift:.37},
 suv:      {response:.89,aero:0,lift:.44},
 f80:      {response:1.16,aero:.21,lift:.82},
 chiron:   {response:1.01,aero:.10,lift:.61},
 chiron300:{response:.98,aero:.075,lift:.55}
};
// Smooth the transition from linear steering to saturated tyre force.
// Small inputs keep their full precision without hitting a hard yaw stop.
function cornerRate(request,limit){
 const fraction=Math.abs(request)/limit;
 if(fraction<=.68)return request;
 return Math.sign(request)*limit*(.68+.32*Math.tanh((fraction-.68)/.32));
}
function acceleration(spec,speed){
 let v0=0,t0=0;
 for(const [kmh,t1] of spec.curve){
  const v1=kmh/3.6;
  if(speed<=v1){
   const k=v0===0?.22:v1>=spec.top/3.6?.84:.54;
   return k*((v1-v0)/-Math.expm1(-k)-(speed-v0))/(t1-t0);
  }
  v0=v1;t0=t1;
 }
 return 0;
}
const roadGears=[54,86.4,122.4,162,201.6,237.6,273.6];
function transmission(type,velocity,gas){
 const spec=models[type],gears=spec.gears||roadGears,kmh=Math.abs(velocity)*3.6;
 let i=0;
 while(i<gears.length-1&&kmh>=gears[i])i++;
 const rpm=spec.redline
  ?clamp(kmh/gears[i]*spec.redline,1100+Math.abs(gas)*Math.max(0,1-kmh/55)*spec.redline*.36,spec.redline)
  :clamp(kmh/gears[i]*7650+Math.abs(gas)*420,950,8400);
 return {gear:kmh<1.62?0:velocity<0?-1:i+1,rpm};
}
// A rounded body against walls and posts. Moving cars use overlapping
// bumper and cabin circles, so a glancing blow can deflect either car.
function contacts(p,w,cars,fx,fz,rx,rz){
 let vx=fx*p.v+rx*p.side, vz=fz*p.v+rz*p.side;
 const spec=models[p.type], radius=spec.width;
 const inertia=(radius**2+(spec.reach+radius)**2)/3;
 function resolve(nx,nz,depth,arm,lateral,other=null,ux=0,uz=0){
  p.x+=nx*depth;p.z+=nz*depth;
  const dynamic=other&&(other.axis||other.road);
  const ratio=dynamic?spec.mass/(models[other.type]?.mass||1540):0;
  const ox=other?ux*other.v-uz*(other.shove||0):0;
  const oz=other?uz*other.v+ux*(other.shove||0):0;
  // Velocity of the actual contact, including rotation about the centre.
  const ax=fx*arm+rx*lateral,az=fz*arm+rz*lateral;
  const lever=az*nx-ax*nz;
  // Both chassis can yaw. Include both contact arms in the effective mass
  // so a hit at a corner transfers more rotation than a centred impact.
  const bx=dynamic?p.x+ax-other.x:0,bz=dynamic?p.z+az-other.z:0;
  const leverB=bz*nx-bx*nz,tangentB=-bz*nz-bx*nx;
  const shape=dynamic?models[other.type]||models.sedan:null;
  const rotB=dynamic?ratio*3/(shape.width**2+(shape.width+shape.reach)**2):0;
  const omegaB=other?.twist||0;
  const vn=(vx-ox)*nx+(vz-oz)*nz+p.spin*lever-omegaB*leverB;
  if(vn>=0)return;
  const restitution=vn< -2?clamp(.26+.005*vn,.06,.23):0;
  const j=-(1+restitution)*vn/(1+ratio+lever*lever/inertia+rotB*leverB*leverB);
  const tangentLever=-az*nz-ax*nx;
  const vt=(vz-oz)*nx-(vx-ox)*nz+p.spin*tangentLever-omegaB*tangentB;
  const scrape=(w.wetness||0)>.5?.2:.28;
  const drag=clamp(-vt/(1+ratio+tangentLever*tangentLever/inertia+rotB*tangentB*tangentB),-scrape*j,scrape*j);
  const ix=j*nx-drag*nz,iz=j*nz+drag*nx;
  vx+=ix;vz+=iz;
  p.spin=clamp(p.spin+(lever*j+tangentLever*drag)/inertia,-3.6,3.6);
  if(dynamic){
   other.v=clamp(other.v-ratio*(ix*ux+iz*uz),-6,44);
   other.shove=clamp((other.shove||0)+ratio*(ix*uz-iz*ux),-6,6);
   if(j>1.8){
    const moment=bz*ix-bx*iz;
    other.twist=clamp(omegaB-rotB*moment,-3.4,3.4);
    other.stun=Math.min(1.6,.32+j*.056);
    other.hazard=1.8+other.stun;
   }
  }
  if(-vn>p.impact){
   p.impact=-vn;
   if(vn< -3)p.hit={x:p.x+ax,z:p.z+az,contactX:lateral,contactZ:-arm,
    y:p.ground+.52,nx,nz,speed:-vn,vehicle:!!other,
    localX:nx*rx+nz*rz,localZ:-(nx*fx+nz*fz),arm,radius};
  }
 }
 const length=radius+spec.reach;
 // Separating axes of the vehicle and world-aligned building footprint.
 // Use the centre of the contact patch on flush surfaces to avoid a false
 // steering kick when both ends of the bumper meet a wall simultaneously.
 const boundX=Math.abs(fx)*length+Math.abs(rx)*radius;
 const boundZ=Math.abs(fz)*length+Math.abs(rz)*radius;
 for(const o of w.near(p.x,p.z,p.ground)){
  const x=p.x-o.x,z=p.z-o.z;
  if(Math.abs(x)>boundX+o.a||Math.abs(z)>boundZ+o.b)continue;
  const u=-(x*fx+z*fz),v=-(x*rx+z*rz);
  if(o.r){
   const round=Math.min(.28,radius*.5);
   const along=clamp(u,round-length,length-round),side=clamp(v,round-radius,radius-round);
   const dx=along-u,dz=side-v,d=Math.hypot(dx,dz);
   if(d>=round+o.r)continue;
   let a=dx/(d||1),b=dz/(d||1),depth=round+o.r-d;
   if(d<1e-8){
    if(length-Math.abs(u)<radius-Math.abs(v)){a=u>0?-1:1;depth=length+o.r-Math.abs(u)}
    else{b=v>0?-1:1;depth=radius+o.r-Math.abs(v)}
   }
   resolve(a*fx+b*rx,a*fz+b*rz,depth,along-a*round,side-b*round);
   continue;
  }
  const front=length+Math.abs(fx)*o.a+Math.abs(fz)*o.b-Math.abs(u);
  const side=radius+Math.abs(rx)*o.a+Math.abs(rz)*o.b-Math.abs(v);
  const east=boundX+o.a-Math.abs(x),north=boundZ+o.b-Math.abs(z);
  const depth=Math.min(front,side,east,north);
  if(depth<=0)continue;
  let nx,nz;
  if(depth===front){nx=fx*(u>0?-1:1);nz=fz*(u>0?-1:1)}
  else if(depth===side){nx=rx*(v>0?-1:1);nz=rz*(v>0?-1:1)}
  else if(depth===east){nx=x<0?-1:1;nz=0}
  else{nx=0;nz=z<0?-1:1}
  const nf=nx*fx+nz*fz,nr=nx*rx+nz*rz;
  function patch(axis,center,span,limit){
   if(Math.abs(axis)>.012)return -Math.sign(axis)*limit;
   return (clamp(center-span,-limit,limit)+clamp(center+span,-limit,limit))*.5;
  }
  const arm=patch(nf,u,front+Math.abs(u)-length,length);
  const lateral=patch(nr,v,side+Math.abs(v)-radius,radius);
  resolve(nx,nz,depth,arm,lateral);
 }
 for(const a of cars){
  if(a===p.source||a.hidden||Math.abs(a.x-p.x)>5.2||Math.abs(a.z-p.z)>5.2||Math.abs((a.ground||0)-p.ground)>2.2)continue;
  const yaw=a.yaw+(a.skew||0);
  const ux=-Math.sin(yaw),uz=-Math.cos(yaw),shape=models[a.type]||models.sport;
  const size=radius+shape.width;
  for(let i=-1;i<2;i++){
   const arm=i*spec.reach;
   for(let j=-1;j<2;j++){
    const dx=p.x+fx*arm-a.x-j*shape.reach*ux,dz=p.z+fz*arm-a.z-j*shape.reach*uz;
    const d2=dx*dx+dz*dz;
    if(d2>=size*size)continue;
    const d=Math.sqrt(d2),nx=d<1e-9?-fx:dx/d,nz=d<1e-9?-fz:dz/d;
    resolve(nx,nz,size-d,arm-radius*(nx*fx+nz*fz),-radius*(nx*rx+nz*rz),a,ux,uz);
   }
  }
 }
 p.v=vx*fx+vz*fz;p.side=vx*rx+vz*rz;
}
// SI units. Kinematic steering target with limited tire force, weight response,
// independent lateral inertia and a rear traction reduction under handbraking.
function tick(p,u,dt,w,cars){
 const spec=models[p.type], v=p.v, speed=Math.abs(v);
 // Keep each displacement smaller than the contact radius. At motorway
 // speeds a motorcycle can otherwise move through a thin wall in one step.
 if(dt*(speed+Math.abs(p.side))>spec.width*.85){
  tick(p,u,dt*.5,w,cars);
  tick(p,u,dt*.5,w,cars);
  return;
 }
 const oldX=p.x,oldZ=p.z,country=w.region&&p.x>633;
 const off=country?p.paved===false:Math.min(Math.abs(p.x-nearStreet(p.x)),Math.abs(p.z-nearStreet(p.z)))>9;
 // A water film costs more grip at speed, especially on narrow tyres.
 const water=clamp(w.wetness||0,0,1);
 const film=clamp((speed-22)/29,0,1);
 const wet=1-.24*water-(spec.bike?.13:.10)*water*water*film*film;
 const grip=spec.grip*(off?(spec.trail?.86:.56):1)*wet;
 // The rear tyres break loose gradually. Limit the angle on two wheels
 // and restore traction faster when steering against the direction of slip.
 const turn=Number.isFinite(u.turn)?clamp(u.turn,-1,1):0;
 const lever=!!u.drift&&!u.brake;
 const entry=clamp((v-4)/9,0,1);
 const arm=spec.bike?0:.46*spec.base;
 const counter=(spec.bike||speed>7)&&(p.side+arm*p.spin)*turn<-.55;
 const unlock=lever?entry*clamp(Math.abs(turn)*1.7,0,1):0;
 p.drift=follow(p.drift||0,unlock,counter?16:lever?10:7.5,dt);
 if(p.drift<.0001)p.drift=0;
 const drift=p.drift*(spec.bike?.58:1);
 // Hold brakes take priority over throttle. A shared brake/reverse key
 // gets a short neutral detent only when stopping from forward motion.
 const hold=u.brake||lever&&!unlock;
 let gas=hold?-Math.sign(v):Number.isFinite(u.gas)?clamp(u.gas,-1,1):0;
 if(hold||gas>=0)p.stop=0;
 else if(v>0)p.stop=.34;
 else if(p.stop>0){p.stop=Math.max(0,p.stop-dt);gas=0}
 const braking=gas*v<0;
 // Steering demand sets how much grip the brakes must leave for turning.
 // A quick rack makes small, low-speed changes of direction responsive.
 const car=chassis[p.type];
 let corner=grip*1.64;
 const highway=clamp((speed-13)/23,0,1);
 if(car){
  // Limit the useful rack travel at speed instead of clipping every
  // steering input at the grip limit. The driver can still ask for more
  // grip than is available in the rain or on loose terrain.
  const factor=1.51-.48*highway+Math.min(.52,car.aero*speed*speed/3600);
  corner=grip*factor;
  const lock=.73/(1+speed*.023+speed*speed*.0012);
  const useful=Math.atan(1.42*spec.base*spec.grip*factor/Math.max(1,speed*speed));
  const target=Math.min(lock,useful)*turn*(.76+.24*Math.abs(turn));
  const rate=turn*p.steer<0?35:!turn?30:22-7*highway;
  p.steer=follow(p.steer,target,rate*car.response,dt);
 }else{
  const maxTurn=.54/(1+speed*.023+speed*speed*.0012);
  p.steer=follow(p.steer,maxTurn*turn,turn*p.steer<0?32:22,dt);
 }
 const curvature=Math.tan(p.steer)/spec.base;
 const demand=clamp(speed*speed*Math.abs(curvature)/corner,0,1);
 // Friction ellipse. Under heavy braking, reserve a portion of the force
 // for turning, like ABS. Off pavement even a straight stop takes longer.
 const stopping=spec.brake*wet*(off?(spec.trail?.78:.54):1);
 const reserve=demand*(spec.bike?.52:.60);
 const brakeForce=stopping*Math.sqrt(1-reserve*reserve);
 const loss=.22+speed*speed*(spec.top?.0004:.00073);
 const motor=spec.top?Math.min(grip*1.15,loss+acceleration(spec,speed)):
  spec.power*(off&&spec.trail?1.17:1)/(1+(speed/28)**1.42);
 const drive=braking?brakeForce*gas:gas<0?(spec.bike?2:4.8)*gas:Math.min(motor,grip*1.15)*gas;
 // Ease off engine braking as the driver feathers either pedal. The
 // measured full-throttle splits and full brake pressure stay unchanged.
 const coast=car?(.4+car.lift*Math.min(1,speed/18))*(1-Math.abs(gas))**2:(gas?0:.57);
 const friction=(loss+coast+(off?speed*(spec.trail?.085:.2):0)+(lever&&!hold?mix(7.6,gas>0?2.1:5.1,p.drift):0));
 let next=v+(drive-(country&&speed>.32?9.81*(p.grade||0):0))*dt;
 if(braking && Math.sign(next)!==Math.sign(v))next=0;
 next=Math.sign(next)*Math.max(0,Math.abs(next)-friction*dt);
 p.v=clamp(next,spec.bike?-3.2:-13.5,spec.top?spec.top/3.6:72);
 p.acc=follow(p.acc,(p.v-v)/dt/9.81,8,dt);
 // A car accelerating hard pushes wide as its front tyres unload. At
 // full brake pressure retain a small steering margin for the slip already
 // present in the chassis. Let the rear axle break free on the handbrake.
 const used=braking?Math.abs(drive)/stopping:Math.abs(drive)/(grip*1.26);
 const traction=Math.sqrt(Math.max(.12,1-used*used));
 const load=clamp(p.acc,0,1);
 const authority=braking?traction:mix(1,traction,.64)*(1-.055*load);
 const limit=corner*authority/Math.max(speed,3.1);
 // Longitudinal transfer changes front axle bite before the tyre reaches
 // its grip limit. A lift tightens the line gradually as the load settles.
 const biteScale=car?1-.12*clamp(p.acc,-.5,1)*Math.min(1,speed/12)*(1-drift):1;
 const requested=p.v*curvature*biteScale;
 const slipAngle=Math.atan2(Math.abs(p.side),Math.max(speed,2));
 const guard=clamp((slipAngle-(spec.bike?.17:.35))/.22,0,1);
 const yawGain=1+drift*(counter?.55:.48-1.09*guard);
 const spinTarget=(car?cornerRate(requested,limit):clamp(requested,-limit,limit))*yawGain;
 const afterHit=clamp((p.impact-2)/10,0,1);
 const response=car?car.response*(1-.25*highway):1;
 p.spin=follow(p.spin,spinTarget,mix(counter&&drift>0?29:(21-drift*9)*response,3,afterHit),dt);
 const angle=p.spin*dt;
 p.yaw+=angle;
 // Rotate the incoming velocity into the new local frame as one vector.
 const sn=Math.sin(angle),cs=Math.cos(angle);
 const lateral=p.side*cs+p.v*sn;
 const forward=p.v*cs-p.side*sn;
 // Use the velocity at the rolling rear contact. The centre moves
 // towards the inside of the turn at parking speed, while at road
 // speed the rear tyre increasingly slips outwards. Blend against
 // actual yaw rate instead of switching off the axle at a fixed speed.
 let bias=0,rate=24;
 if(car){
  const rolling=mix(curvature,p.spin/Math.max(1,speed)*Math.sign(v),clamp((speed-2)/5,0,1));
  // At the grip limit the rear contact starts scrubbing instead of
  // forcing the body to keep following the tight rolling circle.
  bias=arm*rolling*(1-.72*demand*demand)*(1-drift)*(1-afterHit);
  // For a given lateral force, tyre slip angle depends on load and
  // surface. The corresponding lateral velocity grows with speed.
  const stress=clamp(Math.abs(p.lat)*9.81/corner,0,1);
  const compliance=(.034+.017*stress*stress)*(1+.14*water)/car.response;
  const tau=.011+speed*compliance/corner;
  rate=1/clamp(tau,.023,.093+.03*stress+.016*water);
 }
 // Project onto a unit axis so the lateral impulse cannot add energy.
 const normal=1/Math.sqrt(1+bias*bias);
 const slip=(lateral+bias*forward)*normal;
 const bite=counter?.98:mix(.28,.86,guard);
 const available=corner*mix(1.08,bite,drift)*authority;
 const restored=clamp(slip*(1-Math.exp(-dt*mix(rate,3.8,drift))),-available*dt,available*dt);
 p.side=clamp(lateral-restored*normal,-13,13);
 p.v=forward-restored*normal*bias;
 if(hold&&Math.abs(p.v)<.07){
  p.v=0;
  p.side=follow(p.side,0,18,dt);p.spin=follow(p.spin,0,18,dt);
  if(Math.abs(p.side)<.01)p.side=0;
 }
 const scrub=car?Math.abs(p.side+arm*p.spin)-Math.max(1.1,speed*.044):Math.abs(p.side)-1.1;
 p.slide=Math.max(scrub,lever&&speed>5?Math.min(4,speed*.15)*p.drift:0,0);
 p.lat=follow(p.lat,restored*normal/dt/9.81,7,dt);
 const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw),rx=-fz,rz=fx;
 p.x+=dt*(fx*p.v+rx*p.side);p.z+=dt*(fz*p.v+rz*p.side);
 p.mileage+=dt*Math.hypot(p.v,p.side);
 p.impact=Math.max(0,p.impact-38*dt);
 contacts(p,w,cars,fx,fz,rx,rz);
 if(w.region&&p.x>633)w.region.settle(p,oldX,oldZ);
 else{p.ground=follow(p.ground,off?.12:0,22,dt);p.pitch=0;p.grade=0}
}
function traffic(w) {
 const list=[];
 function lane(axis,index,dir,at,lane){
  const z=axis==='z', road=(z?xs:zs)[index];
  const cross=road+(z?-1:1)*dir*lane;
  const yaw=z?(dir<0?0:Math.PI):-dir*Math.PI/2;
  const id=list.length;
  list.push({id,outer:lane>4,type:['sedan','sport','gt','suv','muscle'][id%5],axis,index,dir,yaw,x:z?cross:at,z:z?at:cross,v:9,cruise:10.6+((id*13)%7)*.87,braking:false});
 }
 lane('z',0,1,-32,6.75);
 lane('z',0,-1,-68,6.75);
 lane('z',0,1,-305,2.25);
 lane('z',0,-1,282,2.25);
 for(let i=1;i<7;i++)for(let j=0;j<4;j++)lane('z',i,j%2?1:-1,((i*97+j*311)%1190)-595,j<2?6.75:2.25);
 for(let i=0;i<13;i++){
  lane('x',i,1,(i*137+105)%585,2.25);
  lane('x',i,-1,(i*57+22)%610,6.75);
 }
 // Add a second stream on the curb lanes. Only outer-lane drivers turn
 // through the small corner radii of this downtown grid.
 for(let i=0;i<13;i++)lane('x',i,1,43+104*((i*5+4)%6),6.75);
 for(let i=0;i<7;i++){
  lane('z',i,-1,104*((i*5+8)%12)-582,6.75);
  lane('z',i,1,104*((i*7+4)%12)-554,6.75);
 }
 // Separate any newly seeded drivers from existing traffic.
 for(let i=54;i<list.length;i++){
  const a=list[i];
  const axis=a.axis;
  for(let n=0;n<16&&list.slice(0,i).some(b=>Math.abs(b.x-a.x)<4&&Math.abs(b.z-a.z)<16);n++){
   a[axis]+=28;
   if(a[axis]>602)a[axis]=axis==='x'?28:-584;
  }
 }
 return list;
}
const bendRadius=6.25,turnEntry=6.75+bendRadius;
function advanceTurn(a,travel){
 const curve=a.curve;
 curve.distance=clamp(curve.distance+travel,0,Math.PI*bendRadius/2);
 const phi=curve.distance/bendRadius;
 const along=Math.sin(phi)*bendRadius,across=(1-Math.cos(phi))*bendRadius;
 const {fx,fz}=curve;
 a.x=curve.x+along*fx-across*fz;
 a.z=curve.z+along*fz+across*fx;
 a.yaw=curve.yaw-phi;
 a.steer=-Math.atan((models[a.type]?.base||2.8)/bendRadius);
 if(phi>=Math.PI/2-1e-8){
  a.axis=fx?'z':'x';a.dir=fx||-fz;
  a.index=fx?curve.ix:curve.iz;
  a.yaw=a.axis==='z'?(a.dir<0?0:Math.PI):-a.dir*Math.PI/2;
  a.curve=null;a.steer=0;a.indicator=0;a.turns=(a.turns||0)+1;
 }
}
function dampImpact(a,dt){
 // Rotational and lateral recovery are independent of lane navigation.
 if(a.twist||a.skew){
  a.twist=((a.twist||0)-(a.skew||0)*11*dt)*Math.exp(-4.2*dt);
  a.skew=clamp((a.skew||0)+a.twist*dt,-.66,.66);
  if(Math.abs(a.skew)+Math.abs(a.twist)<.002)a.twist=a.skew=0;
 }
 a.hazard=Math.max(0,(a.hazard||0)-dt);
}
function moveTraffic(cars,w,p,dt,clock,parked=null){
 const wet=w.wetness||0,brake=1-.22*wet;
 for(const a of cars){
  dampImpact(a,dt);
  const z=a.axis==='z',d=a.dir,at=z?a.z:a.x;
  const cross=104*(d>0?Math.ceil(at/104):Math.floor(at/104));
  const ix=z?a.index:cross/104, iz=z?cross/104+6:a.index;
  const gap=(cross-at)*d;
  const valid=ix>=0&&ix<7&&iz>=0&&iz<13;
  const outward=z?(d>0?ix>0:ix<6):(d>0?iz<12:iz>0);
  const last=z?(d>0?iz===12:iz===0):(d>0?ix===6:ix===0);
  const planned=!!a.curve||a.outer&&outward&&valid&&gap>=turnEntry&&
   (last||(ix*3+iz*7+a.id+(a.turns||0))%4===0);
  a.indicator=planned&&(gap<38||a.curve)?1:0;
  let target=a.cruise*(1-.16*wet);
  if(planned)target=Math.min(target,Math.sqrt(29+7*brake*(a.curve?0:Math.max(0,gap-turnEntry))));
  const fx=a.curve?-Math.sin(a.yaw):z?0:d,fz=a.curve?-Math.cos(a.yaw):z?d:0;
  let stop=false;
  if(!a.curve&&valid&&gap>12.8){
   // Stop on amber when there is enough distance to brake without a panic stop.
   const red=!green(ix,iz,a.axis,clock);
   const amber=!red&&!green(ix,iz,a.axis,clock+1.5);
   if(gap>36||a.junction!==cross){a.committed=false;a.junction=cross}
   if(amber&&gap<15.4+a.v*a.v/(11*brake)&&a.v>3)a.committed=true;
   stop=(red||amber)&&!a.committed;
  }
  function avoid(b,person=false){
   const dx=b.x-a.x,dz=b.z-a.z;
   if(Math.abs(dx)>51||Math.abs(dz)>51)return;
   const ahead=dx*fx+dz*fz,across=Math.abs(dx*fz-dz*fx);
   if(ahead>.01&&across<(person?1.96:b.axis===a.axis?2.24:2.93)){
    const separation=person?4.35:6.35;
    const same=!person&&a.axis===b.axis&&a.dir===b.dir&&!a.curve&&!b.curve;
    const lead=same?Math.max(0,b.v):0;
    // Preserve following time at cruise and standstill clearance in queues.
    const free=Math.max(0,ahead-separation);
    target=Math.min(target,Math.sqrt(lead*lead+11*brake*free),Math.max(0,lead*.58+free/(.85+.29*wet)));
   }
   if(planned&&!a.curve&&gap<32){
    // The car must have room to leave the crosswalk and straighten up.
    const x=xs[ix]-fz*turnEntry-fx*6.75,z=zs[iz]+fx*turnEntry-fz*6.75;
    const out=(b.z-z)*fx-(b.x-x)*fz;
    if(out> -5&&out<7&&Math.abs((b.x-x)*fx+(b.z-z)*fz)<2.7)stop=true;
   }
  }
  for(const b of cars)if(b!==a)avoid(b);
  avoid(p,!!p.onFoot);
  if(parked)avoid(parked);
  if(w.crossings)for(const walker of w.crossings)avoid(walker,true);
  if(stop)target=Math.min(target,Math.sqrt(Math.max(0,10*brake*(gap-15.4))));
  if(a.stun>0){a.stun-=dt;target=0}
  if(a.shove || a.offset){
   const side=z?-d:d,delta=recoverLane(a,dt);
   if(z)a.x+=side*delta;else a.z+=side*delta;
  }
  a.braking=target<a.v-.6 || target<1;
  a.v+=clamp(target-a.v,-13.8*brake*dt,(a.v<0?7:2.8)*dt);
  const travel=dt*a.v;
  if(a.curve){advanceTurn(a,travel);continue}
  if(planned&&gap-travel<=turnEntry){
   a.curve={fx,fz,ix,iz,distance:0,yaw:a.yaw,
    x:xs[ix]-fx*turnEntry-fz*6.75,z:zs[iz]-fz*turnEntry+fx*6.75};
   advanceTurn(a,travel-gap+turnEntry);
   continue;
  }
  let next=at+travel*d;
  const low=z?-631:-7, high=631;
  if(next>high || next<low) {
   // Recycle traffic out of sight. Check alternate mid-block positions if
   // the opposite end is in view or occupied, so both ends cannot deadlock.
   const entry=d>0?low:high;
   next=at;
   for(const offset of [54,158,262,366,470,574]){
    const pos=entry+d*offset;
    const x=z?a.x:pos,zz=z?pos:a.z;
    if(Math.hypot(p.x-x,p.z-zz)<230)continue;
    if(parked && Math.hypot(parked.x-x,parked.z-zz)<18)continue;
    if(cars.some(b=>b!==a && Math.abs(b.x-x)<9 && Math.abs(b.z-zz)<9))continue;
    next=pos;
    break;
   }
   if(next===at){a.v=0;a.braking=true}
   else {a.junction=null;a.committed=false}
  }
  if(z)a.z=next;else a.x=next;
 }
 transferTraffic(cars,wet);
}
// A struck driver may be pushed into a queue before the brakes can stop
// them. Reuse the two-body solver while the impact is still active. Store
// the correction back in lane coordinates so the next update retains it.
function transferTraffic(cars,wetness){
 const empty=[],w={wetness,near:()=>empty};
 for(const a of cars){
  if(a.hidden||!(a.hazard>0))continue;
  const f=-Math.sin(a.yaw),g=-Math.cos(a.yaw),yaw=a.yaw+(a.skew||0);
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=-fz,rz=fx;
  const vx=f*a.v-g*(a.shove||0),vz=g*a.v+f*(a.shove||0);
  const body={source:a,type:a.type||'sedan',x:a.x,z:a.z,ground:a.ground||0,
   v:vx*fx+vz*fz,side:vx*rx+vz*rz,spin:a.twist||0,impact:0};
  contacts(body,w,cars,fx,fz,rx,rz);
  if(body.x===a.x&&body.z===a.z)continue;
  const dx=body.x-a.x,dz=body.z-a.z,along=dx*f+dz*g;
  if(a.road)a.d=Math.max(0,a.d+along);
  if(a.curve)a.curve.distance=Math.max(0,a.curve.distance+along);
  a.offset=clamp((a.offset||0)+dz*f-dx*g,-1.65,1.65);
  a.x=body.x;a.z=body.z;
  const ux=body.v*fx+body.side*rx,uz=body.v*fz+body.side*rz;
  a.v=clamp(ux*f+uz*g,-6,44);
  a.shove=clamp(uz*f-ux*g,-6,6);
  a.twist=body.spin;
  if(body.impact>2){a.hazard=Math.max(a.hazard,2.5);a.stun=Math.max(a.stun||0,.66)}
 }
}
// Damped lateral suspension after a side impact. Navigation takes back
// control gently, with a lane-width bound on the displacement.
function recoverLane(a,dt){
 const old=a.offset||0;
 a.shove=((a.shove||0)-old*6*dt)*Math.exp(-3.5*dt);
 a.offset=clamp(old+a.shove*dt,-1.65,1.65);
 if(Math.abs(a.offset)+Math.abs(a.shove)<.002)a.offset=a.shove=0;
 return a.offset-old;
}
const races=[
 {name:'Coastal Sprint',start:[2.25,65,0],gold:75,points:[[2.25,-95],[2.25,-310],[2.25,-520],[207,-517],[316,-517],[316,-312],[316,-104],[316,0],[104,-3],[0,-3]]},
 {name:'Downtown Dash',start:[107,272,0],gold:80,points:[[107,104],[107,-104],[312,-101],[520,-101],[517,104],[517,312],[312,309],[208,309],[208,104]]},
 {name:'The Grand Tour',start:[2.25,578,0],gold:145,points:[[2,312],[2,0],[2,-312],[2,-624],[312,-621],[624,-621],[621,-312],[621,0],[416,-3],[416,208],[416,520],[208,517],[0,517]]}
];
function passGate(race,i,p){
 const goal=race.points[i];
 return goal && Math.hypot(p.x-goal[0],p.z-goal[1])<15?i+1:i;
}
root.Drive={models,transmission,transferTraffic,dampImpact,recoverLane,clamp,mix,follow,nearStreet,street,district,makeWorld,green,spawn,tick,traffic,moveTraffic,races,passGate};
if(typeof module!=='undefined')module.exports=root.Drive;
})(globalThis);
