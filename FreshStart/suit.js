'use strict';
// The Demolitions Expert wears a slim bomb-disposal suit. It is cut from the
// soldier's own uniform: the cloth is padded outward, the field gear is left
// off, and plates are laid over it so they bend with the body.
const suitPaint=new Map(),suitCuts=new WeakMap();
// Atlas cells as x, y, w, h in 512ths.
const suitCells={cloth:[4,4,248,248],molle:[260,4,248,248],shell:[4,260,120,120],glove:[132,260,120,120],web:[260,260,120,120],lining:[388,260,120,120],boot:[4,388,120,120],team:[132,388,120,120],badge:[388,388,120,120],helmet:[260,388,120,120],sleeve:[388,388,120,120]};
function suitMaterial(enemy){
 if(suitPaint.has(enemy))return suitPaint.get(enemy);
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d'),roll=sceneryRandom(77),tones={cloth:'#847036',dark:'#47331d',light:'#be9149',shell:'#59512d',line:'#342c20'};
 const fill=(k,color)=>{const [x,y,w,h]=suitCells[k];g.fillStyle=color;g.fillRect(x-4,y-4,w+8,h+8)};
 const grain=(k,n,a)=>{const [x,y,w,h]=suitCells[k];for(let i=0;i<n;i++){g.fillStyle=(i%2?'rgba(255,248,214,':'rgba(16,18,8,')+a+')';g.fillRect(x+roll()*w,y+roll()*h,2+roll()*9,1+roll()*2)}};
 fill('cloth',tones.cloth);grain('cloth',900,.07);
 // Broad angled folds under the stitched channels, in the field uniform palette.
 for(let i=0;i<85;i++){
  const x=roll()*246,y=roll()*246;
  g.fillStyle=i%3?'#261b0e29':'#ffda812b';
  g.beginPath();g.moveTo(x,y);g.lineTo(Math.min(252,x+roll()*72),y-12);g.lineTo(x+9,y+6);g.fill()
 }
 // Quilted seams.
 g.strokeStyle=tones.dark;g.lineWidth=2;for(let i=1;i<4;i++){const y=4+i*62;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(80,y+5,170,y-5,256,y);g.stroke();g.strokeStyle='#ffffff1c';g.beginPath();g.moveTo(0,y+3);g.lineTo(256,y+3);g.stroke();g.strokeStyle=tones.dark}
 // Rows of laser-cut webbing slots.
 fill('molle','#706137');grain('molle',500,.06);
 for(let j=0;j<5;j++){
  const y=31+j*46;g.fillStyle=tones.light;g.fillRect(270,y-6,228,14);g.fillStyle='#0000002e';g.fillRect(270,y+7,228,3);
  for(let i=0;i<8;i++){g.fillStyle=tones.line;g.fillRect(276+i*28,y-2,19,5)}
 }
 fill('shell',tones.shell);grain('shell',160,.05);
 for(let j=0;j<4;j++)for(const x of [38,72]){g.fillStyle=tones.dark;g.fillRect(x,280+j*23,17,9);g.fillStyle='#ffffff26';g.fillRect(x,289+j*23,17,2)}
 fill('glove','#a58a5c');grain('glove',240,.09);
 fill('web',tones.dark);grain('web',200,.06);
 fill('lining',tones.line);grain('lining',150,.05);
 fill('team',enemy?'#2f6fd0':'#d2281c');grain('team',200,.02);
 fill('sleeve',tones.cloth);grain('sleeve',300,.085);
 g.save();g.translate(448,448);g.scale(.72,.85);shoulderMark(g,'at',enemy);g.restore();
 fill('helmet','#83875c');grain('helmet',320,.055);
 fill('boot','#55331f');grain('boot',160,.07);
 if(bodyRoles.has('bazooka')){
  // Team-coloured knee plate: a bound edge, a raised centre and worn corners.
  const deep=enemy?'#1d4488':'#8c1b13';
  fill('badge',enemy?'#2f6fd0':'#d2281c');grain('badge',160,.07);
  g.strokeStyle='#211a12';g.lineWidth=9;g.strokeRect(388,388,120,120);
  g.strokeStyle=deep;g.lineWidth=5;g.strokeRect(403,403,90,90);
  g.strokeStyle='#ffffff40';g.lineWidth=2;g.strokeRect(407,407,82,82);
  g.fillStyle=deep;for(const y of [430,447,464])g.fillRect(422,y,52,6);
  g.fillStyle='#ffffff30';for(const y of [436,453,470])g.fillRect(422,y,52,2);
  g.fillStyle='#c2a972';for(const x of [397,494])for(const y of [397,494])g.fillRect(x,y,6,6)
 }
 // Edge binding, reinforced canvas and scuffed hard plates.
 for(const k of ['molle','shell','cloth','team','web']){
  const [x,y,w,h]=suitCells[k];
  const fade=g.createLinearGradient(x,y,x+w,y+h);
  for(const [t,c] of [[0,'#130d0755'],[.35,'#fff2bc26'],[.57,'#ffeaaa08'],[1,'#1a0e0666']])fade.addColorStop(t,c);
  g.fillStyle=fade;g.fillRect(x,y,w,h);
  if(k==='molle'||k==='shell'){
   for(const [inset,color,width] of [[3,tones.line,6],[7,'#e2ca8d',2]]){
    g.strokeStyle=color;g.lineWidth=width;g.strokeRect(x+inset,y+inset,w-inset*2,h-inset*2)
   }
   for(const dx of [13,w-17])for(const dy of [13,h-17]){
    g.fillStyle='#302c22';g.fillRect(x+dx,y+dy,6,6);g.fillStyle='#c2a972';g.fillRect(x+dx,y+dy,5,3)
   }
  }
  // The team paint is stretched over the helmet, where strong grain turns to speckles.
  grain(k,w*3,k==='team'?.025:.13)
 }
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.flipY=false;map.anisotropy=4;
 const m=new T.MeshStandardMaterial({map,roughness:.93,skinning:true,side:T.DoubleSide});m.name='Bomb suit';
 suitPaint.set(enemy,m);return m
}
// Split the uniform into its separate garments.
function garments(g){
 const {position:p,uv}=g.attributes,ids=g.index.array,link=Array.from({length:p.count},(_,i)=>i),seen=new Map(),key=[];
 const find=i=>{while(link[i]!==i)i=link[i]=link[link[i]];return i};
 for(let i=0;i<p.count;i++){const k=key[i]=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e4)).join();if(seen.has(k))link[find(i)]=find(seen.get(k));else seen.set(k,i)}
 for(let i=0;i<ids.length;i+=3){link[find(ids[i])]=find(ids[i+1]);link[find(ids[i+1])]=find(ids[i+2])}
 const parts=new Map();
 for(let i=0;i<ids.length;i+=3){
  const r=find(ids[i]);if(!parts.has(r))parts.set(r,{ids:[],lo:[9,9,9],hi:[-9,-9,-9],u:9,v:9,verts:new Set()});
  const q=parts.get(r);for(let k=0;k<3;k++){const j=ids[i+k];q.ids.push(j);q.verts.add(j);[p.getX(j),p.getY(j),p.getZ(j)].forEach((v,a)=>{q.lo[a]=Math.min(q.lo[a],v);q.hi[a]=Math.max(q.hi[a],v)});q.u=Math.min(q.u,uv.getX(j));q.v=Math.min(q.v,uv.getY(j))}
 }
 return {parts:[...parts.values()],key}
}
function garmentKind(q){
 const y=(q.lo[1]+q.hi[1])/2,x=Math.abs(q.lo[0]+q.hi[0])/2;
 if(q.lo[1]>=1.47||q.lo[1]>1.44&&x<.05)return y>1.55?'head':'neck';
 if(q.hi[1]<.5)return 'boot';
 if(x>.42&&y<1.03&&q.hi[1]<1.05)return 'glove';
 if(x>.2&&q.hi[1]>1.2&&q.v<.67&&q.v>.3)return q.lo[1]>1.3?'shoulder':'sleeve';
 if(q.u>=.64&&q.v>.3&&q.v<.67&&q.hi[1]>.95)return 'trousers';
 if(q.v<.05&&q.hi[1]-q.lo[1]>.5)return 'jacket';
 if(q.v<.05&&y>1.3)return 'yoke';
 return 'gear'
}
function cutSuit(meshes,own){
 const source=meshes[0].geometry;if(suitCuts.has(source))return suitCuts.get(source);
 const pos=[],uvs=[],bone=[],weight=[],ids=[],cloth=[],kept=[];
 const vertex=(p,cell,u,v,si,sw)=>{const [a,b,w,h]=suitCells[cell];pos.push(p.x,p.y,p.z);uvs.push((a+clamp(u,0,1)*w)/512,(b+clamp(v,0,1)*h)/512);bone.push(...si);weight.push(...sw);return pos.length/3-1};
 const fold=v=>1-Math.abs((v%2+2)%2-1);
 const soft=new Map(),sets=meshes.map(m=>{
  const g=m.geometry,{position:p,normal:n,skinIndex:s,skinWeight:w}=g.attributes,{parts,key}=garments(g);
  for(const q of parts){q.kind=garmentKind(q);for(const i of q.verts){const v=soft.get(key[i])||soft.set(key[i],V(0,0)).get(key[i]);v.add(new T.Vector3().fromBufferAttribute(n,i))}}
  return {g,p,s,w,parts,key}
 });
 for(const {g,p,s,w,parts,key} of sets){
  const keep=[],h=g.clone();
  for(const q of parts){
   let k=q.kind;
   if(own){
    // The Rifleman's own boots, hands and shoulder plates show through the suit.
    const plate=q.lo[1]>1.3&&Math.min(Math.abs(q.lo[0]),Math.abs(q.hi[0]))>.13&&(q.u>.9||q.u>.32&&q.v>.32&&q.v<.45||q.u>.55&&q.v<.05);
    if(plate||k==='boot'||k==='glove')for(const i of q.ids)keep.push(i);
    // Heavy blast gloves: thick all round, and padded over the back of the hand.
    if(k==='glove')for(const i of q.verts){
     const at=h.attributes.position,o=soft.get(key[i]).clone().normalize(),r=.0062;
     at.setXYZ(i,at.getX(i)+o.x*r,at.getY(i)+o.y*r,at.getZ(i)+o.z*r)
    }
    // Lift the plates over the padding.
    if(plate)for(const i of q.verts){
     const at=h.attributes.position,o=new T.Vector3(at.getX(i)-Math.sign(at.getX(i))*.13,at.getY(i)-1.33,at.getZ(i)).setLength(.023);
     at.setXYZ(i,at.getX(i)+o.x,at.getY(i)+o.y,at.getZ(i)+o.z)
    }
    if(plate||k==='trousers'&&q.hi[1]>1.1)continue;
   }
   if(k==='head'||k==='neck'){for(const i of q.ids)keep.push(i);continue}
   if(k==='gear'||k==='yoke')continue;
   const made=new Map(),puff={boot:.001,glove:.006,sleeve:.013,shoulder:.013,trousers:.012,jacket:.014}[k];
   for(let n=0;n<q.ids.length;n++){
    const i=q.ids[n],uv=g.attributes.uv;
    const shoulder=(k==='shoulder'||k==='sleeve')&&q.ids.slice(n-n%3,n-n%3+3).every(j=>uv.getY(j)<.49);
    const cell=k==='boot'||k==='glove'?k:shoulder&&!own?'sleeve':'cloth',id=cell+i;
    if(!made.has(id)){
     const b=new T.Vector3().fromBufferAttribute(p,i),o=soft.get(key[i]).clone().normalize();
     // Straight legs, without the bloused cuff.
     if(k==='trousers'&&b.y<.66){const cx=Math.sign(b.x)*(.171+(.617-b.y)*.03),r=Math.hypot(b.x-cx,b.z-.004),most=.072+.044*smooth((b.y-.46)/.2);if(r>most){b.x=cx+(b.x-cx)*most/r;b.z=.004+(b.z-.004)*most/r}}
     const crumple=/boot|glove|shoulder/.test(k)||shoulder?0:.005*Math.sin(b.y*61+b.x*17)*Math.sin(b.y*23-b.z*31);
     b.addScaledVector(o,puff+crumple);
     const a=vertex(b,cell,shoulder&&!own?(uv.getX(i)*1024-(b.x<0?163:492))/150+.5:fold(b.x*2.2+b.z*2.6),shoulder&&!own?(uv.getY(i)*1024-414)/150+.5:fold(b.y*2.4),[0,1,2,3].map(j=>s.array[i*4+j]),[0,1,2,3].map(j=>w.array[i*4+j]));
     made.set(id,a);cloth.push({i:a,k,p:b})
    }
    if(!own||k!=='boot'&&k!=='glove')ids.push(made.get(id))
   }
  }
  h.setIndex(keep);kept.push(h)
 }
 // A quilted pad follows whatever cloth is under it around the axis a to b.
 const near=(at,kinds)=>{let best,d=9;for(const c of cloth){if(!kinds.test(c.k))continue;const e=c.p.distanceToSquared(at);if(e<d){d=e;best=c.i}}return best};
 function pad(kinds,a,b,face,t0,t1,half,thick,cell,{taper=0,gap=.006,tile=1,side=0,nt=9,na=11,lift=0}={}){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),axis=B.clone().sub(A),L=axis.length();axis.normalize();
  const f=new T.Vector3(...face);f.addScaledVector(axis,-f.dot(axis)).normalize();const r=axis.clone().cross(f);
  const local=cloth.filter(c=>kinds.test(c.k)&&(!side||c.p.x*side>-.02)).map(c=>{const q=c.p.clone().sub(A);const t=q.dot(axis);return {t:t/L,x:q.dot(r),z:q.dot(f)}}).map(q=>({t:q.t,a:Math.atan2(q.x,q.z),r:Math.hypot(q.x,q.z)}));
  const R=[];
  for(let i=0;i<=nt;i++){R.push([]);for(let j=0;j<=na;j++){
   const t=t0+(t1-t0)*i/nt,h=half*(1-taper*(i/nt)),q=(j/na*2-1)*h;let best=0;
   for(const c of local)if(Math.abs(c.t-t)<.09&&Math.abs(Math.atan2(Math.sin(c.a-q),Math.cos(c.a-q)))<.34)best=Math.max(best,c.r);
   R[i].push(best||(i?R[i-1][j]:.1))
  }}
  const S=R.map((row,i)=>row.map((_,j)=>{let sum=0,n=0;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const v=R[i+y]?.[j+x];if(v){sum+=v;n++}}return sum/n})),grid=[];
  for(let i=0;i<=nt;i++){grid.push([]);for(let j=0;j<=na;j++){
   const u=j/na*2-1,v=i/nt*2-1,t=t0+(t1-t0)*i/nt,q=u*half*(1-taper*(i/nt)),edge=Math.max(Math.abs(u),Math.abs(v)),rad=S[i][j]+(edge>.999?-.012:gap+thick*(1-.45*edge**5))+lift*(1-v)/2;
   const p=A.clone().addScaledVector(axis,t*L).addScaledVector(f,rad*Math.cos(q)).addScaledVector(r,rad*Math.sin(q)),c=near(p,kinds);
   grid[i].push(vertex(p,cell,(u*tile+1)/2,(v*tile+1)/2,bone.slice(c*4,c*4+4),weight.slice(c*4,c*4+4)))
  }}
  for(let i=1;i<=nt;i++)for(let j=1;j<=na;j++){const [a0,b0,c0,d0]=[grid[i-1][j-1],grid[i-1][j],grid[i][j-1],grid[i][j]];ids.push(a0,c0,b0,b0,c0,d0)}
 }
 const body=/jacket/,low=[0,.86,.0],top=[0,1.5,.0];
 // Torso: chest plate over a belly plate, a shorter flap, and the back.
 pad(body,low,top,[0,0,1],.12,.62,.92,.03,'molle',{nt:9,na:13});
 pad(body,low,top,[0,0,1],.55,.985,.86,.043,'shell',{nt:9,na:13,taper:.12});
 pad(body,low,top,[0,0,1],.93,1.03,.62,.056,'web',{nt:4,na:11});
 pad(/jacket|trousers/,[0,1,0],[0,.72,0],[0,0,1],-.02,.72,.6,.03,'cloth',{taper:.45,nt:7,na:9});
 pad(body,low,top,[0,0,-1],.18,.97,.95,.03,'molle',{nt:11,na:13});
 pad(body,low,top,[0,0,-1],.12,.3,.7,.05,'web',{nt:4,na:9});
 for(const s of [-1,1]){
  const o={side:s},hip=[s*.12,.93,0],knee=[s*.171,.617,.017],ankle=[s*.184,.12,.0],elbow=[s*.385,1.192,0],wrist=[s*.487,1.005,.008],arm=[s*.285,1.4,0];
  pad(body,low,top,[s,0,.12],.2,.72,.5,.02,'web',o);
  pad(/trousers/,hip,knee,[s*.55,0,.84],.16,.8,1.05,.022,'web',{...o,taper:.12});
  pad(/trousers/,knee,ankle,[0,0,1],-.2,.2,1,.034,own?'badge':'shell',{...o,nt:7,tile:own?1:.82});
  // A quilted gauntlet cuff closes over the sleeve.
  if(own)pad(/sleeve|glove/,elbow,wrist,[s*.9,.1,-.4],.80,1.06,3.13,.013,'glove',{...o,nt:5,na:17});
  pad(/trousers|boot/,knee,ankle,[s*.12,0,1],.2,.93,.98,.024,'shell',{...o,taper:.06});
  pad(/trousers|boot/,knee,ankle,[s*.12,0,-1],.24,.9,1.9,.012,'cloth',{...o,na:15});
  pad(/sleeve/,elbow,wrist,[s*.9,.1,-.4],.14,.92,1.1,.014,'shell',{...o,nt:7,na:9});
  pad(/sleeve|shoulder/,arm,elbow,[s*.8,0,-.5],.66,1.12,1,.02,'web',{...o,nt:6,na:9})
 }
 // The tall collar stands clear of the jaw and dips in front.
 const chest=meshes[0].skeleton.bones.findIndex(b=>b.name==='chest'),rings=[];
 for(const [r,y,dip,inner] of [[.165,1.452,.004],[.158,1.5,.01],[.224,1.56,.046],[.236,1.695,.183],[.219,1.704,.19,1],[.207,1.653,.146,1],[.118,1.5,.01,1]]){
  const row=[];for(let j=0;j<=24;j++){const a=j/24*Math.PI*2,front=(1+Math.cos(a))/2;row.push(vertex(V(Math.sin(a)*r*1.05,Math.cos(a)*r*.98-.006+.02*front,y-dip*front*front),inner?'lining':'cloth',j/24,(y-1.45)*4,[chest,0,0,0],[1,0,0,0]))}rings.push(row)
 }
 for(let i=1;i<rings.length;i++)for(let j=1;j<=24;j++){const [a,b,c,d]=[rings[i-1][j-1],rings[i-1][j],rings[i][j-1],rings[i][j]];ids.push(a,b,c,b,d,c)}
 // One continuous EOD shell, flared at the nape. Split the UVs along
 // the painted center stripe while keeping the edge vertices coincident.
 const head=meshes[0].skeleton.bones.findIndex(b=>b.name==='head');
 const dome=[[.173,1.734,.151],[.177,1.748,.132],[.174,1.77,.117],[.154,1.82,.068],[.121,1.857,.026],[.085,1.878,.009],[.0395,1.89,0],[0,1.893,0]];
 const paint=[];
 for(let j=0;j<24;j++){
  const stripe=j===0||j===23||j===11||j===12;
  function ring(i,cell){
   const [r,y,dip]=dome[i],row=[];
   for(const k of [j,j+1]){
    // Widen the stripe's angle as the crown narrows.
    const quadrant=Math.floor(k/6),step=k%6;
    const edge=Math.asin(Math.min(.985,.039/(r||1)));
    const offset=quadrant%2?6-step:step;
    const angle=offset?edge+(offset-1)*(Math.PI/2-edge)/5:0;
    const a=quadrant%2?(quadrant+1)*Math.PI/2-angle:quadrant*Math.PI/2+angle;
    const z=Math.cos(a),back=clamp(.78-z,0,1);
    const p=V(Math.sin(a)*r,z*r*1.11+.004,y-back*dip);
    // The stripe's paint runs straight from front to back over the top.
    const [u,v]=cell==='team'?[.5+7*p.x,.5+.5*(1-i/7)*z]:[k/24,i/7];
    row.push(vertex(p,cell,u,v,[head,0,0,0],[1,0,0,0]))
   }
   return row
  }
  for(let i=1;i<dome.length;i++){
   const cell=i===1?'lining':stripe||i===dome.length-1?'team':'helmet';
   const [a,b]=ring(i-1,cell),[c,d]=ring(i,cell);
   if(cell==='team')paint.push(a,b,c,d);
   ids.push(a,b,c);
   if(i<dome.length-1)ids.push(b,d,c)
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bone,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));g.setIndex(ids);g.computeVertexNormals();
 // Light the stripe as one curved band, without a fold down its middle.
 const band=new Map(),normal=g.attributes.normal,sum=new T.Vector3();
 for(const i of paint){
  const key=[0,1,2].map(k=>Math.round(pos[3*i+k]*1e4)).join();
  band.has(key)?band.get(key).push(i):band.set(key,[i])
 }
 for(const same of band.values()){
  sum.set(0,0,0);for(const i of same)sum.add(new T.Vector3().fromBufferAttribute(normal,i));
  sum.normalize();for(const i of same)normal.setXYZ(i,sum.x,sum.y,sum.z)
 }
 const cut={suit:g,kept};suitCuts.set(source,cut);return cut
}
let visorParts;
function visor(){
 if(!visorParts){
  const glass=[],rim=sculpt(3),rubber=0x202326,trim=0xb0afa0,n=20;
  // The face opening narrows under the cheeks. The black side plates
  // continue around the jaw and meet the lower edge of the dome.
  const rows=[[.155,.207,1.04],[.127,.229,.88],[.089,.245,.91],[.038,.249,.84],[-.008,.24,.71],[-.038,.219,.51],[-.065,.18,.38]];
  const row=rows.map(([y,r,arc],i)=>Array.from({length:n+1},(_,j)=>{
   const u=2*j/n-1,a=u*arc;
   return [Math.sin(a)*.186,y+(i>2?.058:.009)*u*u,r-.093*(1-Math.cos(a))*2]
  }));
  for(let i=1;i<row.length;i++)for(let j=1;j<=n;j++){
   const a=row[i-1][j-1],b=row[i][j-1],c=row[i-1][j],d=row[i][j];
   if(i===1||i===6)rim.quad(...[a,b,d,c].map(v=>new T.Vector3(...v)),i===1?0x373a3a:rubber);
   else glass.push(...a,...b,...c,...c,...b,...d)
  }
  for(let j=1;j<=n;j++){
   for(const [i,w,c] of [[0,.032,0x33363a],[1,.012,trim],[5,.014,trim],[6,.019,rubber]])
    rim.bar(row[i][j-1],row[i][j],w,c)
  }
  for(const s of [-1,1]){
   const q=s>0?n:0;
   const sides=row.map((line,i)=>[new T.Vector3(...line[q]),new T.Vector3(s*(.181-.004*(i-2)**2),line[q][1],.078),new T.Vector3(s*.146,line[q][1]+.022,-.038)]);
   for(let i=1;i<sides.length;i++){
    for(let j=0;j<2;j++){
     const face=[sides[i-1][j],sides[i][j],sides[i][j+1],sides[i-1][j+1]];
     rim.quad(...(s>0?face:face.reverse()),j?0x242727:0x15181a)
    }
    if(i>1&&i<=5)rim.bar(row[i-1][q],row[i][q],.014,trim)
   }
   rim.bar(row[0][q],[s*.174,.135,.025],.031,rubber);
   rim.box(s*.174,.084,.032,.026,.119,.085,rubber,-.1);
   for(const [x,w,d,c] of [[.187,.018,.061,0x101314],[.196,.012,.035,0x595e58],[.204,.005,.017,0x222528]])
    rim.geo(sceneryRod,x*s,.108,.033,d,w,d,c,0,0,Math.PI/2);
   rim.box(s*.188,.05,.04,.005,.013,.02,0x639984);
   rim.geo(sceneryRod,s*.044,.156,.218,.016,.012,.016,trim,Math.PI/2);
   rim.bar([s*.167,.111,.008],[s*.152,.125,-.086],.022,rubber);
   rim.bar([s*.152,.125,-.086],[s*.093,.166,-.181],.022,rubber);
   rim.geo(sceneryBall,s*.121,.061,.029,.045,.105,.098,0x242523)
  }
  // Recessed padding closes the view past the cheeks through the visor.
  rim.geo(sceneryBall,0,.048,-.029,.162,.127,.093,0x242523);
  rim.geo(sceneryBall,0,-.027,.123,.119,.029,.079,0x30312e);
  rim.box(0,.139,-.178,.206,.121,.086,rubber,-.16);
  rim.box(0,.146,-.219,.17,.083,.019,0x393c39,-.16);
  for(let i=0;i<4;i++)rim.box(0,.12+i*.016,-.233-i*.002,.124,.007,.009,0x141618);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(glass,3));g.computeVertexNormals();
  visorParts={g,rim,m:new T.MeshStandardMaterial({color:0x869e98,transparent:true,opacity:.38,roughness:.12,metalness:.1,side:T.DoubleSide,depthWrite:false})}
 }
 const v=new T.Group();v.name='Visor';
 const pane=new T.Mesh(visorParts.g,visorParts.m);pane.renderOrder=2;v.add(pane);visorParts.rim.mesh(v);return v
}
function bombSuit(u){
 u.bones.chest.remove(u.bones.chest.getObjectByName(u.body?'Rifle harness':'Field harness'));
 const roll=u.bones.chest.getObjectByName('Canvas roll');if(roll)roll.parent.remove(roll);
 removeHelmet(u);
 const meshes=[];u.model.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)});
 const {suit,kept}=cutSuit(meshes,u.body);
 meshes.forEach((m,i)=>m.geometry=kept[i]);
 const m=new T.SkinnedMesh(suit,suitMaterial(inBlue(u.enemy)));m.name='Bomb suit';m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
 meshes[0].parent.add(m);m.bind(meshes[0].skeleton,meshes[0].bindMatrix);
 u.bones.head.add(visor());u.model.scale.set(1.05,1.03,1.05)
}
