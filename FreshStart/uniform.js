'use strict';
// Every soldier's clothing above the boots. The original model painted its
// collar, straps and pads onto one stretched texture; here they are cut as
// separate pieces that follow the body, so each keeps its edge up close.
// Heights and widths are metres on the unposed soldier, who faces +z.
const uniformCells={},uniformPaint=new Map(),uniformCuts=new Map();
const uniformW=2048,uniformH=1024;
const uniformCloth={rifle:'#74703a',medic:'#8f9270',gunner:'#5b5a33',commander:'#a78a55',scout:'#97804e',engineer:'#8a6538'};
const uniformLegs={rifle:'#74703a',medic:'#6f6f45',gunner:'#5b5a33',commander:'#6b5a38',scout:'#8b7a4c',engineer:'#6a683a'};
{
 const roles=Object.keys(uniformCloth);
 roles.forEach((r,i)=>{uniformCells[r]=[i*256,0,256,256];uniformCells[r+' legs']=[i*256,256,256,256]});
 uniformCells.vest=[1536,0,256,256];uniformCells.scarf=[1792,0,256,256];uniformCells.skin=[1536,256,256,256];uniformCells.pack=[1792,256,256,256];
 ['web','black','leather','brass','steel','plate','patch','canvas','shell','white','cross','tee','glove','ribbon','lens','rubber','wood','dark','team','blade'].forEach((k,i)=>uniformCells[k]=[i%16*128,512+Math.floor(i/16)*128,128,128]);
 ['suit','molle','panel','guard'].forEach((k,i)=>uniformCells[k]=[i*256,768,256,256])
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
function uniformMaterial(enemy,source){
 if(uniformPaint.has(enemy))return uniformPaint.get(enemy);
 const c=document.createElement('canvas');c.width=uniformW;c.height=uniformH;
 const g=c.getContext('2d'),roll=sceneryRandom(41),team=enemy?'#2b7fe0':'#dc2a1c',deep=enemy?'#1b559e':'#96180f',pale=enemy?'#6db0ff':'#ff6a55';
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
 // Cloth takes its brushwork from the original trousers, whatever its color.
 const old=source?.image,copy=(from,cell,color,depth)=>{
  const [x,y,w,h]=uniformCells[cell];g.fillStyle=color;g.fillRect(x,y,w,h);
  if(!old||typeof Image==='undefined')return;
  g.drawImage(old,...from,x,y,w,h);
  const px=g.getImageData(x,y,w,h),d=px.data,t=rgb(color);let mean=0;
  for(let i=0;i<d.length;i+=4)mean+=d[i]*.35+d[i+1]*.6+d[i+2]*.05;mean/=d.length/4;
  for(let i=0;i<d.length;i+=4){const l=clamp((d[i]*.35+d[i+1]*.6+d[i+2]*.05)/mean,.5,1.5);for(let k=0;k<3;k++)d[i+k]=Math.min(255,t[k]*(1+(l-1)*depth))}
  g.putImageData(px,x,y)
 };
 for(const r of Object.keys(uniformCloth)){copy([676,470,320,150],r,uniformCloth[r],.42);copy([660,330,358,345],r+' legs',uniformLegs[r],.8)}
 const clip=(k,draw)=>{const [x,y,w,h]=uniformCells[k];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);draw(w,h);g.restore()};
 const grain=(w,h,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=(i%2?'rgba(255,246,214,':'rgba(18,14,8,')+a+')';g.fillRect(roll()*w,roll()*h,2+roll()*8,1+roll()*2)}};
 const flat=(k,color,n=120,a=.08)=>clip(k,(w,h)=>{g.fillStyle=color;g.fillRect(0,0,w,h);grain(w,h,n,a)});
 copy([676,470,320,150],'suit','#66724a',.5);copy([676,470,320,150],'molle','#5b6641',.35);copy([676,470,320,150],'guard','#6d774c',.35);
 // The scout's shirt and trousers are blotched to break up the outline.
 for(const k of ['scout','scout legs'])clip(k,(w,h)=>{for(let i=0;i<46;i++){g.fillStyle=['#5c5a30b8','#6e4a28b0','#c0a873a0','#403f26a0'][i%4];const x=roll()*w,y=roll()*h,r=9+roll()*20;g.beginPath();for(let j=0;j<=9;j++){const a=j/9*Math.PI*2,q=r*(.55+.6*roll());g.lineTo(x+Math.cos(a)*q*1.35,y+Math.sin(a)*q*.7)}g.fill()}});
 // Quilted body armor.
 clip('vest',(w,h)=>{g.fillStyle='#474b30';g.fillRect(0,0,w,h);grain(w,h,500,.06);for(let y=0;y<h;y+=32){g.fillStyle='#2b2e1d';g.fillRect(0,y,w,4);g.fillStyle='#ffffff1a';g.fillRect(0,y+5,w,3)}for(let x=0;x<w;x+=64){g.fillStyle='#2b2e1d88';g.fillRect(x,0,3,h)}});
 clip('scarf',(w,h)=>{g.fillStyle='#b9a274';g.fillRect(0,0,w,h);g.strokeStyle='#5b4a2ecc';g.lineWidth=3;for(let i=-h;i<w;i+=22){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke();g.beginPath();g.moveTo(i+h,0);g.lineTo(i,h);g.stroke()}grain(w,h,500,.09)});
 clip('skin',(w,h)=>{g.fillStyle='#e58a4e';g.fillRect(0,0,w,h);for(let i=0;i<90;i++){g.fillStyle=i%2?'#ffad6a26':'#a8522626';g.beginPath();g.ellipse(roll()*w,roll()*h,14+roll()*30,7+roll()*14,roll()*3,0,7);g.fill()}});
 flat('web','#b98c4a',200);clip('web',(w,h)=>{g.fillStyle='#7c5a2c';g.fillRect(0,0,9,h);g.fillRect(w-9,0,9,h);g.fillStyle='#ffe3a455';for(let y=2;y<h;y+=10){g.fillRect(14,y,3,5);g.fillRect(w-17,y,3,5)}});
 flat('black','#23241f',150);clip('black',(w,h)=>{g.fillStyle='#ffffff18';for(let y=0;y<h;y+=8)g.fillRect(0,y,w,2)});
 flat('leather','#6d3c1f',160,.1);flat('brass','#d9a441',60,.12);flat('steel','#4a4d4c',60,.1);flat('canvas','#a58550',260,.09);flat('shell','#b3271c',50,.1);flat('white','#e9e2cd',100,.05);flat('tee','#5a5a38',160);
 flat('glove','#3a3227',160);flat('rubber','#2c2d2b',60);flat('wood','#9a6a38',150,.12);flat('dark','#3a3524',120);flat('team',team,160,.08);flat('blade','#a9adab',40,.1);flat('lens','#27433f',20,.08);
 clip('cross',(w,h)=>{g.fillStyle='#e9e2cd';g.fillRect(0,0,w,h);g.fillStyle='#3f7a45';g.fillRect(w*.39,h*.16,w*.22,h*.68);g.fillRect(w*.16,h*.39,w*.68,h*.22)});
 // Bomb suit: scuffed cloth, rows of cut webbing, black front armor and slotted shin guards.
 for(const k of ['suit','molle','guard'])clip(k,(w,h)=>{for(let i=0;i<26;i++){g.fillStyle=['#c2a06a2e','#2c301c3c','#8d96603a'][i%3];g.beginPath();g.ellipse(roll()*w,roll()*h,8+roll()*34,4+roll()*13,roll()*3,0,7);g.fill()}grain(w,h,420,.1)});
 clip('suit',(w,h)=>{g.lineWidth=2;for(const y of [64,192]){g.strokeStyle='#3a4128';g.beginPath();g.moveTo(0,y);g.bezierCurveTo(80,y+7,170,y-7,w,y);g.stroke();g.setLineDash([6,4]);g.strokeStyle='#b7b98680';g.beginPath();g.moveTo(0,y+5);g.bezierCurveTo(80,y+12,170,y-2,w,y+5);g.stroke();g.setLineDash([])}});
 clip('molle',(w,h)=>{for(let j=0;j<7;j++){const y=20+j*35;g.fillStyle='#8a8a5a';g.fillRect(0,y-8,w,17);g.fillStyle='#00000040';g.fillRect(0,y+9,w,4);for(let i=0;i<8;i++){g.fillStyle='#262b1a';g.fillRect(8+i*32,y-3,21,6)}}});
 clip('guard',(w,h)=>{g.strokeStyle='#3c4329';g.lineWidth=14;g.strokeRect(0,0,w,h);g.setLineDash([9,7]);g.lineWidth=2;g.strokeStyle='#c3c08a';g.strokeRect(15,15,w-30,h-30);g.setLineDash([]);for(let j=0;j<5;j++)for(const x of [62,142]){g.fillStyle='#282d1b';g.fillRect(x,38+j*40,50,17);g.fillStyle='#ffffff30';g.fillRect(x,55+j*40,50,3)}});
 clip('panel',(w,h)=>{g.fillStyle='#26272a';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=5){g.fillStyle=y%10?'#ffffff0b':'#0000002a';g.fillRect(0,y,w,2)}for(let i=0;i<40;i++){g.fillStyle=i%2?'#b99b6c1c':'#dfe2e41a';g.beginPath();g.ellipse(roll()*w,h*(.35+.65*roll()),6+roll()*30,3+roll()*12,roll()*3,0,7);g.fill()}g.setLineDash([7,5]);g.lineWidth=2;g.strokeStyle='#777a74';g.strokeRect(9,9,w-18,h-18);g.setLineDash([]);g.fillStyle='#4a4c4a';for(const y of [84,168]){g.fillRect(0,y,w,20);g.fillStyle='#8f918a';g.fillRect(w*.42,y-3,w*.16,26);g.fillStyle='#232423';g.fillRect(w*.46,y+3,w*.08,14);g.fillStyle='#4a4c4a'}});
 clip('ribbon',(w,h)=>{['#c8402c','#e8d9a8','#2f5a9c','#e0a638','#3f7a45','#c8402c','#e8d9a8','#6b3f8c'].forEach((q,i)=>{g.fillStyle=q;g.fillRect(i*w/8,0,w/8+1,h)})});
 // Padded armor plate: a stitched border, cut-outs and a pair of raised panels.
 clip('plate',(w,h)=>{
  g.fillStyle=team;g.fillRect(0,0,w,h);grain(w,h,170,.09);
  g.strokeStyle=deep;g.lineWidth=9;g.strokeRect(3,3,w-6,h-6);g.setLineDash([5,4]);g.lineWidth=1.6;g.strokeStyle=pale;g.strokeRect(12,12,w-24,h-24);g.setLineDash([]);
  g.fillStyle=deep;for(const s of [0,1]){const X=x=>s?w-x:x;for(const p of [[[18,44],[33,22],[33,58]],[[18,62],[33,78],[18,92]]]){g.beginPath();for(const [x,y] of p)g.lineTo(X(x),y);g.fill()}}
  g.fillRect(39,17,50,h-34);g.fillStyle=team;g.fillRect(42,20,20,h-40);g.fillRect(66,20,20,h-40);g.fillStyle=pale+'66';g.fillRect(42,20,20,3);g.fillRect(66,20,20,3)
 });
 // Cloth badge: a black border, the team's field and a plain device.
 clip('patch',(w,h)=>{
  g.fillStyle='#16140f';g.fillRect(0,0,w,h);const shield=k=>{g.beginPath();g.moveTo(w*(.5-k*.5),h*(.5-k*.5));g.lineTo(w*(.5+k*.5),h*(.5-k*.5));g.lineTo(w*(.5+k*.5),h*.52);g.quadraticCurveTo(w*(.5+k*.47),h*.8,w*.5,h*(.5+k*.5));g.quadraticCurveTo(w*(.5-k*.47),h*.8,w*(.5-k*.5),h*.52);g.closePath()};
  g.fillStyle=team;shield(.84);g.fill();g.strokeStyle='#f1e2b4';g.lineWidth=3;shield(.74);g.stroke();g.fillStyle='#f4e6b8';
  if(enemy)for(let i=0;i<3;i++){const y=34+i*19;g.beginPath();g.moveTo(34,y+16);g.lineTo(64,y);g.lineTo(94,y+16);g.lineTo(94,y+26);g.lineTo(64,y+10);g.lineTo(34,y+26);g.fill()}
  else{g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?12:29;g.lineTo(64+Math.sin(a)*r,58-Math.cos(a)*r)}g.fill()}
 });
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.flipY=false;map.anisotropy=4;
 const m=new T.MeshStandardMaterial({map,roughness:.88,skinning:true,side:T.DoubleSide});m.name='Uniform';
 uniformPaint.set(enemy,m);return m
}
// A tailor collects skinned triangles. Pieces are laid over the body it cut first.
function tailor(names,build={}){
 const pos=[],uvs=[],bone=[],weight=[],ids=[],index=n=>names.indexOf(n);
 const t={pos,uvs,bone,weight,ids,build};
 const fold=v=>1-Math.abs((v%2+2)%2-1),side=(n,s)=>index(n+(s>0?'L':'R'));
 const skin=(...q)=>{const a=q.filter(v=>v[1]>.001).slice(0,4),sum=a.reduce((n,v)=>n+v[1],0);while(a.length<4)a.push([0,0]);return a.map(v=>[v[0],v[1]/sum])};
 const vertex=t.vertex=(p,cell,u,v,s)=>{const [a,b,w,h]=uniformCells[cell],e=2;pos.push(p.x,p.y,p.z);uvs.push((a+e+clamp(u,0,1)*(w-2*e))/uniformW,(b+e+clamp(v,0,1)*(h-2*e))/uniformH);for(const q of s){bone.push(q[0]);weight.push(q[1])}return pos.length/3-1};
 const grid=t.grid=rows=>{for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++)ids.push(rows[i-1][j-1],rows[i][j-1],rows[i-1][j],rows[i-1][j],rows[i][j-1],rows[i][j])};
 // The trunk bends between hips, waist and chest.
 const trunk=t.trunk=y=>{const a=smooth((y-.94)/.15),b=smooth((y-1.1)/.2);return skin([index('pelvis'),1-a],[index('spine'),a*(1-b)],[index('chest'),a*b])};
 t.rigid=(name,s)=>[[s?side(name,s):index(name),1],[0,0],[0,0],[0,0]];
 // Trunk outline as height, half width, depth in front, depth behind.
 const wide=build.wide||1,deep=build.deep||1,rows=[[.862,.219,.146,.128],[.93,.209,.146,.128],[1.0,.193,.14,.117],[1.07,.183,.135,.111],[1.16,.193,.145,.114],[1.24,.211,.158,.121],[1.32,.23,.167,.13],[1.375,.238,.165,.136],[1.42,.232,.15,.134],[1.456,.205,.124,.124],[1.49,.156,.099,.109],[1.52,.112,.083,.095],[1.55,.088,.075,.083]].map(([y,w,f,b])=>{
  const chest=smooth((y-1.08)/.2)*(1-smooth((y-1.45)/.08));
  return [y,w*(1+(wide-1)*(y>1.45?1-smooth((y-1.45)/.1):1)),f*(1+(deep-1)*chest)+(build.belly||0)*Math.max(0,1-Math.abs(y-1.13)/.17),b*(1+(deep-1)*chest*.6)]
 });
 const row=t.row=y=>{let i=1;while(i<rows.length-1&&rows[i][0]<y)i++;const a=rows[i-1],b=rows[i],k=clamp((y-a[0])/(b[0]-a[0]),0,1);return a.map((v,n)=>v+(b[n]-v)*k)};
 // Angle runs from the breastbone toward the left arm.
 const body=t.body=(a,y,gap=0)=>{
  const [,w,f,b]=row(y),s=Math.sin(a),c=Math.cos(a),e=.84,x=Math.sign(s)*Math.abs(s)**e*(w+gap),d=c>0?f:b;
  let z=Math.sign(c)*Math.abs(c)**e*(d+gap);
  if(c>0)z+=.011*(build.pecs??1)*Math.exp(-(((Math.abs(x)-.085)/.06)**2)-((y-1.355)/.055)**2);
  return new T.Vector3(x,y,z)
 };
 // The cloth tile turns back on itself at the waist, on a row of the trunk.
 const weave=y=>clamp(y<1.16?(1.16-y)/.3:(y-1.16)/.39,0,1);
 const solid=[];
 t.wrap=(cell,y0,y1,gap,{ny=6,na=36,a0=0,a1=Math.PI*2,tile=3.6,edge=true,shape}={})=>{
  const list=[],ring=(y,g,v)=>Array.from({length:na+1},(_,j)=>{const a=a0+(a1-a0)*j/na,h=shape?shape(a,y):y,p=body(a,h,g);return vertex(p,cell,fold(a/Math.PI*3),fold(v),trunk(h))});
  if(edge)list.push(ring(y0,-.004,0));for(let i=0;i<=ny;i++){const y=y0+(y1-y0)*i/ny;list.push(ring(y,gap,(y-y0)*tile))}if(edge)list.push(ring(y1,-.004,(y1-y0)*tile));grid(list);return list
 };
 t.shirt=cell=>{const list=rows.map(([y])=>Array.from({length:37},(_,j)=>{const a=j/36*Math.PI*2;return vertex(body(a,y),cell,fold(a/Math.PI*3),weave(y),trunk(y))}));grid(list);
  for(let i=1;i<list.length;i++)for(let j=1;j<37;j++){const P=k=>new T.Vector3(pos[k*3],pos[k*3+1],pos[k*3+2]),[a,b,c,d]=[list[i-1][j-1],list[i-1][j],list[i][j-1],list[i][j]].map(P);solid.push([a,c,b],[b,c,d])}};
 // Where a ray from inside the trunk leaves it.
 const leave=(o,d)=>{let best=0;const e=new T.Vector3(),f=new T.Vector3(),h=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3();for(const [a,b,c] of solid){e.subVectors(b,a);f.subVectors(c,a);h.crossVectors(d,f);const n=e.dot(h);if(Math.abs(n)<1e-9)continue;r.subVectors(o,a);const u=r.dot(h)/n;if(u<-1e-4||u>1.0001)continue;q.crossVectors(r,e);const v=d.dot(q)/n;if(v<-1e-4||u+v>1.0001)continue;const k=f.dot(q)/n;if(k>best)best=k}return best||.1};
 // A sling runs over the shoulder: turn 0 is straight ahead, a quarter turn is
 // up, a half turn is straight back. across(turn) gives its sideways position.
 const over=t.over=(turn,x,gap,y=1.3)=>{const a=turn*Math.PI*2,d=new T.Vector3(0,Math.sin(a),Math.cos(a)),o=new T.Vector3(x,y,0);return o.addScaledVector(d,leave(o,d)+gap)};
 t.sling=(cell,across,from,to,width,thick,{n=30,gap=.002,y=1.3,tile=8}={})=>{
  const path=[],edge=[];
  for(let i=0;i<=n;i++){
   const k=from+(to-from)*i/n,x=across(k),dx=(across(k+.004)-across(k-.004))/.008,run=Math.hypot(1,dx/1.1),half=width/2*run;
   const at=(q,g)=>over(k,x+q*half,g,y);
   path.push([at(-1,gap+thick),at(0,gap+thick*1.15),at(1,gap+thick)]);edge.push([at(-1,-.002),at(1,-.002)])
  }
  let l=0;const v=path.map((p,i)=>l+=i?p[1].distanceTo(path[i-1][1]):0);
  grid(path.map((p,i)=>p.map((q,j)=>vertex(q,cell,j/2,fold(v[i]*tile),trunk(q.y)))));
  for(const s of [0,1])grid(path.map((p,i)=>[p[s*2],edge[i][s]].map((q,j)=>vertex(q,cell,s?.97:.03,fold(v[i]*tile),trunk(q.y)))));
  return path
 };
 // The frame of a sling at one point, for buckles, rounds and clips.
 t.onSling=(across,turn,gap,y=1.3)=>{
  const p=over(turn,across(turn),gap,y),a=over(turn+.012,across(turn+.012),gap,y),b=over(turn-.012,across(turn-.012),gap,y),along=a.sub(b).normalize();
  const q=over(turn,across(turn)+.02,gap,y).sub(over(turn,across(turn)-.02,gap,y)),out=q.cross(along).normalize();if(out.dot(new T.Vector3(0,p.y-1.3,p.z))<0)out.negate();
  return {p,m:new T.Matrix4().makeBasis(along.clone().cross(out).normalize(),along,out)}
 };
 // Cloth laid on the chest or back between two side lines.
 t.sheet=(cell,y0,y1,left,right,gap,{ny=6,nx=5,back=false,thick=.004,uv,skinOf=trunk}={})=>{
  const at=(u,v,g)=>{const y=y0+(y1-y0)*v,x=left(v)+(right(v)-left(v))*u,o=new T.Vector3(x,y,0),d=new T.Vector3(0,0,back?-1:1);return o.addScaledVector(d,leave(o,d)+g)};
  const list=[];
  for(let i=0;i<=ny;i++)list.push(Array.from({length:nx+1},(_,j)=>{const p=at(j/nx,i/ny,gap+thick);return vertex(p,cell,uv?j/nx:fold(p.x*3.6),uv?1-i/ny:weave(p.y),skinOf(p.y))}));grid(list);
  for(const run of [Array.from({length:ny+1},(_,i)=>[0,i/ny]),Array.from({length:ny+1},(_,i)=>[1,i/ny]),Array.from({length:nx+1},(_,j)=>[j/nx,0]),Array.from({length:nx+1},(_,j)=>[j/nx,1])])
   grid(run.map(([u,v])=>[gap+thick,-.003].map(g=>{const p=at(u,v,g);return vertex(p,cell,uv?u:fold(p.x*3.6),uv?1-v:weave(p.y),skinOf(p.y))})))
 };
 const cube=[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]];
 // A box with an optional narrower far side, placed by a matrix.
 t.box=(m,x,y,z,w,h,d,cell,s,{taper=0,turn}={})=>{
  const M=turn?m.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn))):m.clone().multiply(new T.Matrix4().makeTranslation(x,y,z));
  for(const n of cube){
   const N=new T.Vector3(...n),U=n[1]?new T.Vector3(1,0,0):new T.Vector3(n[2],0,-n[0]),W=N.clone().cross(U);
   const r=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>{const p=N.clone().addScaledVector(U,a).addScaledVector(W,b),k=p.z>0?1-taper:1;p.set(p.x*w/2*k,p.y*h/2*k,p.z*d/2).applyMatrix4(M);return vertex(p,cell,(a+1)/2,(b*(n[1]?1:-1)+1)/2,typeof s==='function'?s(p):s)});
   ids.push(r[0],r[1],r[2],r[1],r[3],r[2])
  }
 };
 // A round bar through radii at distances along a direction.
 t.turned=(o,dir,list,cell,s,n=8,across=1)=>{
  const D=dir.clone().normalize(),A=new T.Vector3(Math.abs(D.y)>.9?1:0,Math.abs(D.y)>.9?0:1,0).cross(D).normalize(),B=D.clone().cross(A);
  grid(list.map(([k,r],i)=>Array.from({length:n+1},(_,j)=>{const a=j/n*Math.PI*2,p=o.clone().addScaledVector(D,k).addScaledVector(A,Math.cos(a)*r*across).addScaledVector(B,Math.sin(a)*r);return vertex(p,cell,fold(j/n*2),i/(list.length-1||1),typeof s==='function'?s(p):s)})))
 };
 // Arms hang a little away from the body.
 const S=[.252,1.424,0],E=[.385,1.192,0],H=[.49,.998,.008],arm=build.arm||1;
 const arms=t.arms=[-1,1].map(s=>{const a=new T.Vector3(S[0]*s,S[1],S[2]),b=new T.Vector3(E[0]*s,E[1],E[2]),c=new T.Vector3(H[0]*s,H[1],H[2]),d=b.clone().sub(a),e=c.clone().sub(b),L=d.length(),F=e.length();d.normalize();e.normalize();return {s,a,b,c,d,e,L,F}});
 const armSkin=(q,k,out)=>{const c=index('chest'),u=side('upper_arm',q.s),f=side('forearm',q.s),h=side('hand',q.s);
  const fore=smooth((k-q.L+.045)/.09),hand=smooth((k-q.L-q.F+.03)/.05),top=(1-smooth((k+.055)/.085))*(.6-.4*out);return skin([c,Math.max(0,top)],[u,(1-top)*(1-fore)],[f,fore*(1-hand)],[h,hand])};
 // Distance along the arm from the shoulder joint, and an angle from its outer side.
 const limb=t.limb=(q,k,ang,r)=>{
  const bend=smooth((k-q.L+.05)/.1),dir=q.d.clone().lerp(q.e,bend).normalize();
  const o=new T.Vector3(-dir.y*q.s,dir.x*q.s,0).normalize(),f=new T.Vector3(0,0,1);f.addScaledVector(dir,-f.dot(dir)).normalize();
  const c=k<q.L?q.a.clone().addScaledVector(q.d,k):q.b.clone().addScaledVector(q.e,k-q.L);
  return c.addScaledVector(o,Math.cos(ang)*r).addScaledVector(f,Math.sin(ang)*r*1.06)
 };
 const radius=(list,k)=>{let i=1;while(i<list.length-1&&list[i][0]<k)i++;const a=list[i-1],b=list[i],m=clamp((k-a[0])/(b[0]-a[0]),0,1);return a[1]+(b[1]-a[1])*m};
 const muscle=[[-.05,.02],[-.02,.05],[.02,.061],[.07,.059],[.12,.052],[.18,.051],[.235,.05],[.263,.05],[.29,.054],[.33,.056],[.38,.05],[.43,.04],[.47,.033],[.5,.031]].map(([k,r])=>[k,r*arm]);
 const sleeveCut=[[-.061,.004],[-.056,.025],[-.042,.043],[-.018,.0585],[.015,.0665],[.055,.0675],[.1,.065],[.15,.064],[.2,.064],[.24,.063],[.3,.066],[.36,.062],[.42,.053],[.48,.043]].map(([k,r])=>[k,r*(1+(arm-1)*.9)]);
 t.sleeveAt=k=>radius(sleeveCut,k);
 t.sleeve=(cell,length,cuff=cell)=>{
  for(const q of arms){
   const ks=sleeveCut.map(v=>v[0]).filter(k=>k<length-.02).concat(length),n=18;
   const ring=(k,r,c,v)=>Array.from({length:n+1},(_,j)=>{const a=j/n*Math.PI*2,wr=k>.05?.0022*Math.sin(k*105+a*2+q.s):0;return vertex(limb(q,k,a,r+wr),c,fold(j/9),(v+.07)/.56,armSkin(q,k,Math.cos(a)))});
   grid(ks.map(k=>ring(k,radius(sleeveCut,k),cell,k)));
   // Turned-up cuff.
   const r=radius(sleeveCut,length);grid([ring(length-.034,r-.001,cuff,.1),ring(length-.032,r+.0055,cuff,.1),ring(length,r+.0055,cuff,.2),ring(length+.001,r-.012,cuff,.21)])
  }
 };
 t.bare=(from,cell='skin',to=.5)=>{for(const q of arms)grid(muscle.map(v=>v[0]).filter(k=>k>from&&k<to).concat(from,to).sort((a,b)=>a-b).map(k=>Array.from({length:15},(_,j)=>{const a=j/14*Math.PI*2,bulge=1+.07*Math.cos(a-2.4)*Math.exp(-(((k-.13)/.06)**2));return vertex(limb(q,k,a,radius(muscle,k)*bulge),cell,fold(j/7),k*1.9,armSkin(q,k,0))})))};
 // A band around the arm, over whatever lies `gap` above the sleeve.
 t.band=(cell,k0,k1,gap,{a0=0,a1=Math.PI*2,n=20,only,bare=false}={})=>{for(const q of arms){if(only&&only!==q.s)continue;const list=bare?muscle:sleeveCut,at=(k,g)=>Array.from({length:n+1},(_,j)=>{const a=a0+(a1-a0)*j/n;return vertex(limb(q,k,a,radius(list,k)+(typeof gap==='function'?gap(Math.atan2(Math.sin(a),Math.cos(a))):gap)+g),cell,k===k0?.1:.9,fold(j/3),armSkin(q,k,Math.cos(a)))});grid([at(k0,-.008),at(k0,0),at(k1,0),at(k1,-.008)])}};
 // Armor strapped over the shoulder and upper arm, clipped at the top corners.
 const plateHalf=v=>v<.3?.034+.024*(v/.3):.058+.003*(v-.3);
 const plateAt=(q,u,v,lift)=>{const k=-.057+.15*v,r=radius(sleeveCut,Math.max(k,-.024)),x=u*plateHalf(v)*(1+(arm-1)*.8);const o=limb(q,k,0,r-.0035-.32*x*x/r+lift);o.z+=x;return o};
 t.plates=()=>{
  const gap=.009,thick=.013;
  for(const q of arms){
   const s=t.rigid('upper_arm',q.s),n=8;
   grid(Array.from({length:n+1},(_,i)=>Array.from({length:n+1},(_,j)=>{const u=j/n*2-1,v=i/n,e=Math.max(Math.abs(u),Math.abs(v*2-1));return vertex(plateAt(q,u,v,gap+thick*(1-.4*e**6)),'plate',(u*plateHalf(v)/.061+1)/2,v,s)})));
   for(const run of [Array.from({length:n+1},(_,i)=>[-1,i/n]),Array.from({length:n+1},(_,i)=>[1,i/n]),Array.from({length:n+1},(_,j)=>[j/n*2-1,0]),Array.from({length:n+1},(_,j)=>[j/n*2-1,1])])grid(run.map(([u,v])=>[gap+thick*.6,-.002].map(g=>vertex(plateAt(q,u,v,g),'black',.5,.5,s))));
   // The strap that hangs it from the harness, and the one round the arm.
   const c=index('chest'),a=side('upper_arm',q.s),end=over(.25,q.s*.118,.004),top=plateAt(q,0,.2,gap+thick+.003),mid=[top,plateAt(q,0,-.02,gap+thick+.002),new T.Vector3(q.s*.232*wide,1.482,0),new T.Vector3(q.s*.185*wide,1.494,-.001),end];
   const path=[];for(let i=1;i<mid.length;i++)for(let j=0;j<3;j++)path.push([mid[i-1].clone().lerp(mid[i],j/3),(i-1+j/3)/(mid.length-1)]);path.push([end,1]);
   const lie=path.map(([p,k])=>{if(k<=.3)return p;const o=new T.Vector3(p.x,1.3,0),y=1.3+leave(o,new T.Vector3(0,1,0));const cap=q.s*p.x<.3?limb(q,-.055,0,.012).y:0;p.y=Math.max(p.y,y+.005);return p});
   const sk=k=>{const m=smooth((k-.15)/.6);return skin([a,1-m],[c,m])};
   for(const [d,e] of [[0,-.0035]])grid(path.map(([p,k],i)=>[[-1,e],[-1,0],[1,0],[1,e]].map(([z,y],j)=>vertex(lie[i].clone().add(new T.Vector3(0,y,z*.0145)),'black',j/3,fold(i/3),sk(k)))));
   const m=new T.Matrix4().makeTranslation(lie[7].x,lie[7].y+.004,lie[7].z);t.box(m,0,0,0,.026,.007,.04,'steel',sk(.6),{turn:[0,0,-q.s*.35]})
  }
  t.band('black',.05,.074,a=>{const z=Math.abs(Math.sin(a))*radius(sleeveCut,.07)*1.06;return Math.cos(a)>0&&z<.062*(1+(arm-1)*.8)?gap+thick+.003-.0035-.32*z*z/.07+radius(sleeveCut,.07)*(1/Math.max(.6,Math.cos(a))-1)*.0+.5*z*z/.07*.36:.004},{n:28})
 };
 // A flat cloth badge.
 t.patches=(k0=.03,k1=.112,half=.036)=>{for(const q of arms){const n=8;grid(Array.from({length:n+1},(_,i)=>{const v=i/n,w=v<.5?1:Math.sqrt(Math.max(0,1-((v-.5)/.5)**2.1))*.98+.02*(1-v);return Array.from({length:7},(_,j)=>{const u=(j/6*2-1)*w,k=k0+(k1-k0)*v,r=radius(sleeveCut,k),a=u*half/r;return vertex(limb(q,k,a,r+.0045),'patch',(u+1)/2,v,armSkin(q,k,1))})}))}};
 t.neck=()=>{const s=y=>{const a=smooth((y-1.46)/.07),b=smooth((y-1.54)/.06);return skin([index('chest'),1-a],[index('neck'),a*(1-b)],[index('head'),a*b])};grid([[1.45,.105,.088,.095],[1.485,.09,.074,.086],[1.515,.0785,.062,.077],[1.55,.074,.057,.072],[1.59,.073,.055,.07],[1.63,.069,.047,.066]].map(([y,w,f,b])=>Array.from({length:19},(_,j)=>{const a=j/18*Math.PI*2,c=Math.cos(a),x=Math.sin(a)*w*(build.neck||1);
   // The windpipe and the two cords beside it.
   const z=c*(c>0?f:b)+.005*Math.exp(-((x/.013)**2))*(c>0?1:0)*smooth((y-1.49)/.03)*(1-smooth((y-1.575)/.03));return vertex(new T.Vector3(x,y,z),'skin',fold(j/9),fold(y*4),s(y))})))};
 // A shirt collar: a stand around the neck, turned down into two points.
 t.collar=(cell,{open=.42,drop=.05,rise=1.556,flare=.03,point=.03}={})=>{
  const n=26,c=index('chest'),s=skin([c,.8],[index('neck'),.2]),inside=[],top=[],lip=[],low=[];
  for(let j=0;j<=n;j++){
   const k=j/n*2-1,a=k*(Math.PI-open)+Math.PI,front=Math.abs(k)**3,x=Math.sin(a),z=Math.cos(a),back=(1-z)/2;
   const w=.0865,d=z>0?.079:.087,y=rise-.026*(1-back)-.02*front;
   const P=(r,h)=>new T.Vector3(x*(w+r),h,z*(d+r)-.004);
   inside.push(P(-.004,1.497));top.push(P(.002,y));lip.push(P(.009,y-.002));
   const down=y-drop-.012*front,p=P(flare+.008*front,down);
   // Rest the leaf on the shoulders and let the points run down the chest.
   p.z+=front*.012;p.y-=front*point;const o=new T.Vector3(p.x,1.3,p.z*.55),d2=new T.Vector3(p.x-o.x,p.y-o.y,p.z-o.z).normalize(),l=leave(o,d2);if(o.distanceTo(p)<l+.006)p.copy(o).addScaledVector(d2,l+.006);low.push(p)
  }
  const put=(r,v)=>r.map((p,j)=>vertex(p,cell,fold(j/n*4),v,s));
  grid([put(inside,.1),put(top,.3)]);grid([put(top,.3),put(lip,.34)]);grid([put(lip,.34),put(low,.8)]);grid([put(low,.8),put(low.map(p=>p.clone().add(new T.Vector3(-Math.sign(p.x)*.002,-.004,-.004))),.85)])
 };
 // Trouser legs cut straight, tucked over the boot.
 const cut=[[.955,.104],[.88,.108],[.78,.1],[.69,.09],[.617,.084],[.53,.084],[.42,.084],[.3,.081],[.2,.083],[.165,.08]];
 const thigh=y=>{const k=y>.617?clamp((.953-y)/.336,0,1):1,m=y<.617?clamp((.617-y)/.43,0,1):0;return new T.Vector3(.108+.063*k+.011*m,y,.012*k-.012*m)};
 t.leg=(s,y,a,gap=0)=>{const c=thigh(y),r=radius(cut.map(v=>[-v[0],v[1]]),-y)+gap;return new T.Vector3(c.x*s+Math.sin(a)*r,y,c.z+Math.cos(a)*r*1.05)};
 t.legSkin=(s,y)=>{const hip=smooth((y-.86)/.12),shin=smooth((.66-y)/.09),foot=smooth((.2-y)/.05);return skin([index('pelvis'),hip],[side('thigh',s),(1-hip)*(1-shin)],[side('shin',s),shin*(1-foot)],[side('foot',s),foot])};
 t.legs=cell=>{for(const s of [-1,1]){const list=[.97,.92,.87,.82,.77,.72,.68,.65,.62,.59,.55,.49,.42,.35,.28,.22,.175].map((y,i)=>Array.from({length:19},(_,j)=>{const a=j/18*Math.PI*2,p=t.leg(s,y,a,.003*Math.sin(y*70+a*3));if(p.x*s<.004)p.x=.004*s;return vertex(p,cell,fold(j/9*2),clamp(Math.abs(y-.59)/.4,0,1),t.legSkin(s,y))}));grid(list)}};
 // A padded slab over any surface given as (across -1..1, down 0..1, lift).
 t.slab=(on,cell,gap,thick,s,nx=6,ny=6)=>{
  const w=p=>typeof s==='function'?s(p):s;
  grid(Array.from({length:ny+1},(_,i)=>Array.from({length:nx+1},(_,j)=>{const u=j/nx*2-1,v=i/ny,e=Math.max(Math.abs(u),Math.abs(v*2-1)),p=on(u,v,gap+thick*(1-.35*e**5));return vertex(p,cell,(u+1)/2,v,w(p))})));
  for(const run of [Array.from({length:ny+1},(_,i)=>[-1,i/ny]),Array.from({length:ny+1},(_,i)=>[1,i/ny]),Array.from({length:nx+1},(_,j)=>[j/nx*2-1,0]),Array.from({length:nx+1},(_,j)=>[j/nx*2-1,1])])grid(run.map(([u,v])=>[gap+thick*.65,-.004].map(g=>{const p=on(u,v,g);return vertex(p,cell,(u+1)/2,v,w(p))})))
 };
 // A thin pipe along a list of points.
 t.pipe=(points,r,cell,s,n=5)=>grid(points.map((p,i)=>{const d=points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize(),o=p.clone().sub(new T.Vector3(0,1.655,0)).normalize(),b=d.clone().cross(o).normalize();return Array.from({length:n+1},(_,j)=>{const a=j/n*Math.PI*2;return vertex(p.clone().addScaledVector(o,Math.cos(a)*r).addScaledVector(b,Math.sin(a)*r),cell,.5,i/points.length,s)})}));
 t.belt=(cell,y,h,gap=.008)=>t.wrap(cell,y-h/2,y+h/2,gap,{ny:1,tile:12});
 t.finish=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bone,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));g.setIndex(ids);g.computeVertexNormals();if(t.hat)g.userData.hat=i=>t.hat.some(([a,b])=>i>=a&&i<b);return g};
 return t
}
// A sling from one shoulder down to the opposite hip, front and back.
const slant=(s,top,hip)=>k=>s*(-top+(top+hip)*(Math.hypot(k-.25,.03)-.03)/.39);
const placed=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z);
const uniformBuild={
 bazooka:{wide:1.05,deep:1.1,arm:1.16,belly:.012},
 rifle:{},medic:{wide:.95,deep:.96,arm:.92},gunner:{wide:1.0,deep:1.06,arm:1.08,neck:1.08},
 commander:{wide:.96,arm:.96,belly:.012},scout:{wide:.93,deep:.93,arm:.9,neck:.95},engineer:{wide:1,arm:1.04,belly:.006}
};
const uniformKit={
 rifle(t){
  t.shirt('rifle');t.sleeve('rifle',.185);t.bare(.17);tee(t,'tee');t.collar('rifle');shirtFront(t,'rifle');harness(t,'web');t.belt('web',1.066,.05);buckle(t,'brass');t.plates();
  for(const s of [-1,1])clipGrenade(t,s)
 },
 medic(t){
  t.shirt('medic');t.sleeve('medic',.125);t.bare(.11);tee(t,'white');t.collar('medic');shirtFront(t,'medic');t.belt('web',1.066,.045);buckle(t,'brass');t.patches(.012,.088,.036);
  // Two dressing satchels on crossed straps.
  for(const s of [-1,1]){
   const cross=slant(s,.13,.14);
   t.sling('web',cross,-.17,.67,.034,.005,{gap:s>0?.004:.01,n:34,y:1.3});
   const h=t.rigid('pelvis');
   t.box(placed(s*.238,.965,.01,0,0,s*.05),0,0,0,.082,.15,.19,'white',h);t.box(placed(s*.243,1.01,.01,0,0,s*.05),0,0,0,.09,.07,.2,'canvas',h);
   // First-aid cross on each side of the helmet.
   const top=t.pos.length/3,hd=t.rigid('head');t.box(placed(s*.1335,1.722,.012,0,0,s*.3),0,0,0,.006,.056,.056,'cross',hd,{side:true});t.hat=[...(t.hat||[]),[top,t.pos.length/3]];
   t.box(placed(s*.283,.955,.01,0,s*Math.PI/2,0),0,0,0,.085,.085,.006,'cross',h);for(const z of [-.06,.08])t.box(placed(s*.289,1.0,z,0,0,s*.05),0,0,0,.008,.075,.018,'leather',h)
  }
 },
 gunner(t){
  t.shirt('gunner');t.sleeve('gunner',.1);t.bare(.085);tee(t,'tee');
  // Flak vest with a stand-up collar.
  t.wrap('vest',1.085,1.462,.021,{ny:8,tile:3.2});t.wrap('vest',1.06,1.09,.027,{ny:1});
  t.sheet('dark',1.07,1.455,()=>-.012,()=>.012,.024,{nx:2});
  t.collar('vest',{open:.5,drop:.03,rise:1.566,flare:.026,point:.006});
  for(const s of [-1,1])t.sheet('vest',1.13,1.235,()=>s*.115-.043,()=>s*.115+.043,.024,{thick:.018,nx:3,ny:3});
  t.belt('black',1.052,.055,.03);t.plates();
  for(const s of [-1,1])ammoBelt(t,s);
  t.band('leather',.42,.475,.004,{bare:true})
 },
 commander(t){
  t.shirt('commander');t.sleeve('commander',.46);t.bare(.44);tee(t,'white');
  // Officer's jacket: lapels, four pockets, ribbons and a cross belt.
  for(const s of [-1,1]){
   t.sheet('commander',1.225,1.505,v=>s*(.006+.03*v),v=>s*(.012+.105*Math.min(1,v*1.5)*(1-.42*smooth((v-.6)/.4))),.006,{nx:4,ny:9,thick:.006});
   pocket(t,'commander',s*.128,1.262,.082,.082,.004);pocket(t,'commander',s*.125,.945,.105,.09,.005)
  }
  t.collar('commander',{open:.34,drop:.052,flare:.034,point:.012});
  for(const y of [1.19,1.12,1.02,.95])stud(t,'brass',0,y,.008);
  t.sheet('ribbon',1.352,1.376,()=>.095,()=>.158,.008,{uv:true,nx:3,ny:1});
  const cross=slant(1,.13,.16);
  t.sling('leather',cross,-.155,.655,.036,.006,{gap:.007,n:36});t.belt('leather',1.066,.062,.011);buckle(t,'brass',1.06,.016);
  const f=t.onSling(cross,.04,.016);t.box(f.m.clone().setPosition(f.p),0,0,0,.046,.036,.006,'brass',t.trunk(f.p.y));
  t.plates();
  // Map case at the hip.
  const h=t.rigid('pelvis');t.box(placed(.25,.93,-.02,0,0,.06),0,0,0,.045,.19,.2,'leather',h);t.box(placed(.262,.975,-.02,0,0,.06),0,0,0,.04,.1,.206,'wood',h);t.box(placed(.284,.93,-.02,0,0,.06),0,0,0,.006,.03,.03,'brass',h)
 },
 scout(t){
  t.shirt('scout');t.sleeve('scout',.45);t.bare(.43);tee(t,'dark');shirtFront(t,'scout');
  // A net scarf wound twice, with the loose end down the chest.
  const c=t.rigid('chest');
  for(const [y,r,h,tilt] of [[1.497,.121,.022,.1],[1.526,.1,.02,-.12]])t.grid(Array.from({length:7},(_,i)=>Array.from({length:29},(_,j)=>{const a=j/28*Math.PI*2,q=i/6*Math.PI*2,bump=1+.1*Math.sin(a*5+y*90)+.06*Math.sin(a*11),R=r+Math.cos(q)*h*bump;return t.vertex(new T.Vector3(Math.sin(a)*R,y+Math.sin(q)*h*bump*1.05-Math.cos(a)*.014+Math.sin(a)*tilt*.06,Math.cos(a)*R*.94-.004),'scarf',1-Math.abs(j/28*2%2-1)||0,i/6,c)})));
  t.sheet('scarf',1.29,1.5,v=>-.012-.075*v,v=>-.006+.085*v,.008,{nx:4,ny:7,thick:.007});
  // Low-profile chest rig.
  t.sheet('canvas',1.15,1.262,()=>-.165,()=>.165,.006,{nx:9,ny:3,thick:.006});for(const x of [-.115,-.038,.038,.115])t.sheet('canvas',1.155,1.25,()=>x-.031,()=>x+.031,.012,{nx:2,ny:3,thick:.016});
  for(const s of [-1,1])t.sling('black',k=>s*(.118+.012*Math.cos((k-.25)*6)),-.02,.57,.026,.004,{gap:.004});
  // The binoculars hang from a cord that runs up under the scarf.
  for(const s of [-1,1])t.sheet('leather',1.385,1.512,v=>s*(.049+.034*v)-.0055,v=>s*(.049+.034*v)+.0055,.018,{nx:1,ny:7,thick:.004});
  t.belt('black',1.066,.04);t.patches();t.band('black',.44,.47,.003,{bare:true})
 },
 engineer(t){
  t.shirt('engineer');t.sleeve('engineer',.175,'canvas');t.bare(.16);tee(t,'white');t.collar('engineer',{drop:.05});shirtFront(t,'engineer',false);harness(t,'black',.034);t.plates();
  // Twelve-gauge shells in loops, from the right shoulder to the left hip and round the back.
  const cross=slant(1,.118,.172);
  t.sling('leather',cross,-.16,.66,.05,.006,{gap:.01,n:36});
  for(let i=0;i<21;i++){const k=-.145+i*.0385;if(k>.17&&k<.33)continue;const f=t.onSling(cross,k,.026),X=new T.Vector3().setFromMatrixColumn(f.m,0),s=t.trunk(f.p.y);if(X.y<0)X.negate();
   t.turned(f.p.clone().addScaledVector(X,-.034),X,[[0,.0001],[0,.0118],[.017,.0118]],'brass',s,8);t.turned(f.p.clone().addScaledVector(X,-.034),X,[[.017,.0108],[.066,.0108],[.068,.0001]],'shell',s,8);
   t.box(f.m.clone().setPosition(f.p),0,0,.003,.017,.031,.021,'leather',s)}
  // Tool belt.
  const h=t.rigid('pelvis');t.belt('leather',1.062,.062,.011);buckle(t,'steel',1.06,.016);
  t.box(placed(-.226,.985,.055,0,-.5,0),0,0,0,.09,.12,.05,'leather',h);t.box(placed(-.232,1.055,.06,0,-.5,.1),-.02,0,0,.016,.12,.014,'shell',h);t.box(placed(-.232,1.055,.06,0,-.5,-.06),.018,.004,0,.012,.13,.012,'blade',h);
  t.turned(new T.Vector3(.262,.84,.0),new T.Vector3(.02,1,0),[[0,.0001],[0,.014],[.2,.012],[.2,.0001]],'wood',h,7);t.box(placed(.267,1.045,0),0,0,0,.036,.038,.12,'steel',h);
  t.box(placed(.225,1.0,.085,0,.6,0),0,0,0,.075,.1,.045,'canvas',h);t.turned(new T.Vector3(-.03,1.0,.158),new T.Vector3(0,0,1),[[0,.03],[.02,.03],[.02,.012],[.021,.0001]],'brass',t.trunk(1.0),12);
  knees(t,'rubber')
 }
};
// The Demolitions Expert's slim bomb-disposal suit and its sealed helmet.
uniformKit.bazooka=t=>{
 t.shirt('suit');t.sleeve('suit',.46);t.legs('suit');t.neck();
 t.wrap('molle',.985,1.33,.016,{ny:7,tile:2.9});
 // Black armor down the front, in three overlapping plates and a flap.
 t.sheet('panel',.9,1.12,v=>-.112-.02*v,v=>.112+.02*v,.024,{uv:true,nx:8,ny:5,thick:.016});
 t.sheet('panel',1.09,1.44,v=>-.128-.022*Math.sin(v*2.6)+.03*smooth((v-.72)/.28),v=>.128+.022*Math.sin(v*2.6)-.03*smooth((v-.72)/.28),.03,{uv:true,nx:9,ny:9,thick:.02});
 const hip=t.rigid('pelvis');t.grid(Array.from({length:6},(_,i)=>Array.from({length:7},(_,j)=>{const v=i/5,u=j/3-1,w=.105-.06*v;return t.vertex(new T.Vector3(u*w,.925-.185*v,.183-.03*u*u-.006*v),'panel',(u+1)/2,.4+.6*v,hip)})));
 t.sheet('panel',1.0,1.42,()=>-.13,()=>.13,.02,{uv:true,back:true,nx:8,ny:8,thick:.022});
 for(const s of [-1,1]){const line=k=>s*(.135-.008*Math.sin(Math.PI*clamp(k*2,0,1)));t.sling('web',line,.02,.5,.04,.007,{gap:.012,n:24});const f=t.onSling(line,.06,.021);t.box(f.m.clone().setPosition(f.p),0,0,0,.056,.034,.006,'steel',t.trunk(f.p.y))}
 t.belt('web',1.05,.045,.03);t.patches(.02,.108,.039);
 for(const [k0,k1] of [[.295,.31],[.425,.445]])t.band('black',k0,k1,.006);
 // Forearm guards, thigh pads, knees and shins.
 for(const q of t.arms)t.slab((u,v,g)=>t.limb(q,.315+.1*v,.35+u*.95,t.sleeveAt(.315+.1*v)+g),'guard',.006,.014,t.rigid('forearm',q.s),5,5);
 for(const s of [-1,1]){
  t.slab((u,v,g)=>t.leg(s,.865-.17*v,s*.45+u*.78,g),'molle',.004,.02,p=>t.legSkin(s,p.y),6,7);
  t.slab((u,v,g)=>t.leg(s,.7-.155*v,s*.06+u*.85*(1-.25*Math.abs(v*2-1)**3),g),'rubber',.006,.026,p=>t.legSkin(s,p.y),6,7);
  t.slab((u,v,g)=>t.leg(s,.535-.29*v,s*.06+u*(.92-.12*v),g),'guard',.006,.022,t.rigid('shin',s),7,7);
  for(const y of [.735,.49,.31])t.grid([y+.012,y-.012].map(h=>Array.from({length:17},(_,j)=>t.vertex(t.leg(s,h,j/8*Math.PI,.007),'black',.2+.6*(h>y),j%2,t.legSkin(s,h)))))
 }
 bombCollar(t);bombHelmet(t)
};
function bombCollar(t){
 const c=t.rigid('chest'),n=30,rings=[[.128,1.445,0,'suit'],[.152,1.485,.012,'suit'],[.176,1.545,.05,'suit'],[.2,1.612,.098,'suit'],[.193,1.62,.1,'web'],[.176,1.606,.094,'panel'],[.15,1.54,.05,'panel'],[.125,1.46,0,'panel']].map(([r,y,dip,cell])=>[cell,cell2=>Array.from({length:n+1},(_,j)=>{const a=j/n*Math.PI*2,front=((1+Math.cos(a))/2)**2.2,flare=1+.05*Math.cos(a*2+Math.PI)*(y-1.44)/.17;return t.vertex(new T.Vector3(Math.sin(a)*r*1.08*flare,y-dip*front,Math.cos(a)*r*(.94+.14*front)-.006),cell2,1-Math.abs(j/10%2-1),(y-1.44)*4.6,c)})]);
 for(let i=1;i<rings.length;i++){const cell=rings[i][0];t.grid([rings[i-1][1](cell),rings[i][1](cell)])}
}
const bombShell=(a,e,g=0)=>{const c=Math.cos(e);return new T.Vector3(Math.sin(a)*c*(.146+g),1.655+Math.sin(e)*(.156+g),Math.cos(a)*c*((Math.cos(a)>0?.176:.158)+g)+.002)};
const bombWindow=(q,k=1)=>{const c=Math.cos(q),s=Math.sin(q),f=v=>Math.sign(v)*Math.abs(v)**.62;return [f(c)*.86*k,-.05+f(s)*.33*k-.09*k*(1-Math.min(1,Math.abs(c)*1.15))*(s<0?1:0)]};
function bombHelmet(t){
 const h=t.rigid('head'),ring=(cell,n,f)=>Array.from({length:n+1},(_,j)=>f(j/n));
 // Green shell, cut away over the face.
 const low=a=>{const front=smooth((1.25-Math.abs(a))/.25);return -.62+front*1.04};
 t.grid(Array.from({length:9},(_,i)=>ring('suit',32,k=>{const a=k*Math.PI*2-Math.PI,e=Math.PI/2+(low(a)-Math.PI/2)*i/8;return t.vertex(bombShell(a,e,.004),'suit',1-Math.abs(k*4%2-1),i/8,h)})));
 t.grid([0,1].map(i=>ring('black',32,k=>{const a=k*Math.PI*2-Math.PI;return t.vertex(bombShell(a,low(a)-.02*i,i?-.012:.008),'black',.5,k*6%1,h)})));
 // The team's stripe, front to back over the crown.
 t.grid(Array.from({length:17},(_,i)=>{const e=.52+(Math.PI-.52+.42)*i/16;return [-1,-.5,0,.5,1].map(u=>{const x=u*.036,z=Math.cos(e),k=Math.sqrt(1-(x/.146)**2);return t.vertex(new T.Vector3(x,1.655+Math.sin(e)*k*.163,z*k*(z>0?.183:.165)+.002),'team',(u+1)/2,i/16,h)})}));
 // Dark face shield with a curved window.
 const n=40,edge=q=>{const c=Math.cos(q),s=Math.sin(q);return [Math.sign(c)*Math.min(1.24,Math.abs(c)*1.6),s>0?Math.min(.42,s*.7):-Math.min(.72,-s*1.05)]};
 t.grid(Array.from({length:4},(_,i)=>Array.from({length:n+1},(_,j)=>{const q=j/n*Math.PI*2,a=bombWindow(q),b=edge(q),k=i/3;return t.vertex(bombShell(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,.006-.003*k),'rubber',k,j/n*4%1,h)})));
 t.pipe(Array.from({length:n+1},(_,j)=>bombShell(...bombWindow(j/n*Math.PI*2),.009)),.0065,'blade',h);
 // Peaked brow with two lamps.
 t.grid([[.335,.004],[.315,.03],[.42,.036],[.55,.02],[.57,.002]].map(([e,g],i)=>ring('black',18,k=>{const u=k*2-1;return t.vertex(bombShell(u*1.32,e+.05*u*u,g*(1-.35*Math.abs(u)**4)),'rubber',i/4,k*3%1,h)})));
 for(const s of [-1,1]){
  const p=bombShell(s*.3,.425,.03),d=new T.Vector3(s*.22,.1,1);t.turned(p,d,[[-.01,.017],[.012,.017],[.013,.0135]],'black',h,10);t.turned(p,d,[[.0125,.0135],[.016,.0001]],'white',h,10);
  // Hinge plates.
  t.box(placed(s*.153,1.645,.03,0,0,0),0,0,0,.014,.07,.05,'rubber',h);t.turned(new T.Vector3(s*.158,1.655,.03),new T.Vector3(s,0,0),[[0,.013],[.006,.012],[.007,.0001]],'steel',h,9)
 }
 // Air pack on the back of the shell.
 t.box(placed(0,1.71,-.152,.25,0,0),0,0,0,.13,.085,.06,'rubber',h);t.turned(new T.Vector3(-.055,1.755,-.15),new T.Vector3(1,0,0),[[0,.0001],[0,.022],[.11,.022],[.11,.0001]],'black',h,10);for(let i=0;i<4;i++)t.box(placed(0,1.735-i*.017,-.187-.004*i,.25,0,0),0,0,0,.09,.006,.008,'steel',h)
}
let bombGlass;
function bombVisor(){
 if(!bombGlass){const p=[],n=40,rows=[1,.66,.33,.001].map(k=>Array.from({length:n+1},(_,j)=>{const [a,e]=bombWindow(j/n*Math.PI*2),q=bombShell(a*k,-.07+(e+.07)*k,.008);q.y-=1.57;return q}));
  for(let i=1;i<4;i++)for(let j=1;j<=n;j++)for(const q of [rows[i-1][j-1],rows[i][j-1],rows[i-1][j],rows[i-1][j],rows[i][j-1],rows[i][j]])p.push(q.x,q.y,q.z);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
  bombGlass=new T.Mesh(g,new T.MeshStandardMaterial({color:0xbcd0c6,transparent:true,opacity:.22,roughness:.12,metalness:.1,side:T.DoubleSide,depthWrite:false}));bombGlass.renderOrder=2;bombGlass.name='Visor'}
 return bombGlass.clone()
}
function bombSuit(u){
 const roll=u.bones.chest.getObjectByName('Canvas roll');if(roll)roll.parent.remove(roll);
 removeHelmet(u);u.bones.head.add(bombVisor());u.model.scale.set(1.05,1.03,1.05)
}
function tee(t,cell){t.sheet(cell,1.40,1.535,v=>-.012-.052*v,v=>.012+.052*v,.0015,{nx:4,ny:5,thick:.001});t.neck();
 // Skin shows between the undershirt and the collar.
 t.sheet('skin',1.488,1.545,v=>-.044-.018*v,v=>.044+.018*v,.0035,{nx:6,ny:3,thick:.001})}
function stud(t,cell,x,y,r,gap=.007){const p=t.body(0,y,gap);p.x=x;t.turned(new T.Vector3(x,y,p.z-.003),new T.Vector3(0,0,1),[[0,r],[.004,r*.9],[.005,.0001]],cell,t.trunk(y),8)}
function pocket(t,cell,x,y,w,h,gap=.002){t.sheet(cell,y-h/2,y+h/2,()=>x-w/2,()=>x+w/2,gap,{nx:3,ny:3,thick:.007});t.sheet(cell,y+h*.14,y+h*.56,v=>x-w*.54,v=>x+w*.54,gap+.006,{nx:3,ny:2,thick:.005})}
function shirtFront(t,cell,pockets=true){t.sheet(cell,.87,1.41,()=>-.017,()=>.017,.001,{nx:2,ny:14,thick:.004});for(const y of [1.36,1.29,1.22,1.15,1.0,.93])stud(t,'dark',0,y,.0065);if(pockets)for(const s of [-1,1])pocket(t,cell,s*.092,1.305,.078,.086)}
function buckle(t,cell,y=1.066,gap=.012){const z=t.body(0,y,gap).z;t.box(placed(0,y,z),0,0,0,.062,.052,.008,cell,t.trunk(y));t.box(placed(0,y,z+.003),0,0,0,.036,.028,.007,'dark',t.trunk(y))}
// Two straps over the shoulders with adjusting buckles, joined across the back.
const harnessLine=s=>k=>s*(.118-.012*Math.sin(Math.PI*clamp(k*2,0,1)));
function harness(t,cell,width=.044){
 for(const s of [-1,1]){const line=harnessLine(s);t.sling(cell,line,-.145,.62,width,.006,{gap:.005,n:36});
  for(const k of [.045,-.075]){const f=t.onSling(line,k,.013);t.box(f.m.clone().setPosition(f.p),0,0,0,width+.014,.03,.005,'steel',t.trunk(f.p.y));t.box(f.m.clone().setPosition(f.p),0,0,.003,width-.008,.013,.005,cell,t.trunk(f.p.y))}
 }
}
function clipGrenade(t,s){const f=t.onSling(harnessLine(s),-.012,.03),k=t.trunk(f.p.y);t.turned(f.p.clone().add(new T.Vector3(0,-.036,0)),new T.Vector3(0,1,0),[[0,.0001],[.004,.014],[.018,.0235],[.036,.0255],[.054,.021],[.062,.011],[.074,.01],[.075,.0001]],'tee',k,9);t.box(placed(f.p.x+s*.012,f.p.y+.012,f.p.z+.012),0,0,0,.008,.055,.012,'steel',k)}
// Linked rounds from each shoulder to the opposite hip.
function ammoBelt(t,s){
 const y=1.3,cross=slant(s,.142,.14),gap=.027+(s>0?.012:0);
 t.sling('dark',cross,-.15,.65,.036,.004,{gap,n:36,y});
 for(let i=0;i<41;i++){const k=-.143+i*.0197,f=t.onSling(cross,k,gap+.011),X=new T.Vector3().setFromMatrixColumn(f.m,0),w=t.trunk(f.p.y);if(X.y<0)X.negate();t.turned(f.p.clone().addScaledVector(X,-.037),X,[[0,.0001],[0,.0072],[.046,.0072],[.053,.0042],[.074,.0008]],'brass',w,5)}
}
function knees(t,cell){for(const s of [-1,1]){const k=t.rigid('shin',s);t.grid(Array.from({length:6},(_,i)=>Array.from({length:8},(_,j)=>{const v=i/5*2-1,u=j/7*2-1,e=Math.max(Math.abs(u),Math.abs(v));return t.vertex(new T.Vector3(s*.171+u*.066,.612-v*.078,.128-.05*u*u-.012*v*v-(e>.99?.014:0)),cell,(u+1)/2,(v+1)/2,k)})));t.box(placed(s*.171,.612,.129),0,0,0,.05,.07,.008,'dark',k);for(const y of [.565,.66])t.turned(new T.Vector3(s*.174,y,.006),new T.Vector3(0,1,0),[[-.011,.094],[-.01,.1],[.01,.1],[.011,.094]],'black',k,14)}}
// What stays of the original model: face, helmet, boots, and the packs that suit the role.
const uniformKeeps={rifle:['pack','pouch','hip','leg'],medic:['pouch','leg'],gunner:['pack','hip','leg'],commander:['pouch'],scout:['leg'],engineer:['leg'],bazooka:[]};
function cutUniform(meshes,role){
 const cached=uniformCuts.get(role);if(cached)return cached;
 const names=meshes[0].skeleton.bones.map(b=>b.name),t=tailor(names,uniformBuild[role]),keeps=uniformKeeps[role],kept=[];
 uniformKit[role](t);
 for(const m of meshes){
  const g=m.geometry,{position:p,uv,skinIndex:s,skinWeight:w}=g.attributes,{parts}=garments(g),keep=[];
  for(const q of parts){
   const k=garmentKind(q),x=Math.abs(q.lo[0]+q.hi[0])/2,y=(q.lo[1]+q.hi[1])/2;
   const legs=k==='trousers'&&q.hi[1]-q.lo[1]>.4,hands=k==='glove'&&q.hi[1]<1.03;
   if(legs&&role==='bazooka')continue;
   if(legs||hands){
    // Trousers keep their painted folds in the role's color. Hands may be gloved.
    const made=new Map(),hand=role==='bazooka'?'canvas':role==='gunner'||role==='engineer'?'glove':'skin';
    for(const i of q.ids){if(!made.has(i))made.set(i,t.vertex(new T.Vector3().fromBufferAttribute(p,i),legs?role+' legs':hand,legs?(uv.getX(i)*1024-660)/358:.5+(p.getZ(i)*4)%.4,legs?(uv.getY(i)*1024-330)/345:p.getY(i)*6%1,[0,1,2,3].map(j=>[s.array[i*4+j],w.array[i*4+j]])));t.ids.push(made.get(i))}
    continue
   }
   const kind=k==='head'||k==='boot'?k:y>1.25&&q.hi[2]<0?'pack':y>1.1&&y<1.2&&q.lo[2]>.05?'pouch':x>.15&&y>.9&&y<1.05&&q.hi[0]-q.lo[0]>.09?'hip':x>.15&&y>.6&&y<.85?'leg':'';
   if(k==='head'||k==='boot'||keeps.includes(kind))for(const i of q.ids)keep.push(i)
  }
  const h=g.clone();h.setIndex(keep);kept.push(h)
 }
 const cut={shell:t.finish(),kept};cut.shell.userData.sealed=role==='bazooka';uniformCuts.set(role,cut);return cut
}
function undress(u){
 if(!u.bareModel)return;
 u.bareModel.meshes.forEach((m,i)=>m.geometry=u.bareModel.geometry[i]);u.bareModel.shell.parent.remove(u.bareModel.shell);u.bareModel=null
}
function dress(u,role='rifle'){
 undress(u);const meshes=[];u.model.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)});
 const geometry=meshes.map(m=>m.geometry),{shell,kept}=cutUniform(meshes,role);
 meshes.forEach((m,i)=>m.geometry=kept[i]);
 const m=new T.SkinnedMesh(shell,uniformMaterial(!!u.enemy,soldierAsset&&uniformSource()));m.name='Uniform';m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
 meshes[0].parent.add(m);m.bind(meshes[0].skeleton,meshes[0].bindMatrix);u.bareModel={meshes,geometry,shell:m}
}
function uniformSource(){let map;soldierAsset.scene.traverse(m=>{if(m.isSkinnedMesh&&m.material?.map?.image)map??=m.material.map});return map}
