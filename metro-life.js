// Animated local residents on two one-way paths around each city block.
(function(){
'use strict';
const T=THREE, TAU=Math.PI*2;
function person(){
 const pos=[],part=[],tri=[];
 // Eight-sided tailored sections. The fourth component moves a ring forward.
 function shape(bone,side,tone,offset,rings){
  const n=8;
  for(let k=0;k<rings.length;k++){
   const [height,w,d,z=0,extra=0]=rings[k],start=pos.length/3;
   for(let i=0;i<n;i++){
    const a=i*TAU/n;
    pos.push(Math.cos(a)*w+offset+extra,height,Math.sin(a)*d+z);
    part.push(bone,side,tone);
    if(k>0){
     const a=start+i,b=start+(i+1)%n;
     tri.push(a-n,a,b,b,b-n,a-n);
    }
   }
  }
 }
 // A jacket, shirt, waistband and shoulder seam.
 shape(0,0,1,0,[[.775,.13,.09],[.79,.179,.125],[1.03,.15,.109],[1.29,.188,.128,.006],[1.37,.211,.096],[1.41,.152,.081],[1.434,.062,.06],[1.434,0,0]]);
 shape(0,0,2,0,[[.828,.144,.12],[.865,.176,.129],[.891,.163,.121]]);
 shape(0,0,3,0,[[1.39,.063,.06],[1.56,.06,.07,.025]]);
 shape(1,0,3,0,[[1.48,.048,.059,.05],[1.535,.082,.094,.037],[1.655,.092,.105,.033],[1.717,.081,.072,.019]]);
 shape(1,0,4,0,[[1.515,.085,.061,-.02],[1.629,.105,.096,.003],[1.681,.107,.123,.021],[1.739,.082,.092,.018],[1.76,0,0,.018]]);
 shape(1,0,3,0,[[1.55,.016,.021,.119],[1.584,.023,.025,.132],[1.621,.011,.015,.119]]);
 // A compact day pack and contrasting straps on selected residents.
 shape(8,0,5,0,[[.94,0,0,-.11],[1,.153,.079,-.144],[1.26,.137,.097,-.138],[1.366,.1,.077,-.12],[1.38,0,0,-.117]]);
 shape(9,0,4,0,[[1.27,0,0,-.096],[1.35,.098,.059,-.09],[1.59,.102,.079,-.047],[1.67,.102,.078,-.028]]);
 for(const s of [-1,1]){
  shape(2,s,2,.088*s,[[.446,.062,.061],[.682,.077,.089],[.854,.084,.101],[.892,.065,.083]]);
  shape(3,s,2,.088*s,[[.084,.045,.046],[.224,.062,.068,-.019],[.355,.063,.07,-.006],[.477,.062,.065],[.5,.049,.05]]);
  shape(3,s,6,.088*s,[[.009,.054,.122,.059],[.034,.062,.13,.055],[.081,.057,.123,.045],[.101,.051,.066],[.123,.048,.052]]);
  shape(4,s,1,.217*s,[[1.008,.051,.053,0,s*.026],[1.18,.067,.071,0,s*.012],[1.326,.069,.083],[1.378,.046,.051,-.001,-s*.028],[1.388,0,0,0,-s*.036]]);
  shape(5,s,1,.242*s,[[.738,.038,.042,.043],[.943,.057,.056,.002],[1.028,.054,.055],[1.051,.038,.05]]);
  shape(5,s,3,.242*s,[[.621,0,0,.066],[.652,.031,.044,.061],[.717,.038,.047,.06],[.765,.034,.033,.043]]);
  shape(8,s,5,.128*s,[[1.09,.019,.02,.081],[1.318,.019,.019,.106],[1.4,.021,.061,.047]]);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('part',new T.Float32BufferAttribute(part,3));
 geo.setIndex(tri);geo.computeVertexNormals();
 return geo;
}
function clothing(){
 const mat=new T.MeshLambertMaterial();
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 part;attribute vec4 stride;attribute vec3 coat;varying vec3 cloth;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float bone=part.x, side=part.y, tone=part.z;
   float p=stride.x,style=stride.y;
   float wave=cos(p)*side;
   float bend=.07+.76*max(0.,-side*sin(p));
   float swing=.407*wave+.5*bend;
   if(bone==3.){
    float c=cos(bend),s=sin(bend);
    transformed.yz=mat2(c,s,-s,c)*(transformed.yz-vec2(.47,0.))+vec2(.47,0.);
   }
   if(bone==2.||bone==3.){
    float c=cos(swing),s=sin(swing);
    transformed.yz=mat2(c,-s,s,c)*(transformed.yz-vec2(.832,0.))+vec2(.832,0.);
   }
   if(bone==4.||bone==5.){
    if(bone==5.){
     transformed.yz=mat2(.9689,-.2474,.2474,.9689)*(transformed.yz-vec2(1.02,0.))+vec2(1.02,0.);
    }
    float angle=-.33*wave-.072;
    float c=cos(angle),s=sin(angle);
    transformed.yz=mat2(c,-s,s,c)*(transformed.yz-vec2(1.31,0.))+vec2(1.31,0.);
   }
   if(bone==8.&&style<.72||bone==9.&&(style>.38||style<.1))transformed=vec3(0.,1.19,0.);
   if(bone==1.||bone==9.){
    float yaw=.24*sin(.157*p+style*14.);
    transformed.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*transformed.xz;
   }
   transformed.y-=.05*pow(abs(cos(p)),2.);
   transformed.x+=.021*sin(p)*smoothstep(.05,1.,position.y);
   vec3 pants=mix(vec3(.019,.024,.032),vec3(.105,.143,.19),stride.w);
   vec3 skin=mix(vec3(.182,.074,.036),vec3(.83,.486,.284),stride.z);
   cloth=tone==1.?coat:tone==2.?pants:tone==3.?skin:tone==4.?vec3(.037,.021,.013)*(1.+13.*step(.78,stride.z)):tone==5.?vec3(.024,.019,.012):mix(vec3(.018),vec3(.69),step(.47,style));
  `);
  shader.fragmentShader='varying vec3 cloth;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=cloth;');
 };
 return mat;
}
window.buildMetroLife=function(parent,mainland=false){
 const limit=mainland?20:10;
 const capacity=240,geo=person();
 const stride=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
 const coat=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('stride',stride);geo.setAttribute('coat',coat);
 const crowd=new T.InstancedMesh(geo,clothing(),capacity);
 const shadows=new T.InstancedMesh(new T.CircleGeometry(1,10).rotateX(-Math.PI*.5),new T.MeshBasicMaterial({color:0x112132,transparent:true,depthWrite:false,opacity:.37}),capacity);
 for(const obj of [crowd,shadows]){
  obj.frustumCulled=false;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(obj);
 }
 crowd.receiveShadow=true;
 const palette=[0x35405d,0xddd8c6,0x68717c,0xe48a34,0x2f6764,0xc54133,0x292b30,0x867359,0x4a83a0,0x866292,0xe2e4e8,0x3a4751,0x546345,0x873833].map(c=>new T.Color(c));
 const blocks=[],obj=new T.Object3D();
 let seed=478931;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=-limit;i<limit;i++)for(let j=-limit;j<limit;j++){
  seed=478931+(i+20)*3203+(j+20)*163;
  const walkers=[],n=12+Math.floor(rand()*8);
  for(let k=0;k<n;k++)walkers.push({s:k%2?1:-1,origin:(k+rand()*.7)*298/n,style:rand(),skin:rand(),pants:rand(),size:.915+.18*rand(),color:palette[Math.floor(rand()*palette.length)]});
  blocks.push({x:i*104+52,z:j*104+52,walkers,pace:1.16+rand()*.24});
 }
 let active=[],last='';
 return function update(players,climate,quality,time){
  const reach=quality==='Ultra'?148:quality==='Light'?79:113;
  const key=players.map(a=>Math.floor(a.x/104)+','+Math.floor(a.z/104)).join('|');
  if(last!==key){
   const ids=new Set();
   for(const a of players){
    const ix=Math.floor(a.x/104),iz=Math.floor(a.z/104);
    for(let i=Math.max(-limit,ix-2);i<=Math.min(limit-1,ix+2);i++)
     for(let j=Math.max(-limit,iz-2);j<=Math.min(limit-1,iz+2);j++)
      ids.add((i+limit)*2*limit+j+limit);
   }
   active=Array.from(ids,id=>blocks[id]);last=key;
  }
  let count=0;
  for(const b of active){
   if(!players.some(a=>Math.abs(a.x-b.x)<reach+40&&Math.abs(a.z-b.z)<reach+40))continue;
   for(const p of b.walkers){
    const r=p.s>0?37.24:37.91,run=2*r,arc=1.15,straight=run-2*arc,edge=straight+arc*Math.PI*.5;
    const dist=time*(b.pace+.077*p.s),total=edge*4;
    const u=((p.origin+p.s*dist)%total+total)%total;
    const slab=Math.floor(u/edge),t=u%edge;
    let x=r,z=t-r+arc;
    const turn=Math.max(0,t-straight)/arc;
    if(turn>0){x=r-arc+arc*Math.cos(turn);z=r-arc+arc*Math.sin(turn)}
    for(let k=0;k<slab;k++){const q=x;x=-z;z=q}
    x+=b.x;z+=b.z;
    if(!players.some(a=>(a.x-x)**2+(a.z-z)**2<reach*reach))continue;
    obj.position.set(x,.116,z);obj.rotation.y=-slab*Math.PI*.5-turn+(p.s<0?Math.PI:0);
    obj.scale.setScalar(p.size);obj.updateMatrix();crowd.setMatrixAt(count,obj.matrix);
    obj.position.y=.127;obj.scale.set(.31,1,.55);obj.updateMatrix();shadows.setMatrixAt(count,obj.matrix);
    stride.setXYZW(count,dist*TAU/(1.277*p.size)+p.origin,p.style,p.skin,p.pants);
    coat.setXYZ(count,p.color.r,p.color.g,p.color.b);
    if(++count===capacity)break;
   }
   if(count===capacity)break;
  }
  for(const mesh of [crowd,shadows]){mesh.count=count;mesh.instanceMatrix.needsUpdate=true}
  stride.needsUpdate=coat.needsUpdate=true;
 };
};
})();
