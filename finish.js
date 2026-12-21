// Resolve high-contrast edges once per displayed frame. The same pass handles
// both chase views. There is no second scene render or CPU pixel readback.
(function(){
 'use strict';
 window.createFinish=function(renderer){
  const T=THREE,origin=new T.Vector2(),size=new T.Vector2();
  const scene=new T.Scene(),camera=new T.Camera();
  const triangle=new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const source={value:null},step={value:new T.Vector2()};
  const material=new T.ShaderMaterial({
   uniforms:{frame:source,texel:step},depthTest:false,depthWrite:false,blending:T.NoBlending,
   vertexShader:`varying vec2 q;
   void main(){q=position.xy*.5+.5;gl_Position=vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D frame;
   uniform vec2 texel;
   varying vec2 q;
   float luma(vec3 c){return dot(c,vec3(.27,.64,.09));}
   vec3 tap(vec2 t){return texture2D(frame,q+texel*t).rgb;}
   void main(){
    vec3 rgb=texture2D(frame,q).rgb;
    vec3 n=tap(vec2(0.,1.)),s=tap(vec2(0.,-1.)),e=tap(vec2(1.,0.)),w=tap(vec2(-1.,0.));
    vec4 y=vec4(luma(n),luma(s),luma(e),luma(w));
    float c=luma(rgb),hi=max(max(y.x,y.y),max(y.z,y.w)),lo=min(min(y.x,y.y),min(y.z,y.w));
    float range=max(c,hi)-min(c,lo);
    vec3 mean=.25*(n+s+e+w);
    if(range>max(.055,hi*.095)){
     // Filter along a silhouette's tangent instead of blurring across it.
     vec2 dir=vec2(y.x-y.y,y.w-y.z);
     float d=max(abs(dir.x),abs(dir.y));
     dir/=max(d,.001);
     vec3 across=.5*(tap(dir*.78)+tap(-dir*.78));
     float edge=smoothstep(.23,.67,d/max(range,.001));
     float turn=abs(c-luma(mean))/range;
     float blend=smoothstep(.14,.49,turn)*edge;
     rgb=mix(rgb,across,.6*blend);
     rgb=mix(rgb,mean,.14*smoothstep(.22,.9,turn));
    }else{
     // Restore local contrast lost when scaling asphalt and window textures.
     rgb+=clamp((rgb-mean)*.26,vec3(-.016),vec3(.016));
    }
    gl_FragColor=vec4(rgb,1.);
   }`
  });
  const mesh=new T.Mesh(triangle,material);mesh.frustumCulled=false;scene.add(mesh);
  return function finish(){
   if(renderer.pacificQuality==='Light')return;
   renderer.getDrawingBufferSize(size);
   const x=size.x,y=size.y;
   if(x<2||y<2)return;
   if(!source.value||source.value.image.width!==x||source.value.image.height!==y){
    source.value?.dispose();
    const map=new T.FramebufferTexture(x,y);
    map.minFilter=map.magFilter=T.LinearFilter;
    source.value=map;step.value.set(1/x,1/y);
   }
   renderer.copyFramebufferToTexture(origin,source.value);
   const clear=renderer.autoClear,reset=renderer.info.autoReset;
   renderer.autoClear=renderer.info.autoReset=false;
   try{renderer.render(scene,camera)}
   finally{renderer.autoClear=clear;renderer.info.autoReset=reset}
  };
 };
})();
