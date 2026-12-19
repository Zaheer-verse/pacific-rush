// Indoor residents share three geometry batches. Each actor has a lightweight
// hierarchy of joints for body sway, gestures, conversation and eye contact.
(function(root){
'use strict';
const T=root.THREE,pi=Math.PI,ink=0x1c2636,cream=0xfff1d9,gold=0xdcb36a;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const complexions=[0xbc7751,0x81462c,0xeeba94,0x9b5539,0xd28b64,0x7d4b38];
const hairColors=[0x231c1c,0x241716,0x754026,0x292021,0x4c2717,0x281a19];
root.buildRoomPeople=function buildRoomPeople(scene,room,layout){
 const actors=[],groups=[],batches={ball:[],tube:[],box:[]};
 const bone=(parent,x=0,y=0,z=0)=>{
  const joint=new T.Object3D();
  joint.position.set(x,y,z);
  if(parent)parent.add(joint);
  return joint;
 };
 const stamp=new T.Object3D(),matrix=new T.Matrix4();
 function part(parent,shape,col,x,y,z,w,h,d,rz=0,rx=0){
  stamp.position.set(x,y,z);stamp.scale.set(w,h,d);
  stamp.rotation.set(rx,0,rz);stamp.updateMatrix();
  batches[shape].push({parent,col,local:stamp.matrix.clone()});
 }
 function person(x,z,yaw,role,shirt,scale=1){
  const k=actors.length,skin=complexions[k],hair=hairColors[k];
  const seated=role==='seated',runner=role==='runner',staff=role==='staff'||role==='barista'||role==='server';
  const longHair=k%2===0,pants=staff?ink:k===3?0x545d63:0x304258;
  const suit=role==='staff';
  const base=bone(null,x,0,z);
  base.rotation.y=yaw;base.scale.setScalar(scale);
  const hips=seated?(room.id==='hotel'?.656:.61)/scale:.922;
  const torso=bone(base,0,hips,0),head=bone(torso,0,.666,.018);
  // Chairs and treadmill decks already supply their own collisions.
  if(!seated&&!runner)layout.walls.push({x,z,r:.3,a:.3,b:.3});
  const oval=(...args)=>part(args[0],'ball',...args.slice(1));
  const rod=(...args)=>part(args[0],'tube',...args.slice(1));
  const box=(...args)=>part(args[0],'box',...args.slice(1));
  oval(base,pants,0,hips,0,.185,.104,.126);
  rod(torso,shirt,0,.296,0,.208,.487,.133);
  oval(torso,shirt,0,.463,0,.233,.139,.144);
  oval(torso,shirt,0,.085,0,.188,.065,.132);
  rod(torso,skin,0,.6,.01,.065,.148,.068);
  rod(torso,suit?cream:shirt,0,.57,0,.111,.068,.096);
  if(suit){
   box(torso,cream,0,.429,.137,.11,.261,.017);
   box(torso,room.id==='hotel'?0xa23731:0x2086a0,0,.408,.151,.047,.286,.018);
   for(const dir of [-1,1]){
    box(torso,shirt,dir*.085,.414,.149,.072,.303,.021,-dir*.27);
    box(torso,cream,dir*.039,.531,.161,.049,.072,.016,-dir*.52);
   }
   for(const y of [.15,.226])oval(torso,gold,0,y,.131,.01,.01,.006);
  }
  if(role==='barista'||role==='server'){
   box(torso,role==='server'?0xb0422c:0x17504a,0,.204,.14,.307,.474,.025);
   box(torso,0x1c6156,0,.129,.16,.252,.116,.017);
   for(const s of [-1,1])box(torso,0x17504a,s*.119,.47,.128,.041,.195,.036,-.26*s);
  }
  if(staff){
   box(torso,gold,-.121,.421,.167,.078,.032,.007);
   box(torso,ink,-.121,.422,.172,.052,.004,.002);
  }
  // Sculpted face, nose, ears, brows and separate eyelids.
  oval(head,skin,0,.068,0,.094,.135,.103);
  oval(head,skin,0,.013,.021,.078,.075,.084);
  oval(head,skin,0,.04,.106,.017,.03,.018,0,-.15);
  oval(head,hair,0,.132,-.017,.101,.102,.115);
  oval(head,hair,0,.053,-.066,.095,.105,.063);
  oval(head,0x874039,0,.001,.104,.027,.005,.005);
  const eyes=bone(head,0,.068,.091);
  for(const side of [-1,1]){
   oval(head,skin,side*.092,.047,-.003,.016,.031,.018);
   oval(eyes,cream,side*.036,0,0,.019,.008,.009);
   oval(eyes,hair,side*.036,0,.007,.007,.008,.005);
   oval(head,hair,side*.037,.089,.094,.026,.005,.007,side*.11);
   oval(head,hair,side*.085,.096,-.007,.017,.045,.057);
   if(longHair)oval(head,gold,side*.097,.019,.006,.007,.009,.007);
  }
  if(longHair){
   oval(head,hair,0,.17,-.116,.069,.07,.069);
   oval(head,hair,-.042,.152,.061,.063,.032,.045,-.45);
  }else{
   for(let j=-3;j<=3;j++)oval(head,hair,j*.024,.2-.003*j*j,.04,.032,.04,.069,.38);
  }
  const arms=[],legs=[];
  if(runner||role==='lifter'){
   rod(head,0x50e5d0,0,.123,0,.104,.034,.114);
   for(const s of [-1,1])oval(head,ink,.098*s,.046,0,.026,.044,.043);
  }
  for(const side of [-1,1]){
   const sx=side*.096;
   let foot=base;
   if(runner){
    const hip=bone(base,sx,hips),knee=bone(hip,0,-.439,0);
    foot=bone(knee,0,-.408,0);
    rod(hip,pants,0,-.138,0,.1,.277,.106);
    rod(hip,skin,0,-.344,0,.078,.19,.086);
    oval(knee,skin,0,0,.012,.082,.084,.091);
    rod(knee,skin,0,-.16,0,.065,.322,.067);
    rod(knee,cream,0,-.352,0,.055,.14,.058);
    legs.push({hip,knee,foot,side});
   }else if(seated){
    const knee=.49/scale;
    oval(base,pants,sx,(hips+knee)*.5,.193,.093,.093,.278,0,Math.atan2(hips-knee,.39));
    rod(base,pants,sx,(knee+.077)*.5,.396,.073,knee-.026,.083);
   }else{
    rod(base,pants,sx,.694,0,.093,.471,.094);
    oval(base,pants,sx,.484,.018,.082,.093,.081);
    rod(base,pants,sx,.284,0,.071,.424,.076);
   }
   const toe=seated?.46:.058;
   oval(foot,runner?0xd74d2b:ink,runner?0:sx,runner?0:.078,toe,.071,.074,.152);
   oval(foot,staff?0x13191f:cream,runner?0:sx,runner?-.049:.029,toe,.073,.027,.154);
   const arm=bone(torso,.213*side,.478);
   const elbow=bone(arm,0,-.298,0);
   oval(arm,shirt,0,-.105,0,.073,.194,.084);
   oval(arm,suit?shirt:skin,0,-.259,0,.056,.091,.059);
   oval(elbow,suit?shirt:skin,0,-.119,0,.053,.168,.055);
   if(suit)rod(elbow,cream,0,-.247,0,.049,.037,.05);
   oval(elbow,skin,0,-.306,.006,.037,.076,.048);
   oval(elbow,skin,-.031*side,-.295,.027,.017,.042,.023);
   if(side===1){
    rod(elbow,ink,0,-.221,0,.058,.033,.059);
    box(elbow,gold,.056,-.221,0,.009,.037,.04);
   }
   if(role==='lifter'){
    rod(elbow,0x8c97a3,0,-.328,.015,.018,.341,.018,pi/2);
    for(const s of [-1,1]){
     rod(elbow,0x17212e,.121*s,-.328,.015,.09,.079,.09,pi/2);
     rod(elbow,0x43edda,.14*s,-.328,.015,.092,.012,.092,pi/2);
    }
   }
   const prop=bone(elbow,0,-.334,.018);
   if(side<0&&role==='shopper'){
    for(const d of [-1,1])box(prop,ink,0,-.09,.093*d,.02,.246,.022,.0,-d*.93);
    box(prop,0xb63d28,0,-.224,0,.252,.186,.407);
    box(prop,cream,0,-.149,0,.261,.036,.42);
    for(let j=-1;j<=1;j++)oval(prop,j?0x609142:0xf1b742,0,-.124,j*.13,.074,.077,.066);
   }
   if(side>0&&role==='server'){
    rod(prop,ink,0,.049,0,.245,.024,.245);
    for(const s of [-1,1]){
     rod(prop,0xeaba51,0,.139,.105*s,.059,.16,.059);
     rod(prop,cream,0,.213,.105*s,.061,.034,.061);
    }
   }
   arms.push({arm,elbow,side,prop});
  }
  actors.push({base,torso,head,eyes,x,z,yaw,seated,staff,arms,legs,role,phase:k*2.36});
 }
 if(room.id==='cafe'){
  // Leave clear sight lines around the pastry case and register screens.
  person(3.79,-5.21,-.21,'barista',cream,.98);
  person(-3.79,-5.21,.21,'barista',0xe4b77e);
  person(5.52,1.31,0,'seated',0xca6243,.94);
  person(5.52,3.19,pi,'seated',0x356174,1.04);
  person(-2.58,-1.04,0,'seated',0xeab960,.96);
  person(-2.58,.84,pi,'seated',0x344765,.99);
 }else if(room.id==='hotel'){
  person(.93,-7.44,-.06,'staff',0x155149,.96);
  person(-2.53,-7.44,.15,'staff',0x143a39,1.03);
  person(7.37,-2.15,0,'seated',0xe5ab5d,.95);
  person(7.37,2.15,pi,'seated',0x773530,1.05);
  person(-3.58,.26,.08,'guest',0x155153,.95);
  person(-3.33,1.78,pi+.14,'guest',cream);
 }else if(room.id==='diner'){
  person(2.8,-6.53,-.09,'server',cream,.98);
  person(-2.8,-6.53,.12,'barista',0xe9c890);
  person(-3.38,1.5,-1.24,'server',cream);
  person(-5.08,3.33,pi,'seated',0x438890,.98);
  person(5.08,-2.35,0,'seated',0xf19657,.95);
  person(5.08,-.31,pi,'seated',0x4c7560,1.04);
 }else if(room.id==='market'){
  person(-4.86,5.52,.04,'barista',cream,.97);
  person(1.64,2.25,pi*.45,'shopper',0x7f6986,.98);
  person(-1.56,-2.09,-pi*.45,'shopper',0xba6347);
  person(4.86,5.52,-.08,'barista',cream,1.02);
 }else if(room.id==='gym'){
  person(-3.13,1.4,0,'runner',0x40bca6);
  person(5.88,2.9,-.41,'lifter',0xde663d,1.06);
  person(2.67,-1.02,.19,'guest',0x27678a,1.01);
  person(-7.59,1.4,0,'runner',0xe6843e,.93);
 }else{
  person(.37,-7.95,-.12,'staff',0x203848,.98);
  person(2.05,2.75,pi*.45,'guest',0x9b5340,1.03);
  person(-2.08,-3.38,-pi*.47,'staff',0x203848,.97);
  person(-2.08,-4.69,-.4,'guest',0x24757d);
 }
 layout.contactShadows?.(actors.filter(a=>!a.seated&&!a.legs.length).map(({x,z})=>({x,z,w:1.1,d:.93})));
 const shapes={ball:new T.SphereGeometry(1,14,10),box:new T.BoxGeometry(),tube:new T.CylinderGeometry(1,.9,1,16)};
 const cloth=new T.MeshStandardMaterial({roughness:.72,envMapIntensity:.38});
 for(const shape of Object.keys(batches)){
  const data=batches[shape],mesh=new T.InstancedMesh(shapes[shape],cloth,data.length);
  mesh.name='Residents · '+shape;
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  data.forEach((piece,i)=>mesh.setColorAt(i,new T.Color(piece.col)));
  groups.push({mesh,data});scene.add(mesh);
 }
 let time=0;
 function update(dt,player){
  time+=dt;
  for(const actor of actors){
   const {x,z,yaw,base,torso,head,eyes,seated,staff,arms,legs,role,phase}=actor;
   const t=time+phase,cycle=Math.sin(t*1.17);
   const talk=Math.max(0,Math.sin(t*.93))**2;
   const breath=Math.sin(t*2.8);
   let gaze=.18*cycle;
   if(player){
    const dx=player.x-x,dz=player.z-z;
    const rel=Math.atan2(dx,dz)-yaw;
    const angle=Math.atan2(Math.sin(rel),Math.cos(rel));
    if(Math.abs(angle)<1.46&&dx*dx+dz*dz<(staff?30:6))gaze=clamp(angle,-.85,.85);
   }
   const ease=1-Math.exp(-dt*5.4);
   head.rotation.y+=(gaze-head.rotation.y)*ease;
   head.rotation.x=.03+talk*.088*Math.sin(t*5.7)-.024*breath;
   eyes.scale.y=.07+.93*clamp(Math.abs(t%3.61-2.96)*14,0,1);
   torso.rotation.set((seated?.087:.018)+breath*.009+.035*talk,.051*cycle,.024*Math.sin(t*.78));
   // Solve each leg to the moving belt. One foot sweeps backward under
   // load as the other heel rises, then the knee folds for recovery.
   const stride=t*(1.39+phase*.023);
   if(legs.length){
    const bounce=.046*Math.cos(stride*4*pi+.23);
    base.position.y=.237+(-.106+bounce)*base.scale.y;
    torso.rotation.set(.123,.136*Math.sin(stride*2*pi),.033*Math.cos(stride*2*pi));
    head.rotation.x=-.072;
    for(const {hip,knee,foot,side} of legs){
     const q=(stride+(side>0?.5:0))%1,rise=clamp((q-.375)/.625,0,1);
     const lift=Math.sin(rise*pi);
     const advance=q<.375?.31-q*1.68:-.32*Math.cos(rise*pi)-.163*Math.sin(2*rise*pi);
     const drop=.74+bounce-.299*lift*(1.29-rise);
     const flex=Math.acos(clamp((advance*advance+drop*drop-.439**2-.408**2)/(2*.439*.408),-1,1));
     hip.rotation.x=-Math.atan2(advance,drop)-Math.atan2(.408*Math.sin(flex),.439+.408*Math.cos(flex));
     knee.rotation.x=flex;foot.rotation.x=-hip.rotation.x-flex+lift*.63;
    }
   }
   for(const {arm,elbow,side,prop} of arms){
    const gesture=side===1?talk:.3*Math.max(0,cycle);
    arm.rotation.z=side*(.106+.075*gesture);
    arm.rotation.x=-(seated?.72:staff?.36:.09)-.36*gesture+.022*breath;
    elbow.rotation.x=-(seated?.78:staff?1.03:.33)-gesture*(.97+.18*Math.sin(t*5.11));
    arm.rotation.y=-side*(.18+gesture*.27);
    if(legs.length){
     arm.rotation.set(-.02+.68*side*Math.cos(stride*2*pi),-side*.2,side*.16);
     elbow.rotation.x=-1.47+.11*Math.sin(stride*2*pi);
    }else if(role==='lifter'){
     const curl=.5+.5*side*Math.cos(t*2.82);
     arm.rotation.set(-.085-.23*curl,side*.072,side*.3);
     elbow.rotation.x=-.155-1.99*curl;
     head.rotation.x=.085+.114*curl;
    }else if(role==='shopper'){
     const reach=side>0?.5+.5*Math.sin(t*1.47):0;
     arm.rotation.set(-.12-.841*reach,0,side*.18);
     elbow.rotation.x=-.173-.459*reach;
     head.rotation.x=.167+.169*reach;
     if(side<0)prop.quaternion.copy(torso.quaternion).multiply(arm.quaternion).multiply(elbow.quaternion).invert();
    }else if(role==='server'&&side>0){
     arm.rotation.set(-.48-.102*cycle,.2,.186);elbow.rotation.x=-1.134;
     prop.quaternion.copy(torso.quaternion).multiply(arm.quaternion).multiply(elbow.quaternion).invert();
    }
   }
   base.updateMatrixWorld(true);
  }
  for(const {mesh,data} of groups){
   for(let i=0;i<data.length;i++){
    const {parent,local}=data[i];
    mesh.setMatrixAt(i,matrix.multiplyMatrices(parent.matrixWorld,local));
   }
   mesh.instanceMatrix.needsUpdate=true;
  }
 }
 update(0);
 return update;
};
})(window);
