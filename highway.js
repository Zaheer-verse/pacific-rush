// Arterials, engineered crossings and roadside equipment. Distances in metres.
(() => {
 'use strict';
 const T=THREE, V=T.Vector3, tau=2*Math.PI;
 const cache=new Map();
 function rgb(col) {
  if(!cache.has(col)) cache.set(col,new T.Color(col).toArray());
  return cache.get(col);
 }
 const white=0xfff8e5, yellow=0xffbd36, metal=0x899299, concrete=0xcdc5b8, iron=0x454b53;
 const mix=(a,b,t)=>a+(b-a)*t;
 function canvas(w,h) {
  const el=document.createElement('canvas');el.width=w;el.height=h;
  return el.getContext('2d',{willReadFrequently:true});
 }
 function texture(c) {
  const t=new T.CanvasTexture(c.canvas);
  t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.anisotropy=8;
  return t;
 }
 // Speckled aggregate, larger patches of reseal, and faint tyre wear.
 function asphalt(){
  const side=640,c=canvas(side,side);
  let seed=43;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  c.fillStyle='#55545a';c.fillRect(0,0,side,side);
  for(const k of [10,34,171]){
   const noise=canvas(k,k),data=noise.createImageData(k,k);
   for(let i=0;i<data.data.length;i+=4){
    data.data[i]=data.data[i+1]=data.data[i+2]=random()*255;data.data[i+3]=255;
   }
   noise.putImageData(data,0,0);
   c.globalCompositeOperation='overlay';c.globalAlpha=.08;
   c.drawImage(noise.canvas,0,0,side,side);
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  for(const x of [.125,.375,.625,.875])for(const s of [-1,1]){
   const cx=(x+s*.048)*side;
   const g=c.createLinearGradient(cx-32,0,cx+32,0);
   g.addColorStop(0,'#12111a00');g.addColorStop(.5,'#12111a2b');g.addColorStop(1,'#12111a00');
   c.fillStyle=g;c.fillRect(cx-32,0,64,side);
  }
  for(let i=0;i<8;i++){
   let x=random()*side,y=random()*side;
   c.beginPath();c.moveTo(x,y);
   for(let j=0;j<9;j++)c.lineTo(x+=random()*17-8,y+=random()*11);
   c.strokeStyle='#20222e66';c.lineWidth=random()+.45;c.stroke();
  }
  const pixels=c.getImageData(0,0,side,side),p=pixels.data;
  for(let i=0;i<p.length;i+=4){
   const v=(random()-.5)*48-(random()<.052?35:0);p[i]+=v;p[i+1]+=v;p[i+2]+=v;
  }
  c.putImageData(pixels,0,0);
  return new T.MeshStandardMaterial({map:texture(c),roughness:.83});
 }
 function signs(){
  const c=canvas(1024,1024);
  [
   ['Port Azure','SOLANA BAY','1',false],
   ['Bay Road','EXIT  12','12',true],
   ['Santa Palma','WEST','1',false],
   ['Solana Bay','BRIDGE','1',false],
   ['Route 1','EAST','1',false],
   ['Route 1','WEST','1',false],
   ['Santa Palma','BEACHES','1',false],
   ['Local traffic','NEXT EXIT','',true]
  ].forEach(([name,subtitle,no,exit],i)=>{
   c.save();c.translate(i%2*512,Math.floor(i/2)*256);
   c.fillStyle='#036752';c.fillRect(0,0,512,256);
   c.lineWidth=6;c.strokeStyle='#e7f2de';c.strokeRect(11,11,490,234);
   c.fillStyle=exit?'#ffbf34':'#f6f8e8';c.textAlign='center';
   c.font='bold 36px Arial';c.fillText(subtitle,277,64,300);
   if(no){
    c.fillStyle='#123676';c.beginPath();c.arc(62,61,34,0,tau);c.fill();c.lineWidth=3;c.stroke();
    c.fillStyle='#fff';c.font='bold 38px Arial';c.fillText(no,62,75);
   }
   c.font='bold 62px Arial';c.fillStyle='#fff';c.fillText(name,256,153,452);
   c.translate(256,206);if(exit)c.rotate(-Math.PI*.72);
   c.lineWidth=11;c.beginPath();c.moveTo(0,-29);c.lineTo(0,19);
   c.moveTo(-26,-3);c.lineTo(0,19);c.lineTo(26,-3);c.stroke();c.restore();
  });
  return new T.MeshBasicMaterial({map:texture(c)});
 }
 class Batch{
  constructor(){this.pos=[];this.uv=[];this.clr=[];this.idx=[]}
  quad(a,b,c,d,col,u0=0,v0=0,u1=1,v1=1){
   const i=this.pos.length/3,clr=rgb(col);
   this.pos.push(...a,...b,...c,...d);
   this.uv.push(u0,v0,u1,v0,u1,v1,u0,v1);
   this.clr.push(...clr,...clr,...clr,...clr);
   this.idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Build a swept box in the local reference frame of each road.
  beam(at,s0,s1,u0,u1,h0,h1,color,ends=true){
   const a=at(s0,u0,h0),b=at(s0,u1,h0),c=at(s1,u1,h0),d=at(s1,u0,h0);
   const e=at(s0,u0,h1),f=at(s0,u1,h1),g=at(s1,u1,h1),h=at(s1,u0,h1);
   this.quad(e,f,g,h,color);this.quad(a,d,c,b,color);
   this.quad(a,e,h,d,color);this.quad(b,c,g,f,color);
   if(ends){this.quad(a,b,f,e,color);this.quad(d,h,g,c,color)}
  }
  bar(a,b,r,color,n=5,r2=r){
   const dir=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
   const u=Math.abs(dir.y)>.997?new V(1,0,0):new V(dir.z,0,-dir.x).normalize();
   const v=new V().crossVectors(dir,u);
   let left,right;
   for(let i=0;i<=n;i++){
    const cs=Math.cos(i*tau/n),sn=Math.sin(i*tau/n);
    const x=cs*u.x+sn*v.x,y=cs*u.y+sn*v.y,z=cs*u.z+sn*v.z;
    const l=[a[0]+x*r,a[1]+y*r,a[2]+z*r],h=[b[0]+x*r2,b[1]+y*r2,b[2]+z*r2];
    if(i)this.quad(left,l,h,right,color);
    left=l;right=h;
   }
  }
  mesh(group,mat,cast=true){
   if(!this.idx.length)return;
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
   if(mat.vertexColors)geo.setAttribute('color',new T.Float32BufferAttribute(this.clr,3));
   if(mat.map)geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
   geo.setIndex(this.idx);
   if(!mat.isMeshBasicMaterial)geo.computeVertexNormals();
   geo.computeBoundingSphere();
   const m=new T.Mesh(geo,mat);m.castShadow=cast;m.receiveShadow=true;m.matrixAutoUpdate=false;group.add(m);
  }
 }
 // Length coordinates make paint, lamps, and joints continuous across tiles.
 const pathData=new WeakMap();
 function frame(s){
  const road=s.road,pts=road.points;
  let path=pathData.get(road);
  if(!path){
   path=new Map();
   let length=0,prev;
   for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z,dist=Math.hypot(dx,dz);
    if(!dist)continue;
    const nx=-dz/dist,nz=dx/dist;
    const seg={length,nx,nz,ex:nx,ez:nz,ux:nx,uz:nz};
    if(prev){
     // Miter bends to close the gap between adjacent road rectangles.
     const w=1/Math.max(.68,1+nx*prev.nx+nz*prev.nz);
     prev.ex=seg.ux=(nx+prev.nx)*w;prev.ez=seg.uz=(nz+prev.nz)*w;
    }
    path.set(x+','+z,seg);prev=seg;length+=dist;
   }
   pathData.set(road,path);
  }
  const dx=s.bx-s.ax,dz=s.bz-s.az,len=Math.hypot(dx,dz);
  const p=path.get(s.ax+','+s.az)||{length:0,ux:-dz/len,uz:dx/len,ex:-dz/len,ez:dx/len};
  function at(d,u,h=0){
   const t=d/len;
   return [s.ax+t*dx+mix(p.ux,p.ex,t)*u,mix(s.ay,s.by,t)+h,s.az+t*dz+mix(p.uz,p.ez,t)*u];
  }
  return {at,len,start:p.length};
 }
 function lamp(batch,at,d,u){
  const sign=Math.sign(u),q=(s,h)=>at(d,u-s*sign,h);
  batch.bar(q(0,-.19),q(0,.8),.17,iron);
  batch.bar(q(0,.78),q(0,8.4),.103,metal,6,.069);
  batch.bar(q(0,8.37),q(.68,9.07),.07,metal);
  batch.bar(q(.66,9.05),q(2.97,9.32),.07,metal);
  batch.bar(q(2.86,9.3),q(4.04,9.3),.19,iron,5);
  batch.bar(q(2.94,9.18),q(4.01,9.18),.112,0xfff3bd);
 }
 function gantry(batch,text,at,d,half,dir,icons){
  const point=(u,h,t=0)=>at(d+t*dir,u*dir,h);
  for(const u of [-half-.54,half+.54]){
   batch.bar(point(u,-.2),point(u,9.65),.16,metal,7);
   batch.bar(point(u,-.3),point(u,1.24),.35,concrete,7);
  }
  for(const h of [7.37,9.4])batch.bar(point(-half-.6,h),point(half+.6,h),.13,metal);
  for(let i=-half;i<half;i+=2){
   batch.bar(point(i,7.37),point(i+1,9.4),.056,metal,4);
   batch.bar(point(i+1,9.4),point(i+2,7.37),.056,metal,4);
  }
  for(let j=0;j<icons.length;j++){
   const icon=icons[j],u=icons.length===1?half*.47:2.51+5.05*j;
   const a=icon%2*.5+.002,b=1-(Math.floor(icon/2)+1)*.25+.002;
   const l=u-2.46,r=u+2.46;
   batch.beam(at,d-.16,d+.16,dir*l,dir*r,7,9.46,0x475959);
   text.quad(point(l,7,-.2),point(r,7,-.2),point(r,9.46,-.2),point(l,9.46,-.2),white,a,b,a+.496,b+.246);
   for(const u0 of [u-1.5,u+1.5]){
    batch.bar(point(u0,7.16,-.07),point(u0,6.88,-.84),.042,iron,4);
    batch.bar(point(u0-.27,6.9,-.84),point(u0+.27,6.9,-.84),.085,metal,4);
   }
  }
 }
 function towers(batch){
  // Solana Bay's twin fan stays and tall coral-tipped, tapering portals.
  for(const x of [1970,2280]){
   const at=(d,u,h)=>[x+d,h+14,u];
   batch.beam(at,-5,5,-14,14,-25,-1.7,concrete);
   batch.beam(at,-2,2,-11,11,38,41,0xded7c6);
   batch.beam(at,-1.1,1.1,-10,10,39.1,40.1,0x4a8892);
   for(const dir of [-1,1]){
    const p=(d,u,y)=>at(d,dir*u,y);
    const ivory=0xffefdb;
    batch.bar(p(0,11.65,-2),p(0,9.3,39),2.04,ivory,8,1.34);
    batch.bar(p(0,9.3,39),p(0,9.3,58),1.36,ivory,8,1.06);
    batch.bar(p(0,9.3,58),p(0,9.3,60),1.06,0xe3553c,8,1);
    batch.bar(p(0,9.3,60),p(0,9.3,60.6),.2,0xff310c);
    for(let j=0;j<10;j++)for(const side of [-1,1]){
     const dist=side*(21+13.7*j);
     const h=dist+x<1920||dist+x>2330?Math.max(0,Math.max(1920-(dist+x),dist+x-2330)/170):0;
     const y=.22-14*h*h*(3-2*h);
     batch.bar(p(0,9.4,42+1.67*j),p(dist,9.9,y),.115,0xfcf3da,4);
     batch.bar(p(dist,9.9,y-.94),p(dist,9.9,y+.79),.35,0xe9654b,5);
    }
   }
  }
 }
 window.buildHighways=function(scene,region){
  const size=224;
  const tiles=new Map();
  let pavement,boards;
  const structure=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const paint=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  function build(i,j){
   const group=new T.Group(),surface=new Batch(),lines=new Batch(),concreteWork=new Batch(),text=new Batch();
   const obstacles=[];
   const solid=([x,,z],r)=>obstacles.push({x,z,a:r,b:r,r});
   const segs=region.segments((i+.5)*size,(j+.5)*size,size*.71+65);
   function crossing(p,s,radius,vertical=2.7){
    for(const o of segs){
     if(o.road===s.road)continue;
     const dx=o.bx-o.ax,dz=o.bz-o.az;
     const t=Math.min(1,Math.max(0,((p[0]-o.ax)*dx+(p[2]-o.az)*dz)/(dx*dx+dz*dz)));
     const r=radius+o.road.half;
     if((p[0]-o.ax-t*dx)**2+(p[2]-o.az-t*dz)**2<r*r&&Math.abs(p[1]-mix(o.ay,o.by,t))<vertical)return true;
    }
    return false;
   }
   for(const s of segs){
    if(s.road.kind==='metro')continue;
    if(Math.floor((s.ax+s.bx)/2/size)!==i||Math.floor((s.az+s.bz)/2/size)!==j)continue;
    const {at,len,start}=frame(s);
    if(!(len>.01))continue;
    const {half:w,kind}=s.road,wide=w>=7;
    const urban=s.road.len===128;
    const mid=at(len*.5,0),h=mid[1]-region.height(mid[0],mid[2]);
    const over=(kind==='highway'||kind==='bridge'||kind==='ramp')&&h>1.5;
    const floor=kind==='street'?.015:kind==='ramp'?.018:.022;
    const uv=(start%16)/16;
    surface.quad(at(0,-w,floor),at(0,w,floor),at(len,w,floor),at(len,-w,floor),white,0,uv,1,uv+len/16);
    const every=(spacing,offset,fn)=>{
     for(let d=Math.ceil((start-offset)/spacing)*spacing+offset-start;d<len;d+=spacing)fn(d);
    };
    function line(a,b,u,width,color,lift=0){
     if(b<=a)return;
     const y=floor+.009+lift,r=width/2;
     lines.quad(at(a,u-r,y),at(a,u+r,y),at(b,u+r,y),at(b,u-r,y),color);
    }
    // Leave ground-level junctions clear of paint. Abrupt changes terminate
    // on segment edges, while dashed stripes keep a common phase.
    const count=Math.ceil(len/4);
    for(let j=0;j<count;j++){
     const a=j*len/count,b=(j+1)*len/count;
     if(urban&&(start+a<14||start+b>114))continue;
     if(!over && crossing(at((a+b)*.5,0),s,.4))continue;
     for(const sign of [-1,1]){
      line(a,b,sign*.15,.128,yellow);
      line(a,b,sign*(w-.55),.135,white);
      line(a,b,sign*(w-.142),.267,0x706e6c);
      if(wide){
       const d=Math.floor((start+a)/9)*9-start;
       line(a,Math.min(b,d+3.45),sign*w*.5,.142,white);
       if(d+9<b)line(d+9,b,sign*w*.5,.142,white);
      }
     }
    }
    if(urban){
     // Stop lines and zebra crossings. Leave a clear radius for turning cars.
     if(start===0||start+len===128){
      const reverse=start!==0,atEnd=d=>reverse?len-d:d;
      const roadEnd=reverse?s.road.b:s.road.a;
      const stop=1+Math.max(...roadEnd.links.map(([,r])=>r.half));
      for(let u=-w+.9;u<w-.5;u+=1.02){
       const a=atEnd(stop),b=atEnd(stop+2.95);
       line(Math.min(a,b),Math.max(a,b),u,.54,white,.003);
      }
      const d=atEnd(stop+4.25);
      for(const side of [reverse?1:-1]){
       const left=side*.36,right=side*(w-.43);
       const u=Math.min(left,right),v=Math.max(left,right);
       lines.quad(at(d,u,.039),at(d,v,.039),at(d+.36,v,.039),at(d+.36,u,.039),white);
      }
     }
     for(const side of [-1,1]){
      const a=Math.max(0,10-start),b=Math.min(len,118-start);
      if(a>=b)continue;
      concreteWork.beam(at,a,b,w*side,(w+4.4)*side,-.35,.105,0xbeb6aa);
      for(let d=a+1;d<b;d+=2.3){
       const startU=w*side,endU=(w+4.4)*side;
       concreteWork.quad(at(d,startU,.11),at(d,endU,.11),at(d+.028,endU,.11),at(d+.028,startU,.11),0x928d86);
      }
      concreteWork.beam(at,a,b,w*side,(w+.2)*side,.065,.136,0xddd3c4);
     }
    }
    if(s.road.cut&&h<-.1){
     for(const side of [-1,1]){
      const u=w*side;
      const wall=(d,u)=>{const v=at(d,u);return [v[0],region.height(v[0],v[2])+.38,v[2]]};
      concreteWork.quad(at(0,u,-.3),at(len,u,-.3),wall(len,u),wall(0,u),0xadaba1);
      concreteWork.beam(at,0,len,u-.18,u+.18,-.1,.63,0xded6bf);
      concreteWork.beam(at,0,len,u-.24,u+.24,.42,.5,yellow);
      every(5,1,d=>concreteWork.bar(at(d,u,.1),wall(d,u),.14,metal,5));
     }
    }
    if(over){
     const b=concreteWork;
     b.beam(at,0,len,-w-.68,w+.68,-.76,-.001,concrete,false);
     for(const u of [-.79,-.31,.31,.79])b.beam(at,0,len,w*u-.5,w*u+.5,-1.48,-.65,0x7e8280,false);
     for(const sign of [-1,1]){
      b.beam(at,0,len,w*sign-.19,w*sign+.19,-.09,.74,concrete,false);
      b.beam(at,0,len,w*sign-.10,w*sign+.10,.79,.91,metal,false);
      b.beam(at,0,len,(w+.68)*sign-.08,(w+.68)*sign+.08,-.6,-.37,0x226d76,false);
      every(5,1,d=>{
       b.bar(at(d,w*sign,.62),at(d,w*sign,.89),.053,iron,4);
       b.beam(at,d-.117,d+.117,w*sign-.22,w*sign+.22,.47,.58,yellow);
      });
     }
     every(34,17,d=>{
      const p=at(d,0),top=p[1],ground=region.height(p[0],p[2]);
      if(top-ground<2.2 || Math.abs(p[0]-1250)<15 && Math.abs(p[2])<24)return;
      if(crossing([p[0],ground,p[2]],s,4,9))return;
      b.beam(at,d-1.45,d+1.45,-w+.5,w-.5,-2.15,-1.37,concrete);
      for(const side of [-1,1]){
       const foot=at(d,w*side*.52,ground-top-2);
       solid(foot,1.1);
       b.bar(foot,at(d,w*side*.52,-1.92),1.02,concrete,8,1.19);
      }
     });
    }else{
     // Embed the perimeter in the ground so grade changes have no open edges.
     for(const u of [-w,w]){
      concreteWork.quad(at(0,u,floor),at(len,u,floor),at(len,u,-1.56),at(0,u,-1.56),0x625c54);
      if(!urban&&kind==='street'&&!crossing(at(len*.5,u),s,len*.5+.1)){
       concreteWork.beam(at,0,len,u-.13,u+.13,-.04,.108,0xb5ab9c);
      }
     }
    }
    const main=Math.abs(mid[2])<.1&&Math.abs(s.ax-s.bx)>.1;
    if(wide||kind==='street')every(wide?46:64,17,d=>{
     const side=Math.round((d+start-17)/(wide?46:64))%2?1:-1;
     const u=side*(w+(over?.36:1.15));
     if(!crossing(at(d,u),s,1.75,12)){
      lamp(concreteWork,at,d,u);
      if(!over)solid(at(d,u),.18);
     }
    });
    if(main){
     for(const [x,dir,icons] of [[728,1,[0,1]],[1615,1,[3]],[1532,-1,[2,1]],[2610,-1,[2]]]){
      const t=(x-s.ax)/(s.bx-s.ax);
      if(t>=0&&t<1)gantry(concreteWork,text,at,t*len,w,dir*Math.sign(s.bx-s.ax),icons);
     }
    }
    if(wide&&s.road.name==='Route 1'&&mid[0]>2850)every(1150,498,d=>{
     if(!crossing(at(d,0),s,12))gantry(concreteWork,text,at,d,w,1,[4]);
    });
   }
   if(i===Math.floor(2125/size)&&j===0)towers(concreteWork);
   if(surface.idx.length)surface.mesh(group,pavement||(pavement=asphalt()),false);
   lines.mesh(group,paint,false);concreteWork.mesh(group,structure);
   if(text.idx.length)text.mesh(group,boards||(boards=signs()),false);
   if(obstacles.length)region.props.set('road:'+i+','+j,obstacles);
   return group;
  }
  let lastX=Infinity,lastZ=Infinity;
  return function updateHighways(dt,x,z,time,c){
   if(c&&pavement){
    pavement.color.setScalar(1-.46*c.wet);pavement.roughness=.83-.62*c.wet;
    pavement.envMapIntensity=(1-.91*c.night)*(1-.38*c.cloud);
   }
   if((lastX-x)**2+(lastZ-z)**2<24*24)return;
   lastX=x;lastZ=z;
   const ix=Math.floor(x/size),iz=Math.floor(z/size);
   for(const [id,cell] of tiles){
    if(Math.abs(cell.i-ix)<=4&&Math.abs(cell.j-iz)<=4)continue;
    scene.remove(cell.group);for(const m of cell.group.children)m.geometry.dispose();tiles.delete(id);
    region.props.delete('road:'+id);
   }
   for(let i=ix-3;i<=ix+3;i++)for(let j=iz-3;j<=iz+3;j++){
    const id=i+','+j;
    if(tiles.has(id)||(x-(i+.5)*size)**2+(z-(j+.5)*size)**2>762**2)continue;
    const group=build(i,j);
    if(group.children.length)scene.add(group);
    tiles.set(id,{group,i,j});
   }
  };
 };
})();
