// Driver rig, in metres. +Z is the back of the jacket. Each moving joint
// batches its fabric, trim and skin into one vertex-coloured mesh.
(() => {
 'use strict';
 const T=THREE, tau=2*Math.PI, clamp=(x,l=0,h=1)=>Math.max(l,Math.min(x,h));
 const mix=(a,b,t)=>a+(b-a)*t, sides=[-1,1];
 const bone=(parent,x=0,y=0,z=0)=>{
  const b=new T.Group(); parent.add(b);b.position.set(x,y,z);return b;
 };
 const skin=0xab6745,blush=0x975738,ink=0x17202a,hair=0x281b19;
 const cream=0xffecd1,white=0xfff7e5,orange=0xed5726,teal=0x185157;
 const denim=0x23334a,fold=0x1c2b43,stitch=0xab8861;

 function tailor(joint,mat){
  const pos=[],colors=[],ids=[];
  function geo(g,col){
   const offset=pos.length/3,v=g.getAttribute('position'), c=new T.Color(col);
   for(let i=0;i<v.count;i++){
    pos.push(v.getX(i),v.getY(i),v.getZ(i));colors.push(c.r,c.g,c.b);
   }
   for(const id of g.index.array)ids.push(id+offset);
   g.dispose();
  }
  function oval(c,x,y,z,w,h,d,tilt=0){
   geo(new T.SphereGeometry(1,12,8).scale(w,h,d).rotateX(tilt).translate(x,y,z),c);
  }
  function piping(c,a,b,r){
   const p=new T.Vector3(...a),q=new T.Vector3(...b),dir=q.clone().sub(p),center=q.add(p).multiplyScalar(.5);
   const g=new T.CylinderGeometry(r,r,dir.length(),6);
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
   geo(g.translate(center.x,center.y,center.z),c);
  }
  // Horizontal rings ordered bottom to top, with optional centre offsets.
  function panels(col,rows,n=22){
   const c=new T.Color(col);
   for(const [j,[y,w,d,z=0,x=0]] of rows.entries()){
    const a=pos.length/3;
    for(let i=0;i<n;i++){
     pos.push(x+w*Math.sin(tau*i/n),y,z+d*Math.cos(tau*i/n));
     colors.push(c.r,c.g,c.b);
     const b=a+i,k=a+(i+1)%n;
     if(j)ids.push(b-n,k-n,b,k-n,k,b);
     if(i>0&&i<n-1){
      if(!j)ids.push(a,b+1,b);
      if(j===rows.length-1)ids.push(a,b,b+1);
     }
    }
   }
  }
  function done(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   g.setIndex(ids);g.computeVertexNormals();
   const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;joint.add(m);
  }
  return {oval,piping,panels,done};
 }

 function embroidery(chest,rows){
  if(typeof document==='undefined')return;
  const el=document.createElement('canvas');el.width=el.height=512;
  const g=el.getContext('2d');if(!g)return;
  const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()};
  const shape=(color,pts)=>{
   g.fillStyle=color;g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();g.fill();
  };
  const navy='#162b38',sand='#fff0cb',aqua='#227579';
  circle(256,246,204,navy);circle(256,246,192,sand);circle(256,246,181,'#ed5726');
  g.save();g.clip();
  circle(240,215,125,'#ffbf37');
  g.fillStyle=sand;
  for(let i=0;i<6;i++)g.fillRect(60,161+i*21,400,4+i);
  shape(navy,[[30,302],[154,187],[183,218],[260,127],[390,267],[425,238],[500,318],[500,465],[0,465]]);
  shape(sand,[[189,242],[260,127],[309,181],[268,161],[250,185],[242,173]]);
  shape(aqua,[[45,280],[342,273],[156,314],[422,287],[244,371],[447,322],[396,453],[83,454]]);
  shape(sand,[[66,294],[337,278],[133,318],[385,310],[221,337],[384,324],[63,370]]);
  g.restore();
  g.translate(256,403);g.transform(1,-.07,-.12,1,0,0);
  g.textAlign='center';g.lineJoin='round';g.lineWidth=20;g.strokeStyle=navy;g.fillStyle=sand;
  g.font='900 77px "Arial Black",sans-serif';g.strokeText('PACIFIC',0,0,419);g.fillText('PACIFIC',0,0,419);
  g.font='bold 27px Arial';g.fillStyle=navy;g.fillText('S A N T A   P A L M A',0,74);
  const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const decal=new T.PlaneGeometry(1,1,24,40),p=decal.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)*.342,y=.383+p.getY(i)*.344;
   const j=rows.findIndex(row=>row[0]>=y),a=rows[j-1],b=rows[j],t=(y-a[0])/(b[0]-a[0]);
   const w=mix(a[1],b[1],t),d=mix(a[2],b[2],t);
   const z=mix(a[3]||0,b[3]||0,t)+d*Math.sqrt(Math.max(0,1-(x/w)**2));
   p.setXYZ(i,x,y,z+.002);
  }
  decal.computeVertexNormals();
  const logo=new T.Mesh(decal,new T.MeshStandardMaterial({map,alphaTest:.42,roughness:.87}));
  logo.receiveShadow=true;chest.add(logo);
 }
 function jacket(chest,mat){
  const {panels,oval,piping,done}=tailor(chest,mat);
  const rows=[[.035,.169,.122],[.084,.185,.134],[.094,.181,.128],[.114,.199,.141],
   [.14,.191,.134],[.16,.201,.145],[.2,.193,.135],[.276,.193,.134],[.374,.211,.147,-.006],
   [.451,.234,.15,-.008],[.51,.233,.14,-.003],[.555,.212,.129],[.582,.182,.115],[.602,.1,.093]];
  panels(cream,rows,36);
  panels(teal,[[.024,.175,.123],[.045,.179,.13],[.086,.185,.136]]);
  panels(orange,[[.041,.181,.132],[.055,.183,.135]]);
  panels(white,[[.059,.184,.136],[.067,.185,.137]]);
  panels(skin,[[.54,.069,.066],[.728,.066,.068,-.018]]);
  panels(teal,[[.565,.124,.113],[.619,.109,.098],[.639,.085,.083]]);
  panels(orange,[[.602,.115,.105],[.61,.113,.103]]);
  panels(white,[[.614,.112,.101],[.62,.11,.099]]);
  for(let i=1;i<rows.length;i++){
   const point=([y,w,d,z=0])=>[0,y,z-d];
   piping(ink,point(rows[i-1]),point(rows[i]),.006);
  }
  for(const s of sides){
   piping(teal,[.1*s,.295,-.124],[.155*s,.178,-.092],.009);
   piping(orange,[.172*s,.486,-.106],[.068*s,.486,-.154],.01);
   oval(teal,.102*s,.427,-.139,.032,.032,.008);
   oval(orange,.102*s,.427,-.146,.019,.019,.006);
   piping(0xd4c2a9,[.204*s,.528,.041],[.145*s,.566,.092],.004);
  }
  oval(0xdbb265,0,.535,-.147,.009,.023,.007);
  done();embroidery(chest,rows);
 }
 function makeHead(joint,mat){
  const {panels,oval,piping,done}=tailor(joint,mat);
  panels(skin,[[-.047,.035,.039,-.041],[-.017,.071,.073,-.023],
   [.027,.083,.084,-.015],[.088,.089,.093,-.009],[.158,.09,.092],[.204,.067,.073]]);
  oval(skin,0,.045,-.106,.019,.029,.017,-.24);
  oval(0x743831,0,.003,-.099,.027,.005,.005);
  panels(0x392820,[[-.05,.029,.04,-.043],[-.039,.049,.057,-.03],[-.018,.073,.076,-.023]]);
  panels(hair,[[.002,.064,.047,.043],[.045,.09,.064,.042],[.105,.096,.082,.03],[.183,.098,.11]]);
  for(const s of sides){
   oval(skin,s*.089,.045,0,.016,.035,.021);oval(blush,s*.099,.046,.003,.008,.023,.011);
   oval(hair,s*.085,.079,-.04,.009,.042,.013);
   oval(ink,s*.039,.067,-.097,.043,.028,.012);
   piping(ink,[s*.076,.077,-.096],[s*.094,.078,.013],.005);
  }
  piping(ink,[-.035,.075,-.107],[.035,.075,-.107],.005);
  for(let i=-4;i<=4;i++)oval(hair,.016*i,.019+.004*Math.sin(2*i),.09-.0014*i*i,.013,.027,.012);
  panels(0x122932,[[.102,.102,.115],[.155,.106,.118],[.198,.089,.102],[.222,.042,.053],[.225,.014,.018]]);
  oval(teal,0,.1,-.123,.102,.011,.085,-.075);
  oval(orange,0,.229,0,.011,.006,.012);
  oval(orange,0,.155,-.116,.032,.028,.008);
  panels(orange,[[.105,.104,.118],[.111,.105,.119]]);
  piping(ink,[-.039,.129,.115],[.039,.129,.115],.014);
  piping(0xd0ad79,[-.014,.129,.129],[.014,.129,.129],.006);
  done();
 }
 function limbs(root,chest,s,mat){
  const hip=bone(root,s*.094),knee=bone(hip,0,-.437),foot=bone(knee,0,-.424);
  const arm=bone(chest,s*.217,.496),elbow=bone(arm,0,-.292);
  let b=tailor(hip,mat);
  b.panels(denim,[[-.462,.068,.067],[-.426,.071,.079],[-.394,.075,.08],[-.385,.071,.077],
   [-.355,.081,.084],[-.332,.078,.081],[-.127,.091,.105],[.018,.093,.11],[.049,.08,.095]]);
  b.piping(stitch,[s*.09,-.064,0],[s*.076,-.34,0],.002);
  b.oval(fold,0,-.012,.081,.065,.063,.032);
  b.piping(stitch,[-.044,-.02,.108],[0,-.049,.112],.002);
  b.piping(stitch,[.044,-.02,.108],[0,-.049,.112],.002);
  b.done();
  b=tailor(knee,mat);
  b.panels(denim,[[-.408,.059,.058],[-.361,.052,.052],[-.34,.064,.06],[-.317,.054,.051],
   [-.295,.06,.059],[-.267,.054,.053],[-.135,.07,.074,.01],[-.062,.068,.071],[0,.071,.076],[.036,.058,.062]]);
  b.panels(fold,[[-.421,.057,.057],[-.383,.061,.062]]);
  b.piping(stitch,[s*.068,-.079,.01],[s*.054,-.264,.01],.002);
  b.done();
  b=tailor(foot,mat);
  b.panels(ink,[[-.084,.061,.143,-.058],[-.076,.065,.148,-.058]]);
  b.panels(white,[[-.077,.066,.149,-.058],[-.053,.065,.149,-.058],[-.041,.064,.145,-.058]]);
  b.panels(teal,[[-.041,.065,.145,-.058],[-.013,.065,.14,-.058],[.002,.06,.112,-.035],[.033,.055,.071],[.047,.053,.056]]);
  b.oval(cream,0,-.023,-.143,.061,.026,.068);
  b.oval(orange,0,-.01,.074,.043,.036,.014);
  for(let i=0;i<4;i++)b.piping(white,[-.043,.017-i*.007,-.072-i*.013],[.043,.017-i*.007,-.072-i*.013],.004);
  b.piping(orange,[s*.058,-.03,-.103],[s*.063,.006,-.036],.009);
  b.done();
  b=tailor(arm,mat);
  b.panels(cream,[[-.331,.053,.062],[-.267,.07,.076],[-.24,.062,.069],[-.21,.077,.079],
   [-.181,.071,.075],[-.112,.078,.084],[-.026,.082,.093],[.029,.072,.075],[.055,.041,.052],[.06,.012,.019]]);
  b.panels(teal,[[-.18,.076,.08],[-.104,.081,.087]]);
  b.panels(orange,[[-.159,.08,.083],[-.124,.081,.086]]);
  b.oval(teal,s*.078,-.059,0,.007,.039,.037);
  b.oval(orange,s*.084,-.059,0,.006,.026,.023);
  b.done();
  b=tailor(elbow,mat);
  b.panels(cream,[[-.244,.05,.052],[-.226,.062,.065],[-.187,.056,.061],[-.165,.066,.069],
   [-.148,.062,.064],[-.084,.07,.076],[-.04,.061,.067],[.007,.069,.074],[.04,.053,.057]]);
  b.panels(teal,[[-.27,.044,.044],[-.231,.056,.056]]);
  b.panels(orange,[[-.252,.05,.051],[-.246,.052,.053]]);
  b.oval(skin,0,-.306,0,.032,.065,.046);
  b.oval(skin,-s*.019,-.302,-.034,.018,.042,.019,-.38);
  for(let i=0;i<4;i++){
   b.oval(skin,-s*.006,-.367+(i===3?.011:0),-.03+i*.02,.012,.039,.011);
   b.oval(skin,-s*.019,-.39+(i===3?.011:0),-.03+i*.02,.018,.012,.01);
  }
  b.done();
  return {hip,knee,foot,arm,elbow,s};
 }
 window.createWalker=function(){
  const actor=new T.Group(),root=bone(actor),chest=bone(root),head=bone(chest,0,.67,-.024);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,envMapIntensity:.37});
  const waist=tailor(root,mat);
  waist.oval(denim,0,-.006,0,.18,.123,.111);waist.done();
  jacket(chest,mat);makeHead(head,mat);
  const limbsBySide=sides.map(s=>limbs(root,chest,s,mat));
  let time=0,phase=0,amount=0,running=0,lastYaw,turn=0,reverse=0;
  function pose(dt,speed=0,yaw=0){
   const v=Math.abs(speed),f=1-Math.exp(-dt*13);
   const delta=yaw-(lastYaw??yaw);lastYaw=yaw;
   const rate=dt>0&&Math.abs(delta)<.5?clamp(delta/dt/2.72,-1,1):0;
   turn=mix(turn,rate,f);
   reverse=mix(reverse,speed<-.05?1:0,f);
   amount=mix(amount,clamp(v/.92),f);running=mix(running,clamp((v-2)/3.5),f);
   const cadence=.92+.38*clamp(v/2)+running*.41;
   const pivot=Math.abs(turn)*(1-amount),idle=1-amount-pivot;
   time+=dt;phase=(phase+dt*(amount*cadence+1.29*pivot))%1;
   const sway=Math.sin(phase*tau)*(amount+.72*pivot),breath=Math.sin(time*2.7)*idle;
   const weight=Math.sin(time*1.13)*idle;
   // Look into the turn first. The shoulders follow while the pelvis shifts
   // over the planted foot. A standing turn lifts alternate shoes in place.
   const glance=.21*Math.sin(time*1.32)*Math.pow(Math.sin(time*.43),4)*idle;
   const travel=1-2*reverse;
   // Stance time times road speed determines foot travel while grounded.
   const stride=mix(.51,.224,running);
   const sweep=clamp(v*stride/(cadence*Math.max(amount,.01)),.44,.785);
   root.position.set(.024*sway+.018*weight,.934-.043*amount-.024*running-.012*(amount+pivot)*Math.cos(2*tau*phase)-.004*breath,0);
   chest.rotation.set(-.031-running*.21*travel+.008*breath,.128*amount*Math.cos(tau*phase)*travel+.11*turn+.16*glance,-.039*sway+.016*weight+(.025+.085*running)*turn);
   head.rotation.set(.024+.11*running*travel+.021*breath,-.79*chest.rotation.y+glance+.43*turn+.045*Math.sin(time*1.26)*idle,.014*sway-.046*turn);
   for(const {hip,knee,foot,arm,elbow,s} of limbsBySide){
    const t=(phase+(s>0?.5:0))%1, ground=t<stride;
    const u=ground?t/stride:(t-stride)/(1-stride);
    const back=sweep*(.51+.103*running),front=sweep-back;
    const lift=ground?0:Math.sin(Math.PI*Math.pow(u,.77));
    const z=amount*travel*(ground?mix(-front,back,u):mix(back,-front,u*u*(3-2*u))+.17*running*Math.sin(tau*u))
             +s*.079*turn*(1-amount)*Math.cos(t*tau);
    const toe=amount*(1-.64*reverse)*(ground?.13-.45*u**4:-.32*(1-u)+.13*u-(.32+.44*running)*Math.sin(Math.PI*u));
    const y=.084*Math.cos(toe)+Math.max(-.208*Math.sin(toe),.09*Math.sin(toe))
             +lift**1.7*(amount*(.075+running*.235)+pivot*.072);
    // Solve a two-link leg to the planted ankle, then compensate foot pitch.
    const h=root.position.y-y,d=clamp(Math.hypot(h,z),.04,.861);
    const a=.437,b=.424;
    hip.rotation.x=Math.atan2(-z,h)+Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1));
    knee.rotation.x=-Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1));
    foot.rotation.x=toe-hip.rotation.x-knee.rotation.x;
    foot.rotation.y=-s*.062+.17*turn*(ground?.5-u:2*lift-.5+u);
    arm.rotation.z=s*(.112+.042*running+.008*breath)+.033*turn;
    arm.rotation.x=-.126-.23*running-(travel*amount*(.395+.36*running)+.092*pivot)*Math.cos(tau*(t-.055))+.019*breath+.025*s*weight;
    elbow.rotation.x=.235+.19*amount+.77*running-.148*amount*Math.cos(tau*t);
   }
  }
  actor.userData.pose=pose;pose(0);
  return actor;
 };
})();
