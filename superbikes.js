// Metric superbikes. The axle distance, tyre profiles and body envelopes
// follow the 2025 H2R, 2023 M RR and 2025 S RR specifications respectively.
(function(){
'use strict';
window.buildSuperbike=function(type,color,kit){
 const {T,PI,sides,mix,panels,standard,lit,paintFor,shadow,registration,brakeGlow,limb}=kit;
 const ninja=type==='h2r',m=type==='m1000rr',tau=PI*2;
 const length=ninja?2.070:m?2.085:2.073,base=ninja?1.45:1.457;
 const radius=ninja?.298:m?.302:.299,back=length-base-radius;
 const first=-length*.5+radius,last=first+base;
 const car=new T.Group(),chassis=new T.Group(),fork=new T.Group(),rider=new T.Group();
 chassis.name=ninja?'H2R trellis':m?'M RR carbon':'S RR aluminum';
 fork.name='Fork';rider.name='Rider';
 car.add(chassis);chassis.add(fork,rider);
 fork.position.z=-.516;
 const frame=panels(chassis),front=panels(fork);
 const paint=paintFor(color,false),rubber=standard(0x131419,.81,.045),
  black=standard(0x111622,.35,.42),carbon=standard(0x222631,.215,.56,{envMapIntensity:1.22}),
  alloy=standard(0x777e8a,.29,.68),chrome=standard(0xdbe3ed,.183,.82),
  gold=standard(0xe89935,.28,.59),blue=standard(0x1148bc,.24,.26),
  lime=standard(0x75ec12,.22,.2,{emissive:0x183901,emissiveIntensity:.48}),
  lipstick=standard(0xe51f39,.24,.28),ice=standard(0x2ba7fa,.31,.32),
  stripe=standard(0xf6f9fd,.32,.19),accent=ninja?lime:m?ice:lipstick,
  glass=standard(0x2a3b52,.105,.57,{transparent:true,opacity:.68,depthWrite:false}),
  red=lit(0xff0b26),white=lit(0xe9fbff),amber=lit(0xff8511);
 const wheels=[];
 // Curved shoulder sections roll onto the side of the slick during banking.
 for(const rear of [false,true]){
  const r=rear?back:radius,half=rear?(m?.100:.095):.060,rim=.216;
  const holder=rear?chassis:fork,support=rear?frame:front;
  const z=rear?last:first-fork.position.z;
  const wheel=new T.Group(),rotor=panels(wheel);
  wheel.name=rear?'Rear wheel':'Front wheel';wheel.position.set(0,r,z);holder.add(wheel);
  wheels.push({wheel,r});
  function radial(x,d,u){return [x,d*Math.cos(tau*u),d*Math.sin(tau*u)]}
  function ring(mat,x0,x1,d0,d1,start=0,end=1,segments=48){
   rotor.surface(mat,segments,1,(u,v)=>radial(mix(x0,x1,v),mix(d0,d1,v),mix(start,end,u)));
  }
  function profile(u,v,out=0){
   const a=PI*(v-.5);
   return radial((half+out)*Math.sin(a),rim+(r-rim+out)*Math.cos(a),u);
  }
  rotor.surface(rubber,56,16,(u,v)=>profile(u,v));
  ring(black,-half,half,rim-.02,rim-.02);
  ring(alloy,-.091,.091,.041,.041);
  for(const s of sides){
   ring(carbon,s*half,s*half,rim,rim-.024);
   ring(accent,s*(half+.001),s*(half+.001),rim-.009,rim-.004);
   for(let j=0;j<3;j++){
    const start=j/3;
    ring(stripe,s*(half+.002),s*(half+.002),rim-.017,rim-.011,start,start+.068,5);
    if(!ninja)ring(m?lipstick:ice,s*(half+.002),s*(half+.002),rim-.017,rim-.011,start+.07,start+.104,4);
   }
   ring(chrome,s*.092,s*.092,0,.041);
   const disc=rear?(ninja?.125:.11):ninja?.165:.16;
   if(!rear||s===1){
    ring(alloy,s*.065,s*.065,disc-.041,disc);
    ring(black,s*.064,s*.064,.041,disc-.04);
    for(let j=0;j<26;j++){
     const a=j/26;
     rotor.surface(black,6,1,(u,v)=>radial(s*.066,disc-.018+.005*v*Math.sin(u*tau),a+.006*v*Math.cos(u*tau)));
     if(j%2===0)ring(gold,s*.067,s*.067,disc-.044,disc-.036,a,a+.008,1);
    }
    support.cube(ninja?alloy:blue,s*.076,r+(rear?-.075:.05),z+(rear?-.063:.132),.042,rear?.059:.118,.053);
    support.cube(m?lipstick:stripe,s*.098,r+(rear?-.075:.05),z+(rear?-.063:.132),.004,.043,.012);
   }
   const count=ninja?5:m?7:5;
   for(let j=0;j<count;j++){
    const a=j/count;
    const root=radial(s*.022,.035,a),joint=radial(s*.019,m?.146:.102,a+.037);
    rotor.bar(carbon,root,joint,m?.013:.018);
    for(const k of sides){
     const tip=radial(s*.019,rim-.013,a+.036+k*(m?.023:.046));
     rotor.bar(ninja?alloy:carbon,joint,tip,ninja?.009:.012);
    }
    if(ninja)rotor.bar(chrome,radial(s*.041,.04,a),radial(s*.036,.111,a+.037),.0027);
   }
   if(!ninja)for(let j=0;j<26;j++){
    rotor.surface(black,1,4,(u,v)=>profile(j/26+u*.003+v*.031,.5+s*(.038+v*.27),.0009));
   }
   if(rear){
    // A single-sided arm leaves the Kawasaki's right rim exposed.
    if(!ninja||s===-1){
     support.bar(ninja?black:alloy,[s*.128,.397,.128],[s*.125,r,z],.043);
     support.bar(black,[s*.132,.483,.143],[s*.127,r,z],.03);
     support.bar(black,[s*.132,.399,.129],[s*.129,.479,.146],.037);
    }
   }else{
    support.bar(chrome,[s*.105,r,z],[s*.105,.619,z*.39],.023);
    support.bar(ninja?carbon:gold,[s*.105,.518,z*.65],[s*.105,.972,.029],.029);
    support.bar(black,[s*.105,.513,z*.65],[s*.105,.554,z*.584],.033);
    support.bar(alloy,[s*.106,r-.028,z],[s*.106,.427,z*.813],.032);
    if(m){
     support.surface(carbon,28,2,(u,v)=>[s*(.128-.005*v),r+.17*v*Math.cos(u*tau),z+.17*v*Math.sin(u*tau)]);
     support.bar(ice,[s*.132,r+.153,z-.04],[s*.132,r+.07,z-.143],.007);
    }
   }
  }
  if(rear){
   ring(gold,-.148,-.148,.08,.101);
   for(const d of sides)support.bar(gold,[-.148,r+d*.098,z],[-.148,.405+d*.059,.086],.009);
  }else{
   support.surface(m||ninja?carbon:paint,14,26,(u,v)=>{
    const a=(u-.5)*PI*.73,t=mix(-.99,m?1.59:1.25,v),d=r+.051-.046*(1-Math.cos(a));
    return [.104*Math.sin(a),r+d*Math.cos(t),z+d*Math.sin(t)];
   });
  }
  rotor.finish();
 }
 // Superelliptic cross sections give the tank rounded flanks and the
 // body kit its chamfered edges. Rows are z, half width, bottom and top.
 function hull(mat,rows,shape=.72,slices=24){
  frame.surface(mat,slices,rows.length-1,(u,v)=>{
   const [z,w,b,t]=rows[Math.round(v*(rows.length-1))];
   const a=u*tau;
   const power=q=>Math.sign(q)*Math.abs(q)**shape;
   return [w*power(Math.sin(a)),mix(b,t,.5+.5*power(Math.cos(a))),z];
  });
 }
 hull(carbon,[[-.395,.117,.434,.793],[-.292,.195,.242,.733],[.061,.166,.197,.712],[.197,.093,.303,.59]]);
 hull(paint,[[-.484,.105,.709,.869],[-.369,.197,.68,.984],[-.248,.223,.682,1.022],[-.126,.212,.695,1.021],[-.055,.178,.744,.993],[.063,.131,.757,.867],[.121,.076,.773,.821]],.84);
 hull(black,[[.015,.122,.649,.782],[.212,.157,.634,.789],[.436,.154,.716,.875],[.705,.087,.88,.935]]);
 // Seat and upswept tail cowl.
 const end=ninja?.862:.891,tip=ninja?.998:1.032;
 hull(ninja?paint:m?carbon:paint,[[.096,.119,.702,.783],[.345,.163,.686,.841],[.493,.175,.769,.936],[.665,.149,.86,tip],[end,.074,tip-.057,tip-.019],[end+.006,.006,tip-.053,tip-.029]],.62);
 hull(rubber,[[.045,.074,.789,.834],[.14,.133,.743,.829],[.32,.161,.771,.833],[.428,.157,.793,.904],[.522,.148,.846,.933],[.602,.127,.893,.953]]);
 hull(m?carbon:black,[[.547,.112,.947,.974],[.707,.112,.94,tip+.024],[end,.062,tip-.036,tip-.018]]);
 const tail=tip-.041;
 for(const s of sides){
  frame.bar(red,[0,tail-.021,end+.016],[s*.074,tail+.008,end+.014],.013);
  frame.bar(red,[s*.074,tail+.008,end+.014],[s*.134,tail-.032,.729],.011);
  frame.face(accent,[s*.165,.842,.526],[s*.146,.911,.686],[s*.076,tail+.016,end],[s*.148,.943,.669]);
 }
 const glow=brakeGlow(chassis,car,tail,true);
 if(!ninja){
  frame.bar(black,[0,.937,.788],[0,.743,.956],.021);
  frame.cube(black,0,.742,.957,.232,.087,.013);
  registration(chassis,.742,.966,.469);
  for(const s of sides)frame.bar(amber,[s*.076,.787,.917],[s*.152,.793,.921],.013);
 }
 // Rear spring, headers, clutch cover and right titanium exhaust.
 frame.bar(chrome,[0,.415,.361],[0,.713,.152],.029);
 frame.surface(gold,96,6,(u,v)=>{
  const a=14*PI*u,d=.05+.008*Math.sin(tau*v),z=mix(.355,.161,u);
  return [d*Math.cos(a),.41+u*.295+d*Math.sin(a)*.56,z+d*Math.sin(a)*.83+.009*Math.cos(tau*v)];
 });
 for(let j=0;j<4;j++){
  const x=(j-1.5)*.067;
  frame.bar(chrome,[x,.448,-.292],[x,.192,-.237],.027);
  frame.bar(alloy,[x,.192,-.237],[x*.45,.192,.199],.027);
 }
 for(const s of sides){
  frame.surface(alloy,30,1,(u,v)=>[s*(.176+.02*v),.405+.112*v*Math.cos(tau*u),-.016+.112*v*Math.sin(tau*u)]);
  for(let i=0;i<9;i++)frame.cube(chrome,s*.198,.405+.103*Math.cos(tau*i/9),-.016+.103*Math.sin(tau*i/9),.013,.012,.012);
  frame.bar(black,[s*.117,.495,.114],[s*.222,.389,.267],.022);
  frame.bar(alloy,[s*.148,.372,.256],[s*.297,.372,.256],.018);
  frame.bar(chrome,[s*.182,.348,.092],[s*.202,.371,.245],.011);
 }
 const pipeTip=ninja?.667:m?.859:.888,pipeY=ninja?.418:m?.593:.542;
 frame.bar(alloy,[.048,.192,.167],[.195,.274,.379],.058);
 const pipe=(mat,start,stop,w0,w1)=>frame.surface(mat,24,1,(u,v)=>{
  const t=mix(start,stop,v),w=mix(w0,w1,v);
  return [.20+.042*t+w*Math.cos(tau*u),mix(.274,pipeY,t)+w*.82*Math.sin(tau*u),mix(.363,pipeTip,t)-.47*w*Math.sin(tau*u)];
 });
 pipe(ninja?chrome:m?carbon:alloy,0,1,.052,.079);
 pipe(chrome,.06,.12,.062,.067);pipe(ninja?carbon:chrome,.92,1,.081,.082);
 pipe(black,1,1,.078,0);pipe(rubber,1,1.002,.051,0);

 // The fairings wrap around the fork, leaving the wheel well clear.
 hull(carbon,[[-.346,.088,.255,.351],[-.257,.217,.158,.36],[-.069,.191,.132,.257],[.174,.138,.143,.23],[.285,.084,.196,.221]],.56);
 hull(paint,[[-.963,.012,.804,.854],[-.888,.136,.749,.929],[-.743,.256,.692,.992],[-.574,.268,.68,.969],[-.41,.201,.609,.849]],ninja?.55:.76,ninja?12:24);
 // Allow four millimetres for the black trim on top of the screen.
 const peak=(ninja?1.16:m?1.224:1.205)-.004;
 const screen=(u,v)=>{
  const a=(u-.5)*PI,c=Math.cos(a);
  return [Math.sin(a)*(.131+.044*v),.892+.053*v+c*(.054+(peak-.999)*v),mix(-.857,-.482,v)+.092*(1-c)];
 };
 frame.surface(glass,22,8,screen);
 for(let i=0;i<18;i++)frame.bar(black,screen(i/18,1),screen((i+1)/18,1),.004);
 frame.cube(black,0,.973,-.588,.169,.085,.034);
 frame.cube(blue,0,.978,-.566,.137,.049,.012);
 for(let j=0;j<11;j++)frame.cube(j>7?lipstick:white,(j-5)*.011,.984,-.556,.007,.009,.004);
 const grip=.961;
 for(const s of sides){
  front.bar(black,[0,.941,.046],[s*.223,grip,.104],.021);
  front.bar(rubber,[s*.214,grip,.104],[s*.362,grip,.138],.028);
  front.bar(chrome,[s*.207,grip,.081],[s*.338,grip,.037],.009);
  front.bar(black,[s*.207,grip,.081],[s*.217,grip,.104],.024);
  const p=(x,y,z)=>[s*x,y,z];
  const rearCut=ninja?-.171:m?.123:.103;
  // Faceted side scoop and shoulder, swept into the belly pan.
  const a=p(.258,.855,-.754),b=p(.278,.889,-.541),c=p(.229,.759,rearCut),d=p(.28,.57,-.446);
  frame.face(paint,a,b,c,d);
  frame.face(paint,a,d,p(.212,.695,-.816));
  frame.face(carbon,b,p(.168,.887,-.354),p(.188,.774,rearCut),c);
  const e=p(.23,.248,-.284),f=p(.185,.234,.185);
  frame.face(ninja?carbon:paint,d,p(.259,.643,rearCut),f,e);
  frame.face(carbon,d,p(.249,.603,rearCut),c);
  frame.face(paint,e,f,p(.143,.155,.16),p(.197,.158,-.254));
  frame.face(rubber,p(.195,.513,-.368),d,e,p(.097,.28,-.293));
  // Central ram air duct and narrow lamp recesses.
  frame.face(black,p(0,.866,-.978),p(.121,.889,-.917),p(.074,.777,-.938),p(0,.761,-.979));
  frame.bar(carbon,p(0,.761,-.979),p(.074,.777,-.938),.01);
  frame.bar(black,p(.074,.777,-.938),p(.121,.889,-.917),.009);
  frame.face(black,p(.076,.779,-.939),p(.107,.855,-.94),p(.253,.906,-.791),p(.234,.768,-.827));
  const wing=(z,h,span,depth,lift)=>{
   const root=p(.214,h,z),edge=p(span,h+lift,z+.043),back=p(span,h+lift+.03,z+depth),rootBack=p(.239,h+.048,z+depth);
   frame.face(carbon,root,edge,back,rootBack);
   frame.bar(carbon,root,edge,.011);
   frame.face(carbon,edge,p(span,h+lift-.04,z+.066),p(span,h+lift-.041,z+depth),back);
   frame.bar(ninja?lime:m?blue:lipstick,edge,back,.005);
  };
  if(ninja){
   // Wing stays replace the road bike's mirrors. The trellis remains
   // exposed above the supercharger and across the pillion delete.
   wing(-.778,.935,.420,.171,.086);
   wing(-.807,.734,.364,.207,-.021);
   frame.bar(carbon,p(.216,.918,-.765),p(.404,1.023,-.603),.024);
   frame.bar(lime,a,p(.28,.865,-.541),.005);
   frame.bar(lime,p(.28,.865,-.541),p(.238,.767,-.17),.005);
   const trellis=[p(.241,.769,-.262),p(.228,.55,-.203),p(.215,.733,-.047),p(.215,.452,.027),p(.196,.711,.163),p(.178,.517,.22),p(.159,.745,.396),p(.144,.814,.547),p(.116,.853,.62)];
   for(let i=1;i<trellis.length;i++){
    frame.bar(lime,trellis[i-1],trellis[i],.016);
    if(i>1)frame.bar(lime,trellis[i-2],trellis[i],.014);
   }
   frame.bar(lime,p(.225,.219,-.28),p(.189,.21,.143),.007);
   frame.bar(chrome,p(.123,.882,-.927),p(.243,.922,-.786),.004);
   frame.bar(alloy,p(.23,.445,.016),p(.23,.614,-.029),.047);
  }else{
   frame.bar(white,p(.088,.804,-.945),p(.164,.812,-.922),.014);
   frame.bar(white,p(.164,.812,-.922),p(.241,.883,-.813),.009);
   frame.bar(white,p(.153,.841,-.923),p(.194,.852,-.881),.02);
   const span=m?.4495:.424;
   frame.bar(black,p(.189,.924,-.695),p(span-.098,1.06,-.591),.015);
   limb(frame,carbon,p(span-.113,1.051,-.592),p(span-.038,1.082,-.595),.041,.038);
   frame.bar(amber,p(span-.115,1.051,-.634),p(span-.035,1.079,-.633),.008);
   frame.bar(alloy,p(span-.106,1.052,-.561),p(span-.044,1.079,-.567),.022);
   wing(-.828,.768,m?.414:.371,.224,m?.026:-.009);
   if(m)wing(-.781,.677,.365,.221,.014);
   // Three diagonals flow into the gills of the side fairing.
   for(const [j,col] of [ice,blue,lipstick].entries()){
    const y=(m?.878:.815)-j*.052,z=(m?-.467:-.546)+.017*j;
    frame.face(col,p(.283,y,z),p(.286,y-.05,z-.067),p(.261,.551-j*.053,-.033),p(.253,.572-j*.056,.104));
   }
   frame.face(blue,p(.185,.904,.551),p(.146,.96,.67),p(.081,.989,.85),p(.154,.914,.674));
   frame.bar(lipstick,p(.162,.859,.554),p(.073,.978,.86),.008);
   frame.face(m?blue:lipstick,p(.233,.244,-.282),p(.191,.238,.147),p(.148,.17,.15),p(.208,.193,-.222));
   if(!m&&s===1){
    for(let j=0;j<3;j++){
     const y=.741-j*.077;
     frame.face(black,p(.287,y,-.5+j*.038),p(.288,y-.044,-.468+j*.038),p(.277,y-.114,-.202),p(.277,y-.104,-.189));
    }
   }
   // Small quartered blue and white roundel.
   frame.surface(black,32,1,(u,v)=>p(.29,.808+.046*v*Math.sin(tau*u),-.602+.046*v*Math.cos(tau*u)));
   for(let j=0;j<4;j++)frame.surface(j%2?stripe:ice,8,1,(u,v)=>{
    const a=tau*(j+u)/4;
    return p(.291,.808+.034*v*Math.sin(a),-.602+.034*v*Math.cos(a));
   });
  }
 }
 frame.finish();front.finish();
 // The rider's wrists follow the bars, with elbow room for full lock.
 const torso=new T.Group(),suit=panels(torso),legs=panels(rider);
 const waist=new T.Vector3(0,.927,.203),inverse=new T.Quaternion();
 torso.name='Racing tuck';
 rider.add(torso);
 const jacket=standard(0x252935,.61,.081), denim=standard(0x1b2534,.89,.01);
 const shoulderY=1.266, shoulderZ=-.143;
 const arms=[];
 limb(legs,denim,[-.071,.905,.24],[.071,.905,.24],.111);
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
 suit.surface(accent,28,1,(u,v)=>{
   const a=u*PI*2;
   return [.149*Math.sin(a),headY+.036+.016*v,headZ+.145*Math.cos(a)];
 });
 for(const s of sides){
   const hip=[s*.1,.905,.225],knee=[s*.245,.616,-.092],ankle=[s*.226,.425,.251];
   limb(legs,denim,hip,knee,.104,.077);
   limb(legs,denim,knee,ankle,.074,.051);
   limb(legs,black,ankle,[s*.226,.484,.143],.063,.069);
   limb(legs,black,[s*.226,.406,.271],[s*.226,.403,.116],.063,.057);
   limb(legs,alloy,[s*.226,.357,.271],[s*.226,.354,.116],.019);
   limb(legs,accent,[s*.318,.645,-.087],[s*.311,.593,-.059],.03,.025);
   const elbow=[s*.296,grip+.087,-.136];
   limb(suit,jacket,[s*.153,shoulderY,shoulderZ],elbow,.082,.063);
   limb(suit,accent,[s*.212,shoulderY+.035,shoulderZ],[s*.301,grip+.148,elbow[2]],.031,.021);
   limb(suit,accent,[s*.129,shoulderY+.036,shoulderZ+.066],[s*.046,shoulderY-.042,shoulderZ+.18],.015);
   // Local forearm runs down +Z. Re-aiming it keeps gloves attached at
   // maximum steering angle without any per-frame geometry allocation.
   const arm=new T.Group(), sleeve=panels(arm);
   limb(sleeve,jacket,[0,0,0],[0,0,.179],.066,.051);
   limb(sleeve,black,[0,0,.169],[0,0,.251],.053,.052);
   limb(sleeve,alloy,[0,0,.182],[0,0,.193],.054);
   sleeve.finish();
   torso.add(arm);
   arm.position.set(...elbow);
   const hand=new T.Vector3(s*.291,grip+.017,.116);
   arms.push({arm,hand});
 }
 const aim=new T.Vector3(), forward=new T.Vector3(0,0,1);
 function poseArms(){
   // Rotate only the upper body about the hips, then transform both
   // handle grips into this moving space before pointing the forearms.
   torso.position.copy(waist).applyQuaternion(torso.quaternion).negate().add(waist);
   inverse.copy(torso.quaternion).invert();
   for(const {arm,hand} of arms){
     aim.copy(hand).applyQuaternion(fork.quaternion).add(fork.position)
       .sub(torso.position).applyQuaternion(inverse).sub(arm.position);
     arm.scale.z=aim.length()/.251;
     arm.quaternion.setFromUnitVectors(forward,aim.normalize());
   }
 }
 poseArms();
 suit.finish();legs.finish();
 shadow(car,.344,.464);
 car.userData.update=(dt,speed,steer,brake,lights,lateralG=0,longitudinalG=0,ridden=true)=>{
   rider.visible=ridden;
   const t=1-Math.exp(-dt*11);
   const roll=ridden?Math.atan(lateralG*.8+steer*Math.min(.21,Math.abs(speed)*.042)):0;
   chassis.rotation.z+=(Math.max(-.79,Math.min(.79,roll))-chassis.rotation.z)*t;
   chassis.position.y=-.086*(1-Math.cos(chassis.rotation.z));
   fork.rotation.y=steer;
   if(ridden){
     const tuck=Math.max(0,Math.min(1,(speed-10)/40));
     torso.rotation.x+=(-tuck*(brake?.09:.24)-torso.rotation.x)*(1-Math.exp(-dt*4));
     poseArms();
   }
   for(const {wheel,r} of wheels)wheel.rotation.x=(wheel.rotation.x-speed*dt/r)%(2*PI);
   red.color.setHex(brake?0xff6456:lights?0xff1922:0xcd1226);
   white.color.setHex(lights?0xf8fcff:0xbdcbd5);
   glow(brake,lights);
 };
 return car;
};
})();
