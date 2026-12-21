/* Pacific Rush · static city geometry, in metres. One material, two batches per block. */
(() => {
  'use strict';
  const size = 2048;
  const midnight = 0x21333c, white = 0xfff9e9, sand = 0xddc6ad;
  const storeNames = [
    'SOLANA   HOTEL', 'SALT   &   LIME', 'Laguna', 'WAVE  SURF',
    'VISTA   FITNESS', 'KAI   SUSHI', 'C O V E', 'Studio 42',
    'PALMA MARKET', 'VINYL', 'Pasta   Mia', 'SUNSET   DINER',
    'BAKERY', 'PACIFIC   MOTORS', 'LAGUNA   COFFEE', 'NORTH   BANK'
  ];
  const bladeNames = ['HOTEL','MOTEL','SURF','PARK','CLUB'];
  const signColors = ['#1c4c57','#73232b','#146468','#302f44','#32243b'];
  const neons = ['#ff7659','#ffb052','#8ffff1','#fff6bf','#ff80a1'];
  const tile = (n,x=0,y=0,w=512,h=512) => [512*(n%4)+x,512*Math.floor(n/4)+y,w,h];
  const solid = tile(15,0,0,64,64), lamp = tile(15,64,0,64,64);
  const mural = tile(15,0,80,512,408), shutter = tile(15,144,2,96,64);
  const leaves = tile(15,264,2,116,72), bark = tile(15,467,2,39,72);
  const sprig = tile(15,387,2,75,72);
  const unit = 1/size;
  const matWhite = 0xffffff;
  // Avenue, block centre, name, showroom texture and trim. Each named venue
  // occupies one specific panel, with its own real doorway and curb space.
  const venues=[
    [0,-26,'showroom','Pacific Motors',13,0x74eaff],
    [0,26,'hotel','Solana Hotel',0,0xd7ad67],
    [0,78,'cafe','Laguna Coffee',14,0x287969],
    [104,-78,'diner','Salt & Lime',1,0xc4523f],
    [208,182,'market','Palma Market',8,0x487646],
    [416,338,'gym','Vista Fitness',4,0x308499]
  ];
  const incidentalShops=[2,3,5,6,7,9,10,11,12,15];

  // Windows use a half-alpha mask for moving sky reflections. Lower values
  // indicate lit surfaces. The finished material itself is entirely opaque.
  function atlas(rnd,pick) {
    const map = document.createElement('canvas');
    map.width = map.height = size;
    const g=map.getContext('2d');
    const fill=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
    const mask=(x,y,w,h,alpha=.5)=>{
      g.globalCompositeOperation='destination-out';
      fill(x,y,w,h,'rgba(0,0,0,'+alpha+')');
      g.globalCompositeOperation='source-over';
    };
    function gradient(x,y,w,h,top,btm) {
      const grad=g.createLinearGradient(0,y,0,y+h);
      grad.addColorStop(0,top); grad.addColorStop(1,btm);
      fill(x,y,w,h,grad);
    }
    function text(str,x,y,font,width,col,neon=false) {
      g.shadowBlur=neon?12:0; g.shadowColor=col;
      g.font=font; g.textAlign='center'; g.textBaseline='middle';
      g.fillStyle=col; g.fillText(str,x,y,width);
      g.shadowBlur=0;
    }
    function start(n) {
      const [x,y]=tile(n);
      g.setTransform(1,0,0,1,x,y);
    }
    fill(0,0,size,size,'#fff');
    const styles=[
      // wall, frame, sky, shadow, horizontal inset, vertical inset, glass panes
      ['#687780','#334852','#7a9daa','#244154',1,2,3],
      ['#446068','#244652','#508492','#173946',2,6,3],
      ['#f5eddd','#d7cabb','#658287','#253942',6,7,3],
      ['#e2dccf','#f6eddb','#699199','#324855',9,12,2],
      ['#beb7a8','#514e47','#768485','#313438',11,5,3],
      ['#e6efe7','#63848a','#6d9ca4','#21414b',3,10,3],
      ['#dac4a7','#58493e','#66707a','#242b33',15,11,2],
      ['#9c5a48','#392d33','#625656','#251c29',7,10,3]
    ];
    for(let s=0;s<8;s++) {
      start(s);
      const [wall,frame,lit,dark,a,b,panes]=styles[s];
      fill(0,0,512,512,wall);
      for(let i=0;i<8;i++) for(let j=0;j<8;j++) {
        const x=i*64+a,y=j*64+b,w=64-2*a,h=64-2*b;
        gradient(i*64,j*64,64,5,'#0004','#0000');
        fill(i*64,j*64,64,1,'#ffffff40');
        fill(i*64,j*64,1,64,'#0002');
        fill(x-3,y-2,w+6,h+6,frame);
        fill(x-3,y+h+2,w+6,1,'#fff8');
        const on = rnd() < (s<2?.073:.14);
        gradient(x,y,w,h, on?'#f6d597':lit,on?'#a05f35':dark);
        fill(x,y,w,h,'rgba(31,27,31,'+rnd()*.45+')');
        if(rnd()<.34) { // blinds
          const dh=Math.round(rnd()*h*.72+2);
          fill(x,y,w,dh,on?'#75544266':'#c1b2a144');
          for(let k=1;k<dh;k+=2)fill(x,y+k,w,1,'#16132022');
        }
        if(s>=2 && rnd()>.4) {
          const edge=rnd()*w*.32;
          fill(x,y,edge,h,'#efe5d54d'); fill(x+w-edge,y,edge,h,'#efe5d54d');
          for(let k=1;k<edge;k+=3) fill(x+k,y,1,h,'#343a4822');
        }
        if(on) {
          fill(x+w*.37,y+h*.32,w*.26,3,'#fffbe4');
          fill(x+w*.49,y,1,h*.32,'#58493e88');
        }
        gradient(x,y,w,6,'#0c121a88','#080b1000');
        for(let k=1;k<panes;k++)fill(x+Math.floor(w*k/panes),y,1.5,h,frame);
        if(s<2||s>5)fill(x,y+Math.floor(h*.27),w,1,frame);
        mask(x,y,w,h,on?.85:.52);
      }
      for(let i=0;i<8000;i++) fill(rnd()*512,rnd()*512,1,1,rnd()<.5?'#fff1':'#0001');
    }
    for (let s=0;s<storeNames.length;s++) {
      const venue=venues.find(v=>v[4]===s);
      const col=({8:'#254932',4:'#112b36',14:'#165143',13:'#1d3644'})[s]||signColors[s%5],name=storeNames[s],accent=neons[s%5];
      start(8+Math.floor(s/4));g.translate(0,128*(s%4));
      fill(0,0,512,128,'#24292d');
      gradient(0,0,512,128,'#0e171f','#445362');
      for(let pane=0;pane<8;pane++) {
        const x=pane*64;
        const warm=rnd()<.69;
        gradient(x+3,4,58,115,warm?'#644c41':'#3d4b56',warm?'#432e26':'#1d232c');
        for(let j=0;j<3;j++) {
          fill(x+4,55+j*16,56,2,'#130f1599');
          for(let k=0;k<9;k++) {
            const h=rnd()*8+3;
            fill(x+5+k*6,55+j*16-h,3+rnd()*2,h,pick(['#b49166','#9c6847','#59646d','#d7b97b','#c5aa94','#492a21']));
          }
        }
        fill(x+8,25,48,3,'#ffeebe');fill(x+13,34,38,2,'#ffe1b4');
        fill(x+3,4,58,115,'#13253166');
        gradient(x+3,4,58,115,'#29506a99','#46667b00');
        fill(x+3,5,58,24,'#b0bfbb33');
        fill(x+3,29,58,3,'#13222a');
        fill(x+3,109,58,10,'#10252a66');
        fill(x+1,1,1,127,'#d1d7d2');
        if(pane===3||pane===4) {
          fill(x+4,32,56,87,'#10202c99');
          fill(x+(pane===3?55:7),68,2,19,'#d7cec4');
        }
        if(pane===0||pane===6) {
          fill(x+12,43,40,47,col);fill(x+16,47,32,22,accent);
          for(let k=0;k<3;k++)fill(x+16,74+4*k,32-k*4,1,'#fff');
        }
        // Dedicated window displays use no additional random values so
        // painting the shopfronts cannot move the procedural city lots.
        if(venue&&pane!==3&&pane!==4){
          const left=x+3,restaurant=s===1||s===14;
          gradient(left,32,58,85,restaurant?'#71422b':s===8?'#60523a':'#334558','#182127');
          if(restaurant){
            fill(x+28,32,1,9,'#191714');
            fill(x+22,40,14,6,'#ffca86');fill(x+23,45,12,1,'#ffeec3');
            fill(x+4,73,55,24,s===1?'#9f4638':'#36534b');
            for(let j=0;j<8;j++)fill(x+6+j*7,74,1,22,'#23161677');
            fill(x+12,77,40,3,'#ca8f52');fill(x+27,80,7,26,'#251a19');
            fill(x+21,71,6,6,'#e2ccb0');fill(x+41,72,6,5,'#d7c2b0');
            fill(x+31,68,3,9,'#79b5a7');fill(x+30,63,5,6,'#86a362');
          }else if(s===8){
            for(let row=0;row<3;row++){
              const y=58+17*row;
              fill(x+6,y,52,6,'#b08b62');
              for(let j=0;j<9;j++){
                const color=['#ce4833','#ef9f39','#7ea255','#c94427'][(pane+row)%4];
                fill(x+7+j*5.55,y-9+j%3,5,8,color);fill(x+7+j*5.55,y-9+j%3,3,2,'#fff6ad');
              }
              fill(x+27,y,9,5,'#f2e39f');
            }
          }else if(s===4){
            fill(x+8,40,49,2,'#6ef1fe');fill(x+12,63,40,3,'#868c95');
            for(const a of [12,49]){
              fill(x+a,51,3,53,'#a2b5be');fill(x+a-2,54,7,21,'#141b23');
              fill(x+a-1,60,5,5,'#276676');
            }
            fill(x+18,84,28,5,'#207089');fill(x+33,89,3,16,'#9babb2');
          }else{
            fill(x+7,39,50,2,'#b2eff4');fill(x+12,52,40,25,s===0?'#af8b5f':'#344a5a');
            fill(x+18,55,28,16,s===0?'#4c3f39':'#597b8b');
            fill(x+4,81,53,3,'#f3d3a5');fill(x+6,85,51,19,'#19232b');
          }
          gradient(left,32,58,85,'#0001','#1e384066');
        }
        if(venue&&pane===3){
          fill(x+16,48,30,14,'#0b1e28');
          text('OPEN',x+31,55,'bold 9px Arial',26,'#ffd782');
        }
        mask(x+3,4,58,115);
      }
      start(12+Math.floor(s/8));g.translate(0,64*(s%8));
      fill(0,0,512,64,col);fill(0,0,512,3,'#fff5');fill(0,61,512,3,'#0005');
      const script=[2,7,10].includes(s);
      text(name,256,34,script?'italic bold 52px Georgia':'bold 39px Arial',460,script?accent:'#fff7db',true);
      mask(0,0,512,64,.79);
    }
    start(14);
    bladeNames.forEach((name,i)=>{
      const x=i*100;
      fill(x,0,100,512,signColors[i]);
      g.lineWidth=3;g.strokeStyle=neons[i];
      g.strokeRect(x+7,7,86,498);
      [...name].forEach((c,j)=>text(c,x+50,31+(j+.5)*450/name.length,'bold 80px Arial',72,neons[i],true));
      mask(x,0,100,512,.9);
    });
    start(15);
    mask(64,0,64,64,.95);
    // A roller shutter and a hand-painted seafront wall.
    fill(144,2,96,64,'#586065');
    for(let i=0;i<19;i++) {
      fill(148,4+i*3,88,1,'#899190');fill(148,5+i*3,88,1,'#49515a');
    }
    fill(144,61,96,5,'#3e4345');
    // Isolate texture noise from the random sequence that determines city lots.
    let textureSeed=17;
    const grain=()=>((textureSeed=Math.imul(textureSeed,1664525)+1013904223>>>0)/4294967296);
    fill(260,0,124,78,'#979797');
    for(let i=0;i<690;i++) {
      const x=263+grain()*116,y=1+grain()*68;
      fill(x,y+2,2+grain()*3,2+grain()*3,'#1e1f1fc0');
      fill(x,y,2+grain()*3,1+grain()*3,grain()>.35?'#ffffffbf':'#b8b8b8d9');
    }
    fill(464,0,48,78,'#bdbdbd');
    for(let i=0;i<340;i++) {
      fill(465+grain()*44,grain()*67,.8+grain(),3+grain()*8,grain()>.64?'#ffffffa8':'#00000055');
    }
    // Draw small compound leaf sprays in the texture atlas. Each branch
    // has its own contours, midrib, shadowed leaves and bright tips.
    g.clearRect(385,0,79,77);
    for(let k=0;k<15;k++){
      const a=(k-7)*.212,dx=Math.sin(a),dy=-Math.cos(a);
      const len=(.79+.21*grain())*(50-15*Math.abs(dx));
      const x=424+dx*len,y=58+dy*len;
      g.beginPath();g.moveTo(424,72);g.lineTo(x,y);
      g.strokeStyle='#8f8264';g.lineWidth=1.2;g.stroke();
      for(let j=0;j<26;j++){
        const t=.15+.85*grain(),u=(j%2?1:-1)*(2+grain()*4);
        const lx=424+(x-424)*t+dy*u,ly=72+(y-72)*t-dx*u;
        if(lx<390||lx>457||ly<5||ly>71)continue;
        const tone=Math.floor(94+92*t+67*grain());
        g.fillStyle='rgb('+tone+','+tone+','+tone+')';
        g.beginPath();g.ellipse(lx,ly,1+grain()*1.7,2.2+grain()*2.3,a+(u<0?-.67:.67),0,Math.PI*2);g.fill();
      }
    }
    g.translate(0,80);
    gradient(0,0,512,408,'#f27e68','#ffcb8a');
    g.beginPath();g.arc(257,177,134,0,Math.PI*2);g.fillStyle='#ffe1a1';g.fill();
    for(let i=0;i<4;i++){
      g.fillStyle=['#d37160','#a25b56','#723e46','#355662'][i];
      g.beginPath();g.moveTo(0,408);
      for(let j=0;j<=512;j+=8)g.lineTo(j,189+i*23+15*Math.sin(j*.03+i)+11*Math.cos(j*.021+2*i)+30*Math.sin(j*.007));
      g.lineTo(512,408);g.fill();
    }
    gradient(0,266,512,142,'#408692','#205260');
    for(let j=0;j<27;j++)fill(225+Math.sin(j*1.7)*23,268+j*5,57+Math.cos(j*.891)*26,3,'#ffd08d88');
    g.save();
    for(const [x,y,sc] of [[44,120,1],[461,152,-.83],[99,212,.57]]) {
      g.save();g.translate(x,y);g.scale(sc,Math.abs(sc));
      g.fillStyle='#173a44';g.beginPath();
      g.moveTo(-40,340);g.quadraticCurveTo(8,172,0,0);g.lineTo(6,0);g.quadraticCurveTo(21,172,-7,340);g.fill();
      for(let j=0;j<10;j++) {
        const a=2*Math.PI*j/10;
        const u=Math.cos(a)*(86+28*Math.sin(j*8)),v=Math.sin(a)*95;
        g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(u*.68,v-47,u,v+17);
        g.quadraticCurveTo(u*.68,v-16,0,0);g.fill();
      }
      g.restore();
    }
    g.translate(253,185);g.rotate(-.115);
    text('Sunset',4,7,'italic bold 111px Georgia',381,'#873f3a');
    text('Sunset',0,0,'italic bold 111px Georgia',381,'#fff6dd');
    text('B E A C H',8,79,'bold 32px Arial',290,'#fff6dd');
    g.restore();
    for(let j=0;j<24;j++) {
      fill(0,j*18,512,1,'#2c405525');
      for(let i=j%2*28;i<512;i+=55)fill(i,j*18,1,18,'#2c40551c');
    }
    const texture=new THREE.CanvasTexture(map);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=4;
    return texture;
  }

  function makeMaterial(map) {
    const mat=new THREE.MeshLambertMaterial({map,vertexColors:true});
    const skyState=mat.userData.skyState=new THREE.Vector2();
    mat.onBeforeCompile=shader=>{
      shader.uniforms.citySky={value:skyState};
      shader.fragmentShader='uniform vec2 citySky;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        // Only the leaf card uses alpha cutouts. Alpha on window panels is
        // reserved for the reflected sky and room lights.
        if(vMapUv.x>.938 && vMapUv.x<.976 && vMapUv.y>.213 && vMapUv.y<.25){
          if(diffuseColor.a<.44)discard;
          diffuseColor.a=1.;
        }
        float glass = 1.0 - smoothstep(0.04,0.36,abs(diffuseColor.a - 0.5));
        vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition),normal), viewMatrix);
        float facing = pow(max(0.,1.0-abs(dot(normal, normalize(vViewPosition)))), 3.0);
        float sunset = pow(max(dot(ray,normalize(vec3(-.53,.38,-.77))),0.0),18.0);
        vec3 sky = mix(vec3(.64,.48,.36), vec3(.14,.38,.64), smoothstep(-.03,.56,ray.y));
        float night=citySky.x,cloud=citySky.y;
        sky=mix(sky,vec3(.37,.405,.456),cloud);
        sky=mix(sky,vec3(.019,.035,.079),night);
        sky *= smoothstep(-.12,.18,ray.y)*.75+.19;
        outgoingLight += glass * (sky*(.24+.49*facing) + vec3(1.,.68,.35)*sunset*.36*(1.-cloud)*(1.-night));
        float lit=1.-smoothstep(.19,.38,diffuseColor.a);
        outgoingLight += diffuseColor.rgb * lit * mix(.52,2.16,night);
        // Lit shop windows carry a diffuse amber reflection across the glass.
        if(vMapUv.y>.25 && vMapUv.y<.5)
          outgoingLight += night*glass*(diffuseColor.rgb*.91+vec3(.048,.025,.009));
        #include <opaque_fragment>
      `);
    };
    return mat;
  }

  // Vertex order is bottom left to top left, counterclockwise from outside.
  const colors = new Map();
  function batch() {
    const p=[], t=[], c=[], ix=[];
    function face(a,b,d,e,col,uv=solid,ao=1) {
      const n=p.length/3;
      p.push(...a,...b,...d,...e);
      if(a!==b)ix.push(n,n+1,n+2);
      if(d!==e)ix.push(n,n+2,n+3);
      const [x,y,w,h]=uv,u0=(x+1)*unit,u1=(x+w-1)*unit,v0=1-(y+h-1)*unit,v1=1-(y+1)*unit;
      t.push(u0,v0,u1,v0,u1,v1,u0,v1);
      if(!colors.has(col))colors.set(col,new THREE.Color(col));
      const {r,g,b:bl}=colors.get(col);
      c.push(r*ao,g*ao,bl*ao,r*ao,g*ao,bl*ao,r,g,bl,r,g,bl);
    }
    function wall(x,z,nx,nz,y,w,h,col,uv=solid,ao=1) {
      const dx=w*nz*.5,dz=-w*nx*.5;
      face([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz],col,uv,ao);
    }
    function box(x,z,y,w,d,h,col,bottom=false,ao=.83,uv=solid) {
      const l=x-w*.5,r=x+w*.5,b=z+d*.5,f=z-d*.5,m=y+h;
      wall(x,b,0,1,y,w,h,col,uv,ao);
      wall(x,f,0,-1,y,w,h,col,uv,ao);
      wall(l,z,-1,0,y,d,h,col,uv,ao);
      wall(r,z,1,0,y,d,h,col,uv,ao);
      face([l,m,b],[r,m,b],[r,m,f],[l,m,f],col,uv);
      if(bottom)face([l,y,f],[r,y,f],[r,y,b],[l,y,b],col);
    }
    function mesh(mat) {
      if(!ix.length)return null;
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));
      geo.setIndex(ix);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const obj = new THREE.Mesh(geo,mat);
      obj.matrixAutoUpdate=false;
      obj.receiveShadow=obj.castShadow=true;
      return obj;
    }
    return {face,wall,box,mesh};
  }

  // The crowd is a fixed pool of joint instances shared by every block.
  // Paths advance only in nearby cells, independently of pose visibility.
  function walkers(group,world,rnd,pick,country=false) {
    const cells=[],visible=[],limit=country?17:26,region=world.region;
    const crossings=country?null:(world.crossings=[]);
    const skins=[0x88563e,0xb4744d,0xd39571,0xf6c19f,0xf1a775,0x70432f];
    const tops=[0xfeeabc,0xf4f1e6,0x85c3bc,0x2c656c,0x193849,0xe98368,0xdba054,0x617490,0x97537a];
    const sides=[-1,1],tau=Math.PI*2;
    const clamp=(v,m=0,M=1)=>Math.max(m,Math.min(M,v));
    function block(x,z,r,n,pier=false) {
      const cell={x,z,people:[],pier};
      cells.push(cell);
      for(let k=0;k<n;k++){
        const dir=k%2?1:-1,style=Math.floor(rnd()*6);
        const scale=.888+rnd()*.184,runner=style===0;
        const radius=r+dir*.355,offset=(k+rnd()*.56)*(pier?2484:radius*8)/n;
        cell.people.push({dir,style,scale,radius,path:offset,speed:runner?2.58+rnd()*.65:1.05+rnd()*.54,
          shirt:pick(tops),hair:pick([0x332523,0x5b3524,0xbd9559,0x281e1b,0x95867a]),
          pants:pick([0x253448,0x43393f,0x636872,0x2d3540,0x305776,0xb6a07e]),
          skin:pick(skins),shoes:pick([0xe3dfce,0x34282a,0xdbd7ce]),shade:pick(tops),
          shorts:runner||style===4,cap:runner||rnd()>.81,glasses:rnd()<.4,
          build:.85+.29*rnd(),phase:rnd(),pace:1,timer:rnd()*18,rest:0,dx:0,dz:0,
          fx:0,fz:0,ax:0,az:0,react:0,look:0,py:.12,umbrella:!runner&&rnd()>.32});
      }
    }
    if(country){
      for(const town of region.towns)for(let i=-5;i<5;i++)for(let j=-5;j<5;j++)
        block(town.x+104*i+52,town.z+104*j+52,37.7,(i===0||i===-1||j===0||j===-1)?8:4);
    }else{
      for(let i=0;i<world.xs.length-1;i++)for(let j=0;j<world.zs.length-1;j++)
        block(world.xs[i]+52,world.zs[j]+52,40.35,i===0?13:8);
      block(-11.24,0,0,80,true);
      // Each walker uses one marked crossing in both directions. Do not
      // duplicate them on both blocks or recycle them in the middle of a road.
      for(let ix=0;ix<6;ix++)for(let iz=1;iz<12;iz++){
        if(ix&&((ix+iz)%2))continue;
        const axis=!ix||(ix+iz)%4===0?'x':'z';
        block(world.xs[ix],world.zs[iz],0,1);
        const cell=cells[cells.length-1],p=cell.people[0];
        cell.signal={ix,iz,axis,offset:iz%2?11.47:-11.47};
        p.dir=(ix*5+iz)%3?1:-1;p.depart=null;p.pace=0;
        p.crossing={x:0,z:0,axis};
      }
    }
    // Rounded shoulders and ends on a single reusable tapered segment.
    const rings=[[0,-.5],[.345,-.49],[.437,-.37],[.5,.27],[.444,.45],[.26,.5],[0,.5]];
    const geo=new THREE.LatheGeometry(rings.map(([x,y])=>new THREE.Vector2(x,y)),8);
    const mat=new THREE.MeshLambertMaterial();
    const pieces=new THREE.InstancedMesh(geo,mat,limit*54);
    // Beyond the face-detail range the same moving joints occupy only a few
    // pixels. Keep their silhouettes and foot shadows, skipping the full
    // shadow-map pass and high-polygon end caps on the distant batch.
    const distantGeo=new THREE.LatheGeometry([0,2,3,6].map(k=>new THREE.Vector2(...rings[k])),5);
    const distant=new THREE.InstancedMesh(distantGeo,mat,limit*26);
    distant.name='Distant pedestrians';
    const shades=new THREE.InstancedMesh(new THREE.CircleGeometry(1,12),
      new THREE.MeshBasicMaterial({transparent:true,opacity:.29,depthWrite:false,color:0x382326}),limit);
    const canopyGeo=new THREE.ConeGeometry(.66,.24,10,1,true);
    const umbrellas=new THREE.InstancedMesh(canopyGeo,new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),limit);
    pieces.castShadow=umbrellas.castShadow=true;
    pieces.receiveShadow=true;
    pieces.name='Pedestrians';umbrellas.name='Umbrellas';shades.name='Foot shadows';
    for(const obj of [pieces,distant,shades,umbrellas]) {
      obj.frustumCulled=false;
      obj.geometry.computeBoundingSphere();
      obj.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      obj.count=0;
      group.add(obj);
    }
    const m=new THREE.Matrix4(),color=new THREE.Color();
    const shadowScale=new THREE.Vector3(.34,.34,1);
    let time=0,rain=false,signalClock=0;
    // A local joint transform from (y,z) to (y2,z2) uses a single matrix
    // write. The heading, body sway and person's height apply to all joints.
    function pose(p,i) {
      const {px,py,pz,fx:dx,fz:dz,skin,shirt,pants,hair,scale:s,build:w}=p;
      const near=p.dist<38*38,run=p.style===0?1:0,coat=p.style===3;
      const batch=near?pieces:distant;
      const cover=rain&&p.umbrella;
      const move=clamp(p.pace),swing=Math.cos(tau*(p.phase-.034))*move;
      const breath=Math.sin(time*2.6+p.scale*13)*.006;
      const hip=.932+move*(-.019*Math.cos(2*tau*p.phase)-.032-run*.026)+breath;
      const lean=.026+.102*run*move+.043*p.react;
      const sway=-.023*Math.sin(tau*p.phase)*move+.018*Math.sin(time*1.6+p.scale*24)*(1-move);
      const glancing=p.rest>.03&&!cover;
      const look=p.look+(glancing?.36:.11*Math.sin(time*1.47+p.scale*63));
      const sh=Math.sin(look),ch=Math.cos(look);
      const headForward=dx*ch+dz*sh,headSide=dz*ch-dx*sh;
      const h=hip+.608,j=lean+.03;
      function part(x,y,z,y2,z2,width,depth,col,face=false) {
        // Head details swivel around the neck as a unit. Brows, nose,
        // glasses and visor stay attached when looking both ways.
        const fx=face?headForward:dx,fz=face?headSide:dz;
        const pivot=face?j:0;
        const a=y2-y,b=z2-z,t=depth/Math.hypot(a,b);
        m.set(fz*width*s,fx*b*s,fx*a*t*s,px+s*(dz*sway+dx*pivot+fz*x+fx*((z+z2)*.5-pivot)),
              0,a*s,-b*t*s,py+s*(y+y2)*.5,
              -fx*width*s,fz*b*s,fz*a*t*s,pz+s*(-dx*sway+dz*pivot-fx*x+fz*((z+z2)*.5-pivot)),
              0,0,0,1);
        batch.setMatrixAt(batch.count,m);
        batch.setColorAt(batch.count++,color.setHex(col));
      }
      part(0,hip-.107,0,hip+.126,0,.36*w,.26,pants);
      part(0,hip+(coat?-.093:.031),0,hip+.564,lean,(coat?.47:.435)*w,.29,shirt);
      part(0,h-.095,lean,h+.069,j,.147,.161,skin);
      part(0,h,j+.015,h+.244,j,.194,.235,skin,true);
      part(0,h+.139,j-.012,h+.274,j-.017,.222,.26,p.cap?shirt:hair,true);
      if(p.cap)part(0,h+.151,j+.122,h+.177,j+.122,.197,.161,shirt,true);
      else if(p.style===1||p.style===4){
        part(0,h-.083,j-.119,h+.214,j-.068,.212,.141,hair,true);
        part(0,h+.144,j-.119,h+.248,j-.113,.13,.138,hair,true);
      }
      if(near){
        part(0,h+.076,j+.124,h+.134,j+.115,.043,.051,skin,true);
        const blink=Math.sin(time*1.97+p.scale*32)>.995;
        for(const sign of sides){
          part(sign*.095,h+.078,j,h+.14,j,.034,.043,skin,true);
          part(sign*.046,h+(p.glasses?.093:.117),j+.112,h+(p.glasses?.148:blink?.12:.132),j+.112,
               p.glasses?.099:.028,.028,0x28232a,true);
          part(sign*.045,h+.138,j+.11,h+.146,j+.109,.051,.018,hair,true);
          if(p.glasses)part(sign*.094,h+.116,j+.053,h+.124,j+.053,.012,.129,0x28232a,true);
        }
        part(0,h+.048,j+.106,h+.061,j+.107,.065,.022,0x844b42,true);
        part(0,h+.041,j-.075,h+.191,j-.051,.194,.151,hair,true);
        if(p.style===5)part(0,h-.014,j+.059,h+.04,j+.053,.135,.134,hair,true);
        part(0,h-.093,lean,h-.038,lean,.244,.23,p.style===2?white:shirt);
        if(coat)part(0,hip+.087,.126,h-.078,lean+.131,.031,.024,sand);
        if(run||p.style===1){
          part(0,hip+.095,.023,hip+.118,.023,.392*w,.27,p.shade);
          part(-.092*w,h-.232,lean+.128,h-.175,lean+.13,.058,.025,p.shade);
        }
        if(p.style===2||p.style===4){
          part(0,hip+.075,-.182,h-.118,lean-.193,.336,.202,p.pants);
          part(0,hip+.118,-.274,hip+.272,-.274,.235,.078,p.shade);
          for(const sign of sides)part(sign*.127,hip+.224,.119,h-.061,lean+.082,.043,.053,pants);
        }
      }
      for(const sign of sides){
        // During stance, move the planted foot backwards at walking speed.
        // The swing leg bends via a two-link solution through the knee.
        const f=(p.phase+(sign===1?.5:0))%1,stance=run?.35:.56;
        const u=f<stance?f/stance:(f-stance)/(1-stance);
        const lift=f<stance?0:move*Math.sin(Math.PI*u);
        const stride=(run?.335:.368)*move;
        const toe=stride*(f<stance?1-2*u:2*u*u*(3-2*u)-1)-run*lift*.18;
        const roll=move*(f<stance?.052*(1-u)-.119*u**5:-.119*(1-u)+.052*u-.081*Math.sin(Math.PI*u));
        const ankle=.077+lift*(run?.317:.141)+Math.max(0,-roll)*.64;
        const a=hip-ankle,d=Math.hypot(a,toe),bend=Math.sqrt(Math.max(0,.439**2-.25*d*d))/d;
        const knee=.5*toe+a*bend,kneeH=.5*(hip+ankle)+toe*bend;
        const x=sign*.09*w;
        part(x,kneeH-.045,knee,hip+.058,0,.18*w,.19,pants);
        part(x,ankle-.012,toe,kneeH+.039,knee,.128*w,.136,p.shorts?skin:pants);
        part(x,ankle-.069,toe+.047+roll*.21,ankle+.043,toe+.047-roll*.21,.139,.299,p.shoes);
        if(near){
          part(x,ankle-.077,toe+.05+roll*.24,ankle-.047,toe+.05+roll*.126,.142,.306,white);
          if(p.shorts)part(x,ankle,toe,ankle+.115,toe+(knee-toe)*.21,.122,.13,white);
        }
        const hold=cover&&sign===1,phone=glancing&&sign===1;
        const ex=sign*(.221*w+.008*move),elbow=(.157+.055*run)*swing*sign+lean*.52;
        const wrist=hold?.202:phone?.297:elbow+.078+.162*run+.131*swing*sign;
        const wy=hip+(hold?.302:phone?.416:.026+.175*run+.074*swing*swing+.125*p.react);
        part(ex,hip+.226,elbow,hip+.538,lean+.039*swing*sign,.137,.143,shirt);
        part(ex,wy,wrist,hip+.276,elbow,.1,.11,coat?shirt:skin);
        if(near||hold){
          part(ex,wy-.066,wrist,wy+.061,wrist,.079,.105,skin);
          if(phone){
            part(ex,wy-.015,wrist+.017,wy+.128,wrist+.048,.084,.026,midnight);
            part(ex,wy+.018,wrist+.01,wy+.114,wrist+.031,.069,.015,0x82b9c3);
          }else if(sign===-1)part(ex,wy+.037,wrist,wy+.071,wrist,.114,.121,coat?0xbb9458:midnight);
          if(p.style===5&&near&&sign===-1){
            part(ex,wy-.185,wrist,wy,wrist,.028,.167,sand);
            part(ex,wy-.443,wrist,wy-.137,wrist,.168,.318,0xba8a56);
            part(ex,wy-.192,wrist,wy-.172,wrist,.181,.321,p.shade);
          }
        }
        if(hold){
          part(ex,wy-.074,wrist,hip+1.235,wrist,.018,.018,midnight);
          const n=umbrellas.count++;
          m.makeScale(s,s,s).setPosition(px+s*(dz*ex+dx*wrist),py+s*(hip+1.127),pz+s*(-dx*ex+dz*wrist));
          umbrellas.setMatrixAt(n,m);umbrellas.setColorAt(n,color.setHex(p.shade));
        }
      }
      m.makeRotationX(-Math.PI*.5).scale(shadowScale).setPosition(px,py+.012,pz);
      shades.setMatrixAt(i,m);
    }

    function cross(p,cell,state) {
      const {axis,ix,iz,offset}=cell.signal,alongX=axis==='x';
      const centerX=cell.x+(alongX?0:offset),centerZ=cell.z+(alongX?offset:0);
      const duration=9.01;
      if(p.depart!==null&&signalClock-p.depart>=duration){
        p.dir*=-1;p.depart=null;
      }
      // Leave only on a fresh walk phase and check for vehicles still
      // clearing the junction. A slight ease at both ends joins the curb.
      if(p.depart===null&&world.green(ix,iz,axis,signalClock)&&
          world.green(ix,iz,axis,signalClock+duration)){
        const occupied=a=>a&&!a.hidden&&Math.abs(a.x-centerX)<(alongX?10:3.4)&&
          Math.abs(a.z-centerZ)<(alongX?3.4:10);
        if(!occupied(state?.parked)&&!occupied(state?.parked?null:state?.p)&&
           !state?.cars?.some(occupied))p.depart=signalClock;
      }
      const active=p.depart!==null;
      const t=active?clamp((signalClock-p.depart)/duration):0;
      const along=(2*t-1)*10.94*p.dir;
      p.px=centerX+(alongX?along:0);p.pz=centerZ+(alongX?0:along);
      p.dx=alongX?p.dir:0;p.dz=alongX?0:p.dir;
      p.py=.12*clamp((Math.abs(along)-8.74)/.52);
      p.rest=0;
      return active?1:0;
    }

    function advance(p,cell,dt,x,z,state) {
      const lastX=p.px,lastZ=p.pz;
      p.timer-=dt;
      if(p.timer<=0){
        if(p.style!==0&&!rain)p.rest=2+rnd()*4;
        p.timer=15+rnd()*20;
      }
      p.rest=Math.max(0,p.rest-dt);
      const target=cell.signal?cross(p,cell,state):p.rest>0?0:rain&&!p.umbrella?1.32:1;
      p.pace+=(target-p.pace)*(1-Math.exp(-7*dt));
      const step=p.speed*dt*p.pace;
      p.path+=step;
      if(cell.signal){
        if(p.depart!==null)p.pace=Math.max(.75,p.pace);
      }else if(cell.pier) {
        const t=p.path%2484;
        p.px=cell.x+(t<1242?.33:-.33);
        p.pz=t<1242?t-621:1863-t;
        p.dx=0;p.dz=t<1242?1:-1;
      }else{
        const r=p.radius,h=2*r;
        // Constant-speed straight edges joined by circular corners.
        const radius=1.25,straight=h-2*radius,len=straight+radius*Math.PI*.5;
        const t=p.path%(4*len),u=t%len,side=Math.floor(t/len);
        const dx=side%2===0?1-side:0,dz=side%2===1?2-side:0;
        const a=Math.max(0,u-straight)/radius,cs=Math.cos(a),sn=Math.sin(a);
        const l=Math.min(u,straight)-straight*.5+radius*sn,f=r-radius*(1-cs);
        p.dx=(dx*cs-dz*sn)*p.dir;p.dz=dz*cs+dx*sn;
        p.px=cell.x+(dx*l+dz*f)*p.dir;
        p.pz=cell.z+dz*l-dx*f;
      }
      const qx=p.px-x,qz=p.pz-z;
      p.dist=qx*qx+qz*qz;
      if(p.dist>116*116)return;
      if(country)p.py=region.height(p.px,p.pz)+.115;
      // Project vehicle motion onto the pavement. Step to the nearest side
      // before an approaching car reaches the curb, then ease back in lane.
      let ax=0,az=0,react=0;
      let glance=cell.signal&&!target?.95*Math.sin(3.3*time):0;
      function avoid(a,foot){
        if(!a||a.hidden||Math.abs((a.ground||0)-p.py)>2.4)return;
        const ix=p.px-a.x,iz=p.pz-a.z;
        if(ix*ix+iz*iz>28*28)return;
        const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
        const lateral=ix*c-iz*s,along=-ix*s-iz*c;
        const speed=foot?a.stride||0:a.v||0;
        const t=clamp(along/(speed||.01),0,.57);
        const front=Math.abs(along-speed*t);
        const bike=a.type==='bike'||a.type==='scrambler';
        const radius=foot?.88:bike?1.01:1.72,reach=foot?1.45:bike?2.33:3.75;
        if(Math.abs(lateral)>radius||front>reach)return;
        const force=clamp((reach-front)/(foot?.75:1.22));
        if(force<=react)return;
        const shove=(lateral>=0?1:-1)*(radius-Math.abs(lateral))*force;
        ax=c*shove;az=-s*shove;react=force;
        glance=clamp(Math.atan2(iz*p.dx-ix*p.dz,-ix*p.dx-iz*p.dz),-1,1)*force;
        p.rest=0;
      }
      if(state){
        if(state.cars)for(const car of state.cars)avoid(car,false);
        avoid(state.parked,false);
        avoid(state.p,!!state.parked);
      }
      // Short range separation prevents a faster jogger passing directly
      // through the shoulder of a walker or a stationary phone user.
      for(const q of visible){
        const dx=p.px-q.px,dz=p.pz-q.pz;
        if(Math.abs(dx)+Math.abs(dz)>2.45)continue;
        const side=dx*p.dz-dz*p.dx,forward=dx*p.dx+dz*p.dz;
        const span=rain&&p.umbrella&&q.umbrella?1.12:.67;
        if(Math.abs(side)>span||forward>.8||forward< -1.95)continue;
        const shift=(side<0?-1:1)*(span-Math.abs(side))*clamp(1.5-Math.abs(forward)*.76);
        ax+=p.dz*shift;az-=p.dx*shift;
        if(!react)glance=side<0?.48:-.48;
      }
      if(!country){
        const obs=world.near(p.px,p.pz);
        for(const o of obs){
          if(!o.r)continue;
          const dx=p.px-o.x,dz=p.pz-o.z;
          const side=dx*p.dz-dz*p.dx,front=dx*p.dx+dz*p.dz;
          if(Math.abs(side)>o.r+.45||Math.abs(front)>1.7)continue;
          const shift=(side>=0?1:-1)*(o.r+.45-Math.abs(side))*clamp(1.65-Math.abs(front));
          ax+=p.dz*shift;az-=p.dx*shift;
        }
      }
      const ease=1-Math.exp(-dt*(react?13:3.7));
      p.ax+=(ax-p.ax)*ease;p.az+=(az-p.az)*ease;p.react+=(react-p.react)*ease;
      p.look+=(glance-p.look)*(1-Math.exp(-dt*6));
      p.px+=p.ax;p.pz+=p.az;
      if(cell.signal&&p.depart!==null){
        p.crossing.x=p.px;p.crossing.z=p.pz;
        crossings.push(p.crossing);
      }
      const distance=Number.isFinite(lastX)?Math.min(4*dt,Math.hypot(p.px-lastX,p.pz-lastZ)):step;
      p.phase=(p.phase+distance/(p.scale*(p.style===0?1.92:1.314)))%1;
      if(country&&(p.ax||p.az))p.py=region.height(p.px,p.pz)+.115;
      if(!p.fx&&!p.fz){p.fx=p.dx;p.fz=p.dz}
      const yaw=Math.atan2(p.fx,p.fz);
      const angle=Math.atan2(p.dx*p.fz-p.dz*p.fx,p.dx*p.fx+p.dz*p.fz);
      const facing=yaw+clamp(angle,-dt*5.5,dt*5.5);
      p.fx=Math.sin(facing);p.fz=Math.cos(facing);
      visible.push(p);
    }

    return (dt,x,z,clock,night=0,weather='Clear',state)=>{
      dt=Math.min(.12,dt);time+=dt;signalClock=clock??time;
      if(crossings)crossings.length=0;
      rain=weather==='Rain'||weather==='Storm';
      visible.length=0;
      for(const cell of cells){
        if(Math.abs(cell.x-x)>180||!cell.pier&&Math.abs(cell.z-z)>180)continue;
        for(const p of cell.people)advance(p,cell,dt,x,z,state);
      }
      visible.sort((a,b)=>(a.depart!=null?-1:a.dist)-(b.depart!=null?-1:b.dist));
      pieces.count=distant.count=umbrellas.count=0;
      const n=Math.min(limit,visible.length);
      for(let i=0;i<n;i++)pose(visible[i],i);
      shades.count=n;
      shades.material.opacity=.32-.11*night-(rain?.08:0);
      for(const obj of [pieces,distant,shades,umbrellas]){
        obj.visible=obj.count>0;
        if(!obj.visible)continue;
        obj.instanceMatrix.needsUpdate=true;
        if(obj.instanceColor)obj.instanceColor.needsUpdate=true;
      }
    };
  }
  window.buildCountryPeople=function buildCountryPeople(scene,world){
    if(!world.region)return ()=>{};
    let seed=12948;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const group=new THREE.Group();
    group.name='Pacific · town residents';
    scene.add(group);
    return walkers(group,world,rnd,list=>list[Math.floor(rnd()*list.length)],true);
  };

  window.buildCity=function buildCity(scene,world) {
    const entries=world.entries=[];
    let seed=931;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=xs=>xs[Math.floor(rnd()*xs.length)];
    const mat=makeMaterial(atlas(rnd,pick)), cells=[];
    const group=new THREE.Group();
    group.name='Pacific · architecture';
    scene.add(group);
    let main,detail;
    const foliage=[0x475f34,0x627037,0x456340,0x2a4839,0x839239,0x6a813e,0x8c914b];
    const creams=[0xfff7e3,0xe1d4c3,0xe9d1ba,0xf2efdf,0xe7e7dc,0xf9f3ee];
    const trims=[0x46716f,0xcc6e58,0x4e545b,0x63484b,0xa97f5f,0x60514b];
    // Drought-tolerant evergreen and jacaranda crowns.
    const treeBases=[];
    function tree(x,z,s=1,inPark=false) {
      const purple=rnd()<.115, pal=purple?[0x745478,0x9b7290,0xbc90b1,0x886194]:foliage;
      world.pole(x,z,.21*s);
      treeBases.push([x,z,s,inPark?.186:.129]);
      if(!inPark){
        detail.box(x,z,.12,1.38,1.38,.028,0x75695b);
        detail.box(x,z,.148,1.15,1.15,.008,0x47362d);
      }
      function limb(ax,ay,az,bx,by,bz,r0,r1,n) {
        const point=(x,y,z,r,a)=>[x+r*Math.sin(a),y,z+r*Math.cos(a)];
        for(let i=0;i<n;i++){
          const p=i*Math.PI*2/n,q=(i+1)*Math.PI*2/n;
          detail.face(point(ax,ay,az,r0,p),point(ax,ay,az,r0,q),
                      point(bx,by,bz,r1,q),point(bx,by,bz,r1,p),0x866b52,bark,.61);
        }
      }
      const lean=Math.sin(x*3.7+z)*.19*s;
      limb(x,.12,z,x+lean,2.93*s,z,.212*s,.109*s,7);
      const sides=7;
      let last;
      for(let k=0;k<4;k++) {
        const ring=[];
        for(let j=0;j<sides;j++) {
          const a=2*Math.PI*(j+k*.45)/sides;
          const r=[.33,1.96,1.59,.19][k]*s*(.83+rnd()*.31);
          ring.push([x+r*Math.cos(a),s*(2.84+1.05*k+rnd()*.6),z-r*Math.sin(a)]);
        }
        if(last)for(let j=0;j<sides;j++) {
          const n=(j+1)%sides;
          detail.face(last[j],last[n],ring[n],ring[j],pick(pal),leaves,k===1?.32:.73);
        }
        last=ring;
      }
      const state=seed;
      for(let k=0;k<5;k++) {
        const a=1.2566*k+state*.00001,r=1.43*s;
        const ox=x+r*Math.cos(a),oz=z+r*Math.sin(a),oy=s*(3.86+rnd()*1.35);
        const top=[ox,oy+1.06*s,oz],base=[ox,oy-.92*s,oz],ring=[];
        limb(x+lean*.9,s*(2.21+k*.12),z,ox,oy,oz,.117*s,.045*s,4);
        for(let j=0;j<5;j++) {
          const b=j*1.2566+a,rad=s*(.62+rnd()*.43);
          ring.push([ox+Math.sin(b)*rad,oy+s*(rnd()-.5),oz+Math.cos(b)*rad]);
        }
        for(let j=0;j<5;j++) {
          const n=(j+1)%5;
          detail.face(base,base,ring[n],ring[j],pick(pal),leaves,.33);
          detail.face(ring[j],ring[n],top,top,pick(pal),leaves,.76);
        }
        // Overlapping tangential leaf fans break up the outline from above
        // and underneath. They remain part of the existing block batch.
        for(let j=0;j<6;j++){
          const angle=a+(j%3-1)*.89+rnd()*.13;
          const nx=Math.cos(angle),nz=Math.sin(angle);
          const w=(.74+rnd()*.47)*s,tilt=(rnd()-.5)*.84*s;
          const low=j<3,offset=(low?-.95:.07)*s;
          const stem=low?.42:.95,tip=low?1.28:.37;
          const point=(side,height,rad)=>[ox+nz*side*w+nx*rad*s,
            oy+offset+s*height+tilt*side,oz-nx*side*w+nz*rad*s];
          const tint=purple?pick(pal):pick([0x73934c,0x496633,0x567946,0x98a343,0x657734]);
          detail.face(point(-1,0,stem),point(1,0,stem),point(1,1.61,tip),point(-1,1.61,tip),tint,sprig,low?.36:.59);
        }
      }
      for(let j=0;j<7;j++){
        const a=j*2*Math.PI/7,nx=Math.cos(a),nz=Math.sin(a);
        const peak=6.18+rnd()*.75;
        const tip=(q,h,r)=>[x+s*(nx*r+nz*q),s*h,z+s*(nz*r-nx*q)];
        detail.face(tip(-1.13,4.8,1.52),tip(1.13,4.8,1.52),tip(1.13,peak,.4),tip(-1.13,peak,.4),pick(pal),sprig,.56);
      }
      seed=state;
    }

    function windows(x,z,nx,nz,y,w,floors,style,tint=matWhite,cols=8) {
      const h=3.35;
      for(let i=0;i<floors;i+=8) {
        const rows=Math.min(8,floors-i);
        const uv=tile(style,0,0,64*cols,64*rows);
        main.wall(x,z,nx,nz,y+h*i,w,rows*h,tint,uv,i===0?.73:.98);
      }
    }
    // Local right is (nz, -nx) on each storefront. Build projecting awnings,
    // entrance columns and blade signs in those coordinates.
    function storefront(x,z,nx,nz,w,id,trim,blade,feature) {
      function panel(u,f,y,len,h,col,tex) {
        detail.wall(x+nx*f+nz*u,z+nz*f-nx*u,nx,nz,y,len,h,col,tex,.89);
      }
      function box(u,f,y,len,dep,h,col) {
        detail.box(x+nx*f+nz*u,z+nz*f-nx*u,y,nx?dep:len,nx?len:dep,h,col,true);
      }
      const n=Math.max(1,Math.round(w/13)), len=w/n;
      for(let i=0;i<n;i++) {
        const u=(i+.5)*len-w*.5;
        let sid=(id+i)%16;
        // Match the approach and the sign to the actual centre seam of the
        // double doors, including lots with two storefronts instead of three.
        const venue=nx===-1&&i===Math.floor(n/2)&&venues.find(([a,b])=>Math.abs(x-a)<20&&Math.abs(z-b)<18);
        if(venue){
          const [av,,kind,name,sign]=venue;
          sid=sign;
          entries.push({name,kind,x:x-1.85,z:z+u,yaw:-Math.PI/2,parkX:av+6.68,parkZ:z+u});
          const accent=venue[5];
          // The name board projects over a distinct cornice and canopy.
          // Striped valances are cut into the canvas of the two food shops.
          box(u,.178,3.695,len-.19,.34,.082,accent);
          box(u,.178,4.835,len-.19,.34,.076,accent);
          box(u,.61,.126,len*.26,1.07,.017,0x2a3337);
          box(u,.15,.145,len-.21,.22,.21,accent);
          for(const side of [-1,1]){
            const post=u+side*(len*.5-.33);
            box(post,.21,.125,.31,.315,4.69,midnight);
            panel(post,.382,.35,.109,4.31,accent,lamp);
            for(let j=1;j<=3;j++)box(u+side*len*j/8,.105,.16,.048,.09,3.48,midnight);
          }
          const shade=kind==='market'||kind==='diner'||kind==='cafe';
          const cuts=shade?20:1;
          for(let j=0;j<cuts;j++){
            const width=(len-.5)/cuts;
            const at=u-width*(cuts-1)*.5+j*width;
            const paint=shade?(j%2?accent:white):midnight;
            const from=z+at-width*.5,to=z+at+width*.5;
            const rise=shade?.54:.12;
            detail.face([x-2,3.054,from],[x-2,3.054,to],[x-.13,3.054+rise,to],[x-.13,3.054+rise,from],paint);
            box(at,1.984,2.886,width,.055,.17,paint);
          }
          box(u,1.04,3.008,len-.58,1.875,.042,midnight);
          panel(u,2.018,2.877,len-.52,.035,shade?0xffcd91:accent,lamp);
          for(const dir of [-1,1]){
            box(u+dir*len*.125,.105,.15,.085,.15,2.82,0xb5b4a6);
            box(u+dir*.135,.16,1.02,.042,.12,.64,0xe8cc95);
          }
          box(u,.2,2.91,len*.25,.26,.055,0xb5b4a6);
          detail.wall(x-.34,z+u,-1,0,2.916,len*.24,.042,0xffdf9d,lamp);
        }else if(!incidentalShops.includes(sid))sid=incidentalShops[(i*5+id)%incidentalShops.length];
        panel(u,.04,.25,len-.16,3.65,matWhite,tile(8+(sid>>2),0,sid%4*128,512,128));
        panel(u,.06,3.72,len-.2,1.13,matWhite,tile(12+(sid>>3),0,sid%8*64,512,64));
        if(i>0)box(u-len*.5,.15,.12,.4,.38,4.86,sand);
        if(!venue&&sid%3!==2) {
          box(u,.89,3.26,len-.34,1.86,.16,sid%2?trim:0x2f4145);
          panel(u,1.84,3.28,len-.46,.065,0xffdfa3,lamp);
        }
      }
      if(blade!=null) {
        const u=feature?6.1:nx?-w*.3:w*.3;
        const width=feature?1.56:2.38,height=feature?6.24:11.9;
        const bx=x+nx*2.77+nz*u,bz=z+nz*2.77-nx*u;
        box(u,2.77,5.64,.46,width,height,midnight);
        for(const dir of [-1,1]) {
          detail.wall(bx+nz*.24*dir,bz-nx*.24*dir,nz*dir,-nx*dir,5.72,width-.06,height-.16,
            matWhite,tile(14,100*blade,0,100,512));
        }
        for(const y of [7,4+height])box(u,1.1,y,.22,2.25,.23,midnight);
      }
    }

    function building(x,z,sx,sz,w,d,floors,style,blade,shop,crown=false) {
      const glass=style<2, deco=style===2||style===5, trim=pick(trims);
      const wall=pick(creams), tone=pick([matWhite,0xffece0,0xe1f2fa,0xfff8e7,0xf0f1ee]);
      const H=5.12+floors*3.35;
      world.box(x,z,w,d);
      main.box(x,z,.12,w,d,5,midnight);
      main.box(x,z,4.91,w+.94,d+.94,.38,glass?trim:wall,true);
      const sides=[[-1,0],[1,0],[0,-1],[0,1]];
      for(const [nx,nz] of sides) {
        const fx=x+w*.5*nx,fz=z+d*.5*nz, len=nx?d:w;
        const street=nx===sx||nz===sz;
        windows(fx,fz,nx,nz,5.12,len,floors,style,tone);
        const feature=x<40&&z>20&&z<40;
        if(!street) {
          detail.wall(fx+nx*.02,fz+nz*.02,nx,nz,.12,len,4.8,wall,solid,.59);
          detail.wall(fx+nx*.05,fz+nz*.05,nx,nz,.15,5.68,3.9,matWhite,shutter);
          if(feature && nz>0) {
            detail.wall(fx-len*.5+3.22,fz+.05,0,1,.21,5.99,4.64,matWhite,mural);
          }
          continue;
        }
        storefront(fx,fz,nx,nz,len,nx?shop:(shop+3)%16,trim,nx?blade:null,feature);
        if(deco) {
          // Projecting verandas with smoked sea-green balustrades.
          for(let k=0;k<floors;k++) {
            const y=5.12+3.35*k;
            const L=len*(style===2?.91:.73);
            const ox=fx+nx*.72,oz=fz+nz*.72;
            detail.box(ox,oz,y,nx?1.52:L,nx?L:1.52,.23,wall,true);
            detail.wall(fx+nx*1.44,fz+nz*1.44,nx,nz,y+.23,L,.81,0x517179,solid,.59);
            detail.wall(fx+nx*1.46,fz+nz*1.46,nx,nz,y+1.04,L,.072,white);
          }
        }
        if(glass||style===4)for(let i=0;i<=4;i++) {
          const dx=(i*.25-.5)*(len-.33);
          const f=i===0||i===4?.67:.24;
          detail.box(fx+nz*dx,fz-nx*dx,5.16,nx?f:.29,nx?.29:f,H-5.16,glass?0x98a3a4:wall);
        }
        for(const dir of [-1,1]) {
          const u=(len*.5-.26)*dir;
          detail.box(fx+nz*u,fz-nx*u,.12,.61,.61,4.87,wall);
        }
      }
      main.box(x,z,H,w+1.02,d+1.02,.65,glass?0x657481:wall,true);
      if(crown) {
        const height=H+.64;
        for(const [nx,nz] of sides) {
          windows(x+nx*w*.39,z+nz*d*.39,nx,nz,height,nx?d*.78:w*.78,5,style);
        }
        main.box(x,z,height+16.75,w*.8,d*.8,1.3,0x8c9094);
        main.box(x,z,height+17.93,w*.8+.1,d*.8+.1,.27,0xffce87,false,1,lamp);
        main.box(x,z,height+18,w*.55,d*.55,4.7,0x63747f);
        main.box(x,z,height+22,.53,.53,22,0xa99b8c);
        main.box(x,z,height+44,.83,.83,.82,0xff3d25,false,1,lamp);
      } else {
        main.box(x+w*.11,z-d*.08,H+.64,w*.42,d*.37,2+rnd()*3,glass?midnight:0xbcb2a4);
        detail.box(x-w*.23,z+d*.26,H+.64,5.4,3.2,1.45,0x757574);
        detail.box(x-w*.23,z+d*.26,H+2.09,5.55,3.4,.14,0xb0aaa1);
      }
    }

    function park(x,z) {
      main.box(x,z,.12,74,74,.06,0x78844e);
      main.box(x,z,.18,6,74,.04,sand);
      main.box(x,z,.18,74,6,.03,sand);
      for(const sx of [-1,1])for(const sz of [-1,1]) {
        for(let i=0;i<8;i++)tree(x+sx*(6+rnd()*28),z+sz*(6+rnd()*28),1+rnd()*.9,true);
        main.box(x+sx*19,z+sz*31,.17,22,2,1.14,0x426037);
        world.box(x+sx*19,z+sz*31,22,2);
      }
      main.box(x,z,.14,16,16,.8,0xede3cc);
      main.box(x,z,.94,15.2,15.2,.035,0x448599);
      main.box(x,z,.96,2.5,2.5,3.34,white);
      main.box(x,z,4.26,7,7,.22,sand,true);
      world.box(x,z,16,16);
    }

    function block(i,j,x,z) {
      if((i===2&&j===2)||(i===4&&j===8)||(i===1&&j===7)||(i===3&&j===10)) {
        park(x,z);return;
      }
      const coast=i===0;
      const dist=Math.hypot(i-2.9,(j-4.8)*.91);
      const downtown=dist<2.6;
      for(const sx of [-1,1])for(const sz of [-1,1]) {
        const edge=coast&&sx===-1;
        const hill=i===5;
        const focus=edge&&j===6&&sz===-1;
        const crown=(i===3&&j===4&&sx===1&&sz===-1)||(i===1&&j===3&&sx===-1&&sz===1);
        let floors,style;
        if(crown) {
          style=0; floors=34;
        } else if(edge) {
          floors=focus?5:pick([3,4,6,7,9,12]);
          style=focus?2:pick([1,2,2,3,5]);
          if(j===5&&sz===1){floors=9;style=5}
        } else if(downtown) {
          floors=Math.floor((4+rnd()*23)*(1.22-dist*.25));
          style=pick([0,0,1,1,4,4,3]);
        } else {
          floors=hill?pick([1,2,2,3,4]):pick([2,3,4,5,6,7,8]);
          style=hill?pick([2,3,6,7]):pick([0,2,3,4,5,6,7]);
        }
        const shop=focus?0:Math.floor(rnd()*16);
        const blade=focus?0:floors>3 && rnd()<(edge?.43:.13)?Math.floor(rnd()*5):null;
        const w=focus?31:hill?22+6*rnd():27+8*rnd();
        const d=focus?34:hill?19+9*rnd():26+8*rnd();
        const dx=39-w*.5-(edge?1.3:1.7+3*rnd());
        const dz=39-d*.5-(edge?1.7:1.7+3*rnd());
        building(x+sx*dx,z+sz*dz,sx,sz,w,d,floors,style,blade,shop,crown);
        tree(x+sx*33,z+sz*1.4,.86+rnd()*.63);
        if(sz===1||hill)tree(x+sx*2,z+sz*34,.9+rnd()*.65);
        if(hill) {
          main.box(x+sx*24,z+sz*5,.12,23,2.5,1.36,0x425e39);
          world.box(x+sx*24,z+sz*5,23,2.5);
          tree(x+sx*10,z+sz*6,1.7);
        }
      }
    }

    const xs=world.xs,zs=world.zs;
    for(let i=0;i<xs.length;i++)for(let j=-1;j<zs.length;j++) {
      const x=xs[0]+104*(i+.5),z=zs[0]+104*(j+.5);
      main=batch();detail=batch();
      if(i===xs.length-1||j<0||j===zs.length-1) {
        // Beyond the promenade, the neighborhoods continue into the foothills.
        for(const sx of [-1,1])for(const sz of [-1,1]) {
          const xx=x+sx*20,zz=z+sz*20;
          const h=pick([3,5,6,9,14]),style=pick([0,3,4,6]);
          for(const [nx,nz] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            windows(xx+nx*15,zz+nz*15,nx,nz,0,30,h,style);
          }
          main.box(xx,zz,3.35*h,31,31,.87,sand);
          main.box(xx,zz,3.35*h+.8,17,15,2.6,0x8b857d);
          world.box(xx,zz,30,30);
        }
      } else block(i,j,x,z);
      const shell=main.mesh(mat), details=detail.mesh(mat);
      group.add(shell);
      if(details)group.add(details);
      cells.push({x,z,shell,details});
    }
    const shadeMap=document.createElement('canvas');shadeMap.width=shadeMap.height=64;
    const brush=shadeMap.getContext('2d');
    const falloff=brush.createRadialGradient(32,32,0,32,32,32);
    falloff.addColorStop(0,'#ffffffdb');falloff.addColorStop(.24,'#ffffff72');
    falloff.addColorStop(.63,'#ffffff3d');falloff.addColorStop(1,'#ffffff00');
    brush.fillStyle=falloff;brush.fillRect(0,0,64,64);
    const shade=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),
      new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadeMap),color:0x101522,
        transparent:true,opacity:.49,depthWrite:false}),treeBases.length);
    const matrix=new THREE.Matrix4(),scale=new THREE.Vector3();
    shade.frustumCulled=false;shade.name='Tree shadows';group.add(shade);
    let oldX=Infinity,oldZ=Infinity;
    const animateWalkers=walkers(group,world,rnd,pick);
    function update(dt,px,pz,time,night=0,weather='Clear',s) {
      mat.userData.skyState.set(night,weather==='Clear'?0:weather==='Cloudy'?.55:1);
      if((oldX-px)**2+(oldZ-pz)**2>12*12){
        oldX=px;oldZ=pz;shade.count=0;
        for(const [x,z,r,y] of treeBases){
          if((x-px)**2+(z-pz)**2>128*128)continue;
          matrix.makeRotationX(-Math.PI*.5).scale(scale.set(6*r,5.31*r,1)).setPosition(x,y,z);
          shade.setMatrixAt(shade.count++,matrix);
        }
        shade.instanceMatrix.needsUpdate=true;
      }
      shade.material.opacity=.47-.19*night;
      animateWalkers(dt,px,pz,time,night,weather,s);
      for(const cell of cells) {
        const distance2=(cell.x-px)**2+(cell.z-pz)**2;
        cell.shell.visible=distance2<610*610;
        if(cell.details)cell.details.visible=distance2<238*238;
      }
    }
    update(0,4,65);
    return update;
  };
})();
