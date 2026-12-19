// Small-scale surface detail for the city. All textures are made locally.
(function(){
'use strict';
const T=THREE;
function field(world){
 // The red channel holds a soft occlusion field below the buildings. The
 // other channels hold warm shop spill and cooler illumination at entrances.
 const width=736,height=1344,data=new Uint8Array(width*height*4);
 function stamp(x,z,a,b,range,channel,value){
  const x0=Math.max(0,Math.floor(x-a-range)+32),x1=Math.min(width-1,Math.ceil(x+a+range)+32);
  const z0=Math.max(0,Math.floor(z-b-range)+672),z1=Math.min(height-1,Math.ceil(z+b+range)+672);
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const dx=Math.max(0,Math.abs(i-32-x)-a),dz=Math.max(0,Math.abs(j-672-z)-b);
   const d=dx*dx+dz*dz;
   if(d>=range*range)continue;
   const k=(j*width+i)*4+channel;
   data[k]=Math.max(data[k],value*(1-Math.sqrt(d)/range)**2);
  }
 }
 for(const {x,z,a,b} of world.blocks){
  stamp(x,z,a,b,6,0,209);
  if((Math.abs(Math.floor(x+z))%3)!==0)stamp(x,z,a,b,5,1,195);
 }
 for(const d of world.entries)stamp(d.x+.8,d.z,.45,1.65,5,2,248);
 for(const [x,z] of world.lamps)stamp(x,z,0,0,7,1,135);
 const t=new T.DataTexture(data,width,height);
 t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;
 return t;
}
function grain(){
 // Tileable aggregate, drainage depressions and the breakup of a thin
 // water film at three different scales. Sampled in world metres.
 const size=256,texels=new Uint8Array(size*size*4);
 let seed=7321;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const fb=new Float32Array(size*size);
 for(const [n,weight] of [[4,.44],[8,.28],[16,.15],[32,.08],[64,.05]]){
  const grid=Float32Array.from({length:n*n},random);
  const sample=(x,z)=>grid[(z%n)*n+(x%n)];
  for(let i=0;i<fb.length;i++){
   const u=i%size*n/size,v=Math.floor(i/size)*n/size,x=Math.floor(u),y=Math.floor(v);
   let a=u-x,b=v-y;a=a*a*(3-2*a);b=b*b*(3-2*b);
   fb[i]+=weight*((1-b)*((1-a)*sample(x,y)+a*sample(x+1,y))+b*((1-a)*sample(x,y+1)+a*sample(x+1,y+1)));
  }
 }
 for(let i=0;i<fb.length;i++){
  texels[4*i]=255*fb[i];texels[4*i+1]=255*random();texels[4*i+2]=255*random();texels[4*i+3]=255;
 }
 const tex=new T.DataTexture(texels,size,size);
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;
 return tex;
}
window.buildStreetscape=function(scene,world){
 const wet={value:0},night={value:0},wind={value:0},time={value:0};
 const lights={value:field(world)},asphalt={value:grain()};
 const {road,junction,sidewalk}=world.paving;
 function apply(mat,walk){
  mat.customProgramCacheKey=()=>walk?'walk-lit-v1':'road-lit-v1';
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{wetRoad:wet,evening:night,lightField:lights,roadNoise:asphalt});
   shader.vertexShader='varying vec2 pavement;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\npavement=position.xz;');
   shader.fragmentShader='varying vec2 pavement; uniform sampler2D lightField,roadNoise; uniform float wetRoad,evening;\n'+shader.fragmentShader;
   if(walk){
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec3 lightMapSample=texture2D(lightField,(pavement+vec2(32.5,672.5))/vec2(736.,1344.)).rgb;
     diffuseColor.rgb*=(1.-.76*lightMapSample.r)*(1.-.28*wetRoad);
    `).replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     totalEmissiveRadiance+=evening*(vec3(.21,.092,.034)*lightMapSample.g+vec3(.056,.179,.20)*lightMapSample.b);
    `);
   }else{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     vec3 granules=texture2D(roadNoise,pavement*.183).rgb;
     float spots=texture2D(roadNoise,pavement*.051).r;
     float water=wetRoad*smoothstep(.455,.617,spots*.76+granules.r*.24);
     diffuseColor.rgb*=.925+spots*.14-.24*water;
     roughnessFactor=clamp(roughnessFactor+(.51-granules.r)*.19+wetRoad*.21-water*.33,.095,.97);
    `).replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec2 jitter=(granules.gb-.5)*(.049-.039*water);
     normal=normalize(normal+mat3(viewMatrix)*vec3(jitter.x,0.,jitter.y));
    `);
   }
  };
 }
 apply(road,false);apply(junction,false);apply(sidewalk,true);
 // Keep trunk roots fixed. Taller foliage bends more in wind.
 const bend=shader=>{
  shader.uniforms.breeze=wind;shader.uniforms.windTime=time;
  shader.vertexShader='uniform float windTime,breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   #ifdef USE_INSTANCING
    float phase=instanceMatrix[3].x*.189+instanceMatrix[3].z*.22;
    float tip=smoothstep(1.4,9.,position.y);
    transformed.x+=breeze*tip*(.66*sin(windTime*1.28+phase)+.18*sin(3.6*windTime+position.z));
    transformed.z+=.47*breeze*tip*cos(.92*windTime+phase);
   #endif
  `);
 };
 world.palmMaterial.onBeforeCompile=bend;
 // Pairs of low beams on nearby traffic use one instanced draw. Anchor
 // the light pools to the vehicle slope to keep them on bridge decks.
 const geo=new T.PlaneGeometry(1,1);
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 q;varying vec3 power;
   void main(){q=uv*2.-1.;power=instanceColor;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 q;varying vec3 power;
   void main(){
    float x=q.x/(.77+.22*q.y);
    float falloff=max(0.,1.-dot(vec2(x,q.y),vec2(x,q.y)));
    gl_FragColor=vec4(power,falloff*falloff);
   }`
 });
 const beams=new T.InstancedMesh(geo,material,64);
 beams.frustumCulled=false;scene.add(beams);
 const obj=new T.Object3D(),color=new T.Color();
 beams.setColorAt(0,color);
 return s=>{
  const c=s.climate;
  wet.value=c.wet;night.value=c.night;time.value=s.time;
  wind.value=.12+c.cloud*.14+c.rain*.42;
  sidewalk.envMapIntensity=1-.88*c.night-.12*c.cloud;
  sidewalk.roughness=.96-.58*c.wet;
  beams.count=0;
  const factor=Math.min(1,c.night+c.rain*.38+c.fog*36);
  if(factor<.02)return;
  for(const a of s.cars){
   if(a.hidden||beams.count>=64)continue;
   const d=Math.hypot(a.x-s.p.x,a.z-s.p.z);
   if(d>82)continue;
   const yaw=a.yaw+(a.skew||0),sn=Math.sin(yaw),cs=Math.cos(yaw);
   const pitch=a.pitch||0;
   for(const sign of [-1,1]){
    const k=sign*.79;
    obj.position.set(a.x-7*sn+k*cs,(a.ground||0)+.053+7*Math.sin(pitch),a.z-7*cs-k*sn);
    obj.rotation.set(pitch-Math.PI/2,yaw-sign*.065,0,'YXZ');obj.scale.set(4.4,13.4,1);
    obj.updateMatrix();beams.setMatrixAt(beams.count,obj.matrix);
    color.setRGB(.98,.918,.772).multiplyScalar(factor*(1-d/82)*.265);
    beams.setColorAt(beams.count++,color);
   }
  }
  beams.instanceMatrix.needsUpdate=true;beams.instanceColor.needsUpdate=true;
 };
};
})();
