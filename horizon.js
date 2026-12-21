// Dynamic coastal sky. Two wind-driven cloud decks projected in world space.
(function(){
'use strict';
const T=THREE;
window.makeHorizon=function(scene,renderer,camera) {
 let seed=44211;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const sun=new T.Vector3(-.395,.163,-.905).normalize();
 // Store both components of the domain warp together. Mipmaps also
 // filter the two samples together as the clouds approach the horizon.
 const cells=new Uint8Array(256*256*2);
 for(let i=0;i<cells.length;i+=2)cells[i]=rand()*256;
 for(let i=0;i<65536;i++){
  const j=((i+72)&255)+((i+72*256)&65280);
  cells[i*2+1]=cells[j*2];
 }
 const noise=new T.DataTexture(cells,256,256,T.RGFormat);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;
 noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;
 noise.generateMipmaps=true;
 noise.needsUpdate=true;
 const sky=new T.Mesh(new T.SphereGeometry(880,48,26),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{
   sun:{value:sun},pattern:{value:noise},clock:{value:0},night:{value:0},warm:{value:1},
   cloud:{value:0},mist:{value:0},flash:{value:0},origin:{value:new T.Vector2()},lightMode:{value:false},
   directDisplay:{value:false}
  },
  vertexShader:`
   varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
  varying vec3 dir;
  uniform vec3 sun;
  uniform vec2 origin;
  uniform bool lightMode,directDisplay;
  uniform sampler2D pattern;
  uniform float clock,night,warm,cloud,mist,flash;
  vec2 field(vec2 p){
   vec2 f=fract(p);
   // Ease the interpolation over each cell and filter distant bands.
   return texture2D(pattern,(floor(p)+f*f*(3.-2.*f)+.5)/256.).rg;
  }
  float n(vec2 p){return field(p).x;}
  const mat2 spin=mat2(1.68,1.21,-1.21,1.68);
  float mass(vec2 q){
   return .50*n(q)+.27*n(spin*q)+.14*n(spin*spin*q);
  }
  void main(){
   vec3 d=normalize(dir);
   float h=max(d.y,0.), l=clamp(dot(d,sun),0.,1.), dist=length(sun-d);
   float facing=l*l*l*l*l;
   vec3 horizon=mix(vec3(.92,.75,.71),vec3(1.,.765,.53),facing);
   vec3 blue=mix(vec3(.30,.56,.79),vec3(.075,.227,.475),smoothstep(.20,.93,h));
   vec3 c=mix(horizon,blue,smoothstep(.0,.53,sqrt(h*sqrt(h))));
   c+=vec3(.31,.109,.03)*(facing*facing);
   vec3 noon=mix(vec3(.83,.90,.96),vec3(.073,.331,.681),smoothstep(0.,.87,pow(h,.58)));
   noon+=vec3(.15,.12,.075)*facing;
   c=mix(noon,c,warm);
   vec3 midnight=mix(vec3(.147,.187,.284),vec3(.015,.034,.094),smoothstep(0.,.54,pow(h,.62)));
   float moon=distance(d,-sun);
   if(night>0.){
    vec2 uv=d.xz/(h+1.)*370.;
    float seed=texture2D(pattern,(floor(uv)+.5)/256.,-8.).r;
    float star=smoothstep(.979,1.,seed)*(1.-smoothstep(.02,.31,length(fract(uv)-.5)));
    midnight+=vec3(.64,.79,1.)*(.28*exp(-12.*moon)+.82*(1.-smoothstep(.012,.014,moon))+.62*star*smoothstep(.08,.35,h));
   }
   c=mix(c,midnight,night);
   vec3 cover=mix(vec3(.77,.809,.85)-.28*h,vec3(.13,.175,.25)-.11*h,night);
   c=mix(c,cover,cloud*.83);
   if(d.y>0.0){
    // Approximate the intersection with a gently curved cloud shell.
    vec2 ray=d.xz/(.5*h+sqrt(.25*h*h+.00072));
    vec2 cirrus=(ray+origin*.21)*vec2(.91,3.46)+vec2(clock*.005,14.);
    float veil=smoothstep(.53,.87,.68*n(cirrus)+.32*n(2.31*cirrus));
    vec3 haze=mix(vec3(.94,.966,1.),vec3(1.,.81,.73),warm);
    c=mix(c,haze,.36*veil*(1.-cloud)*(1.-night)*smoothstep(.01,.29,h));
    vec2 p=(ray+origin)*vec2(1.85,2.65)+vec2(30.+clock*.014,103.5-clock*.004);
    vec2 warp=field(p*.71)-.5;
    p+=.64*warp;
    float body=mass(p);
    float depth=body+.045;
    vec2 towards=mix(sun.xz,-sun.xz,night)*vec2(.51,.71);
    float lit;
    if(lightMode){
     lit=.5*n(p+towards)+.205;
    }else{
     vec2 detail=spin*spin*spin*p;
     depth+=.06*n(detail)+.03*n(spin*detail)-.045;
     lit=mass(p+towards);
    }
    // Gaps on the illuminated side admit light. Thick centers absorb it.
    float edge=clamp(.34+3.6*(body-lit),0.,1.);
    float bulk=smoothstep(.53-.32*cloud,.8-.19*cloud,depth);
    float coverage=smoothstep(.51-.33*cloud,.648-.29*cloud,depth)*smoothstep(.009,.103,h);
    float sunset=warm*(1.-cloud);
    vec3 bright=mix(vec3(.992,.991,.994),vec3(1.,.762,.62),sunset);
    vec3 dark=mix(vec3(.58,.67,.77),vec3(.50,.43,.565),sunset);
    vec3 vapor=mix(bright,dark,clamp(.17+.78*bulk-.47*edge+.33*cloud,0.,1.));
    vapor*=1.-cloud*(.13+.18*bulk);
    vapor+=bright*edge*(.12+.22*facing)*(1.-.87*cloud);
    vec3 dim=mix(vec3(.156,.18,.245),vec3(.044,.068,.126),bulk);
    vapor=mix(vapor,dim+vec3(.264,.32,.41)*edge*exp(-5.*moon)*(1.-cloud),night);
    c=mix(c,vapor,coverage*.965);
    float glow=(1.-cloud*.96)*(1.-night)*(1.-coverage*(.28+.59*bulk));
    vec3 halo=mix(vec3(.90,.945,1.),vec3(1.,.55,.24),warm);
    c+=glow*halo*(.143*facing*facing*facing+.29*exp(-6.*dist)+.41*exp(-23.*dist));
    c=mix(c,vec3(1.,1.,.964),glow*(1.-smoothstep(.013,.016,dist)));
   }
   c=mix(c,mix(vec3(.766,.81,.86),vec3(.13,.164,.235),night),mist);
   c+=vec3(.38,.428,.5)*flash*(1.-h*.45);
   // The sky palette is already display encoded. Only convert the output
   // for offscreen targets (wet road reflections) or non-sRGB displays.
   if(directDisplay){gl_FragColor=vec4(c,1.);return;}
   vec3 linearRGB=mix(pow((c+.055)/1.055,vec3(2.4)),c/12.92,lessThanEqual(c,vec3(.04045)));
   gl_FragColor=vec4(linearRGB,1.);
   #include <colorspace_fragment>
  }`
 }));
 sky.onBeforeRender=r=>{
  sky.material.uniforms.directDisplay.value=!r.getRenderTarget()&&r.outputColorSpace===T.SRGBColorSpace;
 };
 sky.renderOrder=150;sky.frustumCulled=false;scene.add(sky);
 scene.background=new T.Color(0xf9d5b5);
 scene.fog=new T.FogExp2(0xffd8bf,.0035);
 const hemi=new T.HemisphereLight(0xfff3fa,0xb3a0ac,1.77);
 const key=new T.DirectionalLight(0xffdfb3,2.58);
 scene.add(hemi,key,key.target);
 key.castShadow=true;
 key.shadow.mapSize.set(1536,1536);
 const cam=key.shadow.camera;
 // The sun and moon both pass near the zenith. A horizontal up vector
 // keeps the shadow camera basis well-defined at noon and midnight.
 cam.up.set(0,0,-1);
 Object.assign(cam,{left:-40,right:40,top:40,bottom:-40,near:2,far:235});cam.updateProjectionMatrix();
 key.shadow.bias=-.00022;key.shadow.normalBias=.029;key.shadow.radius=2;
 const right=new T.Vector3(),vertical=new T.Vector3(),local=new T.Vector3();
 let level=0;
 function focusShadow(x,z,yaw,split){
  const pressure=renderer.pacificPressure||0;
  // Separate thresholds for reducing and recovering resolution avoid
  // repeated target reallocations around a single frame-rate threshold.
  if(pressure>=.72)level=2;
  else if(pressure<=.12)level=0;
  else if((pressure>=.27&&level===0)||(pressure<.49&&level===2))level=1;
  const ultra=renderer.pacificQuality==='Ultra';
  const tier=ultra?Math.min(2,level+Number(split)):2;
  const resolution=Math.min(renderer.capabilities.maxTextureSize,tier===0?3072:tier===1?2048:1536);
  const extent=ultra?40-4*tier:40;
  const shadow=key.shadow;
  if(shadow.mapSize.width!==resolution){
   shadow.map?.dispose();
   shadow.map=null;
   shadow.mapSize.set(resolution,resolution);
   shadow.needsUpdate=true;
  }
  if(cam.right!==extent){
   cam.left=cam.bottom=-extent;cam.right=cam.top=extent;
   cam.updateProjectionMatrix();
  }
  // Snap in light space, not on the street axes. Work relative to a
  // nearby 256 m tile so the changing sun angle can't amplify jitter
  // kilometres from the origin. Each split camera gets its own projection.
  const target=key.target.position;
  target.set(x-14*Math.sin(yaw),camera.position.y-2,z-14*Math.cos(yaw));
  local.set(target.x-256*Math.round(x/256),target.y,target.z-256*Math.round(z/256));
  right.crossVectors(cam.up,sunlight).normalize();
  vertical.crossVectors(sunlight,right);
  const step=2*extent/resolution,r=local.dot(right),v=local.dot(vertical);
  target.addScaledVector(right,Math.round(r/step)*step-r);
  target.addScaledVector(vertical,Math.round(v/step)*step-v);
  key.position.copy(target).addScaledVector(sunlight,129);
 }
 // Seamless panoramic reflection rig. Bright sky gaps, shaded towers and shops.
 const panorama=document.createElement('canvas');panorama.width=1536;panorama.height=768;
 const g=panorama.getContext('2d');
 const grad=g.createLinearGradient(0,0,0,768);
 ['#3472cb','#85c9ff','#fff6e4','#ffc999','#a3908a','#4b4652','#252431'].forEach((c,i)=>grad.addColorStop([0,.28,.444,.49,.511,.531,1][i],c));
 g.fillStyle=grad;g.fillRect(0,0,1536,768);
 for(let j=0;j<48;j++){
  const x=rand()*1536,h=(rand()**2*250+20)*(x>850?.38:1),w=rand()*56+16;
  g.fillStyle=['#484859','#a67d66','#93807a','#2b303b','#afa09a'][j%5];
  g.fillRect(x,386-h,w,h);
  g.fillStyle='#fbfbff';
  g.fillRect(x,386-h,2,h);
  for(let a=1;a<h;a+=9){
   g.fillStyle=rand()>.7?'#d8b99b':'#4f5a6d';
   g.fillRect(x+2,386-a,w-3,4);
  }
 }
 const env=new T.CanvasTexture(panorama);
 env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;scene.environment=env;
 // Distant ridges recede in layers behind the city's perimeter.
 const sunlight=new T.Vector3(-.54,.39,-.77).normalize();
 const ridgeLight={
  direction:{value:sunlight},shade:{value:new T.Color()},rock:{value:new T.Color()},
  atmosphere:{value:scene.fog.color},haze:{value:0},sunStrength:{value:1}
 };
 const mountain=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:ridgeLight,
  vertexShader:`
   attribute vec3 strata;
   uniform vec3 direction,shade,rock,atmosphere;
   uniform float haze,sunStrength;
   varying vec3 tint;
   void main(){
    float light=max(0.,dot(normal,direction));
    vec3 slope=mix(shade,rock,.08+.87*light*sunStrength)*strata.z;
    float air=mix(.60,.06,strata.x)+strata.y;
    tint=mix(slope,atmosphere,mix(min(air,.96),1.,haze));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 tint;
   void main(){
    gl_FragColor=vec4(tint,1.);
    #include <colorspace_fragment>
   }`
 });
 for(let layer=0;layer<3;layer++){
  const verts=[],cols=[],idx=[];
  const radius=680-layer*82;
  const bands=6, segments=720;
  const height=a=>(53+15*Math.sin(7*a+layer)+13*Math.sin(12*a+layer*9)
      +5*Math.sin(43*a)+2*Math.sin(87*a+layer)+Math.sin(213*a+layer)-10*layer)
        *T.MathUtils.smoothstep(Math.cos(a),-.93,-.39);
  for(let i=0;i<=segments;i++){
   const a=i/segments*Math.PI*2;
   const x=Math.cos(a),z=Math.sin(a);
   const h=height(a)+.96*Math.sin(a*287+layer)+rand()*.7;
   // The foothills slope toward the city. Vary the ridge direction and
   // lighting down the slope so gullies stay visible in the sunset haze.
   for(let j=0;j<=bands;j++){
    const t=j/bands,r=radius-64*(1-t),u=a+(1-t)*.032*Math.sin(12*a+layer);
    const y=-10+(h+10)*t+Math.sin(t*Math.PI)*(6*Math.sin(49*u)+2*Math.cos(135*u)+1.3*Math.sin(211*u+4*t));
    verts.push(x*r,y,z*r);cols.push(layer*.5,Math.pow(1-t,1.7)*.80,.87+.18*rand());
    if(i&&j){const k=i*(bands+1)+j;idx.push(k-2-bands,k-1-bands,k-1,k-1,k-1-bands,k)}
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('strata',new T.Float32BufferAttribute(cols,3));geo.setIndex(idx);
  geo.computeVertexNormals();
  const ridge=new T.Mesh(geo,mountain);
  sky.add(ridge);
 }
 const tint=new T.Color(),tint2=new T.Color();
 const el=document.querySelector('#bloom'),pos=new T.Vector3();
 return function(x,z,yaw,clock,c){
  const {night,cloud,angle,alt,warm,flash}=c;
  const split=!!renderer.getScissorTest?.();
  const mist=Math.min(.94,c.fog*66);
  // The orbit and light direction wrap continuously at midnight.
  const az=.41+.82*Math.sin(1.407-angle);
  // Horizontal projection must follow cos(angle) so the sun rises,
  // reaches the zenith and sets on the other side of the water.
  const projection=-Math.cos(angle);
  sun.set(-Math.sin(az)*projection,alt,-Math.cos(az)*projection).normalize();
  c.sun=sun;
  const daylight=1-night;
  const direct=daylight*(1-cloud*.93);
  sunlight.copy(sun).multiplyScalar(alt<-.16?-1:1);
  // Lengthen low sun shadows continuously, limiting the grazing angle
  // to keep the nearest caster volume useful around sunrise and sunset.
  sunlight.y=Math.sqrt(.052+.948*alt*alt);sunlight.normalize();
  focusShadow(x,z,yaw,split);
  key.color.setHex(0xfff5df).lerp(tint.setHex(0xffdfb3),warm).lerp(tint.setHex(0x93baff),night);
  // Fade through twilight before the moon takes over casting shadows.
  const moonlight=T.MathUtils.smoothstep(-alt,.16,.33)*(1-.65*cloud);
  key.intensity=2.58*direct+.49*moonlight+flash*1.4;
  hemi.color.setHex(0xe9f4ff).lerp(tint.setHex(0xfff3fa),warm).lerp(tint.setHex(0xc6d8ed),cloud).lerp(tint.setHex(0x94b8ff),night);
  hemi.groundColor.setHex(0xa8a4a2).lerp(tint.setHex(0xb9a098),warm).lerp(tint.setHex(0x929cac),cloud).lerp(tint.setHex(0x605880),night);
  hemi.intensity=(1.77-.44*cloud)*daylight+.48*night+.17*(night-moonlight)+flash*2.3;
  const fog=scene.fog;
  fog.color.setHex(0xcfe5f4).lerp(tint.setHex(0xffd8bf),warm).lerp(tint.setHex(0xb6c5d6),cloud).lerp(tint.setHex(0x232f48),night);
  fog.color.lerp(tint2.setHex(0xc9deff),flash*.32);
  fog.density=.0035+c.fog+.00065*night;
  ridgeLight.shade.value.setHex(0x54697b).lerp(tint.setHex(0x725d77),warm).lerp(tint.setHex(0x10172a),night);
  ridgeLight.rock.value.setHex(0x98a49b).lerp(tint.setHex(0xe9ab8c),warm).lerp(tint.setHex(0x273958),night);
  ridgeLight.sunStrength.value=Math.min(1,direct+.7*moonlight+flash);
  ridgeLight.haze.value=T.MathUtils.smoothstep(mist,.01,.45);
  const u=sky.material.uniforms;
  u.origin.value.set(x/1250,z/1250);u.lightMode.value=renderer.pacificQuality==='Light'||level===2;
  u.night.value=night;u.cloud.value=cloud;u.warm.value=warm;u.mist.value=mist;u.flash.value=flash;
  sky.position.copy(camera.position);sky.material.uniforms.clock.value=clock;
  pos.copy(camera.position).addScaledVector(sun,40).project(camera);
  if(!split&&pos.z<1&&pos.z>0&&x<17&&Math.abs(pos.x)<1.2&&Math.abs(pos.y)<1.3&&direct>0){
   el.style.left=(pos.x*50+50)+'%';el.style.top=(50-pos.y*50)+'%';
   el.style.opacity=String(direct*direct);
  }else if(el.style.opacity!=='0')el.style.opacity='0';
 };
};
})();
