// A closed straight with a separate, dry surface for repeatable speed tests.
(function(root){
'use strict';
const distance=12000;
const rails=[-1,1].map(side=>({x:side*9.2,z:-6500,a:.2,b:6650,r:0}));
rails.push({x:0,z:100,a:10,b:.5,r:0});
const world={near:()=>rails,wetness:0};
function start(state){
 const saved=state.test?.saved||{p:state.p,goal:state.goal,path:state.path,driving:state.driving,climate:state.climate,time:state.time};
 const climate=Weather.create();climate.minutes=945;climate.step(0);
 const p=Drive.spawn(0,0,0,saved.p.type);
 p.testing=true;
 Object.assign(state,{p,climate,goal:null,path:null,braking:false,gear:0,rpm:950,driving:true,
  test:{saved,peak:0,elapsed:0,hundred:0,finished:false}});
}
function leave(state){
 Object.assign(state,state.test.saved,{test:null,gear:0,rpm:950,braking:false});
}
const empty=[];
function step(s,gas,turn,drift,dt,brake=false){
 const t=s.test,p=s.p;
 const before=p.v*3.6;
 if(t.finished){
  s.braking=true;
  // Brake in either direction. Let rolling resistance finish the stop and
  // keep updating the suspension and steering after the wheels stop.
  const brake=Math.abs(p.v)>.15?-Math.sign(p.v):0;
  Drive.tick(p,{gas:brake,turn:0,drift:false},dt,world,empty);
  return false;
 }
 s.braking=brake||gas*p.v<0||drift;
 Drive.tick(p,{gas,turn,drift,brake},dt,world,empty);
 const speed=p.v*3.6;
 if(!t.hundred&&speed>=100&&before<100)t.hundred=t.elapsed+dt*(100-before)/(speed-before);
 if(gas||t.elapsed)t.elapsed+=dt;
 t.peak=Math.max(t.peak,speed);
 t.finished=-p.z>=distance;
 return t.finished;
}
root.SpeedRun={start,leave,step,distance};
})(globalThis);

window.buildStraight=function(renderer,camera){
 'use strict';
 const T=THREE,scene=new T.Scene(),horizon=makeHorizon(scene,renderer,camera);
 let seed=4189;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Aggregate, tyre tracks, fine longitudinal seams and painted markings.
 function ground(road){
  const c=document.createElement('canvas');c.width=1024;c.height=1024;
  const g=c.getContext('2d'),pixels=g.createImageData(1024,1024),a=pixels.data;
  for(let x=0;x<1024;x++){
   const dist=Math.abs(x-512);
   const track=road?10*Math.exp(-(((dist%256-49)/26)**2))+3*rand():0;
   for(let y=0;y<1024;y++){
    const i=(y*1024+x)*4,k=(rand()-.5)*35-track;
    a[i]=(road?78:174)+k;a[i+1]=(road?80:157)+k;a[i+2]=(road?85:116)+k;a[i+3]=255;
   }
  }
  g.putImageData(pixels,0,0);
  if(road){
   for(let i=0;i<330;i++){
    g.fillStyle=rand()<.68?'#14121613':'#ffffff0f';
    g.fillRect(rand()*1024,rand()*1024,1+rand()*4,rand()*78);
   }
   for(const x of [0,1024]){
    g.save();g.translate(x,0);if(x)g.scale(-1,1);
    g.fillStyle='#136480';g.fillRect(0,0,104,1024);
    g.fillStyle='#ffffff';g.fillRect(104,0,10,1024);
    for(let y=0;y<1024;y+=256){
     g.fillStyle='#ed5323';g.fillRect(0,y,44,128);
     g.fillStyle='#f2f4ee';g.fillRect(0,y+128,44,128);g.fillRect(355,y,9,99);
    }
    g.restore();
   }
   g.fillStyle='#1415155a';g.fillRect(0,0,1024,1);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(road?1:62,road?420:200);
  map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const mesh=new T.Mesh(new T.PlaneGeometry(road?18.4:2300,13440),new T.MeshLambertMaterial({map}));
  mesh.rotation.x=-Math.PI/2;mesh.position.set(0,road?0:-.035,-6350);mesh.receiveShadow=true;
  scene.add(mesh);
 }
 ground(false);ground(true);
 // Static objects are batched in short sections to cull the far end of the course.
 const boxGeo=new T.BoxGeometry(),metal=new T.MeshLambertMaterial();
 const obj=new T.Object3D(),tint=new T.Color();
 let boxes=[];
 function block(x,y,z,w,h,d,color,angle=0){boxes.push([x,y,z,w,h,d,color,angle])}
 function flush(geometry=boxGeo,material=metal){
  const batch=new T.InstancedMesh(geometry,material,boxes.length);
  boxes.forEach(([x,y,z,w,h,d,color,angle],i)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.z=angle;
   obj.updateMatrix();batch.setMatrixAt(i,obj.matrix);batch.setColorAt(i,tint.setHex(color));
  });
  batch.castShadow=batch.receiveShadow=true;scene.add(batch);boxes=[];
 }
 function board(label,z,x,y,w,h){
  const c=document.createElement('canvas');c.width=w>5?1024:256;c.height=128;
  const g=c.getContext('2d');
  g.fillStyle='#102637';g.fillRect(0,0,c.width,128);g.fillStyle='#ffbe27';g.fillRect(0,113,c.width,15);
  g.fillStyle='#fcfffe';g.font='italic 900 76px Arial';g.textAlign='center';g.fillText(label,c.width/2,85,c.width-18);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map}));
  sign.position.set(x,y,z+.26);scene.add(sign);
 }
 const crown=new T.IcosahedronGeometry(1,0);
 const scrub=new T.MeshLambertMaterial({flatShading:true});
 for(let i=-1;i<33;i++){
  const z=-i*400;
  for(const side of [-1,1]){
   block(side*9.2,.31,z-200,.4,.62,400,0x969899);
   block(side*9.2,.72,z-200,.28,.2,400,0xd1d5d7);
   for(let j=0;j<40;j++){
    block(side*9.19,1,z-j*10,.17,.47,.19,0x4b5560);
    block(side*9.19,1.23,z-j*10,.18,.13,.2,j%5?0xffde8e:0xff5827);
   }
   // Banks of glazed hangars, workshops and airport approach lights.
   if(i%5===0&&side===-1||i%5===3&&side===1){
    const x=side*31,at=z-71;
    block(x,9,at,6.6,18,6.6,0xbcbfbc);
    block(x,12.5,at,6.8,1.12,6.8,0xdd5323);
    block(x,17,at,10,.64,10,0x737675);
    block(x,19,at,9.3,3.6,9.3,0x214053);
    block(x,21.1,at,10.8,.61,10.8,0xe8e0ca);
    block(x,24,at,.18,6,.18,0x303844);
    block(x,27,at,.28,.35,.28,0xff2c1c);
    for(const j of [-4.5,-2,0,2,4.5]){
     block(x-side*4.69,19,at+j,.13,3.8,.14,0xaaa294);
     block(x+j,19,at+4.69,.13,3.8,.14,0xaaa294);
    }
   }
   if((i+2)%4<2||i===0&&side===1){
    for(let j=0;j<4;j++){
     const sx=side*(38+rand()*46),sz=z-j*75-35,h=6+rand()*7;
     block(sx,h/2,sz,35,h,46,0xc6bfb2);
     block(sx,h,sz,36,.44,47,0x7e8a92);
     block(sx-side*17.55,h*.8,sz,.2,h*.16,42,0x405969);
     block(sx,h*.91,sz,35.2,.43,46.3,j%2?0xdb4a27:0x287c90);
     block(sx,h*.54,sz+23.09,31,h*.15,.25,0x365366);
     for(let t=-14;t<=14;t+=4)block(sx+t,h*.54,sz+23.25,.12,h*.18,.1,0xbcc3c0);
     for(const n of [-1,0,1])block(sx-side*17.58,h*.3,sz+n*12,.22,h*.6,10,0x77818c);
    }
   }
   for(let j=0;j<5;j++){
    const zz=z-j*80;
    block(side*12.5,4.6,zz,.145,9.2,.145,0x515965);
    block(side*11.48,9.2,zz,2.24,.13,.15,0x657585);
    block(side*10.5,9.08,zz,.85,.2,.59,0xdfe9d9);
   }
  }
  flush();
  for(const side of [-1,1]){
   // Uneven groups of low desert brush and sandy shoulders outside the barriers.
   for(let j=0;j<104;j++){
    const x=side*(14+rand()**2*166),at=z-400*rand(),r=.35+rand()**1.5*1.55;
    block(x,.1*r,at,r,.84*r,r*.8,rand()<.5?0x777645:0x969053,rand()-.5);
    block(x+.58*r,.17*r,at+.22*r,.66*r,.48*r,.7*r,0x828146,rand()-.5);
    block(x-.49*r,.2*r,at+.29*r,.59*r,.45*r,.66*r,0xa09959);
   }
   for(let j=0;j<16;j++){
    block(side*(195+rand()*236),-6,z-400*rand(),33+rand()*53,12+rand()*21,56+rand()*52,rand()<.52?0xb09367:0xa99070);
   }
  }
  flush(crown,scrub);
 }
 for(let k=0;k<=12;k++){
  const z=k?-1000*k:-24;
  block(0,6.94,z,21,1.95,.5,0x233140);
  for(const x of [-10,10])block(x,3.1,z,.52,6.2,.54,0x34404a);
  board(k===12?'FINISH    /    12 KM':k?'PACIFIC RUSH    /    '+k+' KM':'COSTA DORADA    /    SPEED RUN',z,0,6.94,16.6,1.95);
  if(k<12){
   block(-10.6,1.54,z-500,.15,3.08,.15,0x7b7d83);
   board((k+.5)+' KM',z-500,-10.6,2.6,3,1.5);
  }
  if(k===0||k===12){
   for(let j=-18;j<18;j++)for(let row=0;row<2;row++){
    block(j*.5+.25,.004,(k?z:-4)-row*.5,.5,.008,.5,(j+row)%2?0xffffff:0x141822);
   }
  }
  flush();
 }
 block(0,.55,100,18,1.1,1,0xe85221);flush();
 const rotors=[];
 const tower=new T.CylinderGeometry(.88,2.1,57,10),paint=new T.MeshLambertMaterial({color:0xf5f3e9});
 for(let i=0;i<68;i++){
  const x=(140+rand()*160)*(i%5<2?1:-1),z=-i*193;
  const base=new T.Mesh(tower,paint);
  base.position.set(x,28.5,z);scene.add(base);
  const rotor=new T.Group();rotor.position.set(x,56,z+2);rotor.rotation.y=-.44;scene.add(rotor);rotors.push(rotor);
  for(let j=0;j<3;j++){
   const arm=new T.Mesh(boxGeo,paint);
   const a=j*Math.PI*2/3;
   arm.position.set(-14*Math.sin(a),14*Math.cos(a),0);arm.rotation.z=a;
   arm.scale.set(1.36,28,.51);rotor.add(arm);
  }
 }
 return function(s,hero,yaw){
  if(hero.parent!==scene)scene.add(hero);
  for(let i=0;i<rotors.length;i++)rotors[i].rotation.z=s.time*.76+i;
  horizon(s.p.x,s.p.z,yaw,s.time,s.climate);
  scene.fog.density=.00285;
  renderer.render(scene,camera);
 };
};
