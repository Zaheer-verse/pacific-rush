// Pacific Rush • streets, perimeter, shore and traffic infrastructure
(() => {
  'use strict';
  window.buildCoast = function buildCoast(scene, world) {
    const T = THREE, V = T.Vector3, TAU = 2 * Math.PI;
    const { xs, zs } = world;
    let seed = 41947;
    function rand() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const pick = a => a[Math.floor(rand() * a.length)];
    const canvas = (w,h) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      return c.getContext('2d',{willReadFrequently:true});
    };
    function map(ctx, aniso = 4) {
      const t = new T.CanvasTexture(ctx.canvas);
      t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = aniso;
      return t;
    }
    // Bake both directions of travel into one road segment. Coordinates are metres.
    function paving(sidewalk, intersection) {
      const w = sidewalk ? 6 : 18, h = sidewalk ? 6 : intersection ? 18 : 86;
      const density = sidewalk ? 64 : 42, c = canvas(w*density,h*density);
      c.scale(density,density);
      const bg = sidewalk ? '#b9b1a4' : '#535258';
      c.fillStyle = bg; c.fillRect(0,0,w,h);
      function line(x,y,dx,dy,thick,color) {
        c.strokeStyle = color;
        c.lineWidth = thick;
        c.beginPath(); c.moveTo(x,y); c.lineTo(dx,dy); c.stroke();
      }
      // A noise pyramid adds broad patches over fine aggregate grain.
      for(const scale of [0.05, .24, 1, 2.8]) {
        const noise = canvas(Math.ceil(w/scale), Math.ceil(h/scale));
        const pixels = noise.createImageData(noise.canvas.width,noise.canvas.height);
        const p = pixels.data;
        for(let i=0;i<p.length;i+=4) {
          p[i] = p[i+1] = p[i+2] = rand()*255;
          p[i+3] = 255;
        }
        noise.putImageData(pixels,0,0);
        c.globalCompositeOperation = 'overlay';
        c.globalAlpha = sidewalk ? .046 : .083;
        c.drawImage(noise.canvas,0,0,w,h);
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      if (sidewalk) {
        for(let a=0; a<=6; a+=1.5) {
          line(a,0,a,h,.022,'#766e64'); line(0,a,w,a,.022,'#766e64');
          line(a+.021,0,a+.021,h,.015,'#e9dcc5'); line(0,a+.021,w,a+.021,.015,'#e9dcc5');
        }
      } else {
        // Reuse this baked surface in every block. No extra material pass
        // or random draws here, so tree locations and collisions stay fixed.
        if(intersection) {
          // Rubber at the entrances follows both wheels through the turn.
          c.save();
          for(let corner=0;corner<4;corner++){
            for(const r of [2.25,6.75])for(const offset of [-.85,.85]){
              for(const width of [1.04,.61,.31]){
                c.beginPath();c.arc(0,0,r+offset,0,Math.PI*.5);
                c.lineWidth=width;c.strokeStyle='#1716220e';c.stroke();
              }
            }
            c.translate(w,0);c.rotate(Math.PI*.5);
          }
          c.restore();
        }else{
          // Milled asphalt repairs and the tar joints around utility cuts.
          for(const [x,y,a,b] of [[1.1,18.4,2.85,4.1],[5.4,47,1.02,8.28],
            [10.35,27.12,2.24,5.08],[13.92,57.6,2.79,3.59],[11.48,75.2,2.48,1.15]]){
            c.fillStyle='#191c2a29';c.fillRect(x,y,a,b);
            c.lineWidth=.041;c.strokeStyle='#1c1b255a';c.strokeRect(x,y,a,b);
            line(x+.045,y+.037,x+a-.029,y+.037,.022,'#bdbcbc44');
          }
          for(const x of [4.32,9.01,13.34])line(x,0,x,h,.047,'#1b18252c');
          // The aggregate polishes in wheel tracks and darkens beside the gutter.
          for(const lane of [2.25,6.75,11.25,15.75]){
            for(const side of [-.85,.85]){
              const a = lane+side;
              const gradient = c.createLinearGradient(a-.83,0,a+.83,0);
              gradient.addColorStop(0,'#18162500'); gradient.addColorStop(.5,'#18162534');
              gradient.addColorStop(1,'#18162500');
              c.fillStyle=gradient; c.fillRect(a-.83,0,1.66,h);
            }
          }
          const shadow = c.createLinearGradient(0,0,18,0);
          shadow.addColorStop(0,'#0b09169a'); shadow.addColorStop(.05,'#0b091600');
          shadow.addColorStop(.95,'#0b091600'); shadow.addColorStop(1,'#0b09169a');
          c.fillStyle=shadow; c.fillRect(0,0,w,h);
          const white = '#e4dfd0', yellow = '#efb544';
          c.save();
          for(let side=0;side<2;side++) {
            line(9.145,5.5,9.145,h-5.5,.133,yellow);
            line(17.48,4,17.48,h-4,.107,white);
            line(17.85,0,17.85,h,.28,'#827f78');
            line(17.72,0,17.72,h,.036,'#211d2684');
            for(let y=.6;y<h;y+=2.52)line(17.73,y,18,y,.025,'#27232f83');
            for(const y of [19,47,70]){
              const dirt=c.createLinearGradient(17.41,0,17.91,0);
              dirt.addColorStop(0,'#51403300');dirt.addColorStop(1,'#4f38269f');
              c.fillStyle=dirt;c.fillRect(17.41,y-1.17,.59,3.3);
            }
            line(17.925,0,17.925,6.5,.135,'#bc5343');
            line(17.925,h-6.5,17.925,h,.135,'#bc5343');
            for(let y=6;y<h-6;y+=7.55) line(13.5,y,13.5,y+3.05,.118,white);
            for(let y=6;y<h-5.6;y+=3.78) {
              c.fillStyle='#56472e'; c.fillRect(8.924,y,.152,.145);
              c.fillStyle='#f9d777'; c.fillRect(8.944,y+.017,.115,.055);
            }
            // Zebra stripes, stop line and straight-ahead arrows.
            line(9,4.93,17.71,4.93,.34,white);
            for(let x=.65; x<17.8; x+=1.04) line(x,.68,x,3.58,.55,white);
            for(const lane of [2.25,6.75,11.25,15.75])for(const axle of [-.85,.85]){
              const x=lane+axle;
              const worn=c.createLinearGradient(x-.45,0,x+.45,0);
              worn.addColorStop(0,'#44434a00');worn.addColorStop(.5,'#44434a52');worn.addColorStop(1,'#44434a00');
              c.fillStyle=worn;c.fillRect(x-.45,.3,.9,4.92);
            }
            c.fillStyle=white;
            for(const lane of [11.24,15.75]){
              c.save(); c.translate(lane,10.8);
              c.beginPath(); c.moveTo(0,-2); c.lineTo(.55,-.34); c.lineTo(.115,-.65);
              c.lineTo(.115,2); c.lineTo(-.115,2); c.lineTo(-.115,-.65); c.lineTo(-.55,-.34); c.fill();
              c.restore();
            }
            for(const y of [19,47,70]) {
              c.fillStyle='#282731'; c.fillRect(17.48,y,.45,1.2);
              for(let j=0;j<10;j++) line(17.49,y+.05+j*.116,17.91,y+.05+j*.116,.043,'#656469');
            }
            c.translate(w,h); c.rotate(Math.PI);
          }
          c.restore();
          for(const [x,y] of [[3.48,33],[14.55,59]]) {
            c.strokeStyle='#292932'; c.lineWidth=.052; c.fillStyle='#3e3d40';
            c.beginPath();c.arc(x,y,.36,0,TAU);c.fill();c.stroke();
            c.beginPath();c.arc(x,y,.293,0,TAU);c.stroke();
            for(let i=-.2;i<.22;i+=.052) line(x-.175,y+i,x+.175,y+i,.016,'#888684');
          }
        }
        // Sealant repairs, cracks and chips in the paint.
        for(let i=0;i<h*.44;i++) {
          let x=rand()*w,y=rand()*h, dx=rand()-.5,dy=rand()-.5;
          for(let j=0;j<15;j++) {
            const nx = x+dx*.55+(rand()-.5)*.26, ny = y+dy*.55+(rand()-.5)*.26;
            line(x,y,nx,ny,rand()*.026+.009,'#25222d90'); x=nx;y=ny;
          }
        }
      }
      const pixels = c.getImageData(0,0,c.canvas.width,c.canvas.height), p = pixels.data;
      for(let i=0;i<p.length;i+=4){
        // Chip the road paint with the same aggregate pattern as the base.
        const grit=rand(),pit=rand();
        const paint=!sidewalk&&p[i]>148;
        const v=(grit-.5)*(sidewalk?22:paint?54:38)+(pit<.045?(paint?-102:-32):0);
        p[i]+=v; p[i+1]+=v; p[i+2]+=v;
      }
      c.putImageData(pixels,0,0);
      return new T.MeshStandardMaterial({map:map(c,8),roughness:sidewalk?.96:.79});
    }

    const colors = new Map();
    function rgb(hex) {
      if (!colors.has(hex)) colors.set(hex, new T.Color(hex).toArray());
      return colors.get(hex);
    }
    class Batch {
      constructor() { this.p=[]; this.c=[]; this.uv=[]; this.index=[]; }
      face(a,b,c,d,color=0xffffff,u0=0,v0=0,u1=1,v1=1) {
        const n = this.p.length/3, col=rgb(color);
        this.p.push(...a,...b,...c,...d);
        this.c.push(...col,...col,...col,...col);
        this.uv.push(u0,v0,u1,v0,u1,v1,u0,v1);
        this.index.push(n,n+1,n+2,n,n+2,n+3);
      }
      top(xa,za,xb,zb,y,color,rep=0) {
        this.face([xa,y,zb],[xb,y,zb],[xb,y,za],[xa,y,za],color,0,0,rep?(xb-xa)/rep:1,rep?(zb-za)/rep:1);
      }
      box(x,y,z,w,h,d,col){
        const a=x-w*.5,b=x+w*.5,c=z-d*.5,e=z+d*.5,l=y-h*.5,t=y+h*.5;
        this.top(a,c,b,e,t,col);
        this.face([a,l,e],[b,l,e],[b,t,e],[a,t,e],col);
        this.face([b,l,c],[a,l,c],[a,t,c],[b,t,c],col);
        this.face([a,l,c],[a,l,e],[a,t,e],[a,t,c],col);
        this.face([b,l,e],[b,l,c],[b,t,c],[b,t,e],col);
        this.face([a,l,c],[b,l,c],[b,l,e],[a,l,e],col);
      }
      pipe(a,b,r,s,col,n=6) {
        const dir = new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
        const side = Math.abs(dir.y)>.999 ? new V(1,0,0) : new V(dir.z,0,-dir.x).normalize();
        const front = new V().crossVectors(dir,side);
        let prev, prev2;
        for(let i=0;i<=n;i++) {
          const ca=Math.cos(i/n*TAU), sa=Math.sin(i/n*TAU);
          const dx=ca*side.x+sa*front.x,dy=ca*side.y+sa*front.y,dz=ca*side.z+sa*front.z;
          const p=[a[0]+dx*r,a[1]+dy*r,a[2]+dz*r], q=[b[0]+dx*s,b[1]+dy*s,b[2]+dz*s];
          if (i) this.face(prev,p,q,prev2,col);
          prev=p; prev2=q;
        }
      }
      geometry(uv=false,colors=true) {
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
        if(colors)g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
        if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
        g.setIndex(this.index);
        g.computeVertexNormals(); g.computeBoundingSphere();
        this.p=this.c=this.uv=this.index=null;
        return g;
      }
      mesh(mat,shadow=false){
        const obj=new T.Mesh(this.geometry(!!mat.map,mat.vertexColors),mat);
        obj.castShadow=shadow; obj.receiveShadow=true;
        scene.add(obj); return obj;
      }
    }
    const plain = new T.MeshLambertMaterial({vertexColors:true});
    const allChunks = [];
    function chunks() {
      const bins = new Map();
      return {
        at(x,z){
          const key=Math.round(x/208)*100 + Math.round(z/208);
          if(!bins.has(key)) bins.set(key,new Batch());
          return bins.get(key);
        },
        finish(mat=plain, shadow=true) {
          for (const b of bins.values()) allChunks.push(b.mesh(mat,shadow));
          bins.clear();
        }
      };
    }
    const road = new Batch(), crossing = new Batch(), walk = new Batch(), edges = new Batch();
    const hard = chunks(), signs = new Batch();
    for(const x of xs) for(const z of zs) {
      crossing.top(x-9,z-9,x+9,z+9,0);
      if(z<624) road.top(x-9,z+9,x+9,z+95,0);
      if(x<624) road.face([x+9,0,z-9],[x+9,0,z+9],[x+95,0,z+9],[x+95,0,z-9]);
    }
    // Raised concrete islands. At the road ends the walk continues behind the rail.
    for(const x of [-104,...xs]) for(const z of [-728,...zs]) {
      const a=x<0?-15:x+9, b=x===624?720:x+95, c=z<-624?-730:z+9, d=z===624?730:z+95;
      walk.top(a,c,b,d,.12,0xffffff,6);
      edges.face([a,-.2,d],[b,-.2,d],[b,.12,d],[a,.12,d],0x968e88);
      edges.face([b,-.2,c],[a,-.2,c],[a,.12,c],[b,.12,c],0x968e88);
      edges.face([a,-.2,c],[a,-.2,d],[a,.12,d],[a,.12,c],0x968e88);
      edges.face([b,-.2,d],[b,-.2,c],[b,.12,c],[b,.12,d],0x968e88);
    }
    for(const z of zs){
      walk.top(-15,z-9,-9,z+9,.12,0xffffff,6);
      if(z!==0)walk.top(633,z-9,720,z+9,.12,0xffffff,6);
      for(const x of [-9,633]) if(z!==0||x!==633)edges.box(x,.05,z,.03,.14,18,0xa19891);
    }
    for(const x of xs){
      walk.top(x-9,-910,x+9,-633,.12,0xffffff,6);
      walk.top(x-9,633,x+9,910,.12,0xffffff,6);
      for(const z of [-633,633]) edges.box(x,.05,z,18,.14,.03,0xa19891);
    }
    const streetMat=paving(false,false),crossMat=paving(false,true);
    world.lamps=[];
    const sidewalkMat=paving(true,false);
    // Shade pavement after opaque traffic and buildings for early depth rejection.
    road.mesh(streetMat).renderOrder=2;crossing.mesh(crossMat).renderOrder=2;
    walk.mesh(sidewalkMat).renderOrder=2;edges.mesh(plain);
    world.paving={road:streetMat,junction:crossMat,sidewalk:sidewalkMat};

    // Palm bark and a cutout for the individual arched leaves share one material.
    const atlas = canvas(512,1024);
    atlas.fillStyle='#98806a'; atlas.fillRect(322,0,190,1024);
    for(let i=0;i<72;i++) {
      const y=i*14.5;
      for(let j=0;j<12;j++) {
        atlas.fillStyle=pick(['#b69578','#96745b','#806047','#725543','#a5886d']);
        atlas.fillRect(322+j*16,y+rand()*6,16,8+rand()*7);
      }
      atlas.fillStyle='#4b332b9c'; atlas.fillRect(322,y+rand()*3,190,3);
      atlas.fillStyle='#dcc6a7c2'; atlas.fillRect(322,y+3+rand()*2,190,1.8);
    }
    for(let i=0;i<4500;i++){
      atlas.fillStyle=rand()>.5?'#44291738':'#d6b39455';
      atlas.fillRect(322+rand()*190,rand()*1024,1+rand()*4,1+rand()*5);
    }
    const frondColors = ['#42723d','#577b32','#7a9638','#55722c','#89a23e','#71903c','#41652c'];
    for(const sign of [-1,1]){
      for(let i=0;i<106;i++) {
        const t=i/106,y=1021-t*930, reach=Math.pow(Math.sin(Math.PI*(.04+t*.96)),.62);
        const x=158+sign*(95+rand()*57)*reach;
        const endY=y-58-rand()*63;
        atlas.fillStyle=pick(frondColors);
        atlas.beginPath();atlas.moveTo(158,y);
        atlas.quadraticCurveTo(x,y-50,x,endY);
        atlas.quadraticCurveTo(x-sign*12,y-61,158,y-6-rand()*15);
        atlas.fill();
      }
    }
    atlas.fillStyle='#b5ab55';
    atlas.beginPath();atlas.moveTo(150,1024);atlas.lineTo(158,1);atlas.lineTo(164,1024);atlas.fill();
    const palmMat = new T.MeshLambertMaterial({map:map(atlas,2),side:T.DoubleSide,vertexColors:true,alphaTest:.36});
    world.palmMaterial=palmMat;
    function palmGeometry(far=false) {
      const b = new Batch();
      const ring=(t,a)=>{
        const r=.157 + Math.pow(1-t,4)*.136 + .015*Math.sin(t*21);
        return [.62*Math.sin(t*2.44)+Math.cos(a)*r, .1+t*9.25, .47*t*t+Math.sin(a)*r];
      };
      const sides=far?4:8, levels=far?3:8;
      // Index adjacent segments together for continuous shading within
      // each leaf, without joining different fronds or crossing UV seams.
      function strip(n,left,right,color,u0,u1){
        const col=rgb(color);
        for(let j=0;j<=n;j++){
          const t=j/n,k=b.p.length/3;
          b.p.push(...left(t),...right(t));b.c.push(...col,...col);
          b.uv.push(u0,t,u1,t);
          if(j)b.index.push(k-2,k-1,k+1,k-2,k+1,k);
        }
      }
      for(let s=0;s<sides;s++){
        const a=s*TAU/sides,aa=a+TAU/sides;
        strip(levels,t=>ring(t,aa),t=>ring(t,a),0xffffff,.65,.98);
      }
      for(let i=0;i<23;i++) {
        const phi = i*2.39996,cos=Math.cos(phi),sin=Math.sin(phi);
        const out = i<5 ? .87+rand()*1.15 : i<16 ? 3.0+rand()*.73 : 1.4+rand()*1.26;
        const up = i<5 ? 2.7+rand()*.72 : i<16 ? .25+rand() : -2.24+rand()*.84;
        const curl=.37+rand();
        const width=.39+rand()*.32;
        const shade = i<5?0xfff69f:i<17?pick([0xf3f0c6,0xc2d19c,0xfafaf0,0xc6daab]):pick([0xb4aa79,0xd2b778,0xba9656]);
        function p(t,k) {
          const r=out*t;
          return [.42+r*cos-sin*width*k,9.24+up*t+curl*4*t*(1-t)+k*.2*Math.cos(phi),.47+r*sin+cos*k*width];
        }
        if(far && i%2) continue;
        strip(far?2:6,t=>p(t,-1),t=>p(t,1),shade,0,.617);
      }
      return b.geometry(true);
    }
    // Compact the active instance buffers only when crossing a small distance.
    // Distant palm crowns retain their silhouette without the cost of close foliage.
    const refreshInstances=[];
    function upload(attr,count){
      if(!count)return;
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,count*attr.itemSize);
      attr.needsUpdate=true;
    }
    function instances(geometry,material,distance,lowGeometry=null) {
      const transforms=[];
      return {
        put(x,y,z,rotation=0,scale=1,height=scale) {
          const m = new T.Matrix4().makeRotationY(rotation);
          m.scale(new V(scale,height,scale)).setPosition(x,y,z);
          transforms.push(m);
        },
        finish() {
          function pool(geo,shadow) {
            const o=new T.InstancedMesh(geo,material,transforms.length);
            o.count=0; o.castShadow=o.receiveShadow=shadow;
            o.frustumCulled=false;
            o.instanceMatrix.setUsage(T.DynamicDrawUsage);
            scene.add(o);
            return o;
          }
          const near=pool(geometry,true), far=lowGeometry&&pool(lowGeometry,false);
          refreshInstances.push((x,z)=>{
            near.count=0;
            if(far)far.count=0;
            for(const m of transforms) {
              const d=(m.elements[12]-x)**2+(m.elements[14]-z)**2;
              if(d>distance**2)continue;
              const pool=far&&d>110**2?far:near;
              pool.setMatrixAt(pool.count++,m);
            }
            upload(near.instanceMatrix,near.count);
            if(far)upload(far.instanceMatrix,far.count);
          });
        }
      };
    }
    const palmSeed=seed,nearPalm=palmGeometry();
    seed=palmSeed;
    const distantPalm=palmGeometry(true);
    const palms = instances(nearPalm,palmMat,445,distantPalm);
    function palm(x,z,sand=false) {
      const size=.8+rand()*.31;
      // Leave the vertical hotel marquee visible under the boulevard canopy.
      const rise=x===10 && Math.abs(z-49)<2?1.1:1;
      palms.put(x,sand?-.19:.08,z,rand()*TAU,size,size*rise*(.82+rand()*.49));
      if(sand) return;
      world.pole(x,z,.28);
      const b=hard.at(x,z);
      b.top(x-.62,z-.62,x+.62,z+.62,.132,0x514435);
      for(let i=0;i<14;i++) {
        const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),h=.26+rand()*.49;
        b.face([x+.14*dx-.065*dz,.133,z+.14*dz+.065*dx],[x+.14*dx+.065*dz,.133,z+.14*dz-.065*dx],
          [x+.57*dx,h,z+.57*dz],[x+.57*dx-.009*dz,h,z+.57*dz+.009*dx],pick([0x73904b,0x658148,0x385933]));
      }
    }
    const postMat = 0x55515a, post = new Batch();
    post.pipe([0,.1,0],[0,.92,0],.195,.15,0x44434b);
    post.pipe([0,.9,0],[0,7.4,0],.103,.068,postMat,8);
    post.pipe([0,7.4,0],[.51,7.92,0],.07,.07,postMat);
    post.pipe([.51,7.92,0],[1.02,8.14,0],.07,.07,postMat);
    post.pipe([1.02,8.14,0],[2.32,8.14,0],.07,.07,postMat);
    post.box(2.7,8.14,0,1.08,.14,.45,0x343339);
    post.box(2.7,8.045,0,.94,.065,.36,0xffebb0);
    const thinPost=new Batch();
    thinPost.pipe([0,.1,0],[0,7.46,0],.115,.078,postMat,4);
    thinPost.pipe([0,7.46,0],[.85,8.13,0],.078,.078,postMat,4);
    thinPost.box(1.96,8.13,0,2.24,.15,.23,postMat);
    const lamps=instances(post.geometry(),plain,320,thinPost.geometry());
    function streetFurniture(x,z,vertical) {
      for(const side of [-1,1]){
        const point=t=>vertical?[x+side*10,z+t]:[x+t,z+side*10];
        for(const t of (vertical&&x===0?[17,33,49,65,81,91]:vertical?[21,48,82]:[20,78])) {
          if (vertical&&x===0 || rand()<.55) palm(...point(t+rand()*1.5-1));
        }
        for(const t of (side===1?[26,71]:[38,87])){
          const [a,b]=point(t);
          world.lamps.push([vertical?a-side*2.7:a,vertical?b:b-side*2.7]);
          lamps.put(a,.08,b,vertical?(side===1?Math.PI:0):side*Math.PI/2);
          world.pole(a,b,.16);
        }
      }
    }
    for(const x of xs) for(const z of zs) {
      if(z<624) streetFurniture(x,z,true);
      if(x<624) streetFurniture(x,z,false);
    }

    const labels=canvas(512,2048);
    const roads=[...(world.streetX||xs.map(()=>'Pacific Ave')),...(world.streetZ||zs.map(()=>'Sunset Blvd'))];
    labels.fillStyle='#085d54'; labels.fillRect(0,0,512,2048);
    labels.textAlign='center'; labels.textBaseline='middle';
    labels.font='bold 57px Arial, sans-serif'; labels.strokeStyle='#d2e7df'; labels.fillStyle='#fff'; labels.lineWidth=4;
    roads.forEach((name,i) => {
      labels.strokeRect(5,i*100+5,502,90);
      labels.fillText(name,256,i*100+53,470);
    });
    const signals=[];
    const casing = new Batch();
    // Traffic entering from local +Z sees this gantry across the intersection.
    casing.pipe([10,.12,-10],[10,7.18,-10],.15,.087,0x45454a,8);
    casing.pipe([10,.12,-10],[10,.93,-10],.224,.19,0x32333b);
    casing.pipe([10,6.66,-10],[2.23,6.66,-10],.114,.077,0x56515a);
    casing.pipe([10,7.1,-10],[5.02,6.66,-10],.028,.028,postMat,4);
    casing.box(6.99,6.59,-9.91,3.18,.64,.084,0x384348);
    for(const x of [2.46,4.62]) {
      casing.box(x,6.44,-9.88,.59,1.32,.26,0xdda737);
      casing.box(x,6.44,-9.73,.474,1.21,.115,0x26262b);
      for(let i=0;i<3;i++) casing.box(x,6.99-i*.39,-9.56,.4,.033,.29,0x222124);
    }
    const distantCasing = new Batch();
    distantCasing.pipe([10,.12,-10],[10,7.18,-10],.15,.087,0x45454a,4);
    distantCasing.pipe([10,6.66,-10],[2.23,6.66,-10],.114,.077,0x56515a,4);
    distantCasing.box(6.99,6.59,-9.91,3.18,.64,.084,0x384348);
    for(const x of [2.46,4.62]) distantCasing.box(x,6.44,-9.88,.59,1.32,.26,0x26262b);
    const gantries = instances(casing.geometry(),plain,410,distantCasing.geometry());
    function signal(ix,iz,dx,dz) {
      const x=xs[ix],z=zs[iz];
      const point=(a,y,b)=>[x+dz*a+dx*b,y,z-dx*a+dz*b];
      const pole=point(10,0,-10);
      gantries.put(x,0,z,Math.atan2(dx,dz));
      world.pole(pole[0],pole[2],.19);
      const row = dx?ix:xs.length+iz;
      signs.face(point(5.41,6.28,-9.864),point(8.57,6.28,-9.864),point(8.57,6.9,-9.864),point(5.41,6.9,-9.864),
        0xffffff,0,1-(row*100+99)/2048,1,1-(row*100+1)/2048);
      signals.push({x,z,ix,iz,axis:dx?'x':'z',point,angle:Math.atan2(dx,dz)});
    }
    xs.forEach((x,ix)=>zs.forEach((z,iz)=>{
      if(ix>0) signal(ix,iz,-1,0);
      if(ix<xs.length-1) signal(ix,iz,1,0);
      if(iz>0) signal(ix,iz,0,-1);
      if(iz<zs.length-1) signal(ix,iz,0,1);
    }));
    signs.mesh(new T.MeshBasicMaterial({map:map(labels,4)}));
    gantries.finish(); lamps.finish();
    const lenses=new T.InstancedMesh(new T.CircleGeometry(.157,8),
      new T.MeshBasicMaterial({toneMapped:false}),signals.length*6);
    lenses.frustumCulled=false;
    const activeSignals=[];
    for(const s of signals){
      s.bulbs=[];
      for(const x of [2.46,4.62]) for(let j=0;j<3;j++) {
        const m=new T.Matrix4().makeRotationY(s.angle);
        m.setPosition(...s.point(x,6.83-j*.39,-9.655));
        s.bulbs.push(m);
      }
    }
    refreshInstances.push((x,z)=>{
      activeSignals.length=0;
      lenses.count=0;
      for(const s of signals) {
        if((s.x-x)**2+(s.z-z)**2>147**2)continue;
        s.state=null;
        activeSignals.push(s);
        for(const bulb of s.bulbs) lenses.setMatrixAt(lenses.count++,bulb);
      }
      upload(lenses.instanceMatrix,lenses.count);
    });
    const red = new T.Color(0xff3132), off=new T.Color(0x231e24), green=new T.Color(0x38ff9d), amber=new T.Color(0xffaf12);
    function switchLights(time) {
      let i=0, dirty=false;
      for(const s of activeSignals) {
        const state = !world.green(s.ix,s.iz,s.axis,time) ? 0 : world.green(s.ix,s.iz,s.axis,time+1.5) ? 2 : 1;
        if(s.state===state) {i+=6;continue;}
        s.state=state;dirty=true;
        for(let lamp=0;lamp<2;lamp++){
          lenses.setColorAt(i++,state===0?red:off);
          lenses.setColorAt(i++,state===1?amber:off);
          lenses.setColorAt(i++,state===2?green:off);
        }
      }
      if(dirty)upload(lenses.instanceColor,lenses.count);
    }
    scene.add(lenses);

    // Low west promenade wall, planter benches and perimeter fencing.
    const deck = 0xb28b67, cream = 0xeadbbf, iron = 0x394048;
    for(let i=-648;i<648;i+=24) {
      const b = hard.at(-12,i);
      b.box(-12.9,.32,i+12,.4,.45,24,0xc9b8a1);
      b.box(-12.9,.57,i+12,.54,.09,24,0xf0dec4);
      b.box(-12.9,.96,i+12,.075,.075,24,iron);
      for(let j=0;j<24;j+=3) b.box(-12.9,.72,i+j,.085,.52,.085,iron);
      if ((i+48)%72===0) {
        b.box(-12.37,.55,i,.54,.11,2.5,deck);
        b.box(-12.66,.82,i,.08,.39,2.5,deck);
        for(const side of [-1,1]) b.box(-12.37,.32,i+side,.44,.42,.11,iron);
      }
      const rail=hard.at(636,i),span=i===-24||i===0?15:24;
      const at=i===0?16.5:i+span/2;
      rail.box(636.55,.55,at,.31,.87,span,0xad9d90);
      rail.box(636.55,1.08,at,.42,.14,span,0xd7c5ad);
    }
    for (const sign of [-1,1]) for(let i=-16;i<640;i+=16) {
      const b=hard.at(i,sign*636);
      b.box(i+8,.55,sign*636.55,16,.87,.31,0xad9d90);
      b.box(i+8,1.08,sign*636.55,16,.14,.42,0xd7c5ad);
    }
    // Sand slopes down into the water, with a strip of damp sand at the waterline.
    const sand = new Batch();
    sand.face([-44,-.87,920],[-14.99,-.1,920],[-14.99,-.1,-920],[-44,-.87,-920],0xebcd9f,0,0,3,180);
    sand.face([-54,-1.36,920],[-44,-.87,920],[-44,-.87,-920],[-54,-1.36,-920],0xc59e73,0,0,1,180);
    sand.face([-15,.119,920],[-15,-.11,920],[-15,-.11,-920],[-15,.119,-920],0x9c7f62);
    const grain=canvas(256,256);
    grain.fillStyle='#eee6dc'; grain.fillRect(0,0,256,256);
    for(let i=0;i<14000;i++) {
      grain.fillStyle=rand()<.5?'#60493320':'#ffffffa8';
      grain.fillRect(rand()*256,rand()*256,rand()*3,1);
    }
    sand.mesh(new T.MeshLambertMaterial({map:map(grain),vertexColors:true,side:T.DoubleSide}));

    // Animated ocean normals and a bright band of reflected sunlight out to the horizon.
    const sea = new T.ShaderMaterial({
      uniforms: {
        clock: {value: 0},light:{value:1},sun:{value:new T.Vector3(-.395,.163,-.905)},
        haze: {value: scene.fog ? scene.fog.color : new T.Color(0xf8c6a0)}
      },
      vertexShader: `
        varying vec3 vPosition;
        void main() {
          vPosition=(modelMatrix * vec4(position,1.)).xyz;
          gl_Position=projectionMatrix * viewMatrix * vec4(vPosition,1.);
        }`,
      fragmentShader: `
        uniform float clock,light;
        uniform vec3 sun;
        uniform vec3 haze;
        varying vec3 vPosition;
        float hash(vec2 p) {
          vec3 p3=fract(p.xyx * .1031);
          p3+=dot(p3, p3.yzx+33.33);
          return fract((p3.x+p3.y)*p3.z);
        }
        float noise(vec2 p) {
          vec2 i=floor(p),uv=fract(p);
          uv=uv*uv*(3.-2.*uv);
          return mix(mix(hash(i),hash(i+vec2(1.,0.)),uv.x),
            mix(hash(i+vec2(0.,1.)), hash(i+1.),uv.x),uv.y);
        }
        void main() {
          vec2 p=vPosition.xz;
          float d=length(vPosition-cameraPosition);
          float coast=-49.-p.x;
          float t=clock;
          float a=noise(p*vec2(1.9,.45)-t*.43);
          float b=noise(p*vec2(3.3,1.19)+vec2(t*.74,0.));
          float line=coast+a*.52+noise(p*.37)*1.42;
          float crest=pow(abs(sin(.44*line+t*.76)),18.);
          vec3 N=normalize(vec3((a-.5)*.11,1.,(b-.5)*.18));
          vec3 V=normalize(cameraPosition-vPosition);
          vec3 S=sun;
          vec3 R=reflect(-V,N);
          float shine=pow(max(0.,dot(R,S)),39.);
          float fresnel=pow(1.-clamp(dot(N,V),0.,1.),4.);
          vec3 water=mix(vec3(.046,.45,.44),vec3(.011,.124,.18),smoothstep(3.,74.,coast));
          water=mix(water,vec3(.46,.64,.78),fresnel*.76);
          water+=vec3(1.,.57,.24)*shine*(.6+b*4.);
          water=mix(water,vec3(.98,.98,.85),crest*(.4+a)*(1.-smoothstep(0.,22.,coast)));
          water*=light;
          water=mix(water,haze,smoothstep(50.,460.,d)*.88);
          gl_FragColor=vec4(water,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const ocean=new T.Mesh(new T.PlaneGeometry(1800,3800),sea);
    ocean.rotation.x=-Math.PI/2;
    ocean.position.set(-940,-1.12,0);scene.add(ocean);

    const parasolColors=[0xe96836,0x23a9ad,0xf3bd34,0xdb4455,0x3594bd];
    for(let i=-704;i<704;i+=12) {
      const z=i+rand()*10;
      if(Math.abs(z+104)<18) continue;
      if(rand()<.45) palm(-18-rand()*6,z,true);
      const x=-30-rand()*10, b=hard.at(x,z);
      const col=pick(parasolColors);
      // Alternating fabric gores over a wooden support and matching beach mat.
      b.pipe([x,-.84,z],[x,1.96,z],.035,.031,0x945630,4);
      for(let j=0;j<12;j++) {
        const a=TAU*j/12,d=TAU*(j+1)/12;
        const pp=(ang,r,y)=>[x+Math.cos(ang)*r,y,z+Math.sin(ang)*r];
        const left=pp(a,1.54,1.29), right=pp(d,1.54,1.29);
        const fabric=j%2===0?cream:col;
        b.face(left,pp(a,.02,1.97),pp(d,.02,1.97),right,fabric);
        b.face(right,pp(d,.02,1.97),pp(a,.02,1.97),left,fabric);
        b.face(left,right,pp(d,1.54,1.16),pp(a,1.54,1.16),fabric);
      }
      const sandHeight= -.1-(Math.abs(x)-15)*.77/29;
      b.box(x,sandHeight+.019,z+1.3,2.12,.066,.85,col);
    }
    for(const z of [-555,-355,-190,7,196,373,562]) {
      const b=hard.at(-26,z),x=-26;
      const c=pick([0x39aba9,0x86c8da,0xeb9759]);
      for(const dx of [-1.35,1.35]) for(const dz of [-1.5,1.5]) {
        b.box(x+dx,.67,z+dz,.21,2.64,.21,deck);
      }
      b.box(x,1.95,z,5.28,.36,4.37,deck);
      b.box(x,2.77,z,3.1,1.3,3.45,c);
      b.box(x,3.88,z,3.04,.98,3.39,0x305665);
      for(const dx of [-1.5,0,1.5]) for(const dz of [-1.7,0,1.7]) b.box(x+dx,3.92,z+dz,.13,1,.13,cream);
      b.box(x,4.48,z,3.99,.22,4.17,cream);
      b.box(x,4.69,z,3.62,.22,3.84,c);
      b.box(x,5.64,z,.06,1.7,.06,iron);
      b.box(x,6.19,z+.51,.04,.53,1.03,0xef4534);
      for(let j=0;j<10;j++) b.box(x+2.52+j*.31,1.93-j*.25,z,.34,.09,1.1,deck);
    }
    // Moorings and sailboats.
    for(let i=0;i<27;i++){
      const x=-110-128*rand(),z=rand()*1460-730,b=hard.at(x,z);
      const h=8+rand()*7;
      b.box(x,-.4,z,3.27,1.47,9.34,cream);
      b.box(x,.75,z,2.89,.92,4.3,0x67787d);
      b.pipe([x,-.45,z],[x,h,z],.087,.058,iron,4);
      for(const sign of [-1,1]) {
        const side=[x+.35,1.65,z+sign*4.94],tip=[x,h-.5,z],foot=[x,1.64,z];
        b.face(foot,side,tip,tip,0xf8f0da);
        b.face(foot,tip,tip,side,0xffebcb);
      }
    }
    palms.finish();

    // The Ocean Street pier. The cabins hang vertically while the wheel turns.
    const pier=hard.at(-65,-104);
    pier.box(-54,.23,-104,78,.47,14,deck);
    pier.box(-65,.23,-104,48,.48,34,deck);
    for(let i=-91;i<-15;i+=6) for(const sign of [-1,1]) {
      const j=(i>-89&&i<-41?16.75:6.77)*sign-104;
      pier.box(i,-.7,j,.39,3.96,.39,0x6f4936);
      pier.box(i+2.92,1.11,j,6.09,.097,.12,iron);
    }
    for(const [x,z] of [[-82,-97],[-54,-112],[-31,-108]]) {
      pier.box(x,1.93,z,5.9,2.92,4.8,pick(parasolColors));
      pier.box(x,2.34,z,5.97,1.4,4.87,0x253944);
      pier.box(x,3.52,z,6.45,.35,5.23,cream);
    }
    const axis=new T.Group();
    axis.position.set(-65,21.46,-104); axis.rotation.y=.42;scene.add(axis);
    const struts = new Batch(), wheel = new Batch(), cabins=new Batch();
    const radius=17.9, count=22;
    for(const sign of [-1,1]) {
      for(const s of [-1,1]) struts.pipe([s*9.4,-21,sign*4.2],[0,0,sign*2.2],.55,.38,cream,8);
      struts.pipe([0,0,sign*2.31],[0,0,sign*2.86],1.84,.22,0x1c7c83,16);
      for(let i=0;i<count;i++){
        const angle=i*TAU/count, next=(i+1)*TAU/count;
        const corner=(a,r)=>[r*Math.cos(a),r*Math.sin(a),sign*1.17];
        const p=corner(angle,radius),q=corner(next,radius);
        const inner=corner(angle,radius*.85),inner2=corner(next,radius*.85);
        wheel.pipe(p,q,.185,.185,0xf9bc78);
        wheel.pipe(inner,inner2,.117,.117,cream);
        wheel.pipe(p,inner2,.094,.094,cream);
        wheel.pipe(q,inner,.094,.094,cream);
        wheel.pipe(p,[0,0,sign*1.31],.065,.065,cream,4);
        if(sign===1) wheel.pipe(p,[p[0],p[1],-1.17],.147,.147,iron);
      }
    }
    cabins.box(0,-1.64,0,2.02,.85,2.14,0xd44636);
    cabins.box(0,-.9,0,1.96,.87,2.06,0x31545b);
    cabins.box(0,-.38,0,2.26,.22,2.19,0xeb9a52);
    cabins.pipe([0,-.5,0],[0,0,0],.09,.081,iron);
    const base=new T.Mesh(struts.geometry(),plain), rim=new T.Mesh(wheel.geometry(),plain);
    const cars=new T.InstancedMesh(cabins.geometry(),plain,count);
    axis.add(base,rim,cars);
    const bulbs=[],bulbColors=[];
    for(let j=0;j<176;j++){
      const a=j*TAU/176;
      for(const r of [15.29,17.91]){
        bulbs.push(r*Math.cos(a),r*Math.sin(a),1.38);
        bulbColors.push(...new T.Color(r>17?(j%4===0?0xfff4b3:0xff7c59):0x76e9ff).toArray());
      }
    }
    const dots=new T.BufferGeometry();
    dots.setAttribute('position',new T.Float32BufferAttribute(bulbs,3));
    dots.setAttribute('color',new T.Float32BufferAttribute(bulbColors,3));
    const carnival=new T.Points(dots,new T.PointsMaterial({vertexColors:true,size:.72,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0}));
    rim.add(carnival);
    base.castShadow=rim.castShadow=cars.castShadow=true;
    const cabinMatrix=new T.Matrix4();
    function spin(time) {
      rim.rotation.z=time*.046;
      for(let i=0;i<count;i++){
        const a=i*TAU/count+rim.rotation.z;
        cars.setMatrixAt(i,cabinMatrix.makeTranslation(Math.cos(a)*radius,Math.sin(a)*radius,0));
      }
      cars.instanceMatrix.needsUpdate=true;
    }
    spin(0);cars.computeBoundingSphere(); cars.boundingSphere.radius+=1;
    hard.finish();
    let oldTime=-1,lastX=Infinity,lastZ=Infinity,elapsed=0;
    function updateCoast(dt,x,z,time,c) {
      if(c){
        carnival.material.opacity=c.night*.97;carnival.visible=c.night>.04;
        sea.uniforms.light.value=(1-.96*c.night)*(1-.58*c.cloud);
        if(c.sun)sea.uniforms.sun.value.copy(c.sun);
        for(const m of [streetMat,crossMat]){
          m.color.setScalar(1-.46*c.wet);
          m.roughness=.79-.58*c.wet;
          m.envMapIntensity=(1-.91*c.night)*(1-.38*c.cloud);
        }
      }
      elapsed=time??elapsed+dt;
      time=elapsed;
      sea.uniforms.clock.value=time;
      if ((x-lastX)**2+(z-lastZ)**2>6**2) {
        lastX=x;lastZ=z;
        for(const refresh of refreshInstances) refresh(x,z);
        oldTime=-1;
        for(const o of allChunks) {
          const bound=o.boundingSphere||o.geometry.boundingSphere;
          const dist=(bound.center.x-x)**2+(bound.center.z-z)**2;
          o.visible=dist < (bound.radius+365)**2;
        }
        axis.visible=(x+65)**2+(z+104)**2 < 465**2;
      }
      if(Math.abs(time-oldTime)>.05) {
        switchLights(time);
        oldTime=time;
      }
      if (axis.visible) spin(time);
    }
    updateCoast(0,2.25,65,0);
    return updateCoast;
  };
})();
