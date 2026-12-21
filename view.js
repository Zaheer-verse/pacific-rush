(function(){
'use strict';
const T=THREE,{clamp,mix,follow}=Drive,TAU=Math.PI*2;
const carColors=[0xff5011,0x00999f,0xe7e5d9,0xce172b,0x272b36,0xf9b800,0x316fdc,0xf12218];
const paint=[0xead9cf,0x142138,0xf9f4ee,0x464950,0x752832,0xc6c6c7,0x293231,0x1d5094,0xd9a352];
function trails(scene){
 const max=320, a=new Float32Array(max*6*3);
 const g=new T.BufferGeometry();
 const pos=new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',pos);
 const marks=new T.Mesh(g,new T.MeshBasicMaterial({color:0x1a161d,transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide}));
 marks.frustumCulled=false;scene.add(marks);
 let i=0,prev=null;
 return (p,reset)=>{
  if(reset){a.fill(0);pos.needsUpdate=true;prev=null;return}
  if(p.slide<1.25||p.paved===false||p.ground>.1&&!p.paved||Math.abs(p.v)<3){ prev=null;return }
  if(prev && Math.hypot(prev[0]-p.x,prev[1]-p.z)<.27)return;
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw),next=[p.x,p.z];
  const spec=Drive.models[p.type];
  for(const side of spec.bike?[0]:[-.83,.83]){
   for(const k of [-.104,.104])next.push(p.x+s*spec.base*.5+c*(side+k),p.ground+.024,p.z+c*spec.base*.5-s*(side+k));
  }
  if(prev) for(const j of spec.bike?[2]:[2,8]){
   const va=prev.slice(j,j+3),vb=prev.slice(j+3,j+6),vc=next.slice(j,j+3),vd=next.slice(j+3,j+6);
   a.set([...va,...vb,...vc,...vc,...vd,...vb],18*i);i=(i+1)%max;pos.needsUpdate=true;
  }
  prev=next;
 };
}
window.makeTyreMarks=trails;
// A damped camera mount follows chassis loads, with a little extra lag in
// slides. Exact spring integration keeps the response independent of FPS.
function rideCamera(){
 const mount={bank:0,surge:0,slide:0};
 let bankRate=0,surgeRate=0;
 return function(p,dt,reset){
  if(reset){
   mount.surge=mount.bank=mount.slide=bankRate=surgeRate=0;
   return mount;
  }
  const speed=Math.abs(p.v),decay=Math.exp(-13*dt);
  const longitudinal=clamp(p.acc,-1.65,1.32),lateral=clamp(p.lat,-1.7,1.7);
  const a=mount.surge-longitudinal,b=surgeRate+13*a;
  const c=mount.bank-lateral,d=bankRate+13*c;
  mount.surge=longitudinal+(a+b*dt)*decay;surgeRate=(surgeRate-13*b*dt)*decay;
  mount.bank=lateral+(c+d*dt)*decay;bankRate=(bankRate-13*d*dt)*decay;
  const heading=clamp(Math.atan2(p.side,Math.max(speed,4)),-.56,.56);
  mount.slide=follow(mount.slide,heading*clamp((speed-1)/11,0,1),7,dt);
  return mount;
 };
}
window.makeRideCamera=rideCamera;
function gate(scene){
 const group=new T.Group();scene.add(group);
 const map=document.createElement('canvas');map.width=128;map.height=256;
 const ctx=map.getContext('2d');
 const g=ctx.createLinearGradient(0,0,0,256);g.addColorStop(0,'#fff0');g.addColorStop(.78,'#fffa');g.addColorStop(1,'#fff');
 ctx.fillStyle=g;ctx.fillRect(0,0,128,256);
 const slab=new T.MeshBasicMaterial({map:new T.CanvasTexture(map),color:0xffbd1c,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
 const bright=new T.MeshBasicMaterial({color:0xffc21c});
 for(const side of [-1,1]){
  const beacon=new T.Mesh(new T.CylinderGeometry(.075,.14,6,8),bright);
  beacon.position.set(side*7.8,3,0);group.add(beacon);
  const flare=new T.Mesh(new T.PlaneGeometry(1.2,7),slab);flare.position.set(side*7.8,3.5,0);group.add(flare);
 }
 const strip=new T.Mesh(new T.PlaneGeometry(15.6,2.5),slab);
 strip.rotation.x=-Math.PI/2;strip.position.y=.03;group.add(strip);
 return (point,prev)=>{
  group.visible=!!point;
  if(point){
   group.position.set(point[0],0,point[1]);
   group.rotation.y=Math.atan2(point[0]-prev[0],point[1]-prev[1]);
  }
 };
}
// A small isolated studio lets the player inspect a vehicle in any weather.
function showroom(env){
 const scene=new T.Scene();
 scene.environment=env;scene.background=new T.Color(0x13202f);
 const key=new T.DirectionalLight(0xfff6df,3.2);key.position.set(4,6,-3);
 const rim=new T.DirectionalLight(0x83dfff,2.4);rim.position.set(-4,2,3);
 scene.add(key,rim,new T.HemisphereLight(0xdbefff,0x8591b8,1.36));
 const ring=(r,thick,y,color)=>{
  const m=new T.Mesh(new T.RingGeometry(r-thick,r,160),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  m.rotation.x=-Math.PI/2;m.position.y=y;scene.add(m);
 };
 const deck=new T.Mesh(new T.CircleGeometry(17,144),new T.MeshStandardMaterial({color:0x48515e,roughness:.58,metalness:.35,envMapIntensity:.36}));
 deck.rotation.x=-Math.PI/2;scene.add(deck);
 const shell=new T.Mesh(new T.CylinderGeometry(15,15,13,96,1,true),new T.ShaderMaterial({
  side:T.BackSide,vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 coord;
   void main(){
    float y=coord.y;float x=fract(coord.x*54.);
    vec3 c=mix(vec3(.14,.215,.308),vec3(.038,.069,.118),smoothstep(.0,.61,y));
    c+=.07*(1.-x)*smoothstep(0.,.025,x);
    c+=vec3(.44,.77,.97)*exp(-50.*abs(y-.055));
    c+=vec3(.64,.89,.99)*smoothstep(.969,.988,x)*smoothstep(.52,.7,y);
    gl_FragColor=vec4(c,1.);
   }`
 }));
 shell.position.y=6.49;scene.add(shell);
 ring(3.86,.028,.006,0xbbdcec);ring(3.64,.012,.006,0x778292);ring(4.02,.042,.006,0xffbf40);
 const shade=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 q;void main(){gl_FragColor=vec4(.01,.02,.04,.93*(1.-smoothstep(.18,.49,length(q))));}'
 }));
 shade.rotation.x=-Math.PI/2;shade.position.y=.012;scene.add(shade);
 return {scene,shade};
}
// Project elongated streaks from nearby light sources onto damp pavement.
// Their specular centres shift with camera height and direction.
function roadReflections(scene,camera,w){
 const plane=new T.PlaneGeometry(1,1);
 const mat=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`varying vec2 q;varying vec3 tint;varying vec2 world;
   void main(){
    vec4 p=instanceMatrix*vec4(position,1.);
    q=uv*2.-1.;tint=instanceColor;world=p.xz;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`varying vec2 q;varying vec3 tint;varying vec2 world;
   float hash(vec2 p){return fract(sin(dot(p,vec2(41.53,29.61)))*13301.49);}
   void main(){
    float grain=hash(floor(world*vec2(88.,130.)));
    float x=q.x+.18*(grain-.5);
    float fade=1.-smoothstep(.04,1.,abs(q.y));
    float a=(.76*exp(-abs(x)*6.)+.24*exp(-abs(x)*2.))*(.35+grain)*fade*fade;
    gl_FragColor=vec4(tint,a);
   }`
 });
 const marks=new T.InstancedMesh(plane,mat,132);
 marks.frustumCulled=false;marks.renderOrder=2;scene.add(marks);
 const color=new T.Color(),obj=new T.Object3D();
 const eye=camera.position;
 function streak(x,z,h,width,hex,power){
  const dx=x-eye.x,dz=z-eye.z;
  const len=Math.hypot(dx,dz);
  if(len>90||len<.6||marks.count>=132)return;
  const center=eye.y/(eye.y+h);
  const longitudinal=Math.max(.8,Math.min(center,1-center)*len*2.7);
  obj.position.set(eye.x+dx*center,.034,eye.z+dz*center);
  obj.rotation.set(-Math.PI/2,Math.atan2(dx,dz),0,'YXZ');
  obj.scale.set(width,longitudinal,1);
  obj.updateMatrix();marks.setMatrixAt(marks.count,obj.matrix);
  color.setHex(hex).multiplyScalar(power*(1-len/90));
  marks.setColorAt(marks.count++,color);
 }
 // Seed an instance color before the first shader compile.
 marks.setColorAt(0,color);
 return s=>{
  const {wet,night}=s.climate;
  marks.count=0;
  const downtown=w.region.inMetro(s.p.x,s.p.z);
  if(wet<.02||!downtown&&(s.p.x>635||Math.abs(s.p.z)>650)||eye.y<.05)return;
  const light=wet*(.31+night*.68);
  if(night>.01&&!downtown){
   for(const [x,z] of w.lamps){
    if(Math.abs(x-eye.x)>75||Math.abs(z-eye.z)>75)continue;
    streak(x,z,8,1.12,0xffbf71,light*.6);
   }
   for(const e of w.entries)streak(e.x,e.z,3,2.18,0x51e4ff,light*.45);
  }
  for(const a of s.cars){
   if(a.hidden||Math.abs(a.ground||0)>.15||Math.abs(a.x-eye.x)>55||Math.abs(a.z-eye.z)>55)continue;
   const yaw=a.yaw+(a.skew||0),sn=Math.sin(yaw),cs=Math.cos(yaw);
   const back=(eye.x-a.x)*sn+(eye.z-a.z)*cs>0;
   const end=back?2.21:-2.21;
   for(const dx of [-.66,.66]){
    streak(a.x+sn*end+cs*dx,a.z+cs*end-sn*dx,.67,.81,back?0xff3624:0xffedcc,light*(a.braking&&back?1.7:.73));
   }
  }
  if(!s.parked){
   const a=s.p,sn=Math.sin(a.yaw),cs=Math.cos(a.yaw),spec=Drive.models[a.type];
   const back=(eye.x-a.x)*sn+(eye.z-a.z)*cs>0,end=(spec.reach+spec.width)*(back?1:-1);
   for(const dx of spec.bike?[0]:[-.67,.67]){
    streak(a.x+sn*end+cs*dx,a.z+cs*end-sn*dx,.64,spec.bike?.6:.91,back?0xff2716:0xfff5dd,light*(s.braking&&back?1.42:.67));
   }
  }
  marks.instanceMatrix.needsUpdate=true;marks.instanceColor.needsUpdate=true;
 };
}
// Each pair of low beams and the rear brake lamps share two instanced
// footprints. Their planes follow road grade, including ramps and bridges.
function trafficLighting(scene,camera,capacity){
 const plane=new T.PlaneGeometry(1,1);
 plane.rotateX(-Math.PI/2);
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 q;varying vec3 tint;
   void main(){
    q=uv;tint=instanceColor;
    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 q;varying vec3 tint;
   void main(){
    float along=q.y;
    float red=step(tint.b,tint.r*.3);
    float halfTrack=mix(.082,.182,red);
    float width=mix(.045+along*.24,.115+along*.15,red);
    float spread=(abs(q.x-.5)-halfTrack)/width;
    float beam=exp(-spread*spread*1.33);
    // Broad edges, two brighter cores and a softer cutoff in the distance.
    float nearFade=smoothstep(.0,mix(.13,.26,red),along);
    float falloff=(1.-smoothstep(.18,1.,along))*nearFade;
    gl_FragColor=vec4(tint,beam*falloff);
   }`
 });
 const pools=new T.InstancedMesh(plane,material,capacity*2);
 pools.frustumCulled=false;pools.renderOrder=2;
 const pose=new T.Object3D(),color=new T.Color();
 pools.setColorAt(0,color);pools.instanceMatrix.setUsage(T.DynamicDrawUsage);
 pools.instanceColor.setUsage(T.DynamicDrawUsage);scene.add(pools);
 function beam(a,back,intensity){
  const yaw=a.yaw+(a.skew||0),pitch=a.pitch||0;
  const length=back?3.45:13.7;
  const along=(back?1:-1)*(1.95+length/2);
  const horizontal=along*Math.cos(pitch);
  pose.position.set(a.x+horizontal*Math.sin(yaw),(a.ground||0)+.044-along*Math.sin(pitch),a.z+horizontal*Math.cos(yaw));
  pose.rotation.set(back?-pitch:pitch,back?yaw+Math.PI:yaw,0,'YXZ');
  pose.scale.set(back?3.6:8.3,1,length);
  pose.updateMatrix();
  pools.setMatrixAt(pools.count,pose.matrix);
  color.setHex(back?0xff341a:0xfff4de).multiplyScalar(intensity);
  pools.setColorAt(pools.count++,color);
 }
 return ({cars,climate},quality)=>{
  pools.count=0;
  const limit=quality==='Light'?48:94;
  const dark=clamp(climate.night*1.3+climate.rain*.45+climate.fog*40,0,1);
  const wet=climate.wet;
  for(const a of cars){
   if(a.hidden||dark<.08&&!a.braking)continue;
   const dist2=(a.x-camera.position.x)**2+(a.z-camera.position.z)**2;
   if(dist2>=limit*limit)continue;
   const power=(1-dist2/(limit*limit))**2;
   if(dark>.08)beam(a,false,power*dark*(.185+.097*wet));
   if(a.braking||dark>.08)beam(a,true,power*(a.braking?.13+.13*dark+.12*wet:.041*dark));
  }
  pools.visible=pools.count>0;
  if(pools.visible)pools.instanceMatrix.needsUpdate=pools.instanceColor.needsUpdate=true;
 };
}
function streetLights(scene,w){
 // Keep these lamps in two instanced batches. Only the player's headlights
 // need full scene lighting and respond to road grade.
 const head=new T.SpotLight(0xfff3dc,0,53,.51,.68,1.42);
 scene.add(head,head.target);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#fff');g.addColorStop(.27,'#ffffff9e');g.addColorStop(1,'#fff0');
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const plane=new T.PlaneGeometry(1,1);
 function batch(halo){
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),color:halo?0xffe7bf:0xffc078,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
  const m=new T.InstancedMesh(plane,mat,w.lamps.length);
  const obj=new T.Object3D();obj.rotation.x=-Math.PI/2;
  obj.scale.set(halo?1.78:13,halo?1.2:16,1);
  w.lamps.forEach(([x,z],i)=>{
   obj.position.set(x,halo?8.037:.039,z);obj.updateMatrix();m.setMatrixAt(i,obj.matrix);
  });
  scene.add(m);return m;
 }
 const pools=batch(false),bulbs=batch(true);
 const glow=new T.Points(new T.BufferGeometry().setFromPoints(w.lamps.map(([x,z])=>new T.Vector3(x,8.04,z))),
   new T.PointsMaterial({map:new T.CanvasTexture(canvas),size:3.9,depthWrite:false,transparent:true,color:0xffce83,blending:T.AdditiveBlending,fog:false}));
 scene.add(glow);
 const doors=w.entries.map(({x,z})=>{
  const icon=document.createElement('canvas');icon.width=icon.height=128;
  const c=icon.getContext('2d');
  c.fillStyle='#0e242c';c.strokeStyle='#9affdb';c.lineWidth=6;
  c.beginPath();c.arc(64,64,57,0,TAU);c.fill();c.stroke();
  c.strokeRect(45,35,38,58);c.fillStyle=c.strokeStyle;c.fillRect(69,64,7,7);
  const t=new T.CanvasTexture(icon);t.colorSpace=T.SRGBColorSpace;
  const m=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
  m.position.set(x-.34,2.55,z);scene.add(m);return m;
 });
 return (s,car)=>{
  const c=s.climate,d=clamp(c.night*1.6+c.rain*.54,0,1);
  head.intensity=s.parked?0:Math.max(d,c.fog*55)*240;
  const sn=Math.sin(car.yaw),cs=Math.cos(car.yaw),o=Drive.models[car.type].bike?1.13:2.46;
  const slope=Math.sin(car.pitch||0);
  head.position.set(car.x-sn*o,car.ground+.84+slope*o,car.z-cs*o);
  head.target.position.set(car.x-sn*18,car.ground+18*slope-.52,car.z-cs*18);
  pools.visible=bulbs.visible=glow.visible=d>.01&&s.p.x<930&&Math.abs(s.p.z)<960;
  pools.material.opacity=d*(.172+c.wet*.094);bulbs.material.opacity=d;glow.material.opacity=d*.66;
  for(const m of doors){
   const dist=Math.hypot(s.p.x-m.position.x,s.p.z-m.position.z);
   m.visible=!s.active&&dist<62&&dist>2.2;
   m.scale.setScalar(.58+dist*.019);
  }
 };
}
window.createView=function(canvas,w,cars) {
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false});
 const finish=createFinish(renderer);
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.115,1020);
 const horizon=makeHorizon(scene,renderer,camera);
 const oldTown=new T.Group();scene.add(oldTown);oldTown.fog=scene.fog;
 const coast=buildCoast(oldTown,w),city=buildCity(oldTown,w);
 const countryPeople=buildCountryPeople(scene,w);
 const streetscape=buildStreetscape(scene,w);
 const reflections=roadReflections(scene,camera,w);
 const trafficPools=trafficLighting(scene,camera,cars.length);
 const lights=streetLights(scene,w),effects=makeEffects(scene,camera,w.region);
 const rooms=new Map();
 function room(info){
  if(!rooms.has(info)){
   const scene=new T.Scene(),layout=Interiors.build(scene,info);
   const people=buildRoomPeople(scene,info,layout);
   rooms.set(info,{scene,layout,people});
  }
  return rooms.get(info);
 }
 const regional=buildHighways(scene,w.region);
 const land=buildLand(scene,w.region);
 const mainland=new T.Group();
 mainland.position.x=w.region.metro.x;
 mainland.visible=false;scene.add(mainland);
 const townPoint=[{x:0,z:0}];
 let downtown,avenues,foliage;
 function metro(p,climate,time){
  mainland.visible=w.region.inMetro(p.x,p.z,780);
  if(!mainland.visible)return;
  if(!downtown){
   downtown=buildMetroBuildings(mainland,true);
   avenues=buildMetroStreets(mainland,true);
  }
  townPoint[0].x=p.x-mainland.position.x;townPoint[0].z=p.z;
  downtown(townPoint,climate,quality,time);
  avenues(townPoint,climate,quality,time,renderer.pacificPressure);
  if(!foliage&&(quality==='High'||quality==='Ultra'))foliage=buildMetroFoliage(mainland,true);
  foliage?.(townPoint,climate,quality,time);
 }
 const skid=trails(scene),showGate=gate(scene);
 const actors=cars.map((a,i)=>{
  const model=createCar(paint[(i*5+2)%paint.length],a.type,true);
  scene.add(model);model.rotation.y=a.yaw;
  return model;
 });
 let hero,walker,paintIndex=0,camYaw=0,orbit=0,elev=0,cam=0,quality='Auto';
 const garage={},reflect=new Map();
 function register(m){
  m.traverse(o=>{
   if(o.material?.isMeshStandardMaterial&&!reflect.has(o.material))reflect.set(o.material,o.material.envMapIntensity);
  });
 }
 actors.forEach(register);
 let studio,preview=false,straight;
 function inspectCar(s,dt){
  if(!studio)studio=showroom(scene.environment);
  if(!preview){orbit=Drive.models[s.p.type].bike?2.09:2.27;elev=.17;preview=true}
  if(!s.dragging)orbit-=dt*.069;
  const bike=Drive.models[s.p.type].bike,portrait=innerWidth<=660;
  if(hero.parent!==studio.scene)studio.scene.add(hero);
  for(const [m,intensity] of reflect)m.envMapIntensity=intensity;
  hero.visible=true;hero.position.set(0,.013,0);hero.rotation.set(0,0,0);
  hero.userData.update(0,0,0,false,true,0,0,false);
  hero.userData.streetLighting?.(w,0);
  studio.shade.scale.set(bike?1.8:3.84,bike?3.3:6.97,1);
  camera.fov=portrait?48:39;
  const dist=(bike?4.2:7.7)*Math.max(1,(portrait?.83:1.58)/camera.aspect);
  camera.position.set(dist*Math.sin(orbit),1.36+dist*clamp(elev*.34,-.11,.62),dist*Math.cos(orbit));
  camera.lookAt(0,bike?.67:.81,0);
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8]=portrait?0:innerWidth<930?-.42:-.35;
  camera.projectionMatrix.elements[9]=portrait?.41:0;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  renderer.render(studio.scene,camera);
 }
 function select(type,index=0){
  if(hero!==garage[type])preview=false;
  if(hero)hero.removeFromParent();
  paintIndex=index;
  if(!garage[type]){
   garage[type]=createCar(carColors[index],type,false);
   register(garage[type]);
  }
  hero=garage[type];
  hero.traverse(o=>{
   if(o.material?.name==='Lacquer'){
    o.material.color.setHex(carColors[index]);
    o.material.emissive.setHex(carColors[index]);
   }
  });
  scene.add(hero);
 }
 select('sport');
 const pace=Motion.pacing();
 let adaptive=true;
 function resolution(){
  const ratio=Motion.pixelRatio(quality,innerWidth,innerHeight,devicePixelRatio,
   pace.pressure,renderer.capabilities.maxTextureSize);
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
  if(canvas.width!==Math.floor(innerWidth*ratio)||canvas.height!==Math.floor(innerHeight*ratio))
   renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 }
 function graphics(v,autoUltra=true) {
  quality=v;renderer.pacificQuality=v;
  adaptive=v!=='Ultra'||autoUltra;
  pace.reset();renderer.pacificPressure=0;
  const shadows=v!=='Light';
  if(renderer.shadowMap.enabled!==shadows){
   renderer.shadowMap.enabled=shadows;
   // A material can otherwise keep sampling the last frozen shadow map.
   scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});
  }
  resolution();
 }
 resolution();addEventListener('resize',resolution);
 const ride=rideCamera(),rig=Motion.chase();
 let lastCamera='';
 let distance=6.24,dmg=0;
 const to=new T.Vector3();
 function draw(s,dt,reset=false,pose=s.p){
  const {time,mode,climate,inside}=s,p=inside?.p||pose;
  if(mode==='garage'){inspectCar(s,dt);return}
  // Resizing clears WebGL's drawing buffer. Adapt before rendering so a
  // change of pixel ratio never presents an empty frame to the player.
  measure(dt);
  if(preview){preview=false;reset=true}
  if(!s.test&&hero.parent!==scene)scene.add(hero);
  const bike=Drive.models[p.type].bike;
  const walking=!!s.parked;
  const short=cam===2&&!s.rear&&!walking;
  const cameraMode=walking?'walk':s.rear?'rear':cam;
  const modeChanged=cameraMode!==lastCamera;lastCamera=cameraMode;
  rig.update(p,dt,reset||modeChanged,short||walking);
  const factor=clamp(rig.speed/61,0,1);
  if(reset){camYaw=p.yaw;orbit=elev=0;dmg=0}
  if(!s.dragging){
   orbit=follow(orbit,0,6,dt);elev=follow(elev,0,6,dt);
  }

  camYaw=walking?follow(camYaw,p.yaw,inside?18:13,dt):rig.yaw;
  const mount=ride(p,dt,reset||walking);
  const yaw=camYaw+orbit+(s.rear?Math.PI:short?0:-mount.slide*.55);
  const tall=cam===1&&!walking;
  const width=Math.min(1,camera.aspect/1.15);
  const fov=(short?71:54)+factor*13+(1-width)*21;
  distance=(walking?3.91:short?bike?-.55:-1.27:tall?8.05:bike?4.4:6.18)+(1-width)*2+factor*.68+(short?0:mount.surge*.145);
  const lift=(walking?2.02:short?1.19:tall?3.72:bike?1.86:2.17)+elev*(short?.15:1)+factor*.31;
  const slosh=mount.surge*(short?.035:.018);
  dmg=Math.max(p.impact>4?clamp(p.impact*.007,0,.19):0,dmg-dt*.52);
  const dist=rig.clearance(inside||s.test?null:w,p,yaw,distance,dt);
  const look=s.rear||s.dragging||walking?0:rig.look;
  const shake=dmg*Math.sin(time*72)*.42;
  const pitch=(p.pitch||0)*Math.cos(yaw-p.yaw);
  camera.position.set(p.x+Math.sin(yaw)*dist+shake,lift+p.ground+shake+slosh-Math.sin(pitch)*dist,p.z+Math.cos(yaw)*dist);
  const tilt=(walking?.185:short?.068:tall?.25:.133)+elev*.115+(1-width)*.043;

  camera.rotation.order='YXZ';camera.rotation.set(-tilt+pitch+mount.surge*(short?.023:.009),yaw+look,-mount.bank*.022+shake*.057);
  camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();
  if(s.goal&&!inside){
   to.set(s.goal[0],(s.goal[2]||0)+5.5,s.goal[1]).project(camera);
   s.proj={x:to.x,y:to.y,visible:to.z<1 && to.z>0};
  }
  if(walking&&!walker){
   walker=createWalker();scene.add(walker);
   const shade=new T.Mesh(new T.PlaneGeometry(1.3,1.05),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 q;void main(){gl_FragColor=vec4(.04,.04,.08,.48*(1.-smoothstep(.025,.49,length(q))));}'
   }));
   shade.rotation.x=-Math.PI/2;shade.position.y=.018;walker.add(shade);
  }
  if(walker){
   const parent=inside?.scene||scene;
   if(walker.parent!==parent)parent.add(walker);
   walker.visible=walking;
  }
  if(walking){
   walker.position.set(p.x,p.ground,p.z);
   walker.rotation.y=p.yaw;
   walker.userData.pose(dt,p.v,p.yaw);
  }
  if(inside){
   const {room,layout,people,first}=inside;
   layout.update?.(climate);people(dt,p);
   const sn=Math.sin(yaw),cs=Math.cos(yaw);
   const edge=Math.min((room.width*.5-.33-Math.sign(sn)*p.x)/Math.max(.001,Math.abs(sn)),
                       (room.depth*.5-.33-Math.sign(cs)*p.z)/Math.max(.001,Math.abs(cs)));
   const near=first||edge<1.22;
   const back=near?0:Math.min(3,edge);
   const bob=Math.sin(p.mileage*3.7)*Math.min(1,Math.abs(p.v)*.44)*.025;
   walker.visible=!near;
   camera.position.set(p.x+sn*back,(near?1.63+bob:2.02),p.z+cs*back);
   camera.rotation.set((near?-.052:-.215)-elev*.23,yaw,0,'YXZ');
   camera.fov=(near?72:63)+(1-width)*21;camera.updateProjectionMatrix();
   renderer.render(inside.scene,camera);return;
  }
  const car=s.parked||p;
  const lamps=climate.night>.19||climate.rain>.15||climate.fog>.004;
  for(const [mat,original] of reflect)mat.envMapIntensity=original*(1-.78*climate.night)*(1-.46*climate.cloud);
  hero.userData.damage?.(car.hit||null);
  hero.visible=!short;hero.position.set(car.x,car.ground+.003,car.z);hero.rotation.set(car.pitch||0,car.yaw,0,'YXZ');
  hero.userData.update(dt,car.v,car.steer,!walking&&s.braking,lamps&&!walking,car.lat,car.acc,!walking);
  hero.userData.streetLighting?.(w,s.test?0:climate.night);
  if(s.test){
   if(!straight)straight=buildStraight(renderer,camera);
   straight(s,hero,yaw);
   return;
  }
  lights(s,car);reflections(s);trafficPools(s,quality);
  for(let i=0;i<cars.length;i++){
   const a=cars[i],model=actors[i];
   model.visible=!a.hidden&&(a.x-p.x)**2+(a.z-p.z)**2<225**2;
   if(model.visible){
    model.position.set(a.x,a.ground||0,a.z);
    model.rotation.set(a.pitch||0,a.yaw+(a.skew||0),clamp((a.shove||0)*.012,-.08,.08),'YXZ');
    const blink=((time+(a.id||0)*.163)%.76)<.39;
    model.userData.update(dt,a.v,a.steer||0,a.braking,lamps,blink?(a.hazard>0?2:a.indicator||0):0);
   }
  }
  showGate(mode==='race'?s.goal:null,s.previous);
  skid(p,reset);
  oldTown.visible=p.x<1330&&Math.abs(p.z)<1460;
  horizon(p.x,p.z,yaw,time,climate);
  if(oldTown.visible){
   coast(dt,p.x,p.z,time,climate);
   city(dt,p.x,p.z,time,climate.night,climate.weather,s);
  }
  metro(p,climate,time);
  regional(dt,p.x,p.z,time,climate);
  land(dt,p.x,p.z,time,climate);
  countryPeople(dt,p.x,p.z,time,climate.night,climate.weather,s);
  streetscape(s);
  effects(s,dt,reset);
  if(mainland.visible&&quality==='Ultra')avenues.reflect?.(renderer,scene,camera);
  renderer.render(scene,camera);
 }
 function measure(dt){
  if(pace.step(dt,quality,adaptive)){
   renderer.pacificPressure=pace.pressure;
   resolution();
  }
 }
 return {renderer,measure,finish,draw(s,dt,reset,pose){draw(s,dt,reset,pose);finish()},room,select,graphics,carColors,cycle(){cam=(cam+1)%3;return cam},
  rotate(dx,dy){orbit-=dx*.008;elev=clamp(elev+dy*.007,-.62,2.05)},
  inspect(){return {fps:Math.round(pace.fps),renderWidth:canvas.width,renderHeight:canvas.height,scale:renderer.getPixelRatio(),pressure:pace.pressure,adaptive,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,paintIndex}}};
};
})();
