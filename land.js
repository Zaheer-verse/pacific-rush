// Countryside streaming. All positions are in metres, all seeds are local to a tile.
(function () {
 'use strict';
 const T=THREE, TAU=2*Math.PI, size=192;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const seedFor=(i,j)=>(Math.imul(i+521,73856093)^Math.imul(j+521,19349663))>>>0;
 function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 }
 const paint=new Map();
 function color(t){
  if(!paint.has(t))paint.set(t,new T.Color(t).toArray());
  return paint.get(t);
 }
 const palettes={
  coast:[0xc0bb7b,0x8f9d4f,0xd7bb8b],
  orchard:[0x77984a,0x98ac51,0xd1a65d],
  desert:[0xcda269,0xc18359,0xdec492],
  forest:[0x657345,0x6e853d,0x938351],
  highlands:[0x868a5b,0x91886d,0x72814b]
 };
 // Long storefronts use their own rows in the lower half of the atlas. A
 // square UV patch on a 20:2 fascia loses most lettering when mipmapped.
 const labels=['CAFÉ AZUL','SUNSET INN','SURF SUPPLY','CITRUS CO.','PALMA MART','MESA DINER','RUSH FUEL','AUTO SHOP','OCEAN BAR','BAY HOTEL','PALM HOTEL','FISH MARKET',
  'TRAILHEAD','CEDAR LODGE','SUMMIT COFFEE','ALPINE SPORTS','COPPER CANYON','DESERT MOTEL','CANTEEN','RED ROCK AUTO','ORCHARD INN','VALLEY MARKET','HONEY GROVE','MILL BAKERY'];
 function labelSlot(id){return id>=9&&id<=20?id-9:id>=28&&id<=39?id-16:-1}
 // One small atlas for masonry, glass, hand-painted shop fronts and vegetation.
 function atlas(){
  const rand=random(930069),can=document.createElement('canvas');can.width=can.height=2048;
  const g=can.getContext('2d');
  function tile(id){g.setTransform(1,0,0,1,(id%8)*256,Math.floor(id/8)*256)}
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function stroke(x,y,u,v,w,c){
   g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  rect(0,0,256,256,'white');
  for(let id=1;id<=8;id++){
   tile(id);rect(0,0,256,256,'#fffaf1');
   const n=id<5?3:5,m=id<5?2:4;
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const w=256/n,h=256/m,x=i*w,y=j*h,b=id<4?11:3;
    rect(x+b-2,y+b-2,w-2*b+4,h-2*b+4,'#877d72');
    const gr=g.createLinearGradient(0,y,0,y+h);
    gr.addColorStop(0,'#223649');gr.addColorStop(.67,'#6a8fa2');gr.addColorStop(1,'#385063');
    rect(x+b,y+b,w-b*2,h-b*2,rand()>.83?'#fff1bf':gr);
    rect(x+w*.52,y+b,2,h-b*2,'#c6beb0');
    if(id<4){
     rect(x+b,y+b,w-2*b,12+rand()*23,'#dac7a899');
     rect(x+3,y+.71*h,w-6,.27*h,'#343c43bb');
     for(let u=x+5;u<x+w-4;u+=7)rect(u,y+h*.72,1,h*.26,'#cbd8d6');
     rect(x,y+h*.69,w,3,'#e1dace');
    }
    rect(x,y,w,6,'#302e3366');rect(x,y+h-3,w,3,'#fdf8e6');
   }
  }
  labels.forEach((name,i)=>{
   g.setTransform(1,0,0,1,(i%2)*1024,1024+Math.floor(i/2)*84);
   const palette=i<12?['#12736e','#ad4c3a','#223a4b','#aa561d','#394470']:
    i<16?['#253f35','#543c34','#243946']:i<20?['#982e1b','#164e57','#913c21']:['#606937','#223f3d','#602924'];
   rect(0,0,1024,84,palette[i%palette.length]);
   rect(0,6,1024,2,'#ffc36d');rect(0,76,1024,2,'#ffd17f');
   g.fillStyle='#fff9e7';g.textAlign='center';g.font='900 56px Arial';
   g.scale(1.19,1);g.fillText(name,430,62,774);
  });
  tile(21);
  rect(0,0,256,256,'#213345');
  for(let i=0;i<5;i++){
   rect(i*51+2,8,47,246,'#5c7580');rect(i*51+2,57,47,19,'#ffce77');
   rect(i*51+3,115,46,126,'#475660');
   for(let j=0;j<3;j++)rect(i*51+5,j*25+151,41,10,['#565154','#c6b8a5','#bda067'][j]);
  }
  tile(22);
  for(let side of [-1,1])for(let i=0;i<160;i++){
   const t=(i+1)/162,x=128+(Math.sin(t*Math.PI))*side*(50+rand()*60);
   stroke(128,t*250,x,t*230+23+rand()*29,2+rand()*4,['#ebf59a','#90c474','#659550','#578456'][i%4]);
  }
  stroke(128,2,128,252,4,'#dbe28a');
  for(let id=23;id<=25;id++){
   tile(id);
   for(let j=0;j<2700;j++){
    const r=Math.sqrt(rand())*108,angle=rand()*TAU;
    const x=128+r*Math.cos(angle),y=128+r*Math.sin(angle);
    g.fillStyle=y>169?['#5e7035','#325830','#406a38'][j%3]:['#9cb954','#b1cf65','#95b850','#65923e'][j%4];
    g.beginPath();g.arc(x,y,1+rand()*11,0,TAU);g.fill();
    if(id===25&&j%29===1){g.fillStyle='#ffc245';g.beginPath();g.arc(x,y,5,0,TAU);g.fill()}
   }
  }
  for(let id=26;id<=27;id++){
   tile(id);
   for(let j=0;j<670;j++){
    const t=rand(),x=128+(rand()-.5)*255*t;
    stroke(128,230*t+7,x,230*t+24,rand()*5+1,['#578352','#2a653f','#1f4e38','#63894d'][j%4]);
   }
   stroke(128,4,128,242,8,'#497141');
  }
  const tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=6;
  return tex;
 }
 function grain(){
  const n=256,raw=new Uint8Array(n*n*4),rnd=random(981);
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
   const a=213+37*rnd()+4*Math.sin(x*TAU/16)+4*Math.cos(z*TAU/32);
   raw.set([a,a,a-3,255],(x+n*z)*4);
  }
  const map=new T.DataTexture(raw,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
 }
 // One opaque mesh per tile. UVs for distant solid faces sample the white tile.
 class Batch {
  constructor(){this.p=[];this.c=[];this.uv=[];this.index=[]}
  face(a,b,c,d,t,id=0,start=0,end=1){
   const n=this.p.length/3,col=color(t),u=id%8/8+.002,v=1-Math.floor(id/8)/8-.002;
   this.p.push(...a,...b,...c,...d);this.c.push(...col,...col,...col,...col);
   const slot=labelSlot(id);
   if(slot>=0){
    const left=(slot%2)*.5+.003,top=.5-(Math.floor(slot/2)*84+4)/2048,right=left+.494,bottom=top-76/2048;
    this.uv.push(left,bottom,right,bottom,right,top,left,top);
   }else this.uv.push(u,v-.121+.121*start,u+.121,v-.121+.121*start,u+.121,v-.121+.121*end,u,v-.121+.121*end);
   this.index.push(n,n+1,n+2,n,n+2,n+3);
  }
  // Centre at x,z. y is bottom, all dimensions in metres.
  box(x,y,z,w,h,d,t,id=0){
   const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2,k=y+h;
   this.face([l,y,f],[r,y,f],[r,k,f],[l,k,f],t,id);
   this.face([r,y,b],[l,y,b],[l,k,b],[r,k,b],t,id);
   this.face([r,y,f],[r,y,b],[r,k,b],[r,k,f],t,id);
   this.face([l,y,b],[l,y,f],[l,k,f],[l,k,b],t,id);
   this.face([l,k,f],[r,k,f],[r,k,b],[l,k,b],t);
  }
  spire(x,y,z,w,h,r,t,n=6){
   const p=(i,a,b)=>[x+Math.sin(i*TAU/n)*a,y+b,z+Math.cos(i*TAU/n)*a];
   for(let i=0;i<n;i++)this.face(p(i,w,0),p(i+1,w,0),p(i+1,r,h),p(i,r,h),t);
  }
  geometry(){
   const geo=new T.BufferGeometry();
   for(const [name,data,stride] of [['position',this.p,3],['uv',this.uv,2],['color',this.c,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,stride));
   geo.setIndex(this.index);geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
  }
 }
 function water(fog){
  return new T.ShaderMaterial({
   uniforms:{clock:{value:0},light:{value:1},sun:{value:new T.Vector3(-.395,.163,-.905)},haze:{value:fog?.color||new T.Color(0xffdaba)}},
   vertexShader:`varying vec3 p;
    void main(){
     p=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`uniform float clock,light;uniform vec3 haze,sun;varying vec3 p;
    float noise(vec2 v){
     vec2 k=fract(v);k=k*k*(3.-2.*k);vec2 a=floor(v);
     vec4 h=fract(sin(dot(a,vec2(12.282,39.278))+vec4(0.,12.282,39.278,51.56))*4785.2);
     return mix(mix(h.x,h.y,k.x),mix(h.z,h.w,k.x),k.y);
    }
    void main(){
     vec3 eye=cameraPosition-p;float d=length(eye);
     float a=noise(p.xz*vec2(.89,.14)+clock*.39),b=noise(p.xz*vec2(1.9,.63)-clock*.54);
     vec3 n=normalize(vec3(.16*(a-.5),1.,.29*(b-.5)));
     vec3 v=normalize(eye),r=reflect(-v,n);
     float f=pow(1.-clamp(dot(v,n),0.,1.),4.);
     float spark=pow(max(0.,dot(sun,r)),78.);
     vec3 c=mix(vec3(.026,.244,.301),vec3(.498,.691,.797),f*.71);
     c+=vec3(1.,.69,.34)*spark*(.8+b*3.8);
     gl_FragColor=vec4(mix(c*light,haze,1.-exp(-.00001225*d*d)),1.);
     #include <colorspace_fragment>
    }`
  });
 }
 // Vertex colors blend vegetation, tidal mud, field boundaries and sand.
 // The shared grid coordinates keep normals and texture coordinates aligned.
 function ground(region,x0,z0,town,material,local){
  const n=24,g=new T.PlaneGeometry(size,size,n,n);
  g.rotateX(-Math.PI/2);
  const p=g.attributes.position,uv=g.attributes.uv,colors=new Float32Array(p.count*3);
  let low=Infinity;
  const grass=color(0x98ab58),lawn=color(0x9ab36f),sand=color(0xffdc9e),bed=color(0xbbaf8a);
  for(let i=0;i<p.count;i++){
   const x=x0+size/2+p.getX(i),z=z0+size/2+p.getZ(i);
   const shore=x<720 && Math.abs(z)>724;
   let y=region.height(x,z);
   if(x<720&&(!shore||x<592))y=shore?Math.min(y,(x-592)*.18-.9):Math.min(y,-.31);
   low=Math.min(low,y);p.setXYZ(i,x,y-.065,z);uv.setXY(i,x/18,z/18);
   const biome=region.biome(x,z),pal=palettes[biome]||palettes.coast;
   const d=town?Math.hypot(town.x-x,town.z-z):1200;
   const amt=.13*Math.sin(x*.3+Math.sin(z*.4))+.35*Math.sin(x*.051+z*.016)+.49;
   const crop=biome==='orchard'?seedFor(Math.floor(x/96),Math.floor(z/96))%3:0;
   let a=color(pal[crop]),b=color(pal[(crop+1)%3]);
   if(d<485){
    if(biome==='desert'){a=color(0xcf9866);b=color(0xe4ba88)}
    else if(biome==='forest'||biome==='highlands'){a=color(0x5e763f);b=color(0x7f8952)}
    else if(biome==='coast'){a=color(0x9fb371);b=color(0xcab57d)}
    else {a=lawn;b=grass}
   }
   if(y<-.17){a=sand;b=y< -1.3?bed:sand}
   if(shore&&x<610){a=b=sand}
   for(let j=0;j<3;j++)colors[3*i+j]=(a[j]*(1-amt)+b[j]*amt)*(1+.11*Math.sin(.3*x+.79*z));
  }
  // Cut the uphill shoulder into slopes. Both tiles sharing an edge sample
  // the same road segment so the verge remains seamless at chunk boundaries.
  if(x0+size>4000)for(const s of local){
   const step=size/n,m=s.road.half+12,dx=s.bx-s.ax,dz=s.bz-s.az;
   const a=Math.max(0,Math.ceil((Math.min(s.ax,s.bx)-m-x0)/step));
   const c=Math.min(n,Math.floor((Math.max(s.ax,s.bx)+m-x0)/step));
   const b=Math.max(0,Math.ceil((Math.min(s.az,s.bz)-m-z0)/step));
   const d=Math.min(n,Math.floor((Math.max(s.az,s.bz)+m-z0)/step));
   for(let j=b;j<=d;j++)for(let i=a;i<=c;i++){
    const k=i+(n+1)*j,x=p.getX(k)-s.ax,z=p.getZ(k)-s.az;
    const t=clamp((x*dx+z*dz)/(dx*dx+dz*dz||1),0,1);
    if((x-t*dx)**2+(z-t*dz)**2<m*m)p.setY(k,Math.min(p.getY(k),s.ay+(s.by-s.ay)*t-.085));
   }
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;
  return {mesh,low};
 }

 function createTile(scene,region,key,i,j,mats){
  const objects=[],b=new Batch(),props=[],mills=[],rand=random(seedFor(i,j)),pick=a=>a[Math.floor(rand()*a.length)];
  const x0=i*size+720,z0=j*size,midx=x0+size/2,midz=z0+size/2;
  const town=region.towns.find(t=>!t.metro&&Math.abs(t.x-midx)<595&&Math.abs(t.z-midz)<595);
  const local=region.segments(midx,midz,215);
  function add(mesh){scene.add(mesh);objects.push(mesh)}
  const {mesh,low}=ground(region,x0,z0,town,mats.grass,local);add(mesh);
  if(low< -1.7){
   const plane=new T.Mesh(new T.PlaneGeometry(size,size),mats.water);plane.rotation.x=-Math.PI/2;
   plane.position.set(midx,-1.9,midz);add(plane);
  }
  function clear(x,z,r){
   if(region.inMetro(x,z,r+18))return false;
   if(x<729&&Math.abs(z)<740 || x<630)return false;
   for(const s of local){
    const a=x-s.ax,q=z-s.az,dx=s.bx-s.ax,dz=s.bz-s.az;
    const u=clamp((a*dx+q*dz)/(dx*dx+dz*dz||1),0,1);
    const dist2=(a-u*dx)**2+(q-u*dz)**2;
    if(dist2<(r+4+s.road.half)**2)return false;
   }
   for(const p of props)if(Math.abs(p.x-x)<p.a+r+1.3&&Math.abs(p.z-z)<p.b+r+1.3)return false;
   return true;
  }
  function reserve(x,z,a,d,r=0){props.push({x,z,a,b:d,r})}
  const trunk=0x705339;
  function tree(x,y,z,style){
   const h=(.74+rand()*.55)*(style==='coast'?11.6:style==='forest'||style==='highlands'?14:6.8);
   const r=.026*h;
   b.spire(x,y-.3,z,r,h*.78,r*.65,trunk,5);
   reserve(x,z,r,r,r);
   if(style==='coast'){
    const root=y+h*.745,a=rand()*TAU;
    b.spire(x,root-.65,z,.31,.95,.4,0x6e5b2d);
    for(let k=0;k<12;k++){
     const c=Math.cos(a+k*2.4),s=Math.sin(a+k*2.4),f=h*(.295+.10*rand());
     const w=h*.082,v=h*(k*.039-.23);
     const point=(t,side)=>[x+f*c*t-s*side*w,root+v*t+h*.113*Math.sin(Math.PI*t),z+f*s*t+c*side*w];
     const leaf=pick([0x8bab49,0x82b05c,0x739443,0xb2be59]);
     for(let j=0;j<2;j++){
      const lo=j*.5,hi=lo+.5;
      b.face(point(lo,-1),point(lo,1),point(hi,1),point(hi,-1),leaf,22,lo,hi);
     }
    }
   }else{
    const pine=style==='forest'||style==='highlands',base=pine?h*.10:h*.35;
    const tile=pine?26:style==='orchard'?25:23;
    const tone=pick([0xfff1c7,0xe6f1de,0xe7ddcf,0xdbe5ae,0xf4f8ff]);
    const u=rand()*TAU;
    for(let k=0;k<3;k++){
     const a=u+k*Math.PI/3;
     const dx=Math.cos(a)*h*(pine?.265:.511),dz=Math.sin(a)*h*(pine?.265:.511);
     b.face([x-dx,y+base,z-dz],[x+dx,y+base,z+dz],[x+dx,y+h*1.1,z+dz],[x-dx,y+h*1.1,z-dz],tone,tile);
    }
   }
  }
  function cactus(x,y,z){
   const h=rand()*2.5+1.6,c=0x65935b;
   b.spire(x,y-.3,z,.21,h,.14,c,5);
   for(const s of [-1,1]){
    b.box(x+s*.29,y+h*.36,z,.7,.23,.24,c);
    b.spire(x+s*.54,y+h*.34,z,.155,.15*h+rand()*.85,.13,c,5);
   }
   reserve(x,z,.23,.23,.23);
  }
  function rock(x,y,z,r){
   const t=pick([0x866c5a,0xaf9277,0x997e6f,0xb9a38a]);
   b.spire(x,y-.24,z,r,r*.68,r*.69,t);
   b.spire(x,y-.24+r*.68,z,r*.69,r*.19,.01,t);
   if(r>.9)reserve(x,z,r*.77,r*.77,r*.77);
  }
  function turbine(x,y,z){
   b.spire(x,y-.5,z,2.55,43,1.04,0xecf0ed,9);
   b.box(x,y+42,z,3,3,7,0xd4dad9);
   b.box(x,y+45,z,1,.55,1,0xc94533);
   mills.push([x,y+43.5,z+3.9]);
   reserve(x,z,2.4,2.4,2.4);
  }
  function lighthouse(x,y,z){
   for(let k=0;k<5;k++)b.spire(x,y+k*5-.2,z,5.8-k*.54,5.02,5.26-k*.54,k%2?0xb93c28:0xffedcc,12);
   b.spire(x,y+24.76,z,4.6,.84,4.6,0x293541,12);
   b.spire(x,y+25.6,z,2.6,3.2,2.6,0xffdd84,12);
   b.spire(x,y+28.8,z,3.44,2.64,.26,0x982b25,12);
   for(let k=0;k<10;k++){
    b.box(x+Math.cos(k*TAU/10)*2.65,y+25.5,z+Math.sin(k*TAU/10)*2.65,.19,3.3,.19,0x47534c);
   }
   b.box(x,y-.45,z+5,8,5.7,5,0xf8db9d,2);
   b.box(x,y+5.25,z+5,8.55,.46,5.8,0xb04633);
   reserve(x,z,6,7.5);
  }
  function boat(x,z){
   const y=-1.93,h=rand()*6+7;
   b.box(x,y,z,3.6,1.1,10,0xfff5de);
   b.box(x,y+.84,z+1,2.7,.91,4,0x3f626e);
   b.box(x,y+1.77,z+1,2.8,.12,4.3,0xffffff);
   b.box(x,y,z,.115,h,.115,0x583731);
   const normal=pick([0xfff5d1,0xfff0af,0xffab65,0xf2f5ff]);
   b.face([x,y+2,z],[x+1.2,y+2,z-5],[x,y+h,z],[x,y+h,z],normal);
   b.face([x,y+2,z],[x+.74,y+2,z+3.7],[x,y+h*.76,z],[x,y+h*.76,z],0xffedd7);
  }
  function building(x,y,z,rural,style) {
   const wood=style==='forest'||style==='highlands',mesa=style==='desert',bay=style==='coast';
   const w=(wood?14:16)+rand()*7,d=(mesa?14:16)+rand()*7;
   const dist=town?Math.hypot(x-town.x,z-town.z):1000;
   const avenue=town&&Math.min(Math.abs(x-town.x),Math.abs(z-town.z))<35;
   const urban=bay?(dist<258||!rural&&rand()<.46):!mesa&&!wood&&dist<165;
   const shop=urban||!rural&&rand()<(avenue?.78:.2);
   const units=urban?1+Math.floor(rand()**2*(bay?8:3)):mesa?(shop&&rand()<.65?0:1):wood?1+(rand()<.25?1:0):shop?0:1;
   const house=pick(mesa?[0xde905c,0xe3be8c,0xf3dec0,0xc16b49]:bay?[0xf8f3ed,0xc4dee1,0xfad6c3,0x92d2c4]:[0xf7e8cc,0xffecca,0xf6cfab,0xfff1ce]);
   const trim=pick(wood?[0x364c44,0x724438,0x343739]:mesa?[0x35777e,0xb7492c,0xf8bd77]:[0x373d47,0x278181,0xe5794c,0xf9c965,0x1a6166]);
   const trimTop=pick([0x8b8c83,0x717078,0xc6b39f]);
   const paint=wood&&!urban?pick([0xc3936b,0xf4dbb7,0xc26645]):house;
   const floor=urban?6.8:mesa?4.4:5.8;
   const retail=pick(bay?[9,10,11,13,16,17,18,19,20]:wood?[28,29,30,31]:mesa?[14,16,32,33,34,35]:[12,16,36,37,38,39]);
   reserve(x,z,w*.5,d*.5);
   b.box(x,y-1.3,z,w,1.6,d,0xa69889);
   if(shop){
    b.box(x,y+.28,z,w,4.1,d,0xffffff,21);
    b.box(x,y+3.73,z,w+1.65,.27,d+1.65,trim);
    b.box(x,y+4,z,w+.25,1.75,d+.25,0xffffff,retail);
    b.box(x,y+5.75,z,w+.62,.24,d+.62,house);
    for(const a of [-1,1])for(const c of [-1,1])
     b.box(x+a*w*.49,y,z+c*d*.49,.75,4,.75,paint);
   }
   const height=shop?5.99:.3;
   const styleId=urban?pick([1,4,5,6,7]):pick([1,2,3]);
   for(let k=0;k<units;k++)b.box(x,y+height+k*floor,z,w,floor,d,paint,styleId);
   const top=y+height+units*floor;
   b.box(x,top,z,w+.62,.42,d+.62,trimTop);
   if(wood||!shop&&!mesa){
    // Gable roofs with a chimney, overhanging eaves, and portico.
    const l=x-w*.53,r=x+w*.53,z1=z+d*.53,z2=z-d*.53;
    const a=top+.43,c=top+(wood?6.4:3.8);
    const t=wood?0x3c464a:pick([0x914838,0xc0643f,0x715452]);
    b.face([l,a,z1],[r,a,z1],[r,c,z],[l,c,z],t);
    b.face([r,a,z2],[l,a,z2],[l,c,z],[r,c,z],t);
    for(const x of [l,r])b.face([x,a,z1],[x,a,z2],[x,c,z],[x,c,z],house);
    b.box(x+w*.29,top,z-d*.27,1.3,3.55,1.1,0x985345);
    b.box(x,y+.02,z+d*.5,2.6,3,.22,0x624339);
    b.box(x,y+3,z+d*.5,4,.26,3.5,trim);
   }else if(mesa){
    for(const side of [-1,1]){
     b.box(x,top+.3,z+side*d*.5,w+.4,1.08,.4,house);
     b.box(x+side*w*.5,top+.3,z,.4,1.08,d,house);
    }
    b.box(x-w*.17,top+.35,z,w*.56,2.38,d*.57,house);
    b.box(x-w*.17,top+2.65,z,w*.56+.42,.32,d*.57+.42,trim);
   }else{
    b.box(x,top+.4,z,6.5,1.79,4.25,0xc8c1ae);
    if(units>2){
     b.box(x,top+.4,z+3,3.8,4,2.3,house);
     b.box(x,top+4.4,z+3,.23,7,.23,0x52453b);
     b.box(x,top+11.4,z+3,.38,.39,.38,0xff4526);
    }
   }
  }
  function station(x,y,z){
   // Fuel canopy with freestanding pumps.
   b.box(x,y-.26,z,23,.3,16,0x918e84);
   b.box(x,y+5,z,23.5,.5,16.4,0xffc242);
   b.box(x,y+5.5,z,23.5,1.4,16.4,0xffffff,15);
   for(const k of [-1,0,1]){
    b.box(x+k*7,y+.02,z,2.25,.24,6.7,0xe6e0d9);
    b.box(x+k*7,y,z,.72,5,.8,0xe9693f);
    for(const h of [-1,1]){
     b.box(x+k*7,y+.26,z+h*2,1.32,2.06,1,0xffedce);
     b.box(x+k*7,y+1.35,z+h*2,1.35,.56,1.07,0x243f4a);
    }
    reserve(x+k*7,z,1.15,3.35);
   }
  }
  const style=town?region.biome(town.x,town.z):region.biome(midx,midz);
  // Buildings follow town blocks rather than a regular infinite grid of lots.
  if(town){
   for(let u=-3;u<3;u++)for(let v=-3;v<3;v++)for(const a of [29,64,99])for(const c of [29,64,99]){
    const x=town.x+u*128+a,z=town.z+v*128+c;
    if(x<x0||x>=x0+size||z<z0||z>=z0+size)continue;
    if(a===64&&c===64||rand()<(style==='desert'?.22:style==='highlands'?.19:.1))continue;
    const y=region.height(x,z);
    if(y<-.08||!clear(x,z,14))continue;
    if((a===29||a===99)&&rand()<.07)station(x,y,z);
    else building(x,y,z,false,style);
   }
  }else{
   if(x0<=1774&&x0+size>1774&&z0<=-89&&z0+size> -89)lighthouse(1774,0,-89);
   if(x0<=2486&&x0+size>2486&&z0<=131&&z0+size>131)lighthouse(2486,0,131);
   if(style==='highlands'||style==='desert'||style==='orchard'){
    if(rand()<.31&&clear(midx,midz,11))turbine(midx,region.height(midx,midz),midz);
   }
   if(style==='orchard'||style==='coast'||style==='desert'){
    const clustered=rand()<(style==='coast'?.36:.12);
    for(let k=0;k<(clustered?6:1);k++){
     const x=x0+27+64*(k%3),z=z0+65+56*Math.floor(k/3),y=region.height(x,z);
     if(y<0||!clear(x,z,17))continue;
     if(k===0&&local.length>0&&rand()<.22)station(x,y,z);
     else building(x,y,z,true,style);
    }
   }
  }
  // Boulevard planting follows block edges. Set the stems beyond the curb
  // and leave visibility triangles clear at the junctions.
  if(town){
   const onTile=(x,z)=>x>=x0&&x<x0+size&&z>=z0&&z<z0+size;
   for(let k=-3;k<3;k++)for(const side of [-1,1])for(const along of [20,45,76,107]){
    for(const cross of [true,false]){
     const t=k*128+along;
     const x=town.x+(cross?t:side*14.8),z=town.z+(cross?side*14.8:t);
     if(!onTile(x,z)||!clear(x,z,.6))continue;
     const y=region.height(x,z);
     if(style==='desert'){
      if(along===45||along===107)cactus(x,y,z);
      else rock(x,y,z,1.3+rand());
     }else tree(x,y,z,style);
     const px=x+(cross?3:0),pz=z+(cross?0:3);
     const tone=style==='desert'?0x9e743b:style==='coast'?0x608535:0x3c5c31;
     b.spire(px,region.height(px,pz)-.13,pz,1.34,1.06,.75,tone,6);
    }
   }
  }
  const orchard=style==='orchard'&&!town;
  const n=town?52:({coast:27,highlands:49,orchard:81,forest:82,desert:27})[style]||22;
  for(let k=0;k<n;k++){
   const x=x0+(orchard?10+21*(k%9):5+rand()*(size-10));
   const z=z0+(orchard?10+21*Math.floor(k/9):5+rand()*(size-10)),y=region.height(x,z);
   if(y< -2.9&&k<2&&clear(x,z,25)){boat(x,z);continue}
   if(y<-.88||!clear(x,z,3.5))continue;
   if(style==='desert'&&rand()<.54)cactus(x,y,z);
   else if(style==='desert'||style==='highlands'&&rand()<.21)rock(x,y,z,rand()*2.6+.7);
   else tree(x,y,z,style);
  }
  // Tidy rows on both sides of the bay drive, with gaps for the junctions.
  if(x0<3850&&Math.abs(z0)<size*2){
   for(let x=x0+10;x<x0+size;x+=24)for(const z of [-16,16]){
    if(town||z<z0||z>=z0+size||region.height(x,z)<-.2||!clear(x,z,2.5))continue;
    tree(x,region.height(x,z),z,'coast');
   }
  }
  if(b.index.length){
   const m=new T.Mesh(b.geometry(),mats.objects);m.castShadow=m.receiveShadow=true;add(m);
  }
  region.props.set(key,props);
  return {midx,midz,mills,dispose(){
   for(const o of objects){scene.remove(o);o.geometry.dispose()}
   region.props.delete(key);
  }};
 }

 window.buildLand=function(scene,region){
  const loaded=new Map(),mats={
   grass:new T.MeshLambertMaterial({map:grain(),vertexColors:true}),
   objects:new T.MeshLambertMaterial({map:atlas(),vertexColors:true,alphaTest:.45,side:T.DoubleSide}),
   water:water(scene.fog)
  };
  const rotor=new Batch();
  for(let k=0;k<3;k++){
   const a=k*TAU/3,dx=Math.cos(a),dy=Math.sin(a);
   const p=(u,v)=>[u*dx-v*dy,u*dy+v*dx,0];
   rotor.face(p(0,-.51),p(29,-.2),p(27,.64),p(5,1.4),0xfffdf5);
  }
  rotor.box(0,-1.7,0,3.4,3.4,2.1,0x9eabad);
  const fan=new T.InstancedMesh(rotor.geometry(),mats.objects,80);
  fan.frustumCulled=false;fan.count=0;scene.add(fan);
  const matrix=new T.Matrix4();
  let prevX=NaN,prevZ=NaN,pending=[];
  function queue(x,z){
   const cx=Math.floor((x-720)/size),cz=Math.floor(z/size);
   pending=[];
   for(const [key,tile] of loaded){
    if((tile.midx-x)**2+(tile.midz-z)**2>790**2){
     tile.dispose();loaded.delete(key);
    }
   }
   for(let i=Math.max(-1,cx-4);i<=cx+4;i++)for(let j=cz-4;j<=cz+4;j++){
    const key='land:'+i+':'+j;
    if(loaded.has(key)||i===-1&&Math.abs(j+.5)*size<624)continue;
    const dx=720+(i+.5)*size-x,dz=(j+.5)*size-z,d2=dx*dx+dz*dz;
    if(region.inMetro(x+dx,z+dz,-size*.5))continue;
    if(d2<675**2)pending.push({i,j,key,d2});
   }
   pending.sort((a,b)=>b.d2-a.d2);
   prevX=x;prevZ=z;
  }
  return function updateLand(dt,x,z,time,c){
   if(c){
    mats.water.uniforms.light.value=(1-.96*c.night)*(1-.58*c.cloud);
    if(c.sun)mats.water.uniforms.sun.value.copy(c.sun);
   }
   mats.water.uniforms.clock.value=time||0;
   const jumped=!Number.isFinite(prevX)||(x-prevX)**2+(z-prevZ)**2>300**2;
   if(jumped||(x-prevX)**2+(z-prevZ)**2>36**2)queue(x,z);
   // Teleports need immediate local colliders. Ordinary streaming amortizes work.
   let budget=jumped?25:2;
   while(pending.length&&budget-->0){
    const {key,i,j}=pending.pop();
    loaded.set(key,createTile(scene,region,key,i,j,mats));
   }
   fan.count=0;
   for(const tile of loaded.values())for(const [a,b,c] of tile.mills){
    matrix.makeRotationZ((time||0)*.87+a);matrix.setPosition(a,b,c);fan.setMatrixAt(fan.count++,matrix);
   }
   fan.visible=fan.count>0;if(fan.visible)fan.instanceMatrix.needsUpdate=true;
  };
 };
})();
