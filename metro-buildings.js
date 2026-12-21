// Hydrated Sea • commercial podiums and high-rise facades in local metres.
(function(){
 'use strict';
 const T=THREE, S=2048;
 const windowTile=n=>[(n%4)*512,Math.floor(n/4)*512,512,512];
 const storefront=n=>[(n%4)*512,1024+Math.floor(n/4)*128,512,128];
 const poster=n=>[n*128,1536,128,512];
 const metal=[1930,1540,42,42],strip=[1985,1540,42,42];
 const shops=['MONO  /  LAB','E A S T   8','ALTO   BANK','KUMA   KITCHEN',
  'OASIS   TEA','TEN   WEST','LOOP   RECORDS','PIER   &   CO.',
  'DUSK   BAR','HANA  FLORAL','BAY   HOTEL','SEVEN   STORE',
  'SOL   OPTICS','ART   HAUS','JUNIPER','DRIFT   COFFEE'];
 const signs=['NOVA','MUSE','HORIZON','ECHO','VERTEX','SEVEN','RAY','KIN',
  'VECTOR','FLUX','CURRENT','TIDE','OPAQUE','HALO','COVE'];
 function generator(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 }
 function facadeMap(mainland){
  const g=document.createElement('canvas').getContext('2d');
  g.canvas.width=g.canvas.height=S;
  const rng=generator(331),pick=a=>a[Math.floor(rng()*a.length)];
  const fill=(x,y,w,h,style)=>{g.fillStyle=style;g.fillRect(x,y,w,h)};
  function fade(x,y,w,h,a,b){
   const c=g.createLinearGradient(0,y,0,y+h);
   c.addColorStop(0,a);c.addColorStop(1,b);fill(x,y,w,h,c);
  }
  // Alpha carries the glass and lit-surface masks. The mesh stays opaque.
  function mask(x,y,w,h,opacity){
   g.globalCompositeOperation='destination-out';
   fill(x,y,w,h,'rgba(0,0,0,'+opacity+')');
   g.globalCompositeOperation='source-over';
  }
  function lettering(txt,x,y,size,w,color){
   g.textAlign='center';g.textBaseline='middle';
   g.fillStyle=color;g.font='bold '+size+'px Arial';g.fillText(txt,x,y,w);
  }
  const styles=[
   ['#1a222c','#526e86','#233446',1,3],['#252930','#635f64','#1d2330',2,10],
   ['#7f8580','#607f89','#263e47',3,6],['#2c3543','#416687','#152537',1,5],
   ['#20252f','#425360','#212330',1,12],['#564d43','#756f66','#2b3037',2,5],
   ['#454b59','#6b889e','#283449',3,4],['#b3a894','#677074','#303437',4,8]];
  if(mainland){
   styles[5]=['#9d553c','#627682','#282e38',6,10];
   styles[7]=['#dcc49f','#577385','#2a333e',6,12];
  }
  for(let n=0;n<8;n++){
   const [wall,lit,dark,b,border]=styles[n];
   g.setTransform(1,0,0,1,...windowTile(n).slice(0,2));
   fill(0,0,512,512,wall);
   if(mainland&&(n===5||n===7)){
    const w=n===5?11:32,h=n===5?4:12;
    for(let y=0;y<512;y+=h){
     fill(0,y,512,.67,'#efd7bf73');
     for(let x=y%(2*h)?w*.5:0;x<512;x+=w){
      fill(x,y,.67,h,'#e7dac286');
      fill(x+1,y+1,Math.min(w-1,511-x),h-1,'rgba(26,28,39,'+rng()*.12+')');
     }
    }
   }
   for(let y=0;y<512;y+=64){
    fill(0,y,512,2,'#c8d7ea70');
    fill(0,y+2,512,2,'#12172097');
    if(n===1||n===4){
     fill(0,y+7,512,1,'#dad4c26a');
     for(let x=0;x<512;x+=128)fill(x+6,y+7,109,1,'#f2d09e');
    }
    for(let x=0;x<512;x+=32){
     const xx=x+b,yy=y+border+1,w=32-b*2,h=62-border*2;
     const inside=rng()<(n===3?.045:.12);
     fade(xx,yy,w,h,inside?'#ffdd9c':lit,inside?'#956244':dark);
     fill(xx,yy,w,h,'rgba(18,24,34,'+rng()*.39+')');
     if(rng()<.37){
      const blind=Math.floor(rng()*h*.75);
      fill(xx,yy,w,blind,'#bab5ad66');
      for(let j=1;j<blind;j+=3)fill(xx,yy+j,w,1,'#1114255c');
     }
     if(inside){
      fill(xx+5,yy+h*.26,w-10,2,'#fffadf');
      for(let j=0;j<4;j++)fill(xx+rng()*(w-3),yy+h,3,-rng()*10,'#130e149d');
     }
     if(n%3===2)fill(xx,yy+Math.round(h*.4),w,1,'#17202b');
     if(mainland&&(n===5||n===7)){
      fill(xx-2,yy+h,w+4,3,'#d8c5a7');
      fill(xx-2,yy+h+3,w+4,2,'#35261e7b');
      fill(xx+w*.5,yy,1,h,'#252f35');
      fill(xx,yy+h*.33,w,2,'#252f35');
     }
     fill(xx,yy,w,2,'#111c2daa');
     fill(x,yy,1,h,'#c9e2ea88');
     mask(xx,yy,w,h,inside?.89:.5);
    }
   }
  }
  const accents=['#efcf99','#57ddda','#e7efff','#ff7f58','#f4cb66','#eebdb2','#ff5e50','#82caff'];
  for(let n=0;n<16;n++){
   g.setTransform(1,0,0,1,...storefront(n).slice(0,2));
   const color=accents[n%8],cool=n%3===2;
   fill(0,0,512,128,'#17212b');
   for(let i=0;i<8;i++){
    const x=i*64;
    fade(x+3,34,58,88,cool?'#677988':'#976a4f','#171d27');
    for(let j=0;j<3;j++){
     const y=71+j*15;
     fill(x+4,y,56,3,'#161412');fill(x+4,y+3,56,1,'#cebda8');
     for(let m=0;m<9;m++)fill(x+5+m*6,y,4,-4-rng()*8,pick(['#e9d5ab','#725956','#756450','#252a35','#92a7af']));
    }
    fill(x+9,46,45,2,'#fff5d7');fill(x+16,50,31,1,'#ffcc87');
    fade(x+3,34,58,88,'#1c273856','#0a131d93');
    if(i===3||i===4){
     fill(x+5,54,54,68,'#101728ac');
     fill(x+5,55,54,2,'#ccc3a9');fill(x+(i===3?52:9),78,2,21,'#edd6ac');
    }else if(i===1||i===6){
     fill(x+18,61,28,38,color);
     lettering(i===1?'24':'08',x+32,75,17,24,'#192536');
     fill(x+22,89,20,2,'#17202a');
    }
    fill(x+1,34,1,88,'#8e969d');
    mask(x+3,34,58,88,.53);
   }
   fill(0,0,512,34,['#211f27','#293342','#482629','#183236'][n%4]);
   fill(0,32,512,2,color);
   g.shadowColor=color;g.shadowBlur=6;
   lettering(shops[n],256,17,23,436,color);g.shadowBlur=0;
   mask(1,1,510,33,.84);
  }
  for(let i=0;i<15;i++){
   const fg=i%3===1?'#152233':'#fff6d9';
   const bg=['#2d498a','#fcb541','#a03b38','#007780','#dcd6c7','#341e70','#171e2b','#f59880','#20639f','#ba3550','#6cdce2','#152132','#158b95','#ff966d','#302635'][i];
   const accent=accents[(i+1)%8];
   g.setTransform(1,0,0,1,i*128,1536);g.save();
   g.beginPath();g.rect(0,0,128,512);g.clip();
   fade(0,0,128,512,bg,i%3===1?'#e8d9bd':'#132231');
   fill(10,17,108,1,fg);lettering('S E A    /   '+(20+i),64,36,12,107,fg);
   g.strokeStyle=accent;g.lineWidth=3;
   for(let k=0;k<17;k++){
    g.beginPath();
    if(i%3===0)g.ellipse(64,144+k*4,60-k*3,70,.41*k,0,Math.PI*2);
    if(i%3===1){g.moveTo(-3,120+k*8);g.lineTo(62,64+k*8);g.lineTo(135,129+k*8)}
    if(i%3===2)g.arc(37+k*4,130,5+k*5,0,Math.PI*2);
    g.stroke();
   }
   if(i%2===1){
    g.save();g.translate(64,353);g.rotate(-Math.PI/2);
    lettering(signs[i],0,0,63,186,fg);g.restore();
   }else{
    lettering(signs[i],64,296,36,116,fg);
    lettering('PORT   DISTRICT',64,327,11,106,fg);
    lettering('0'+(i%8+1),64,414,82,110,accent);
   }
   fill(8,474,112,1,fg);lettering('E D I T I O N',64,491,12,100,fg);
   mask(0,0,128,512,.9);
   g.restore();
  }
  g.resetTransform();fill(1920,1536,128,512,'#fff');mask(1980,1536,62,512,.91);
  const tex=new T.CanvasTexture(g.canvas);
  tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;
  return tex;
 }
 // A soft line of distant buildings closes long sightlines between street
 // blocks. Follow each camera independently, including the reflected pass.
 // Looking out of town the strip dissolves to reveal the actual coastline.
 function distanceLayer(group,mainland){
  const g=document.createElement('canvas').getContext('2d');
  g.canvas.width=2048;g.canvas.height=256;
  const rnd=generator(7841);
  const haze=g.createLinearGradient(0,0,0,256);
  haze.addColorStop(0,'#eef5ff00');haze.addColorStop(.46,'#eef5ff5e');
  haze.addColorStop(.74,'#eef5fff7');haze.addColorStop(1,'#eef5ffff');
  g.fillStyle=haze;g.fillRect(0,0,2048,256);
  for(let layer=0;layer<2;layer++){
   for(let x=0;x<2048;){
    const w=10+Math.floor(rnd()*32),h=Math.floor(28+rnd()**2*96+layer*18);
    const top=231-h;
    g.fillStyle=layer?'#465769':'#8092a5';
    g.fillRect(x,top,w,256-top);
    g.fillRect(x+w*.23,top-5,w*.56,6);
    if(rnd()>.6)g.fillRect(x+w*.55,top-18,1,15);
    g.fillStyle='#d6d9df55';g.fillRect(x,top,w*.18,h);
    for(let y=top+4;y<225;y+=5){
     g.fillStyle='#16253d33';g.fillRect(x,y,w,2);
     if(rnd()>.8){g.fillStyle='#ffe8af';g.fillRect(x+2,y,3,1)}
    }
    x+=w+Math.floor(rnd()*8);
   }
  }
  const map=new T.CanvasTexture(g.canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
  const mat=new T.MeshBasicMaterial({map,side:T.BackSide,transparent:true,depthWrite:false});
  mat.onBeforeCompile=shader=>{
   shader.uniforms.metroLimit={value:mainland?2080:1040};
   shader.vertexShader='varying float cityDepth;uniform float metroLimit;\n'+shader.vertexShader
    .replace('#include <begin_vertex>',`
     vec3 observer=cameraPosition-modelMatrix[3].xyz;
     vec3 transformed=position+observer;
     vec2 edge=abs(transformed.xz);
     cityDepth=smoothstep(0.,165.,metroLimit-max(edge.x,edge.y));`)
    .replace('#include <fog_vertex>',`
     #ifdef USE_FOG
      vFogDepth=397.;
     #endif`);
   shader.fragmentShader='varying float cityDepth;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    diffuseColor.a*=cityDepth;
    #include <opaque_fragment>`);
  };
  const band=new T.Mesh(new T.CylinderGeometry(435,435,168,96,1,true).translate(0,67,0),mat);
  band.frustumCulled=false;band.renderOrder=-10;group.add(band);
 }
 function facadeMaterial(state,mainland,detail,skyBase,skyDelta){
  const mat=new T.MeshLambertMaterial({map:facadeMap(mainland),vertexColors:true});
  mat.onBeforeCompile=shader=>{
   shader.uniforms.metroWeather={value:state};
   shader.uniforms.metroDetail={value:detail};
   shader.uniforms.metroSkyBase={value:skyBase};
   shader.uniforms.metroSkyDelta={value:skyDelta};
   shader.fragmentShader='uniform vec3 metroWeather,metroSkyBase,metroSkyDelta;uniform vec2 metroDetail;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float nightfall=metroWeather.x;
    float glassFactor=1.-smoothstep(.04,.29,abs(diffuseColor.a-.5));
    float panelLight=1.-smoothstep(.16,.36,diffuseColor.a);
    // All three views use rigid camera rotations. Reflecting the unit eye
    // vector in world space keeps the same direction and reuses both axes
    // for the room projection. Opaque trim never needs the glass math.
    vec3 glassSky,glassRay,look,wn;
    float eyeDot;
    if(glassFactor>0.){
     vec3 eyeVector=normalize(vViewPosition);
     eyeDot=dot(normal,eyeVector);
     look=eyeVector*mat3(viewMatrix);
     wn=normal*mat3(viewMatrix);
     glassRay=2.*eyeDot*wn-look;
     float rim=1.-clamp(eyeDot,0.,1.);
     float r=glassRay.y;
     float gap=sin(glassRay.x*13.+glassRay.z*7.)+.43*sin(glassRay.z*27.-glassRay.x*21.);
     float horizon=smoothstep(.09,.27,r+.19*gap);
     glassSky=metroSkyBase+metroSkyDelta*smoothstep(.04,.76,r);
     outgoingLight+=glassFactor*glassSky*(.18+.46*rim*rim*rim)*(.085+.84*horizon);
    }
    outgoingLight+=diffuseColor.rgb*panelLight*mix(.42,1.85,nightfall);
    if(vMapUv.y<.5 && vMapUv.y>.25)
      outgoingLight+=glassFactor*(diffuseColor.rgb*.95+vec3(.037,.016,.004))*nightfall;
    if(metroDetail.x>.5 && vViewPosition.z<123.){
     float nearFade=1.-smoothstep(57.,123.,vViewPosition.z);
     vec2 pixel=vec2(vMapUv.x,1.-vMapUv.y)*2048.;
     if(glassFactor>.27 && vMapUv.y>.25){
      // Trace the ray inside a shallow box behind the window. Parallax
      // reveals a side wall, recessed light or sill as the car passes.
      bool shop=vMapUv.y<.5;
      vec2 unitSize=shop?vec2(64.,128.):vec2(32.,64.);
      vec2 windowUV=fract(pixel/unitSize);
      windowUV.y=shop?(windowUV.y-.2656)*1.455:windowUV.y;
      vec2 slope=vec2(look.z*wn.x-look.x*wn.z,look.y)*vec2(1.21,.72)/max(.14,eyeDot);
      vec2 toEdge=(step(vec2(0.),slope)-windowUV)/(slope+vec2(.00001));
      float roomDepth=min(1.,min(toEdge.x,toEdge.y));
      vec2 wall=windowUV+roomDepth*slope;
      float roomID=fract(dot(floor(pixel/unitSize),vec2(.721,.419)));
      float ceiling=1.-smoothstep(.01,.035,abs(wall.y-.12));
      float fixture=ceiling*step(.18,wall.x)*step(wall.x,.82)*step(.999,roomDepth);
      float frame=1.-smoothstep(.009,.032,abs(wall.x-.53));
      float shade=mix(.58,1.0,roomDepth)*(1.-.28*frame)*(1.-.21*step(.89,wall.y));
      vec3 light=mix(vec3(.35,.52,.71),vec3(.96,.63,.34),roomID);
      vec3 room=outgoingLight*shade+light*fixture*(.17+.59*nightfall);
      float sheen=max(0.,1.-abs(glassRay.x-.51*glassRay.z-.17)*13.);
      room+=glassSky*(sheen*sheen*sheen*.14);
      outgoingLight=mix(outgoingLight,room,glassFactor*nearFade);
     }else if(panelLight>.5 && vMapUv.y<.25 && pixel.x<1920.){
      // A slow scan of light through the tall outdoor LED displays.
      float wave=fract(pixel.y/512.-metroDetail.y*.12+floor(pixel.x/128.)*.147);
      float band=1.-smoothstep(.0,.14,abs(wave-.5));
      outgoingLight+=diffuseColor.rgb*nearFade*(.12+.67*band);
     }
    }
    #include <opaque_fragment>
   `);
  };
  return mat;
 }

 const ivory=0xffefc8,bronze=0x856a55,ink=0x242933,stone=0x6c7074;
 const accents=[0xffc787,0xa6e4ff,0xf6f5e3,0xf98468,0xe1d1b9,0x72dbc8];
 const trim=[ink,0x484650,0x343d48,bronze,0x323a49,stone];
 const pigment=new Map();
 function meshBuilder(){
  const xyz=[],uv=[],rgb=[],indices=[];
  function quad(a,b,c,d,col=0xffffff,tile=metal,fraction=1){
   const i=xyz.length/3;
   // Roof fans have a shared final point. Emit only their nonzero triangle.
   const triangle=c===d;
   xyz.push(...a,...b,...c);
   if(!triangle)xyz.push(...d);
   if(!pigment.has(col))pigment.set(col,new T.Color(col).toArray());
   const color=pigment.get(col);
   rgb.push(...color,...color,...color);
   if(!triangle)rgb.push(...color);
   const u=(tile[0]+1.5)/S,v=1-(tile[1]+1.5)/S;
   const s=u+(tile[2]-3)*fraction/S,t=v-(tile[3]-3)/S;
   uv.push(u,t,s,t,s,v);indices.push(i,i+1,i+2);
   if(!triangle){uv.push(u,v);indices.push(i,i+2,i+3)}
  }
  // Surface coordinates follow each side clockwise as seen from above.
  function surface(x,z,side){
   const dx=[1,0,-1,0][side],dz=[0,-1,0,1][side];
   const point=(u,y,r)=>[x+dx*u-dz*r,y,z+dz*u+dx*r];
   function item(center,bottom,depth,width,height,thick,col,tile=metal){
    const a=center-width*.5,b=center+width*.5,y=bottom+height,R=depth+thick;
    const bl=point(a,bottom,R),br=point(b,bottom,R),tl=point(a,y,R),tr=point(b,y,R);
    quad(bl,br,tr,tl,col,tile);
    if(thick<=0)return;
    const l=point(a,bottom,depth),r=point(b,bottom,depth),L=point(a,y,depth),B=point(b,y,depth);
    quad(l,bl,tl,L,col);quad(br,r,B,tr,col);
    quad(tl,tr,B,L,col);quad(l,r,br,bl,col);
   }
   return item;
  }
  // A section joins the straight curtain wall to each mitred or curved corner.
  function shell(x,z,width,depth,y,height,radius,style,color=0xffffff,segments=1,cap=false){
   const parts=style===null?1:Math.max(1,Math.round(height/33));
   const tile=style===null?metal:windowTile(style);
   const h=height/parts;
   function facet(x1,z1,x2,z2,span){
    const across=style===null?1:Math.max(1,Math.round(span/31));
    const crop=style===null?1:Math.min(1,span/(31*across));
    const dx=(x2-x1)/across,dz=(z2-z1)/across;
    for(let i=0;i<across;i++){
     const px=x1+dx*i,pz=z1+dz*i;
     for(let j=0;j<parts;j++){
      const py=y+j*h;
      quad([px,py,pz],[px+dx,py,pz+dz],[px+dx,py+h,pz+dz],[px,py+h,pz],color,tile,crop);
     }
    }
    if(cap){
     const top=y+height;
     const center=[x,top,z];
     quad([x1,top,z1],[x2,top,z2],center,center,color);
    }
   }
   for(let side=0;side<4;side++){
    const dx=[1,0,-1,0][side],dz=[0,-1,0,1][side];
    const l=(side%2?depth:width)-radius;
    const r=side%2?width:depth;
    const sx=x-dz*r,sz=z+dx*r;
    let lastX=sx+dx*l,lastZ=sz+dz*l;
    facet(sx-dx*l,sz-dz*l,lastX,lastZ,l*2);
    if(radius<=0)continue;
    for(let j=1;j<=segments;j++){
     const angle=(side+j/segments)*Math.PI*.5;
     const nextX=sx+dx*l+dz*radius+radius*Math.sin(angle);
     const nextZ=sz+dz*l-dx*radius+radius*Math.cos(angle);
     facet(lastX,lastZ,nextX,nextZ,radius*1.5/segments);
     lastX=nextX;lastZ=nextZ;
    }
   }
  }
  function finish(){
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   geom.setIndex(indices);geom.computeVertexNormals();geom.computeBoundingSphere();
   return geom;
  }
  return {surface,shell,finish};
 }
 // North-to-south rows, west-to-east columns. Retail glass type, principal
 // tower style, height factor, cladding, signage and dominant architecture.
 const districts=[
  [2,0,.51,0x466572,0x9ee6f1,'port'],[7,7,.17,0xbab1a0,0xfce4b5,'stone'],
  [5,5,.25,0x714136,0xebbb85,'brick'],[0,2,.66,0x768b9b,0xdde7fb,'port'],
  [7,7,.39,0xdacad0,0xf8c19e,'stone'],[4,0,.87,0x304156,0xa8f1ff,'spire'],
  [2,7,.28,0x6e8774,0xd6ebb2,'stone'],[5,1,.4,0x6d3b32,0xff8252,'brick'],
  [3,3,1.35,0x223952,0x6be3ff,'spire'],[0,6,1.01,0x555054,0xff9763,'spire'],
  [5,5,.35,0x704137,0xffb75f,'brick'],[6,2,.72,0x645947,0xffe498,'port'],
  [7,2,.41,0xd4aa8b,0xffcbba,'stone'],[1,0,.69,0x344655,0xffb682,'port'],
  [5,6,.31,0x5c6044,0xd1efa4,'brick'],[7,5,.21,0xab8262,0xeabc78,'stone']
 ];
 function podium(batch,x,z,seed,rand,district){
  const kind=district?.[5],classic=kind==='brick'||kind==='stone';
  const height=17+(seed%(classic?3:5))*3.9;
  const frame=district?.[3]??trim[seed%trim.length];
  const accent=district?.[4]??accents[(seed*3+2)%accents.length];
  const glass=district?district[seed%4===1?1:0]:[4,1,5,0,2,3,6,7][seed%8];
  const round=seed%3===0;
  const radius=round?4.65:3.1;
  const segments=round?4:1;
  // Dark stone base, half-storey setback, and a wraparound glass arcade.
  batch.shell(x,z,35.84,35.84,-.22,6.7,radius,null,ink,segments);
  batch.shell(x,z,36,36,6.48,height-6.48,radius,glass,0xffffff,segments);
  batch.shell(x,z,36.17,36.17,height-.6,.8,radius,null,frame,segments,true);
  const end=36-radius;
  for(let side=0;side<4;side++){
   const add=batch.surface(x,z,side),n=Math.floor(rand()*16);
   for(let m=0;m<4;m++){
    const u=(m-1.5)*end*.5;
    add(u,.12,35.88,end*.5-.2,5.51,0,0xffffff,storefront((n+5*m)%16));
   }
   // Alternating oversize LED banners leave views down the streets clear.
   const u=(side%2?-1:1)*(end-3.7);
   const h=Math.min(19,height-7);
   if(classic?(seed+side)%5===0:(seed+side)%3!==1){
    add(u,6.63,35.98,5.3,h+.5,.61,ink);
    add(u,6.88,36.62,4.86,h,0,0xffffff,poster((n+side+seed)%15));
   }
   add(0,5.66,35.77,2*end+.32,.91,1.23,frame);
   add(0,5.73,37.015,2*end,.045,0,accent,strip);
   if(classic){
    for(let i=-2;i<=2;i++){
     add(i*end*.46,6.46,35.95,.57,height-6.5,.52,frame);
     add(i*end*.46,height-1.28,35.94,1.08,.71,.68,kind==='stone'?0xe3d5bb:0xa78467);
    }
    add(0,height-.31,35.98,end*2+.3,.53,.92,frame);
   }else if(seed%3!==1){
    for(let y=10.3;y<height-1;y+=3.9){
     add(0,y,35.97,end*2,.26,.34,frame);
     add(0,y+.015,36.32,end*2,.058,0,accent,strip);
    }
   }
   // The first and last pier frame the outer arc.
   for(const f of [-1,1])add(f*end,.1,35.65,.79,5.8,.9,frame);
  }
  return height;
 }
 function skyline(batch,x,z,base,seed,rand,district){
  const focus=Math.max(0,1-Math.hypot(x,z)/1280);
  const kind=seed%7;
  const ordinary=21+Math.floor((rand()**1.32*(80+97*focus)+focus*14)/4)*4;
  const h=district?Math.max(13,ordinary*district[2]):ordinary;
  const style=district?district[seed%4?1:0]:(seed+Math.floor(rand()*8))%8;
  const side=district?.[3]??trim[seed%trim.length];
  const top=base+h;
  const rad=kind===2?8:kind===5?5:2;
  const steps=kind===2?4:1;
  const w=kind===0?15:21+rand()*9,d=kind===1?16:21+rand()*9;
  const px=x+(35-w)*(kind===0?-.94:rand()*1.9-.95);
  const pz=z+(35-d)*(kind===1?-.94:rand()*1.9-.95);
  batch.shell(px,pz,w,d,base,h,rad,style,0xffffff,steps);
  batch.shell(px,pz,w+.26,d+.26,top,1.37,rad,null,side,steps,true);
  if(kind===0||kind===1){
   const ox=kind===0?x+17:px,oz=kind===1?z+17:pz;
   const oh=h*(.51+rand()*.34);
   batch.shell(ox,oz,w,d,base,oh,rad,(style+2)%8);
   batch.shell(ox,oz,w+.15,d+.15,base+oh,.78,rad,null,side,1,true);
  }
  if(kind===4||kind===5){
   for(let n=base+14;n<top-2;n+=kind===4?11:19)
    batch.shell(px,pz,w+.31,d+.31,n,.68,rad,null,side);
  }
  if(kind===3||kind===6){
   for(let s=0;s<4;s++){
    const add=batch.surface(px,pz,s);
    const span=(s%2?d:w)-rad;
    for(let k=-2;k<=2;k++)add(span*k*.492,base,s%2?w-.1:d-.1,.83,h+2,.85,side);
   }
  }
  if(district?.[5]==='spire'){
   for(let i=0;i<3;i++){
    const f=.8-i*.19;
    batch.shell(px,pz,w*f,d*f,top+1.3+i*8,8,rad*f,style,0xffffff,steps,true);
    batch.shell(px,pz,w*f+.2,d*f+.2,top+8.1+i*8,1.2,rad*f,null,side,steps);
   }
   for(let s=0;s<4;s++){
    const add=batch.surface(px,pz,s);
    add(0,base,s%2?w+.8:d+.8,.33,h+1,0,district[4],strip);
   }
   if(seed%3===0)batch.shell(px,pz,.40,.40,top+24,32,0,null,stone);
   return;
  }
  const pent=kind===6||kind===2?11:4;
  batch.shell(px,pz,w*.67,d*.69,top+1.36,pent,rad*.68,kind===6?style:null,kind===6?0xffffff:stone,steps,true);
  if(seed%3===0)batch.shell(px,pz,.39,.39,top+pent,11+rand()*12,0,null,ink);
 }
 // Close inspection details share geometry across all blocks of a style.
 function nearDetails(variant){
  const b=meshBuilder(),accent=accents[variant],frame=trim[variant];
  const end=variant%3===0?31.35:32.9;
  for(let side=0;side<4;side++){
   const add=b.surface(0,0,side);
   for(let i=0;i<4;i++){
    const u=(i-1.5)*end*.5;
    add(u,.13,35.87,end*.5-.1,.14,.34,ink);
    add(u,3.84,35.8,end*.5-.08,.21,.83,frame);
    add(u,3.86,36.638,end*.5-.31,.038,0,accent,strip);
    for(const dir of [-1,1]){
     add(u+dir*2.03,.2,35.85,.13,3.68,.21,stone);
     add(u+dir*.24,1.05,35.87,.045,.97,.115,ivory);
    }
    if((i+variant+side)%2===0){
     add(u,3.61,35.915,7,.2,1.73,ink);
     add(u,3.65,37.65,6.94,.059,0,accent,strip);
     for(const p of [u-2.8,u+2.8])add(p,3.82,37.38,.055,1.98,.05,frame);
    }
    if(i>0){
     const left=(i-2)*end*.5;
     add(left,.08,35.72,.83,5.67,.89,frame);
     add(left,.1,35.76,1.03,.59,.98,ink);
     add(left,1.98,36.62,.085,3.37,0,ivory,strip);
     add(left,5.28,35.68,1.1,.35,1.1,stone);
    }
   }
  }
  return b.finish();
 }
 window.buildMetroBuildings=function(parent,mainland=false){
  const state=new T.Vector3(),detailState=new T.Vector2();
  const skyBase=new T.Vector3(),skyDelta=new T.Vector3(),tint=new T.Vector3();
  const mat=facadeMaterial(state,mainland,detailState,skyBase,skyDelta);
  const group=new T.Group();group.name='Hydrated Sea • towers and retail';
  parent.add(group);
  distanceLayer(group,mainland);
  const trimGeos=trim.map((_,i)=>nearDetails(i));
  const sectors=[];
  function mesh(geom,x,z){
   const m=new T.Mesh(geom,mat);m.position.set(x,0,z);
   m.matrixAutoUpdate=false;m.updateMatrix();
   m.castShadow=m.receiveShadow=true;return m;
  }
  // Only active meshes take part in matrix, camera and shadow traversals.
  // Inactive layouts retain their geometry and can be reattached directly.
  function show(m,visible){
   if(visible){if(!m.parent)group.add(m)}
   else if(m.parent)group.remove(m);
  }
  if(mainland){
   // Five reusable layouts per district, with independently rotated blocks.
   // Geometries remain bounded during travel and no assets need streaming.
   const layouts=new Map();
   for(let ix=0;ix<20;ix++)for(let iz=0;iz<20;iz++){
    const cx=(ix*2-19)*104,cz=(iz*2-19)*104;
    const id=Math.floor(ix/5)+4*Math.floor(iz/5),district=districts[id];
    const key=id*5+(ix+iz*3)%5;
    if(!layouts.has(key)){
     const batch=meshBuilder(),lots=[];
     const rand=generator((key+17)*932939);
     for(const x of [-52,52])for(const z of [-52,52]){
      const seed=Math.floor(rand()*12781);
      const base=podium(batch,x,z,seed,rand,district);
      skyline(batch,x,z,base,seed,rand,district);
      lots.push([x,z,seed%6]);
     }
     layouts.set(key,{lots,geometry:batch.finish()});
    }
    const layout=layouts.get(key);
    const turn=((ix*7+iz*3+iz*ix)%4)*Math.PI*.5;
    const c=Math.round(Math.cos(turn)),s=Math.round(Math.sin(turn));
    const block=mesh(layout.geometry,cx,cz);
    block.rotation.y=turn;block.updateMatrix();
    const detail=layout.lots.map(([x,z,n])=>mesh(trimGeos[n],cx+x*c+z*s,cz-x*s+z*c));
    sectors.push({cx,cz,block,detail});
   }
  }else for(let ix=-10;ix<10;ix+=2)for(let iz=-10;iz<10;iz+=2){
   const batch=meshBuilder(),detail=[];
   const cx=(ix+1)*104,cz=(iz+1)*104;
   for(const dx of [-52,52])for(const dz of [-52,52]){
    const x=cx+dx,z=cz+dz;
    const rand=generator((x+1217)*83743+(z+1547)*109441);
    const seed=Math.floor(rand()*12781);
    const base=podium(batch,x,z,seed,rand);
    skyline(batch,x,z,base,seed,rand);
    detail.push(mesh(trimGeos[seed%6],x,z));
   }
   sectors.push({cx,cz,detail,block:mesh(batch.finish(),0,0)});
  }
  let lastX=Infinity,lastZ=Infinity,otherX=Infinity,otherZ=Infinity,previous='';
  return function update(players,climate,quality,time=0){
   state.set(climate.night||0,climate.cloud||0,climate.warm||0);
   // All panes share a weather-dependent affine gradient. Evaluate its
   // endpoints here, leaving only the view-dependent mix in the shader.
   const warm=state.z*.53,overcast=state.y*.61;
   skyBase.set(.74,.78,.88).lerp(tint.set(.92,.65,.50),warm)
    .lerp(tint.set(.4,.46,.53),overcast).lerp(tint.set(.024,.05,.096),state.x);
   skyDelta.set(-.55,-.36,-.19).multiplyScalar((1-warm)*(1-overcast)*(1-state.x));
   detailState.set(quality==='Ultra'?1:0,time);
   const a=players[0],b=players[1]||a;
   if(!a){group.visible=false;return}
   group.visible=true;
   if(quality===previous&&Math.abs(a.x-lastX)+Math.abs(a.z-lastZ)+Math.abs(b.x-otherX)+Math.abs(b.z-otherZ)<16)return;
   lastX=a.x;lastZ=a.z;otherX=b.x;otherZ=b.z;previous=quality;
   const light=quality==='Light',ultra=quality==='Ultra';
   const far=(light?525:ultra?835:686)**2,near=(light?103:ultra?192:147)**2;
   const d2=(x,z)=>Math.min((x-a.x)**2+(z-a.z)**2,(x-b.x)**2+(z-b.z)**2);
   for(const {cx,cz,detail,block} of sectors){
    const dist=d2(cx,cz);
    show(block,dist<far);
    block.castShadow=dist<305**2;
    for(const m of detail)show(m,dist<300**2&&d2(m.position.x,m.position.z)<near);
   }
  };
 };
})();
