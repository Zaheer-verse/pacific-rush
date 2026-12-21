/* PACIFIC — hand-built metre-scale cars. In local space the headlamps face -Z.
   Body parts are batched by surface. Traffic shares the resulting geometry. */
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, mix = (a,b,t)=>a+(b-a)*t;
  const sides = [-1,1], traffic = new Map();

  // Smooth parametric panels. Keep separate patches to give a hard edge at a crease.
  function panels(group,shape=null) {
    const buffers = new Map();
    function surface(mat, m,n, f, conform=true) {
      const key=mat.lightBank||mat;
      if(!buffers.has(key)) buffers.set(key,{p:[],i:[],ranges:[]});
      const {p,i,ranges} = buffers.get(key);
      // Traffic lights share a draw. A range records which vertices to
      // recolor when this car brakes, indicates or switches on its lights.
      if(mat.lightBank)ranges.push([mat.slot,p.length/3,(m+1)*(n+1)]);
      for(let j=0;j<=n;j++) for(let k=0;k<=m;k++){
        const a = p.length/3;
        const point=f(k/m,j/n);
        p.push(...(shape && conform ? shape(...point) : point));
        if(j && k) i.push(a-m-2,a-m-1,a, a-m-2,a,a-1);
      }
    }
    function face(mat,a,b,c,d=c) {
      surface(mat,1,1,(u,v)=>v ? (u ? c:d) : (u ? b:a));
    }
    function cube(mat,x,y,z,w,h,l) {
      const r = (a,b,c)=>[x+w*a/2,y+h*b/2,z+l*c/2];
      for (const s of sides) {
        face(mat,r(-1,-1,s),r(1,-1,s),r(1,1,s),r(-1,1,s));
        face(mat,r(-1,s,-1),r(1,s,-1),r(1,s,1),r(-1,s,1));
        face(mat,r(s,-1,-1),r(s,1,-1),r(s,1,1),r(s,-1,1));
      }
    }
    function bar(mat, a,b,r) {
      const v = new T.Vector3(...a), axis = new T.Vector3(...b).sub(v);
      const e1 = new T.Vector3(0,Math.abs(axis.y)<axis.length()*.95 ? 1:0,1).cross(axis).normalize();
      const e2 = e1.clone().cross(axis).normalize();
      surface(mat,6,1,(u,t)=>v.clone().addScaledVector(axis,t)
        .addScaledVector(e1,r*Math.cos(2*PI*u)).addScaledVector(e2,r*Math.sin(2*PI*u)).toArray());
    }
    function finish() {
      for(const [mat,{p,i,ranges}] of buffers) {
        const g = new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(p,3));
        g.setIndex(i);
        g.computeVertexNormals();
        const mesh = new T.Mesh(g,mat);
        if(ranges.length){
          mesh.name='Lamp circuits';
          mesh.userData.ranges=ranges;
        }
        mesh.castShadow=true;
        mesh.receiveShadow=true;
        group.add(mesh);
      }
    }
    return {surface,face,cube,bar,finish};
  }

  function standard(color,roughness,metalness,extra) {
    return new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...extra});
  }
  function lit(color){
    return new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false});
  }
  function paintFor(color,ai){
    const props={color, metalness:.32, roughness:.19, side:T.DoubleSide, envMapIntensity:1.35};
    const mat = ai ? new T.MeshStandardMaterial(props) :
      new T.MeshPhysicalMaterial({...props,metalness:.39,roughness:.235,
        emissive:color,emissiveIntensity:.047,clearcoat:1,clearcoatRoughness:.069});
    mat.name='Lacquer';
    return mat;
  }

  // Both the paint and smoked glazing catch light from the same nearby lamps.
  // Shade only those surfaces, avoiding extra point lights across the whole city.
  function finishBody(car){
    const lamps=Array.from({length:4},()=>new T.Vector4(0,0,0,0));
    function coat(shader){
      shader.uniforms.coachLamps={value:lamps};
      shader.fragmentShader='uniform vec4 coachLamps[4];\n'+shader.fragmentShader
        .replace('#include <lights_physical_fragment>',`
          vec3 eyeToBody=-normalize(vViewPosition);
          float incidence=saturate(-dot(normal,eyeToBody));
          float edge=1.-incidence;
          #ifdef USE_CLEARCOAT
            // Metallic base darkens at an angle beneath a clear dielectric film.
            diffuseColor.rgb*=1.-.35*edge*edge;
          #else
            // A longer optical path through tinted glass cuts cabin visibility.
            diffuseColor.a=mix(.91*opacity,.97,edge*edge);
          #endif
          #include <lights_physical_fragment>
        `)
        .replace('#include <opaque_fragment>',`
          vec3 sheetNormal=inverseTransformDirection(normal,viewMatrix);
          vec3 reflected=inverseTransformDirection(reflect(eyeToBody,normal),viewMatrix);
          vec3 bodyPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
          float gloss=.055+.30*edge*edge;
          #ifdef USE_FOG
            for(int i=0;i<4;++i){
              vec4 source=coachLamps[i];
              if(source.w<=0.)break;
              vec3 delta=source.xyz-bodyPoint;
              float d2=max(dot(delta,delta),.01);
              vec3 towards=delta*inversesqrt(d2);
              float alignment=saturate(dot(towards,reflected));
              float highlight=pow(alignment,120.)+.08*pow(alignment,16.);
              float lighting=source.w*saturate(dot(towards,sheetNormal))/(8.+d2);
              outgoingLight+=vec3(1.,.71,.46)*lighting*(diffuseColor.rgb*14.+gloss*highlight*510.);
            }
          #else
            // Reflections of the showroom ceiling panels and blue perimeter strip.
            vec2 ceiling=bodyPoint.xz+reflected.xz*(5.8-bodyPoint.y)/max(reflected.y,.001);
            vec2 panel=abs(abs(ceiling)-vec2(2.25,0.))-vec2(.55,3.5);
            float box=1.-smoothstep(-.18,.15,max(panel.x,panel.y));
            float strip=1.-smoothstep(.06,.42,abs(bodyPoint.y+15.*reflected.y-.72));
            outgoingLight+=gloss*(box*vec3(2.8,3.,3.3)+strip*vec3(.55,1.4,2.2));
          #endif
          #include <opaque_fragment>
        `);
    }
    car.traverse(o=>{
      const m=o.material;
      if(m?.name==='Lacquer'||m?.isMeshStandardMaterial&&m.transparent)m.onBeforeCompile=coat;
    });
    let n=0;
    function consider(x,y,z,power){
      const dx=x-car.position.x,dz=z-car.position.z,d2=dx*dx+dz*dz;
      if(d2<18**2&&n<lamps.length)lamps[n++].set(x,y,z,power*(1-T.MathUtils.smoothstep(d2,11**2,18**2)));
    }
    car.userData.streetLighting=(world,night)=>{
      while(n)lamps[--n].w=0;
      if(night<=.01)return;
      const {x,z}=car.position,metro=world.region?.metro;
      if(x<665&&Math.abs(z)<665){
        for(const p of world.lamps)consider(p[0],8.04,p[1],night);
      }else if(metro&&Math.max(Math.abs(x-metro.x),Math.abs(z-metro.z))<metro.radius+18){
        // Overhangs sit 7.42 m from the road axis, three per side of a block.
        const {step,radius}=metro;
        const cx=Math.round((x-metro.x)/step)*step,cz=Math.round((z-metro.z)/step)*step;
        for(const s of sides)for(const i of [-2,-1,1,2]){
          const d=i*step/4;
          if(Math.abs(cx+s*7.42)<radius&&Math.abs(cz+d)<radius)consider(metro.x+cx+s*7.42,7.5,metro.z+cz+d,night);
          if(Math.abs(cz+s*7.42)<radius&&Math.abs(cx+d)<radius)consider(metro.x+cx+d,7.5,metro.z+cz+s*7.42,night);
        }
      }
    };
    return car;
  }

  // A wide penumbra under the body, with much tighter tyre contact patches.
  const shadows=new Map();
  function shadow(group,width=1,length=1) {
    const bike=width<.5;
    let shade=shadows.get(bike);
    if (!shade) {
      const n=128, data = new Uint8Array(n*n*4);
      for(let j=0;j<n;j++) for(let i=0;i<n;i++){
        const x=Math.abs((i+.5)/n*2-1),z=Math.abs((j+.5)/n*2-1);
        const d=Math.pow(x**4+z**4,.25);
        const underside=.79*(1-T.MathUtils.smoothstep(d,.32,1));
        const tyre=((x-(bike?0:.53))/(bike?.23:.12))**2+((z-(bike?.5:.45))/(bike?.14:.087))**2;
        data[(i+j*n)*4+3]=Math.round(255*mix(underside,.98,Math.exp(-tyre)));
      }
      const tex=new T.DataTexture(data,n,n);
      tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;
      tex.needsUpdate=true;
      shade=new T.Mesh(new T.PlaneGeometry(3.3,6.25),new T.MeshBasicMaterial({
        map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
      }));
      shade.rotation.x=-PI*.5;
      shade.position.y=.019;
      shade.renderOrder=1;
      shadows.set(bike,shade);
    }
    const contact=shade.clone();
    contact.scale.set(width,length,1);
    group.add(contact);
  }

  function registration(body,y=.485,z=2.288,scale=1){
    if(typeof document==='undefined') return;
    const c=document.createElement('canvas');
    c.width=512;c.height=184;
    const g=c.getContext('2d');
    if(!g)return;
    g.fillStyle='#edece5';g.fillRect(0,0,512,184);
    g.strokeStyle='#6b6b73';g.lineWidth=5;g.strokeRect(4,4,504,176);
    g.fillStyle='#be3235';g.textAlign='center';g.font='italic bold 39px Georgia';
    g.fillText('California',256,38);
    g.font='900 140px Arial';g.fillStyle='#1a2540';g.fillText('PACIFIC',256,161,450);
    for (const x of [37,475]) {g.fillRect(x,21,10,10);g.fillRect(x,152,10,10);}
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const plate=new T.Mesh(new T.PlaneGeometry(.46,.165),new T.MeshBasicMaterial({map:tex}));
    plate.position.set(0,y,z);
    plate.scale.setScalar(scale);
    body.add(plate);
  }

  // Additive lens scatter for the brake lamps. Keep the red cast on the road
  // separate so it remains flat when the body leans on the suspension.
  let glowTexture;
  function brakeGlow(body,car,height,cycle=false,tail=cycle?.852:2.277){
    if(!glowTexture){
      const n=64, data=new Uint8Array(n*n*4);
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const k=(j*n+i)*4;
        const x=(i+.5)/n*2-1,y=(j+.5)/n*2-1;
        data[k]=255;data[k+1]=25;data[k+2]=12;
        data[k+3]=Math.round(255*Math.max(0,1-x**4-y*y)**3);
      }
      glowTexture=new T.DataTexture(data,n,n);
      glowTexture.magFilter=T.LinearFilter;
      glowTexture.needsUpdate=true;
    }
    const halo=new T.MeshBasicMaterial({map:glowTexture,blending:T.AdditiveBlending,
      transparent:true,depthWrite:false,opacity:.16,toneMapped:false});
    const pool=halo.clone();
    pool.opacity=0;
    for(const s of cycle?[0]:sides) {
      const lens=new T.Mesh(new T.PlaneGeometry(cycle?.44:.91,cycle?.18:.344),halo);
      lens.position.set(.558*s,height,tail);
      lens.rotation.y=s*.224;
      body.add(lens);
      const cast=new T.Mesh(new T.PlaneGeometry(cycle?.85:1.6,cycle?1.45:2.2),pool);
      cast.position.set(.58*s,.027,cycle?1.14:2.63);
      cast.rotation.x=-PI/2;
      cast.renderOrder=2;
      car.add(cast);
    }
    return (brake,lights)=>{
      halo.opacity=brake?.67:lights?.235:.119;
      pool.opacity=brake?.265:lights?.044:0;
    };
  }

  // Four wheel assemblies per traffic car share a single draw and a
  // per-model geometry, while steering and rolling are unique to this car.
  function trafficWheels(car,radius,axle,spokes){
    const vertices=[],colors=[],indices=[];
    function wheel(angle,r,x){return [x,Math.sin(angle)*r,Math.cos(angle)*r]}
    function quad(tint,a,b,c,d){
      const i=vertices.length/3;
      vertices.push(...a,...b,...c,...d);
      colors.push(...tint,...tint,...tint,...tint);
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
    const alloy=[.41,.465,.54],graphite=[.048,.049,.062];
    for(const [color,r1,r2,x1,x2] of [
      [[.01,.01,.012],1,1,-.128,.104],[[.018,.018,.022],1,.93,.104,.13],
      [[.012,.012,.016],.93,.74,.13,.131],[graphite,.74,0,.11,.11],
      [alloy,.746,.679,.134,.134],[alloy,0,.14,.138,.138]
    ]){
      for(let j=0;j<16;j++){
        const a=j*PI/8,b=a+PI/8;
        quad(color,wheel(a,r1*radius,x1),wheel(a,r2*radius,x2),
          wheel(b,r2*radius,x2),wheel(b,r1*radius,x1));
      }
    }
    for(let j=0;j<spokes;j++){
      const a=j*PI*2/spokes;
      quad(alloy,wheel(a-.31,.036,.139),wheel(a-.04,.7*radius,.131),
        wheel(a+.119,.7*radius,.131),wheel(a+.31,.036,.139));
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    const wheels=new T.InstancedMesh(geo,standard(0xffffff,.48,.32,{vertexColors:true}),4);
    wheels.name='Rolling wheels';
    wheels.castShadow=wheels.receiveShadow=true;
    wheels.userData={radius,axle};
    wheels.scale.set(1/car.scale.x,1,1/car.scale.z);
    wheels.position.y=radius;
    car.add(wheels);
  }

  function animateTraffic(car){
    const wheels=car.getObjectByName('Rolling wheels'),lamps=car.getObjectByName('Lamp circuits');
    // Only color data differs between traffic cars. Reuse positions, indices,
    // material and normals across every instance of the same body style.
    const source=lamps.geometry,g=lamps.geometry=new T.BufferGeometry();
    for(const k of ['position','normal'])g.setAttribute(k,source.attributes[k]);
    g.setIndex(source.index);
    const color=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
    g.setAttribute('color',color.setUsage(T.DynamicDrawUsage));
    const palette=Array.from({length:5},()=>new T.Color());
    const {radius,axle}=wheels.userData,world=new T.Object3D();
    wheels.instanceMatrix.setUsage(T.DynamicDrawUsage);
    let angle=0,previous=-1,lastSteer=Infinity;
    car.userData.update=(dt,speed,steer,brake,lights,signal=0)=>{
      const code=(brake?1:0)+(lights?2:0)+(signal===-1||signal===2?4:0)+(signal===1||signal===2?8:0);
      if(code!==previous){
        palette[0].setHex(brake?0xff5045:lights?0xff1c20:0xb61822);
        palette[1].setHex(lights?0xfafaff:0xcad3dc);
        palette[2].setHex(code&4?0xffb024:0x6a3513);
        palette[3].setHex(code&8?0xffb024:0x6a3513);
        palette[4].setHex(lights?0xe5e3d8:0xb3b5b0);
        for(const [slot,start,count] of lamps.userData.ranges){
          const c=palette[slot];
          for(let i=start;i<start+count;i++)color.setXYZ(i,c.r,c.g,c.b);
        }
        color.needsUpdate=true;previous=code;
      }
      if(lastSteer===steer&&(!speed||!dt))return;
      angle=(angle-dt*speed/radius)%(2*PI);
      let i=0;
      const tangent=Math.tan(steer),base=2*axle*car.scale.z;
      for(const s of sides)for(const front of [true,false]){
        world.position.set(s*car.scale.x*(front?.868:.903),0,(front?-1:1)*axle*car.scale.z);
        const lock=front&&steer?Math.atan(tangent/(1+world.position.x*tangent/base)):0;
        world.rotation.set(angle,lock,0,'YXZ');
        if(s<0)world.rotateY(PI);
        world.updateMatrix();
        wheels.setMatrixAt(i++,world.matrix);
      }
      wheels.instanceMatrix.needsUpdate=true;
      lastSteer=steer;
    };
    car.userData.update(0,0,0,false,false);
  }

  // Ride frequency (Hz), damping ratio, pitch and roll (radians per g),
  // and roll centre height (m). Lower, stiffer cars take a shorter set.
  const ride={
    suv:      [1.46,.67,.031,.050,.48],
    sedan:    [1.63,.71,.027,.041,.37],
    muscle:   [1.76,.65,.025,.038,.34],
    gt:       [1.90,.74,.022,.032,.31],
    sport:    [2.10,.73,.019,.028,.29],
    chiron:   [2.38,.77,.015,.022,.27],
    chiron300:[2.52,.78,.014,.020,.26],
    f80:      [2.80,.79,.012,.017,.24]
  };
  // Exact damped spring step for a constant load over the frame. Its return
  // speed and rebound stay the same even if rendering slows in a busy city.
  function suspensionSpring(hz,damping){
    const w=2*PI*hz,decay=w*damping,resonance=w*Math.sqrt(1-damping*damping);
    let angle=0,velocity=0;
    return (dt,target,reset)=>{
      if(reset)angle=velocity=0;
      if(!dt)return angle;
      const fade=Math.exp(-decay*dt),c=Math.cos(resonance*dt),s=Math.sin(resonance*dt)/resonance;
      const d=angle-target;
      angle=target+fade*(d*c+(velocity+decay*d)*s);
      velocity=fade*(velocity*c-(velocity*decay+w*w*d)*s);
      return angle;
    };
  }

  function build(color,type,ai) {
    const f80=type==='f80',record=type==='chiron300';
    const special=!ai&&(f80||record||type==='chiron');
    const sport=type==='sport', suv=type==='suv', gt=type==='gt';
    const muscle=type==='muscle', sedan=type==='sedan', road=!ai&&(muscle||sedan||suv);
    const car=new T.Group(), body=new T.Group();
    if(road)car.scale.set(sedan?.945:suv?1.015:1,1,sedan?1.04:1.075);
    // Traffic meshes share a compact shell. Match their bumper positions
    // to the collision capsules, particularly for long SUVs and muscle cars.
    if(ai)car.scale.set(sedan?.925:suv?1.025:muscle?.99:gt?.95:.925,1,
      sedan?1.052:suv||muscle?1.074:gt?1.035:1);
    car.add(body);
    // Bend the assembled fascia around the rear quarters. Every insert, vent and
    // strip is transformed with its mounting surface, keeping the seams aligned.
    const sweep=(x,y,z)=>{
      if(z<1.813||y>1.015||Math.abs(x)<.25)return [x,y,z];
      const u=Math.min(1,(z-1.813)/.385), v=Math.min(1,(Math.abs(x)-.25)/.695);
      const a=u*u*(3-2*u)*v*v;
      const edge=Math.pow(v,4);
      return [x*(1-a*(.046+.055*Math.cos(y*7.44))),y+a*(.07-.08*y+.031*Math.sin(y*9)),z-a*(.156*edge+.036)];
    };
    const {surface,face,cube,bar,finish}=panels(body,ai||road||special?null:sweep);
    const paint=paintFor(color,ai);
    const black=standard(0x121419,.48,.18);
    const glass=standard(0x162234,.135,.64,{envMapIntensity:.64});
    // Use opaque reflective glass on distant traffic. The player has a
    // visible cabin with a slightly darker tint aft of the B pillar.
    const tint=ai?glass:standard(0x20334a,.079,.46,{
      envMapIntensity:.95,transparent:true,opacity:.54,depthWrite:false
    });
    if(!ai)tint.name='Smoked windshield';
    const rearTint=ai?glass:tint.clone();
    if(!ai){rearTint.opacity=.68;rearTint.name='Privacy glass'}
    const chrome=ai?black:standard(0xbac2ce,.205,.75);
    const brushed=ai?black:standard(0x626974,.26,.56);
    const carbon=ai?black:standard(0x1a1d22,.29,.58);
    const lightBank=ai?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}):null;
    const red=ai?{lightBank,slot:0}:lit(0xfe2131), white=ai?{lightBank,slot:1}:lit(0xddefff);
    const darkRed=ai?red:standard(0x8e0710,.22,.38,{emissive:0x300000});
    const tire=ai?black:standard(0x18181b,.8,0);
    const reflectors=ai?null:standard(0xb74a09,.27,.19,{emissive:0x742903});
    const wheelbase=1.426, radius=suv?.403:.353;
    const lift=suv?.27:gt?.065:sport?0:muscle?.086:.125;
    const glow=ai?null:brakeGlow(body,car,special?.755:(road?.704:.764)+lift,false,
      special?(f80?2.404:2.356):2.277);
    let occupant=null,steering=null,column=null,animateAero=null;
    if(special){
      const factory=f80?window.buildF80:window.buildChiron;
      const result=factory({T,body,car,paint,black,glass,chrome,carbon,red,white,brushed,darkRed,
        surface,face,cube,bar,finish,registration,standard,lit,sides,mix,PI,record,panels,limb});
      occupant=result?.driver;
      animateAero=result?.update;
    }else{
    const top=suv?1.81:gt?1.395:sport?1.23:muscle?1.367:1.505;
    const roofF=sport?-.39:muscle?-.305:suv?-.731:-.53,roofR=suv?1.77:sport?.49:muscle?.638:.858;
    const archRadius=radius+.043;
    const seg=ai?16:54;
    // Interpolate cubic sections along the hood, belt and haunches.
    const stations=road?[
      [-2.226,.826,muscle?.724:.672,.717],[-2.113,.936,.747,.774],
      [-1.84,.988,.79,.841],[-1.45,1.009,.814,.857],
      [-1.02,.978,.83,.838],[-.67,.974,.847,.851],
      [.16,.965,.85,.868],[.885,.992,.873,.888],
      [1.42,muscle?1.045:1.014,.88,muscle?.953:.917],
      [1.895,1.003,.889,.926],[2.11,.948,.892,.903],[2.18,.885,.879,.866]
    ]:[
      // z, half beam, centre hood height, shoulder height
      [-2.226,.804,.512,.489],[-2.14,.902,.569,.576],[-1.952,.974,.629,.696],
      [-1.63,1.009,.687,.813],[-1.36,1.016,.73,.841],[-1.03,.986,.77,.816],
      [-.585,.948,.792,.784],[.075,.946,.804,.804],[.69,.979,.825,.859],
      [1.12,1.038,.875,.945],[1.476,1.06,.919,.984],[1.87,1.032,.934,.956],
      [2.107,.958,.962,.918],[2.18,.885,.945,.892]
    ];
    function sample(z,k){
      let i=0;
      while (i<stations.length-2 && z>stations[i+1][0])i++;
      const a=stations[i],b=stations[i+1],d=stations[i-1]||a,e=stations[i+2]||b;
      const t=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])));
      return .5*(2*a[k]+(b[k]-d[k])*t+(2*d[k]-5*a[k]+4*b[k]-e[k])*t*t+
        (-d[k]+3*a[k]-3*b[k]+e[k])*t*t*t);
    }
    const width=z=>sample(z,1), shoulder=z=>sample(z,3)+lift;
    const upper=(z,t)=>{
      const h=sample(z,2)+lift;
      return [width(z)*t,h+(shoulder(z)-h)*Math.abs(t)**2.9+.012*Math.cos(PI*t*2),z];
    };
    const skirt=.162+lift*.48;
    surface(paint,ai?6:24,seg,(u,v)=>upper(mix(-2.226,2.18,v),(u*2-1)*.9));
    cube(black,0,(.53+skirt)*.5,0,1.65,.54-skirt,4.22);
    for(const s of sides){
      surface(paint,ai?2:6,seg,(u,v)=>{
        let z=mix(-2.226,2.18,v), x=.9+.1*Math.sin(u*PI*.5);
        return [s*width(z)*x,mix(upper(z,.9)[1],shoulder(z)-.081,u**1.8),z];
      });
      const flank=(z,y,t)=>[s*(width(z)-.056*(1-t)+.024*Math.sin(t*PI*1.06)),y,z];
      const intervals=[[-2.226,-wheelbase-archRadius],[-wheelbase+archRadius,wheelbase-archRadius],[wheelbase+archRadius,2.18]];
      for (const [a,b] of intervals) {
        surface(paint,ai?5:14,ai?3:8,(u,t)=>{
          const z=mix(a,b,u);
          return flank(z,mix(skirt,shoulder(z)-.081,t),t);
        });
      }
      for(const az of [-wheelbase,wheelbase]) {
        const cutout=u=>[az+archRadius*Math.cos(PI*u),radius+archRadius*Math.sin(PI*u)];
        surface(paint,ai?8:30,2,(u,t)=>{
          const [z,y]=cutout(u);
          return flank(z,mix(y,shoulder(z)-.081,t),t+.9*Math.sin(PI*u)*(1-t));
        });
        surface(black,ai?8:28,1,(u,t)=>{
          const [z,y]=cutout(u);
          const [x]=flank(z,y,.9*Math.sin(PI*u));
          return [x-s*.24*t,y,z];
        });
        if(!ai)surface(paint,32,2,(u,t)=>{
          const [z,y]=cutout(u);
          const [x]=flank(z,y,.9*Math.sin(PI*u));
          return [x+s*(.005+.012*Math.sin(PI*t)),y+t*.022*Math.sin(u*PI),z+t*.022*Math.cos(u*PI)];
        });
      }
      cube(carbon,.907*s,skirt-.014,0,.109,.064,2.09);
      if(!ai){
        // Thin hood panel joints and the side skirt's folded metal return.
        surface(carbon,18,1,(u,v)=>{
          const [x,y,z]=upper(mix(-2.181,-1.131,u),s*(.641-.216*(1-u)**2+.007*v));
          return [x,y+.004,z];
        });
        surface(black,16,1,(u,v)=>{
          const [x,y,z]=upper(-2.184+.012*v,s*.429*u);
          return [x,y+.006,z];
        });
        bar(brushed,[.963*s,skirt-.027,-.945],[.963*s,skirt-.027,.971],.006);
        for(const j of [-1,1]){
          const [x,y,z]=flank(j*(wheelbase+archRadius+.073),skirt+.197,.41);
          cube(j<0?reflectors:darkRed,x+s*.005,y,z,.014,.028,.119);
        }
      }
      if(ai){
        bar(black,[s*.806,.767+lift,-.867],[s*1.025,.865+lift,-.82],.026);
        cube(paint,s*1.045,.875+lift,-.82,.187,.111,.16);
        cube(glass,s*1.045,.875+lift,-.736,.159,.087,.009);
        cube({lightBank,slot:s<0?2:3},s*1.135,.866+lift,-.836,.012,.026,.113);
      }
      if(road){
        const seam=(z,t,depth=.006)=>{
          const [x,y]=flank(z,mix(skirt,shoulder(z)-.081,t),t);
          return [x+s*depth,y,z];
        };
        for(const z of muscle?[-.906,.653]:[-.931,.112,.985]){
          for(let i=0;i<6;i++){
            const p=t=>seam(z-Math.sign(z)*.062*(1-t)**2,t);
            bar(black,p(i/6),p((i+1)/6),.004);
          }
        }
        for(const z of muscle?[.498]:[-.064,.794]){
          bar(black,seam(z-.076,.851),seam(z+.077,.85),.021);
          bar(chrome,seam(z-.071,.861,.023),seam(z+.071,.86,.023),.012);
        }
        surface(suv?black:chrome,18,1,(u,v)=>seam(-.96+1.92*u,.09+v*(suv?.162:.025)));
        bar(black,[s*.826,1+lift-.12,-.876],[s*1.073,.978+lift,-.812],.032);
        surface(paint,14,8,(u,v)=>[s*(1.07+.12*Math.cos(2*PI*u)*Math.sin(PI*v)),.978+lift+.074*Math.cos(PI*v),-.847+.114*Math.sin(2*PI*u)*Math.sin(PI*v)]);
        surface(chrome,16,1,(u,v)=>[s*(1.07+.107*Math.cos(2*PI*u)*v),.978+lift+.057*Math.sin(2*PI*u)*v,-.73-v*.05]);
        bar(white,[s*1.17,.976+lift,-.896],[s*1.111,.976+lift,-.957],.008);
        if(suv){
          cube(carbon,s*1.017,.255,0,.121,.073,1.978);
          bar(chrome,[s*1.075,.269,-.984],[s*1.075,.269,.984],.015);
          bar(brushed,[s*.682,1.843,-.572],[s*.682,1.843,1.639],.026);
          for(const z of [-.531,.451,1.611])cube(black,s*.682,1.795,z,.087,.102,.119);
        }
      } else if(!ai){
        const outer=(z,h)=>{
          const [x]=flank(z,h,(h-skirt)/(shoulder(z)-.081-skirt));
          return [x+s*.006,h,z];
        };
        // Side intakes and the faceted lower door pressing.
        const a=outer(1.014,.724), b=outer(.338,.52), c=outer(.819,.213);
        surface(carbon,6,5,(u,v)=>outer(mix(.338+.481*v,1.006,u),mix(.52-.307*v,.724-.484*v,u)));
        face(paint,b,outer(-.93,.218),outer(.9,.211));
        bar(black,a,b,.014);
        bar(black,b,c,.01);
        bar(black,outer(-.847,.697),outer(-.733,.236),.006);
        bar(black,outer(.23,.65),outer(.432,.659),.018);
        bar(carbon,[s*.86,.77+lift,-.884],[s*1.07,.857+lift,-.82],.022);
        surface(paint,16,8,(u,v)=>[s*(1.065+.117*Math.cos(2*PI*u)*Math.sin(PI*v)),.885+lift+.064*Math.cos(PI*v),-.856+.121*Math.sin(2*PI*u)*Math.sin(PI*v)]);
        surface(glass,18,1,(u,v)=>[s*(1.065+.099*Math.cos(2*PI*u)*v),.885+lift+.048*Math.sin(2*PI*u)*v,-.732-v*.012]);
        bar(white,[s*1.164,.883+lift,-.914],[s*1.094,.883+lift,-.973],.007);
        const doorLine=(v,off)=>outer(.424-.182*v+.01*off,.654-.38*v);
        surface(black,13,1,doorLine);
        surface(black,15,1,(u,v)=>outer(-.738+.982*u,.245+.03*u+.007*v));
      }
    }
    // Curved glasshouse. The windshield is swept into the flanks at each corner.
    const roofWidth=suv?.788:road?.716:.675, windowWidth=road?.883:.849;
    function lid(x,z){
      return [roofWidth*x,top-.051*x*x-.024*((z-roofF)/(roofR-roofF)-.5)**2*4,z];
    }
    surface(paint,ai?4:16,3,(u,v)=>lid(u*2-1,mix(roofF,roofR,v)));
    const footF=muscle?-1.014:sport?-1.321:-1.301, footR=suv?2.118:sport?1.59:road?1.692:1.574;
    function screen(x,t,rear){
      const z=rear?footR-(suv?.091:.193)*x*x:footF+.223*x*x;
      const end=lid(x,rear?roofR:roofF);
      return [x*mix(windowWidth,roofWidth,t),mix((road?(rear?.906:.837):rear?.949:.755)+lift,end[1],t)+.04*Math.sin(PI*t),mix(z,end[2],t)];
    }
    if(!ai){
      // Follow the curved glasshouse at the belt line. The parcel shelf
      // obscures the painted surface which joins the bonnet to the boot.
      const interior=standard(gt||sedan?0x443123:0x22232b,.8,.06);
      interior.name='Seat upholstery';
      surface(black,24,24,(u,v)=>{
        const t=(2*u-1)*.991,a=screen(t,.01,false),b=screen(t,.01,true);
        const z=mix(a[2],b[2],v),x=mix(a[0],b[0],v);
        return [x,Math.max(upper(z,x/width(z))[1]+.016,mix(a[1],b[1],v)+.002),z];
      });
      const rounded=(m,x,y,z,dx,dy,dz)=>{
        surface(m,14,7,(u,v)=>{
          const round=t=>Math.sign(t)*Math.abs(t)**.63;
          const ring=round(Math.sin(PI*v));
          return [x+dx*ring*round(Math.cos(2*PI*u)),y+dy*round(Math.cos(PI*v)),z+dz*ring*round(Math.sin(2*PI*u))];
        });
      };
      const seatZ=sport||muscle?.206:.228;
      for(const s of sides){
        const x=s*.386;
        rounded(interior,x,top-.369,seatZ,.231,.202,.084);
        rounded(interior,x,top-.187,seatZ+.028,.122,.102,.071);
        for(const side of sides){
          const a=x+side*.172;
          rounded(interior,a,top-.37,seatZ-.069,.056,.16,.069);
          bar(gt||sedan?brushed:darkRed,[a,top-.46,seatZ-.138],[a,top-.282,seatZ-.125],.006);
          bar(brushed,[x+side*.059,top-.245,seatZ+.017],[x+side*.059,top-.166,seatZ+.031],.008);
        }
        if(suv||sedan||gt)rounded(interior,x,top-.334,.907,.145,.096,.077);
      }
      const wheelY=top-.331, wheelZ=muscle?-.406:-.482;
      column=new T.Group();
      column.position.set(-.386,wheelY,wheelZ);
      column.rotation.x=-.34;
      steering=new T.Group();steering.name='Steering wheel';column.add(steering);
      const kit=panels(steering);
      kit.surface(black,28,6,(u,v)=>{
        const r=.133+.018*Math.cos(v*2*PI);
        return [Math.cos(u*2*PI)*r,Math.sin(u*2*PI)*r,Math.sin(v*2*PI)*.018];
      });
      kit.cube(interior,0,0,0,.098,.071,.051);
      for(const s of sides)kit.bar(brushed,[0,-.016,0],[s*.121,.011,0],.014);
      kit.bar(brushed,[0,-.019,0],[0,-.124,0],.011);
      kit.finish();
      rounded(black,-.386,wheelY-.027,wheelZ-.159,.194,.098,.146);
      const mirrorZ=roofF-.091;
      bar(black,[0,top-.018,roofF+.021],[0,top-.13,mirrorZ],.012);
      cube(black,0,top-.134,mirrorZ,.251,.077,.033);
      cube(glass,0,top-.134,mirrorZ+.019,.231,.054,.006);
      // The local driver sits just below the roof and disappears on foot,
      // in the garage and in static showroom vehicles.
      occupant=new T.Group();occupant.name='Driver';occupant.visible=false;
      const driver=panels(occupant),skin=standard(0xb67550,.79,0),jacket=standard(0xbcb19d,.85,.03);
      const dark=standard(0x201b1e,.85,0);
      const x=-.386;
      limb(driver,jacket,[x,top-.439,.037],[x,top-.279,.047],.149,.114);
      limb(driver,skin,[x,top-.219,.012],[x,top-.147,-.007],.067,.093);
      limb(driver,dark,[x,top-.138,.005],[x,top-.133,.011],.095,.096);
      driver.cube(dark,x,top-.114,-.087,.192,.014,.156);
      for(const s of sides){
        const shoulder=[x+s*.136,top-.292,.042],elbow=[x+s*.181,wheelY-.087,wheelZ*.49];
        const hand=[x+s*.118,wheelY+.026,wheelZ+.022];
        limb(driver,jacket,shoulder,elbow,.065,.053);
        limb(driver,jacket,elbow,hand,.053,.034);
        limb(driver,skin,hand,[hand[0],hand[1]+.039,hand[2]-.029],.044,.036);
      }
      driver.finish();
    }
    for (const rear of [false,true]){
      surface(rear?rearTint:tint,ai?4:18,ai?2:8,(u,v)=>screen(u*2-1,v,rear));
      if(!ai){
        for(const edge of [0,.95]){
          surface(black,18,1,(u,v)=>{
            const [x,y,z]=screen(u*2-1,edge+v*.05,rear);
            return [x,y+.004,z+(rear?.004:-.004)];
          });
        }
        if(rear&&!sport){
          for(let i=1;i<=9;i++)surface(brushed,14,1,(u,v)=>{
            const [x,y,z]=screen((2*u-1)*.814,.084+i*.083+v*.003,true);
            return [x,y-.003,z-.004];
          });
        }
        if(!rear)for(const s of sides){
          // Paired wipers parked in staggered arcs on the windshield.
          const start=s<0?-.87:-.03;
          surface(carbon,12,1,(u,v)=>{
            const [x,y,z]=screen(start+.783*u,.056+.041*u+v*.019,false);
            return [x,y+.009,z-.005];
          });
        }
      }
      for(const s of sides) {
        surface(paint,2,ai?2:8,(u,v)=>{
          const [x,y,z]=screen(s*(1-u*(rear?.178:.061)),v,rear);
          return [x+s*.009,y+.012,z+(rear?.009:-.009)];
        });
      }
      if(!ai && rear && sport) {
        for(let i=0;i<5;i++) surface(carbon,14,1,(u,v)=>{
          const [x,y,z]=screen((u*2-1)*.811,.105+i*.098+v*.037,true);
          return [x,y+.015+.007*v,z];
        });
      }
    }
    for(const s of sides){
      function sideGlass(u,v) {
        const [x,y,z]=screen(s,v,false),b=screen(s,v,true);
        return [x+s*.014*Math.sin(PI*u)*Math.sin(PI*v),mix(y,b[1],u)+.024*Math.sin(PI*u)*v,mix(z,b[2],u)];
      }
      surface(tint,ai?3:12,ai?2:8,sideGlass);
      surface(paint,ai?3:12,1,(u,t)=>{
        const [x,y,z]=sideGlass(u,0);
        return [mix(x,s*width(z),t),mix(y,shoulder(z)-.065,t),z];
      });
      const divider=road&&!muscle?.435:.652;
      if(road)surface(chrome,18,1,(u,v)=>{
        const [x,y,z]=sideGlass(u,.031*v);
        return [x+s*.01,y,z];
      });
      for(const [a,b,mat] of [[0,.05,paint],[divider,divider+.043,black],[suv?.923:muscle?.764:.853,1,paint]]){
        surface(mat,1,ai?2:8,(u,v)=>{
          const [x,y,z]=sideGlass(mix(a,b,u),v);return [x+s*.013,y,z];
        });
      }
      surface(paint,ai?4:12,1,(u,v)=>{
        const [x,y,z]=sideGlass(u,.91+v*.09);return [x+s*.013,y,z];
      });
    }
    // Nose and tail caps roll around into the side intakes. All fascia parts follow
    // the same convex surface so the reflections stay coherent while orbiting.
    // The sheet metal rolls over both bumpers, with a recess for each light cluster.
    const aft=(x,y,d=0)=>{
      const edge=1-(x/.885)**4;
      const roll=.029*Math.sin(5.8*(y-.26))-.048*Math.exp(-((y-.75)**2)/.008);
      return [x,y+lift,2.18+(.066+roll)*edge+d];
    };
    const nose=(x,y,d=0)=>[x,y+lift,-2.226-(.076-.049*Math.sin(y*8))*(1-(x/.804)**4)-d];
    for(const rear of [true,false]){
      const z=rear?2.18:-2.226, w=width(z), fn=rear?aft:nose;
      surface(paint,ai?10:32,ai?4:22,(u,v)=>{
        const t=u*2-1;
        return fn(w*t, mix(skirt-lift,upper(z,t)[1]-lift-.002,v));
      });
      surface(paint,ai?10:32,1,(u,v)=>{
        const t=u*2-1, [x,y]=upper(z,t);
        return [x,y-.002,mix(z,fn(x,0)[2],v)];
      });
      // Splitters.
      surface(carbon,ai?8:24,1,(u,v)=>{
        const t=u*2-1;
        return fn(t*(w+.013),skirt-lift-.027,v*.098-.058);
      });
      surface(black,ai?8:24,1,(u,v)=>fn((u*2-1)*(w+.013),skirt-lift-.046+v*.05,.041));
    }
    function strip(mat,fn,x1,x2,lo1,lo2,hi1,hi2,d,n=6) {
      const rows=Math.max(1,Math.ceil(Math.max(hi1-lo1,hi2-lo2)/(ai?.14:.046)));
      surface(mat,n,rows,(u,v)=>fn(mix(x1,x2,u),mix(mix(lo1,lo2,u),mix(hi1,hi2,u),v),d));
    }
    if(road){
      // The utility vehicle carries more cladding, the fastback has separate
      // vertical tail lenses, and the saloon uses a thin wraparound light bar.
      const panel=(m,fn,x1,x2,y,h,d=.015)=>strip(m,fn,x1,x2,y,y,y+h,y+h,d,18);
      const low=skirt-lift;
      panel(black,nose,-.785,.785,.405,.235);
      panel(black,nose,-.459,.459,low+.022,.17);
      panel(carbon,aft,-.84,.84,low,.17);
      panel(suv?brushed:carbon,aft,-.49,.49,low+.014,.093,.028);
      panel(black,aft,-.852,.852,.584,.218);
      panel(chrome,aft,-.841,.841,.791,.013,.023);
      panel(red,aft,-.188,.188,.841,.019,.018);
      const plateY=.46+lift;
      cube(black,0,plateY,2.265,.519,.204,.075);
      registration(body,plateY,2.304);
      for(let j=-5;j<=5;j++){
        const x=.076*j;
        bar(suv?chrome:brushed,nose(x,.42,.024),nose(x,.617,.024),suv?.014:.006);
      }
      for(const s of sides){
        face(chrome,aft(0,.651,.028),aft(s*.1,.741,.028),aft(s*.057,.741,.028),aft(0,.701,.028));
        if(muscle){
          // Racing stripes follow the curvature of hood, canopy and boot lid.
          for(const [a,b] of [[-2.226,-.98],[1.643,2.18]])surface(carbon,4,20,(u,v)=>{
            const [x,y,z]=upper(mix(a,b,v),s*(.038+u*.194));
            return [x,y+.004,z];
          });
          surface(carbon,5,5,(u,v)=>{
            const [x,y,z]=lid(s*(.045+u*.248),mix(roofF,roofR,v));
            return [x,y+.004,z];
          });
          for(let i=0;i<3;i++){
            const x=.416+i*.138;
            strip(darkRed,aft,s*x,s*(x+.12),.593,.597,.773,.779,.024);
            strip(red,aft,s*(x+.022),s*(x+.083),.606,.61,.757,.762,.036);
          }
          for(const x of [.511,.704])surface(white,26,1,(u,v)=>nose(s*(x+(.087-.021*v)*Math.cos(PI*2*u)),.521+(.081-.019*v)*Math.sin(PI*2*u),.041));
        }else{
          strip(darkRed,aft,.389*s,.852*s,.6,.603,.773,.786,.026);
          strip(red,aft,(suv?.455:.094)*s,.825*s,.711,.742,.741,.771,.033,14);
          strip(red,aft,.471*s,.812*s,.657,.662,.677,.69,.032);
          if(suv)panel(red,aft,.77*s,.829*s,.61,.15,.044);
          strip(white,nose,s*.432,s*.779,.529,.551,.579,.608,.029);
          strip(white,nose,s*.504,s*.778,.469,.482,.484,.504,.028);
        }
        panel(black,nose,s*.538,s*.75,low+.063,.114);
        panel(white,nose,s*.578,s*.713,low+.118,.017,.029);
        panel(darkRed,aft,s*.647,s*.799,.371,.033,.027);
        for(const x of muscle?[.599,.737]:[.692]){
          const pipe=(r,u,d)=>[s*x+r*Math.sin(2*PI*u),skirt+.09+r*Math.cos(2*PI*u),2.306+d];
          surface(brushed,24,1,(u,v)=>pipe(.068,u,-.16*v));
          surface(chrome,24,1,(u,v)=>pipe(.068-.014*v,u,.005*v));
          surface(black,24,1,(u,v)=>pipe(.054*(1-v),u,.005-.02*v));
        }
      }
      if(suv){
        cube(paint,0,1.752,1.846,1.56,.059,.203);
        cube(red,0,1.749,1.951,.426,.02,.012);
        bar(black,[-.36,1.248,2.112],[.042,1.247,2.126],.015);
      }
      if(muscle)cube(carbon,0,.996,2.109,1.76,.075,.148);
    }else{
    strip(black,nose,-.44,.44,.176,.176,.41,.41,.006);
    strip(black,aft,-.878,.878,.65,.65,.846,.846,ai?.029:.009,32);
    strip(black,aft,-.719,.719,.149,.149,.337,.337,.012,16);
    if(ai){
      strip({lightBank,slot:4},aft,-.2,.2,.405,.405,.567,.567,.02);
      strip(red,aft,-.22,.22,.875,.875,.895,.895,.024);
      for(const s of sides){
        const indicator={lightBank,slot:s<0?2:3};
        strip(indicator,aft,s*.665,s*.852,.663,.67,.708,.725,.054,4);
        strip(indicator,nose,s*.575,s*.787,.386,.373,.421,.409,.036,4);
        strip(black,aft,s*.49,s*.7,.24,.24,.327,.327,.043,3);
      }
    }
    else {
      cube(black,0,.485,2.264,.518,.212,.046);
      strip(carbon,aft,-.881,.881,.85,.85,.871,.871,.016,38);
      // The lower edge of the decklid and its integrated central stop light.
      strip(red,aft,-.245,.245,.901,.901,.917,.917,.011);
      strip(carbon,aft,-.48,.48,.33,.33,.347,.347,.017,14);
      strip(brushed,aft,-.46,.46,.33,.33,.338,.338,.024,16);
      registration(body);
      // Carved vanes underneath the rear bumper.
      for(const x of [-.42,-.26,-.095,.095,.26,.42]){
        const d=2.331-x*x*.065;
        face(carbon,[x,.122,d],[x,.332,d-.071],[x,.248,1.817],[x,.114,1.817]);
        bar(brushed,[x,.122,d],[x,.332,d-.071],.009);
        cube(carbon,x,.128,d-.149,.021,.046,.297);
      }
      for(const x of [-.339,-.227,-.114,0,.114,.227,.339]) {
        bar(carbon,nose(x,.191,.018),nose(x,.395,.018),.009);
      }
      for(let j=0;j<5;j++) {
        const h=.205+.038*j;
        strip(carbon,nose,-.425,.425,h,h,h+.009,h+.009,.016);
      }
    }
    for(const s of sides){
      // Lower front intakes, headlamps, and a swept daytime running light.
      strip(black,nose,s*.504,s*.776,.198,.176,.407,.366,.024);
      const beam=(u,v,h)=>{
        const z=-2.222+.309*u;
        const [x,y]=upper(z,s*(.499+.344*v+.046*u));
        return [x,y+.012+h,z];
      };
      surface(glass,ai?2:8,3,(u,v)=>beam(u,v,0));
      surface(white,ai?2:8,1,(u,v)=>beam(u,.762+v*.179,.008));
      strip(white,nose,s*.41,s*.765,.44,.427,.471,.458,.015);
      if(!ai) {
        for(let k=0;k<3;k++)surface(white,1,1,(u,v)=>beam(.067+k*.223+u*.117,.062+.526*v,.009));
        for(let k=0;k<3;k++)strip(carbon,nose,s*.527,s*.762,.235+.053*k,.212+.053*k,.25+.053*k,.227+.053*k,.029);
        surface(carbon,1,12,(u,v)=>{
          const z=mix(-2.101,-1.277,v),[x,y]=upper(z,s*(.38-.15*v+.033*u));
          return [x,y+.005,z];
        });
      }
      // LED blades, stepped lens undercut, and full-width signature strip.
      if(ai&&muscle){
        for(const x of [.427,.563,.699])
          strip(red,aft,s*x,s*(x+.078),.728,.728,.834,.834,.048,2);
      }else if(ai&&suv){
        strip(red,aft,s*.753,s*.843,.734,.734,.836,.836,.046,3);
        strip(red,aft,s*.472,s*.775,.804,.804,.839,.839,.046,4);
      }else if(gt){
        for(const x of [.446,.686]){
          surface(red,ai?14:32,1,(u,v)=>aft(s*(x+(.103-.023*v)*Math.cos(PI*2*u)),.75+(.074-.017*v)*Math.sin(PI*2*u),ai?.049:.023));
        }
        strip(red,aft,s*.104,s*.337,.737,.737,.75,.75,ai?.049:.021);
      }else{
        if(!ai)strip(darkRed,aft,s*.36,s*.856,.683,.688,.813,.823,.015);
        strip(red,aft,s*.069,s*.853,.776,.785,.803,.815,ai?.046:.021,ai?6:14);
        strip(red,aft,s*.427,s*.79,.712,.728,.734,.751,ai?.046:.021);
      }
      if(!ai){
        if(sport)strip(red,aft,s*.785,s*.852,.728,.789,.751,.811,.022);
        if(sport)for(let j=0;j<7;j++){
          const x=.439+j*.049;
          strip(red,aft,s*x,s*(x+.019),.69+j*.002,.69+j*.002,.704+j*.002,.704+j*.002,.024,1);
        }
        strip(darkRed,aft,s*.468,s*.755,.334,.317,.357,.342,.046,8);
        strip(chrome,aft,s*.469,s*.756,.353,.34,.358,.345,.05,8);
        for(let i=0;i<(sport?6:2);i++) {
          const x=s*(.238+.076*i);
          strip(carbon,aft,x,x+s*.023,.678,.678,.765,.765,.016);
        }
        // Raised metal chevron and inset engine vents.
        face(chrome,aft(0,.694,.027),aft(s*.102,.769,.027),aft(s*.052,.765,.027),aft(0,.731,.027));
        // Tapered recesses below the lamps and exposed, swept louvres.
        function vent(u,v,d) {
          const x=mix(.274+.101*(1-v),.785+.072*v,u);
          const y=mix(.395-.04*u,.573+.042*u,v);
          return aft(s*x,y,d);
        }
        surface(black,18,6,(u,v)=>vent(u,v,.015));
        surface(paint,20,3,(u,v)=>vent(u,.989+.151*v,.016+.032*Math.sin(v*PI)));
        surface(paint,20,3,(u,v)=>vent(u,-.143+.144*v,.016+.024*Math.sin(v*PI)));
        for(let i=0;i<5;i++){
          surface(carbon,14,1,(u,v)=>vent(.025+u*.949,.062+i*.182+v*.119,.018+.021*v));
          surface(brushed,14,1,(u,v)=>vent(.025+u*.949,.181+i*.182+v*.038,.039-.006*v));
        }
        strip(darkRed,aft,s*.686,s*.807,.53,.531,.552,.553,.042);
        for(let i=0;i<4;i++)surface(carbon,8,1,(u,v)=>{
          const [x,y,z]=upper(1.616+.076*i+.063*v,s*(.241+.379*u));
          return [x,y+.009+v*.012,z];
        });
        strip(carbon,aft,s*.39,s*.824,.143,.165,.377,.354,.025,14);
        // The tips are rigid, unlike the pressed panel around their cutouts.
        for(const x of [s*.529,s*.726]){
          const y=.273, z=2.345-.107*x*x;
          const pipe=(r,t,l)=>[x+r*Math.cos(t*2*PI),y+r*.936*Math.sin(t*2*PI),z+l];
          surface(brushed,32,1,(u,v)=>pipe(.09,u,-.165*v),false);
          surface(chrome,32,8,(u,v)=>pipe(.081+.01*Math.cos(PI*v),u,.011*Math.sin(PI*v)),false);
          surface(brushed,32,1,(u,v)=>pipe(.071,u,-.027*v),false);
          surface(black,32,1,(u,v)=>pipe(.071-.013*v,u,-.027-.009*v),false);
          surface(tire,32,1,(u,v)=>pipe(.059*(1-v),u,-.035),false);
        }
      }
    }
    if(!ai) {
      // Edge-to-edge aerofoil with tapered end plates.
      for(const s of sides) {
        if(sport){
          face(carbon,[.55*s,.929,1.827],[.55*s,1.067,2.006],[.55*s,1.071,2.148],[.55*s,.926,2.089]);
          bar(black,[.55*s,.914,1.827],[.55*s,1.066,2.017],.018);
          face(carbon,[s*.923,1.016,1.894],[s*.923,1.094,1.914],[s*.923,1.145,2.162],[s*.923,1.027,2.183]);
        }
      }
      const h=sport?1.069:.987+lift;
      const span=sport?.924:.831;
      surface(carbon,20,10,(u,v)=>{
        const t=2*u-1;
        const z=sport?2.063:2.121;
        return [span*t,h+.021*Math.sin(2*PI*v)+.021*t*t+.021*Math.cos(2*PI*v),z+.122*Math.cos(2*PI*v)-.041*t*t];
      });
    }

    }
    }
    // Wheel geometry shares the same local axle. The whole knuckle steers,
    // while the spokes and grooved tire tread spin independently of the brake.
    if(ai){
      finish();shadow(car);
      trafficWheels(car,radius,wheelbase,suv?6:sedan?8:5);
      return car;
    }
    const wheels = [];
    const centers=special?(f80?[-1.30,1.365]:[-1.415,1.296]):[-wheelbase,wheelbase];
    for (const s of sides) for(const z of centers){
      const knuckle=new T.Group(), wheel=new T.Group();
      const axleX=special?(f80?(z<0?.8505:.83):(z<0?.8745:.831)):road?(muscle&&z>0?.909:.877):z>0?.907:.868;
      const rollingRadius=special?(z<0?.3395:f80?.3702:.3555):radius;
      const kit=panels(wheel);
      wheel.name=z<0?'Front rim':'Rear rim';
      knuckle.name=z<0?'Front knuckle':'Rear knuckle';
      function ring(mat,inner,outer,x1,x2,steps=36){
        kit.surface(mat,steps,1,(u,v)=>{
          const r=mix(inner,outer,v), x=s*mix(x1,x2,v);
          return [x,r*Math.cos(2*PI*u),r*Math.sin(2*PI*u)];
        });
      }
      ring(tire,radius,radius,-.133,.094);
      ring(tire,radius,radius-.023,.094,.126);
      ring(tire,radius-.023,radius*.756,.126,.128);
      ring(black,radius-.031,radius-.029,.129,.129);
      ring(black,radius*.805,radius*.816,.13,.13);
      ring(tire,.258,radius*.797,.129,.129);
      ring(tire,0,radius,-.133,-.133);
      ring(black,0,radius*.76,.097,.097);
      ring(chrome,.25,.275,.126,.128);
      ring(carbon,.244,.263,.13,.13);
      ring(black,.237,.25,.082,.125);
      ring(chrome,.043,.211,.103,.103);
      ring(carbon,.197,.201,.104,.104);
      ring(brushed,.057,.1,.106,.107);
      ring(carbon,.021,.067,.143,.142);
      ring(chrome,0,.022,.145,.145);
      for (const y of [-.064,-.021,.021,.064]) {
        ring(black,radius+.001,radius+.001,y,y+.007);
      }
      function wheelPoint(angle,dist,depth) {
        return [s*depth,Math.sin(angle)*dist,Math.cos(angle)*dist];
      }
      for(let j=0;j<42;j++){
        const a=2*PI*j/42;
        for(const side of sides){
          const tread=(t,k)=>wheelPoint(a+.083*t+.023*k,radius+.0011,.023*side+.069*side*t);
          kit.face(black,tread(0,0),tread(0,1),tread(1,1),tread(1,0));
        }
        const d=j%2?.156:.181;
        kit.face(black,wheelPoint(a-.024,d,.105),wheelPoint(a,d+.004,.105),
          wheelPoint(a+.024,d,.105),wheelPoint(a,d-.004,.105));
      }
      const spokes=special?(f80?5:record?8:5):road?(muscle?5:suv?6:8):5;
      for(let k=0;k<spokes;k++) {
        const a=k*2*PI/spokes;
        for(const b of sides) {
          kit.face(carbon,wheelPoint(a-.47,.053,.144),wheelPoint(a+b*.319-.107,.26,.136),
            wheelPoint(a+b*.319+.109,.26,.136),wheelPoint(a+.47,.053,.144));
          kit.bar(record?black:muscle||f80?brushed:chrome,wheelPoint(a+b*.27,.053,.147),wheelPoint(a+b*.319,.255,.139),suv||special?.013:.007);
          const t=a+b*.45;
          kit.face(black,wheelPoint(t,.168,.106),wheelPoint(t+.068,.168,.106),
            wheelPoint(t+.068,.188,.106),wheelPoint(t,.188,.106));
        }
        const p=wheelPoint(a,.041,.146);
        kit.cube(chrome,...p,.011,.011,.011);
      }
      kit.finish();
      // Fixed to the steering knuckle so the caliper follows the wheel
      // lock without revolving with the drilled brake disc.
      const brakes=panels(knuckle);
      brakes.surface(darkRed,10,4,(u,v)=>{
        const a=(z<0?0:PI)-.54+1.08*u;
        return wheelPoint(a,.159+.068*v,.114+.012*Math.sin(v*PI));
      });
      brakes.cube(darkRed,s*.114,0,-Math.sign(z)*.179,.019,.149,.056);
      brakes.finish();
      knuckle.add(wheel);
      if(road)knuckle.scale.z=1/car.scale.z;
      if(special){
        const width=f80?(z<0?.285:.345):(z<0?.285:.355);
        knuckle.scale.set(width/.279,rollingRadius/radius,rollingRadius/radius);
      }
      knuckle.position.set(s*axleX,rollingRadius,z);
      car.add(knuckle);
      wheels.push({knuckle,wheel,front:z<0,rollingRadius,x:s*axleX*car.scale.x});
    }
    finish();
    if(column)body.add(column);
    if(occupant&&!occupant.parent)body.add(occupant);
    shadow(car);
    if(!ai)installDamage(car,body);
    const [hz,damping,dive,lean,centre]=ride[type]||ride.sport;
    const pitch=suspensionSpring(hz*1.12,damping),roll=suspensionSpring(hz,damping);
    const base=(centers[1]-centers[0])*car.scale.z;
    car.userData.update=function(dt,speed,steer,brake,lights,lateralG=0,longitudinalG=0,ridden=true){
      // A zero-time frame holds the chase result. Only a fresh grid or a
      // garage preview should discard spring momentum and stow the wings.
      const reset=!dt&&(!ridden||(!speed&&!lateralG&&!longitudinalG));
      if(occupant){
        occupant.visible=!!ridden;
        occupant.rotation.z+=(-.015*lateralG-occupant.rotation.z)*(reset?1:1-Math.exp(-dt*10));
      }
      if(steering)steering.rotation.z=steer*3.5;
      if(animateAero)animateAero(dt,speed,steer,brake,reset);
      const nose=pitch(dt,dive*Math.max(-1.7,Math.min(1.3,longitudinalG)),reset);
      const bank=roll(dt,-lean*Math.max(-1.5,Math.min(1.5,lateralG)),reset);
      // Progressive bump stops limit travel at the most compressed corner.
      // Pivot above the road while wheel centres stay fixed to the axles.
      const travel=Math.abs(nose)*Math.max(-centers[0],centers[1])+Math.abs(bank)*.91;
      const stop=travel>.031?(.031+.011*Math.tanh((travel-.031)/.011))/travel:1;
      body.rotation.set(nose*stop,0,bank*stop);
      body.position.set(0,-centre,0).applyQuaternion(body.quaternion);
      body.position.y+=centre;
      // Ackermann steering puts both front tyres on concentric paths about
      // the rear axle. The outer wheels also cover more ground per revolution.
      const tangent=Math.tan(steer);
      for (const {knuckle,wheel,front,rollingRadius,x} of wheels){
        const ratio=1+x*tangent/base;
        const path=front?Math.hypot(ratio,tangent):ratio;
        wheel.rotation.x=(wheel.rotation.x-speed*dt*path/rollingRadius)%(2*PI);
        if(front)knuckle.rotation.y=Math.atan(tangent/ratio*car.scale.z/car.scale.x);
      }
      red.color.setHex(brake?0xff6257:lights?0xff1c20:0xdd1025);
      if(glow)glow(brake,lights);
      white.color.setHex(lights?0xf6fcff:0xc8d9e5);
    };
    return car;
  }

  // Deform the panel, grille and fittings together in local coordinates.
  // Wheel and suspension geometry is separate. Base positions are kept only
  // for cars that have been hit, so recovery restores the exact shape.
  function installDamage(car,body){
    let previous=null,original=null;
    car.userData.damage=function(hit){
      if(hit===previous)return;
      previous=hit;
      if(!hit){
        if(!original)return;
        for(const [geo,points] of original){
          geo.attributes.position.array.set(points);
          geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
        }
        original=null;return;
      }
      if(!(hit.speed>5.4))return;
      if(!original){
        original=new Map();
        for(const o of body.children){
          if(o.isMesh&&!o.material.transparent)original.set(o.geometry,o.geometry.attributes.position.array.slice());
        }
      }
      const force=Math.min(.225,(hit.speed-5.4)*.009);
      const dx=hit.localX,dz=hit.localZ;
      const hx=hit.contactX??(-dx*hit.radius),hz=hit.contactZ??(-hit.arm-dz*hit.radius);
      for(const o of body.children){
        const geo=o.geometry,base=original.get(geo);
        if(!base)continue;
        const attr=geo.attributes.position,a=attr.array;
        let dirty=false;
        for(let i=0;i<a.length;i+=3){
          const x=(base[i]*o.scale.x+o.position.x)*car.scale.x;
          const y=base[i+1]*o.scale.y+o.position.y;
          const z=(base[i+2]*o.scale.z+o.position.z)*car.scale.z;
          const d=(x-hx)**2+2.1*(y-.53)**2+(z-hz)**2;
          if(d>1.6)continue;
          const fall=(1-d/1.6)**2;
          const fold=Math.sin(15*x+9*z+18*y)*.125;
          const depth=force*fall*(.96+fold);
          a[i]=base[i]+Math.max(-.23,Math.min(.23,a[i]-base[i]+depth*dx));
          a[i+1]=base[i+1]+Math.max(-.07,Math.min(.07,a[i+1]-base[i+1]+depth*(.075+fold)));
          a[i+2]=base[i+2]+Math.max(-.25,Math.min(.25,a[i+2]-base[i+2]+depth*dz));
          dirty=true;
        }
        if(dirty){attr.needsUpdate=true;geo.computeVertexNormals()}
      }
    };
  }


  // Rounded tubes with independent radii at each end give the riding suit
  // articulated elbows and knees, with overlapping cuffs where fabric meets.
  function limb(kit,mat,a,b,r0,r1=r0){
    const o=new T.Vector3(...a), axis=new T.Vector3(...b).sub(o);
    const unit=axis.clone().normalize();
    const e=unit.clone().cross(new T.Vector3(1,0,0));
    if(e.lengthSq()<.001)e.crossVectors(unit,new T.Vector3(0,1,0));
    e.normalize();
    const f=unit.clone().cross(e);
    kit.surface(mat,12,9,(u,v)=>{
      const t=v<.5?0:1,r=t?r1:r0;
      const a=(v*9-(t?5:4))*PI/8, w=r*Math.cos(a);
      return o.clone().addScaledVector(axis,t).addScaledVector(unit,r*Math.sin(a))
        .addScaledVector(e,w*Math.cos(u*2*PI)).addScaledVector(f,w*Math.sin(u*2*PI)).toArray();
    });
  }

  function motorcycle(color,dual){
    const car=new T.Group(), chassis=new T.Group(), fork=new T.Group(), rider=new T.Group();
    fork.name='Fork';
    rider.name='Rider';
    car.add(chassis);
    chassis.add(fork,rider);
    const half=dual?.75:.72;
    fork.position.z=-.526;
    const frame=panels(chassis), front=panels(fork);
    const paint=paintFor(color,false), rubber=standard(0x151518,.83,.06),
      black=standard(0x181d24,.35,.42), alloy=standard(0x767a81,.29,.65),
      chrome=standard(0xbec7d0,.187,.79), gold=standard(0xd59230,.26,.66),
      glass=standard(0x152239,.129,.61), stripe=standard(0xe6e7e4,.28,.32),
      red=lit(0xed1425), white=lit(0xeaffff), amber=lit(0xff981a);
    const tires=[];
    // The rims, hubs, discs and spokes rotate about the same axle as the
    // rounded tread. Brake calipers and mudguards stay with the suspension.
    for(const rear of [false,true]){
      const parent=rear?chassis:fork, kit=rear?frame:front;
      const wheel=new T.Group(), rotor=panels(wheel);
      const r=dual?(rear?.347:.36):rear?.331:.315;
      const width=rear?(dual?.086:.103):.069, rim=r-width*.99;
      const z=rear?half:-half-fork.position.z;
      wheel.position.set(0,r,z);
      wheel.name=rear?'Rear wheel':'Front wheel';
      parent.add(wheel);
      tires.push({wheel,r});
      const polar=(x,d,a)=>[x,d*Math.cos(2*PI*a),d*Math.sin(2*PI*a)];
      const ring=(m,x0,x1,d0,d1)=>rotor.surface(m,40,1,(u,v)=>polar(mix(x0,x1,v),mix(d0,d1,v),u));
      rotor.surface(rubber,48,14,(u,v)=>{
        const a=PI*(v-.5);
        return polar(Math.sin(a)*width,rim+(r-rim)*Math.cos(a),u);
      });
      ring(black,-width,width,rim-.014,rim-.014);
      ring(alloy,-.09,.09,.043,.043);
      for(const s of sides){
        ring(black,s*width,s*width,rim,rim-.023);
        ring(dual?chrome:paint,s*(width+.001),s*(width+.001),rim-.013,rim-.005);
        ring(chrome,s*.091,s*.091,0,.043);
        const disc=rear?.117:.156;
        ring(alloy,s*.066,s*.066,disc-.044,disc);
        ring(black,s*.064,s*.064,0,disc-.041);
        for(let j=0;j<18;j++){
          const a=j/18;
          rotor.face(black,...[[0,0],[.009,0],[.009,.012],[0,.012]].map(([da,dr])=>polar(s*.067,disc-.029+dr,a+da)));
          if(dual)rotor.bar(chrome,polar(s*.038,.035,a),polar(s*.011,rim-.01,a+s*.063),.0037);
        }
        if(!dual)for(let i=0;i<6;i++){
          const a=i/6;
          rotor.bar(black,polar(s*.029,.033,a),polar(s*.012,rim-.011,a+s*.04),.015);
          rotor.bar(alloy,polar(s*.031,.033,a),polar(s*.027,rim-.014,a+s*.042),.004);
        }
        for(let j=0;j<32;j++){
          const a=j/32;
          rotor.surface(dual?black:rubber,1,4,(u,v)=>{
            const b=v*.94+.034;
            return polar(s*Math.sin(b)*width,rim+(r-rim)*Math.cos(b)+(dual?.006:.0015),a+u*(dual?.021:.005)+v*.04);
          });
        }
        kit.cube(gold,s*.069,r+.045,z+(rear?-.095:.129),.045,.119,.056);
        if(rear){
          kit.bar(alloy,[s*.114,.379,.095],[s*.114,r,z],.038);
          kit.bar(black,[s*.114,.482,.147],[s*.114,r,z],.022);
          kit.bar(chrome,[s*.114,.489,.23],[s*.114,.698,.336],.025);
          for(let j=0;j<8;j++)kit.bar(dual?gold:paint,[s*.114,.489+j*.024,.23+j*.012],[s*.114,.504+j*.024,.238+j*.012],.033);
        }else{
          kit.bar(alloy,[s*.096,r,z],[s*.096,.66,z*.38],.032);
          kit.bar(gold,[s*.096,.594,z*.5],[s*.096,.978,.02],.028);
          kit.bar(chrome,[s*.096,r,z],[s*.096,.513,z*.626],.024);
        }
      }
      if(!rear)kit.surface(paint,10,24,(u,v)=>{
        const angle=mix(-.974,1.23,v),a=(u-.5)*PI*.7;
        const d=r+.055-.049*(1-Math.cos(a))+(dual?.087:0);
        return [.11*Math.sin(a),r+d*Math.cos(angle),z+d*Math.sin(angle)];
      });
      rotor.finish();
    }
    // Axial sections run from the nose to the tail. Each section stores the
    // longitudinal station, half-width, underside and upper edge in metres.
    function shell(mat,rows){
      frame.surface(mat,24,rows.length-1,(u,v)=>{
        const [z,w,b,t]=rows[Math.round((rows.length-1)*v)];
        const a=u*2*PI;
        return [w*Math.sin(a),mix(b,t,.5+Math.cos(a)*.5),z];
      });
    }
    shell(paint,[[-.51,.05,.734,.827],[-.393,.19,.608,.924],[-.242,.222,.534,.966],[-.086,.187,.61,.92],[.081,.112,.695,.811],[.102,.02,.762,.77]]);
    shell(black,[[-.435,.078,.347,.555],[-.257,.201,.185,.735],[.119,.181,.209,.722],[.31,.09,.36,.568]]);
    shell(paint,[[.029,.076,.748,.773],[.245,.124,.61,.796],[.521,.172,.734,dual?.815:.915],[.735,.132,dual?.732:.841,dual?.816:.959],[.83,.073,dual?.767:.879,dual?.815:.953]]);
    shell(rubber,[[.041,.035,.741,.8],[.179,.141,.711,.796],[.371,.157,.729,.817],[.541,.148,.771,dual?.847:.927],[.695,.079,dual?.789:.91,dual?.835:.955]]);
    const tail=dual?.793:.914;
    frame.cube(red,0,tail,.832,.158,.049,.018);
    const glow=brakeGlow(chassis,car,tail,true);
    frame.bar(black,[0,tail,.791],[0,.747,.921],.025);
    frame.cube(black,0,.735,.937,.24,.091,.021);
    registration(chassis,.735,.95,.49);
    if(dual){
      limb(front,black,[0,.981,-.112],[0,.981,-.156],.115);
      front.surface(chrome,28,1,(u,v)=>[.113*v*Math.cos(2*PI*u),.981+.113*v*Math.sin(2*PI*u),-.258-v*.018]);
      front.surface(white,28,1,(u,v)=>[.096*v*Math.cos(2*PI*u),.981+.096*v*Math.sin(2*PI*u),-.295+.016*v]);
    }else{
      shell(paint,[[-.908,.038,.854,.915],[-.819,.193,.777,.979],[-.651,.269,.739,.992],[-.48,.25,.72,.935],[-.407,.203,.611,.834]]);
      shell(glass,[[-.805,.048,.931,.986],[-.736,.141,.938,1.047],[-.636,.167,.949,1.134],[-.531,.122,.947,1.186]]);
    }
    const grip=dual?1.112:.942;
    for(const s of sides){
      frame.bar(black,[s*.083,.889,-.53],[s*.151,.346,.13],.04);
      frame.bar(dual?paint:alloy,[s*.114,.801,-.47],[s*.186,.466,.115],.025);
      frame.bar(dual?paint:alloy,[s*.185,.464,.113],[s*.092,.839,.594],.025);
      frame.bar(chrome,[s*.107,.345,.255],[s*.273,.345,.255],.019);
      frame.bar(chrome,[s*.118,.508,-.323],[s*.129,.197,-.242],.033);
      frame.bar(alloy,[s*.129,.197,-.242],[s*.159,.214,.259],.034);
      frame.bar(chrome,[s*.151,.213,.245],[s*.199,.419,.563],.033);
      if(!dual||s===1){
        const y=dual?.718:.547;
        frame.bar(black,[s*.195,.401,.488],[s*.202,y,.871],.072);
        frame.bar(alloy,[s*.201,y-.02,.824],[s*.202,y,.876],.076);
        frame.cube(rubber,s*.202,y,.879,.095,.07,.006);
      }
      for(let j=0;j<9;j++)frame.cube(alloy,s*.155,.423+j*.026,-.181,.118,.013,.226);
      limb(frame,alloy,[s*.168,.371,-.029],[s*.201,.371,-.029],.117);
      if(!dual){
        frame.face(paint,[s*.28,.876,-.627],[s*.227,.782,-.249],[s*.183,.188,.197],[s*.199,.183,-.279]);
        frame.face(black,[s*.273,.691,-.432],[s*.242,.706,-.288],[s*.225,.448,-.139]);
        frame.bar(stripe,[s*.29,.838,-.629],[s*.235,.39,-.029],.012);
        frame.bar(white,[s*.053,.866,-.905],[s*.203,.907,-.805],.022);
      }
      frame.bar(amber,[s*.104,tail-.046,.824],[s*.162,tail-.046,.85],.017);
      front.bar(black,[0,.941,.046],[s*.223,grip,.104],.021);
      front.bar(rubber,[s*.214,grip,.104],[s*(dual?.427:.362),grip,.138],.028);
      front.bar(chrome,[s*.207,grip,.081],[s*.338,grip,.037],.009);
      front.bar(black,[s*.194,grip,.067],[s*.374,grip+.155,.023],.011);
      limb(front,black,[s*.351,grip+.146,.017],[s*.414,grip+.154,.023],.043);
      limb(front,chrome,[s*.346,grip+.146,.024],[s*.414,grip+.154,.028],.038);
    }
    frame.finish();
    front.finish();
    // The rider's wrists follow the bars, with elbow room for full lock.
    const suit=panels(rider);
    const jacket=standard(0x2e343e,.61,.081), denim=standard(0x1b2534,.89,.01);
    const shoulderY=dual?1.373:1.246, shoulderZ=dual?.034:-.143;
    const arms=[];
    limb(suit,denim,[-.071,.868,.24],[.071,.868,.24],.111);
    limb(suit,jacket,[0,.978,.203],[0,shoulderY-.063,shoulderZ+.041],.129,.161);
    limb(suit,jacket,[-.144,shoulderY,shoulderZ],[.144,shoulderY,shoulderZ],.093);
    limb(suit,rubber,[0,shoulderY,shoulderZ],[0,shoulderY+.145,shoulderZ-.076],.079);
    const headY=shoulderY+.221, headZ=shoulderZ-.114;
    limb(suit,paint,[0,headY-.035,headZ],[0,headY+.022,headZ],.138,.143);
    limb(suit,black,[0,headY-.092,headZ-.005],[0,headY-.092,headZ-.059],.105,.093);
    suit.surface(glass,24,6,(u,v)=>{
      const a=(u-.5)*PI*1.157;
      return [.147*Math.sin(a),headY-.059+.099*v,headZ-.186*Math.cos(a)];
    });
    suit.surface(stripe,28,1,(u,v)=>{
      const a=u*PI*2;
      return [.149*Math.sin(a),headY+.036+.016*v,headZ+.145*Math.cos(a)];
    });
    for(const s of sides){
      const hip=[s*.1,.88,.225],knee=[s*.245,.616,-.092],ankle=[s*.226,.425,.251];
      limb(suit,denim,hip,knee,.104,.077);
      limb(suit,denim,knee,ankle,.074,.051);
      limb(suit,black,ankle,[s*.226,.484,.143],.063,.069);
      limb(suit,black,[s*.226,.406,.271],[s*.226,.403,.116],.063,.057);
      limb(suit,alloy,[s*.226,.357,.271],[s*.226,.354,.116],.019);
      const elbow=[s*.296,grip+.087,dual?-.068:-.136];
      limb(suit,jacket,[s*.153,shoulderY,shoulderZ],elbow,.082,.063);
      limb(suit,paint,[s*.212,shoulderY+.035,shoulderZ],[s*.301,grip+.148,elbow[2]],.031,.021);
      limb(suit,stripe,[s*.129,shoulderY+.036,shoulderZ+.066],[s*.046,shoulderY-.042,shoulderZ+.18],.015);
      // Local forearm runs down +Z. Re-aiming it keeps gloves attached at
      // maximum steering angle without any per-frame geometry allocation.
      const arm=new T.Group(), sleeve=panels(arm);
      limb(sleeve,jacket,[0,0,0],[0,0,.179],.066,.051);
      limb(sleeve,black,[0,0,.169],[0,0,.251],.053,.052);
      limb(sleeve,alloy,[0,0,.182],[0,0,.193],.054);
      sleeve.finish();
      rider.add(arm);
      arm.position.set(...elbow);
      const hand=new T.Vector3(s*(dual?.317:.291),grip+.017,.116);
      arms.push({arm,hand});
    }
    const aim=new T.Vector3(), forward=new T.Vector3(0,0,1);
    function poseArms(){
      for(const {arm,hand} of arms){
        aim.copy(hand).applyQuaternion(fork.quaternion).add(fork.position).sub(arm.position);
        arm.scale.z=aim.length()/.251;
        arm.quaternion.setFromUnitVectors(forward,aim.normalize());
      }
    }
    poseArms();
    suit.finish();
    shadow(car,.344,.464);
    car.userData.update=(dt,speed,steer,brake,lights,lateralG=0,longitudinalG=0,ridden=true)=>{
      rider.visible=ridden;
      const t=1-Math.exp(-dt*11);
      const roll=ridden?Math.atan(lateralG*.8+steer*Math.min(.21,Math.abs(speed)*.042)):0;
      chassis.rotation.z+=(Math.max(-.79,Math.min(.79,roll))-chassis.rotation.z)*t;
      chassis.position.y=-.086*(1-Math.cos(chassis.rotation.z));
      fork.rotation.y=steer;
      if(ridden)poseArms();
      for(const {wheel,r} of tires)wheel.rotation.x=(wheel.rotation.x-speed*dt/r)%(2*PI);
      red.color.setHex(brake?0xff6456:lights?0xff1922:0xcd1226);
      white.color.setHex(lights?0xf8fcff:0xbdcbd5);
      glow(brake,lights);
    };
    return car;
  }

  // Both bike rigs mount the front axle on a steerable fork and the rear
  // directly on the frame. Pitch before lean and take up the displacement
  // in the fork and rear spring so the wheels stay planted during braking.
  function bikeSuspension(car){
    const fork=car.getObjectByName('Fork'),frame=fork.parent;
    const front=car.getObjectByName('Front wheel'),rear=car.getObjectByName('Rear wheel');
    const frontY=front.position.y,rearY=rear.position.y,animate=car.userData.update;
    frame.rotation.order='ZXY';
    car.userData.update=(dt,speed,steer,brake,lights,lateralG=0,longitudinalG=0,ridden=true)=>{
      animate(dt,speed,steer,brake,lights,lateralG,longitudinalG,ridden);
      if(!dt&&!ridden){frame.rotation.z=0;frame.position.y=0}
      const target=.016*Math.max(-2,Math.min(1.2,longitudinalG));
      const angle=ridden?mix(frame.rotation.x,target,1-Math.exp(-dt*13)):0;
      const s=Math.sin(angle),c=Math.cos(angle);
      frame.rotation.x=angle;
      frame.position.z=-s*(frontY+rearY)*.5;
      front.position.y=(frontY+s*(fork.position.z+Math.cos(steer)*front.position.z))/c;
      rear.position.y=(rearY+s*rear.position.z)/c;
    };
    return car;
  }

  window.createCar=function createCar(color=0xff5314,type='sport',ai=false){
    if(!ai&&['h2r','m1000rr','s1000rr'].includes(type)){
      const glow=(body,car,height)=>brakeGlow(body,car,height,true,type==='h2r'?.899:.929);
      return finishBody(bikeSuspension(window.buildSuperbike(type,color,{T,PI,sides,mix,panels,standard,lit,paintFor,shadow,registration,brakeGlow:glow,limb})));
    }
    if(!ai&&(type==='bike'||type==='scrambler'))return finishBody(bikeSuspension(motorcycle(color,type==='scrambler')));
    if(!ai)return finishBody(build(color,type,false));
    if(!traffic.has(type))traffic.set(type,build(0xffffff,type,true));
    const car=traffic.get(type).clone();
    car.traverse(o=>{
      if(!o.isMesh)return;
      if(o.material.name==='Lacquer')o.material=paintFor(color,true);
    });
    animateTraffic(car);
    return car;
  };
})();

