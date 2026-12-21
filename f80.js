/* Ferrari F80. Original parametric bodywork, in metres. Front is -Z.
   Axles, wheels and the vehicle's light controls live in vehicles.js. */
(() => {
  'use strict';
  window.buildF80=function buildF80(kit) {
    const {T,body,paint,black,glass,chrome,carbon,red,white,brushed,darkRed,
      surface,face,cube,bar,registration,standard,sides,mix,PI}=kit;
    const visor=standard(0x080b10,.146,.39,{envMapIntensity:.93});
    const shade=standard(0x030406,.77,.03);
    const windowTint=standard(0x172532,.089,.3,{
      envMapIntensity:.92,transparent:true,opacity:.51,depthWrite:false
    });
    const yellow=standard(0xffcc16,.24,.28,{emissive:0x513200});
    const clamp=x=>Math.min(1,Math.max(0,x));
    const smooth=x=>clamp(x)**2*(3-2*clamp(x));
    const lerp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
    const strip=(mat,n,f,g)=>surface(mat,n,1,(u,v)=>v?g(u):f(u));
    function seam(mat,n,f,r) {
      let a=f(0);
      for(let i=1;i<=n;i++) {
        const b=f(i/n);
        bar(mat,a,b,r);
        a=b;
      }
    }

    // Sections follow the hood, the sill of the canopy and the rear shoulders.
    // z, half width, centreline Y, fender crown Y, outer crease Y.
    const stations=[
      [-2.12,.939,.578,.626,.581],[-1.94,.988,.596,.683,.635],
      [-1.59,1.012,.617,.766,.730],[-1.3,1.019,.640,.802,.767],
      [-1.08,1.013,.681,.808,.762],[-.84,.993,.692,.785,.738],
      [-.63,.937,.702,.752,.716],[-.16,.904,.696,.731,.709],
      [.22,.915,.704,.742,.721],[.60,.975,.747,.785,.755],
      [.92,1.011,.779,.836,.809],[1.36,1.03,.798,.878,.854],
      [1.78,1.021,.818,.896,.875],[2.02,1.004,.837,.885,.868],
      [2.20,.969,.842,.863,.837]
    ];
    function section(z,k) {
      let i=0;
      while(i<stations.length-2 && z>stations[i+1][0])i++;
      const p=stations[Math.max(0,i-1)],a=stations[i],b=stations[i+1],
        q=stations[Math.min(i+2,stations.length-1)];
      const dz=b[0]-a[0],u=clamp((z-a[0])/dz);
      const m=(b[k]-p[k])/(b[0]-p[0]),n=(q[k]-a[k])/(q[0]-a[0]);
      return mix(a[k],b[k],smooth(u))+dz*u*(1-u)*((1-u)*m-u*n);
    }
    function deck(u,z,h=0) {
      const x=Math.abs(u),rise=smooth((x-.42)/.465),fall=smooth((x-.887)/.113);
      const y=mix(section(z,2),section(z,3),rise);
      return [u*section(z,1),mix(y,section(z,4),fall)+h,z];
    }
    const A=-1.08,B=.655,opening=.708;
    for(const [a,b] of [[-2.12,A],[B,2.2]])
      surface(paint,40,24,(u,v)=>deck(u*2-1,mix(a,b,v)));
    cube(shade,0,.324,.08,1.11,.345,3.95);
    cube(carbon,0,.134,0,1.11,.056,4.28);
    for(const s of sides) {
      surface(paint,10,29,(u,v)=>deck(s*mix(opening,1,u),mix(A,B,v)));
      const side=(z,y,offset=0)=>{
        const h=section(z,4),t=clamp((h-y)/(h-.155));
        const recess=.115*smooth((z+.95)/.67)*smooth((.98-z)/.51);
        return [s*(section(z,1)-t*.043-(recess+.022)*Math.sin(t*PI)+offset),y,z];
      };
      function flank(a,b,n) {
        surface(paint,n,12,(u,v)=>{
          const z=mix(a,b,u);
          return side(z,mix(.155,section(z,4),v));
        });
        strip(carbon,n,u=>side(mix(a,b,u),.155),
          u=>[s*.55,.125,mix(a,b,u)]);
      }
      flank(-2.12,-1.686,9);
      flank(-.914,.949,34);
      flank(1.781,2.2,9);
      for(const [z0,hub,r] of [[-1.30,.3395,.386],[1.365,.3702,.416]]) {
        // The arch transitions into upright cuts below the wheel centre.
        function lip(u,inset=0) {
          const phi=PI*(clamp((u-.125)/.75)-.5);
          const z=z0+r*Math.sin(phi),y=hub+r*Math.cos(phi)-(hub-.155)*clamp((Math.abs(u-.5)-.375)*8);
          return side(z,y,inset);
        }
        surface(paint,48,7,(u,v)=>{
          const [,y,z]=lip(u);
          return side(z,mix(y,section(z,4),v));
        });
        strip(carbon,48,u=>lip(u,.002),u=>lip(u,-.028));
        strip(shade,48,u=>lip(u,-.028),u=>[s*.55,lip(u)[1],lip(u)[2]]);
      }
      // An upright fender exit, a hollowed door and a rising intake blade.
      surface(shade,8,12,(u,v)=>side(mix(-.893,-.657+v*.042,u),.203+v*.505,.004));
      for(let j=0;j<3;j++)
        strip(carbon,10,v=>side(-.85+j*.062+v*.022,.211+v*.485,.009),
          v=>side(-.832+j*.062+v*.022,.211+v*.485,.026));
      const intake=(u,v,offset=0)=>{
        const z=mix(mix(-.14,.645,v),.913-.09*v,u);
        return side(z,mix(.182+.035*u,.74-.055*u,v),.006+offset);
      };
      surface(shade,16,14,intake);
      strip(carbon,16,v=>intake(0,v),v=>intake(0,v,.087*(1-v)+.018));
      strip(paint,16,v=>intake(0,v,.087*(1-v)+.018),
        v=>side(mix(-.53,.639,v),mix(.18,.738,v),.015));
      strip(paint,16,v=>intake(1,v),v=>side(.926,mix(.194,.737,v),.01));
      strip(carbon,18,u=>side(mix(-.918,.95,u),.208,.012),
        u=>[s*(.965+.046*u),.15,mix(-.932,.973,u)]);
      strip(carbon,18,u=>[s*(.965+.046*u),.15,mix(-.932,.973,u)],
        u=>[s*.811,.114,mix(-.909,.948,u)]);
      seam(black,11,t=>side(-.59+.137*t,.196+.504*t,.004),.0035);
      seam(black,12,t=>side(.622-.673*t,.713-.447*t,.004),.003);
      cube(visor,s*.917,.692,.339,.018,.018,.101);
      // Enamel shield on the front fender.
      const badge=(u,v)=>side(-.956+.044*u*(1-v*v),.702-.109*v,.011);
      surface(yellow,3,6,(u,v)=>badge(2*u-1,v));
      strip(black,2,u=>side(-.985+.058*u,.683,.014),u=>side(-.985+.058*u,.677,.014));
    }

    // Sectioned nose. The painted hood rolls over a black visor spanning
    // both headlamps. The splitter extends farther forward than the visor.
    function nose(u,y,d) {
      return [u*.939,y,-2.12-d*(1-Math.abs(u)**3.25)];
    }
    const rows=[
      u=>deck(u,-2.12),u=>nose(u,.551+.025*u*u,.19),
      u=>nose(u,.525+.017*u*u,.213),u=>nose(u,.435+.014*u*u,.231),
      u=>nose(u,.391+.012*u*u,.223),u=>nose(u,.322+.049*u*u,.191),
      u=>nose(u,.193+.017*u*u,.16),u=>nose(u,.153+.011*u*u,.233),
      u=>nose(u,.127,.30),u=>nose(u,.105,.295)
    ];
    for(const [i,mat] of [paint,paint,visor,paint,paint,shade,carbon,carbon,black].entries())
      strip(mat,40,t=>rows[i](2*t-1),t=>rows[i+1](2*t-1));
    strip(black,40,t=>rows[9](2*t-1),t=>[(2*t-1)*.90,.122,-2.09]);
    for(const s of sides) {
      for(const [i,mat] of [paint,paint,visor,paint,paint,shade,carbon,carbon,black].entries()){
        const a=rows[i](s),b=rows[i+1](s);
        const edge=p=>[s*(.896+.043*clamp((p[1]-.155)/.426)),p[1],-2.116];
        face(mat,a,b,edge(b),edge(a));
      }
      const light=(t,y,d=.233)=>nose(s*(.646+.323*t),y+.015*t,d);
      strip(glass,14,u=>light(u,.527),u=>light(u,.451,.247));
      strip(white,14,u=>light(u,.521,.248),u=>light(u,.504,.254));
      for(let j=0;j<3;j++)
        strip(white,4,u=>light(.044+j*.235+.196*u,.481,.26),
          u=>light(.044+j*.235+.196*u,.465,.266));
      // Carbon inlet tunnels split by painted vertical channels.
      for(const [a,b,c,d] of [[.487,.615,.556,.765],[.852,1,.89,1]]) {
        surface(paint,6,6,(u,v)=>{
          const w=mix(mix(a,b,u),mix(c,d,u),v);
          const p=lerp(rows[4](s*w),rows[7](s*w),v);
          p[2]-=.013+.054*Math.sin(v*PI);
          return p;
        });
      }
      for(let j=1;j<6;j++){
        const t=s*j*.077;
        bar(carbon,rows[5](t),rows[6](t),.008);
      }
      seam(black,17,t=>deck(s*mix(.56,.712,t),mix(-2.115,A,t),.002),.003);
    }
    // Central S-duct mouth and its raised trailing lip.
    const scoop=(u,v,h=0)=>deck(u*mix(.354,.49,v),mix(-1.933,-1.477,v)+.066*u*u,.006+h);
    surface(shade,18,8,(u,v)=>scoop(2*u-1,v));
    for(let i=0;i<3;i++)
      strip(carbon,18,u=>scoop(2*u-1,.48+i*.17,.002),u=>scoop(2*u-1,.52+i*.17,.023));
    strip(paint,18,u=>scoop(2*u-1,.97,.026),
      u=>deck(.52*(2*u-1),-1.298+.072*(2*u-1)**2,.002));
    strip(carbon,18,u=>scoop(2*u-1,.97,.026),u=>scoop(2*u-1,.97));
    for(const s of sides)
      strip(paint,9,t=>scoop(s,t,.026*t),t=>scoop(s*1.074,t,-.005));
    cube(yellow,0,.587,-2.09,.059,.007,.085);

    // Narrow, offset two-seat cockpit. The roof edge and windscreen share
    // a curved header. The quarter windows meet the flying buttresses.
    function roof(u,v) {
      return [u*mix(.481,.502,v),1.138-.054*u*u-.025*(2*v-1)**2,
        mix(-.25+.108*u*u,.451-.038*u*u,v)];
    }
    function screen(u,v) {
      const p=lerp(deck(u*opening,A),roof(u,0),v);
      p[1]+=.045*Math.sin(PI*v);
      p[2]-=.053*(1-u*u)*Math.sin(PI*v);
      return p;
    }
    function back(u,v) {
      return lerp(roof(u,1),deck(u*opening,B),v);
    }
    surface(visor,22,11,(u,v)=>roof(2*u-1,v));
    surface(windowTint,22,15,(u,v)=>screen(2*u-1,v));
    surface(glass,18,4,(u,v)=>back(2*u-1,v));
    seam(black,20,t=>screen(2*t-1,0),.012);
    seam(black,16,t=>roof(2*t-1,0),.011);
    for(const s of sides) {
      // Interpolate the four borders so the A-pillar bends with the glass.
      function sideGlass(u,v) {
        const a=screen(s,v),b=back(s,1-v);
        const p=lerp(deck(s*opening,mix(A,B,u)),roof(s,u),v);
        const q=lerp(a,b,u),r=lerp(lerp(screen(s,0),back(s,1),u),lerp(roof(s,0),roof(s,1),u),v);
        return p.map((x,i)=>x+q[i]-r[i]);
      }
      surface(windowTint,18,9,sideGlass);
      seam(visor,12,t=>sideGlass(0,t),.021);
      seam(visor,9,t=>sideGlass(t,1),.016);
      seam(visor,16,t=>sideGlass(t,0),.014);
      seam(visor,9,t=>sideGlass(.79+.115*t,t),.009);
      seam(visor,9,t=>sideGlass(1,t),.027);
      cube(black,s*.599,.584,-.082,.067,.206,1.295);
      // Thin stalk and aerodynamic mirror shell with a recessed silver lens.
      bar(carbon,[s*.747,.723,-.571],[s*.851,.866,-.538],.017);
      bar(carbon,[s*.851,.866,-.538],[s*1.011,.881,-.527],.014);
      function mirror(u,v) {
        const a=2*PI*u,r=Math.sin(PI*v/2);
        return [s*(1.019+.109*Math.cos(a)*r),.887+.044*Math.sin(a)*r+.012*r*Math.cos(a),
          -.477-.142*Math.cos(PI*v/2)+.025*r*Math.cos(a)];
      }
      surface(paint,12,5,(u,v)=>mirror(u/2,v));
      surface(visor,12,5,(u,v)=>mirror(.5+u/2,v));
      strip(visor,22,u=>mirror(u,1),u=>[s*1.019,.887,-.477]);
      strip(chrome,22,u=>lerp(mirror(u,1),[s*1.019,.887,-.457],.147),
        u=>[s*1.019,.887,-.473]);
    }
    const {panels,limb}=kit;
    cube(black,0,.538,-.663,1.19,.237,.51);
    cube(carbon,0,.657,-.621,1.159,.032,.407);
    cube(visor,-.285,.703,-.55,.326,.119,.05);
    cube(glass,-.285,.705,-.521,.293,.085,.011);
    cube(black,0,.503,.085,.128,.104,.953);
    for(const s of sides) {
      const x=.292*s,z=s===1?.137:.194;
      cube(black,x,.46,-.032,.401,.123,.504);
      limb(kit,s<0?paint:black,[x,.553,z],[x,.812,z+.086],.199,.172);
      limb(kit,black,[x,.789,z+.091],[x,.957,z+.143],.126,.109);
      for(const d of sides) {
        bar(black,[x+d*.167,.484,z],[x+d*.181,.773,z+.058],.041);
        bar(carbon,[x+d*.055,.835,z-.019],[x+d*.075,.563,z-.196],.019);
      }
    }
    const steering=new T.Group(),wheel=panels(steering);
    steering.position.set(-.292,.69,-.337);
    steering.rotation.x=-.25;
    body.add(steering);
    const rim=u=>[.137*Math.cos(2*PI*u),Math.min(.112,Math.max(-.112,.148*Math.sin(2*PI*u))),0];
    for(let i=0;i<28;i++)wheel.bar(black,rim(i/28),rim((i+1)/28),.016);
    wheel.cube(carbon,0,0,0,.197,.046,.05);
    wheel.cube(yellow,0,0,.028,.037,.037,.007);
    wheel.finish();
    bar(black,[-.292,.668,-.584],[-.292,.69,-.337],.042);
    const driver=new T.Group(),human=panels(driver),skin=standard(0xb27857,.79,0);
    driver.name='Driver';driver.visible=false;
    const jacket=standard(0xbdbab2,.8,.05);
    limb(human,jacket,[-.292,.533,.01],[-.292,.813,.063],.129,.145);
    limb(human,skin,[-.292,.83,.016],[-.292,.963,.034],.067,.091);
    limb(human,shade,[-.292,.958,.033],[-.292,.98,.036],.098,.091);
    human.cube(shade,-.292,.968,-.051,.174,.012,.133);
    for(const s of sides){
      const shoulder=[-.292+.115*s,.767,.049],elbow=[-.292+.177*s,.619,-.136];
      const hand=[-.292+.128*s,.734,-.326];
      limb(human,jacket,shoulder,elbow,.059,.046);
      limb(human,jacket,elbow,hand,.044,.031);
      limb(human,skin,hand,[hand[0],.746,-.36],.039,.035);
    }
    human.finish();
    body.add(driver);

    // Black, louvred V6 cover framed by the two curved red buttresses.
    function cover(u,v) {
      const z=mix(.472,1.973,v);
      return [u*mix(.467,.501,v),mix(1.072,.868,v)-.037*u*u*(1-v)-.039*Math.sin(v*PI),z];
    }
    surface(visor,16,15,(u,v)=>cover(2*u-1,v));
    strip(black,16,u=>roof(2*u-1,1),u=>cover(2*u-1,0));
    strip(carbon,16,u=>cover(2*u-1,1),u=>deck(.501/section(1.973,1)*(2*u-1),1.973));
    for(let j=0;j<7;j++){
      const v=.098+j*.118;
      const slat=(u,t,h)=>{
        const p=cover(.91*(2*u-1),v+t);
        p[1]+=h;
        return p;
      };
      strip(carbon,16,u=>slat(u,0,.002),u=>slat(u,.078,.026));
      strip(shade,16,u=>slat(u,.078,.026),u=>slat(u,.078,.002));
      strip(brushed,16,u=>slat(u,.078,.026),u=>slat(u,.078,.022));
    }
    for(const s of sides){
      const ridge=(v)=>{
        const p=cover(s,v);
        p[0]+=s*mix(.046,.132,v);
        p[1]+=.025*(1-v);
        return p;
      };
      const outer=v=>deck(s*mix(opening,.848,v),mix(B,1.973,v),.002);
      strip(paint,18,v=>cover(s,v),ridge);
      surface(paint,9,18,(u,v)=>{
        const p=lerp(ridge(v),outer(v),u);
        p[1]+=.031*Math.sin(PI*u)*(1-v);
        return p;
      });
      face(paint,roof(s,1),ridge(0),outer(0));
      face(black,roof(s,1),ridge(0),cover(s,0));
      face(carbon,cover(s,1),ridge(1),outer(1),deck(s*.501/section(1.973,1),1.973));
      // Heat extraction on either side of the engine.
      for(let i=0;i<4;i++){
        const z=1.33+.102*i;
        strip(visor,7,u=>deck(s*(.848+.103*u),z-.035*u,.004),
          u=>deck(s*(.848+.103*u),z+.045-.035*u,.004));
      }
    }

    // The rear visor curves into the haunches. The bright lamp elements,
    // dark lenses and bumper use the same curvature, including at the tips.
    function tail(u,y,d=.165) {
      return [.969*u,y,2.2+d*(1-.933*u**4)];
    }
    const rearRows=[
      u=>deck(u,2.2),u=>tail(u,.847,.17),u=>tail(u,.815,.183),
      u=>tail(u,.636+.017*u*u,.165),u=>tail(u,.603+.026*u*u,.163),
      u=>tail(u,.483+.071*u*u,.121),u=>tail(u,.375+.085*u*u,.132),
      u=>tail(u,.279-.057*u*u,.176),u=>tail(u,.122,.074)
    ];
    const rearMaterials=[paint,paint,visor,paint,shade,carbon,carbon,black];
    for(const [i,mat] of rearMaterials.entries())
      strip(mat,44,t=>rearRows[i](2*t-1),t=>rearRows[i+1](2*t-1));
    strip(carbon,26,t=>rearRows[8](2*t-1),t=>[.923*(2*t-1),.115,1.797]);
    for(const s of sides){
      for(const [i,mat] of rearMaterials.entries()){
        const a=rearRows[i](s),b=rearRows[i+1](s);
        const edge=p=>[s*(.926+.043*clamp((p[1]-.155)/.682)),p[1],2.2];
        face(mat,a,b,edge(b),edge(a));
      }
      function lamp(t,y,d) {
        return tail(s*(.415+.548*t),y+.018*t*t,d);
      }
      strip(shade,18,t=>lamp(t,.789,.197),t=>lamp(t,.676,.193));
      strip(darkRed,18,t=>lamp(t,.771,.201),t=>lamp(t,.708,.199));
      strip(red,18,t=>lamp(t,.764,.208),t=>lamp(t,.741,.21));
      for(let i=0;i<7;i++){
        const t=i*.133+.038;
        strip(red,3,u=>lamp(t+.105*u,.727,.21),u=>lamp(t+.105*u,.716,.211));
      }
      // Deep outer ducts and the painted corners framing the diffuser.
      const blade=(x,v)=>{
        const p=lerp(rearRows[4](s*x),rearRows[7](s*x),v);
        p[2]+=.009+.053*Math.sin(v*PI);
        return p;
      };
      for(const [a,b,c,d] of [[.54,.649,.658,.753],[.936,1,.853,.99]]){
        surface(paint,4,8,(u,v)=>{
          const x=mix(a,b,u),y=mix(c,d,u);
          return blade(mix(x,y,v),v);
        });
      }
      for(let i=0;i<6;i++)
        strip(black,5,u=>tail(s*(.667+.021*i+.165*u),.574-i*.039,.184),
          u=>tail(s*(.667+.021*i+.165*u),.566-i*.039,.186));
      // Inconel exhausts with a rolled rim, dark bore and brushed inner wall.
      const pipe=(t,r,z)=>[s*.121+r*Math.cos(2*PI*t),.594+r*Math.sin(2*PI*t),z];
      for(const [mat,a,b,z0,z1] of [
        [shade,.112,.112,2.317,2.379],[brushed,.099,.098,2.362,2.401],
        [chrome,.098,.089,2.401,2.410],[brushed,.089,.086,2.410,2.391],
        [shade,.086,0,2.391,2.389]
      ])strip(mat,24,t=>pipe(t,a,z0),t=>pipe(t,b,z1));
      strip(shade,24,t=>pipe(t,.112,2.379),t=>pipe(t,0,2.379));
      for(let j=0;j<4;j++) {
        const x=s*(.101+.168*j),dx=s*.007;
        const p=d=>[[x+d,.287,2.347],[x+d,.271,2.415],[x+d,.11,2.309],[x+d,.105,1.862]];
        face(carbon,...p(dx));
        face(carbon,...p(-dx));
        for(let i=0;i<3;i++)face(carbon,p(dx)[i],p(dx)[i+1],p(-dx)[i+1],p(-dx)[i]);
      }
    }
    cube(visor,0,.382,2.352,.441,.151,.043);
    registration(body,.385,2.378,.86);
    if(typeof document!=='undefined'){
      const canvas=document.createElement('canvas');
      canvas.width=512;canvas.height=104;
      const g=canvas.getContext('2d');
      if(g) {
        g.fillStyle='#d5d8db';g.textAlign='center';
        g.font='bold 112px Georgia,serif';g.fillText('Ferrari',256,89);
        const map=new T.CanvasTexture(canvas);
        map.colorSpace=T.SRGBColorSpace;
        const badge=new T.Mesh(new T.PlaneGeometry(.282,.058),
          new T.MeshBasicMaterial({map,alphaTest:.48}));
        badge.position.set(0,.765,2.387);
        body.add(badge);
      }
    }
    // The rear aerofoil rises under load, then flattens for top speed.
    // The moving struts slide into the two fixed black housings.
    const wing=new T.Group(),foil=panels(wing);
    wing.name='F80 active wing';
    wing.position.set(0,.891,2.195);
    body.add(wing);
    function profile(t,v,h) {
      const x=2*t-1;
      return [.938*x,.019*x*x+.021*v*v-.012*Math.sin(v*PI)+h,
        mix(-.146,.16,v)-.096*x**4];
    }
    foil.surface(paint,30,6,(u,v)=>profile(u,v,.012));
    foil.surface(carbon,30,6,(u,v)=>profile(u,v,-.013));
    for(const v of [0,1])
      foil.surface(v?paint:carbon,30,1,(u,w)=>profile(u,v,mix(-.013,.012,w)));
    for(const s of sides){
      const t=(s+1)/2;
      foil.surface(carbon,6,1,(u,v)=>profile(t,u,mix(-.013,.012,v)));
      foil.cube(black,s*.398,-.116,-.025,.043,.232,.097);
      cube(visor,s*.398,.856,2.176,.084,.047,.161);
    }
    foil.finish();
    function update(dt,speed,steer,brake,reset) {
      steering.rotation.z=steer*3.5;
      const response=reset?1:1-Math.exp(-dt*5.5);
      const deploy=smooth((speed-17)/22),airbrake=brake?smooth((speed-11)/16):0;
      const height=.891+.132*deploy+.026*airbrake;
      const angle=-.079*deploy*(1-smooth((speed-56)/29))-.24*airbrake;
      wing.position.y+=(height-wing.position.y)*response;
      wing.rotation.x+=(angle-wing.rotation.x)*response;
    }
    return {driver,update};
  };
})();
