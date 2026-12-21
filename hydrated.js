// Hydrated Sea | local two-player pursuit, shared scene and split camera passes.
(function(root){
'use strict';
const T=THREE,{clamp,follow}=Drive;
const $=id=>document.getElementById(id);
const ink=['#5ad5ff','#ffb453'];
function world(){
 const blocks=new Map(),outer=[];
 for(let i=-10;i<10;i++)for(let j=-10;j<10;j++){
  blocks.set(i*100+j,makeRegion.cityBlock(i*104+52,j*104+52,i,j));
 }
 for(const side of [-1,1]){
  outer.push({x:side*1051,z:0,a:1,b:1053},{x:0,z:side*1051,a:1053,b:1});
 }
 return {wetness:.14,near(x,z){
  const box=blocks.get(Math.floor(x/104)*100+Math.floor(z/104));
  return Math.max(Math.abs(x),Math.abs(z))>1044||!box?outer:box;
 }};
}
function lightbar(car){
 const bar=new T.Group();car.add(bar);
 const cube=new T.BoxGeometry(),bulbs=[];
 const box=(w,h,d,x,y,c)=>{
  const m=new T.Mesh(cube,new T.MeshBasicMaterial({color:c}));
  m.scale.set(w,h,d);m.position.set(x,y,0);bar.add(m);return m;
 };
 bar.position.set(0,1.36,.1);
 box(1.17,.076,.24,0,.01,0x101626);
 for(const side of [-1,1]){
  const c=side===1?0xff2543:0x0e85ff;
  const lamp=box(.5,.1,.21,side*.322,.082,c);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const pen=canvas.getContext('2d'),g=pen.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#fff');g.addColorStop(.23,'#ffffff6c');g.addColorStop(1,'#ffffff00');
  pen.fillStyle=g;pen.fillRect(0,0,64,64);
  const glow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  glow.position.set(side*.32,.13,.14);glow.scale.set(2.35,1.56,1);bar.add(glow);
  bulbs.push({lamp,glow,c});
 }
 const flash=new T.PointLight(0x008aff,1,6,2);flash.position.set(0,.5,1.7);bar.add(flash);
 return time=>{
  const which=Math.floor(time*4)%2;
  bulbs.forEach(({lamp,glow,c},i)=>{
   const lit=i===which&&time*12%1<.7;
   lamp.material.color.setHex(lit?0xe9faff:c).multiplyScalar(lit?1:.44);
   glow.visible=lit;
   if(i===which){flash.color.setHex(c);flash.intensity=lit?13:0}
  });
 };
}
function radar(c,p,other,cop){
 const ctx=c.getContext('2d');
 ctx.setTransform(1,0,0,1,116,116);
 ctx.clearRect(-116,-116,232,232);
 const dx=other.x-p.x,dz=other.z-p.z,d=Math.hypot(dx,dz);
 const scale=clamp(91/Math.max(1,d),.15,.86);
 ctx.save();ctx.rotate(p.yaw);
 ctx.lineWidth=clamp(17*scale,3,13);
 ctx.strokeStyle='rgba(185,210,222,.42)';
 ctx.beginPath();
 const radius=167/scale;
 for(let i=-1040;i<=1040;i+=104){
  if(Math.abs(i-p.x)<radius){ctx.moveTo((i-p.x)*scale,(-1040-p.z)*scale);ctx.lineTo((i-p.x)*scale,(1040-p.z)*scale)}
  if(Math.abs(i-p.z)<radius){ctx.moveTo((-1040-p.x)*scale,(i-p.z)*scale);ctx.lineTo((1040-p.x)*scale,(i-p.z)*scale)}
 }
 ctx.stroke();
 const f=Math.min(scale,96/Math.max(.1,d));
 ctx.strokeStyle=ink[cop?1:0];ctx.setLineDash([6,6]);ctx.lineWidth=2.5;
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(dx*f,dz*f);ctx.stroke();ctx.setLineDash([]);
 // The remote chevron shows the opponent's heading, even at the rim.
 ctx.translate(dx*f,dz*f);ctx.rotate(-other.yaw);
 ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(10,10);ctx.lineTo(0,6);ctx.lineTo(-10,10);ctx.closePath();
 ctx.fillStyle=ctx.strokeStyle;ctx.fill();ctx.strokeStyle='#121a2b';ctx.lineWidth=3;ctx.stroke();
 ctx.restore();
 ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(13,14);ctx.lineTo(0,9);ctx.lineTo(-13,14);ctx.closePath();
 ctx.lineWidth=4;ctx.strokeStyle='#09121e';ctx.stroke();ctx.fillStyle=ink[cop?0:1];ctx.fill();
}
function create(renderer,quit,sound){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.13,1000);
 const horizon=makeHorizon(scene,renderer,camera);
 const streets=buildMetroStreets(scene),towers=buildMetroBuildings(scene),life=buildMetroLife(scene);
 const map=world(),climate=Weather.create(),cops=createCar(0x1758a5,'sport'),runner=createCar(0xff571c,'sport');
 scene.add(cops,runner);
 const beacon=lightbar(cops);
 const actors=[cops,runner],marks=[makeTyreMarks(scene),makeTyreMarks(scene)];
 const ride=[makeRideCamera(),makeRideCamera()];
 const particles=[makeEffects(scene,camera,null),makeEffects(scene,camera,null)];
 const keys=Motion.controls(),poses=[Motion.poses(),Motion.poses()],rig=[Motion.chase(),Motion.chase()],rpm=[1100,1100];
 let foliage,match,paused=false,brief=false,prev='',clock=0,debt=0,renderNow=true;
 const hud=$('sea'),box=$('seaDialog');
 const sideEls=[0,1].map(i=>{
  const el=$('seaP'+i);
  return {el,role:el.querySelector('b'),score:el.querySelector('small'),speed:el.querySelector('strong'),canvas:el.querySelector('canvas'),range:el.querySelector('em'),target:el.querySelector('.seaTarget'),label:el.querySelector('.seaTarget span')};
 });
 const controls=[['KeyW','KeyS','KeyA','KeyD','KeyZ','KeyX'],['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftRight']];
 const u=[{gas:0},{gas:0}],visual=[null,null];
 const modes=['Auto','Side by side','Stacked'],pad=[null,null];
 let split=0,series=0,previousLeg=0,lastMap=-1,vertical=false;
 try{split=Math.max(0,modes.indexOf(localStorage.getItem('pacific.split')))}catch{}
 function updateLayout(){
  vertical=split===2||split===0&&innerWidth<innerHeight*.85;
  hud.classList.toggle('vertical',vertical);
  $('seaDivider').setAttribute('d',vertical?'M3 12h18':'M12 4v16');
  $('seaDialogLayout').textContent='Split screen  ·  '+modes[split]+'  (L)';
  $('seaLayout').title='Split screen  ·  '+modes[split]+'  (L)';
  renderNow=true;
 }
 function rotateLayout(){
  split=(split+1)%3;
  try{localStorage.setItem('pacific.split',modes[split])}catch{}
  updateLayout();document.activeElement?.blur();
 }
 $('seaLayout').onclick=$('seaDialogLayout').onclick=rotateLayout;
 let canPoll=true;
 function pollPads(){
  if(!canPoll)return;
  let connected;
  try{connected=navigator.getGamepads?.()}catch{canPoll=false;return}
  if(!connected)return;
  // Keep an assigned controller with its driver until it disconnects.
  for(let i=0;i<2;i++)if(pad[i]){
   const current=connected[pad[i].index];
   if(!current&&box.hidden)pause();
   pad[i]=current||null;
  }
  for(const controller of connected){
   if(!controller||controller.mapping!=='standard'||pad.some(p=>p?.index===controller.index))continue;
   const index=pad.indexOf(null);
   if(index!==-1)pad[index]=controller;
  }
  if(!box.hidden)document.querySelectorAll('#seaGuide .padName').forEach((hint,i)=>{
   hint.hidden=!pad[i];
   if(pad[i])setText(hint,'Pad '+(pad[i].index+1)+' · RT / LT · A drift');
  });
 }
 function inputs(){
  for(let i=0;i<2;i++){
   const [w,s,a,d,b,h]=controls[i],p=u[i];
   p.gas=+keys.has(w)-keys.has(s);p.turn=+keys.has(a)-keys.has(d);
   p.brake=keys.has(b)||keys.has(w)&&keys.has(s);p.drift=keys.has(h)&&!p.brake;
   const g=pad[i];
   if(g){
    const x=g.axes[0]||0;
    p.turn=p.turn||-Math.sign(x)*clamp((Math.abs(x)-.09)/.91,0,1);
    p.gas=p.gas||(g.buttons[7]?.value||0)-(g.buttons[6]?.value||0);
    p.brake=p.brake||!!g.buttons[1]?.pressed;
    p.drift=!p.brake&&(p.drift||!!g.buttons[0]?.pressed);
   }
  }
 }
 function quiet(){MotorSound.update(.01,match.players[0],0,1000,0,false)}
 function dialog(title,note,start){
  $('seaTitle').textContent=title;$('seaNote').textContent=note;$('seaGo').textContent=start;
  box.hidden=false;keys.clear();quiet();
 }
 function open(rematch=false){
  if(!rematch)series=0;else series++;
  updateLayout();previousLeg=0;lastMap=-1;
  $('seaResults').hidden=true;$('seaGuide').hidden=false;
  hud.hidden=false;document.body.dataset.sea='true';
  match=Pursuit.create(map,series);climate.minutes=915;climate.step(0);climate.wet=.48;
  prev='';debt=0;paused=false;brief=true;renderNow=true;
  dialog('Hydrated Sea','Police have 60 seconds to tag the thief. Swap roles after each chase. Three rounds, six chases. Most catches wins. Total capture time breaks a tie.','Start match');
 }
 function go(){
  if(match.phase==='over')open(true);
  keys.clear();brief=false;paused=false;debt=0;box.hidden=true;document.activeElement?.blur();
 }
 function pause(){
  if(!box.hidden)return;
  paused=true;dialog('Chase paused','Both screens are paused. Resume when both drivers are ready.','Resume');
 }
 function leave(){
  keys.clear();quiet();hud.hidden=true;document.body.dataset.sea='false';quit();
 }
 function press(e){
  if(e.code==='KeyL'){if(!e.repeat)rotateLayout();return}
  if(!e.repeat){
   if(e.code==='Escape'||e.code==='KeyP'){
    if(paused)go();else if(brief||match.phase==='over')leave();else pause();
   }else if(e.code==='Enter'&&!box.hidden)go();
  }
  if(box.hidden)keys.push(e.code,true,e.timeStamp);
 }
 $('seaGo').onclick=go;$('seaExit').onclick=leave;$('seaPause').onclick=pause;
 function setText(el,value){
  const text=String(value);
  if(el.textContent!==text)el.textContent=text;
 }
 const timer=$('seaClock'),banner=$('seaBanner'),bannerTitle=banner.querySelector('strong'),detail=banner.querySelector('span');
 let oldTime='',oldPhase='',priorDistance=0,closing=0;
 function announce(){
  const m=match,[a,b]=visual,dist=Math.hypot(b.x-a.x,b.z-a.z);
  const leg=(m.round-1)*2+m.leg,swapped=previousLeg!==leg;
  const live=m.phase==='live',count=m.phase==='count';
  const seconds=live?Math.ceil(m.remaining):count?60:0;
  const stamp=live||count?seconds+'s':'—';
  if(swapped||m.phase!==oldPhase){
   previousLeg=leg;oldPhase=m.phase;hud.dataset.phase=m.phase;
   setText($('seaRound'),'ROUND '+m.round+'/3  ·  '+m.leg+'/2');
   timer.style.setProperty('--leg',leg);
   sideEls.forEach(({el,role,score},i)=>{
    const cop=i===m.police;
    el.style.setProperty('--team',ink[cop?0:1]);
    el.style.setProperty('--other',ink[cop?1:0]);
    el.style.setProperty('--caught',m.scores[i]);
    setText(role,cop?'POLICE':'THIEF');
    setText(score,m.scores[i]+' / 3');
   });
   lastMap=-1;priorDistance=dist;closing=0;
  }
  if(oldTime!==stamp){
   oldTime=stamp;setText($('seaTime'),stamp);
   timer.classList.toggle('urgent',live&&seconds<=10);
   timer.style.setProperty('--time',seconds/60*100+'%');
  }
  const hide=!box.hidden||live;
  if(banner.hidden!==hide)banner.hidden=hide;
  if(!hide){
   setText(bannerTitle,count?Math.ceil(m.remaining):m.caught?'P'+(m.police+1)+' caught the thief':'P'+(2-m.police)+' escaped');
   const next=leg===6?'Final scores next':'P'+(2-m.police)+' is police next';
   setText(detail,count?'P'+(m.police+1)+' pursues P'+(2-m.police):
    (m.caught?m.elapsed.toFixed(2)+' s':'Time up')+'  ·  '+next);
  }
  const refresh=lastMap<0||clock-lastMap>=1/30-.0001;
  if(refresh){
   if(lastMap>=0)closing=follow(closing,(priorDistance-dist)/Math.max(.008,clock-lastMap),8,clock-lastMap);
   lastMap=clock;priorDistance=dist;
  }
  for(let i=0;i<2;i++){
   const {speed,range,canvas,target,label}=sideEls[i],p=visual[i],other=visual[1-i],cop=i===m.police;
   setText(speed,Math.round(Math.hypot(p.v,p.side)*3.6));
   if(!refresh)continue;
   setText(range,Math.abs(closing)<1.6?'Steady':closing>0?'Closing':'Gap growing');
   setText(label,(cop?'THIEF':'POLICE')+'  '+Math.round(dist)+' m');
   target.style.setProperty('--bearing',(Math.atan2(other.x-p.x,p.z-other.z)+p.yaw).toFixed(3)+'rad');
   radar(canvas,p,other,cop);
  }
 }
 function results(m){
  $('seaGuide').hidden=true;$('seaResults').hidden=false;
  Array.from($('seaResults').tBodies[0].rows).forEach((row,i)=>{
   m.history[i].forEach((seconds,j)=>setText(row.cells[j+1],seconds===null?'—':seconds.toFixed(2)+'s'));
   setText(row.cells[4],m.scores[i]+' / 3');
  });
  const message=m.winner===-1?'Equal catches and capture times.':
   m.scores[0]===m.scores[1]?'Faster total capture time wins.':'Most catches wins.';
  dialog(m.winner===-1?'Draw':'Player '+(m.winner+1)+' wins',message+'  P1 '+m.times[0].toFixed(2)+'s  ·  P2 '+m.times[1].toFixed(2)+'s','Rematch');
 }
 function frame(dt,quality,measure,finish){
  const m=match;
  pollPads();
  if(!box.hidden&&!renderNow)return;
  renderNow=false;
  if(box.hidden)measure?.(dt);
  if(box.hidden){
   const stamp=performance.now();
   clock+=dt;debt+=dt;
   let first=true;
   while(debt+1e-9>=1/120&&m.phase!=='over'){
    debt-=1/120;
    if(keys.sample(stamp-debt*1000)||first)inputs();
    first=false;
    for(let i=0;i<2;i++)poses[i].save(m.players[i]);
    m.step(1/120,u);
   }
  }
  if(prev!==m.phase){
   if(m.phase==='count'){
    // Both drivers see the same conditions for the two legs of each round.
    climate.minutes=[915,1050,1092][m.round-1];climate.step(0);
    climate.wet=map.wetness=[.14,.04,.42][m.round-1];
    actors.forEach((a,i)=>{a.userData.damage?.(null);marks[i](m.players[i],true)});
   }
   if(m.phase==='live'&&sound())MotorSound.chime('go');
   if(m.phase==='result'&&sound())MotorSound.chime('gate');
   if(m.phase==='over')results(m);
   prev=m.phase;
  }
  const active=m.phase==='live'&&box.hidden;
  for(let i=0;i<2;i++){
   const p=visual[i]=poses[i].read(m.players[i],debt*120,!active),car=actors[i===m.police?0:1];
   car.position.set(p.x,p.ground+.005,p.z);car.rotation.y=p.yaw;
   car.userData.damage?.(p.hit||null);
   car.userData.update(active?dt:0,p.v,p.steer,p.braking,true,p.lat,p.acc,true);
   if(active)marks[i](p,false);
   particles[i]({p,climate},active?dt:0,m.phase==='count');
   const box=Drive.transmission(p.type,p.v,p.braking||p.stop>0?0:u[i].gas);
   rpm[i]=follow(rpm[i],box.rpm,11,dt);
  }
  if(box.hidden){
   const i=Math.abs(m.players[0].v)>Math.abs(m.players[1].v)?0:1;
   const p=m.players[i];
   MotorSound.update(dt,p,active&&!p.braking?u[i].gas:0,rpm[i],Drive.transmission(p.type,p.v,0).gear,sound()&&m.phase!=='result',false,climate);
  }
  if(!foliage&&(quality==='High'||quality==='Ultra'))foliage=buildMetroFoliage(scene,false);
  life(m.players,climate,quality,clock);beacon(clock);
  streets(m.players,climate,quality,clock,renderer.pacificPressure);
  foliage?.(m.players,climate,quality,clock);
  towers(m.players,climate,quality,clock);
  const w=innerWidth,h=innerHeight,portrait=vertical;
  renderer.setScissorTest(true);
  for(let i=0;i<2;i++){
   const p=visual[i],sw=portrait?w:Math.floor(w/2)+i*(w%2),sh=portrait?Math.floor(h/2)+i*(h%2):h;
   const left=portrait?0:i*Math.floor(w/2),bottom=portrait?(1-i)*Math.ceil(h/2):0;
   renderer.setViewport(left,bottom,sw,sh);renderer.setScissor(left,bottom,sw,sh);
   camera.aspect=sw/sh;
   const followCar=rig[i].update(p,active?dt:0,m.phase==='count');
   const speed=clamp(followCar.speed/54,0,1);
   camera.fov=58+speed*8+Math.max(0,1-camera.aspect)*21;
   const mount=ride[i](p,active?dt:0,m.phase==='count');
   const a=followCar.yaw-mount.slide*.49;
   const sn=Math.sin(a),cs=Math.cos(a);
   const distance=followCar.clearance(map,p,a,6.65+speed*.82+mount.surge*.125,dt);
   camera.position.set(p.x+distance*sn,p.ground+2.52+.35*speed,p.z+distance*cs);
   camera.rotation.set(-.155+mount.surge*.009,a+followCar.look,-mount.bank*.016,'YXZ');camera.updateProjectionMatrix();camera.updateMatrixWorld();
   horizon(p.x,p.z,a,clock,climate);scene.fog.density=.0049;
   renderer.render(scene,camera);
  }
  renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);
  finish?.();announce();return box.hidden;
 }
 return {open,frame,pause,press,release:(k,t)=>keys.push(k,false,t),resize:updateLayout,status(){
  const {players,police,phase,round,leg,scores,remaining,times,winner}=match;
  return {players:players.map(({x,z,v,yaw,type,drift,side})=>({x,z,v,yaw,type,drift,side})),police,phase,round,leg,scores,times,remaining,winner,paused,brief,layout:modes[split],stacked:vertical,history:match.history};
 }};
}
root.Hydrated={create,world};
})(window);
