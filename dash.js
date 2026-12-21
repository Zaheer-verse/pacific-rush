(function(){
'use strict';
const {clamp,races,nearStreet,district,street}=Drive;
const letters={cafe:'C',hotel:'H',showroom:'P',diner:'D',market:'M',gym:'G'};
const PI=Math.PI,turn=2*PI,gold='#ffcc25';
const $=id=>document.getElementById(id);
function label(el,value){
 const text=String(value);
 if(el.textContent!==text)el.textContent=text;
}
function hide(el,value){
 if(el.hidden!==!!value)el.hidden=!!value;
}
const line=(c,color,w,points)=>{
 c.lineWidth=w;c.strokeStyle=color;
 c.beginPath();c.moveTo(...points[0]);for(let j=1;j<points.length;j++)c.lineTo(...points[j]);
 c.stroke();
};
const dot=(c,x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,turn);c.fillStyle=color;c.fill()};
function arrow(c,x,z,angle,size){
 c.save();c.translate(x,z);c.rotate(angle);
 const s=size;
 c.beginPath();c.moveTo(0,-s);c.lineTo(.73*s,.78*s);c.lineTo(0,.47*s);c.lineTo(-.73*s,.78*s);c.closePath();
 c.fillStyle=gold;c.fill();c.strokeStyle='#191c26';c.lineWidth=2;c.lineJoin='round';c.stroke();c.restore();
}
function base(w){
 const tex=document.createElement('canvas');tex.width=1800;tex.height=3400;
 const c=tex.getContext('2d',{alpha:false});c.scale(2,2);c.translate(140,850);
 c.fillStyle='#1d2732';c.fillRect(-140,-850,900,1700);
 c.fillStyle='#205775';c.fillRect(-140,-850,110,1700);
 c.fillStyle='#387b91';c.fillRect(-45,-850,16,1700);
 c.fillStyle='#907f69';c.fillRect(-31,-850,17,1700);
 c.fillStyle='#4a5460';c.fillRect(-80,-108,68,8);dot(c,-65,-104,16,'#505d69');
 c.strokeStyle='#718592';c.lineWidth=1.8;c.stroke();
 for(const {x,z,a,b} of w.blocks) {
  c.fillStyle='#303b46';c.fillRect(x-a,z-b,a*2,b*2);
  c.strokeStyle='#38434d';c.lineWidth=.65;c.strokeRect(x-a,z-b,a*2,b*2);
 }
 for(const width of [19,11]){
  const color=width>11?'#19212b':'#81909e';
  for(const x of w.xs)line(c,color,width,[[x,-628],[x,628]]);
  for(const z of w.zs)line(c,color,width,[[-4,z],[628,z]]);
 }
 line(c,'#acb8bf',12,[[0,-622],[0,622]]);
 line(c,'#acb8bf',12,[[0,0],[624,0]]);
 return tex;
}
function route(p,target){
 const x=nearStreet(p.x),z=nearStreet(p.z),a=nearStreet(target[0]),b=nearStreet(target[1]);
 const vert=Math.abs(p.x-x)<Math.abs(p.z-z),toZ=Math.abs(target[0]-a)<Math.abs(target[1]-b);
 const path=[[p.x,p.z]];
 if(vert){
  if(toZ&&x!==a)path.push([x,z],[a,z]);
  if(!toZ)path.push([x,b]);
 }else{
  if(!toZ&&b!==z)path.push([x,z],[x,b]);
  if(toZ)path.push([a,z]);
 }
 path.push(target);return path;
}
function roads(c,region,x,z,radius){
 const bridges=[];
 c.lineCap='round';
 function segment(a,color){
  c.lineWidth=a.road.half*1.42;c.strokeStyle=color;
  c.beginPath();c.moveTo(a.ax,a.az);c.lineTo(a.bx,a.bz);c.stroke();
 }
 for(const a of region.segments(x,z,radius)){
  if(a.road.kind!=='metro'&&a.ay-region.height(a.ax,a.az)>1.5)bridges.push(a);
  else segment(a,a.road.kind==='highway'?'#a1adb5':'#82909d');
 }
 for(const a of bridges)segment(a,'#cbd9da');
}
// The clipped radar shows at most 199 m in any direction. Keep another
// 120 m around it so turning and zooming don't rerasterize the landscape.
function regionalLayer(region){
 const radius=320,density=1.5;
 let tile,x=Infinity,z=Infinity;
 const loaded=new Set();
 function changed(){
  if(loaded.size!==region.props.size)return true;
  for(const objects of region.props.values())if(!loaded.has(objects))return true;
  return false;
 }
 function rebuild(tx,tz){
  x=Math.round(tx/16)*16;z=Math.round(tz/16)*16;
  if(!tile){
   tile=document.createElement('canvas');
   tile.width=tile.height=2*radius*density;
  }
  const c=tile.getContext('2d');
  c.clearRect(0,0,tile.width,tile.height);
  c.save();c.scale(density,density);c.translate(radius-x,radius-z);
  if(!region.inMetro(x,z,-radius)){
   c.fillStyle='#205775';
   for(let a=Math.max(720,x-radius);a<x+radius;a+=16){
    for(let b=z-radius;b<z+radius;b+=16){
     if(region.height(a,b)<-1.9)c.fillRect(a,b,17,17);
    }
   }
  }
  if(region.inMetro(x,z,radius+16)){
   const {x:cx,z:cz,step,radius:extent}=region.metro;
   const n=extent/step,col=Math.floor((x-cx)/step),row=Math.floor((z-cz)/step);
   c.fillStyle='#243240';c.fillRect(cx-extent-16,cz-extent-16,2*extent+32,2*extent+32);
   c.fillStyle='#425263';
   for(let i=Math.max(-n,col-4);i<=Math.min(n-1,col+4);i++)
    for(let j=Math.max(-n,row-4);j<=Math.min(n-1,row+4);j++)
     c.fillRect(cx+i*step+16,cz+j*step+16,step-32,step-32);
  }
  // Track tile identities, not just the count. A teleport can replace
  // one group of roadside buildings with another of the same size.
  loaded.clear();c.fillStyle='#4b5354';
  for(const objects of region.props.values()){
   loaded.add(objects);
   for(const o of objects){
    if(o.r||Math.abs(o.x-x)>radius+o.a||Math.abs(o.z-z)>radius+o.b)continue;
    c.fillRect(o.x-o.a,o.z-o.b,o.a*2,o.b*2);
   }
  }
  roads(c,region,x,z,radius);
  c.restore();
 }
 return (c,tx,tz)=>{
  if(Math.max(Math.abs(tx-x),Math.abs(tz-z))>104||changed())rebuild(tx,tz);
  c.drawImage(tile,x-radius,z-radius,2*radius,2*radius);
 };
}
function map(w,s,atlas,whole,regionLayer){
 const c=(whole?$('atlas'):$('mini')).getContext('2d'),p=s.p;
 const center=whole?[500,750]:[220,220],angle=whole?0:p.yaw;
 const r=whole?1.02:1.38-Math.min(.37,Math.abs(p.v)*.009);
 const tx=whole?290:p.x,tz=whole?0:p.z;
 c.clearRect(0,0,c.canvas.width,c.canvas.height);c.save();c.translate(...center);
 if(!whole){
  dot(c,0,0,200,'#1018209c');c.clip();c.globalAlpha=.87;
 }
 c.rotate(angle);c.scale(r,r);c.translate(-tx,-tz);
 c.fillStyle='#243834';c.fillRect(tx-490,tz-490,980,980);
 c.fillStyle='#205775';c.fillRect(-1400,-1380,1400,2760);
 c.fillStyle='#1d2732';c.fillRect(0,-850,720,1700);
 if(whole||tx<960&&Math.abs(tz)<1050)c.drawImage(atlas,-140,-850,900,1700);
 c.globalAlpha=1;
 c.lineCap='round';
 if(whole)roads(c,w.region,tx,tz,850);
 else if(tx>380)regionLayer(c,tx,tz);
 if(whole){
  c.textAlign='center';c.font='bold 24px Bahnschrift, sans-serif';c.letterSpacing='2px';
  c.shadowColor='#131924';c.shadowBlur=5;c.fillStyle='#fffd';
  [[178,-453,'NORTH MARINA'],[344,-47,'DOWNTOWN'],[106,161,'SUNSET BEACH'],[487,262,'SIERRA HEIGHTS'],[287,469,'PALM GARDENS']].forEach(([x,z,n])=>c.fillText(n,x,z));
  c.save();c.translate(-124,0);c.rotate(-PI*.5);c.fillStyle='#bad8e8bb';c.letterSpacing='6px';c.fillText('PACIFIC OCEAN',0,0);c.restore();c.shadowBlur=0;
 }
 c.lineJoin=c.lineCap='round';
 if(s.goal){
  let path;
  if(!s.active){
   if(!s.path||s.path.goal!==s.goal||Math.hypot(p.x-s.path.x,p.z-s.path.z)>14){
    const points=w.region.route(p,s.goal,s.goal[2]);
    s.path={goal:s.goal,x:p.x,z:p.z,points};
   }
   path=[[p.x,p.z],...s.path.points.slice(0,whole?150:65)];
  }else path=route(p,s.goal);
  if(s.active)path.push(...s.race.points.slice(s.index+1));
  line(c,'#2a2221c4',12/r,path);line(c,gold,7/r,path);
  dot(c,s.goal[0],s.goal[1],11/r,gold);dot(c,s.goal[0],s.goal[1],5/r,'#191c26');
 }
 if(!whole){
  for(const a of s.cars){
   if(a.hidden||Math.abs(a.x-p.x)+Math.abs(a.z-p.z)>280)continue;
   dot(c,a.x,a.z,5/r,'#1b202b');dot(c,a.x,a.z,3.5/r,'#f1f7fa');
  }
 }
 if(!s.active)races.forEach(({start:[x,z]},i)=>{
  if(!whole){const d2=(p.x-x)**2+(p.z-z)**2;if(d2<26**2||d2>214**2)return}
  c.save();c.translate(x,z);c.rotate(-angle);
  dot(c,0,0,whole?24:12,gold);
  c.fillStyle='#141d27';c.textAlign='center';c.textBaseline='middle';c.font='900 '+(whole?27:15)+'px Bahnschrift, sans-serif';
  c.fillText(i+1,0,2);c.restore();
 });
 if(!s.active)for(const door of w.entries||[]){
  if(!whole&&(p.x-door.x)**2+(p.z-door.z)**2>214**2)continue;
  c.save();c.translate(door.x,door.z);c.rotate(-angle);
  const size=whole?17:9;
  dot(c,0,0,size+2,'#06232c');dot(c,0,0,size,'#84eddb');
  c.fillStyle='#0b1c24';c.textAlign='center';c.textBaseline='middle';c.font='bold '+(whole?23:13)+'px sans-serif';
  c.fillText(letters[door.kind],0,1);c.restore();
 }
 if(s.parked){
  const {x,z,yaw}=s.parked;
  c.save();c.translate(x,z);c.rotate(-yaw);c.scale(1/r,1/r);
  c.fillStyle='#111722';c.fillRect(-12,-20,24,40);
  c.fillStyle='#64f3ff';c.fillRect(-9,-17,18,34);
  c.fillStyle='#145770';c.fillRect(-7,-10,14,5);c.fillRect(-7,8,14,4);
  c.restore();
 }
 arrow(c,p.x,p.z,-p.yaw,(whole?23:26)/r);c.restore();
 if(!whole){
  c.save();c.translate(...center);
  c.beginPath();c.arc(0,0,201,0,turn);c.strokeStyle='#f3f7facc';c.lineWidth=3.7;c.stroke();
  c.beginPath();c.arc(0,0,195,0,turn);c.strokeStyle='#0e1928ab';c.lineWidth=6;c.stroke();
  const nx=Math.sin(angle)*191,ny=-Math.cos(angle)*191;
  dot(c,nx,ny,22,'#0f1620');
  c.fillStyle='white';c.textAlign='center';c.font='bold 24px Bahnschrift, sans-serif';c.fillText('N',nx,ny+9);
  c.restore();
 }
}
function dialFace(redline){
 const face=document.createElement('canvas');face.width=552;face.height=464;
 const c=face.getContext('2d');
 const scale=redline>10000?16:redline>8000?10:8;
 const ticks=scale*(scale===16?2.5:5),major=5;
 const red=(redline-720)/(scale*1000);
 const start=.865*PI,range=1.27*PI;
 c.clearRect(0,0,552,464);c.save();c.translate(276,283);
 const gradient=c.createRadialGradient(0,0,50,0,0,269);
 gradient.addColorStop(0,'#1016209c');gradient.addColorStop(.72,'#0e15228a');gradient.addColorStop(1,'#0b122000');
 c.fillStyle=gradient;c.fillRect(-276,-283,552,464);
 const arc=(r,a,b,width,col)=>{
  c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(0,0,r,start+range*a,start+range*b);c.stroke();
 };
 arc(227,0,1,11,'#ffffff4a');
 arc(227,red,1,11,'#ff5b34');
 c.textAlign='center';c.textBaseline='middle';c.font='bold 23px Bahnschrift, sans-serif';
 for(let i=0;i<=ticks;i++){
  const a=start+range*i/ticks,cs=Math.cos(a),sn=Math.sin(a);
  const len=i%major===0?18:8;
  const color=i/ticks>red?'#ff6942':i%major===0?'white':'#ffffffa3';
  line(c,color,i%major===0?4:2,[[cs*211,sn*211],[cs*(211-len),sn*(211-len)]]);
  if(i%major===0){c.fillStyle=color;c.fillText(i*scale/ticks,cs*172,sn*172+2)}
 }
 c.fillStyle='#fff9';c.font='600 16px Bahnschrift, sans-serif';c.fillText('RPM × 1000',0,-121);
 c.restore();
 return (output,rpm)=>{
  output.clearRect(0,0,552,464);output.drawImage(face,0,0);
  output.lineWidth=11;output.strokeStyle=gold;output.beginPath();
  output.arc(276,283,227,start,start+range*clamp(rpm/(scale*1000),0,1));output.stroke();
 };
}
function clock(t){
 const n=Math.floor(t*100);
 return String(Math.floor(n/6000)).padStart(2,'0')+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0');
}
function createDash(w){
 const atlas=base(w),regionLayer=regionalLayer(w.region);
 let time=-1,lastSpeed=-1,lastRpm=-1,lastLimit=0,dial;
 function draw(s,force=false){
  const {p,mode,rpm,gear,goal,proj}=s;
  if(!force&&time>=0&&s.time-time<1/30)return;
  time=s.time;
  const speed=Math.round(Math.abs(p.v)*3.6);
  if(lastSpeed!==speed){
   const n=String(speed);
   $('speed').innerHTML='<span>'+'0'.repeat(Math.max(0,3-n.length))+'</span>'+n;
   lastSpeed=speed;
  }
  label($('gear'),gear<0?'R':gear||'N');
  const limit=Drive.models[p.type].redline||8000;
  if(Math.abs(lastRpm-rpm)>24||limit!==lastLimit||force){
   if(lastLimit!==limit){dial=dialFace(limit);lastLimit=limit}
   dial($('tach').getContext('2d'),rpm);lastRpm=rpm;
  }
  label($('district'),p.x>633?w.region.district(p.x,p.z):district(p.x,p.z));
  label($('street'),p.x>633?p.roadName||'Route 1':street(p.x,p.z));
  const climate=s.climate;
  label($('worldTime'),climate.time());label($('skyNow'),climate.weather);
  const door=s.nearDoor;
  hide($('enter'),!s.inside&&!door);
  if(s.inside||door)label($('enter').querySelector('span'),s.inside?'Leave '+s.inside.room.name:'Enter '+door.name);
  hide($('tips'),s.active||s.driving||s.parked);
  hide($('walking'),!s.parked);
  hide($('parking'),!s.parked);
  if(s.parked){
   const near=Foot.near(p,s.parked);
   label($('parking').querySelector('kbd'),near?'F':'R');
   label($('parking').querySelector('span'),near?(Drive.models[s.parked.type].bike?'Ride bike':'Enter car'):'Return · '+Math.round(Math.hypot(p.x-s.parked.x,p.z-s.parked.z))+' m');
  }
  hide($('challenge'),!!s.test||s.active||!!goal||speed>8||p.x>633);
  label($('eventName'),races[s.quick].name);
  if(!s.inside&&!s.test)map(w,s,atlas,false,regionLayer);
  hide($('timing'),!s.active&&!s.test);
  if(s.test){
   const t=s.test,spec=Drive.models[p.type];
   label($('timer'),clock(t.elapsed));
   label($('checkpoints'),t.finished?'FINISH':(Math.max(0,-p.z)/1000).toFixed(2)+' / 12 KM');
   label($('runName'),spec.name);
   label($('peak'),t.peak.toFixed(spec.top%1?3:1)+' km/h peak');
   label($('split'),'0–100 km/h   ·   '+(t.hundred?t.hundred.toFixed(2)+' s':'—'));
  }else if(s.active){
   label($('timer'),clock(s.elapsed));
   label($('checkpoints'),'CHECKPOINT  '+s.index+' / '+s.race.points.length);
  }
  const tag=$('marker');hide(tag,!goal||!proj||mode==='count'||!$('callout').hidden);
  if(!tag.hidden){
   const d=Math.round(Math.hypot(goal[0]-p.x,goal[1]-p.z));
   const bearing=Math.atan2(goal[0]-p.x,p.z-goal[1])+p.yaw;
   const side=proj.visible?clamp(proj.x,-.83,.83):(Math.sin(bearing)>0?.83:-.83);
   tag.style.left=(50+side*50)+'%';
   tag.style.top=clamp(proj.visible?50-50*proj.y:40,24,55)+'%';
   let hint='';
   if(s.active){
    const next=s.race.points[s.index+1];
    if(!next)hint='FINISH · ';
    else if(d<Math.max(95,Math.abs(p.v)*3.25)){
     const cross=(goal[0]-s.previous[0])*(next[1]-goal[1])-(goal[1]-s.previous[1])*(next[0]-goal[0]);
     if(Math.abs(cross)>1000)hint=cross>0?'RIGHT · ':'LEFT · ';
    }
   }
   label(tag.querySelector('strong'),hint+(d>=1000?(d/1000).toFixed(1)+' KM':d+' M'));
   tag.querySelector('i').style.transform='rotate('+(Math.abs(side)<.83?45:side>0?-45:135)+'deg)';
  }
 }
 return {draw,full:s=>map(w,s,atlas,true)};
}
window.Dash={createDash,clock,letters};
})();
