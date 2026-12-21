(function(){
'use strict';
const $=id=>document.getElementById(id);
const {clamp,follow,spawn,nearStreet,races,makeWorld,traffic,moveTraffic,tick,passGate}=Drive;
const {clock,createDash}=Dash;
const colors=['Inferno','Lagoon','Pearl','Crimson','Graphite','Solar','Riviera','Rosso'];
function load(){
 let data={};
 try{data=JSON.parse(localStorage.getItem('pacific.v1'))||{}}catch{}
 const type=Object.hasOwn(Drive.models,data.type)?data.type:'sport';
 const paints={};
 for(const [id,model] of Object.entries(Drive.models)){
  const index=id===type?data.paint:data.paints?.[id];
  paints[id]=Number.isInteger(index)?clamp(index,0,colors.length-1):model.paint??0;
 }
 return {type,paints,paint:paints[type],
  sound:data.sound!==false,adaptive:data.adaptive!==false,quality:['High','Ultra','Auto','Light'].includes(data.quality)?data.quality:'Auto',
  best:races.map((_,i)=>Number.isFinite(data.best?.[i])&&data.best[i]>0?data.best[i]:0)};
}
const prefs=load();
function save(){
 try{localStorage.setItem('pacific.v1',JSON.stringify(prefs))}catch{}
}
function start(){
 const region=makeRegion(),world=makeWorld(region);
 const cityCars=traffic(world),highwayTraffic=makeRoadTraffic(region);
 const cars=cityCars.concat(highwayTraffic.cars);
 const s={
  p:spawn(...races[0].start,prefs.type),time:0,cars,mode:'free',active:false,goal:null,index:0,
  elapsed:0,quick:0,race:null,previous:null,rpm:960,gear:0,braking:false,rear:false,
  driving:false,dragging:false,parked:null,inside:null,nearDoor:null,climate:Weather.create()
 };
 const view=createView($('scene'),world,cars),dash=createDash(world);
 const atlas=createAtlas(region,{
  travel,waypoint,close:back,city:()=>{atlas.hide();mode('map')}
 });
 const audio=window.MotorSound;
 view.select(prefs.type,prefs.paint);
 view.graphics(prefs.quality,prefs.adaptive);
 let chase,playing=false;
 const keys=Motion.controls(),pose=Motion.poses();
 const pads=new Map();
 let running=true,reset=true,returnMode='free',fromMenu=false,last=0,debt=0,notice=0,count=0,showGo=0;
 let padButtons=[],padX=0,padY=0,padBrake=false;
 let turn=0,gas=0,skid=false,brake=false;
 const overlayIds={menu:'menu',help:'helpPanel',map:'mapPanel',garage:'garage',finish:'finish'};
 function clearKeys(){
  keys.clear();pads.clear();
  document.querySelectorAll('.down').forEach(b=>b.classList.remove('down'));
  s.rear=s.dragging=false;turn=gas=0;skid=brake=false;
 }
 function mode(next){
  atlas.hide();
  s.mode=next;document.body.dataset.mode=next;
  running=!overlayIds[next];$('hud').hidden=!running;$('overlay').hidden=running;
  for(const [key,id] of Object.entries(overlayIds))$(id).hidden=key!==next;
  if(!running){
   clearKeys();audio?.update(.02,s.p,0,s.rpm,s.gear,false);
   document.activeElement?.blur();
  }
  const bike=Drive.models[prefs.type].bike;
  document.body.dataset.inside=String(!!s.inside);
  $('tips').children[2].innerHTML='<kbd>F</kbd> '+(bike?'Dismount':'Exit car');
  showClimate();
  $('playSea').hidden=$('chaseNow').hidden=s.active||!!s.test||!!s.parked;
  $('quit').hidden=!s.active;
  $('openGarage').hidden=s.active||!!s.parked;
  $('door').hidden=s.active||!!s.test;
  document.body.dataset.test=String(!!s.test);
  $('runStats').hidden=!s.test;
  $('door').innerHTML=s.inside?'Leave building <kbd>E</kbd>':(s.parked?bike?'Ride bike':'Enter car':bike?'Dismount':'Exit car')+' <kbd>F</kbd>';
  $('camera').hidden=!!s.parked&&!s.inside;
  $('recover').disabled=returnMode==='count';
  $('recover').innerHTML=(s.parked?(bike?'Return to bike':'Return to car'):s.test?'Restart':'Recover')+' <kbd>R</kbd>';
  document.body.dataset.walk=String(!!s.parked);
  $('context').innerHTML='<i></i>'+(s.test?'Speed run':s.active?s.race.name:s.inside?s.inside.room.name:s.parked?'On foot':'Free drive');
  document.querySelector('[data-key="Space"]').textContent=s.parked?'RUN':'HB';
  document.querySelector('[data-key="KeyW"]').textContent=s.parked?'FWD':'GAS';
  document.querySelector('[data-key="KeyS"]').textContent=s.parked?'BACK':'BRK';
  $('note').hidden=true;notice=0;debt=0;
  if(next==='map'){events();dash.full(s)}
  if(next==='garage')garage();
  if(running)dash.draw(s,true);
 }
 function notify(text,duration=1.8){
  $('note').textContent=text;$('note').hidden=false;notice=duration;
 }
 function settings(){
  $('audio').querySelector('use').setAttribute('href',prefs.sound?'#i-sound':'#i-off');
  $('audio').setAttribute('aria-pressed',String(prefs.sound));
  $('mute').querySelector('b').textContent=prefs.sound?'On':'Off';
  $('settings').querySelector('b').textContent=prefs.quality;
  $('ultraResolution').hidden=prefs.quality!=='Ultra';
  $('ultraResolution').querySelector('b').textContent=prefs.adaptive?'Adaptive':'Maximum';
  save();
 }
 function toggleSound(){
  prefs.sound=!prefs.sound;settings();
  if(prefs.sound)audio?.unlock();
  if(running)notify(prefs.sound?'Sound on':'Sound off',1.2);
 }
 function changeGraphics(){
  prefs.quality=({Auto:'High',High:'Ultra',Ultra:'Light',Light:'Auto'})[prefs.quality];
  view.graphics(prefs.quality,prefs.adaptive);settings();view.draw(s,0);
 }
 function showClimate(){
  $('skip').querySelector('b').textContent=s.climate.time();
  $('forecast').querySelector('b').textContent=s.climate.weather;
 }
 function changeClimate(weather){
  if(weather)s.climate.nextWeather();else s.climate.nextTime();
  showClimate();
  if(running)notify(s.climate.time()+'   /   '+s.climate.weather,1.25);
  else view.draw(s,0);
 }
 function closestDoor(){
  return s.parked&&!s.inside&&world.entries.find(d=>Math.hypot(d.x-s.p.x,d.z-s.p.z)<2.75);
 }
 function visit(door){
  if(s.active)return;
  // Leave the selected vehicle at the kerb. The outside pedestrian stays
  // by the door while the indoor camera and player use local room coordinates.
  s.inside=null;s.p=spawn(door.parkX,door.parkZ,0,prefs.type);
  clearSpawn();s.parked=s.p;
  s.p=spawn(door.x,door.z,door.yaw,prefs.type);s.p.ground=.12;s.p.onFoot=true;
  s.path=s.goal=null;s.driving=true;s.braking=false;
  enter();
 }
 function enter(){
  if(s.inside){
   s.inside=null;s.p.yaw+=Math.PI;
  }else{
   const entry=closestDoor();
   if(!entry){notify(s.parked?'Find a marked entrance on the city map':'Visit a building on foot · M for places');return}
   const room=Interiors.rooms.find(q=>q.id===entry.kind);
   const {layout,scene,people}=view.room(room),d=layout.spawn;
   const p=spawn(d.x,d.z,d.yaw,prefs.type);
   p.onFoot=true;s.p.stride=s.p.v=0;
   s.inside={room,scene,layout,people,p,first:true,world:{indoor:true,near:()=>layout.walls}};
  }
  reset=true;clearKeys();s.nearDoor=closestDoor();mode('free');
 }
 function carDoor(force=false){
  if(s.active)return;
  if(s.inside&&!force){enter();return}
  if(s.parked){
   if(!force&&!Foot.near(s.p,s.parked)){notify('Move closer or press R to return');return}
   s.p=s.parked;s.parked=null;s.inside=null;s.nearDoor=null;
   clearSpawn();
  }else{
   if(Math.hypot(s.p.v,s.p.side)>.7){notify('Stop before getting out');return}
   const walker=Foot.exit(s.p,world,cars);
   if(!walker){notify('Find a clear space to park');return}
   s.parked=s.p;
   Object.assign(s.parked,{v:0,side:0,spin:0,impact:0,lat:0,acc:0,slide:0,drift:0,stop:0});
   s.p=walker;
  }
  s.driving=true;reset=true;clearKeys();mode('free');
 }
 function recover(){
  if(s.parked){carDoor(true);return}
  const p=s.p;
  if(p.x>633){
   const road=region.nearest(p.x,p.z,p.ground);
   const yaw=road.heading+(Math.cos(p.yaw-road.heading)<0?Math.PI:0);
   const x=road.x+2.15*Math.cos(yaw),z=road.z-2.15*Math.sin(yaw);
   s.p=spawn(x,z,yaw,prefs.type);s.p.ground=road.h;
   if(x>633)region.settle(s.p,x,z);
   clearSpawn();reset=true;notify('Back on the road');return;
  }
  const x=nearStreet(p.x),z=nearStreet(p.z);
  const ns=Math.abs(p.x-x)<=Math.abs(p.z-z);
  const yaw=ns?(Math.cos(p.yaw)>0?0:Math.PI):(Math.sin(p.yaw)>0?Math.PI/2:-Math.PI/2);
  const px=ns?x+2.25*Math.cos(yaw):clamp(p.x,2,622);
  const pz=ns?clamp(p.z,-622,622):z-2.25*Math.sin(yaw);
  s.p=spawn(px,pz,yaw,prefs.type);
  clearSpawn();reset=true;
  if(s.active)s.elapsed+=3;
  notify(s.active?'Recovered   +3 s':'Back on the road');
 }
 function clearSpawn(){
  for(const a of highwayTraffic.cars){
   if(Math.hypot(a.x-s.p.x,a.z-s.p.z)<20)a.hidden=true;
  }
  for(const a of cityCars){
   if(Math.abs(a.x-s.p.x)<5&&Math.abs(a.z-s.p.z)<6){
    // A driver can be partway through a turn when the player travels.
    // Reset that arc and find a clear mid-block position on the same lane.
    const z=a.axis==='z';
    const lane=(a.index-(z?0:6))*104+(z?-1:1)*a.dir*(a.outer?6.75:2.25);
    for(let i=0;i<(z?12:6);i++){
     const pos=(i-(z?6:0))*104+52,x=z?lane:pos,zz=z?pos:lane;
     if(Math.hypot(s.p.x-x,s.p.z-zz)<230||cityCars.some(b=>b!==a&&Math.abs(b.x-x)<4&&Math.abs(b.z-zz)<10))continue;
     Object.assign(a,{x,z:zz,yaw:z?(a.dir<0?0:Math.PI):-a.dir*Math.PI/2,curve:null,
      steer:0,indicator:0,offset:0,shove:0,twist:0,skew:0,hazard:0,stun:0,committed:false,v:8});
     break;
    }
   }
  }
 }
 function startChase(){
  if(s.active||s.parked||s.test||playing||!['free','menu'].includes(s.mode))return;
  if(!chase)chase=Hydrated.create(view.renderer,()=>{
   playing=false;reset=true;clearKeys();mode('free');last=0;
  },()=>prefs.sound);
  clearKeys();playing=true;running=false;debt=0;
  $('hud').hidden=$('overlay').hidden=true;
  document.activeElement?.blur();chase.open();
 }
 function pause(){
  if(!running)return;
  returnMode=s.mode;fromMenu=false;mode('menu');
 }
 function back(){
  if(s.mode==='finish'){free();return}
  if(s.mode==='menu'){mode(returnMode);return}
  if(s.mode==='garage'){reset=true;mode('free');return}
  mode(fromMenu?'menu':returnMode);
 }
 function speedRun(){
  SpeedRun.start(s);
  reset=true;clearKeys();mode('free');
  notify('Hold the accelerator  ·  12 km straight',3);
 }
 function panel(id){
  if(s.test&&id==='map')return;
  if(s.mode===id){back();return}
  if(!running&&s.mode!=='menu')return;
  if(id==='garage'&&(s.active||s.parked))return;
  if(id==='garage'&&s.test){SpeedRun.leave(s);reset=true;clearKeys()}
  fromMenu=s.mode==='menu';
  if(!fromMenu)returnMode=s.mode;
  mode(id);
 }
 function openAtlas(){
  if(atlas.visible){back();return}
  if(s.mode!=='map')panel('map');
  if(s.mode==='map')atlas.open(s);
 }
 function travel(place){
  if(s.active||!region.places.includes(place))return;
  s.p=spawn(place.x,place.z,place.yaw,prefs.type);
  s.p.ground=place.y;
  if(place.x>633)region.settle(s.p,place.x,place.z);
  s.parked=null;s.inside=null;s.nearDoor=null;s.goal=null;s.path=null;s.braking=false;
  s.gear=0;s.rpm=950;s.driving=place.x>633;
  reset=true;clearKeys();clearSpawn();mode('free');notify(place.name,2);
 }
 function waypoint(x,z,y){
  if(s.active)return;
  const stop=region.nearest(x,z,y);
  if(!stop)return;
  s.goal=[stop.x,stop.z,stop.h];s.path=null;
  mode('free');notify('Waypoint set');
 }
 function garage(){
  const model=Drive.models[prefs.type];
  $('model').textContent=model.name;
  $('model').classList.toggle('long',model.name.length>21);
  const detail=model.top?model.gears.length+'-speed':model.mass.toLocaleString('en-US')+' kg';
  $('specs').textContent=model.label+'  ·  '+detail+'  ·  '+colors[prefs.paint];
  if(model.top){
   const speed=document.createElement('b');
   speed.textContent=model.top+' km/h  ·  '+(model.record?'Record run':'Top speed');
   $('specs').appendChild(speed);
  }
  document.querySelectorAll('[data-car]').forEach(b=>b.classList.toggle('selected',b.dataset.car===prefs.type));
  Array.from($('paints').children).forEach((b,i)=>b.classList.toggle('selected',i===prefs.paint));
 }
 function customize(type,paint){
  if(prefs.type!==type){
   Object.assign(s.p,{type,v:0,side:0,spin:0,steer:0,impact:0,hit:null,lat:0,acc:0,slide:0,drift:0,stop:0});
   s.gear=0;s.rpm=950;s.braking=false;
  }
  prefs.type=type;prefs.paint=paint;prefs.paints[type]=paint;
  view.select(type,paint);garage();save();
 }
 function events(){
  const list=$('events');list.replaceChildren();
  $('places').hidden=s.active;
  $('clear').hidden=!s.goal||s.active;
  $('mapHint').textContent=s.active?s.race.name+' · Checkpoint '+(s.index+1)+' of '+s.race.points.length:'Select a road or turquoise pin to plan a route.';
  if(s.active)return;
  races.forEach((r,i)=>{
   const b=document.createElement('button');b.title='Start '+r.name;
   b.innerHTML='<span class="flag">'+(i+1)+'</span><span>'+r.name+'<small>'+(prefs.best[i]?'Best '+clock(prefs.best[i]):r.points.length+' gates')+' &nbsp; / &nbsp; Gold '+clock(r.gold)+'</small></span><svg><use href="#i-arrow"/></svg>';
   b.onclick=()=>begin(i);list.appendChild(b);
  });
 }
 function navigate(e){
  if(s.active)return;
  const bounds=$('atlas').getBoundingClientRect();
  let x=290+((e.clientX-bounds.left)/bounds.width*1000-500)/1.02;
  let z=((e.clientY-bounds.top)/bounds.height*1500-750)/1.02;
  x=clamp(x,0,624);z=clamp(z,-624,624);
  const door=world.entries.find(d=>Math.hypot(d.x-x,d.z-z)<20);
  if(door){
   if(s.inside)enter();
   waypoint(door.parkX,door.parkZ,0);notify('Route to '+door.name);return;
  }
  if(Math.abs(nearStreet(x)-x)<Math.abs(nearStreet(z)-z))x=nearStreet(x);else z=nearStreet(z);
  waypoint(x,z,0);
 }
 function begin(id){
  const race=races[id];
  Object.assign(s,{race,quick:id,active:true,parked:null,inside:null,nearDoor:null,index:0,elapsed:0,goal:race.points[0],previous:race.start,
   p:spawn(...race.start,prefs.type),rpm:960,gear:0,driving:true});
  reset=true;count=3;showGo=0;clearSpawn();
  mode('count');$('callout').hidden=false;$('callout').textContent='3';
  audio?.update(0,s.p,0,s.rpm,s.gear,prefs.sound);audio?.chime('count');
 }
 function free(){
  s.active=false;s.goal=null;s.race=null;s.index=0;s.elapsed=0;showGo=0;
  $('callout').hidden=true;mode('free');
 }
 function finish(){
  const old=prefs.best[s.quick],seconds=s.elapsed;
  const best=!old||seconds<old;
  if(best){prefs.best[s.quick]=seconds;save()}
  const medal=seconds<=s.race.gold?'GOLD':seconds<=s.race.gold*1.28?'SILVER':'BRONZE';
  $('result').textContent=s.race.name.toUpperCase()+'   /   '+medal;
  $('resultTime').textContent=clock(seconds);
  $('record').textContent=(best?'New personal best':'Personal best  '+clock(old))+'   ·   Gold  '+clock(s.race.gold);
  audio?.chime('finish');mode('finish');
 }
 function checkpoint(){
  if(!s.goal)return;
  if(!s.active){
   if(Math.hypot(s.p.x-s.goal[0],s.p.z-s.goal[1])<12&&Math.abs(s.p.ground-(s.goal[2]||0))<3){
    s.goal=null;notify('Destination reached');audio?.chime('gate');
   }
   return;
  }
  const next=passGate(s.race,s.index,s.p);
  if(next===s.index)return;
  s.index=next;
  if(next>=s.race.points.length){finish();return}
  s.previous=s.goal;s.goal=s.race.points[next];audio?.chime('gate');
  const before=s.race.points[next-2]||s.race.start;
  const a=s.goal[0]-s.previous[0],b=s.goal[1]-s.previous[1];
  const cross=(s.previous[0]-before[0])*b-(s.previous[1]-before[1])*a;
  if(Math.abs(cross)>1000)notify(cross>0?'Turn right':'Turn left',1.15);
 }
 function action(code){
  if(code==='KeyV'){toggleSound();return}
  if(code==='KeyJ'){startChase();return}
  if(code==='Escape'||code==='KeyP'){running?pause():back();return}
  if(code==='KeyM'){panel('map');return}
  if(code==='KeyN'){openAtlas();return}
  if(code==='KeyG'){panel('garage');return}
  if(code==='KeyH'&&s.mode==='garage'){speedRun();return}
  if(s.test){
   if(code==='KeyR'&&running)speedRun();
   if(code!=='KeyC')return;
  }
  if(code==='Enter'&&s.mode==='finish'){begin(s.quick);return}
  if(!running)return;
  switch(code){
   case 'Enter':if(!s.active&&!s.parked)begin(s.quick);break;
   case 'KeyE':enter();break;
   case 'KeyT':changeClimate(false);break;
   case 'KeyY':changeClimate(true);break;
   case 'KeyR':if(s.mode!=='count')recover();break;
   case 'KeyF':carDoor();break;
   case 'KeyC':if(s.inside){s.inside.first=!s.inside.first;reset=true}
    else if(!s.parked)notify(['Chase camera','High camera','Bumper camera'][view.cycle()],1.1);break;
  }
 }
 settings();
 $('playSea').onclick=$('chaseNow').onclick=startChase;
 $('climate').onclick=pause;
 $('skip').onclick=()=>changeClimate(false);
 $('forecast').onclick=()=>changeClimate(true);
 $('enter').onclick=enter;
 $('audio').onclick=toggleSound;
 $('map').onclick=$('cityMap').onclick=$('radar').onclick=()=>panel('map');
 $('explore').onclick=$('countryMap').onclick=$('mapRegion').onclick=openAtlas;
 $('pause').onclick=pause;$('resume').onclick=back;
 $('door').onclick=()=>{back();carDoor()};
 $('parking').onclick=()=>carDoor(true);
 $('camera').onclick=()=>{back();action('KeyC')};
 $('recover').onclick=()=>{back();action('KeyR')};
 $('openGarage').onclick=$('testGarage').onclick=()=>panel('garage');
 $('testRun').onclick=$('testRetry').onclick=speedRun;
 $('help').onclick=()=>panel('help');
 $('ultraResolution').onclick=()=>{
  prefs.adaptive=!prefs.adaptive;view.graphics('Ultra',prefs.adaptive);settings();view.draw(s,0);
 };
 $('mute').onclick=toggleSound;$('settings').onclick=changeGraphics;
 $('atlas').onclick=navigate;
 $('clear').onclick=()=>{s.goal=null;mode('free')};
 $('challenge').onclick=$('again').onclick=()=>begin(s.quick);
 $('quit').onclick=$('leave').onclick=free;
 $('next').onclick=()=>begin((s.quick+1)%races.length);
 document.querySelectorAll('[data-back]').forEach(b=>b.onclick=back);
 for(const [key,value] of Object.entries(Drive.models)){
  const button=document.createElement('button');
  button.textContent=value.short||value.name;button.dataset.car=key;button.title=value.name+' · '+value.label;
  if(value.top){
   const top=document.createElement('span');top.textContent=value.top+' km/h'+(value.record?'  ·  Record':'');
   button.appendChild(top);
  }
  document.querySelector(value.top?'.cars':'.originals').appendChild(button);
 }
 for(const d of world.entries){
  const button=document.createElement('button');
  const badge=document.createElement('i'),label=document.createElement('span'),street=document.createElement('small');
  badge.textContent=Dash.letters[d.kind];label.textContent=d.name;
  street.textContent=Drive.street(d.parkX,d.parkZ);label.appendChild(street);
  button.append(badge,label);button.onclick=()=>visit(d);button.dataset.visit=d.kind;
  $('visits').appendChild(button);
 }
 document.querySelectorAll('[data-car]').forEach(b=>b.onclick=()=>customize(b.dataset.car,prefs.paints[b.dataset.car]));
 view.carColors.forEach((c,i)=>{
  const b=document.createElement('button');b.title=colors[i];b.setAttribute('aria-label',colors[i]);
  b.style.background='#'+c.toString(16).padStart(6,'0');b.onclick=()=>customize(prefs.type,i);
  $('paints').appendChild(b);
 });
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if((e.code==='Enter'||e.code==='Space')&&e.target.matches?.('[data-fullscreen]:focus-visible'))return;
  if(playing){
   if(e.code==='Tab'||e.code==='F11')return;
   if(e.code==='Enter'&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return;
   e.preventDefault();if(prefs.sound)audio?.unlock();
   if(e.code==='KeyV'&&!e.repeat)toggleSound();else chase.press(e);
   return;
  }
  if((e.code==='Enter'||e.code==='Space')&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&!running)return;
  if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(e.code))e.preventDefault();
  if(!e.repeat){if(prefs.sound)audio?.unlock();action(e.code)}
  if(running)keys.push(e.code,true,e.timeStamp);
 });
 addEventListener('keyup',e=>{if(playing)chase.release(e.code,e.timeStamp);else keys.push(e.code,false,e.timeStamp)});
 addEventListener('pointerdown',()=>{if(prefs.sound)audio?.unlock()},{capture:true});
 addEventListener('blur',()=>{if(playing)chase.pause();clearKeys();if(running && (s.driving||s.active))pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(playing)chase.pause();clearKeys();if(running)pause()}last=performance.now()});
 document.querySelectorAll('#touch button').forEach(b=>{
  b.onpointerdown=e=>{
   e.preventDefault();b.setPointerCapture(e.pointerId);pads.set(e.pointerId,b.dataset.key);b.classList.add('down');
  };
  b.onlostpointercapture=e=>{pads.delete(e.pointerId);b.classList.remove('down')};
 });
 const canvas=$('scene');
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);s.dragging=true};
 canvas.onpointermove=e=>{if(s.dragging)view.rotate(e.movementX,e.movementY)};
 canvas.onlostpointercapture=()=>s.dragging=false;
 addEventListener('resize',()=>{if(playing)chase.resize();else if(!running)view.draw(s,0)});
 let padsAvailable=true;
 function gamepad(){
  let pad;
  try{if(padsAvailable)pad=navigator.getGamepads?.()?.[0]}catch{padsAvailable=false}
  if(!pad){padX=padY=0;padBrake=false;return}
  const axis=pad.axes[0]||0;
  padX=-Math.sign(axis)*clamp((Math.abs(axis)-.09)/.91,0,1);
  padY=(pad.buttons[7]?.value||0)-(pad.buttons[6]?.value||0);
  padBrake=pad.buttons[0]?.pressed;
  ['','KeyF','KeyR','KeyC','KeyM','KeyG','','','KeyE','Escape'].forEach((code,i)=>{
   if(code&&pad.buttons[i]?.pressed&&!padButtons[i])action(code);
  });
  padButtons=pad.buttons.map(b=>b.pressed);
 }
 function held(code){
  if(keys.has(code))return true;
  for(const value of pads.values())if(value===code)return true;
  return false;
 }
 function down(code,alternate){return held(code)||!!alternate&&held(alternate)}
 function input(){
  const forward=down('KeyW','ArrowUp'),backward=down('KeyS','ArrowDown');
  brake=!s.parked&&(down('KeyZ')||forward&&backward);
  gas=brake?0:(+forward-backward||padY);
  turn=+down('KeyA','ArrowLeft')-down('KeyD','ArrowRight')||padX;
  skid=!brake&&(down('Space')||padBrake||s.parked&&down('ShiftLeft','ShiftRight'));s.rear=down('KeyB');
  if(gas||turn)s.driving=true;
 }
 const step=1/120;
 function simulate(dt){
  s.time+=dt;
  if(s.test){
   if(SpeedRun.step(s,gas,turn,skid,dt,brake)){
    notify('Finish  ·  Braking automatically',3);audio?.chime('finish');
   }
   if(notice>0&&(notice-=dt)<=0)$('note').hidden=true;
   return;
  }
  s.climate.step(dt);world.wetness=s.climate.wet;
  if(s.mode==='count'){
   const n=Math.ceil(count);count-=dt;
   if(count<=0){
    mode('race');$('callout').textContent='GO';showGo=.72;audio?.chime('go');
   }else if(n!==Math.ceil(count)){
    $('callout').textContent=Math.ceil(count);audio?.chime('count');
   }
  }else{
   if(s.active)s.elapsed+=dt;
   s.braking=brake||gas*s.p.v<-.01||skid||gas<0&&s.p.v>-.1;
   if(s.inside)Foot.walk(s.inside.p,null,[],s.inside.world,dt,{forward:gas,turn,run:skid});
   else if(s.parked)Foot.walk(s.p,s.parked,cars,world,dt,{forward:gas,turn,run:skid});
   else tick(s.p,{gas,turn,drift:skid,brake},dt,world,cars);
   if(!s.inside)checkpoint();
  }
  if(!running)return;
  if(s.p.x<1000&&Math.abs(s.p.z)<1100)moveTraffic(cityCars,world,s.p,dt,s.time,s.parked);
  highwayTraffic.update(dt,s.p,s.parked,s.climate.wet);
  if(showGo>0&&(showGo-=dt)<=0)$('callout').hidden=true;
  if(notice>0&&(notice-=dt)<=0)$('note').hidden=true;
 }
 function frame(now){
  const delta=last?clamp((now-last)/1000,0,.125):0;last=now;
  if(playing){chase.frame(delta,prefs.quality,view.measure,view.finish);requestAnimationFrame(frame);return}
  gamepad();
  if(running){
   const stamp=performance.now();
   debt+=delta;
   let first=true;
   while(debt+1e-9>=step&&running){
    debt-=step;
    if(keys.sample(stamp-debt*1000)||first)input();
    first=false;
    if(!s.parked)pose.save(s.p);
    simulate(step);
   }
   if(!running){requestAnimationFrame(frame);return}
   const throttle=s.test?.finished||s.p.stop>0||s.braking&&(!skid||!turn||s.p.v<4)?0:gas;
   const box=Drive.transmission(s.p.type,s.p.v,throttle);
   s.gear=box.gear;
   let rpm=box.rpm;
   if(s.mode==='count')rpm=950+Math.max(0,gas)*4800;
   s.rpm=follow(s.rpm,rpm,10,delta);
   if(!s.active&&!s.test){
    let nearest=Infinity;
    races.forEach((r,i)=>{let d=Math.hypot(r.start[0]-s.p.x,r.start[1]-s.p.z);
     if(d<nearest){nearest=d;s.quick=i}});
   }
   s.nearDoor=closestDoor();
   const carPose=s.parked?s.p:pose.read(s.p,debt/step,reset);
   view.draw(s,delta,reset,carPose);dash.draw(s,reset);reset=false;
   audio?.update(delta,s.inside?.p||s.p,throttle,s.rpm,s.gear,prefs.sound&&running,!!s.parked,s.climate,!!s.inside);
  }else if(s.mode==='garage')view.draw(s,delta);
  requestAnimationFrame(frame);
 }
 mode('free');
 view.draw(s,0,true);dash.draw(s,true);
 window.rush={ready:true,status:()=>({mode:playing?'hydrated':s.mode,chase:playing?chase.status():null,speed:s.p.v,topSpeed:Drive.models[prefs.type].top,gear:s.gear,rpm:s.rpm,x:s.p.x,z:s.p.z,heading:s.p.yaw,gate:s.index,elapsed:s.elapsed,
   waypoint:s.goal?.slice(),walking:!!s.parked,car:prefs.type,quality:prefs.quality,height:s.p.ground,
   speedRun:s.test?{peak:s.test.peak,elapsed:s.test.elapsed,hundred:s.test.hundred,finished:s.test.finished}:null,
   time:s.climate.time(),weather:s.climate.weather,night:s.climate.night,wet:s.climate.wet,
   interior:s.inside?.room.id||null,indoorX:s.inside?.p.x,indoorZ:s.inside?.p.z,firstPerson:s.inside?.first,
   traffic:cityCars.length,turning:cityCars.filter(a=>a.curve).length,walkersCrossing:world.crossings?.length||0,
   door:s.nearDoor?.kind,impact:s.p.impact,spin:s.p.spin,drift:s.p.drift,slip:s.p.side,regionMap:atlas.visible,street:$('street').textContent,district:$('district').textContent,...view.inspect()})};
 $('loader').hidden=true;
 requestAnimationFrame(frame);
}
requestAnimationFrame(()=>requestAnimationFrame(()=>{
 try{start()}catch(e){
  console.error(e);$('loadText').textContent='Unable to load the city. Check that WebGL is enabled and all game files are together. Reload to retry.';
  document.querySelector('.progress').hidden=true;
 }
}));
})();
