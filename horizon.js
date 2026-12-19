// Dynamic coastal sky. Tileable value noise, projected onto a high cloud layer.
(function(){
'use strict';
const T=THREE;
window.makeHorizon=function(scene,renderer,camera) {
 let seed=44211;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const sun=new T.Vector3(-.395,.163,-.905).normalize();
 const noise=new T.DataTexture(Uint8Array.from({length:256*256},()=>rand()*256),256,256,T.RedFormat);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;
 noise.minFilter=noise.magFilter=T.LinearFilter;
 noise.needsUpdate=true;
 const sky=new T.Mesh(new T.SphereGeometry(880,48,26),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{sun:{value:sun},pattern:{value:noise},clock:{value:0},night:{value:0},warm:{value:1},cloud:{value:0},mist:{value:0},flash:{value:0}},
  vertexShader:`
   varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
  varying vec3 dir;
  uniform vec3 sun;
  uniform sampler2D pattern;
  uniform float clock,night,warm,cloud,mist,flash;
  float n(vec2 p){return texture2D(pattern,p*.00390625).r;}
  float fbm(vec2 q){
    mat2 r=mat2(1.73,1.07,-1.07,1.73);
    float a=n(q)*.49;
    q=r*q;a+=.252*n(q);
    q=r*q;a+=.132*n(q);
    q=r*q;a+=.073*n(q);
    q=r*q;a+=.035*n(q);
    return a;
  }
  void main(){
   vec3 d=normalize(dir);
   float h=max(d.y,0.), l=clamp(dot(d,sun),0.,1.), dist=length(sun-d);
   vec3 horizon=mix(vec3(.91,.78,.75),vec3(1.,.799,.577),pow(l,5.));
   vec3 blue=mix(vec3(.32,.667,.85),vec3(.073,.268,.557),smoothstep(.18,.92,h));
   vec3 c=mix(horizon,blue,smoothstep(.0,.58,pow(h,.79)));
   c+=vec3(.308,.103,.023)*pow(l,9.);
   vec3 noon=mix(vec3(.81,.89,.94),vec3(.08,.39,.74),smoothstep(0.,.79,pow(h,.64)));
   c=mix(noon,c,warm);
   vec3 midnight=mix(vec3(.147,.187,.284),vec3(.015,.034,.094),smoothstep(0.,.54,pow(h,.62)));
   float moon=distance(d,-sun);
   vec2 starUV=d.xz/(d.y+1.02)*420.;
   float star=step(.988,n(floor(starUV)+.5))*(1.-smoothstep(.02,.26,length(fract(starUV)-.5)));
   midnight+=vec3(.64,.79,1.)*(.26*exp(-11.*moon)+.79*(1.-smoothstep(.013,.015,moon))+.64*star*smoothstep(.08,.35,h));
   c=mix(c,midnight,night);
   vec3 cover=mix(vec3(.77,.809,.85)-.28*h,midnight*.85,night);
   c=mix(c,cover,cloud*.83);
   if(d.y>0.0){
    vec2 p=d.xz/(h+.018)*vec2(1.8,3.1)+vec2(30.5+clock*.009,104.);
    float shape=fbm(p);
    // Shade the sunward edges of the cloud layer. A higher, thinner
    // veil moves more slowly than the low clouds in coastal weather.
    vec2 drift=p*.42+vec2(26.-clock*.004,14.);
    float veil=smoothstep(.49,.78,n(drift)*.72+n(drift*2.21)*.28);
    float body=shape+.047*veil;
    float coverage=smoothstep(.497-cloud*.32,.684-cloud*.24,body)*smoothstep(.008,.115,h);
    float rim=clamp((shape-fbm(p+sun.xz*.41)) * 3.2,0.,1.);
    c+=vec3(.14,.099,.066)*veil*(1.-cloud)*(1.-night)*smoothstep(.005,.3,h);
    vec3 white=mix(vec3(.989,.807,.746),vec3(1.,.963,.884),smoothstep(.08,.44,h));
    vec3 gray=vec3(.53,.52,.636);
    vec3 vapor=mix(white,gray,smoothstep(.587,.88,shape));
    vapor=mix(vapor,vec3(.86,.913,.96)-.46*smoothstep(.25,.67,shape),max(cloud,1.-warm));
    vapor=mix(vapor,vec3(.15,.166,.242)*(1.25-shape),night);
    vapor+=mix(vec3(.23,.136,.063),vec3(.16),1.-warm)*rim*(1.-night)*(1.-cloud*.68);
    c=mix(c,vapor,coverage*.93);
    float glow=(1.-cloud*.96)*(1.-night);
    c+=glow*(.14*pow(l,15.)*vec3(1.,.645,.48)+vec3(1.,.53,.23)*(.31*exp(-6.*dist)+.38*exp(-23.*dist)));
    c=mix(c,vec3(1.,1.,.964),glow*(1.-coverage*.67)*(1.-smoothstep(.017,.021,dist)));
   }
   c=mix(c,mix(vec3(.766,.81,.86),vec3(.13,.164,.235),night),mist);
   c+=vec3(.38,.428,.5)*flash*(1.-h*.45);
   gl_FragColor=vec4(c,1.);
  }`
 }));
 sky.renderOrder=150;sky.frustumCulled=false;scene.add(sky);
 scene.background=new T.Color(0xf9d5b5);
 scene.fog=new T.FogExp2(0xffd8bf,.0035);
 const hemi=new T.HemisphereLight(0xfff3fa,0xb3a0ac,1.77);
 const key=new T.DirectionalLight(0xffdfb3,2.58);
 scene.add(hemi,key,key.target);
 key.castShadow=true;
 key.shadow.mapSize.set(1536,1536);
 const cam=key.shadow.camera;
 Object.assign(cam,{left:-40,right:40,top:40,bottom:-40,near:2,far:235});cam.updateProjectionMatrix();
 key.shadow.bias=-.00022;key.shadow.normalBias=.029;key.shadow.radius=2;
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
 for(let layer=0;layer<3;layer++){
  const verts=[],cols=[],idx=[];
  const top=new T.Color([0xe4b7ac,0xbe9496,0x897b8a][layer]);
  const base=new T.Color(0xffd1a9);
  const radius=680-layer*82;
  const bands=4, segments=660;
  const height=a=>(53+15*Math.sin(7*a+layer)+13*Math.sin(12*a+layer*9)
      +5*Math.sin(43*a)+2*Math.sin(87*a+layer)+Math.sin(213*a+layer)-10*layer)
        *T.MathUtils.smoothstep(Math.cos(a),-.93,-.39);
  for(let i=0;i<=segments;i++){
   const a=i/segments*Math.PI*2;
   const x=Math.cos(a),z=Math.sin(a);
   const h=height(a)+rand()*1.6;
   // The foothills slope toward the city. Vary the ridge direction and
   // lighting down the slope so gullies stay visible in the sunset haze.
   for(let j=0;j<=bands;j++){
    const t=j/bands,r=radius-64*(1-t),u=a+(1-t)*.032*Math.sin(12*a+layer);
    const y=-10+(h+10)*t+Math.sin(t*Math.PI)*(6*Math.sin(49*u)+2*Math.cos(135*u));
    const light=Math.tanh((height(u+.005)-height(u-.005))*.42)*.17;
    const tint=top.clone().multiplyScalar(.91+light+.09*rand()).lerp(base,Math.pow(1-t,1.8)*.91);
    verts.push(x*r,y,z*r);cols.push(...tint.toArray());
    if(i&&j){const k=i*(bands+1)+j;idx.push(k-2-bands,k-1-bands,k-1,k-1,k-1-bands,k)}
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(idx);
  const ridge=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}));
  sky.add(ridge);
 }
 const sunlight=new T.Vector3(-.54,.39,-.77).normalize();
 const tint=new T.Color(),tint2=new T.Color();
 const el=document.querySelector('#bloom'),pos=new T.Vector3();
 return function(x,z,yaw,clock,c){
  const {night,cloud,angle,alt,warm,flash}=c;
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
  sunlight.y=Math.max(.34,Math.abs(alt));sunlight.normalize();
  key.color.setHex(0xfff5df).lerp(tint.setHex(0xffdfb3),warm).lerp(tint.setHex(0x93baff),night);
  key.intensity=2.58*direct+.49*night+flash*1.4;
  hemi.color.setHex(0xe9f4ff).lerp(tint.setHex(0xfff3fa),warm).lerp(tint.setHex(0xc6d8ed),cloud).lerp(tint.setHex(0x94b8ff),night);
  hemi.groundColor.setHex(0xb3a0ac).lerp(tint.setHex(0x605880),night);
  hemi.intensity=(1.77-.44*cloud)*daylight+.48*night+flash*2.3;
  const fog=scene.fog;
  fog.color.setHex(0xcfe5f4).lerp(tint.setHex(0xffd8bf),warm).lerp(tint.setHex(0xb6c5d6),cloud).lerp(tint.setHex(0x232f48),night);
  fog.color.lerp(tint2.setHex(0xc9deff),flash*.32);
  fog.density=.0035+c.fog+.00065*night;
  for(const ridge of sky.children){
   ridge.material.color.setHex(0xffffff).lerp(tint.setHex(0xaac9f9),1-warm).lerp(tint.setHex(0x25294b),night);
   ridge.visible=mist<.43;
  }
  const u=sky.material.uniforms;
  u.night.value=night;u.cloud.value=cloud;u.warm.value=warm;u.mist.value=mist;u.flash.value=flash;
  sky.position.copy(camera.position);sky.material.uniforms.clock.value=clock;
  const target=key.target.position;
  target.set(Math.round((x-14*Math.sin(yaw))*8)/8,Math.round(camera.position.y)-2,Math.round((z-14*Math.cos(yaw))*8)/8);
  key.position.copy(target).addScaledVector(sunlight,129);
  pos.copy(camera.position).addScaledVector(sun,40).project(camera);
  el.style.left=(pos.x*50+50)+'%';el.style.top=(50-pos.y*50)+'%';
  el.style.opacity=(pos.z<1&&pos.z>0 && x<17 && Math.abs(pos.x)<1.2)?String(direct*direct):'0';
 };
};
})();
