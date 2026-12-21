// Chiron Super Sport, in metres. Front = -Z. Axle stations -1.415 / +1.296.
// The body sections and aero furniture are shared by both long-tail versions.
(() => {
 'use strict';
 window.buildChiron=function(kit){
  const {T,body,paint,black,glass,chrome,carbon,red,white,brushed,darkRed,
   surface,cube,bar,registration,standard,sides,mix,PI,record,panels}=kit;
  const {abs,sin,cos,max,min,sqrt,pow,exp}=Math;
  const tau=2*PI;
  const clamp=v=>max(0,min(1,v));
  const smooth=v=>{const t=clamp(v);return t*t*(3-2*t)};
  const midnight=standard(0x101928,.178,.52,{envMapIntensity:1.18});
  const orange=standard(0xff6112,.23,.19,{emissive:0xd53601,emissiveIntensity:.27});
  const leather=standard(0x493629,.69,.07),intake=standard(0x05070a,.62,.04);
  const tint=standard(0x18263c,.099,.52,{transparent:true,opacity:.59,depthWrite:false,envMapIntensity:1.08});
  tint.name='Smoked windshield';
  const aft=record?paint:midnight,accent=record?orange:chrome;
  const xf=-1.415,xr=1.296,front=-2.145,tail=2.137;
  const sections=[
   // longitudinal station, beam, central deck and fender peak
   [front,.88,.579,.578],[-2.074,.936,.596,.627],[-1.87,.994,.631,.719],
   [-1.63,1.012,.662,.789],[xf,1.018,.684,.835],[-1.20,1.007,.714,.811],
   [-.987,.975,.743,.779],[-.76,.943,.762,.765],[-.36,.921,.756,.756],
   [.07,.91,.756,.782],[.47,.954,.791,.843],[.795,.992,.872,.912],
   [1.108,1.016,.908,.956],[xr,1.019,.895,.951],[1.59,1.007,.854,.915],
   [1.85,.981,.842,.868],[2.018,.947,.836,.841],[tail,.887,.829,.815]
  ];
  // Piecewise Hermite curves preserve tangent continuity along the shoulder.
  function section(z,k){
   let i=0;
   while(i<sections.length-2&&z>sections[i+1][0])i++;
   const a=sections[i],b=sections[i+1],c=sections[i-1]||a,d=sections[i+2]||b;
   const span=b[0]-a[0],t=clamp((z-a[0])/span);
   return mix(a[k],b[k],smooth(t))+span*t*(1-t)*(
    (1-t)*(b[k]-c[k])/(b[0]-c[0])-t*(d[k]-a[k])/(d[0]-a[0]));
  }
  const width=z=>section(z,1);
  const wrap=(x,z)=>z+(.193*smooth((z-1.654)/.483)-.196*smooth((-z-1.833)/.312))*
   (1-pow(clamp(abs(x)/width(z)),2.56));
  function deck(x,z,rise=0){
   const n=clamp(abs(x)/width(z));
   const flare=smooth((n-.32)/.53);
   const y=mix(section(z,2),section(z,3),flare)-.08*smooth((n-.86)/.14);
   return [x,y+.01*exp(-x*x*148)+rise,wrap(x,z)];
  }
  const belt=z=>section(z,3)-.08;
  const side=(s,z,y,d=0)=>{
   const a=clamp((y-.158)/(belt(z)-.158));
   const waist=.062*sin(PI*a)*exp(-z*z*1.25);
   const x=width(z)-.042*(1-a)**3*smooth((z-front)*6)*smooth((tail-z)*6)-waist+d;
   return [s*x,y,wrap(x,z)];
  };
  function line(material,n,fn,r){
   let last=fn(0);
   for(let i=1;i<=n;i++){const p=fn(i/n);bar(material,last,p,r);last=p}
  }
  function oval(mat,x,y,z,w,h,l){
   surface(mat,16,8,(u,v)=>[x+w*cos(tau*u)*sin(v*PI),y+h*cos(v*PI),z+l*sin(tau*u)*sin(v*PI)]);
  }
  function stripe(fn,offset){
   if(record)for(const s of sides)surface(orange,2,38,(u,v)=>fn(s*(offset+.052*u),v));
  }
  // Continuous bonnet, sculpted fenders, two-tone rear haunches and sill blades.
  for(const [a,b,mat] of [[front,.563,paint],[.563,tail,aft]]){
   surface(mat,44,34,(u,v)=>{
    const z=mix(a,b,v);return deck((2*u-1)*width(z),z);
   });
  }
  cube(intake,0,.343,0,1.421,.452,4.20);
  for(const s of sides){
   function panel(a,b,mat,lower){
    surface(mat,24,8,(u,v)=>{
     const z=mix(a,b,u);return side(s,z,mix(lower(z),belt(z),v));
    });
   }
   const low=()=>.151;
   panel(front,xf-.388,paint,low);
   panel(xf+.388,.563,paint,low);
   panel(.563,xr-.406,aft,low);
   panel(xr+.406,tail,aft,low);
   for(const [ax,r,h,mat] of [[xf,.388,.347,paint],[xr,.406,.355,aft]]){
    const arch=(t,dr=0,d=0)=>{
     const a=PI*clamp((t-.09)/.82),z=ax-(r+dr)*cos(a);
     const y=t<.09?mix(.151,h,t/.09):t>.91?mix(h,.151,(t-.91)/.09):h+(r+dr)*sin(a);
     return side(s,z,y,d);
    };
    surface(mat,42,4,(u,v)=>{
     const t=.09+u*.82,z=ax-r*cos(PI*u);
     return side(s,z,mix(arch(t)[1],belt(z),v));
    });
    surface(intake,44,1,(u,v)=>arch(u,0,-.269*v));
    surface(mat,44,2,(u,v)=>arch(u,.012*v,.007*sin(v*PI)));
   }
   surface(carbon,22,4,(u,v)=>{
    const z=mix(-1.023,.884,u);return [s*(width(z)-.011+.055*sin(PI*v)),.113+.077*v,z];
   });
   surface(record?orange:paint,19,2,(u,v)=>{
    const z=mix(-.976,.778,u);return [s*(width(z)+.04),.128+.013*v+.035*u**5,z];
   });
   // Nine pressure-relief vents run along each front fender.
   for(let i=0;i<9;i++){
    const z=-1.774+i*.079,x=s*(.795+.025*cos(i*PI/8));
    surface(intake,12,1,(u,v)=>deck(x+.024*v*cos(tau*u),z+.031*v*sin(tau*u),.004));
    surface(carbon,12,1,(u,v)=>deck(x+(.024+.004*v)*cos(tau*u),z+(.031+.004*v)*sin(tau*u),.005));
   }
   surface(black,2,30,(u,v)=>deck(s*(mix(.36,.646,v)+.004*u),mix(-2.125,-.9,v),.004));
   surface(carbon,6,8,(u,v)=>deck(s*(.489+.064*u+.119*v),mix(-1.698,-1.054,v),.006));
   for(let i=0;i<5;i++){
    surface(brushed,2,1,(u,v)=>deck(s*(.505+.06*u+i*.021),-1.606+i*.115+.008*v,.009));
   }
  }
  // Low greenhouse with a broad arched screen and split upper glass edges.
  function roof(x,z,d=0){
   return [x,1.206-.296*(z-.037)**2-.066*(x/.62)**2+.006*exp(-220*x*x)+d,z];
  }
  const glassBase=(s,rear)=>{
   const z=rear?.956-.201*s*s:-1.092+.29*s*s;
   return deck(s*.821,z,.004);
  };
  const glassTop=(s,rear)=>roof(s*.592,rear?.394-.052*s*s:-.24+.078*s*s);
  function pane(t,v,rear=false,d=0){
   const a=glassBase(t,rear),b=glassTop(t,rear);
   return [mix(a[0],b[0],v),mix(a[1],b[1],v)+sin(PI*v)*.047+d,
    mix(a[2],b[2],v)+(rear?1:-1)*.076*sin(PI*v)];
  }
  surface(aft,30,14,(u,v)=>{
   const t=u*2-1;return roof(.592*t,mix(glassTop(t,false)[2],glassTop(t,true)[2],v));
  });
  for(const rear of [false,true]){
   surface(tint,26,13,(u,v)=>pane(u*2-1,v,rear));
   for(const v0 of [0,.952])surface(black,28,2,(u,v)=>pane(2*u-1,v0+.048*v,rear,.002));
   for(const s of sides)surface(rear?aft:paint,2,13,(u,v)=>pane(s*(.937+.063*u),v,rear,.006));
  }
  for(const s of sides){
   function windowPoint(u,v,d=0){
    const a=pane(s,v),b=pane(s,v,true),z=mix(a[2],b[2],u);
    const lowY=deck(s*.821,z)[1]+.003;
    return [a[0]+s*(sin(PI*u)*.036+d),mix(a[1],b[1],u)+sin(PI*u)*v*.029+
     (lowY-mix(glassBase(s,false)[1],glassBase(s,true)[1],u))*(1-v),z];
   }
   surface(tint,21,11,windowPoint);
   for(const [a,b,mat] of [[0,.026,black],[.82,.84,black],[.946,1,aft]])
    surface(mat,2,11,(u,v)=>windowPoint(mix(a,b,u),v,.004));
   for(const [a,b,mat] of [[0,.045,black],[.924,1,midnight]])
    surface(mat,20,2,(u,v)=>windowPoint(u,mix(a,b,v),.005));
   surface(aft,9,14,(u,v)=>{
    const [x,y,z]=windowPoint(1,v);
    const target=s*(.822+.045*sin(PI*v));
    const edge=deck(target,z+.46*u);
    return [mix(x,target,u),mix(y,edge[1]-.009,u**1.33),edge[2]];
   });
   // Deep ram-air scoop behind the door. Its polished C-shaped lip
   // sweeps over the intake, around the side glass and back to the sill.
   const scoop=(u,v)=>{
    const z=mix(.275+.23*v,.52+.276*sin(PI*v),u);
    const y=mix(.204,.804,v);
    return side(s,z,y,.005+.027*u**2);
   };
   surface(intake,8,16,scoop);
   for(let i=1;i<13;i++)surface(carbon,8,1,(u,v)=>{
    const p=scoop(u,(i+v*.31)/14);p[0]+=.004*s;return p;
   });
   const points=[
    [.982,.183,-.957],[.949,.173,-.57],[.952,.179,-.04],[.977,.23,.353],
    [1.005,.343,.623],[1.013,.533,.76],[1.003,.757,.757],[.891,.948,.641],
    [.738,1.083,.474],[.631,1.136,.247],[.608,1.126,-.119],[.677,1.055,-.382],
    [.777,.902,-.666],[.848,.778,-.801]
   ].map(([x,y,z])=>new T.Vector3(s*x,y,z));
   const c=new T.CatmullRomCurve3(points);
   // The C molding sits on a solid buttress from the rear quarter window.
   surface(aft,25,5,(u,v)=>{
    const outer=c.getPoint((6.2+3*u)/13);
    const inner=windowPoint(1,u,-.006);
    return [mix(inner[0],outer.x,v),mix(inner[1],outer.y,v)-.006,mix(inner[2],outer.z,v)];
   });
   const ribbon=(u,v,r,d)=>{
    const a=c.getPoint(u),t=c.getTangent(u);
    return [a.x+s*d,a.y+t.z*r*(v*2-1),a.z-t.y*r*(v*2-1)];
   };
   surface(midnight,56,3,(u,v)=>ribbon(u,v,.046,-.006));
   surface(accent,56,3,(u,v)=>ribbon(u,v,record?.009:.017,.008+.003*sin(PI*v)));
   line(black,12,v=>side(s,-.762-.063*sin(v*PI),mix(.204,.696,v),.005),.0038);
   line(black,12,v=>side(s,.263+.226*v,mix(.213,.744,v),.008),.0035);
   const grip=side(s,.308,.659,.011);
   cube(midnight,...grip,.023,.036,.146);
   cube(chrome,grip[0]+s*.013,.663,.314,.01,.015,.114);
   bar(carbon,[s*.846,.759,-.694],[s*.987,.875,-.638],.021);
   oval(aft,s*.992,.873,-.657,.0995,.055,.095);
   oval(glass,s*.996,.873,-.582,.08,.044,.019);
  }
  // W16 under the split carbon cover, intake runners and rear deck louvers.
  surface(carbon,22,12,(u,v)=>deck((2*u-1)*(.56-.104*v),mix(.956,1.909,v),.008));
  for(const s of sides){
   surface(brushed,9,7,(u,v)=>deck(s*(.052+.138*u),1.005+.649*v,.025+.026*sin(PI*u)));
   for(let i=0;i<8;i++){
    surface(black,3,1,(u,v)=>deck(s*(.073+.103*u),1.037+i*.078+.016*v,.054));
    surface(midnight,5,1,(u,v)=>deck(s*(.215+.26*u),1.027+i*.094+.053*v,.023));
    surface(brushed,4,1,(u,v)=>deck(s*(.226+.222*u),1.023+i*.094+.009*v,.025));
   }
   surface(aft,6,20,(u,v)=>deck(s*(.507+.086*u+.068*v),mix(.863,1.877,v),.032*sin(u*PI)+.01));
  }
  stripe((x,v)=>deck(x,mix(front,-1.06,v),.008),.277);
  stripe((x,v)=>roof(x,mix(-.227,.383,v),.006),.277);
  stripe((x,v)=>deck(x,mix(.953,1.908,v),.029),.277);
  // Retractable air brake. The blade follows the rear deck when stowed.
  const blade=new T.Group(),struts=new T.Group();
  const wing=panels(blade),support=panels(struts);
  function foil(x,v,d=0){
   const p=deck(x,1.908+.213*v,.012+.02*v*v+d);
   return [x,p[1]-.855,p[2]-2.154];
  }
  for(const d of [0,-.014])wing.surface(d?carbon:aft,36,7,(u,v)=>foil((2*u-1)*.757,v,d));
  for(const s of sides){
   wing.surface(carbon,7,1,(u,v)=>foil(s*.757,u,-.014*v));
   wing.surface(carbon,36,1,(u,v)=>foil((2*u-1)*.757,(s+1)*.5,-.014*v));
   if(record)wing.surface(orange,2,8,(u,v)=>foil(s*(.277+.052*u),v,.004));
   support.cube(brushed,s*.364,-.169,0,.036,.31,.059);
  }
  wing.finish();support.finish();
  blade.position.set(0,.855,2.154);struts.position.copy(blade.position);
  body.add(blade,struts);
  let lift=0,angle=0;
  function update(dt,speed,steer,brake,reset){
   const v=abs(speed),airBrake=brake&&v>16;
   const f=reset?1:1-exp(-min(dt,.1)*(airBrake?9:3));
   lift=mix(lift,airBrake?.172:.097*smooth((v-23)/17),f);
   angle=mix(angle,airBrake?-.77:-.072*smooth((v-23)/17),f);
   blade.position.y=struts.position.y=.855+lift;
   blade.rotation.x=angle;
  }
  // Fascia panels follow the same corner radii as the upper deck.
  const fascia=(rear,x,y,d=0)=>{
   const z=rear?tail:front;
   return [x,y,wrap(x,z)+(rear?d:-d)];
  };
  for(const rear of [false,true]){
   const z=rear?tail:front;
   surface(rear?aft:paint,50,6,(u,v)=>{
    const x=width(z)*(2*u-1);
    return fascia(rear,x,mix(.151,deck(x,z)[1],v));
   });
   surface(carbon,40,3,(u,v)=>{
    const x=width(z)*(2*u-1);return fascia(rear,x,.11+.059*v,.023*(1-v));
   });
  }
  // Stacked LED projectors, carbon intakes and horseshoe radiator surround.
  for(const s of sides){
   const lamp=(u,v,d=0)=>{
    const x=s*(.427+.402*u),y=.442+.044*u+.099*v-.052*u**6;
    const p=fascia(false,x,y,d+.011);
    p[2]+=max(0,y-.552)*.57;
    return p;
   };
   surface(intake,24,3,(u,v)=>lamp(u,v));
   for(let i=0;i<4;i++){
    const unit=(u,v,d)=>lamp((i+.092+u*.816)/4,.18+.687*v,d);
    surface(brushed,3,2,(u,v)=>unit(u,v,.006));
    surface(glass,3,2,(u,v)=>unit(.05+.9*u,.07+.86*v,.009));
    surface(white,3,1,(u,v)=>unit(.12+.76*u,.72+.19*v,.012));
    surface(white,1,2,(u,v)=>unit(.08+.142*u,.09+.8*v,.012));
   }
   const vent=(u,v,d)=>fascia(false,s*mix(.3+.052*v,.825-.034*v,u),.183+.207*v+.031*u*v,d);
   surface(intake,17,3,(u,v)=>vent(u,v,.009));
   for(let j=1;j<7;j++)surface(carbon,14,1,(u,v)=>vent(u,(j+.21*v)/8,.014));
   surface(orange,2,1,(u,v)=>vent(.8+.135*u,.015+.038*v,.02));
   surface(carbon,15,2,(u,v)=>vent(u,.35+.071*v,.023));
   surface(record?orange:chrome,15,1,(u,v)=>vent(u,.41+.016*v,.024));
  }
  const edge=v=>.24*sqrt(max(0,1-v**4))*(.91+.18*sin(v*PI));
  const grille=(u,v,d)=>fascia(false,(2*u-1)*edge(v),.145+.426*v,d);
  surface(intake,20,21,(u,v)=>grille(u,v,.006));
  for(let j=1;j<13;j++)surface(carbon,10,1,(u,v)=>grille(u,(j+.17*v)/14,.009));
  for(let j=1;j<14;j++)surface(carbon,1,11,(u,v)=>grille((j+.18*u)/15,v,.01));
  for(const s of sides)line(accent,26,t=>fascia(false,s*edge(t),.145+.426*t,.014),.012);
  oval(darkRed,0,.49,-2.361,.067,.034,.005);
  cube(chrome,0,.49,-2.366,.078,.009,.001);
  // Long, recessed rear grille, full-width red light blade, vertical
  // titanium exhaust pairs and deep diffuser strakes.
  const mesh=(u,v,d)=>fascia(true,(2*u-1)*(.717+.109*v),.322+.385*v,d);
  surface(intake,36,5,(u,v)=>mesh(u,v,.009));
  for(let i=0;i<13;i++)surface(carbon,35,1,(u,v)=>mesh(u,(i+v*.355)/13,.013));
  for(let i=0;i<39;i++)surface(carbon,1,8,(u,v)=>mesh((i+u*.165)/39,v,.014));
  surface(midnight,37,2,(u,v)=>fascia(true,(2*u-1)*.872,.718+.081*v,.014));
  surface(darkRed,36,2,(u,v)=>fascia(true,(2*u-1)*.862,.728+.052*v,.018));
  surface(red,36,2,(u,v)=>fascia(true,(2*u-1)*.86,.742+.024*v,.022));
  for(const s of sides){
   const pipe=(y,r,d,u)=>fascia(true,s*.736+cos(u*tau)*r,y+sin(u*tau)*r,d);
   surface(carbon,12,4,(u,v)=>fascia(true,s*(.584+.284*u),.152+.536*v,.019));
   for(const y of [.307,.531]){
    surface(intake,24,1,(u,v)=>pipe(y,v*.103,.026,u));
    surface(chrome,24,2,(u,v)=>pipe(y,.105-.011*v,.027+.034*v,u));
    surface(brushed,24,2,(u,v)=>pipe(y,.094-.016*v,.061,u));
    surface(black,24,2,(u,v)=>pipe(y,.078,.061-.033*v,u));
   }
   surface(aft,12,3,(u,v)=>fascia(true,s*(.558+.018*v),.156+.495*u,.023));
   surface(carbon,16,2,(u,v)=>fascia(true,s*(.055+.493*u),.126+.197*v+.079*(1-u)**2,.022));
   for(let i=0;i<3;i++){
    const x=s*(.097+.173*i),z=wrap(x,tail);
    cube(carbon,x,.193,z+.0085,.019,.174,.057);
   }
   surface(record?orange:chrome,15,1,(u,v)=>fascia(true,s*(.09+.49*u),.302+.097*(1-u)**2+.01*v,.026));
  }
  registration(body,.498,2.355,.779);
  // Interlocking rear monogram in machined metal.
  cube(chrome,-.006,.648,2.357,.01,.093,.008);
  for(const y of [.606,.647,.69]){
   cube(chrome,-.036,y,2.357,.063,.009,.009);
   cube(chrome,.016,y,2.357,.041,.009,.009);
  }
  for(const y of [.627,.669])line(chrome,9,v=>[.035+.027*sin(v*PI),y+.021*cos(v*PI),2.357],.005);
  // Cockpit, quilted seat bolsters, dashboard and the wheel behind the glass.
  cube(black,0,.776,-.556,1.408,.078,.25);
  cube(leather,0,.789,-.12,.156,.071,.645);
  for(const s of sides){
   oval(leather,s*.343,.897,.216,.178,.189,.067);
   oval(black,s*.343,1.048,.204,.121,.091,.057);
   for(const dx of [-.135,.135])oval(black,s*.343+dx,.865,.162,.05,.125,.045);
  }
  line(black,24,t=>[-.343+.141*cos(t*tau),.879+.132*sin(t*tau),-.315-.041*sin(t*tau)],.016);
  bar(brushed,[-.46,.872,-.312],[-.224,.872,-.312],.013);
  const driver=new T.Group();
  driver.name='Driver';driver.visible=false;
  const skin=standard(0x9d6341,.73,.02);
  function part(mat,x,y,z,a,b,c){
   const o=new T.Mesh(new T.SphereGeometry(1,10,7),mat);
   o.position.set(x,y,z);o.scale.set(a,b,c);driver.add(o);return o;
  }
  part(carbon,-.343,.839,.045,.164,.131,.097);
  part(skin,-.343,1.004,-.029,.089,.116,.096);
  part(black,-.343,1.077,-.027,.094,.055,.104);
  for(const s of sides){
   part(carbon,-.343+s*.125,.867,-.095,.045,.052,.184);
   part(skin,-.343+s*.125,.877,-.294,.042,.043,.042);
  }
  body.add(driver);
  return {driver,update};
 };
})();
