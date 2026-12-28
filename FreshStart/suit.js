'use strict';
// The Demolitions Expert wears a slim bomb-disposal suit. It is cut from the
// soldier's own uniform: the cloth is padded outward, the field gear is left
// off, and plates are laid over it so they bend with the body.
const suitPaint=new Map(),suitCuts=new WeakMap();
// Atlas cells as x, y, w, h in 512ths.
const suitCells={cloth:[4,4,248,248],molle:[260,4,248,248],shell:[4,260,120,120],glove:[132,260,120,120],web:[260,260,120,120],lining:[388,260,120,120],boot:[4,388,120,120],team:[132,388,120,120]};
function suitMaterial(enemy){
 if(suitPaint.has(enemy))return suitPaint.get(enemy);
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d'),roll=sceneryRandom(77),tones=enemy?{cloth:'#3f5672',dark:'#2c3e55',light:'#58718f',shell:'#4a617c',line:'#1d2a3a'}:{cloth:'#797342',dark:'#51402e',light:'#b89659',shell:'#807650',line:'#342c20'};
 const fill=(k,color)=>{const [x,y,w,h]=suitCells[k];g.fillStyle=color;g.fillRect(x-4,y-4,w+8,h+8)};
 const grain=(k,n,a)=>{const [x,y,w,h]=suitCells[k];for(let i=0;i<n;i++){g.fillStyle=(i%2?'rgba(255,248,214,':'rgba(16,18,8,')+a+')';g.fillRect(x+roll()*w,y+roll()*h,2+roll()*9,1+roll()*2)}};
 fill('cloth',tones.cloth);grain('cloth',900,.07);
 // Quilted seams.
 g.strokeStyle=tones.dark;g.lineWidth=2;for(let i=1;i<4;i++){const y=4+i*62;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(80,y+5,170,y-5,256,y);g.stroke();g.strokeStyle='#ffffff1c';g.beginPath();g.moveTo(0,y+3);g.lineTo(256,y+3);g.stroke();g.strokeStyle=tones.dark}
 // Rows of laser-cut webbing slots.
 fill('molle',enemy?'#425b71':'#706137');grain('molle',500,.06);
 for(let j=0;j<8;j++){
  const y=22+j*28;g.fillStyle=tones.light;g.fillRect(270,y-6,228,14);g.fillStyle='#0000002e';g.fillRect(270,y+7,228,3);
  for(let i=0;i<8;i++){g.fillStyle=tones.line;g.fillRect(276+i*28,y-2,19,5)}
 }
 fill('shell',tones.shell);grain('shell',160,.05);
 for(let j=0;j<4;j++)for(const x of [38,72]){g.fillStyle=tones.dark;g.fillRect(x,280+j*23,17,9);g.fillStyle='#ffffff26';g.fillRect(x,289+j*23,17,2)}
 fill('glove','#a58a5c');grain('glove',240,.09);
 fill('web',tones.dark);grain('web',200,.06);
 fill('lining',tones.line);grain('lining',150,.05);
 fill('team',enemy?'#2f6fd0':'#d2281c');grain('team',200,.08);
 fill('boot','#26231f');grain('boot',160,.07);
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
  grain(k,w*3,.13)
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
function cutSuit(meshes){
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
   const k=q.kind;
   if(k==='head'||k==='neck'){for(const i of q.ids)keep.push(i);continue}
   if(k==='gear'||k==='yoke')continue;
   const made=new Map(),puff={boot:.001,glove:.006,sleeve:.013,shoulder:.013,trousers:.012,jacket:.014}[k];
   for(let n=0;n<q.ids.length;n++){
    const i=q.ids[n],tri=q.ids.slice(n-n%3,n-n%3+3);
    // Shoulders stay in the team color.
    const cell=k==='boot'||k==='glove'?k:k==='shoulder'||k==='sleeve'&&tri.every(j=>p.getY(j)>1.335)?'team':'cloth',id=cell+i;
    if(!made.has(id)){
     const b=new T.Vector3().fromBufferAttribute(p,i),o=soft.get(key[i]).clone().normalize();
     // Straight legs, without the bloused cuff.
     if(k==='trousers'&&b.y<.66){const cx=Math.sign(b.x)*(.171+(.617-b.y)*.03),r=Math.hypot(b.x-cx,b.z-.004),most=.072+.044*smooth((b.y-.46)/.2);if(r>most){b.x=cx+(b.x-cx)*most/r;b.z=.004+(b.z-.004)*most/r}}
     const crumple=/boot|glove|shoulder/.test(k)||cell==='team'?0:.005*Math.sin(b.y*61+b.x*17)*Math.sin(b.y*23-b.z*31);
     b.addScaledVector(o,puff+crumple);
     const a=vertex(b,cell,fold(b.x*2.2+b.z*2.6),fold(b.y*2.4),[0,1,2,3].map(j=>s.array[i*4+j]),[0,1,2,3].map(j=>w.array[i*4+j]));
     made.set(id,a);cloth.push({i:a,k,p:b})
    }
    ids.push(made.get(id))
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
 pad(body,low,top,[0,0,1],.55,.985,.86,.043,'molle',{nt:9,na:13,taper:.12});
 pad(body,low,top,[0,0,1],.93,1.03,.62,.056,'web',{nt:4,na:11});
 pad(/jacket|trousers/,[0,1,0],[0,.72,0],[0,0,1],-.02,.72,.6,.03,'cloth',{taper:.45,nt:7,na:9});
 pad(body,low,top,[0,0,-1],.18,.97,.95,.03,'molle',{nt:11,na:13});
 pad(body,low,top,[0,0,-1],.12,.3,.7,.05,'web',{nt:4,na:9});
 for(const s of [-1,1]){
  const o={side:s},hip=[s*.12,.93,0],knee=[s*.171,.617,.017],ankle=[s*.184,.12,.0],elbow=[s*.385,1.192,0],wrist=[s*.487,1.005,.008],arm=[s*.285,1.4,0];
  pad(body,low,top,[s,0,.12],.2,.72,.5,.02,'web',o);
  pad(/trousers/,hip,knee,[s*.55,0,.84],.16,.8,1.05,.022,'molle',{...o,taper:.12});
  pad(/trousers/,knee,ankle,[0,0,1],-.2,.2,1,.034,'shell',{...o,nt:7,tile:.82});
  pad(/trousers|boot/,knee,ankle,[s*.12,0,1],.2,.93,.98,.024,'shell',{...o,taper:.06});
  pad(/trousers|boot/,knee,ankle,[s*.12,0,-1],.24,.9,1.9,.012,'cloth',{...o,na:15});
  pad(/sleeve/,elbow,wrist,[s*.9,.1,-.4],.14,.92,1.1,.014,'shell',{...o,nt:7,na:9});
  pad(/sleeve|shoulder/,arm,elbow,[s*.8,0,-.5],.66,1.12,1,.02,'web',{...o,nt:6,na:9})
 }
 // The tall collar stands clear of the jaw and dips in front.
 const chest=meshes[0].skeleton.bones.findIndex(b=>b.name==='chest'),rings=[];
 for(const [r,y,dip,inner] of [[.165,1.452,.004],[.158,1.5,.01],[.15,1.555,.03],[.152,1.6,.052],[.142,1.61,.055,1],[.13,1.585,.05,1],[.118,1.5,.01,1]]){
  const row=[];for(let j=0;j<=24;j++){const a=j/24*Math.PI*2,front=(1+Math.cos(a))/2;row.push(vertex(V(Math.sin(a)*r*1.05,Math.cos(a)*r*.98-.006+.02*front,y-dip*front*front),inner?'lining':'cloth',j/24,(y-1.45)*4,[chest,0,0,0],[1,0,0,0]))}rings.push(row)
 }
 for(let i=1;i<rings.length;i++)for(let j=1;j<=24;j++){const [a,b,c,d]=[rings[i-1][j-1],rings[i-1][j],rings[i][j-1],rings[i][j]];ids.push(a,b,c,b,d,c)}
 // One continuous EOD shell, flared at the nape. Split the UVs along
 // the painted center stripe while keeping the edge vertices coincident.
 const head=meshes[0].skeleton.bones.findIndex(b=>b.name==='head');
 const dome=[[.166,1.727,.12],[.17,1.746,.113],[.164,1.749,.11],[.157,1.798,.065],[.133,1.837,.031],[.086,1.86,.008],[.04,1.866,0],[0,1.869,0]];
 for(let j=0;j<24;j++){
  const stripe=j===0||j===23||j===11||j===12;
  function ring(i,cell){
   const [r,y,dip]=dome[i],row=[];
   for(const k of [j,j+1]){
    // Widen the stripe's angle as the crown narrows.
    const quadrant=Math.floor(k/6),step=k%6;
    const edge=Math.asin(Math.min(.86,.039/(r||1)));
    const offset=quadrant%2?6-step:step;
    const angle=offset?edge+(offset-1)*(Math.PI/2-edge)/5:0;
    const a=quadrant%2?(quadrant+1)*Math.PI/2-angle:quadrant*Math.PI/2+angle;
    const z=Math.cos(a),back=clamp(.78-z,0,1);
    const p=V(Math.sin(a)*r,z*r*1.11+.004,y-back*dip);
    row.push(vertex(p,cell,k/24,i/7,[head,0,0,0],[1,0,0,0]))
   }
   return row
  }
  for(let i=1;i<dome.length;i++){
   const cell=i===1?'lining':stripe||i===dome.length-1?'team':'cloth';
   const [a,b]=ring(i-1,cell),[c,d]=ring(i,cell);
   ids.push(a,b,c);
   if(i<dome.length-1)ids.push(b,d,c)
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bone,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));g.setIndex(ids);g.computeVertexNormals();
 const cut={suit:g,kept};suitCuts.set(source,cut);return cut
}
let visorParts;
function visor(){
 if(!visorParts){
  const glass=[],rim=sculpt(3),tint=0x2b2d28,n=16,at=(a,y,r)=>[Math.sin(a)*r*.94,y,Math.cos(a)*r+.012];
  const arc=1.32,rows=[[.158,.186],[.09,.196],[.02,.194],[-.052,.18]],row=rows.map(([y,r],i)=>Array.from({length:n+1},(_,j)=>at((j/n*2-1)*arc*(i===3?.8:1),y+(i===3?.03*Math.abs(j/n*2-1)**3:0),r)));
  for(let i=1;i<row.length;i++)for(let j=1;j<=n;j++)glass.push(...row[i-1][j-1],...row[i][j-1],...row[i-1][j],...row[i-1][j],...row[i][j-1],...row[i][j]);
  for(let j=1;j<=n;j++){rim.bar(row[0][j-1],row[0][j],.022,tint);rim.bar(row[3][j-1],row[3][j],.008,tint)}
  for(const q of [0,n]){for(let i=1;i<4;i++)rim.bar(row[i-1][q],row[i][q],.009,tint);const s=q?1:-1;rim.geo(sceneryBall,s*.142,.135,.03,.03,.05,.05,0x3b3d35);rim.bar([s*.14,.14,.03],row[0][q],.018,tint)}
  for(const s of [-1,1]){
   for(const [x,w,d,c] of [[.152,.046,.119,tint],[.179,.018,.095,0x887854],[.191,.01,.053,0x3a392d],[.198,.008,.021,0xc49a58]])
    rim.geo(sceneryRod,x*s,.101,.012,d,w,d,c,0,0,Math.PI/2);
   rim.bar([s*.174,.108,.027],[s*.154,.158,.086],.019,0x5c523a);
   for(let j=0;j<3;j++)rim.box(s*.154,.163,-.044-j*.016,.012,.035,.008,tint,-.18,0,0)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(glass,3));g.computeVertexNormals();
  visorParts={g,rim,m:new T.MeshStandardMaterial({color:0xbcd0c6,transparent:true,opacity:.24,roughness:.12,metalness:.1,side:T.DoubleSide,depthWrite:false})}
 }
 const v=new T.Group();v.name='Visor';
 const pane=new T.Mesh(visorParts.g,visorParts.m);pane.renderOrder=2;v.add(pane);visorParts.rim.mesh(v);return v
}
function bombSuit(u){
 u.bones.chest.remove(u.bones.chest.getObjectByName('Field harness'));
 const roll=u.bones.chest.getObjectByName('Canvas roll');if(roll)roll.parent.remove(roll);
 removeHelmet(u);
 const meshes=[];u.model.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)});
 const {suit,kept}=cutSuit(meshes);
 meshes.forEach((m,i)=>m.geometry=kept[i]);
 const m=new T.SkinnedMesh(suit,suitMaterial(u.enemy));m.name='Bomb suit';m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
 meshes[0].parent.add(m);m.bind(meshes[0].skeleton,meshes[0].bindMatrix);
 u.bones.head.add(visor());u.model.scale.set(1.05,1.03,1.05)
}
