// Hydrated Sea: continuous pavement, street furniture and suspended transit.
(function(){
'use strict';
const T=THREE, block=104;
let seed;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
function pavement(){
 const canvas=document.createElement('canvas'),n=2048;
 canvas.width=canvas.height=n;
 const c=canvas.getContext('2d');
 c.scale(n/block,n/block);c.translate(52,52);
 function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function line(col,width,...xy){
  c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  c.stroke();
 }
 function disk(color,x,y,r){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
 }
 // Bake street repairs once. The street furniture uses the original seed sequence.
 function repairs(side){
  const saved=seed;
  c.save();c.lineJoin=c.lineCap='round';
  for(const sign of [-1,1]){
   const x=sign*(1.9+rand()*4.8),z=17+rand()*24;
   const w=.72+rand()*1.82,d=1.75+rand()*5.2;
   c.beginPath();c.moveTo(x-w*.5,z);
   for(let edge=0;edge<4;edge++){
    for(let k=1;k<=9;k++){
     const t=k/9;
     c.lineTo(x+w*([t,1,1-t,0][edge]-.5)+(rand()-.5)*.09,
              z+d*[0,t,1,1-t][edge]+(rand()-.5)*.09);
    }
   }
   c.closePath();
   c.fillStyle=sign===1?'#22283244':'#89857427';c.fill();
   c.strokeStyle='#15161a68';c.lineWidth=.061;c.stroke();
   // Thin tar-filled settling cracks, with a few hairline branches.
   let a=sign*(1.2+rand()*5.6),b=z>29?18:37;
   for(let i=0;i<20;i++){
    const u=a+(rand()-.5)*.59,v=b+.13+rand()*.48;
    line('#16181982',.038+rand()*.045,a,b,u,v);
    if(i%7===4)line('#23252b59',.038,u,v,u+.21,v+.09,u+.32,v+.37,u+.53,v+.46);
    a=u;b=v;
   }
  }
  // Rubber builds up through the two different turning radii. Keep it faint
  // where the paths from all four approaches cross.
  for(const left of [false,true]){
   const x=left?-15:11.6,r=left?17.25:4.85;
   for(const tire of [-.86,.86]){
    for(let i=0;i<8;i++){
     c.beginPath();c.arc(x,Math.abs(x),r+tire+(rand()-.5)*.79,
      left?-.5*Math.PI:Math.PI,left?0:1.5*Math.PI);
     c.strokeStyle='#161a200a';c.lineWidth=.22;c.stroke();
    }
   }
  }
  if(side%2===0){
   // Sealed joint where two resurfacing runs meet.
   line('#25282b5c',.068,-8.6,28.7,-6.2,28.82,-2.5,28.75,3,28.84,8.6,28.75);
  }
  c.restore();seed=saved;
 }
 const ivory='#edece3',yellow='#e8b852';
 rect('#55585d',-52,-52,104,104);
 for(let i=0;i<1900;i++){
  const x=rand()*108-54,y=rand()*108-54;
  if(Math.min(Math.abs(x),Math.abs(y))>10)continue;
  rect(rand()<.5?'#1614270c':'#e2decd08',x,y,rand()*2,rand()*1.3);
 }
 for(let side=0;side<4;side++){
  c.rotate(Math.PI/2);
  // One approach to each intersection. The opposite half meets it at the block seam.
  for(let x of [-6.82,-2.25,2.25,6.82]){
   for(let d of [-.86,.86]){
    const grad=c.createLinearGradient(x+d-.7,0,x+d+.7,0);
    grad.addColorStop(0,'#20212600');grad.addColorStop(.5,'#16191f37');grad.addColorStop(1,'#20212600');
    rect(grad,x+d-.7,9,1.4,43);
    for(let i=0;i<18;i++)rect('#20232522',x+d+rand()-.5,14+rand()*31,.04,rand()*7);
   }
  }
  repairs(side);
  // Setback, jointed limestone pavers and inset drainage at the edge.
  rect('#afa89c',9,9,43,43);
  for(let i=0;i<44;i++)for(let j=0;j<22;j++){
   const light=Math.floor(163+rand()*22);
   rect('rgb('+light+','+(light-6)+','+(light-14)+')',9+i,9+j*2,.97,1.965);
  }
  const ao=c.createLinearGradient(9,9,16,16);
  ao.addColorStop(0,'#63584f00');ao.addColorStop(1,'#30272985');
  rect(ao,9,9,43,43);
  for(let k=0;k<2;k++){
   c.save();if(k)c.transform(0,1,1,0,0,0);
   const edge=c.createLinearGradient(8,0,9,0);
   edge.addColorStop(0,'#20242700');edge.addColorStop(1,'#15141999');
   rect(edge,8,10,1,42);
   for(let y=10;y<52;y++)rect('#ccc5b7',9,y,.37,.974);
   for(let j=0;j<6;j++){
    rect('#222827',8.38,16+j*.131,.47,.071);
    rect('#4b4c4b',8.38,46+j*.131,.47,.071);
   }
   rect(ivory,8.12,14,.124,38);rect(yellow,8.69,14,.075,38);
   c.restore();
  }
  line('#d2c8b7',.35,9.14,11.6,11.6,9.14);
  // Zebra stripes, tactile paving, double divider and arrows.
  for(let i=-8;i<=8;i++)rect(i===0?yellow:ivory,i-.304,9.95,.608,3.05);
  for(let x of [-9.8,9.8]){
   rect('#c59d4d',x-.27,12,.54,1.2);
   for(let j=0;j<9;j++)for(let k=-1;k<2;k++)disk('#e8b660',x+k*.15,12.05+j*.13,.039);
  }
  rect(ivory,.32,13.69,7.84,.25);
  for(const s of [-1,1]){
   rect(yellow,s*.15-.055,14,.11,38);
   for(let y=15;y<51;y+=8)rect(ivory,s*4.5-.07,y,.14,3.6);
  }
  for(let y=20;y<52;y+=8){
   rect('#252629',-.082,y,.164,.19);rect('#ffd486',-.068,y+.04,.136,.111);
   for(const x of [-4.5,4.5]){
    rect('#292b30',x-.072,y,.144,.158);rect('#edece3',x-.06,y+.03,.12,.09);
   }
  }
  for(const x of [2.28,6.58]){
   rect(ivory,x-.122,20,.244,3.1);
   line(ivory,.29,x-.67,21.2,x,19.48,x+.67,21.2);
  }
  c.save();c.translate(2.23,33);c.scale(1,1.8);
  c.font='bold 1.57px Arial';c.textAlign='center';c.fillStyle=ivory;c.fillText('50',0,.51);c.restore();
  disk('#363a3b',6.31,31,.42);disk('#757472',6.31,31,.37);
  for(let i=0;i<7;i++)rect('#383940',6.04,30.78+i*.07,.53,.032);
 }
 for(let i=0;i<6500;i++){
  rect(rand()<.5?'#27262b42':'#d1cfc442',rand()*104-52,rand()*104-52,.035+rand()*.14,.04+rand()*.13);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=8;map.wrapS=map.wrapT=T.RepeatWrapping;
 const size=256,a=new Uint8Array(size*size*4);
 for(let i=0;i<a.length;i++)a[i]=rand()*256;
 const noise=new T.DataTexture(a,size,size);noise.wrapS=noise.wrapT=T.RepeatWrapping;
 noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.needsUpdate=true;
 const wet={value:0},night={value:0};
 const film={filmView:{value:new T.Matrix4()},filmImage:{value:null},filmActive:{value:0}};
 const mat=new T.MeshStandardMaterial({map,roughness:.65,metalness:.025,envMapIntensity:.48});
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,film,{streetGrain:{value:noise},filmWet:wet,streetNight:night});
  shader.vertexShader='varying vec2 curbUV;varying vec4 filmClip;uniform mat4 filmView;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec4 local=vec4(position,1.);
   #ifdef USE_INSTANCING
    local=instanceMatrix*local;
   #endif
   curbUV=local.xz;
   #ifndef USE_INSTANCING
    filmClip=filmView*modelMatrix*local;
   #endif
   vMapUv=curbUV*vec2(1.,-1.)/104.+.5;`);
  shader.fragmentShader='varying vec2 curbUV;varying vec4 filmClip;uniform sampler2D streetGrain,filmImage;uniform float filmWet,streetNight,filmActive;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 cell=abs(mod(curbUV+52.,104.)-52.);
    float curb=min(cell.x,cell.y);
    vec4 fine=texture2D(streetGrain,curbUV*.137);
    vec2 coarse=texture2D(streetGrain,curbUV*.0021).xy;
    #ifdef STREET_PAVERS
    // The raised paving slabs never contain an asphalt lane or a puddle.
    float water=.17*filmWet;
    float dry=.76+.09*(fine.r-.5);
    vec2 bump=(fine.gb-.5)*.095;
    diffuseColor.rgb*=1.+.32*(fine.r-.5)+.16*(coarse.y-.5)-water*.38;
    #else
    float isRoad=1.-smoothstep(8.6,9.2,curb);
    vec4 grit=texture2D(streetGrain,mat2(.016,.009,-.009,.016)*curbUV);
    // Match the polished wheel paths to the 4.5 m lanes. Reduce them in the
    // junction, where the baked, curved paths take over.
    float paintMask=smoothstep(.21,.52,diffuseColor.r)*isRoad;
    float track=abs(abs(mod(curb,4.5)-2.25)-.86+(grit.r-.5)*.12);
    float polish=(1.-smoothstep(.08,.62,track))*smoothstep(8.,13.,max(cell.x,cell.y))*isRoad;
    float gutter=smoothstep(7.52,8.82,curb);
    // Water gathers in the wheel ruts and by the drains. Recede into
    // isolated pools as the street dries. World coordinates keep the same
    // depressions stable between frames and across the pavement tile edges.
    float basin=coarse.x*.69+coarse.y*.08+grit.b*.19+fine.a*.04+.13*polish+.21*gutter;
    float pool=smoothstep(.66,.86,basin+.23*filmWet)*isRoad;
    float water=filmWet*(.28+.72*pool)*(.6+.4*isRoad);
    float stone=.54*(fine.r-.5)+.19*(grit.g-.5)+.2*(coarse.y-.5);
    float wear=polish*(.065+.13*paintMask);
    diffuseColor.rgb*=1.+stone*(1.-.44*paintMask)-wear-water*(.32-.19*paintMask);
    float dry=.77-.06*isRoad-.155*polish-.18*paintMask+.18*stone;
    vec2 bump=(fine.gb-.5)*(.21-.19*water)*(1.-.36*polish-.21*paintMask)
             +(grit.ra-.5)*(.052-.037*water);
    #endif`)
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(mix(dry,.105,water),.1,.88);`)
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(normal+mat3(viewMatrix)*vec3(bump.x,0.,bump.y));`)
   .replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    if(streetNight>.001){
     // Each fixture projects out over the shoulder from a 7.5 metre post.
     float lamp=length(vec2(curb-7.42,.84*(mod(max(cell.x,cell.y)+13.,26.)-13.)));
     totalEmissiveRadiance+=streetNight*vec3(.23,.131,.058)*exp(-.42*lamp)*(1.+water);
     totalEmissiveRadiance+=streetNight*mix(vec3(.008,.018,.038),vec3(.09,.03,.014),coarse.x)*water;
    }
   `)
   .replace('#include <opaque_fragment>',`
    #ifndef STREET_PAVERS
    if(filmActive>.5&&isRoad>0.&&filmClip.w>.01&&filmClip.w<168.){
     vec2 sheet=filmClip.xy/filmClip.w*.5+.5;
     vec2 border=min(sheet,1.-sheet);
     float fade=smoothstep(.0,.04,min(border.x,border.y))*(1.-smoothstep(65.,168.,filmClip.w));
     float grazing=1.-clamp(dot(normalize(vViewPosition),normal),.0,1.);
     float spread=(.017-.014*water)*(1.-.59*smoothstep(11.,89.,filmClip.w));
     sheet+=spread*((fine.gb-.5)*vec2(.55,2.4)+(coarse-.5)*vec2(.26,1.1)+(grit.ra-.5)*vec2(.13,.68));
     vec2 smear=vec2(.0004,spread*.47);
     vec3 mirror=texture2D(filmImage,sheet).rgb;
     if(filmActive<1.5)mirror=.52*mirror+.24*(texture2D(filmImage,sheet-smear).rgb+texture2D(filmImage,sheet+smear).rgb);
     float strength=fade*isRoad*smoothstep(.09,.32,filmWet)*(.018+.028*polish+.67*water)*(.16+.84*grazing*grazing);
     outgoingLight=mix(outgoingLight,mirror,strength);
    }
    #endif
    #include <opaque_fragment>
   `);
 };
 return {mat,night,wet,film};
}
// Single-camera Ultra pass. Keep the mirrored frustum above the asphalt
// with an oblique near plane so terrain beneath the city cannot occlude it.
function reflectionPass(parent,road,slabs,film,extent,frame){
 const mirror=new T.PerspectiveCamera(),up=new T.Vector3(0,1,0);
 const point=new T.Vector3(),size=new T.Vector2(),plane=new T.Plane();
 const clip=new T.Vector4(),corner=new T.Vector4();
 const eye=new T.Vector3(),rotation=new T.Quaternion();
 let target,rendered=-Infinity,profile=0;
 let fov,aspect,night,cloud,flash,angle;
 return function reflect(renderer,world,camera){
  film.filmActive.value=0;
  const {climate,time}=frame;
  // The dry material already samples the environment. Do no extra scene
  // traversal or texture allocation until enough standing water accumulates.
  if(!parent.visible||!climate||!(climate.wet>.09)){rendered=-Infinity;return}
  camera.getWorldPosition(point);
  if(point.y<=.02||Math.max(Math.abs(point.x-parent.position.x),
     Math.abs(point.z-parent.position.z))>extent){rendered=-Infinity;return}
  const pressure=renderer.pacificPressure||0;
  // Hysteresis avoids thrashing the render target around a quality boundary.
  const next=pressure>.78||profile===2&&pressure>.61?2:
             pressure>.4||profile>0&&pressure>.24?1:0;
  const age=time-rendered,travel=point.distanceToSquared(eye);
  const turn=1-Math.abs(camera.quaternion.dot(rotation));
  const moving=travel>.0004||turn>.000001;
  // Keep a heartbeat for traffic and pedestrians even with a stationary
  // camera. Preserve the paired view matrix and texture on reused frames.
  // Do not blend old images into a new one or defer fast camera changes.
  const period=moving?1/(44-16*pressure):1/(20-8*pressure);
  if(target&&next===profile&&age>=0&&age<period-.0001&&
     travel<(.14+.22*pressure)**2&&turn<.000025&&
     aspect===camera.aspect&&Math.abs(fov-camera.fov)<.28&&
     Math.abs((climate.night||0)-night)<.025&&Math.abs((climate.cloud||0)-cloud)<.06&&
     Math.abs((climate.flash||0)-flash)<.09&&Math.abs((climate.angle||0)-angle)<.025){
   film.filmActive.value=profile===2?2:1;
   return;
  }
  profile=next;
  mirror.position.copy(point);
  mirror.position.y*=-1;
  camera.getWorldDirection(point).reflect(up).add(mirror.position);
  mirror.up.set(0,1,0).transformDirection(camera.matrixWorld).reflect(up);
  mirror.lookAt(point);mirror.updateMatrixWorld();
  mirror.near=camera.near;mirror.far=camera.far;
  mirror.projectionMatrix.copy(camera.projectionMatrix);
  plane.set(up,-.025).applyMatrix4(mirror.matrixWorldInverse);
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  corner.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(camera.projectionMatrixInverse);
  const dot=clip.dot(corner);
  if(dot<.0001){rendered=-Infinity;return}
  clip.multiplyScalar(2/dot);
  const e=mirror.projectionMatrix.elements;
  e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  film.filmView.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  renderer.getDrawingBufferSize(size);
  const width=profile===2?416:profile===1?576:768;
  const scale=Math.min(.6,width/size.x,width*.5625/size.y);
  const w=Math.max(1,Math.round(size.x*scale)),h=Math.max(1,Math.round(size.y*scale));
  if(!target)target=new T.WebGLRenderTarget(w,h);
  else if(target.width!==w||target.height!==h)target.setSize(w,h);
  const old=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();
  const shadows=renderer.shadowMap,auto=shadows.autoUpdate,refresh=shadows.needsUpdate;
  const pavementVisible=road.visible,slabsVisible=slabs.visible;
  try{
   road.visible=slabs.visible=false;
   shadows.autoUpdate=shadows.needsUpdate=false;
   renderer.setRenderTarget(target);
   renderer.render(world,mirror);
   film.filmImage.value=target.texture;film.filmActive.value=profile===2?2:1;
   rendered=time;eye.copy(mirror.position);eye.y*=-1;
   rotation.copy(camera.quaternion);aspect=camera.aspect;fov=camera.fov;
   night=climate.night||0;cloud=climate.cloud||0;flash=climate.flash||0;angle=climate.angle||0;
  }finally{
   renderer.setRenderTarget(old,face,mip);
   shadows.autoUpdate=auto;shadows.needsUpdate=refresh;
   road.visible=pavementVisible;slabs.visible=slabsVisible;
  }
 };
}
// Each template below is a single vertex-colored draw, instanced at multiple blocks.
function batch(){
 const pos=[],norm=[],rgb=[],indices=[];
 const box=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,7),leaf=new T.IcosahedronGeometry(1,0);
 const v=new T.Vector3(),u=new T.Vector3(),color=new T.Color(),M=new T.Matrix4(),N=new T.Matrix3();
 const rot=new T.Quaternion(),up=new T.Vector3(0,1,0),point=new T.Vector3();
 let turn=0;
 function add(geo,x,y,z,w,h,d,col,q){
  color.setHex(col);
  M.makeRotationY(turn).multiply(new T.Matrix4().compose(point.set(x,y,z),q,v.set(w,h,d)));
  N.getNormalMatrix(M);
  const attrs=geo.attributes,idx=geo.index,base=pos.length/3;
  for(let i=0;i<(idx?idx.count:attrs.position.count);i++)indices.push(base+(idx?idx.getX(i):i));
  for(let j=0;j<attrs.position.count;j++){
   v.fromBufferAttribute(attrs.position,j).applyMatrix4(M);
   u.fromBufferAttribute(attrs.normal,j).applyNormalMatrix(N);
   pos.push(v.x,v.y,v.z);norm.push(u.x,u.y,u.z);rgb.push(color.r,color.g,color.b);
  }
 }
 const cube=(x,y,z,w,h,d,c)=>add(box,x,y,z,w,h,d,c,rot.identity());
 const bush=(x,y,z,w,h,d,c,a=rand()*6.28)=>add(leaf,x,y,z,w,h,d,c,rot.setFromAxisAngle(up,a));
 function bar(a,b,w,d,c,round=false){
  v.fromArray(b).sub(point.fromArray(a));
  const len=v.length();
  rot.setFromUnitVectors(up,v.normalize());
  add(round?cylinder:box,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,len,d,c,rot);
 }
 function finish(){
  const g=new T.BufferGeometry();
  for(const [key,src] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(src,3));
  g.setIndex(indices);
  return g;
 }
 return {cube,bar,bush,finish,turn:a=>turn=a};
}

const steel=0x303b45,rim=0x858f96,black=0x151c26;
function furniture(kind){
 // A second template keeps the same crowns, lights and signals at
 // distance without rendering every bench slat, branch and leaf card.
 const b=batch(),far=batch(),{cube,bar,bush}=b;
 for(let k=0;k<4;k++){
  b.turn(k*Math.PI*.5);far.turn(k*Math.PI*.5);
  // A 26 m rhythm of lamp standards and greenery.
  for(const z of [-26,0,26]){
   const x=41.93;
   bar([x,.1,z],[x,7.7,z],.087,.087,steel,true);
   cube(x,.49,z,.29,.86,.29,black);
   bar([x,6.5,z],[x+1.38,7.64,z],.086,.086,steel);
   cube(x+1.26,7.66,z,2.93,.11,.13,steel);
   cube(x+2.65,7.6,z,1.08,.17,.43,black);
   cube(x+2.65,7.5,z,1.03,.048,.39,0xffedd2);
   far.cube(x,3.85,z,.18,7.7,.18,steel);
   far.cube(x+1.26,7.66,z,2.93,.127,.14,steel);
   far.cube(x+2.65,7.52,z,1.03,.10,.39,0xffedd2);
   const tz=z+8,tx=39.49;
   cube(tx,.27,tz,2.04,.38,2.36,rim);
   cube(tx,.47,tz,1.78,.045,2.1,0x473b32);
   const size=4.45+rand()*2.15;
   bar([tx,.38,tz],[tx,size,tz],.153,.153,0x564737,true);
   far.cube(tx,.28,tz,2.04,.42,2.36,rim);
   far.cube(tx,size*.5,tz,.28,size,.28,0x564737);
   if((kind+k)%3===0){
    for(let j=0;j<10;j++){
     const a=j*.628,dx=Math.sin(a),dz=Math.cos(a),h=size+1.34-rand()*.8;
     bar([tx,size,tz],[tx+dx*1.6,h,tz+dz*1.6],.32,.23,0x556e38);
     const end=[tx+dx*2.64,h-1.52*rand(),tz+dz*2.64];
     bar([tx+dx*1.6,h,tz+dz*1.6],end,.36,.095,0x355332);
     if(j%2===0)far.bar([tx,size+.5,tz],end,.68,.23,0x456530);
    }
    far.bush(tx,size+.62,tz,1.52,.68,1.52,0x556e38,k);
   }else{
    const autumn=(k+kind)%4===1;
    const shade=autumn?0xa13322:0x486532,light=autumn?0xc55827:0x708548;
    for(let j=0;j<6;j++){
     const a=j*2.4,dx=Math.sin(a)*1.54,dz=Math.cos(a)*1.4,h=size-.81+rand()*2;
     if(j%2===0)bar([tx,size-2,tz],[tx+dx,h,tz+dz],.09,.09,0x584738);
     bush(tx+dx,h,tz+dz,1.22,1.5,1.24,j%2?shade:light);
    }
    bush(tx,size+1.2,tz,1.91,1.85,1.9,autumn?0xc45a28:0x59753c);
    far.bush(tx,size-.12,tz,2.89,2.26,2.81,shade,k);
    far.bush(tx,size+1.15,tz,2.28,1.89,2.18,light,k+1);
   }
   const sz=z-6;
   // Granite footing, teak bench and a pair of cast rail feet.
   for(const sign of [-1,1])cube(39.6,.33,sz+sign*.95,.58,.46,.19,steel);
   for(let j=0;j<3;j++)cube(39.34+j*.23,.58,sz,.20,.097,2.56,0x98623c);
   cube(39.21,.86,sz,.079,.40,2.56,0x916446);
   if(z===0){
    cube(40,.72,sz-2.26,.67,1.24,.67,steel);
    cube(40,1.35,sz-2.26,.72,.059,.72,black);
    cube(40.35,1.13,sz-2.26,.067,.19,.47,black);
   }
   // Recessed pedestrian railings.
   for(let j=0;j<3;j++)cube(42.47,.66,z+3+j*2,.08,1.11,.08,steel);
   for(let j=0;j<2;j++)cube(42.47,.68+j*.49,z+5,.075,.075,4.16,steel);
  }
  // Cantilever signal mast set back from the crossing.
  cube(41.66,3.02,-37.7,.19,6,.19,steel);
  cube(44.66,5.98,-37.7,6.2,.19,.19,steel);
  cube(47.49,5.58,-37.7,.37,.91,.51,black);
  for(let j=0;j<3;j++)cube(47.49,5.32+j*.26,-37.4,.195,.186,.09,j===0?0x3ff8be:0x442e28);
  far.cube(41.66,3.02,-37.7,.19,6,.19,steel);
  far.cube(44.66,5.98,-37.7,6.2,.19,.19,steel);
  far.cube(47.49,5.58,-37.7,.37,.91,.51,black);
  far.cube(47.49,5.32,-37.4,.195,.186,.09,0x3ff8be);
 }
 return [b.finish(),far.finish()];
}
function bridge(){
 const b=batch(),{cube,bar}=b;
 cube(0,.12,0,36,.72,4.6,black);
 cube(0,4.3,0,36,.41,4.33,steel);
 for(const s of [-1,1]){
  cube(0,2.28,s*1.91,34,3.61,.12,0x414e56);
  cube(0,.65,s*2.16,35,.092,.16,0xb27a43);
  for(let j=-16;j<16;j+=4){
   const up=j%8===0;
   bar([j,up?.45:4,s*2.12],[j+4,up?4:.45,s*2.12],.25,.18,rim);
   cube(j,2.3,s*2.05,.11,3.9,.2,black);
  }
 }
 for(let j=-14;j<=14;j+=2)cube(j,-.23,0,.45,.14,4.5,steel);
 return b.finish();
}
function guideway(sign,distant=false){
 const b=batch(),{cube,bar}=b;
 const point=(z,h,off=0)=>[sign*3.88*Math.sin(Math.PI*z/104)+off,h,z];
 for(let i=-52;i<52;i+=13){
  const edge=(y,w,d,c,t=0)=>bar(point(i,y,t),point(i+13,y,t),w,d,c);
  edge(.21,6.16,.78,steel);
  edge(0,4.6,1.4,0x5a5452);
  for(const s of [-1,1]){
   edge(.9,.20,1.18,0xa59887,s*3.03);
   if(distant)continue;
   edge(.14,.22,.32,0x97532e,s*2.9);
   edge(-.61,.34,.25,black,s*1.96);
   edge(.7,.14,.18,black,s*1.34);
  }
  if(!distant)bar(point(i,-.48,-2.9),point(i,-.48,2.9),.23,.23,steel);
 }
 return b.finish();
}
window.buildMetroStreets=function(scene,mainland=false){
 const limit=mainland?20:10,edge=limit*block,extent=edge+16;
 const westTracks=2*Math.floor((limit-1)/5)+1,eastTracks=2*Math.floor((limit-1)/4)+1;
 const spanCount=westTracks+eastTracks;
 seed=409729;
 const {mat,night,wet,film}=pavement();
 const road=new T.Mesh(new T.PlaneGeometry(extent*2,extent*2).rotateX(-Math.PI/2),mat);
 // Draw the expensive pavement behind opaque buildings, vehicles and curbs
 // so early depth testing rejects their covered fragments.
 road.renderOrder=20;
 road.receiveShadow=true;scene.add(road);
 const stoneMat=new T.MeshLambertMaterial({vertexColors:true});
 stoneMat.onBeforeCompile=shader=>{
  shader.uniforms.streetNight=night;
  shader.fragmentShader='uniform float streetNight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   // The signal lenses and lamp diffusers share the street furniture draw.
   float signalLens=step(.90,diffuseColor.g)*step(diffuseColor.r,.10);
   float diffuser=step(.96,diffuseColor.r)*step(.72,diffuseColor.g);
   totalEmissiveRadiance+=diffuseColor.rgb*(signalLens+diffuser*streetNight*1.7);
  `);
 };
 const dummy=new T.Object3D();
 function batchMesh(g,size,m=stoneMat){
  const o=new T.InstancedMesh(g,m,size);
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  o.count=0;o.receiveShadow=true;o.castShadow=m!==mat;scene.add(o);
  return o;
 }
 function place(mesh,x,y,z,a=0){
  dummy.position.set(x,y,z);dummy.rotation.set(0,a,0);dummy.updateMatrix();
  mesh.setMatrixAt(mesh.count++,dummy.matrix);
 }
 const slabs=batchMesh(new T.BoxGeometry(86,.115,86),4*limit*limit,mat);
 // Three.js exposes USE_INSTANCING to its vertex shader only. Compile the
 // cheaper fragment path explicitly while sharing the same textures.
 slabs.material=mat.clone();
 slabs.material.defines={...mat.defines,STREET_PAVERS:1};
 slabs.material.onBeforeCompile=mat.onBeforeCompile;
 slabs.renderOrder=19;
 // The elevated monorail alternates mirrored sections for a smooth continuous arc.
 const tracks=[1,-1].map(dir=>batchMesh(guideway(dir),spanCount*(limit+1)));
 const over=batchMesh(bridge(),2*limit*limit);
 const support=batch(),{cube,bar}=support;
 for(const s of [-1,1]){
  const x=s*11.84;
  cube(x,5.36,0,1.44,10.72,1.76,rim);
  cube(x,.72,0,1.88,1.4,2.14,steel);
  cube(x,8.75,0,2.07,1.45,2.3,steel);
  bar([x,7.48,0],[s*6.56,10.53,0],1.1,1.4,steel);
 }
 cube(0,10.62,0,25.1,1.24,1.59,steel);
 cube(0,10.92,0,25.32,.105,1.74,0xb06339);
 const columns=batchMesh(support.finish(),spanCount*2*limit);
 for(let i=-limit;i<=limit;i++){
  for(let j=-limit;j<=limit;j++){
   const x=i*104,z=j*104;
   if(i%5===0&&Math.abs(i)<limit){
    place(tracks[Math.abs(j%2)],x,12,z);
    if(j<limit)place(columns,x,0,z+52);
   }
   if(j%4===0&&Math.abs(j)<limit){
    place(tracks[Math.abs(i%2)],x,21,z,Math.PI/2);
    if(i<limit)place(columns,x+52,9,z,Math.PI/2);
   }
   if(Math.abs(i)<limit&&j<limit&&i%5!==0&&(i*5-j*3)%7===0)place(over,x,16+rand()*18,z+53,0);
   if(Math.abs(j)<limit&&i<limit&&j%4!==0&&(j*7+i)%6===0)place(over,x+52,14+rand()*24,z,Math.PI/2);
  }
 }
 // Extended bases on the higher east-west tracks.
 const feet=batch(),walls=batch();
 for(const s of [-1,1]){
  feet.cube(s*11.84,4.57,0,1.56,9.15,1.92,rim);
  feet.cube(s*11.84,.72,0,1.89,1.42,2.14,steel);
 }
 const bases=batchMesh(feet.finish(),eastTracks*2*limit);
 for(let i=-limit;i<limit;i++)for(let j=1-limit;j<limit;j++){
  if(j%4===0)place(bases,i*104+52,0,j*104,Math.PI/2);
 }
 for(let k=0;k<4;k++){
  walls.turn(k*Math.PI*.5);
  // Only mainland travel has exits. The east/west corner openings connect
  // the perimeter avenues, while a middle opening serves all four sides.
  const wall=edge+10,gap=mainland?9:0,end=mainland&&k%2===0?edge-9:wall;
  for(const s of [-1,1]){
   const mid=s*(end+gap)/2;
   walls.cube(wall,.55,mid,.61,1.1,end-gap,rim);
   walls.cube(wall,1.08,mid,.66,.18,end-gap,steel);
   walls.cube(wall-.33,.74,mid,.06,.12,end-gap,0xe7a624);
   if(end<wall)walls.cube(wall,.55,s*(wall-.5),.61,1.1,1,rim);
  }
 }
 scene.add(new T.Mesh(walls.finish(),stoneMat));
 const shapes=[0,1,2].map(furniture);
 // Foliage identifies branch ends from the ordered triangle color runs.
 // Keep that exact stream until the canopy layers have been generated,
 // then use its indexed equivalent for every render and shadow pass.
 const detail=shapes.map(([g])=>batchMesh(g.toNonIndexed(),64));
 const distant=shapes.map(([,g])=>batchMesh(g,64));
 let waitingForLeaves=true;
 const longRails=[1,-1].map(dir=>batchMesh(guideway(dir,true),spanCount*(limit+1)));
 for(const o of [...distant,...longRails])o.castShadow=false;
 const voxels=[...tracks,over,columns,bases];
 const lod=voxels.map((o,i)=>({o,far:longRails[i],rows:Array.from({length:o.count},(_,k)=>new T.Matrix4().fromArray(o.instanceMatrix.array,16*k))}));
 const meshes=[...detail,...distant,slabs,...longRails,...voxels];
 const frame={};
 let prev='';
 function update(players,climate,quality,time,pressure=0){
  if(waitingForLeaves&&(quality==='High'||quality==='Ultra')&&
     scene.children.some(o=>o!==detail[0]&&o.instanceMatrix===detail[0].instanceMatrix)){
   for(let i=0;i<detail.length;i++){
    const source=detail[i];
    source.geometry.dispose();
    source.geometry=shapes[i][0];
   }
   waitingForLeaves=false;
  }
  film.filmActive.value=0;
  frame.climate=climate;frame.time=time;
  night.value=climate.night||0;wet.value=climate.wet||0;
  const tier=pressure>.7?2:pressure>.33?1:0;
  const key=players.map(p=>Math.round(p.x/13)+','+Math.round(p.z/13)).join('|')+quality+tier;
  if(key===prev)return;prev=key;
  const range=quality==='Ultra'?221:quality==='Light'?129:172;
  const full=Math.max(100,range*(players.length>1?.685:.77)-tier*22);
  const radius=range+253,railRange=full+60;
  const [a,b]=players;
  const distance=(x,z)=>{
   const d=(a.x-x)**2+(a.z-z)**2;
   return b?Math.min(d,(b.x-x)**2+(b.z-z)**2):d;
  };
  for(const g of meshes)g.count=0;
  for(const p of players){
   const l=Math.max(-limit,Math.ceil((p.x-radius-52)/104)),r=Math.min(limit-1,Math.floor((p.x+radius-52)/104));
   const n=Math.max(-limit,Math.ceil((p.z-radius-52)/104)),s=Math.min(limit-1,Math.floor((p.z+radius-52)/104));
   for(let i=l;i<=r;i++)for(let j=n;j<=s;j++){
    const x=i*104+52,z=j*104+52;
    if((p.x-x)**2+(p.z-z)**2>=radius*radius||p===b&&(a.x-x)**2+(a.z-z)**2<radius*radius)continue;
    place(slabs,x,.0575,z);
    const d=distance(x,z);
    if(d<range*range)place((d<full*full?detail:distant)[Math.abs(i*73+j*17)%3],x,0,z,(i+j)*Math.PI/2);
   }
  }
  for(const {o,far,rows} of lod){
   for(const m of rows){
    const d=distance(m.elements[12],m.elements[14]);
    if(d>=radius*radius)continue;
    const mesh=far&&d>railRange*railRange?far:o;
    mesh.setMatrixAt(mesh.count++,m);
   }
  }
  for(const o of meshes){
   o.visible=o.count>0;
   if(!o.visible)continue;
   // Each list is compacted from slot zero. Upload only its active prefix.
   // Some batches may have been culled and still hold an unconsumed range.
   const buffer=o.instanceMatrix;
   buffer.clearUpdateRanges();
   buffer.addUpdateRange(0,16*o.count);
   buffer.needsUpdate=true;
   o.boundingSphere=null;
  }
 }
 if(mainland)update.reflect=reflectionPass(scene,road,slabs,film,extent,frame);
 return update;
};
})();
