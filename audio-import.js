// Personal steady-RPM recordings stay in the current browser.
(() => {
 'use strict';
 const rate=24000;
 async function encode(file){
  if(file.size>16*1024*1024)throw Error('Choose a clip under 16 MB.');
  const ctx=new OfflineAudioContext(1,1,rate);
  const source=await ctx.decodeAudioData(await file.arrayBuffer());
  if(source.duration<.35||source.duration>30)throw Error('Use a 0.35–30 second clip.');
  const x=new Float32Array(source.length);
  for(let ch=0;ch<source.numberOfChannels;ch++){
   const samples=source.getChannelData(ch);
   for(let i=0;i<x.length;i++)x[i]+=samples[i]/source.numberOfChannels;
  }
  // Overlap tail and head, so the join returns smoothly to the next sample.
  const fade=Math.round(rate*.065),n=x.length-fade;
  let sum=0,peak=0,energy=0;
  for(let i=0;i<fade;i++){
   const weight=.5-.5*Math.cos(Math.PI*i/(fade-1));
   x[i]=x[n+i]*(1-weight)+x[i]*weight;
  }
  for(let i=0;i<n;i++)sum+=x[i];
  for(let i=0;i<n;i++){
   x[i]-=sum/n;
   peak=Math.max(peak,Math.abs(x[i]));
   energy+=x[i]*x[i];
  }
  if(!(peak>.0001))throw Error('The recording is silent.');
  const gain=Math.min(.9/peak,.18/Math.sqrt(energy/n));
  const bytes=new Uint8Array(n*2),view=new DataView(bytes.buffer);
  for(let i=0;i<n;i++)view.setInt16(i*2,Math.round(x[i]*gain*32767),true);
  let text='';
  for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(text);
 }
 function open(){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('pacific-engine-loops',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('loops',{keyPath:'type'});
   req.onsuccess=()=>resolve(req.result);
   req.onblocked=req.onerror=()=>reject();
  });
 }
 function access(db,method,value){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('loops',method==='getAll'?'readonly':'readwrite');
   const store=tx.objectStore('loops');
   const req=method==='getAll'?store.getAll():store[method](value);
   tx.oncomplete=()=>resolve(req.result);
   tx.onabort=tx.onerror=()=>reject();
  });
 }
 function init(){
  const garage=document.getElementById('garage');
  if(!garage)return;
  const style=document.createElement('style');
  style.textContent=`
   #engineClip{display:flex;align-items:center;gap:7px;font-size:13px;color:#dae3ed}
   #engineClip span{flex:1;min-width:0}
   #engineClip[data-custom] span{color:var(--gold)}
   #garage #engineClip button{width:auto;min-height:30px;padding:4px 9px;margin:0;font-size:13px;border-radius:5px}
   #garage #engineClip button:disabled{opacity:.55}
   @media(max-height:590px),(max-width:660px){#engineClip,#garage #engineClip button{font-size:12px}#garage #engineClip button{min-height:26px}}
  `;
  document.head.appendChild(style);
  const panel=document.createElement('div');
  panel.id='engineClip';
  panel.innerHTML='<span role="status"></span><button type="button" title="Select a steady engine recording from your device"></button><button type="button" hidden>Reset</button><input type="file" accept="audio/*" hidden>';
  garage.insertBefore(panel,garage.querySelector('.garageActions'));
  const [status,add,remove,input]=panel.children;
  const bank=window.EngineSamples??={};
  const selected=()=>garage.querySelector('[data-car].selected')?.dataset.car;
  const key=type=>'custom_'+type;
  const temporary=new Set();
  let db,busy=true,chosen;
  function render(){
   const type=selected(),loop=bank[key(type)]?.[0];
   panel.toggleAttribute('data-custom',!!loop);
   status.textContent=busy?'Loading audio…':loop?'Engine · '+loop.rpm+' rpm'+(temporary.has(type)?' · Session only':''):'Engine sound';
   add.textContent=loop?'Replace':'Add recording';
   add.disabled=remove.disabled=busy||!type;
   remove.hidden=!loop;
  }
  new MutationObserver(render).observe(garage,{subtree:true,attributes:true,attributeFilter:['class']});
  async function change(type,record){
   if(record)bank[key(type)]=[{rpm:record.rpm,data:record.data}];
   else delete bank[key(type)];
   window.MotorSound?.reloadSamples?.();
   try{
    await access(db,record?'put':'delete',record||type);
    temporary.delete(type);
   }catch{
    temporary.add(type);
    if(!record&&db)alert('The reset applies to this session only.');
   }
  }
  add.onclick=()=>{chosen=selected();input.click()};
  input.onchange=async()=>{
   const file=input.files[0];input.value='';
   if(!file||!chosen||busy)return;
   const type=chosen;
   const rpm=prompt('Enter the steady engine RPM in this clip (500–20,000). The clip stays on this device.','3000');
   if(rpm===null)return;
   if(!Number.isInteger(+rpm)||+rpm<500||+rpm>20000){alert('Enter an engine speed between 500 and 20,000 rpm.');return}
   busy=true;render();
   try{await change(type,{type,rpm:+rpm,data:await encode(file)})}
   catch(e){alert(e instanceof DOMException?'Cannot read that audio. Try a WAV or MP3 file.':e.message)}
   finally{busy=false;render()}
  };
  remove.onclick=async()=>{
   busy=true;render();
   try{await change(selected(),null)}finally{busy=false;render()}
  };
  render();
  open().then(async connection=>{
   db=connection;
   const clips=await access(db,'getAll');
   for(const {type,rpm,data} of clips)bank[key(type)]=[{rpm,data}];
   if(clips.length)window.MotorSound?.reloadSamples?.();
  }).catch(()=>{db=null}).finally(()=>{busy=false;render()});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
 else init();
})();
