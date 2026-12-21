// Leaf clusters sit on top of the generated street trees. The street meshes
// supply both their actual branch positions and the active block transforms.
(function(){
'use strict';
const T=THREE;
function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
let foliageAtlas;
function atlas(){
 if(foliageAtlas)return foliageAtlas;
 const canvas=document.createElement('canvas');
 canvas.width=1024;canvas.height=512;
 const c=canvas.getContext('2d'),rand=random(29657);
 const gray=n=>'rgb('+n+','+n+','+n+')';
 function twig(x,y,u,v,w,tint){
  c.strokeStyle=gray(tint);c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
 }
 // Several fans of broad leaves with gaps between the stems.
 for(let n=0;n<39;n++){
  const a=2.39996*n,r=57+121*Math.sqrt(rand());
  const x=256+r*Math.sin(a),y=256+r*Math.cos(a);
  twig(196+x*.23,228+y*.23,x,y,1.4,124);
  for(let j=0;j<29;j++){
   const t=rand()*6.28,d=rand()*52,xx=x+d*Math.sin(t),yy=y+d*Math.cos(t);
   const tone=Math.round(90+rand()*129+(458-yy)*.075);
   c.fillStyle=gray(tone);c.beginPath();
   c.ellipse(xx,yy,7+rand()*11,3+rand()*5,t+.42,0,6.284);c.fill();
  }
 }
 // Palm leaflets sweep out from a curved centre rib.
 c.translate(512,0);
 for(let j=0;j<46;j++){
  const t=j/46,y=475-438*t,x=235+24*Math.sin(3.7*t);
  const width=32+155*Math.sin(Math.PI*Math.pow(t,.78));
  twig(x,y,235+24*Math.sin(3.7*(t+1/46)),y-10,10-8*t,194);
  for(const s of [-1,1]){
   const end=x+s*width*(.78+.25*rand()),tip=y-22-80*t*(1-t)+rand()*42;
   c.fillStyle=gray(123+Math.floor(rand()*130));c.beginPath();c.moveTo(x,y);
   c.quadraticCurveTo(x+s*width*.63,tip-57,end,tip);
   c.quadraticCurveTo(x+s*width*.63,tip-36,x,y+13);c.fill();
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=4;foliageAtlas=map;
 return map;
}
const leaves=[0x486532,0x708548,0x59753c,0xa13322,0xc55827,0xc45a28,0x556e38,0x355332];
const colors=leaves.map(v=>new T.Color(v));
function clusters(mesh,seed){
 const {position,color}=mesh.geometry.attributes;
 if(!position||!color||mesh.geometry.index)return;
 const xyz=[],rgb=[],uv=[],indices=[],rand=random(seed);
 const bank=new T.Color(),mid=new T.Vector3(),point=new T.Vector3(),bounds=new T.Box3();
 const axis=new T.Vector3(),across=new T.Vector3(),up=new T.Vector3(0,1,0),offset=new T.Vector3();
 function card(origin,u,v,col,palm){
  const start=xyz.length/3,left=palm?.503:.003,right=left+.494;
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   point.copy(origin).addScaledVector(u,a).addScaledVector(v,b);
   xyz.push(point.x,point.y,point.z);rgb.push(col.r,col.g,col.b);
   uv.push(a<0?left:right,b<0?.006:.994);
  }
  indices.push(start,start+1,start+2,start,start+2,start+3);
 }
 // A batch contains tapered trunks, individually rotated crown lobes and
 // paired palm ribs. Locate them by their flat color runs without replaying
 // the street generator's random stream or relying on a specific seed.
 let root;
 for(let i=0;i<color.count;){
  bank.fromBufferAttribute(color,i);
  let end=i+1;
  while(end<color.count&&color.getX(end)===bank.r&&color.getY(end)===bank.g&&color.getZ(end)===bank.b)end++;
  const kind=colors.findIndex(v=>Math.abs(v.r-bank.r)+Math.abs(v.g-bank.g)+Math.abs(v.b-bank.b)<.000001);
  if(kind>=0){
   bounds.makeEmpty();
   for(let j=i;j<end;j++)bounds.expandByPoint(point.fromBufferAttribute(position,j));
   bounds.getCenter(mid);
   if(kind<6){
    const radius=(bounds.max.y-mid.y)*.89;
    const start=rand()*6.28;
    for(let k=0;k<10;k++){
     const a=start+k*2.4,y=-.9+.2*k;
     const r=Math.sqrt(1-y*y);
     offset.set(r*Math.cos(a),y*1.26,r*Math.sin(a)).multiplyScalar(radius).add(mid);
     across.set(-Math.sin(a),.55*(rand()-.5),Math.cos(a)).multiplyScalar(radius*.86);
     axis.set(-y*Math.cos(a),r,-y*Math.sin(a)).multiplyScalar(radius*.95);
     bank.copy(colors[kind]).multiplyScalar(1.7+.66*rand()+.32*y);
     card(offset,across,axis,bank,false);
    }
   }else if(kind===6)root=mid.clone();
   else if(root){
    axis.subVectors(mid,root);axis.y=0;axis.normalize();
    across.crossVectors(axis,up).multiplyScalar(.76);
    across.y=(rand()-.5)*.68;
    axis.multiplyScalar(.91);axis.y=-.35-rand()*.36;
    offset.copy(mid).addScaledVector(axis,.13);
    card(offset,across,axis,bank.setHex(0x689343).multiplyScalar(1+rand()*.56),true);
    across.y=-across.y;axis.y=.52+rand()*.18;
    card(root,across,axis,bank.setHex(0x8ea94b),true);root=null;
   }
  }
  i=end;
 }
 if(!indices.length)return;
 const geometry=new T.BufferGeometry();
 geometry.setIndex(indices);
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.computeVertexNormals();
 return geometry;
}
window.buildMetroFoliage=function(parent,mainland=false){
 const batches=[],wind={value:0},strength={value:0};
 function create(){
  const material=new T.MeshLambertMaterial({map:atlas(),alphaTest:.36,vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{leafTime:wind,leafWind:strength});
   shader.vertexShader='uniform float leafTime,leafWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 site=(instanceMatrix*vec4(position,1.)).xyz;
    float sway=sin(leafTime*1.64+site.z*.85+site.x*.21)+.37*sin(leafTime*2.53+site.y*3.5);
    transformed.xz+=vec2(.66,.47)*sway*leafWind*(.4+uv.y);
   `);
  };
  for(const source of parent.children.slice()){
   if(!source.isInstancedMesh||!source.geometry.attributes.color||!source.material.vertexColors)continue;
   const geometry=clusters(source,(mainland?187:76)+batches.length);
   if(!geometry)continue;
   const layer=new T.InstancedMesh(geometry,material,source.instanceMatrix.count);
   layer.name='Street canopy';layer.count=0;layer.receiveShadow=true;
   layer.instanceMatrix=source.instanceMatrix;
   parent.add(layer);batches.push({source,layer});
  }
 }
 return function update(players,climate,quality,time){
  const active=quality==='High'||quality==='Ultra';
  if(active&&!batches.length)create();
  wind.value=time;strength.value=.032+.068*(climate.rain||0);
  for(const {source,layer} of batches){
   layer.visible=active&&source.visible&&source.count>0;
   layer.count=layer.visible?source.count:0;
   if(layer.visible)layer.boundingSphere=source.boundingSphere;
  }
 };
};
})();
