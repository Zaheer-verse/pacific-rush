// All audio runs in the browser. The only entry to AudioContext is a user gesture.
(() => {
  'use strict';
  const unit=x=>Math.max(0,Math.min(1,x));
  let ctx, bus, cues, enabled=true, failed=false, masterLevel=0;
  let motor, induction, surf, wind, rub, squeal, gravel, noise, rain, spray, gust;
  let oldGear=0, impact=0, lastHit=-1, shiftUntil=0, time=0;
  let thunderAt=0, lastFlash=-10, flash=0, stepPhase=0;
  let whistle,boostAir,compressor=0,previousLoad=0,releaseAt=0,model='';
  let loops=[],recordKey='',toneShape;
  const sampleBank={
    chiron:'chiron',chiron300:'chiron',h2r:'ninja',m1000rr:'ninja',s1000rr:'ninja',
    bike:'ninja',sport:'v8',muscle:'v8',scrambler:'twin'
  };
  // Bank, rev scale, exhaust level and intake brightness.
  const engines={
    f80:      [5,1,.95,1.23],
    chiron:   [4,1,1.08,.82],
    chiron300:[4,1,1.11,.91],
    h2r:      [2,1,.91,1.43],
    m1000rr:  [2,1,.89,1.31],
    s1000rr:  [2,1,.84,1.2],
    sport:    [0,1,1,1],
    gt:       [1,.98,.92,.84],
    muscle:   [0,.81,1.2,.83],
    sedan:    [2,.86,.74,.68],
    suv:      [1,.77,.94,.72],
    bike:     [2,1.67,.88,1.39],
    scrambler:[3,1.08,1.15,1.06]
  };

  function gain(destination,level=0) {
    const node=ctx.createGain();
    node.gain.value=level;
    node.connect(destination);
    return node;
  }
  function filter(dest,type,freq,q) {
    const node=ctx.createBiquadFilter();
    node.type=type;
    node.frequency.value=freq;
    node.Q.value=q;
    node.connect(dest);
    return node;
  }
  function noiseSource(dest) {
    const source=ctx.createBufferSource();
    source.buffer=noise;
    source.loop=true;
    source.connect(dest);
    source.start(0,Math.random()*noise.duration);
    return source;
  }
  function hiss(type,hz,q) {
    const level=gain(bus);
    const shape=filter(level,type,hz,q);
    noiseSource(shape);
    return {level:level.gain,hz:shape.frequency};
  }

  // Only the current vehicle keeps live audio sources. Fade the existing
  // loops out before retiring them, including when replacing a user clip.
  function reloadSamples(){
    recordKey='';
    if(ctx){
      const now=ctx.currentTime;
      for(const {source,level} of loops){
        level.setTargetAtTime(0,now,.012);
        source.stop(now+.11);
      }
    }
    loops=[];
  }
  function selectSamples(type){
    const pool=window.EngineSamples;
    const key=pool?.['custom_'+type]?.length?'custom_'+type:sampleBank[type]||'none';
    if(key===recordKey)return;
    reloadSamples();
    recordKey=key;
    const clips=pool?.[key];
    if(!Array.isArray(clips))return;
    for(const clip of clips){
      // Decode the bank locally so double-clicking index.html works offline.
      if(!Number.isFinite(clip?.rpm)||clip.rpm<=0||!clip.data)continue;
      try{
        const raw=atob(clip.data);
        if(raw.length<480||raw.length%2)continue;
        const buffer=ctx.createBuffer(1,raw.length/2,24000);
        const data=buffer.getChannelData(0);
        for(let i=0;i<data.length;i++){
          const pcm=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);
          data[i]=(pcm>=32768?pcm-65536:pcm)/32768;
        }
        const source=ctx.createBufferSource();
        const level=gain(toneShape);
        source.buffer=buffer;
        source.loop=true;
        source.connect(level);
        source.start();
        loops.push({source,level:level.gain,rpm:clip.rpm});
      }catch{ /* A bad custom clip leaves the synthesized motor available. */ }
    }
    loops.sort((a,b)=>a.rpm-b.rpm);
  }
  function recordings(to,rev,throttle,volume,brightness){
    if(!loops.length)return 0;
    // Equal-power blend between adjacent RPM bands, measured in octaves.
    let low=0;
    while(low+1<loops.length&&loops[low+1].rpm<=rev)low++;
    const high=Math.min(low+1,loops.length-1);
    const angle=low===high?0:unit(Math.log(rev/loops[low].rpm)/Math.log(loops[high].rpm/loops[low].rpm))*Math.PI*.5;
    const custom=recordKey.startsWith('custom_');
    const outside=Math.max(1,loops[0].rpm/rev,rev/loops[loops.length-1].rpm);
    // Avoid exaggerated pitch shifts far outside the recorded range.
    const presence=(custom?.93:.79)*(1-.62*unit((outside-1.7)/2.45));
    const count=loops.length;
    for(let i=0;i<count;i++){
      const {source,level,rpm}=loops[i];
      const mix=i===low?Math.cos(angle):i===high?Math.sin(angle):0;
      const speed=Math.max(.49,Math.min(2.65,rev/rpm));
      to(source.playbackRate,speed,.027);
      to(level,mix*volume*presence*(.24+.17*unit(rev/6700)+.37*throttle),.029);
    }
    to(toneShape.frequency,Math.min(11600,brightness*(1550+rev*.36+throttle*3100)));
    return presence;
  }

  // The oscillator spans a full four-stroke cycle (two revolutions).
  // Uneven exhaust pulses and their overtones give each engine its own cadence.
  function engine(cylinders,f80=false) {
    const level=gain(bus);
    const air=filter(level,'lowpass',560,.56);
    const real=new Float32Array(65), imag=new Float32Array(65);
    const pulse=f80?[1,.71,.92,.76,.95,.74]:{
      16:[1,.56,.8,.71,.92,.65,.84,.68,.87,.7,.9,.51,.89,.76,.86,.81],
      8:[1,.51,.78,.45,.93,.76,.41,.82],6:[1,.49,.85,.73,.95,.41],
      4:[1,.83,.94,.8],2:[1,.91]
    }[cylinders];
    for(let n=1;n<65;n++){
      const rolloff=1/(1+(n/(f80?24:15))**1.37);
      for(let k=0;k<cylinders;k++) {
        // A 270-degree parallel twin fires at 0 and 270 of 720 degrees.
        const offset=cylinders===2?k*.375:f80?k/6:(k+.041*Math.sin(7*k))/cylinders;
        const phase=2*Math.PI*n*offset;
        imag[n]+=pulse[k]*Math.cos(phase)*rolloff;
        real[n]+=pulse[k]*Math.sin(phase)*rolloff;
      }
      imag[n]+=(n===cylinders/2?1.85:0);
      if(f80&&(n===12||n===18))imag[n]+=1.4;
    }
    const osc=ctx.createOscillator();
    osc.setPeriodicWave(ctx.createPeriodicWave(real,imag));
    osc.frequency.value=7;
    osc.connect(air);
    osc.start();
    return {level:level.gain,hz:osc.frequency,cutoff:air.frequency};
  }

  function unlock(){
    const Audio=window.AudioContext || window.webkitAudioContext;
    if(!Audio || failed)return;
    try{
      if(!ctx){
        ctx=new Audio();
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-11;
        limiter.ratio.value=5;
        limiter.knee.value=9;
        limiter.connect(ctx.destination);
        bus=gain(limiter);
        cues=gain(limiter,.72);
        noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*3.7),ctx.sampleRate);
        const values=noise.getChannelData(0);
        for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1;
        motor=[8,6,4,2,16].map(n=>engine(n));
        motor.push(engine(6,true));
        toneShape=filter(filter(bus,'highpass',34,.71),'lowpass',3600,.71);
        const whineLevel=gain(bus),tone=ctx.createOscillator();
        tone.connect(whineLevel);
        tone.start();
        whistle={level:whineLevel.gain,hz:tone.frequency};
        boostAir=hiss('bandpass',1900,2.1);
        induction=hiss('bandpass',470,1.5);
        wind=hiss('lowpass',820,.2);
        surf=hiss('bandpass',467,.57);
        gravel=hiss('lowpass',354,.5);
        rub=hiss('bandpass',1150,2.6);
        squeal=hiss('bandpass',782,32);
        rain=hiss('bandpass',2450,.47);
        spray=hiss('bandpass',3850,.87);
        gust=hiss('lowpass',310,.51);
      }
      if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
    }catch{
      failed=true;
      ctx?.close().catch(()=>{});
      ctx=null;
    }
  }

  // The Web Audio clock keeps short transients smooth even at low frame rates.
  function envelope(start,volume,decay,destination=bus) {
    const amp=gain(destination);
    amp.gain.setValueAtTime(0,start);
    amp.gain.linearRampToValueAtTime(volume,start+.005);
    amp.gain.exponentialRampToValueAtTime(.00001,start+decay);
    return amp;
  }
  function note(start,hz,endHz,level,decay,destination=bus) {
    const tone=ctx.createOscillator();
    tone.frequency.setValueAtTime(hz,start);
    tone.frequency.exponentialRampToValueAtTime(endHz,start+decay*.55);
    tone.connect(envelope(start,level,decay,destination));
    tone.start(start);
    tone.stop(start+decay+.01);
  }
  function burst(start,hz,level,decay) {
    const amp=envelope(start,level,decay);
    const shape=filter(amp,'lowpass',hz,.63);
    shape.frequency.setValueAtTime(hz,start);
    shape.frequency.exponentialRampToValueAtTime(176,start+decay);
    noiseSource(shape).stop(start+decay+.01);
  }
  function chime(kind) {
    if(!ctx || !enabled)return;
    const notes={
      count:[440],go:[880,1320],gate:[740,988],finish:[587,740,880,1175]
    }[kind];
    if(!Array.isArray(notes))return;
    const short=kind==='count'||kind==='gate';
    notes.forEach((hz,i)=>{
      const start=ctx.currentTime+i*(short?.065:.118);
      note(start,hz,hz,short?.119:.157,short?.28:.68,cues);
      note(start,hz*2,hz*2,.027,.19,cues);
    });
  }

  function weather(now,climate,indoor,road) {
    const storm=climate?.weather==='Storm';
    const water=unit(climate?.rain||0), wet=unit(climate?.wet||0);
    const depth=indoor?.16:1;
    const breeze=.73+.19*Math.sin(time*1.08)+.08*Math.cos(time*2.71);
    rain.level.setTargetAtTime(water*(.086+.046*breeze)*depth,now,.25);
    rain.hz.setTargetAtTime((indoor?416:2170)+water*470,now,.16);
    gust.level.setTargetAtTime((storm?.31:.11)*water*breeze*depth,now,.35);
    gust.hz.setTargetAtTime(151+breeze*208,now,.2);
    spray.level.setTargetAtTime(.21*wet*Math.sqrt(road),now,.095);
    spray.hz.setTargetAtTime(2300+road*2650,now,.095);
    // Queue a single peal per flash even if the flash has a flickering tail.
    const light=climate?.flash||0;
    if(!storm)thunderAt=0;
    else if(light>.1&&flash<=.1&&time-lastFlash>3){
      lastFlash=time;
      thunderAt=time+.47+Math.random()*1.62;
    }
    flash=light;
    if(thunderAt&&time>=thunderAt){
      thunderAt=0;
      const power=(indoor?.42:1)*(.75+Math.random()*.25);
      burst(now,491,1.12*power,.74);
      burst(now+.081,198,2.3*power,2.73);
      burst(now+.48,242,1.14*power,2.92);
      note(now,67,36,.102*power,1.51);
    }
    return wet;
  }

  function footstep(now,indoor,wet,running){
    const level=running?1.24:1;
    const pitch=.93+Math.random()*.14;
    burst(now,(indoor?1710:1060)*pitch,.14*level,.095);
    note(now,(indoor?154:105)*pitch,54,.077*level,.095);
    if(indoor){
      // Heel, toe and the early reflection off hard walls.
      note(now+.038,311*pitch,219,.027*level,.065);
      burst(now+.066,1070,.055*level,.18);
    }else if(wet>.08)burst(now+.032,3780,.136*wet*level,.17);
  }

  function collision(now,speed,vehicle,bike){
    const force=unit(speed/22), metal=vehicle?1:.56;
    burst(now,1230+force*4180,.31+.57*force,.17+.32*force);
    note(now,bike?184:116,bike?52:34,.14+.34*force,.26);
    if(force>.23){
      // Resonating panels, a second chassis knock and short debris impacts.
      const shell=(bike?1.46:1)*(.94+Math.random()*.12);
      note(now+.016,328*shell,275*shell,.109*force*metal,.32);
      note(now+.012,512*shell,470*shell,.061*force*metal,.21);
      burst(now+.061,vehicle?2290:1050,.39*force,.32);
      for(let i=0;i<4*force;i++){
        const t=now+.083+i*.045+Math.random()*.032;
        burst(t,3400+Math.random()*3100,force*.14,.057);
      }
    }
  }

  function boost(type,rev,load,now,dt,to){
    const h2=type==='h2r',w16=type==='chiron'||type==='chiron300',f80=type==='f80';
    const power=unit(rev/(h2?13300:w16?6680:8650));
    // Mechanical supercharger follows crank speed. Exhaust-driven turbo
    // speed responds to load with lag, and the W16 opens a second pair.
    const target=h2?power*(.27+.73*load):w16||f80?power*load:0;
    const lag=h2?.032:f80?.082:target>compressor?.22:.31;
    compressor+=(target-compressor)*(1-Math.exp(-dt/lag));
    const stage=w16?unit((rev-3420)/680):0;
    const pitch=h2?rev*9.2/60:820+compressor*(f80?1820:1350);
    to(whistle.hz,pitch,.023);
    to(whistle.level,compressor*(h2?.029:f80?.011:.007),.035);
    to(boostAir.hz,h2?pitch*1.54:pitch*(1.16+.16*stage),.051);
    to(boostAir.level,compressor*(h2?.085:w16?.124+.035*stage:.112),.051);
    if((h2||w16||f80)&&previousLoad>.53&&load<.27&&compressor>.25&&now>releaseAt){
      releaseAt=now+.31;
      burst(now,h2?5200:3900,compressor*(h2?.17:.33),h2?.16:.32);
      if(h2){
        note(now,pitch*1.22,pitch*.76,compressor*.035,.086);
        note(now+.062,pitch,pitch*.49,compressor*.021,.11);
      }
    }
    previousLoad=load;
  }

  function update(dt,p,gas,rpm,gear,on,walking=false,climate=null,indoor=false) {
    enabled=!!on;
    if(!ctx)return;
    const now=ctx.currentTime;
    const to=(param,x,lag=.046)=>param.setTargetAtTime(x,now,lag);
    const level=enabled?.72:0;
    if(level!==masterLevel){
      to(bus.gain,level,.012);
      masterLevel=level;
    }
    if(!enabled){thunderAt=previousLoad=0;flash=climate?.flash||0;return}
    time+=dt;
    const speed=walking?0:Math.abs(p.v), road=unit(speed/55);
    const wet=weather(now,climate,indoor,road);
    if(walking){
      const running=Math.abs(p.v)>3;
      stepPhase+=Math.abs(p.v)*dt/(running?1.49:.92);
      if(stepPhase>=1){
        stepPhase%=1;
        footstep(now,indoor,wet,running);
      }
    }else stepPhase=0;
    if(model!==p.type){
      model=p.type;
      oldGear=gear;
      compressor=previousLoad=releaseAt=shiftUntil=0;
    }
    selectSamples(p.type);
    const [index,ratio,volume,baseBrightness]=engines[p.type]||engines.sport;
    const bike=!!Drive.models[p.type].bike;
    const bmw=p.type==='m1000rr'||p.type==='s1000rr';
    const rev=Math.min(16000,Math.max(bmw?1270:720,rpm||820))*ratio;
    const lift=bmw?unit((rev-8600)/800):0;
    const brightness=baseBrightness*(1+lift*(p.type==='m1000rr'?.23:.16));
    const load=unit(Math.abs(gas))*(gas*p.v<-.04?0:1);
    if(gear!==oldGear){
      if(oldGear>0 && gear>0 && speed>4){
        shiftUntil=now+(bike?.05:.089);
        burst(now,bike?1150:464,bike?.19:.31,bike?.096:.15);
      }
      oldGear=gear;
    }
    const throttle=walking?0:now<shiftUntil?.06:load;
    const recorded=recordings(to,rev,throttle,walking?0:volume,brightness);
    if(walking)compressor=previousLoad=0;
    boost(walking?'':p.type,rev,walking?0:load,now,dt,to);
    const pitch=rev/120+.039*Math.sin(time*18)+.025*Math.sin(time*32);
    for(let i=0;i<motor.length;i++){
      const bank=motor[i];
      const active=!walking&&i===index;
      to(bank.level,active?volume*(1-recorded)*(.109+.076*road+.184*throttle):0);
      if(active){
        to(bank.hz,pitch,now<shiftUntil?.028:.062);
        to(bank.cutoff,brightness*(370+rev*.106+throttle*(490+rev*.182)));
      }
    }
    to(induction.hz,220+rev*(p.type==='f80'?.226:.177)+lift*390);
    to(induction.level,throttle*(.057+.087*road+.047*lift));
    to(wind.level,(bike?.42:.282)*road**1.47);
    to(wind.hz,487+road*1380);
    const loose=p.paved===false||(p.x<=633&&p.ground>.09&&p.ground<.17);
    to(gravel.level,Math.sqrt(road)*(loose?.59:.118));
    to(gravel.hz,(loose?407:232)+road*178);

    const nearby=p.testing?0:unit(1-p.x/80);
    const swell=.51+.31*Math.sin(.81*time)+.18*Math.cos(1.27*time);
    to(surf.level,indoor?0:nearby*(.088+.087*swell),indoor?.08:.36);
    to(surf.hz,336+swell*482,.29);
    const skid=unit((p.slide||0)*.25)*unit(speed/6)*(loose?.21:1-.62*wet);
    to(rub.level,.43*skid,.026);
    to(rub.hz,800+17*speed);
    to(squeal.level,.93*skid,.021);
    to(squeal.hz,727+129*skid+49*Math.sin(time*33)+32*Math.sin(time*51),.014);

    if(!walking&&p.impact>impact+1.35 && now-lastHit>.128){
      lastHit=now;
      collision(now,p.impact,p.hit?.vehicle,bike);
    }
    impact=p.impact||0;
  }

  window.MotorSound={unlock,update,chime,reloadSamples};
})();
