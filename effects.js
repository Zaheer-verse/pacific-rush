/* Short-lived world-space effects. All droplets, splashes, flying chips and
   sparks share one line batch. A second, soft point batch carries tyre mist. */
(() => {
  'use strict';
  const T=THREE, rand=Math.random, tau=Math.PI*2;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const wrap=(x,start,width)=>x-width*Math.floor((x-start)/width);
  const drops=2550, capacity=360;
  // Modelled wheel centres [rear Z, rear half-track, front Z, front half-track].
  // Motorcycles have one contact patch per axle. Traffic uses a scaled shell.
  const wheels={
    sport:[1.426,.907,-1.426,.868],gt:[1.426,.907,-1.426,.868],
    muscle:[1.533,.909,-1.533,.877],sedan:[1.483,.829,-1.483,.829],suv:[1.533,.890,-1.533,.890],
    f80:[1.365,.83,-1.30,.8505],chiron:[1.296,.831,-1.415,.8745],chiron300:[1.296,.831,-1.415,.8745],
    bike:[.72,0,-.72,0],scrambler:[.75,0,-.75,0],h2r:[.713,0,-.737,0],
    m1000rr:[.7165,0,-.7405,0],s1000rr:[.7195,0,-.7375,0]
  };
  const trafficWheels={
    sport:[1.426,.835,-1.426,.803],gt:[1.476,.858,-1.476,.825],
    muscle:[1.532,.894,-1.532,.859],sedan:[1.5,.835,-1.5,.803],suv:[1.532,.926,-1.532,.890]
  };

  function mistStamp(){
    const n=32, data=new Uint8Array(n*n*4).fill(255);
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const x=(i+.5)*2/n-1, y=(j+.5)*2/n-1;
      data[(i+n*j)*4+3]=255*Math.max(0,1-x*x-y*y)**2;
    }
    const tex=new T.DataTexture(data,n,n);
    tex.magFilter=T.LinearFilter;
    tex.needsUpdate=true;
    return tex;
  }

  function batch(scene,size,mist){
    const geometry=new T.BufferGeometry();
    const pos=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage);
    const colors=new T.BufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',pos);
    geometry.setAttribute('color',colors);
    const common={vertexColors:true,transparent:true,depthWrite:false,toneMapped:false};
    const mesh=mist?
      new T.Points(geometry,new T.PointsMaterial({...common,size:.57,map:mistStamp()})):
      new T.LineSegments(geometry,new T.LineBasicMaterial(common));
    mesh.name=mist?'Road mist':'Rain and contacts';
    mesh.frustumCulled=false;
    mesh.visible=false;
    mesh.renderOrder=mist?5:6;
    scene.add(mesh);
    let count=0;
    function vertex(x,y,z,r,g,b,opacity){
      pos.setXYZ(count,x,y,z);
      colors.setXYZW(count,r,g,b,opacity);
      count++;
    }
    function flush(){
      mesh.visible=count>0;
      geometry.setDrawRange(0,count);
      if(count>0){
        pos.needsUpdate=true;
        colors.needsUpdate=true;
      }
      count=0;
    }
    return {vertex,flush};
  }

  window.makeEffects=function makeEffects(scene,camera,region){
    const lines=batch(scene,2*(drops+capacity+8*80),false);
    const mist=batch(scene,capacity,true);
    const field=Array.from({length:drops},()=>({x:rand()*36,z:rand()*36,y:rand()*12,s:rand()}));
    const pool=Array.from({length:capacity},()=>({age:0,life:0}));
    const circles=Array.from({length:80},()=>({age:1,x:0,y:0,z:0}));
    const eye=camera.position;
    let head=0, ring=0, tyreSide=1, lastHit=null, time=0, lastX=Infinity, lastZ=Infinity;
    let decks=[],deckX=Infinity,deckZ=Infinity,deckY=Infinity;

    // Only elevated segments can create a rain shadow. Check the span above
    // each drop so rain remains visible beyond the mouth of an underpass.
    function findDecks(p){
      if(!region || p.x<600){decks=[];deckX=Infinity;return}
      if((p.x-deckX)**2+(p.z-deckZ)**2<64 && Math.abs(deckY-p.ground)<1)return;
      deckX=p.x;deckZ=p.z;deckY=p.ground;
      decks=region.segments(p.x,p.z,48).filter(s=>Math.max(s.ay,s.by)>p.ground+2.6);
    }
    function sheltered(x,y,z){
      for(let j=0;j<decks.length;j++){
        const {ax,ay,az,bx,by,bz,len,road}=decks[j];
        const dx=bx-ax,dz=bz-az;
        const t=clamp(((x-ax)*dx+(z-az)*dz)/(len*len));
        if(ay+(by-ay)*t>y && (x-ax-t*dx)**2+(z-az-t*dz)**2<road.half**2)return true;
      }
      return false;
    }
    function rainField(p,dt,rain,night){
      findDecks(p);
      const gust=2.1+5.5*rain*rain+Math.sin(time*.84)*1.9;
      const cross=1.2+Math.cos(time*.66)*2.3;
      const grade=Math.tan(p.pitch||0);
      const gx=-Math.sin(p.yaw)*grade, gz=-Math.cos(p.yaw)*grade;
      const intensity=(.26+.11*rain)*(.96-night*.35);
      const count=Math.floor(rain*drops);
      for(let j=0;j<count;j++){
        const d=field[j],fall=10+d.s*7,wind=gust*(.72+d.s*.31);
        const x=d.x=wrap(d.x+wind*dt,eye.x-18,36);
        const z=d.z=wrap(d.z+cross*dt,eye.z-18,36);
        const ground=p.ground+(x-p.x)*gx+(z-p.z)*gz;
        const landed=d.y>=ground && d.y-ground<fall*dt;
        const y=d.y=wrap(d.y-fall*dt,ground,12);
        const dist=(x-eye.x)**2+(z-eye.z)**2;
        if(dist>320 || dist<1.1)continue;
        if(decks.length && sheltered(x,y,z))continue;
        const exposure=.012+.014*d.s;
        const a=intensity*(1-dist/330)*(.44+.56*d.s);
        lines.vertex(x,y,z,.68,.81,.98,a);
        lines.vertex(x-wind*exposure,y+fall*exposure,z-cross*exposure,.66,.78,.94,a*.12);
        if(landed && dist<180 && rand()<.28 && (!decks.length || !sheltered(x,ground+.08,z))){
          const ripple=circles[ring++%circles.length];
          ripple.x=x;ripple.z=z;ripple.y=ground+.039;ripple.age=0;
        }
      }
      for(const c of circles){
        c.age+=dt;
        if(c.age>=.195)continue;
        const r=.018+c.age*.51, alpha=.41*(1-c.age/.195);
        let dx=r,dz=0;
        for(let i=1;i<=8;i++){
          lines.vertex(c.x+dx,c.y+dx*gx+dz*gz,c.z+dz,.66,.81,.96,alpha);
          dx=r*Math.cos(tau*i/8);dz=r*Math.sin(tau*i/8);
          lines.vertex(c.x+dx,c.y+dx*gx+dz*gz,c.z+dz,.65,.8,.95,alpha);
        }
      }
    }
    function emit(kind,x,y,z,vx,vy,vz,life,ground){
      const e=pool[head++%capacity];
      e.kind=kind;e.x=x;e.y=y;e.z=z;e.vx=vx;e.vy=vy;e.vz=vz;
      e.age=0;e.life=life;e.ground=ground;
    }
    function contact(hit){
      const energy=clamp((hit.speed-3.5)/22);
      if(!energy)return;
      const n=Math.ceil(7+energy*(hit.vehicle?43:31));
      for(let j=0;j<n;j++){
        const normal=(.65+rand()*4)*(1+energy), tangent=(rand()-.5)*(7+14*energy);
        const chip=j%4===0;
        emit(chip?'chip':'spark',hit.x,hit.y+rand()*.12,hit.z,
          hit.nx*normal+hit.nz*tangent,rand()*(2.4+energy*3.4)-.7,hit.nz*normal-hit.nx*tangent,
          chip?.65+rand()*.49:.126+rand()*.34,hit.y-.49);
      }
    }
    function tyres(a,dt,wet,player){
      if(a.hidden)return;
      const lateral=a.side||0,speed=Math.hypot(a.v,lateral);
      if(speed<4)return;
      const slip=player?clamp((a.slide||0)/6)*clamp((speed-4)/9):0;
      const strength=clamp((speed-4)/24+.31*slip)*wet;
      // Heat follows measured scrub, so holding the handbrake while stationary
      // or rolling straight does not manufacture a smoke plume.
      const smoke=slip*(.48+.52*clamp(a.drift||0))*(1-wet)**2;
      const footprint=(!player&&trafficWheels[a.type])||wheels[a.type]||wheels.sport;
      const amount=(player?173:72)*strength,hot=190*smoke;
      const rate=(footprint[1]?1:.56)*(amount+hot);
      const count=Math.floor(dt*rate+rand());
      if(!count)return;
      const sx=Math.sin(a.yaw),cz=Math.cos(a.yaw),dir=Math.sign(a.v);
      const slope=Math.tan(a.pitch||0);
      for(let j=0;j<count;j++){
        const dry=rand()*(amount+hot)<hot;
        const index=!dry&&dir<0?2:0;
        const side=player?(tyreSide=-tyreSide):(rand()<.5?1:-1);
        // Stagger emissions along this frame's path, including lateral motion.
        const lag=(j+rand())*dt/count;
        const width=side*footprint[index+1]-lateral*lag+(rand()-.5)*.1;
        const along=footprint[index]+a.v*lag+dir*(.08+rand()*.15);
        const ground=(a.ground||0)-along*slope;
        const out=side*(.44+rand()*1.8)+lateral*.18,push=dir*(1.4+rand()*4.1);
        const x=a.x+sx*along+cz*width,z=a.z+cz*along-sx*width;
        if(dry){
          emit('smoke',x,ground+.1,z,sx*push*.32+cz*out*.59,
            .39+rand()*.73,cz*push*.32-sx*out*.59,.44+rand()*.55,ground);
          continue;
        }
        const fine=rand()<.65;
        emit(fine?'mist':'spray',x,ground+.085,z,sx*push+cz*out,
          .8+rand()*(fine?1.22:2.3)*strength,cz*push-sx*out,.175+rand()*.197,ground);
      }
    }
    function particles(dt,night){
      for(const e of pool){
        if(e.age>=e.life)continue;
        e.age+=dt;
        const alpha=1-e.age/e.life;
        if(alpha<=0)continue;
        e.x+=e.vx*dt;e.z+=e.vz*dt;e.y+=e.vy*dt;
        if(e.kind==='smoke'){
          const fade=alpha*alpha*Math.min(1,e.age*12);
          mist.vertex(e.x,e.y,e.z,.73,.72,.69,fade*(.49-.25*night));
          continue;
        }
        e.vy-=dt*(e.kind==='mist'?3:10.1);
        if(e.y<e.ground){
          if(e.kind==='spray'){e.life=0;continue}
          e.y=e.ground;e.vy*=-.38;e.vx*=.68;e.vz*=.68;
        }
        const {x,y,z,vx,vy,vz}=e;
        if(e.kind==='mist'){
          mist.vertex(x,y,z,.52,.62,.76,alpha*(.32-.14*night));
        }else if(e.kind==='spray'){
          lines.vertex(x,y,z,.72,.81,.96,alpha*.69);
          lines.vertex(x-vx*.024,y-vy*.024,z-vz*.024,.62,.81,.99,alpha*.25);
        }else if(e.kind==='spark'){
          lines.vertex(x,y,z,1,.83,.28,Math.min(1,alpha*2));
          lines.vertex(x-vx*.039,y-vy*.039,z-vz*.039,1,.106,.004,alpha*.39);
        }else{
          lines.vertex(x,y,z,.016,.02,.025,alpha);
          lines.vertex(x+.06*Math.sin(e.age*23),y+.05*Math.cos(e.age*23),z+.039,.17,.19,.23,alpha);
        }
      }
    }
    return function update(s,dt,reset){
      const {p,climate}=s;
      const rain=climate?.rain||0,wet=climate?.wet||0,night=climate?.night||0;
      dt=Math.min(.09,Math.max(0,dt));
      time+=dt;
      if(reset || (p.x-lastX)**2+(p.z-lastZ)**2>35**2){
        for(const e of pool)e.life=0;
        for(const c of circles)c.age=1;
        lastHit=p.hit;
        deckX=Infinity;
      }
      lastX=p.x;lastZ=p.z;
      if(rain>.001)rainField(p,dt,rain,night);
      if(p.hit && p.hit!==lastHit)contact(p.hit);
      lastHit=p.hit;
      if(s.mode!=='garage'){
        if(!s.parked&&(wet>.02||p.slide>0))tyres(p,dt,wet,true);
        if(wet>.02 && s.cars)for(const a of s.cars){
          if((p.x-a.x)**2+(p.z-a.z)**2<42**2)tyres(a,dt,wet,false);
        }
      }
      particles(dt,night);
      lines.flush();mist.flush();
    };
  };
})();
