// Each room has its own small scene. Coordinates are metres, +Z is the way out.
(function(root) {
'use strict';
const T=root.THREE, pi=Math.PI;
const rooms=[
 {id:'cafe',name:'Laguna Coffee',width:16,depth:15,height:4.7},
 {id:'hotel',name:'Solana Hotel',width:24,depth:21,height:7.4},
 {id:'showroom',name:'Pacific Motors',width:21,depth:19,height:5.6},
 {id:'diner',name:'Salt & Lime',width:18,depth:18,height:5.5},
 {id:'market',name:'Palma Market',width:20,depth:21,height:5.5},
 {id:'gym',name:'Vista Fitness',width:22,depth:20,height:6.3}
];

function build(scene,room){
 const cafe=room.id==='cafe',hotel=room.id==='hotel',motors=room.id==='showroom';
 const diner=room.id==='diner',market=room.id==='market',gym=room.id==='gym';
 const X=room.width/2,Z=room.depth/2,H=room.height,walls=[];
 const warm=0xffda94,white=0xfff6de,ink=0x192329,brass=0xc18c46,teak=0x784528;
 const accent=motors?0x75ecff:gym?0xaadfff:market?0xfaffee:warm;
 let seed=6241;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function solid(x,z,a,b){walls.push({x,z,a,b,r:0})}
 function add(mesh,x,y,z,rx=0,ry=0){
  mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0,'YXZ');scene.add(mesh);return mesh;
 }
 // Keep the draw cost of all the little repeated fittings independent of their count.
 const groups=new Map(),dummy=new T.Object3D();
 const shapes={
  box:()=>new T.BoxGeometry(),rod:()=>new T.CylinderGeometry(1,1,1,24),
  shade:()=>new T.CylinderGeometry(.4,1,1,24),
  leaf:()=>new T.SphereGeometry(1,9,7),
  ring:()=>new T.TorusGeometry(1,.019,8,72)
 };
 function part(shape,color,x,y,z,w,h,d,ry=0,rz=0,lit=false,rx=0){
  const key=shape+(lit?'light':'');
  if(!groups.has(key))groups.set(key,{shape,lit,parts:[]});
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
  dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix();
  groups.get(key).parts.push([dummy.matrix.clone(),new T.Color(color)]);
 }
 function box(color,x,y,z,w,h,d,lit=false){part('box',color,x,y,z,w,h,d,0,0,lit)}
 function rod(color,x,y,z,r,h,lit=false){part('rod',color,x,y,z,r,h,r,0,0,lit)}
 function flush(){
  for(const {shape,parts,lit} of groups.values()){
   const mat=lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.59,metalness:.09});
   const group=new T.InstancedMesh(shapes[shape](),mat,parts.length);
   parts.forEach(([m,c],i)=>{group.setMatrixAt(i,m);group.setColorAt(i,c)});
   group.castShadow=group.receiveShadow=!lit;
   scene.add(group);
  }
 }
 function texture(width,height,draw){
  if(!root.document)return null;
  const c=document.createElement('canvas');c.width=width;c.height=height;
  draw(c.getContext('2d'),width,height);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
 }
 function panel(color,x,y,z,w,h,yaw=0,pitch=0,map=null,lit=false){
  const mat=lit?new T.MeshBasicMaterial({color,map}):new T.MeshStandardMaterial({color,map,roughness:.61});
  const m=add(new T.Mesh(new T.PlaneGeometry(w,h),mat),x,y,z,pitch,yaw);
  m.receiveShadow=!lit;return m;
 }
 function print(ctx,text,x,y,size,color,style='bold',family='Arial',max=960){
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=style+' '+size+'px '+family;
  ctx.fillStyle=color;ctx.fillText(text,x,y,max);
 }
 function sign(x,y,z,width,height,title,line,fg='#ffe5ae',bg='#143e39',yaw=0){
  const tex=texture(1024,256,(ctx,w,h)=>{
   ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
   ctx.strokeStyle=fg;ctx.lineWidth=3;ctx.strokeRect(12,12,w-24,h-24);
   print(ctx,title,512,101,113,fg,'bold',motors||gym?'Arial':'Georgia');
   print(ctx,line,512,198,35,fg);
  });
  panel(0xffffff,x,y,z,width,height,yaw,0,tex,true);
 }
 const shadeTex=texture(128,128,ctx=>{
  const g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(8,6,5,.66)');g.addColorStop(.46,'rgba(8,6,5,.37)');g.addColorStop(1,'rgba(8,6,5,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 });
 const shadows=[];
 function shadow(x,z,w,d){shadows.push({x,z,w,d})}
 function contactShadows(footprints=shadows){
  if(!shadeTex)return;
  const mat=new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false});
  const planes=new T.InstancedMesh(new T.PlaneGeometry(),mat,footprints.length);
  footprints.forEach(({x,z,w,d},i)=>{
   dummy.position.set(x,.018,z);dummy.rotation.set(-pi/2,0,0);dummy.scale.set(w,d,1);
   dummy.updateMatrix();planes.setMatrixAt(i,dummy.matrix);
  });
  scene.add(planes);
 }
 function surface(ctx,w,h){
  // Encaustic tiles, speckled terrazzo and recycled rubber respectively.
  if(diner||market||gym){
   ctx.fillStyle=diner?'#975637':market?'#aeada3':'#10151a';ctx.fillRect(0,0,w,h);
   const step=diner?64:128;
   for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
    const k=rand()*4;
    ctx.fillStyle=diner?'hsl(22 48% '+(51+k)+'%)':market?'hsl(45 11% '+(77+k)+'%)':'hsl(213 13% '+(16+k)+'%)';
    ctx.fillRect(x,y,step-1,step-1);
    if(diner){
     ctx.fillStyle='#f4d6aa';
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+12,y);ctx.lineTo(x,y+12);
     ctx.moveTo(x+64,y+64);ctx.lineTo(x+52,y+64);ctx.lineTo(x+64,y+52);
     ctx.moveTo(x+64,y);ctx.lineTo(x+64,y+12);ctx.lineTo(x+52,y);
     ctx.moveTo(x,y+64);ctx.lineTo(x,y+52);ctx.lineTo(x+12,y+64);ctx.fill();
    }
   }
   for(let k=0;k<40000;k++){
    ctx.fillStyle=k%2?'#ffffff23':gym&&k%11===0?'#ff773466':'#13141922';
    ctx.fillRect(rand()*w,rand()*h,1+rand()*2,1+rand()*1.5);
   }
   return;
  }
  ctx.fillStyle=cafe?'#5c371e':hotel?'#b3a89b':'#383f45';ctx.fillRect(0,0,w,h);
  const tw=cafe?256:128,th=cafe?32:128;
  for(let j=0;j<h;j+=th)for(let i=-(j/th%2)*tw/2;i<w;i+=tw){
   const k=rand()*10;
   ctx.fillStyle=cafe?'hsl(30 46% '+(42+k)+'%)':hotel?'hsl(38 25% '+(70+k)+'%)':'hsl(204 8% '+(27+k*.55)+'%)';
   ctx.fillRect(i,j,tw-1,th-1);
   for(let m=0;m<(cafe?25:9);m++){
    const x=i+rand()*tw,y=j+rand()*th;
    ctx.strokeStyle=cafe?'rgba(61,31,16,.18)':'rgba(255,255,255,.10)';
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.bezierCurveTo(x-25,y+1,x-55,y+(hotel?18:1),x-110*rand(),y+(hotel?40:2));
    ctx.stroke();
   }
  }
  for(let i=0;i<35000;i++){
   ctx.fillStyle=i%2?'#ffffff12':'#00000012';ctx.fillRect(rand()*w,rand()*h,2,1);
  }
 }
 // Two matching views on one texture. The glass blends between them as
 // the sun sets, keeping lamps and occupied windows bright after dark.
 const city=gym||market||diner;
 const vista=texture(2048,768,(ctx,w)=>{
  function draw(night){
   let n=5913+rooms.findIndex(r=>r.id===room.id)*937;
   const roll=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
   const color=(a,b)=>night?b:a;
   function gradient(y,end,a,b){
    const g=ctx.createLinearGradient(0,y,0,end);
    g.addColorStop(0,a);g.addColorStop(1,b);return g;
   }
   function rect(x,y,width,height,paint){
    ctx.fillStyle=paint;ctx.fillRect(x,y,width,height);
   }
   function lamp(x,y,r){
    if(!night)return;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#fff7d8');g.addColorStop(.15,'#ffc98097');g.addColorStop(1,'#ff8a3200');
    rect(x-r,y-r,r*2,r*2,g);
   }
   rect(0,0,w,512,gradient(0,243,color('#64a9d7','#08162f'),color('#ffedd3','#584e6e')));
   for(let k=0;k<2;k++){
    ctx.fillStyle=k?color('#7699ab','#182636'):color('#aec6ce','#374260');
    ctx.beginPath();ctx.moveTo(0,250);
    for(let i=0;i<=w;i+=16)ctx.lineTo(i,183+24*k+26*Math.sin(i/176+k)+10*Math.sin(i/41)+17*roll());
    ctx.lineTo(w,250);ctx.fill();
   }
   if(city){
    // Hazy distant towers and a closer, sunlit row of street frontages.
    for(let x=0;x<w;){
     const width=55+roll()*97,y=32+roll()*166;
     rect(x,y,width,273-y,color('#8faabb','#172536'));
     rect(x+width*.73,y,width*.27,273-y,color('#73909f','#13202c'));
     for(let a=x+6;a<x+width-10;a+=13)for(let b=y+9;b<245;b+=14){
      const lit=roll()>.79;
      rect(a,b,7,6,color('#adc6cf',lit?'#ffcd87':'#273a52'));
     }
     x+=width+25*roll();
    }
    const palette=market?['#c4937a','#ecd7b1','#baa390']:gym?['#758b9d','#bcc6c6','#a69d97']:['#e3a27d','#f1dec8','#8db6ad'];
    for(let x=-30;x<w;){
     const wide=179+roll()*110,top=(gym?3:68)+roll()*98;
     const face=palette[Math.floor(roll()*3)];
     rect(x,top,wide,320-top,gradient(top,311,color(face,'#263953'),color('#76797e','#112234')));
     rect(x,top,wide,6,color('#e0d8c8','#36465e'));
     rect(x+wide-28,top,28,320-top,'#172c4a46');
     for(let j=top+19;j<208;j+=51)for(let i=x+12;i<x+wide-42;i+=42){
      const lit=roll()>.53;
      rect(i-3,j-3,35,33,color('#647379','#15202c'));
      rect(i,j,29,28,gradient(j,j+28,color('#537792',lit?'#ffdc9c':'#1c2d40'),color('#b1c5c9',lit?'#c87c45':'#33445f')));
      rect(i+14,j,2,28,color('#868884','#394051'));
      rect(i-5,j+29,39,3,color('#eddcc9','#182433'));
     }
     rect(x,248,wide,73,color('#405669','#121c27'));
     for(let i=x+9;i<x+wide-37;i+=35){
      rect(i,255,32,53,gradient(250,315,color('#a3b4b1','#ffce8c'),color('#526e7e','#685749')));
      rect(i,270,32,4,'#2535507f');
     }
     rect(x,238,wide,16,market?'#315e48':gym?'#324f66':'#a6543a');
     rect(x,254,wide,2,color('#f6e6c9','#fff1af'));
     x+=wide+14;
    }
   }else{
    rect(0,237,w,100,gradient(237,339,color('#4194a6','#0c263d'),color('#81e0d2','#275570')));
    for(let i=0;i<340;i++)rect(w*roll(),238+roll()*90,roll()*45,1+roll(),color('#ffffff87','#83c2e85c'));
    for(let i=0;i<8;i++){
     const x=roll()*w,y=251+roll()*37;
     rect(x-20,y,42,5,'#425466');rect(x,y-53,2,53,'#607486');
     ctx.fillStyle=color('#fffbeb','#99afbb');ctx.beginPath();
     ctx.moveTo(x+3,y-51);ctx.lineTo(x+25,y-3);ctx.lineTo(x+3,y-3);ctx.fill();
     lamp(x,y,13);
    }
   }
   rect(0,318,w,194,gradient(318,512,color('#dbc9b2','#26303c'),color('#9d9a92','#343f50')));
   rect(0,351,w,84,gradient(351,434,color('#606971','#142033'),color('#858687','#344355')));
   for(let x=0;x<w;x+=128)rect(x,389,66,3,color('#eee7d8','#7d8a99'));
   rect(0,435,w,6,color('#fff3d0','#515b65'));
   for(let i=0;i<w;i+=145)rect(i,441,2,71,'#293d4f33');
   for(let i=-1;i<8;i++){
    const x=i*300+roll()*110,y=61+roll()*110;
    ctx.strokeStyle=color('#655442','#142432');ctx.lineWidth=16;
    ctx.beginPath();ctx.moveTo(x+37,347);ctx.quadraticCurveTo(x+33,240,x,y);ctx.stroke();
    for(let j=0;j<26;j++){
     ctx.fillStyle=color(['#336c59','#415d43','#739756'][j%3],['#142d3e','#0f2431','#243f4a'][j%3]);
     const dx=280*(roll()-.5),dy=164*(roll()-.27);
     ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+.8*dx,y-75,x+dx,y+dy);
     ctx.quadraticCurveTo(x+.65*dx,y-34,x,y);ctx.fill();
    }
    const px=x+151;
    rect(px,152,7,194,color('#505961','#121d29'));
    rect(px-39,152,46,7,'#374559');rect(px-40,158,34,5,color('#e8e3da','#fffdd7'));
    lamp(px-25,162,75);lamp(px-25,346,42);
   }
  }
  for(let i=0;i<2;i++){
   ctx.save();ctx.translate(0,i*384);ctx.scale(1,.75);ctx.beginPath();ctx.rect(0,0,w,512);ctx.clip();
   draw(i===1);ctx.restore();
  }
 });
 // Window rain lives on a second plane so the panorama stays fixed as drops slide.
 const streaks=texture(512,512,ctx=>{
  for(let i=0;i<350;i++){
   const x=rand()*512,y=rand()*512;
   ctx.strokeStyle='rgba(214,238,255,'+(.1+rand()*.5)+')';
   ctx.lineWidth=.65+rand()*.67;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2,y+rand()*18);ctx.stroke();
  }
 });
 if(streaks){streaks.wrapS=streaks.wrapT=T.RepeatWrapping;streaks.repeat.set(4,1)}
 const tint=new T.Color(),nightMix={value:0},drops=[];
 function glazing(x,y,z,w,h,yaw){
  const material=new T.ShaderMaterial({
   uniforms:{vista:{value:vista},tint:{value:tint},dark:nightMix,
    section:{value:new T.Vector2(x===0?.5:x<0?.32:.68,x===0?.135:.58)}},
   vertexShader:`varying vec2 coords;
    uniform vec2 section;
    void main(){
     vec4 eye=transpose(mat4(modelViewMatrix))*vec4(0.,0.,0.,1.);
     vec3 world=(modelMatrix*vec4(position,1.)).xyz;
     vec3 ray=normalize(world-cameraPosition);
     float parallax=dot(ray,modelMatrix[0].xyz)*.026;
     coords=vec2(section.x+(uv.x-.5)*section.y+parallax,.5+(uv.y-.5)*.94+.026*ray.y);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`varying vec2 coords;
    uniform sampler2D vista;
    uniform vec3 tint;
    uniform float dark;
    void main(){
     vec2 p=coords*vec2(1.,.5);
     vec3 sky=texture2D(vista,p+vec2(0.,.5)).rgb;
     vec3 town=texture2D(vista,p).rgb;
     gl_FragColor=vec4(mix(sky,town,dark)*tint,1.);
     #include <colorspace_fragment>
    }`
  });
  add(new T.Mesh(new T.PlaneGeometry(w,h),material),x,y,z,0,yaw);
  if(!streaks)return;
  const film=panel(0xffffff,x+.004*Math.sin(yaw),y,z+.004*Math.cos(yaw),w,h,yaw,0,streaks,true);
  film.material.transparent=true;
  film.material.depthWrite=false;
  film.visible=false;
  drops.push(film);
 }
 scene.background=new T.Color(0xa9d8e2);
 const ambient=new T.HemisphereLight(gym?0xe3f5ff:0xfff9ee,motors||gym?0x99acbe:0xc5ab8a,1.48);
 scene.add(ambient);
 const sun=add(new T.DirectionalLight(0xfff3db,2.15),X,H+3,4);
 sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-X*1.52,right:X*1.52,top:Z*1.5,bottom:-Z*1.5,near:.3,far:55});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.022;sun.shadow.bias=-.00028;
 const lamps=[];
 for(const s of [-1,1])lamps.push(add(new T.PointLight(accent,24,11,2),s*3.3,3.5,-Z*.44));
 const floor=texture(1024,1024,surface);
 if(floor){floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(X/4,Z/4)}
 const ground=panel(0xffffff,0,0,0,2*X,2*Z,0,-pi/2,floor);
 ground.material.roughness=gym?.88:market?.37:diner?.49:.61;
 panel(motors||gym?0x303639:market?0xf1f1e7:0xdcd1bb,0,H,0,2*X,2*Z,0,pi/2);
 const wall=motors?0x263544:hotel?0xeee2cb:gym?0x233041:diner?0xeba577:market?0xd3dcc7:0xdca777;
 // One-sided panels let the chase camera look in when the player is near the exit.
 for(const s of [-1,1]){
  solid(0,s*(Z+.1),X+.2,.1);solid(s*(X+.1),0,.1,Z);
  panel(wall,s*X,H/2,0,2*Z,H,-s*pi/2);
  panel(wall,0,H/2,s*Z,2*X,H,s>0?pi:0);
  glazing(s*(X-.03),2.05,.35,2*Z-2,3.5,-s*pi/2);
  for(let k=-4;k<=4;k++)box(ink,s*(X-.075),2.05,.35+k*(Z-1)/4,.11,3.58,.074);
  for(const y of [.3,3.06,3.8])box(ink,s*(X-.08),y,.35,.11,.09,2*Z-1.94);
  box(accent,s*(X-.38),H-.09,0,.19,.065,2*Z,true);
  for(let z=-Z+2;z<Z;z+=3.5)rod(white,s*X*.55,H-.06,z,.18,.07,true);
 }
 panel(ink,0,1.49,Z-.02,2.86,2.98,pi);
 glazing(0,1.5,Z-.04,2.62,2.79,pi);
 panel(ink,0,1.49,Z-.06,.08,2.98,pi);
 for(const s of [-1,1])panel(brass,s*.14,1.21,Z-.065,.07,.75,pi);
 sign(0,3.33,Z-.04,1.55,.43,'E X I T',city?'STREET':'PROMENADE','#ffffff','#007862',pi);

 function plant(x,z){
  solid(x,z,.34,.34);shadow(x,z,1.65,1.65);
  rod(0xf3dbba,x,.32,z,.34,.64);rod(brass,x,.6,z,.35,.055);rod(0x513422,x,.65,z,.31,.025);
  for(let i=0;i<17;i++){
   const a=2.4*i,b=.13+rand()*.84;
   part('leaf',[0x276950,0x5b914c,0x234537][i%3],x+.35*Math.cos(a),1+rand()*.51,z-.35*Math.sin(a),.092,.74,.135,a,-b);
  }
 }
 function desk(z,w,c){
  solid(0,z,w*.5,.62);shadow(0,z,w*1.49,3.4);
  box(c,0,.56,z,w,1.11,1.12);box(white,0,1.13,z,w+.16,.105,1.24);
  for(let x=-w/2+.08;x<w/2;x+=.16)box(c,x,.57,z+.573,.065,.94,.055);
  for(const y of [.11,1.04])box(accent,0,y,z+.61,w,.026,.032,true);
  for(const x of [-w*.36,w*.36]){
   rod(ink,x,1.33,z,.044,.31);
   box(ink,x,1.55,z,.61,.39,.068);box(brass,x,1.57,z+.04,.089,.067,.01);
  }
 }
 function pendant(x,y,z,r){
  rod(ink,x,(H+y)/2,z,.015,H-y);
  part('shade',brass,x,y,z,r,r*1.05,r);
  part('leaf',warm,x,y-r*.48,z,r*.75,r*.3,r*.75,0,0,true);
 }
 function suspended(x,y,z,w,h,title,line,fg,bg){
  box(ink,x,y,z,w,h,.083);
  for(const s of [-1,1])rod(ink,x+s*w*.38,(y+H)/2,z,.013,H-y);
  sign(x,y,z+.044,w,h,title,line,fg,bg);
 }
 function bottle(x,y,z,color,s=1){
  rod(color,x,y+.117*s,z,.066*s,.23*s);
  part('shade',color,x,y+.259*s,z,.066*s,.056*s,.066*s);
  rod(color,x,y+.32*s,z,.025*s,.087*s);
  rod(white,x,y+.133*s,z,.067*s,.092*s);
  rod(brass,x,y+.369*s,z,.029*s,.034*s);
 }
 function coffeeTable(x,z){
  solid(x,z,.52,.52);shadow(x,z,2.1,2.1);
  rod(ink,x,.05,z,.34,.08);rod(brass,x,.41,z,.063,.77);rod(teak,x,.81,z,.59,.085);
  for(const s of [-1,1]){
   const q=x+.25*s;
   rod(white,q,.866,z,.132,.024);rod(white,q,.93,z,.084,.11);rod(teak,q,.99,z,.071,.006);
   part('ring',white,q+.086,.94,z,.045,.045,.045);
   const seat=z+s*.94;
   solid(x,seat,.33,.33);shadow(x,seat,1.25,1.25);
   box(0x164d45,x,.47,seat,.64,.115,.56);
   box(teak,x,.79,seat+s*.28,.64,.51,.062);
   for(const i of [-1,1])for(const j of [-1,1])box(ink,x+i*.25,.22,seat+j*.2,.05,.44,.05);
  }
 }
 if(cafe){
  desk(-4.06,8,0x1b574c);
  box(0x163e37,0,2.25,-Z+.05,10,4.5,.1);
  for(let i=-10;i<=10;i++)box(teak,i*.73,H-.136,0,.102,.26,2*Z);
  sign(0,3.3,-Z+.12,5.95,1.48,'Laguna Coffee','R O A S T E R S     /     P A C I F I C   B A Y');
  for(const s of [-1,1]){
   plant(s*5.33,-5.4);plant(s*6.85,6.33);
   for(const z of [-1.1,2.25,5.52])coffeeTable(s*5.52,z);
   for(const z of [-.1,4.05])coffeeTable(s*2.58,z);
   for(const z of [-1.1,2.25,5.52])pendant(s*5.52,2.97,z,.36);
   for(const h of [1.19,1.84,2.44]){
    box(teak,s*5.91,h,-Z+.26,2.56,.075,.39);
    for(let i=-3;i<=3;i++){
     const x=s*5.91+i*.33;
     rod(i%2?0xe5bf89:0x486859,x,h+.248,-Z+.29,.129,.39);
     rod(ink,x,h+.455,-Z+.29,.133,.04);
    }
   }
   solid(s*5.91,-Z+.23,1.29,.23);
  }
  for(let i=-2;i<=2;i++)pendant(i*1.5,3.21,-3.45,.32);
  // Espresso machine, grinder, cups, and a brass-framed pastry display.
  box(ink,-1.42,1.53,-4.19,1.53,.67,.66);
  box(0x9bacae,-1.42,1.64,-3.854,1.58,.35,.045);
  for(let i=0;i<7;i++)rod(white,-2+i*.2,1.94,-4.13,.076,.15);
  for(const x of [-.24,.24]){
   rod(ink,x,1.45,-4.33,.165,.5);rod(teak,x,1.85,-4.33,.209,.31);rod(ink,x,2.02,-4.33,.22,.04);
  }
  for(const i of [0,1]){
   for(const j of [-1,1])rod(brass,.71+i*1.61,1.53,-4.06+j*.385,.024,.72);
   const y=1.23+i*.32;
   box(white,1.515,y,-4.06,1.66,.045,.81);
   for(let j=0;j<5;j++)for(const k of [-1,1])part('leaf',i?0xc98a44:0x92432b,.91+j*.303,y+.095,-4.06+k*.171,.131,.086,.118);
  }
  const glass=new T.MeshPhysicalMaterial({color:0xc9f4ff,transparent:true,opacity:.19,roughness:.18,depthWrite:false});
  add(new T.Mesh(new T.BoxGeometry(1.68,.7,.81),glass),1.515,1.54,-4.06);
 }else if(hotel){
  const velvet=0x166058;
  desk(-6.3,9.4,teak);
  box(0x174641,0,H/2,-Z+.04,11,H,.085);
  for(let i=-22;i<=22;i++)box(brass,i*.24,H/2,-Z+.105,.041,H,.04);
  sign(0,3.74,-Z+.14,7.78,2.04,'S O L A N A','H O T E L    &    S P A');
  panel(0x95503d,0,.008,1.8,3.65,15,0,-pi/2);
  for(const s of [-1,1]){
   box(brass,s*1.67,.012,1.8,.045,.006,15);
   for(const z of [-5.46,5.45]){
    const x=s*6;
    solid(x,z,.56,.56);shadow(x,z,2.84,2.84);
    rod(0xe8ccb2,x,H/2,z,.44,H);
    for(const y of [.24,H-.24])rod(brass,x,y,z,.562,.48);
   }
   plant(s*3.94,-4.72);plant(s*9.79,8.32);plant(s*10.85,-6);
   const ex=s*8.3;
   box(teak,ex,1.82,-Z+.09,3.25,3.64,.19);
   for(const i of [-1,1])box(0xbca88e,ex+i*.678,1.57,-Z+.21,1.33,3.14,.06);
   sign(ex,3.41,-Z+.24,1.25,.34,s===1?'02':'01','L I F T');
   solid(ex,-Z+.12,1.65,.12);
   const x=s*7.37;
   panel(0xd3ac84,x,.008,0,6,7,0,-pi/2);
   for(const i of [-1,1]){
    const z=i*2.17;
    solid(x,z,2.08,.61);shadow(x,z,6.4,2.83);
    box(teak,x,.178,z,4.11,.22,1.16);
    for(let j=-1;j<=1;j++){
     box(velvet,x+j*1.28,.42,z,1.25,.31,1.07);
     box(velvet,x+j*1.28,.828,z+i*.421,1.25,.66,.262);
    }
    for(const j of [-1,1]){
     box(velvet,x+j*1.971,.6,z,.214,.71,1.162);
     part('box',0xe2ac66,x+j*1.46,.856,z,.57,.57,.215,0,.3*j);
    }
   }
   solid(x,0,1.35,.6);shadow(x,0,4.4,2.35);
   box(brass,x,.25,0,2.28,.5,1.03);box(white,x,.53,0,2.7,.105,1.2);
   for(let i=0;i<4;i++)part('box',i%2?teak:velvet,x+.68,.611+i*.059,0,.52,.054,.4,.3*i);
   rod(brass,x-.42,.77,0,.191,.39);
   for(let j=0;j<15;j++)part('leaf',j%2?white:0xc65147,x-.42+rand()*.4-.2,1+rand()*.14,rand()*.4-.2,.102,.094,.102);
  }
  // Suspended tiered chandelier over the reception aisle.
  for(let ring=1;ring<=3;ring++){
   const r=.82*ring,y=3.94+ring*.62;
   part('ring',brass,0,y,0,r,r,r,0,0,false,pi/2);
   for(let i=0;i<ring*18;i++){
    const a=2*pi*i/(ring*18),x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(i%6===0)rod(brass,x,(H+y)/2,z,.009,H-y);
    rod(i%3?white:warm,x,y-.23,z,.056,.34+rand()*.36,true);
   }
  }
  add(new T.PointLight(warm,34,12),0,4.5,0);
 }else if(diner){
  const coral=0xbf4931,lagoon=0x1d7576,mint=0x6fb7ac;
  // Open cantina with a tiled bar, hand-lettered menus and bottle shelves.
  const tile=texture(512,384,(g,w,h)=>{
   g.fillStyle='#c2c2ac';g.fillRect(0,0,w,h);
   for(let y=0;y<h;y+=48)for(let x=-48*(y/48%2);x<w;x+=96){
    g.fillStyle='hsl('+(173+rand()*7)+' 58% '+(23+rand()*11)+'%)';
    g.fillRect(x,y,95,47);g.fillStyle='#ffffff36';g.fillRect(x+2,y+2,88,1);
   }
  });
  if(tile){tile.wrapS=T.RepeatWrapping;tile.repeat.set(7,1)}
  solid(0,-5.3,5.35,.63);shadow(0,-5.3,15,3.4);
  box(lagoon,0,.55,-5.3,10.54,1.1,1.12);
  panel(0xffffff,0,.55,-4.732,10.54,1.1,0,0,tile);
  box(teak,0,1.129,-5.3,10.7,.107,1.26);
  box(warm,0,1.064,-4.702,10.49,.033,.03,true);
  box(brass,0,.19,-4.61,10.46,.048,.053);
  box(0x17413e,0,2.73,-Z+.061,10.9,5.45,.12);
  sign(0,3.96,-Z+.134,6.1,1.68,'Salt & Lime','C O A S T A L    K I T C H E N','#fff6c8','#b73e27');
  for(let row=0;row<3;row++){
   const y=.98+row*.64;
   box(teak,0,y,-Z+.34,10.44,.086,.4);
   box(warm,0,y-.05,-Z+.48,10.31,.03,.05,true);
   for(let i=-16;i<=16;i++)bottle(i*.31,y+.045,-Z+.32,[lagoon,0xc66325,0x437443,0xd29e4d][Math.floor(rand()*4)],1+rand()*.27);
  }
  solid(0,-Z+.31,5.24,.3);
  for(let i=-3;i<=3;i++)pendant(i*1.58,3.04,-4.56,.29);
  for(const s of [-1,1]){
   const menu=texture(512,640,(ctx,w,h)=>{
    ctx.fillStyle='#152d2d';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#e1b16d';ctx.lineWidth=7;ctx.strokeRect(12,12,488,616);
    print(ctx,s===1?'House drinks':'Catch of the day',256,104,51,'#ffda98','italic','Georgia',447);
    const lines=s===1?['Mango fizz    6','Citrus tea    4','Salted lime    5','Iced horchata    6']:['Baja tacos    16','Ceviche    18','Sea bass    24','Shrimp bowl    21'];
    lines.forEach((line,i)=>print(ctx,line,256,207+i*96,39,'#fff6db','normal','Georgia'));
   });
   panel(0xffffff,s*7.16,2.59,-Z+.058,2.48,3.1,0,0,menu,true);
   plant(s*7.32,-6.85);plant(s*7.75,7.63);
   for(const j of [0,1,2]){
    const x=s*(.81+1.58*j);
    solid(x,-3.91,.329,.326);shadow(x,-3.91,1.45,1.45);
    rod(ink,x,.06,-3.91,.309,.12);rod(brass,x,.39,-3.91,.063,.69);
    rod(coral,x,.763,-3.91,.32,.13);rod(brass,x,.676,-3.91,.316,.042);
    bottle(x,1.185,-5.33,j%2?lagoon:coral,.83);
   }
   for(const z of [-1.33,2.31,5.95]){
    const x=s*5.64;
    // Padded benches with stitched vertical channels, settings and condiments.
    solid(x,z,1.23,.607);shadow(x,z,4,2.68);
    box(teak,x,.81,z,2.42,.104,1.2);
    pendant(x,2.94,z,.42);
    for(const side of [-1,1]){
     const seat=z+side*1.02;
     solid(x,seat,1.24,.4);shadow(x,seat,3.75,1.86);
     box(teak,x,.251,seat,2.42,.404,.7);
     box(mint,x,.438,seat,2.45,.146,.74);
     box(lagoon,x,.843,seat+side*.32,2.46,.81,.175);
     for(let k=-5;k<=5;k++)box(mint,x+k*.22,.875,seat+side*.22,.206,.725,.099);
     rod(ink,x+.72*side,.399,z,.083,.798);
     for(const dx of [-.56,.56]){
      const px=x+dx,pz=z+side*.336;
      box(0xe7bb7c,px,.867,pz,.783,.009,.474);
      rod(white,px,.882,pz,.182,.026);rod(coral,px,.899,pz,.131,.01);
      for(let i=0;i<3;i++)part('leaf',i%2?0x70a244:0xe19d54,px-.088+i*.082,.932,pz,.047,.043,.087,.28);
      rod(0x8bb8c0,px+.29*side,.965,z+side*.184,.067,.185);
      rod(0xe7af5b,px+.29*side,1.051,z+side*.184,.064,.025);
     }
    }
    bottle(x,.865,z,coral,.89);bottle(x+.17,.865,z,lagoon,.79);
   }
  }
  // Strings of warm bulbs sag between the timber rafters.
  for(const z of [-2.8,.42,3.81,7.25]){
   box(teak,0,H-.13,z,X*2,.258,.21);
   for(let i=-17;i<=17;i++){
    const x=i*.51,y=4.09+.012*x*x;
    part('box',ink,x,y,z,.536,.018,.02,0,.024*x);
    part('leaf',i%2?0xffd487:white,x,y-.084,z,.058,.079,.058,0,0,true);
   }
  }
 }else if(market){
  const green=0x29583f,cedar=0xb27742,rail=0x485057,cream=0xfaf5e6;
  box(green,0,3.95,-Z+.093,X*2,3.1,.18);
  sign(0,3.99,-Z+.193,7.65,1.72,'Palma Market','F A R M    T O    C O A S T','#f6ffcf','#215336');
  const cartons=[0x7cb8d0,0xdf9931,0xfaf5e6,0x5c9448,0x5e7092,0xbb5032,0xe4cb63];
  // Chiller cases with individual doors, handles, shelf pricing and strip lights.
  for(let i=-4;i<=4;i++){
   const x=i*1.92;
   solid(x,-9.93,.95,.56);shadow(x,-9.52,3.96,1.93);
   box(rail,x,1.27,-10.29,1.914,2.54,.4);
   box(0x99bbbe,x,1.302,-10.08,1.86,2.31,.05);
   box(ink,x,.178,-9.9,1.91,.345,.905);
   box(ink,x,2.43,-9.9,1.91,.196,.91);
   for(const side of [-1,1]){
    box(rail,x+side*.91,1.29,-9.9,.073,2.53,.878);
    box(0xe0ffff,x+side*.845,1.35,-9.575,.031,1.98,.024,true);
    box(ink,x+side*.08,1.25,-9.367,.03,.56,.048);
   }
   for(let j=0;j<4;j++){
    const y=.402+j*.48;
    box(cream,x,y,-9.83,1.81,.048,.72);
    for(let n=0;n<6;n++){
     const q=x-.699+n*.277;
     box(cartons[(i+4+j+Math.floor(n/3))%7],q,y+.201,-9.691,.213,.356,.235);
     box(cream,q,y+.248,-9.571,.186,.088,.012);
     box(0xf8d44b,q,y,-9.46,.105,.037,.023);
    }
   }
  }
  const glass=new T.MeshPhysicalMaterial({transparent:true,opacity:.14,depthWrite:false,roughness:.18,color:0x9edfff});
  add(new T.Mesh(new T.PlaneGeometry(17.22,1.97),glass),0,1.353,-9.42);
  for(const s of [-1,1]){
   const x=s*3.68;
   suspended(x,3.45,-.55,3.23,.89,s<0?'Orchard':'Fresh greens','M A R K E T   /   0'+(s<0?1:2),'#fff7dd','#264d34');
   suspended(s*7.64,3.45,-.55,3.18,.89,s<0?'Pantry':'Bakery','M A R K E T   /   0'+(s<0?3:4),'#fff7dd','#264d34');
   for(const z of [-2.2,2.15]){
    // Slatted timber crates, six varieties of fruit and vegetables per island.
    solid(x,z,1.28,1.64);shadow(x,z,4.87,5.33);
    box(cedar,x,.441,z,2.5,.88,3.25);
    for(const side of [-1,1])for(let r=0;r<4;r++){
     box(teak,x,.163+r*.192,z+side*1.62,2.51,.165,.037);
     box(teak,x+1.25*side,.163+r*.192,z,.036,.165,3.27);
    }
    for(let j=-1;j<=1;j++)for(const d of [-1,1]){
     const cx=x+.608*d,cz=z+j*1.04;
     box(0x53422d,cx,.899,cz,1.17,.086,1.02);
     for(const side of [-1,1]){
      box(cedar,cx+.579*side,.96,cz,.04,.21,1.028);
      box(cedar,cx,.96,cz+.49*side,1.14,.21,.045);
     }
     const n=(j+1)*2+(d===1?1:0);
     const colors=s<0?[0xe34f34,0xeabd30,0x99bd38,0xf58727,0xc83937,0xf8ce49]:[0x759937,0x993e58,0x3d7e41,0xaccb67,0xe36028,0x548129];
     for(let row=-1;row<=1;row++)for(let col=-2;col<=2;col++){
      const px=cx+col*.216,pz=cz+row*.281,y=1.04+.082*rand();
      part('leaf',colors[(n+(z>0?1:0))%6],px,y,pz,.11,.119,.135,.5*rand());
      if(col%2===0)part('leaf',0x47703e,px+.025,y+.114,pz,.061,.011,.04,rand()*pi,.42);
     }
    }
    sign(x,.63,z+1.659,1.62,.465,s<0?'Local fruit':'Vegetables',z>0?'2.49    /    LB':'1.99    /    LB','#fff5c9','#223629');
    const shelf=7.64*s;
    solid(shelf,z,1.38,1.37);shadow(shelf,z,4.74,4.28);
    box(cream,shelf,.794,z,2.7,1.57,.081);
    for(const dir of [-1,1])for(let j=0;j<3;j++){
     const y=.198+.475*j,sz=z+dir*.48;
     box(cedar,shelf,y,sz,2.7,.058,.888);
     for(let i=-4;i<=4;i++){
      const q=shelf+.286*i;
      box(cartons[(i+5+j)%7],q,y+.199,sz+dir*.257,.244,.339,.284);
      box(cream,q,y+.231,sz+dir*.401,.199,.109,.012);
     }
     if(j===2)box(cedar,shelf,1.65,z+dir*.23,2.74,.07,.414);
    }
    sign(shelf,1.491,z+.066,1.99,.426,s<0?'Dry goods':'Fresh bread','P A L M A','#fff5db','#6e422e');
   }
   // Twin checkouts face the entrance, with a conveyor, till and paper bags.
   const q=4.86*s;
   solid(q,6.81,1.69,.61);shadow(q,6.81,5.58,2.75);
   box(green,q,.482,6.81,3.25,.94,1.14);
   box(cream,q,.97,6.81,3.38,.101,1.22);box(ink,q+.411*s,1.031,6.81,1.98,.037,.799);
   box(rail,q-1.05*s,1.196,6.81,.084,.333,.084);box(ink,q-1.05*s,1.41,6.81,.625,.399,.093);
   box(0x83b89e,q-1.05*s,1.411,6.868,.557,.325,.014,true);
   sign(q,.62,7.391,1.53,.48,s<0?'CHECKOUT 1':'CHECKOUT 2','O P E N','#ffffff','#28623e');
   box(0xd29e67,q+1.05*s,1.317,6.81,.47,.56,.36);
   for(let i=-1;i<=1;i++)part('leaf',0x639739,q+s*1.05+.108*i,1.62,6.83,.061,.196,.117,0,.28*i);
   plant(s*8.41,8.64);
   for(let i=1;i<=3;i++){
    const v=s*(3*i-1.35);
    box(rail,v,H-.164,0,.26,.231,18.88);
    box(white,v,H-.286,0,.206,.041,18.61,true);
   }
  }
 }else if(gym){
  const aqua=0x43edda,steel=0x76808c,black=0x11161b,rubber=0x2c343c,orange=0xe35a29;
  box(black,0,3.11,-Z+.09,2*X,6.21,.18);
  for(const s of [-1,1])for(let i=0;i<5;i++){
   part('box',i%2?steel:aqua,s*(5.2+i*.804),3.12,-Z+.24,.205,6.34,.051,0,-.34*s,i%2===0);
  }
  sign(0,3.59,-Z+.24,7.84,2.15,'VISTA FITNESS','S T R E N G T H    /    E N D U R A N C E','#92fff1','#11161c');
  // Rubber flooring surrounds a central sprint lane.
  panel(0x266658,0,.006,1.67,3.07,15.4,0,-pi/2);
  for(const s of [-1,1]){
   box(white,s*1.42,.012,1.67,.047,.009,15.39);
   for(let j=-5;j<=9;j++)box(white,s*1.27,.013,j,j%5?.32:.89,.011,.049);
   for(const z of [-7.2,-2.3,2.6,7.5]){
    part('box',aqua,5*s,H-.36,z,8.6,.11,.139,.32*s,0,true);
    box(black,s*6,H-.164,z,9.58,.264,.167);
   }
  }
  function weight(x,y,z,r){
   part('rod',steel,x,y,z,.026,r*4.48,.026,0,pi/2);
   for(const s of [-1,1]){
    part('rod',black,x+s*r*1.6,y,z,r,r*.83,r,0,pi/2);
    part('rod',aqua,x+s*r*1.81,y,z,r*1.013,.021,r*1.013,0,pi/2);
   }
  }
  for(const x of [-3.13,-5.36,-7.59]){
   solid(x,1.4,.57,1.21);shadow(x,1.4,2.55,3.98);
   box(steel,x,.109,1.4,1.14,.207,2.42);box(black,x,.221,1.4,.946,.032,2.38);
   for(const s of [-1,1]){
    part('box',rubber,x+s*.513,.76,2.19,.108,1.22,.135,0,0,false,-.176);
    box(ink,x+s*.513,1.117,1.899,.093,.076,.638);
    box(aqua,x+s*.552,.135,1.405,.016,.026,2.24,true);
   }
   box(black,x,1.295,2.107,1.14,.401,.138);
   sign(x,1.314,2.033,.933,.294,'07 : 45','P A C E    /    K M','#83efda','#141926',pi);
   box(aqua,x,1.289,2.181,.61,.031,.009,true);
  }
  for(const s of [-1,1]){
   const x=5.34*s;
   for(const z of [-7.8,-4.21]){
    // Squat stations with safety bars, stacked plates and upholstered benches.
    solid(x,z,1.84,1.22);shadow(x,z,6.44,4.29);
    for(const side of [-1,1]){
     const a=x+side*1.041;
     box(steel,a,.092,z,.205,.161,2.31);
     box(steel,a,1.352,z-.59,.159,2.68,.155);
     box(rubber,a,.991,z+.053,.134,.115,1.384);
     for(let j=0;j<8;j++)box(black,a,1.081+j*.142,z-.499,.076,.068,.038);
     for(let i=0;i<3;i++)part('rod',[orange,black,aqua][i],x+side*(1.41+i*.105),1.59,z-.413,.334,.089,.334,0,pi/2);
     box(steel,x,.253,z+.178+side*.626,.099,.475,.098);
    }
    box(steel,x,2.59,z-.59,2.09,.115,.142);
    part('rod',steel,x,1.59,z-.413,.048,3.61,.048,0,pi/2);
    box(black,x,.508,z+.178,.566,.125,1.858);
   }
   plant(s*9.51,8.176);
  }
  for(const z of [-.24,5.13]){
   solid(5.74,z,2.33,.48);shadow(5.74,z,6.53,2.34);
   for(let i=-1;i<=1;i++)box(steel,5.74+2.21*i,.65,z,.114,1.29,.942);
   for(let i=0;i<3;i++){
    const y=.234+.419*i;
    box(rubber,5.74,y,z,4.6,.099,.639);
    for(let j=-3;j<=3;j++){
     const r=.11+(2-i)*.012;
     weight(5.74+.61*j,y+r+.054,z,r);
    }
   }
  }
  for(const x of [-3.14,-5.49,-7.84]){
   const z=6.49;
   solid(x,z,.371,.371);shadow(x,z,1.99,1.99);
   rod(steel,x,(H+2.472)/2,z,.029,H-2.472);
   rod(black,x,1.547,z,.367,1.874);
   for(const y of [.624,2.44])rod(aqua,x,y,z,.373,.07,true);
   rod(orange,x,1.94,z,.371,.171);
  }
  suspended(-5.36,3.34,-.74,3.49,.862,'CARDIO','0 1','#aef7ff','#142835');
  suspended(5.41,3.34,-.74,3.49,.862,'WEIGHTS','0 2','#aef7ff','#142835');
 }else{
  // The car paints reflect the studio's strip lighting, plate glass and dark floor.
  const reflections=texture(1024,512,(ctx,w,h)=>{
   const g=ctx.createLinearGradient(0,0,0,h);
   ['#8fa8bc','#27313e','#29323b','#0a121b','#586979','#2c333a'].forEach((c,i)=>g.addColorStop([0,.33,.47,.51,.55,1][i],c));
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   for(let i=0;i<12;i++){
    const x=i*w/12;
    ctx.fillStyle='#ffffff';ctx.fillRect(x,112,79,18);ctx.fillRect(x,81,79,7);
    ctx.fillStyle='#8ffbff';ctx.fillRect(x,146,79,5);
    if(i%6<3){
     ctx.fillStyle='#b5dbef';ctx.fillRect(x,184,80,70);
     ctx.fillStyle='#fffde4';ctx.fillRect(x,225,80,18);
    }else{
     ctx.fillStyle='#dbe8ee';ctx.fillRect(x,168,3,94);
    }
   }
  });
  if(reflections){reflections.mapping=T.EquirectangularReflectionMapping;scene.environment=reflections}
  sign(0,3.34,-Z+.09,8.91,2.05,'PACIFIC MOTORS','P E R F O R M A N C E    /    S T U D I O','#e3fcff','#0e2332');
  desk(-6.81,5.59,0x223441);
  for(const s of [-1,1]){
   const x=s*5.51;
   plant(s*8.85,7.72);plant(s*3.97,-7.6);
   for(const z of [-3.24,3.42]){
    solid(x,z,2.66,2.64);shadow(x,z,8.21,8.21);
    rod(ink,x,.12,z,2.875,.24);rod(0x536471,x,.245,z,2.81,.035);
    for(const y of [.155,H-.11])part('ring',accent,x,y,z,2.845,2.845,2.845,0,0,true,pi/2);
    rod(white,x,H-.08,z,1.15,.078,true);
    const front=z>0,type=front?(s<0?'sport':'gt'):(s<0?'suv':'muscle');
    if(root.createCar){
     const model=root.createCar(front?(s<0?0xf75616:0x29a6d1):(s<0?0xedece3:0xc91839),type);
     add(model,x,.27,z,0,pi-s*(front?.68:1.12));
    }
    const sx=x-s*3.04;
    solid(sx,z+.86,.45,.24);
    box(ink,sx,.647,z+.86,.73,1.29,.39);
    sign(sx,1,z+1.07,.72,.32,type.toUpperCase(),'PACIFIC','#96fcff','#14232d');
   }
   for(let z=-Z+.96;z<Z;z+=1.56)box(0xe1faff,s*2.11,H-.09,z,.11,.08,1.24,true);
   for(let j=-3;j<=3;j++)box([0xfa5623,0x229acc,0xedefee,0x981b26,0x12171a,0xffb120,0x29b998][j+3],s*7.23+j*.638,2,-Z+.08,.55,2.46,.14);
  }
 }
 flush();contactShadows();
 function update({minutes=750,night=0,warm=0,cloud=0,rain=0,flash=0}={}){
  const dim=night+(1-night)*cloud*.45,dusk=warm*(1-cloud)*(1-night);
  const light=1-cloud*(.52-.37*night);
  nightMix.value=night;
  tint.setRGB(light+flash,light*(1-.23*dusk)+flash,light*(1-.44*dusk)+flash);
  if(streaks)streaks.offset.y=minutes*.64;
  for(const film of drops){
   film.visible=rain>.012;
   film.material.opacity=rain*(.69-night*.39);
  }
  sun.intensity=2.15-1.68*dim+flash*2;
  sun.color.setRGB(1,.894-.18*dusk,.71-.21*dusk);
  ambient.intensity=1.48-.24*dim;
  for(const lamp of lamps)lamp.intensity=24+19*dim;
 }
 return {spawn:{x:0,z:Z-1.97,yaw:0},door:{x:0,z:Z-.12},walls,update,contactShadows};
}
root.Interiors={rooms,build};
})(window);
