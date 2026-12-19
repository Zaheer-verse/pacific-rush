(function(){
'use strict';
const {clamp,races,nearStreet,district,street}=Drive;
const letters={cafe:'C',hotel:'H',showroom:'P',diner:'D',market:'M',gym:'G'};
const PI=Math.PI,turn=2*PI,gold='#ffcc25';
const $=id=>document.getElementById(id);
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
function map(w,s,atlas,whole){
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
 c.drawImage(atlas,-140,-850,900,1700);
 c.globalAlpha=1;
 c.lineCap='round';
 if(tx>380||whole){
  if(!whole){
   for(let a=Math.floor((tx-300)/16)*16;a<tx+300;a+=16){
    for(let b=Math.floor((tz-300)/16)*16;b<tz+300;b+=16){
     if(a<720)continue;
     if(w.region.height(a,b)<-1.9){c.fillStyle='#205775';c.fillRect(a,b,17,17)}
    }
   }
   for(const objects of w.region.props.values())for(const o of objects){
    if(o.r||Math.abs(o.x-tx)>265||Math.abs(o.z-tz)>265)continue;
    c.fillStyle='#4b5354';c.fillRect(o.x-o.a,o.z-o.b,o.a*2,o.b*2);
   }
  }
  const sections=w.region.segments(tx,tz,whole?850:280);
  for(const pass of [0,1])for(const a of sections){
   const deck=a.ay-w.region.height(a.ax,a.az)>1.5;
   if(pass!==+deck)continue;
   line(c,deck?'#cbd9da':a.road.kind==='highway'?'#a1adb5':'#82909d',a.road.half*1.42,[[a.ax,a.az],[a.bx,a.bz]]);
  }
 }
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
  if(!whole&&Math.hypot(p.x-x,p.z-z)<26)return;
  c.save();c.translate(x,z);c.rotate(-angle);
  dot(c,0,0,whole?24:12,gold);
  c.fillStyle='#141d27';c.textAlign='center';c.textBaseline='middle';c.font='900 '+(whole?27:15)+'px Bahnschrift, sans-serif';
  c.fillText(i+1,0,2);c.restore();
 });
 if(!s.active)for(const door of w.entries||[]){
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
function dial(c,rpm,redline=8000){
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
 arc(227,0,Math.min(1,rpm/(scale*1000)),11,gold);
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
}
function clock(t){
 const n=Math.floor(t*100);
 return String(Math.floor(n/6000)).padStart(2,'0')+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0');
}
function createDash(w){
 const atlas=base(w);
 let time=-1,lastSpeed=-1,lastRpm=-1;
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
  $('gear').textContent=gear<0?'R':gear||'N';
  if(Math.abs(lastRpm-rpm)>24||force){
   dial($('tach').getContext('2d'),rpm,Drive.models[p.type].redline);lastRpm=rpm;
  }
  $('district').textContent=p.x>633?w.region.district(p.x,p.z):district(p.x,p.z);
  $('street').textContent=p.x>633?p.roadName||'Route 1':street(p.x,p.z);
  const climate=s.climate;
  $('worldTime').textContent=climate.time();$('skyNow').textContent=climate.weather;
  const door=s.nearDoor;
  $('enter').hidden=!s.inside&&!door;
  if(s.inside||door)$('enter').querySelector('span').textContent=s.inside?'Leave '+s.inside.room.name:'Enter '+door.name;
  $('tips').hidden=s.active || s.driving || !!s.parked;
  $('walking').hidden=!s.parked;
  $('parking').hidden=!s.parked;
  if(s.parked){
   const near=Foot.near(p,s.parked);
   $('parking').querySelector('kbd').textContent=near?'F':'R';
   $('parking').querySelector('span').textContent=near?(Drive.models[s.parked.type].bike?'Ride bike':'Enter car'):'Return · '+Math.round(Math.hypot(p.x-s.parked.x,p.z-s.parked.z))+' m';
  }
  $('challenge').hidden=!!s.test||s.active||!!goal||speed>8||p.x>633;
  $('eventName').textContent=races[s.quick].name;
  if(!s.inside&&!s.test)map(w,s,atlas,false);
  $('timing').hidden=!s.active&&!s.test;
  if(s.test){
   const t=s.test,spec=Drive.models[p.type];
   $('timer').textContent=clock(t.elapsed);
   $('checkpoints').textContent=t.finished?'FINISH':(Math.max(0,-p.z)/1000).toFixed(2)+' / 12 KM';
   $('runName').textContent=spec.name;
   $('peak').textContent=t.peak.toFixed(spec.top%1?3:1)+' km/h peak';
   $('split').textContent='0–100 km/h   ·   '+(t.hundred?t.hundred.toFixed(2)+' s':'—');
  }else if(s.active){
   $('timer').textContent=clock(s.elapsed);
   $('checkpoints').textContent='CHECKPOINT  '+s.index+' / '+s.race.points.length;
  }
  const tag=$('marker');tag.hidden=!goal||!proj||mode==='count'||!$('callout').hidden;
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
   tag.querySelector('strong').textContent=hint+(d>=1000?(d/1000).toFixed(1)+' KM':d+' M');
   tag.querySelector('i').style.transform='rotate('+(Math.abs(side)<.83?45:side>0?-45:135)+'deg)';
  }
 }
 return {draw,full:s=>map(w,s,atlas,true)};
}
window.Dash={createDash,clock,letters};
})();
