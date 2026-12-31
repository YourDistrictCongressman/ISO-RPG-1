'use strict';
// Buildings soldiers can walk into: rooms with furniture, doors they open, stairs and a cutaway view.
//
// openHouse() starts one and returns the tools to fill it in. Every part belongs to a side of the
// building (F front, B back, L left, R right), to the partitions, the furniture or the roof, and
// houseTick() decides which of those the player can see through. Nothing here is tied to one map.
const houses=[],houseDoors=[],houseGlass=[];
const wallTop=1,wallThick=.18;
// The collision grid of an upper floor, while somebody up there is being moved.
let storey=null;
const inStorey=(t,run)=>{const kept=storey;storey=t.cells;try{return run()}finally{storey=kept}};
const inFootprint=(H,p,r=0)=>Math.abs(p.x-H.x)<H.w/2+r&&Math.abs(p.z-H.z)<H.d/2+r;
const houseAt=p=>houses.find(H=>inFootprint(H,p));
// The upstairs a point is in, if any.
const storeyOf=p=>houses.find(H=>H.up&&p.y>H.up.floor-.6&&inFootprint(H,p))?.up;
// A grenade needs an open doorway to get into or out of a building, and there is no room upstairs.
const roofBlocks=(a,b)=>!!houses.length&&(!!storeyOf(a)||houseAt(a)!==houseAt(b)&&!clear(a,b,.05,true));
// Closed doors stop sight and rounds. Someone on foot plans straight through and opens them. A tank
// stays out of these buildings. Doors on other maps (missions.js) let anything through.
const walksThrough=(b,r)=>b.door&&r>.2&&(r<.6||!b.house);

const sideOf={F:[0,1],B:[0,-1],L:[-1,0],R:[1,0]};
// upper: {x,z,w,d} for an upper floor smaller than the building, placed from the building's middle.
// face turns the whole building: 0 looks south, 1 east, 2 north, 3 west. Everything inside is laid out
// as if it faced south. H.w and H.d are measured on the map, L.w and L.d from its own front.
function openHouse(name,x,z,w,d,heights,base=0,upper,face=0){
 const fc=[1,0,-1,0][face],fn=[0,1,0,-1][face],odd=face%2,to=(a,b)=>[a*fc+b*fn,b*fc-a*fn],H={name,x,z,w:odd?d:w,d:odd?w:d,base,to,from:(a,b)=>[a*fc-b*fn,a*fn+b*fc],out:side=>to(...sideOf[side]),odd,thin:1,h:base+heights.reduce((a,b)=>a+b),levels:[],faders:[],doors:[],view:[-1,-1]};
 const group=(level,part,y,gx=x,gz=z)=>{const g=new T.Group();g.name=name+' '+part;g.position.set(gx,y,gz);g.rotation.y=face*Math.PI/2;scene.add(g);H.faders.push({g,level,part,n:sideOf[part]&&H.out(part),k:1,mats:[]});return g};
 H.doorway=new T.Group();H.doorway.position.set(x,0,z);H.doorway.rotation.y=face*Math.PI/2;scene.add(H.doorway);
 houses.push(H);let floor=base;
 const plan={x,z,w,d};
 for(const [i,h] of heights.entries()){
  const {x,z,w,d}=i&&upper?{...upper,x:plan.x+upper.x,z:plan.z+upper.z}:plan,f=d/2,L={i,h,x,z,w,d,y:floor,solids:[],groups:{},s:{},glass:{},panes:[],parts:[],later:[],H};floor+=h;H.levels.push(L);
  for(const [n,part] of ['base','in','F','B','L','R','PX','PZ'].entries()){L.groups[part]=group(i,part,L.y,x,z);L.s[part]=sculpt(x*3+z+n*7+i*31);L.glass[part]=sculpt()}
  L.solid=(a,b,w,d,h)=>{const [p,q]=to(a,b),o={x:x+p,z:z+q,w:odd?d:w,d:odd?w:d,h:i?9:h+base,house:H};(i?L.solids:blocks).push(o);return o};
  // Part of a wall face, cut where the cutaway cuts. u runs along the side, y0 to y1 is its height.
  L.clad=(side,u,wide,y0,y1,out,deep,color)=>L.later.push(()=>{
   const [nx,nz]=sideOf[side],part=(s,a,b)=>b-a>.001&&s.box(nx?nx*(w/2+out):u,(a+b)/2,nz?nz*(f+out):u,nx?deep:wide,b-a,nx?wide:deep,color);
   for(const o of L.holes[side]||[])if(Math.abs(u-o.c)<o.w/2)y0=Math.max(y0,o.top);
   const pane=L.panes.find(o=>o.side===side&&Math.abs(u-o.c)<o.w/2+.06&&o.low<y1&&o.top>y0);
   for(const [a,b] of pane?[[y0,pane.low],[pane.top,y1]]:[[y0,y1]]){part(L.s.base,a,Math.min(b,wallTop));part(L.s[side],Math.max(a,wallTop),b)}
  });
  L.holes={};
  // One straight wall with openings. Layers are [offset from the middle, thickness, color].
  L.wall=(alongX,q,from,to,holes,layers,upper,tall)=>{
   const run=[...holes].sort((a,b)=>a.c-b.c),bits=[];let at=from;
   for(const o of run){bits.push([at,o.c-o.w/2]);at=o.c+o.w/2}bits.push([at,to]);
   for(const [a,b] of bits)if(b-a>.02)L.solid(alongX?(a+b)/2:q,alongX?q:(a+b)/2,alongX?b-a:wallThick,alongX?wallThick:b-a,tall).wall=true;
   L.later.push(()=>{
   const put=(s,a,b,y0,y1,[o,t,c],k=0)=>s.box(alongX?(a+b)/2:q+o,(y0+y1)/2,alongX?q+o:(a+b)/2,alongX?b-a:t+k,y1-y0,alongX?t+k:b-a,c);
   // A dark cap finishes the cut and skirting meets the floor.
   const column=(a,b,y0,y1)=>{
    if(b-a<.01||y1-y0<.01)return;
    for(const l of layers){if(y0<wallTop)put(L.s.base,a,b,y0,Math.min(y1,wallTop),l);if(y1>wallTop)put(upper,a,b,Math.max(y0,wallTop-.015),y1,l)}
    if(y0<wallTop)put(L.s.base,a,b,Math.min(y1,wallTop)-.02,Math.min(y1,wallTop)+.012,[0,wallThick-.012,0x4a4038])
   };
   // Glass leaves a hole in what is drawn. The block stays whole, so it stops sight and rounds.
   for(const [a,b] of bits){
    let u=a;
    for(const o of L.panes.filter(o=>o.alongX===alongX&&Math.abs(o.q-q)<.12&&o.c>a&&o.c<b).sort((m,n)=>m.c-n.c)){column(u,o.c-o.w/2,0,h);column(o.c-o.w/2,o.c+o.w/2,0,o.low);column(o.c-o.w/2,o.c+o.w/2,o.top,h);u=o.c+o.w/2}
    column(u,b,0,h)
   }
   for(const o of run)for(const l of layers)put(upper,o.c-o.w/2,o.c+o.w/2,o.top,h,l)
   })
  };
  L.shell=(outer,inner,holes={})=>{
   L.holes=holes;const t=wallThick/2,o=t/2;
   for(const side of 'FBLR'){
    const [nx,nz]=sideOf[side],n=nx||nz;
    L.wall(!nx,n*((nx?w/2:f)-t),nx?-f+wallThick:-w/2,nx?f-wallThick:w/2,holes[side]||[],[[n*o,t,outer],[-n*o,t,inner]],L.s[side],upper?h:H.h)
   }
  };
  L.partition=(alongX,q,from,to,color,holes=[])=>{
   L.wall(alongX,q,from,to,holes,[[0,wallThick*.7,color]],L.s[alongX?'PX':'PZ'],h);
   for(const o of holes)if(!o.bare)for(const e of [-1,1]){const u=o.c+e*(o.w/2-.03);L.s.base.box(alongX?u:q,o.top/2,alongX?q:u,alongX?.07:.2,o.top,alongX?.2:.07,0x6d4b30)}
  };
  // Boards or tiles, as flat faces.
  L.floor=(tones,a0,a1,b0,b1,across,along,y=.045)=>{
   const s=L.s.base,p=(a,b)=>new T.Vector3(a,y,b);
   for(let i=0,a=a0;a<a1-.01;i++,a+=across)for(let j=0,b=b0;b<b1-.01;j++,b+=along){const e=Math.min(a1,a+across),g=Math.min(b1,b+along);s.quad(p(a,b),p(a,g),p(e,g),p(e,b),tones[(i+j)%tones.length],.96+.08*s.roll())}
  };
  // A window through a wall: a frame round the opening, bars, curtains and one pane. Shutters hang outside.
  L.pane=(part,alongX,q,u,y,wide,tall,out,{frame=ivory,shutter,bars=1,curtains=true,side}={})=>{
   // The sill sits no lower than the cutaway, which keeps the cut straight.
   const top=y+tall/2,low=Math.max(wallTop+.05,y-tall/2);y=(top+low)/2;tall=top-low;
   const s=L.s[part],put=(s,a,v,o,ww,hh,dd,c)=>s.box(alongX?u+a:q+out*o,y+v,alongX?q+out*o:u+a,alongX?ww:dd,hh,alongX?dd:ww,c),deep=wallThick+.07;
   L.panes.push({side,alongX,q,c:u,w:wide,low,top,out});
   for(const e of [-1,1]){put(s,e*(wide/2+.02),0,0,.1,tall+.14,deep,frame);put(s,0,e*(tall/2+.02),0,wide,.1,deep,frame);if(curtains)put(s,e*wide*.41,.01,-.05,wide*.15,tall*.95,.02,0xb9bfae)}
   for(let i=1;i<=bars;i++)put(s,wide*(i/(bars+1)-.5),0,0,.045,tall,.06,frame);put(s,0,0,0,wide,.045,.06,frame);
   if(side){put(s,0,-tall/2-.08,wallThick/2+.06,wide+.3,.07,.15,frame);if(shutter)for(const e of [-1,1]){const a=e*(wide/2+.2);put(s,a,0,wallThick/2+.03,.24,tall+.14,.055,shutter);for(let i=0;i<6;i++)put(s,a,-tall/2+(i+.5)*tall/6,wallThick/2+.065,.18,.04,.02,shadeHex(shutter,.72))}}
   put(L.glass[part],0,0,0,wide,tall,.012,0x5d8b98)
  };
  L.window=(side,u,y,wide,tall,o={})=>{const [nx,nz]=sideOf[side],n=nx||nz;L.pane(side,!nx,n*((nx?w/2:f)-wallThick/2),u,y,wide,tall,n,{...o,side})};
  // Furniture. Its front faces a, and a quarter turn swaps its footprint.
  L.put=(kind,a,b,turn=0,...more)=>{
   const tool=pieceTool(L.s.in,a,b,turn),c=Math.cos(turn);
   if(houseParts){for(const k of ['box','rod','ball','bar','oval','disc']){const draw=tool[k];tool[k]=(...v)=>{const {s}=tool,from=s.count;draw(...v);L.parts.push({kind,a,b,k,box:s.bounds(from)})}}}
   const size=furniture[kind](tool,...more);
   if(size)L.solid(a,b,Math.abs(c)>.5?size[0]:size[1],Math.abs(c)>.5?size[1]:size[0],size[2])
  };
  L.door=(alongX,q,c,wide,top,o)=>addDoor(L,alongX,q,c,wide,top,o)
 }
 H.roof=group(heights.length,'roof',0);H.lid=sculpt(x+z*5);
 return H
}
// Draws a piece of furniture round (a, b) in any sculpture.
function pieceTool(s,a,b,turn=0,lift=0){
  const c=Math.cos(turn),n=Math.sin(turn),to=(u,o)=>[a+u*c+o*n,b-u*n+o*c];
 return {s,
  // Rounded shapes built from level rings: [height, half width, half depth, color, forward]. power 2 is an oval, more is squarer.
  oval:(u,o,rows,n=14,power=2)=>{const ring=([y,rx,rz,,dz=0])=>Array.from({length:n},(_,i)=>{const a=(i+.5)*2*Math.PI/n,p=Math.sin(a),q=Math.cos(a),[A,B]=to(u+rx*Math.sign(p)*Math.abs(p)**(2/power),o+dz+rz*Math.sign(q)*Math.abs(q)**(2/power));return new T.Vector3(A,y+lift,B)}),rings=rows.map(ring);for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){const k=(j+1)%n;s.quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j],rows[i][3],.97+.06*s.roll())}},
  disc:(u,Y,o,w,h,d,color,rx=0)=>{const [p,q]=to(u,o);s.geo(sceneryRod,p,Y+lift,q,w,h,d,color,rx,turn,0,.03)},
  box:(u,Y,o,w,h,d,color,rx=0,ry=0)=>{const [p,q]=to(u,o);s.box(p,Y+lift,q,w,h,d,color,rx,turn+ry,0)},rod:(u,Y,o,w,h,color)=>{const [p,q]=to(u,o);s.rod(p,Y+lift,q,w,h,color)},ball:(u,Y,o,w,h,d,color)=>{const [p,q]=to(u,o);s.geo(sceneryBall,p,Y+lift,q,w/2,h/2,d/2,color,0,turn,0)},bar:(p,o,w,color)=>{const [a,b]=to(p[0],p[2]),[c,d]=to(o[0],o[2]);s.bar([a,p[1]+lift,b],[c,o[1]+lift,d],w,color)}};
}
function finishHouse(H){
 for(const L of H.levels){
  for(const draw of L.later)draw();
  for(const part in L.s)if(L.s[part].count)L.s[part].mesh(L.groups[part]);
  for(const part in L.glass)if(L.glass[part].count)glazed(L.glass[part].mesh(L.groups[part]))
 }
 H.lid.mesh(H.roof);
 // Every part fades on its own, so none of them share paint.
 for(const e of H.faders)e.g.traverse(m=>{if(m.isMesh){m.material=m.userData.glass?paneMaterial():m.material.clone();e.mats.push(m)}});
 if(H.up)H.up.cells=cellGrid(H.up.solids);
 // The whole building as one block, for orders pointed at it while it is closed.
 H.hull={x:H.x,z:H.z,w:H.w,d:H.d,h:H.h};
 return H
}
// The floor of an upper storey, with the hole its stair comes up through.
function upperFloor(U,hole,tones,across=.3,along=1.8){
 const {w,d}=U.H,x=w/2-.05,z=d/2-.05,t=wallThick;
 for(const [a0,a1,b0,b1] of [[-x,hole.x0,-z,z],[hole.x0,x,-z,hole.z0],[hole.x0,x,hole.z1,z],[hole.x1,x,hole.z0,hole.z1]])if(a1-a0>.02&&b1-b0>.02){U.s.base.box((a0+a1)/2,-.05,(b0+b1)/2,a1-a0,.1,b1-b0,0x7a5a3a);U.floor(tones,Math.max(a0,t-w/2),Math.min(a1,w/2-t),Math.max(b0,t-d/2),Math.min(b1,d/2-t),across,along,.012)}
}
// A straight stair along z, from the foot on the ground floor to the landing above.
function addStairs(H,x,foot,top,wide,wood=0x8a633f){
 const L=H.levels[0],U=H.levels[1],s=L.s.base,rise=U.y,n=Math.round(rise/.2),dir=Math.sign(top-foot),run=Math.abs(top-foot)/n;
 for(let i=0;i<n;i++){
  const y=rise*(i+1)/n,z=foot+dir*run*(i+.5);
  s.box(x,y-.03,z,wide,.06,run+.04,shadeHex(wood,i%2?1:1.08));s.box(x,(y-.06)/2,z,wide-.08,Math.max(.01,y-.06),run,shadeHex(wood,.72))
 }
 for(const q of [-1,1])s.bar([x+q*wide/2,.95,foot],[x+q*wide/2,rise+.95,top],.06,0x5e4630);
 for(let i=0;i<=n;i+=3)for(const q of [-1,1]){const z=foot+dir*run*i;s.bar([x+q*wide/2,rise*i/n,z],[x+q*wide/2,rise*i/n+.95,z],.035,0x5e4630)}
 L.solid(x,(foot+top)/2,wide+.1,Math.abs(top-foot),rise);
 // Upstairs the opening has a rail on three sides.
 const mid=(foot+top)/2,long=Math.abs(top-foot),r=U.s.in;
 U.solid(x,mid,wide+.1,long,1);
 for(const [a,b,c,d] of [[x-wide/2-.05,foot,x-wide/2-.05,top],[x-wide/2-.05,foot,x+wide/2+.05,foot]]){const m=Math.round(Math.hypot(c-a,d-b)/.3);r.bar([a,.95,b],[c,.95,d],.06,0x5e4630);for(let i=0;i<=m;i++)r.bar([a+(c-a)*i/m,0,b+(d-b)*i/m],[a+(c-a)*i/m,.95,b+(d-b)*i/m],.03,0xd8cbb0)}
 const at=(z,y)=>V(H.x+x,H.z+z,y);
 H.up=addTower({name:'Upstairs',house:H,floor:U.y,base:0,boxes:[],away:V(0,-dir),way:[{p:at(foot-dir*.4,0)},{p:at(foot,.2)},{p:at(top,U.y)},{p:at(top+dir*.42,U.y)}],spots:[at(top+dir*.42,U.y)],
  solids:U.solids,stairs:new T.Box3(V(H.x+x-wide/2,H.z+Math.min(foot,top),0),V(H.x+x+wide/2,H.z+Math.max(foot,top),U.y+.4))})
}

// An outside stair to a door on the upper floor. steps are the points up it, from the ground to the
// landing, and in is where he ends up indoors. All of them are measured from the building's middle.
function outsideStair(H,steps,inside,wide=.9){
 const U=H.levels[1],at=([x,y,z])=>V(H.x+x,H.z+z,y),way=[...steps,inside].map(p=>({p:at(p)})),[a,b]=[steps[0],steps.at(-1)],half=wide/2;
 H.up=addTower({name:'Upstairs',house:U,floor:U.y,base:0,boxes:[],away:V(Math.sign(a[0]-b[0])*(Math.abs(a[0]-b[0])>Math.abs(a[2]-b[2])),Math.sign(a[2]-b[2])*(Math.abs(a[0]-b[0])<=Math.abs(a[2]-b[2]))),way,spots:[at(inside)],solids:U.solids,
  stairs:new T.Box3(V(H.x+Math.min(a[0],b[0])-half,H.z+Math.min(a[2],b[2])-half,0),V(H.x+Math.max(a[0],b[0])+half,H.z+Math.max(a[2],b[2])+half,U.y+.6)),
  room:new T.Box3(V(U.x-U.w/2,U.z-U.d/2,U.y),V(U.x+U.w/2,U.z+U.d/2,H.h))})
}

// Clear glass lets the player look in. Soldiers cannot see through it. With the setting off it is a dark pane.
let houseParts=globalThis.process?.argv?.includes('--houses');
const paneMaterial=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.25,side:T.DoubleSide});
function glazed(m){m.userData.glass=true;m.castShadow=false;m.material=paneMaterial();return m}

// ---------------------------------------------------------------- Doors
// kind: 'shop' has glass, 'room' is a plain leaf, 'roll' is a garage shutter that only opens by hand.
function addDoor(L,alongX,q,c,w,top,{kind='room',color=0x6d4b30,side,way=0,draw,trim=true}={}){
 const {H}=L,leaf=new T.Group(),s=sculpt(c*7+q*3+w),clear=sculpt(),slide=kind==='slide',roll=kind==='roll'||slide,dark=shadeHex(color,.72);
 leaf.name=H.name+' door';(side?L.i?L.groups.base:H.doorway:L.groups.in).add(leaf);
 const spot=H.to(alongX?c:q,alongX?q:c),p=V(L.x+spot[0],L.z+spot[1],L.y);
 leaf.position.set(alongX?c-w/2:q,0,alongX?q:c-w/2);if(side&&!L.i)leaf.position.y=L.y;
 const rest=alongX?0:-Math.PI/2;leaf.rotation.y=rest;
 let grip;const pair=slide&&[sculpt(c),sculpt(c+1)];
 if(draw)draw(s,pair);
 else if(roll){
  leaf.position.y+=top;
  for(let y=.1;y<top;y+=.2)s.box(w/2,-y,0,w-.02,.19,.05,(y*5|0)%2?0x8f9791:0x858d87);
  for(let i=1;i<4;i++)for(const f of [-1,1])s.box(w*i/4,-top+1.72,f*.03,w/6,.28,.02,0x31464d);
  for(const f of [-1,1])s.box(w/2,-top+.3,f*.045,.36,.07,.05,0x3a3c3a)
 }else{
  // A shop door is a frame round one big pane.
  if(kind==='shop'){for(const e of [-1,1])s.box(w/2+e*w*.415,top/2,0,w*.14,top-.04,.055,color);s.box(w/2,.4,0,w*.7,.76,.055,color);s.box(w/2,top-.11,0,w*.7,.18,.055,color);clear.box(w/2,(.78+top-.2)/2,0,w*.7,top-.98,.012,0x5d8b98)}
  else s.box(w/2,top/2,0,w-.03,top-.04,.055,color);
  for(const f of [-1,1]){
   if(kind==='shop'){s.box(w/2,.4,f*.03,w*.6,.4,.012,dark);s.box(w*.54,1.62,f*.014,.32,.17,.008,0xe9dcc0)}
   else{s.box(w/2,1.5,f*.03,w*.62,.82,.012,dark);s.box(w/2,.52,f*.03,w*.62,.68,.012,dark)}
   s.box(w-.1,1.02,f*.06,.05,.2,.06,0xe2c27a)
  }
 }
 if(s.count)s.mesh(leaf);const halves=pair&&pair.filter(s=>s.count).map(s=>s.mesh(leaf));if(clear.count)houseGlass.push(glazed(clear.mesh(leaf)));grip=new T.Object3D();grip.position.set(roll?w/2:w-.1,roll&&!slide?-top+.5:1.02,0);leaf.add(grip);
 if(side&&trim){if(!slide)for(const e of [-1,1])L.clad(side,c+e*(w/2+.06),.14,0,top+.12,.03,.14,dark);L.clad(side,c,w+.26,top,top+.14,.03,.14,dark)}
 const block={x:p.x,z:p.z,w:alongX!==!!H.odd?w:wallThick,d:alongX!==!!H.odd?wallThick:w,h:roll?H.h:top,door:!roll,shutter:roll,house:H};
 if(!L.i)block.h+=H.base*!roll;(L.i?L.solids:blocks).push(block);
 if(roll)leaf.traverse(m=>{if(m.isMesh)m.material=m.material.clone()});
 const o={H,level:L.i,w,top,p,leaf,rest,roll,slide,block,alongX,side,way,open:false,held:false,k:0,swing:way||1,until:0};
 // The two leaves of a sliding door part along their rail and hang in front of the wall.
 if(halves?.length)o.move=k=>halves.forEach((m,i)=>m.position.x=(i?1:-1)*w*.47*k);
 // He stands a pace back from the leaf, on whichever side he can reach.
 const across=V(...H.to(...alongX?[0,1]:[1,0])),along=V(...H.to(...alongX?[1,0]:[0,1]));
 o.spots=[-1,1].map(f=>p.clone().addScaledVector(across,f*.72).addScaledVector(along,roll?0:w*.2));
 o.hand=L.i?null:handyman(o.spots,v=>Math.atan2(p.x-v.x,p.z-v.z),.35,()=>{o.held=!o.open;moveDoor(o,!o.open,o.hand.spot())},grip);
 houseDoors.push(o);H.doors.push(o);return o
}
function moveDoor(o,open,from){
 if(o.open===open||o.locked)return;
 // Away from whoever pushes it.
 if(open&&!o.k&&from&&!o.way){const [a,b]=o.H.from(from.x-o.p.x,from.z-o.p.z);o.swing=o.alongX?Math.sign(b)||1:-Math.sign(a)||-1}
 o.open=open;o.until=clock+3;if(!open)o.held=false;
 if(D(o.p,focus)<zoom*1.3)report(o.roll?'gate':'click',o.p,'',o.roll?1:.5)
}
const levelOf=u=>u.tower?.t.house&&u.p.y>u.tower.t.floor-1.5?1:0;
// Whether the next steps of his path go through this doorway.
function passing(u,o){
 let a=u.p,left=1.7;const {x,z,w,d}=o.block;
 for(const p of u.tower?.walk||u.path){
  const dx=p.x-a.x,dz=p.z-a.z;let lo=0,hi=1;
  for(const [s,v,h] of [[a.x-x,dx,w/2],[a.z-z,dz,d/2]]){if(Math.abs(v)<1e-6){if(Math.abs(s)>h)hi=-1;continue}const k=[(-h-s)/v,(h-s)/v].sort((a,b)=>a-b);lo=Math.max(lo,k[0]);hi=Math.min(hi,k[1])}
  if(lo<=hi)return lo*Math.hypot(dx,dz)<left;
  left-=Math.hypot(dx,dz);if(left<0)return false;a=p
 }
 return false
}
function doorTick(o,dt){
 o.hand?.step(dt);
 let blocked=false;
 for(const u of units){
  if(!alive(u)||u.tank||u.lost||Math.abs(u.p.x-o.p.x)>4||Math.abs(u.p.z-o.p.z)>4||levelOf(u)!==o.level)continue;
  // An outside stair leads straight in through the door at its head.
  const d=D(u.p,o.p),through=!o.roll&&d<1.7&&(passing(u,o)||o.level&&o.side&&u.tower.state!=='stay'),standing=Math.abs(u.p.x-o.p.x)<o.block.w/2+.33&&Math.abs(u.p.z-o.p.z)<o.block.d/2+.33;
  if(through&&!o.open)moveDoor(o,true,u.p);
  if(standing){blocked=true;if(o.k&&!o.open)moveDoor(o,true,u.p)}
  // One opened by hand stays open while somebody is near it. Any other shuts behind him.
  if(through||standing||o.held&&d<4)o.until=Math.max(o.until,clock+(o.held?2.5:.45))
 }
 if(o.open&&!o.roll&&clock>o.until&&!blocked)moveDoor(o,false);
 const was=o.k;o.k=clamp(o.k+(o.open?1:-1)*dt*(o.roll?.9:3.4),0,1);
 if(was===o.k)return;
 const k=smooth(o.k),shut=o.k<.3;
 if(o.move)o.move(k);else if(o.roll)o.leaf.scale.y=1-.93*k;else o.leaf.rotation.y=o.rest+o.swing*1.72*k;
 if(o.block.destroyed===shut||o.block.destroyed===undefined&&!shut){o.block.destroyed=!shut;sceneryVersion++}
}

// ---------------------------------------------------------------- What the player sees through
const isRoom=part=>part==='in'||part==='PX'||part==='PZ';
// A closed building is drawn as three meshes: its shell, its rooms and its glass. The parts keep
// their own meshes for when it opens, and share the same points, so nothing is stored twice.
function closedForm(H){
 const sets={shell:[],rooms:[],glass:[]},C=H.closed={g:new T.Group(),parts:[]};C.g.name=H.name+' closed';C.g.visible=false;scene.add(C.g);
 for(const e of H.faders){e.g.updateMatrixWorld(true);for(const m of e.mats)if(m.userData.plain)sets[m.userData.glass?'glass':isRoom(e.part)?'rooms':'shell'].push(m)}
 for(const kind in sets){
  const list=sets[kind];if(!list.length)continue;
  const all=new T.BufferGeometry(),n=list.reduce((k,m)=>k+m.geometry.attributes.position.count,0);
  for(const name of ['position','normal','color'])all.setAttribute(name,new T.BufferAttribute(new Float32Array(n*3),3));
  let at=0;
  for(const m of list){
   const from=m.geometry,count=from.attributes.position.count,part=new T.BufferGeometry();from.applyMatrix4(m.matrixWorld);
   for(const name in all.attributes){all.attributes[name].array.set(from.attributes[name].array,at*3);part.setAttribute(name,all.attributes[name])}
   from.computeBoundingSphere();from.computeBoundingBox();part.boundingSphere=from.boundingSphere;part.boundingBox=from.boundingBox;part.setDrawRange(at,count);at+=count;
   m.matrixAutoUpdate=false;m.matrix.copy(m.parent.matrixWorld).invert();m.geometry=part;C.parts.push(m);from.dispose()
  }
  const m=C[kind]=new T.Mesh(all,kind==='glass'?paneMaterial():sceneryPaint);m.castShadow=kind==='shell';m.receiveShadow=true;C.g.add(m)
 }
}
// Weeds and pebbles are strewn without regard to the buildings. Any that came up through a floor, or
// would lean in through a wall, are sunk out of sight.
function weedFloors(){
 const wild=new Set([rock,leaf].map(g=>g.attributes)),p=new T.Vector3();
 scene.traverse(m=>{
  if(!m.isInstancedMesh||!wild.has(m.geometry.attributes)&&!looseGrowth.has(m.name)&&!/^(Planting|Pebbles)/.test(m.name))return;
  m.updateWorldMatrix(true,false);const a=m.instanceMatrix.array;
  for(let i=0;i<m.count;i++){p.fromArray(a,i*16+12).applyMatrix4(m.matrixWorld);if(houses.some(H=>inFootprint(H,p,.35))){a[i*16+13]=-1000;m.instanceMatrix.needsUpdate=true}}
 })
}
// The floor someone is on is open to view: no roof or floor above it, and the walls between it and
// the camera cut down to waist height. With people on both floors the upper one turns half clear.
function houseTick(friends,dt){
 glassSetting();if(!houses.length)return;
 if(!houses.weeded){houses.weeded=true;weedFloors()}
 for(const o of houseDoors)doorTick(o,dt);
 // Door glass follows the setting here. Windows fade with their wall below.
 if(houseGlass.on!==graphics.glass){houseGlass.on=graphics.glass;for(const {material:m} of houseGlass){m.transparent=!!graphics.glass;m.opacity=graphics.glass?.3:1;m.depthWrite=!graphics.glass}}
 const yaw=angle+cameraOffset,cx=Math.sin(yaw),cz=Math.cos(yaw);
 for(const H of houses){
  H.tick?.();
  // `leaving` are people on their way out, whom nobody has looked in on. A `shy` house opens only for whoever goes in.
  for(const u of friends)if(!inFootprint(H,u.p,.05))H.leaving?.delete(u);else if(!H.leaving?.has(u))H.view[levelOf(u)]=clock+.35;
  // Looking in counts only from the doorstep of an open door, or when an enemy inside is in view.
  if(!H.shy&&H.doors.some(o=>o.side&&o.k>.3&&friends.some(u=>D(u.p,o.p)<(o.w>4?4:2.4)))||units.some(u=>u.enemy&&alive(u)&&u.root.visible&&inFootprint(H,u.p)))H.view[0]=clock+.35;
  const low=H.view[0]>clock,high=H.view[1]>clock;H.shown=[low,high];
  const step=dt>=1?1:dt*4.5;
  // A shutter between the player and the room is only hinted at.
  for(const o of H.doors)if(o.roll){const n=H.out(o.side),see=low&&n[0]*cx+n[1]*cz>.15;if(o.see!==see){o.see=see;o.leaf.traverse(m=>{if(m.isMesh){m.material.transparent=see;m.material.opacity=see?.3:1}})}}
  if(!H.closed)closedForm(H);
  for(const e of H.faders){
   const {part,level,n}=e,toward=n?n[0]*cx+n[1]*cz>.15:part===(H.odd?'PZ':'PX')?Math.abs(cz)>.3:part===(H.odd?'PX':'PZ')&&Math.abs(cx)>.3;
   let goal=1;
   if(part==='roof')goal=low||high?0:1;
   else if(level)goal=low&&!high?0:high?toward?0:low?.45:1:1;
   else if(low)goal=toward?0:1;
   const room=isRoom(part);
   if(H.thin<1&&!low&&!high)goal=room?0:H.thin;
   e.k+=clamp(goal-e.k,-step,step);
   // Rooms nobody can look into are not drawn at all. Through glass, the player always can.
   const closing=H.faders.at(-1).k<1&&!low&&!high;
   e.g.visible=e.k>.02&&(!room||(level?high||low:low)||closing||!!graphics.glass);
   const shut=room&&!low&&!high,look=e.k+10*graphics.glass+100*shut;if(e.shownAt===look)continue;e.shownAt=look;
   for(const m of e.mats){const glass=m.userData.glass&&graphics.glass;m.material.transparent=glass||e.k<.995;m.material.opacity=e.k*(glass?.3:1);m.material.depthWrite=!glass&&e.k>.6;m.castShadow=!m.userData.glass&&e.k>.5&&!shut}
  }
  const C=H.closed,whole=!low&&!high&&H.faders.every(e=>e.k>.995);
  if(C.g.visible!==whole){C.g.visible=whole;for(const m of C.parts)m.visible=!whole}
  if(whole){const see=!!graphics.glass;if(C.rooms)C.rooms.visible=see;if(C.glass&&C.glass.material.transparent!==see){const m=C.glass.material;m.transparent=see;m.opacity=see?.3:1;m.depthWrite=!see}}
 }
}
// Which wall blocks the player is looking through or cannot see, so a click passes them by.
function faceHidden(b,hull){
 const H=hull||b.house;if(!H)return false;
 const open=H.shown?.[0]||H.shown?.[1];
 return hull?open:!open||b.door||b.shutter||Math.sin(angle+cameraOffset)*Math.sign(b.x-H.x)*(b.d>b.w)>.15||Math.cos(angle+cameraOffset)*Math.sign(b.z-H.z)*(b.w>b.d)>.15
}

// ---------------------------------------------------------------- Pointing at doors and stairs
function doorAt(x,y){
 if(practice||!houseDoors.length||grenading)return null;
 const yaw=angle+cameraOffset;let best=null,near=Math.max(16,.62*height/zoom);
 for(const o of houseDoors){
  if(!o.hand)continue;
  const n=o.side&&o.H.out(o.side),open=o.H.shown?.[0];
  if(!open&&!(n&&n[0]*Math.sin(yaw)+n[1]*Math.cos(yaw)>.1))continue;
  const d=Math.min(...[at(o.p,1.1),...o.button?[at(o.button)]:[]].map(([a,b])=>Math.hypot(x-a,y-b)));
  if(d<near&&(clearFog||o.spots.some(p=>inTeamSight(team(),p)))){near=d;best=o}
 }
 return best
}
function workDoor(o){if(!o.hand.send())say('Nobody can reach the door.')}
function doorHint(){
 const o=pointer&&!paused&&doorAt(pointer.x,pointer.y);if(!o)return;
 const spot=o.hand.spot();if(spot)taskMark(spot);
 pin((o.button||o.p).clone().add(V(0,0,1.2)),(leftOrders?'Click':'Right-click')+' to '+(o.open?'close':'open'))
}
// An order aimed at a stair or at the floor above. {t,p} goes up, {down} goes back to the ground.
function storeyPoint(x,y,list){
 if(!houses.some(H=>H.up)||!list.some(u=>!u.tank))return null;
 point(x,y);const q=new T.Vector3();
 for(const H of houses){
  const t=H.up;if(!t||!t.room&&!H.shown?.some(Boolean))continue;
  const above=list.some(u=>u.tower?.t===t),stair=ray.ray.intersectBox(t.stairs,q)||t.room&&!H.shown[1]&&ray.ray.intersectBox(t.room,q);
  if(above&&stair)return {down:t.foot.clone(),stair:true};
  if(!above&&stair&&(t.room||H.shown[0]))return {t,p:t.top.clone(),stair:true};
  if(!above&&(H.shown[0]||!H.shown[1]))continue;
  if(ray.ray.intersectPlane(new T.Plane(V(0,0,1),-t.floor),q)&&inFootprint(t.house,q,-.2))return {t,p:q.clone()}
 }
 return null
}
function storeyHint(x,y){
 const q=storeyPoint(x,y,chosen());if(!q)return false;
 if(!q.stair){spotMark(q.p);return true}
 taskMark(q.down||q.t.foot);taskChip(q.down||q.t.foot,(leftOrders?'Click':'Right-click')+' to go '+(q.down?'downstairs':'upstairs'));
 canvas.style.cursor='pointer';return true
}

// ---------------------------------------------------------------- Upstairs
function upstairsRoute(t,from,to){
 return inStorey(t,()=>{
  let b=V(to.x,to.z);
  for(let i=1;i<=90&&(hit(b.x,b.z,.3)||!inFootprint(t.house,b,-.4));i++)b=V(to.x+Math.sin(i*2.4)*.22*Math.sqrt(i),to.z+Math.cos(i*2.4)*.22*Math.sqrt(i));
  const path=route(V(from.x,from.z),b);for(const p of path)p.y=t.floor;return path
 })
}
function storeyOrder(t,list,queue,p){
 const foot=list.filter(u=>!u.tank&&u.role!=='butler'),spot=p.spot||t.top;let sent=0;
 if(!foot.length)return say('Only soldiers on foot can use the stairs.');
 foot.forEach((u,i)=>{
  const goal=spot.clone().add(gridOffset(i,foot.length));
  if(u.tower?.t===t){u.path=[];u.focus=null;if(u.tower.state==='stay')u.tower.walk=upstairsRoute(t,u.p,goal);else{u.tower.state='up';u.tower.goal=goal}sent++;return}
  takeControl(u);u.focus=u.pursuing=null;u.watch=false;u.slot=null;u.post=false;
  const from=queue&&u.path.at(-1)||u.p,leg=route(from,t.foot.clone());
  if(!leg.length&&D(from,t.foot)>.4)return;
  u.path=queue?[...u.path,...leg]:leg;u.mount=t;u.mountGoal=goal;sent++
 });
 if(!sent)say('No path from here.');refresh();report('click')
}
// Walks him about upstairs. Returns true while he is on the move.
function upstairsStep(u,dt){
 const c=u.tower,{t}=c;
 if(c.goal){c.walk=upstairsRoute(t,u.p,c.goal);c.goal=null}
 // An order back outside starts with the way to the stair.
 if(u.path.length&&!c.leaving){c.leaving=true;c.walk=upstairsRoute(t,u.p,t.top)}
 if(!u.path.length)c.leaving=false;
 if(c.walk?.length){
  const before=u.p.clone();
  inStorey(t,()=>advance(u,u.root.rotation.y,dt,c.walk));u.p.y=t.floor;
  const moved=D(before,u.p);u.moving=moved>.0001;if(u.moving)u.step=(u.step+moved/strideLength(u,moved/dt))%1;
  u.exposed=null;u.sheltered=false;u.lean=0;pose(u,null,u.moving,dt);
  u.circle.position.copy(u.p);u.circle.position.y+=.06;u.circle.visible=!!u.selected&&!u.enemy;return true
 }
 if(c.leaving){c.leaving=false;c.state='down';c.s=t.length;return true}
 return false
}

// ---------------------------------------------------------------- Furniture
// Each piece is drawn facing +z round its own middle and returns [width, depth, height] if it blocks.
const pine=0x8a633f,oakDark=0x5e4630,linen=0xe9e0cb,chrome=0xb9c2c2,enamel=0xe8e6dc,rubber=0x23231f;
const furniture={
 bed(t,wide=1.4,quilt=0x7d3f35){
  t.box(0,.22,0,wide,.2,2.05,oakDark);t.box(0,.4,.02,wide-.06,.2,1.96,linen);t.box(0,.47,.32,wide+.02,.12,1.36,quilt);for(let i=0;i<4;i++)t.box((i-1.5)*wide*.24,.535,.32,.04,.012,1.34,shadeHex(quilt,1.3));t.box(0,.535,-.3,wide+.02,.03,.16,linen);
  for(const q of wide>1.1?[-1,1]:[0])t.box(q*wide*.24,.55,-.72,.52,.13,.34,0xf4efe2);t.box(0,.62,-1.03,wide+.06,.9,.07,oakDark);t.box(0,.95,-.985,wide-.2,.1,.03,pine);t.box(0,.36,1.03,wide+.06,.42,.06,oakDark);return [wide+.05,2.1,.6]
 },
 toilet(t){
  const w=0xf5f3ea;t.oval(0,.06,[[.02,.14,.2,enamel],[.07,.13,.19,enamel],[.2,.1,.15,enamel,-.02],[.31,.16,.22,enamel],[.39,.2,.27,enamel,.02],[.41,.205,.275,w,.02],[.44,.2,.27,w,.02],[.44,.135,.19,w,.04],[.35,.1,.13,enamel,.04],[.32,.09,.11,0x9fbcc4,.04],[.32,.001,.001,0x9fbcc4,.04]]);
  t.disc(0,.65,-.17,.39,.03,.45,w,1.42);t.box(0,.3,-.2,.2,.24,.16,enamel);
  t.oval(0,-.27,[[.42,.21,.085,enamel],[.46,.23,.095,enamel],[.8,.24,.1,enamel],[.8,.26,.115,w],[.84,.26,.115,w],[.855,.24,.1,w],[.855,.001,.001,w]],12,5);
  t.box(-.15,.73,-.155,.1,.025,.03,chrome);t.bar([.2,.02,-.34],[.2,.4,-.3],.025,chrome);
  t.bar([.32,.66,-.36],[.32,.66,-.2],.02,chrome);t.disc(.32,.66,-.26,.12,.12,.12,w,1.571);return [.52,.76,.86]
 },
 basin(t){
  const w=0xf5f3ea;t.oval(0,-.04,[[.02,.13,.11,enamel],[.06,.12,.1,enamel],[.12,.075,.07,enamel],[.62,.065,.06,enamel],[.72,.12,.1,enamel]],10);
  t.oval(0,.02,[[.7,.1,.09,enamel],[.78,.24,.18,enamel],[.86,.3,.225,enamel],[.89,.305,.23,w],[.9,.29,.215,w],[.89,.22,.15,w,.03],[.81,.16,.1,0xdfe4e0,.03],[.785,.06,.05,0xcfd8d6,.03],[.785,.001,.001,0x6f7a7a,.03]],16,2.8);
  t.box(0,.91,-.17,.5,.06,.07,enamel);t.rod(0,.98,-.16,.05,.1,chrome);t.bar([0,1.02,-.16],[0,1.03,-.03],.03,chrome);t.bar([0,1.03,-.03],[0,.98,-.02],.028,chrome);
  for(const q of [-1,1]){t.rod(q*.15,.965,-.16,.045,.05,chrome);t.box(q*.15,.995,-.16,.085,.016,.02,chrome);t.box(q*.15,.995,-.16,.02,.016,.085,chrome)}
  t.box(.2,.93,-.1,.08,.025,.05,0xe7b4a4);t.box(0,1.62,-.2,.5,.66,.03,pine);t.box(0,1.62,-.182,.42,.58,.012,0x9fc0c6);t.box(-.08,1.68,-.174,.07,.36,.004,0xcfe2e4);t.box(.07,1.6,-.174,.025,.36,.004,0xcfe2e4);
  t.box(0,1.24,-.17,.44,.02,.09,0xd9d3c2);t.rod(.14,1.29,-.17,.05,.08,0x7fa39b);t.bar([.14,1.3,-.17],[.16,1.4,-.17],.012,0xb8301f);t.bar([.13,1.3,-.17],[.11,1.39,-.17],.012,0x3f6f8a);return [.62,.46,.9]
 },
 tub(t,curtain=true){
  const w=0xf5f3ea;t.oval(0,0,[[.02,.36,.76,enamel],[.1,.34,.74,enamel],[.48,.38,.78,enamel],[.52,.41,.81,w],[.56,.41,.81,w],[.57,.38,.78,w],[.55,.32,.7,w],[.2,.26,.6,0xdfe4e0],[.17,.001,.001,0xcfd8d6]],20,5);
  t.bar([0,.6,-.77],[0,.74,-.77],.04,chrome);t.bar([0,.74,-.77],[0,.72,-.62],.035,chrome);for(const q of [-1,1]){t.rod(q*.14,.63,-.77,.05,.08,chrome);t.box(q*.14,.68,-.77,.09,.018,.02,chrome)}
  t.box(.36,.6,.3,.06,.05,.1,0xe7b4a4);if(curtain)t.bar([-.36,2.05,-.8],[-.36,2.05,.8],.03,chrome);for(let i=0;i<(curtain?8:0);i++){t.rod(-.36,2.03,-.74+i*.085,.05,.02,chrome);t.box(-.36+(i%2?.02:-.02),1.32,-.74+i*.085,.03,1.4,.085,i%2?0x7fa39b:0xd9e4dc)}return [.84,1.64,.6]
 },
 stove(t){t.box(0,.47,0,.76,.86,.62,enamel);t.box(0,.03,-.02,.7,.06,.54,0x26282a);t.box(0,.45,.318,.7,.52,.02,0xf5f3ea);t.box(0,.47,.33,.5,.3,.012,0x2c2f30);t.box(0,.11,.318,.7,.13,.02,0xf5f3ea);for(const q of [-1,1])t.box(q*.29,.66,.35,.03,.03,.05,chrome);t.box(0,.66,.375,.62,.03,.025,chrome);
  t.box(0,.91,0,.77,.025,.64,0xf5f3ea);for(const a of [-.18,.18])for(const b of [-.13,.14]){t.rod(a,.927,b,.22,.012,chrome);t.rod(a,.935,b,.13,.02,0x26282a);t.box(a,.95,b,.21,.012,.02,0x26282a);t.box(a,.95,b,.02,.012,.21,0x26282a)}
  t.box(0,1.06,-.29,.76,.28,.05,enamel);t.box(0,1.12,-.262,.2,.1,.008,0x2c2f30);t.box(.02,1.12,-.257,.07,.04,.004,0x9ed08a);for(let i=0;i<5;i++){t.disc(-.28+i*.14,.82,.335,.06,.03,.06,0x26282a,1.571);t.box(-.28+i*.14,.835,.352,.01,.03,.006,0xe9e0cb)}
  t.oval(.18,-.13,[[.955,.1,.1,0x9c3a26],[1.07,.12,.12,0xb4442c],[1.08,.125,.125,0xb4442c],[1.1,.06,.06,0xb4442c],[1.11,.001,.001,0xb4442c]],10);t.rod(.18,1.125,-.13,.035,.04,0x26282a);t.bar([.29,1.05,-.1],[.42,1.07,.02],.025,0x26282a);return [.77,.7,.95]},
 fridge(t,c=0xd9c98f){const lite=shadeHex(c,1.06),dark=shadeHex(c,.55);t.oval(0,-.02,[[.05,.37,.31,c],[1.66,.37,.31,c],[1.71,.35,.29,lite],[1.72,.001,.001,lite]],16,7);t.box(0,.03,0,.7,.06,.56,0x2c2f30);
  t.box(0,.66,.305,.71,1.18,.045,lite);t.box(0,1.47,.305,.71,.38,.045,lite);t.box(0,1.265,.285,.7,.025,.02,dark);
  for(const [y,l] of [[1.45,.2],[.96,.34]]){for(const e of [-1,1])t.box(-.29,y+e*l*.45,.342,.03,.03,.03,chrome);t.box(-.29,y,.362,.03,l,.022,chrome)}
  t.box(.12,1.5,.33,.16,.2,.006,0xf6f0dd);t.rod(.12,1.585,.334,.03,.012,0xc8492e);t.box(.2,1.0,.33,.1,.1,.006,0xc8492e);t.box(.06,.93,.33,.09,.07,.006,0x7fa39b);t.box(.24,1.62,.33,.12,.03,.006,chrome);return [.76,.72,1.72]},
 units(t,long=2,sink=true,upper=true){t.box(0,.48,-.02,long,.78,.54,0xb98d58);t.box(0,.05,-.05,long-.04,.1,.44,oakDark);t.box(0,.9,0,long,.06,.62,0xd6cdb6);t.box(0,.98,-.295,long,.1,.02,0xd6cdb6);const n=Math.round(long/.5);for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*long;t.box(u,.42,.285,long/n-.05,.66,.02,0xc79b64);t.box(u+.14,.62,.305,.03,.1,.03,chrome);if(upper){t.box(u,1.78,-.12,long/n-.02,.62,.32,0xb98d58);t.box(u,1.78,.045,long/n-.06,.54,.015,0xc79b64)}}
  if(sink){const q=-long*.2;t.oval(q,.03,[[.931,.27,.2,0xb9c2c2],[.945,.27,.2,0xb9c2c2],[.945,.24,.17,0x9aa6a6],[.935,.2,.14,0x6f7b7b],[.934,.001,.001,0x5d6868]],16,6);t.rod(q,.96,-.21,.06,.05,chrome);t.bar([q,.96,-.21],[q,1.14,-.2],.03,chrome);t.bar([q,1.14,-.2],[q,1.16,-.06],.028,chrome);t.bar([q,1.16,-.06],[q,1.1,-.04],.026,chrome);for(const e of [-1,1])t.box(q+e*.09,.965,-.21,.05,.03,.025,chrome)}t.rod(long*.3,1.02,-.08,.16,.2,0x4b7a86);t.rod(long*.42,.98,-.05,.1,.12,0xd9b23c);return [long,.6,.92]},
 table(t,w=1.1,d=.8,c=pine){t.box(0,.74,0,w,.05,d,c);for(const a of [-1,1])for(const b of [-1,1])t.box(a*(w/2-.07),.36,b*(d/2-.07),.06,.72,.06,oakDark);t.rod(.12,.8,.06,.09,.09,linen);t.rod(-.16,.775,-.05,.24,.02,linen);return [w,d,.76]},
 chair(t,c=0x9a5a3a){t.box(0,.45,0,.42,.05,.42,c);for(const a of [-1,1]){for(const b of [-1,1])t.box(a*.17,.215,b*.17,.04,.43,.04,oakDark);t.box(a*.18,.72,-.19,.04,.52,.04,oakDark);t.box(a*.17,.2,0,.025,.03,.32,oakDark)}t.box(0,.9,-.19,.38,.14,.03,c);t.box(0,.68,-.19,.33,.07,.025,c);return null},
 booth(t,c=0xa3382a){for(const q of [-1,1]){t.box(q*.78,.24,0,.46,.44,1.1,shadeHex(c,.7));t.box(q*.76,.49,0,.5,.1,1.1,c);t.box(q*1.02,.72,0,.12,.72,1.14,c);t.box(q*1.02,1.1,0,.15,.05,1.16,chrome)}t.box(0,.76,0,.76,.05,1.02,0xd9d3c2);t.box(0,.76,0,.79,.03,1.05,chrome);t.rod(0,.38,0,.1,.74,chrome);t.rod(0,.02,0,.44,.04,chrome);t.rod(0,.84,-.4,.07,.13,0xb8301f);t.rod(.09,.84,-.4,.07,.13,0xd9b23c);t.rod(-.18,.795,.18,.24,.02,0xf4efe2);t.rod(.2,.83,.12,.09,.09,0xf4efe2);return [2.2,1.12,1.12]},
 stool(t,c=0xa3382a){t.rod(0,.3,0,.07,.58,chrome);t.rod(0,.02,0,.34,.04,chrome);t.rod(0,.62,0,.36,.09,c);t.rod(0,.59,0,.38,.03,chrome);return null},
 counter(t,long=3,front=0xb9c2c2,top=0xd9d3c2){t.box(0,.5,0,long,1,.5,front);for(let i=0,n=Math.round(long/.2);i<n;i++)t.box(((i+.5)/n-.5)*long,.52,.255,.04,.9,.02,shadeHex(front,i%2?.8:1.12));t.box(0,1.03,.03,long+.08,.06,.64,top);t.box(0,1.03,.355,long+.08,.07,.015,0xa3382a);return [long,.6,1.06]},
 till(t){t.box(0,1.16,0,.36,.2,.34,0x54584f);t.box(0,1.32,-.08,.34,.16,.14,0x6b7065);t.box(0,1.34,0,.24,.07,.012,0x9ed08a);for(let i=0;i<12;i++)t.box(-.1+(i%4)*.066,1.27,.05+Math.floor(i/4)*.05,.045,.02,.035,0xe9e0cb);return null},
 // Shelving with rows of small goods, open to the front, or to both sides as a gondola.
 shelf(t,long=1.8,tall=1.8,goods=[0xb4442c,0xd9b23c,0x3f6f8a,0xe9e0cb,0x55733f],both=false,deep=.42){
  const rows=Math.max(2,Math.round(tall/.45)),d=both?deep*1.7:deep;
  for(const q of [-1,1])t.box(q*(long/2-.02),tall/2,0,.04,tall,d,0x8d8672);if(both)t.box(0,tall/2,0,long,tall,.04,0xa49c86);else t.box(0,tall/2,-d/2+.02,long,tall,.03,0xa49c86);
  for(let j=0;j<rows;j++){const y=.1+j*(tall-.14)/rows;t.box(0,y,0,long,.035,d,0xb8b09a);for(const f of both?[-1,1]:[1])for(let u=-long/2+.12;u<long/2-.08;){const w=Math.min(.09+.1*t.s.roll(),long/2-.04-u),h=.12+.17*t.s.roll();if(t.s.roll()<.86)t.box(u+w/2,y+.02+h/2,f*(both?d*.27:.03),w*.88,h,d*(both?.38:.6),goods[Math.floor(t.s.roll()*goods.length)]);u+=w}}
  return [long,d,tall]
 },
 cooler(t,long=2){t.box(0,.98,0,long,1.96,.7,0xdcdcd2);t.box(0,1.88,.02,long,.24,.72,0xb8301f);const n=Math.round(long/.7);for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*long;t.box(u,.94,.352,long/n-.08,1.56,.012,0x9cc4cc);for(let j=0;j<4;j++)for(let k=0;k<4;k++)t.rod(u+(k-1.5)*.13,.34+j*.38,.34,.075,.2,[0xb4442c,0x3f7a4a,0xd9b23c,0x5a3521][(i+j+k)%4]);t.box(u-long/n*.38,.95,.385,.03,.5,.04,chrome)}return [long,.74,2]},
 desk(t,w=1.4,c=0x7a5638){t.box(0,.74,0,w,.05,.7,c);for(const q of [-1,1])t.box(q*(w/2-.2),.36,0,.38,.72,.62,shadeHex(c,.82));for(let i=0;i<3;i++)t.box(w/2-.2,.16+i*.22,.32,.32,.18,.02,c);t.box(-.1,.775,.05,.36,.015,.28,0xf4efe2);t.rod(w*.3,.86,-.1,.2,.05,0x2c2f30);t.box(w*.3,.82,-.1,.22,.1,.2,0x2c2f30);return [w,.7,.78]},
 swivel(t,c=0x3c4b50){t.rod(0,.25,0,.06,.4,0x2c2f30);for(let i=0;i<5;i++){const a=i*1.257;t.bar([0,.09,0],[.23*Math.sin(a),.06,.23*Math.cos(a)],.04,0x2c2f30);t.rod(.23*Math.sin(a),.03,.23*Math.cos(a),.06,.05,rubber)}t.oval(0,0,[[.44,.2,.2,shadeHex(c,.7)],[.48,.23,.22,c],[.52,.22,.21,c],[.535,.001,.001,c]],12,4);t.box(0,.6,-.235,.08,.34,.03,0x2c2f30);t.box(0,.46,-.17,.08,.03,.14,0x2c2f30);t.box(0,.84,-.21,.4,.36,.06,c);t.box(0,.84,-.176,.32,.28,.012,shadeHex(c,1.15));return null},
 cabinet(t,c=0x6f7a70){t.box(0,.66,0,.46,1.32,.56,c);for(let i=0;i<4;i++){t.box(0,.2+i*.31,.285,.4,.27,.015,shadeHex(c,1.14));t.box(0,.24+i*.31,.3,.14,.03,.03,chrome)}return [.46,.58,1.32]},
 safe(t){t.box(0,.45,0,.66,.9,.6,0x3b4a43);t.box(0,.47,.305,.54,.72,.02,0x4d6057);t.rod(.02,.5,.33,.02,.02,chrome);t.ball(.02,.5,.33,.16,.16,.05,chrome);t.box(-.18,.48,.335,.05,.2,.04,chrome);return [.66,.62,.9]},
 sofa(t,c=0x8a6a3a){t.box(0,.24,0,1.9,.3,.82,shadeHex(c,.75));for(const q of [-1,1]){t.box(q*.44,.44,.06,.84,.16,.66,c);t.box(q*.9,.44,0,.16,.42,.84,c)}t.box(0,.66,-.32,1.9,.5,.2,c);t.box(-.6,.64,-.12,.34,.32,.12,0xc8703a,-.3);return [1.95,.85,.9]},
 television(t){t.box(0,.26,0,.9,.5,.46,oakDark);t.box(0,.77,0,.76,.54,.46,0x6d4b30);t.box(-.08,.79,.235,.5,.4,.02,0x2f3d3c);t.box(-.14,.86,.248,.16,.2,.004,0x567070);for(let i=0;i<2;i++)t.rod(.29,.9-i*.14,.235,.06,.05,chrome);t.bar([0,1.04,0],[-.3,1.5,0],.015,chrome);t.bar([0,1.04,0],[.26,1.5,.05],.015,chrome);return [.9,.5,1.05]},
 dresser(t,w=1.2,mirror=true){t.box(0,.44,0,w,.76,.46,pine);t.box(0,.835,.01,w+.04,.03,.5,oakDark);t.box(0,.04,0,w-.08,.08,.4,oakDark);for(let j=0;j<3;j++)for(const q of [-1,1]){t.box(q*w/4,.2+j*.24,.235,w/2-.06,.21,.02,0xa2794e);t.box(q*w/4,.2+j*.24,.25,w/2-.14,.14,.008,0xb08657);t.rod(q*w/4,.2+j*.24,.265,.04,.04,0xd6b25a)}
  if(mirror){t.box(0,1.22,-.215,w*.7,.7,.03,oakDark);t.box(0,1.22,-.198,w*.62,.62,.012,0x9fc0c6);t.box(-.1,1.26,-.19,.07,.4,.004,0xcfe2e4)}
  t.box(-w*.3,.91,0,.2,.12,.14,0xb4442c);t.box(-w*.3,.94,0,.21,.012,.15,0xd6b25a);t.rod(w*.28,.93,-.05,.07,.16,0x4b7a86);t.rod(w*.36,.9,.05,.05,.1,0xe7b4a4);return [w+.04,.5,.86]},
 stand(t){t.box(0,.28,0,.44,.56,.4,pine);t.box(0,.34,.205,.36,.2,.015,0xa2794e);t.rod(0,.6,0,.14,.06,0x4b7a86);t.rod(0,.68,0,.03,.14,chrome);t.rod(0,.82,0,.28,.2,0xf0d9a0);return [.44,.4,.6]},
 // Boxes stacked against each other: the big one, one beside it, one on top, one on the far side.
 crates(t,n=3,c=0x9a7448){const at=[[0,0,.6,0],[.62,0,.54,.04],[.04,.6,.5,-.12],[-.6,0,.5,.03],[.6,.54,.42,.1]].slice(0,n);let lo=0,hi=0;for(const [u,,k] of at){lo=Math.min(lo,u-k/2);hi=Math.max(hi,u+k/2)}
  const mid=(lo+hi)/2;for(const [i,[u,y,k,a]] of at.entries()){const tone=shadeHex(c,[1,.94,1.05,.9,1.1][i]);t.box(u-mid,y+k/2,0,k-.02,k,k-.02,tone,0,a);t.box(u-mid,y+k-.012,0,.09,.026,k-.016,0xd0b483,0,a);for(const f of [-1,1]){t.box(u-mid+f*(k/2-.01)*Math.sin(a),y+k*.55,f*(k/2-.01)*Math.cos(a),k*.4,k*.2,.008,0xe4d6b4,0,a)}}
  return [hi-lo,.62,n>2?1.1:.6]},
 sacks(t,rows=3,wide=1.5,c=[0xcdb98c,0xb9a273,0xd8c69d]){const n=Math.round(wide/.5);for(let j=0;j<rows;j++)for(let i=0;i<n;i++){t.ball(((i+.5)/n-.5)*wide+(j%2?.05:-.04),.14+j*.21,0,.58,.27,.82,c[(i+j)%3]);t.box(((i+.5)/n-.5)*wide+(j%2?.05:-.04),.26+j*.21,0,.22,.02,.3,[0x4e6a3a,0x9a3f2b,0x3f5f7a][(i*2+j)%3])}t.box(0,.03,0,wide+.1,.06,.9,oakDark);return [wide,.86,rows*.21+.1]},
 hay(t,n=2){for(let i=0;i<n;i++){const y=.24+(i>1?.48:0),u=i>1?0:(i-(n>1?.5:0))*.98;t.box(u,y,0,.95,.46,.55,i%2?0xd9ac49:0xcf9f3e);for(const q of [-.26,.26])t.box(u+q,y,0,.035,.475,.565,0x7b5a35)}return [n>1?1.95:.95,.58,n>2?.95:.48]},
 bin(t,c=0xcfa75a){t.box(0,.36,0,.72,.72,.62,pine);t.box(0,.3,.32,.6,.4,.015,0xa2794e);t.box(0,.7,.01,.62,.03,.52,c);t.ball(0,.72,0,.5,.18,.4,c);t.box(0,.86,-.27,.4,.2,.02,linen);return [.74,.64,.74]},
 bench(t,long=2.4){t.box(0,.86,0,long,.09,.68,pine);for(const q of [-1,1])t.box(q*(long/2-.1),.41,0,.1,.82,.6,oakDark);t.box(0,.26,0,long-.1,.05,.56,oakDark);t.box(0,1.6,-.33,long,.9,.03,0xa4906a);
  for(let i=0;i<8;i++){const u=(i/7-.5)*(long-.4),h=.2+.14*(i%3);t.box(u,1.72-h/2,-.3,.05,h,.02,i%2?0xb4442c:0x59605f);t.box(u,1.76,-.3,.11,.08,.02,0x9aa09c)}t.box(-long*.32,1,.1,.3,.18,.2,0x4a5b66);t.box(-long*.32,1.12,.18,.26,.1,.08,0x4a5b66);t.box(long*.2,1,0,.5,.2,.24,0xb4442c);t.box(long*.2,1.12,0,.3,.04,.04,0x2c2f30);t.rod(long*.4,.98,.1,.1,.16,0xd9b23c);t.box(-.1,.4,0,.5,.22,.34,0x7a5638);return [long,.7,.95]},
 chest(t,c=0xb8301f){t.box(0,.55,0,.72,.9,.46,c);for(let i=0;i<5;i++){t.box(0,.2+i*.17,.235,.64,.14,.012,shadeHex(c,1.14));t.box(0,.23+i*.17,.25,.5,.02,.02,chrome)}for(const a of [-.28,.28])t.rod(a,.06,.1,.12,.12,rubber);return [.72,.5,1]},
 tires(t,n=4){for(let i=0;i<n;i++){t.rod(.02*(i%2),.12+i*.21,0,.66,.2,rubber);t.rod(.02*(i%2),.12+i*.21,0,.32,.21,0x494a44)}return [.66,.66,n*.21]},
 rack(t,c=0x4b5559){t.box(0,.95,0,.62,1.9,.56,c);for(let i=0;i<6;i++){t.box(0,.26+i*.29,.285,.54,.25,.015,shadeHex(c,i%2?1.25:.8));for(let k=0;k<4;k++)t.box(-.2+k*.08,.3+i*.29,.3,.035,.035,.02,[0x8dff9e,0xe39946,0xb8301f][(i+k)%3]);if(i%2)for(const q of [.1,.2])t.rod(q,.26+i*.29,.29,.08,.04,0xd9d3c2)}return [.62,.58,1.9]},
 // The announcer's desk: mixer, two turntables and a microphone on an arm.
 console(t){t.box(0,.72,0,2.3,.07,.8,pine);for(const q of [-1,1])t.box(q*1.05,.35,0,.1,.7,.7,oakDark);t.box(0,.82,.02,.8,.12,.5,0x39424b,.12);for(let i=0;i<8;i++){t.box(-.32+i*.09,.89,.06,.02,.01,.26,0x1d2225);t.box(-.32+i*.09,.9,.02+.07*(i%3),.04,.03,.05,i%3?0xe9e0cb:0xb8301f)}for(const q of [-1,1])t.box(q*.2,.98,-.24,.3,.17,.05,0xf0e2b0);
  for(const q of [-1,1]){t.box(q*.8,.8,0,.5,.1,.46,0x5f5a52);t.rod(q*.8,.87,0,.4,.03,0x1c1c1e);t.rod(q*.8,.89,0,.13,.01,[0xb8301f,0xd9b23c][+(q>0)]);t.bar([q*.8+.2,.9,-.17],[q*.8+.08,.9,.06],.02,chrome)}
  t.bar([.5,.78,-.3],[.44,1.42,-.24],.025,0x2b2e30);t.bar([.44,1.42,-.24],[.08,1.28,.2],.025,0x2b2e30);t.ball(.06,1.24,.24,.1,.16,.1,0x8f979a);return [2.3,.82,.92]},
 records(t){t.box(0,.8,0,1.5,1.6,.36,oakDark);for(let j=0;j<4;j++){t.box(0,.22+j*.39,.02,1.4,.33,.34,0x3a2c1f);for(let i=0;i<34;i++)t.box(-.67+i*.0405,.2+j*.39+.01*(i%3),.04,.03,.29,.31,[0xb4442c,0xd9b23c,0x3f6f8a,0xe9e0cb,0x55733f,0x2c2f30][(i*7+j*5)%6])}return [1.5,.4,1.6]},
 jukebox(t){t.box(0,.62,0,.78,1.24,.5,0x7a3a26);t.rod(0,1.24,0,.5,.02,0xe0a436);t.box(0,1.3,0,.7,.16,.46,0xe0a436);t.box(0,.98,.255,.56,.34,.015,0xf6d98a);for(let i=0;i<4;i++)t.box(-.2+i*.133,.98,.268,.1,.26,.006,[0xb8301f,0x3f8a7e,0xb8301f,0x3f8a7e][i]);for(const q of [-1,1])t.box(q*.35,.62,.26,.06,1.16,.03,0xffb648);t.box(0,.42,.26,.5,.5,.015,0x3a2c1f);for(let i=0;i<5;i++)t.box(-.2+i*.1,.42,.27,.03,.48,.01,chrome);return [.8,.54,1.36]},
 rug(t,w=2,d=1.4,c=0x8d3f2c){t.box(0,.052,0,w,.012,d,c);t.box(0,.06,0,w-.24,.008,d-.24,0xd9b98a);t.box(0,.066,0,w-.4,.006,d-.4,c);return null},
 // A two-post hoist. Its arms reach under the sills, and the cable bar runs across the floor, clear of the car.
 lift(t,deck=1.02){const o=0xd9862c,dark=0x3a3c3a;for(const q of [-1,1]){t.box(q*1.42,.03,0,.5,.06,.62,dark);for(const e of [-1,1])t.box(q*1.42,1.3,e*.12,.2,2.54,.07,o);t.box(q*1.5,1.3,0,.05,2.54,.26,shadeHex(o,.8));t.box(q*1.42,2.6,0,.26,.08,.36,o);
  t.box(q*1.3,deck-.12,0,.12,.34,.34,dark);for(const f of [-1,1]){t.bar([q*1.26,deck-.17,f*.1],[q*.62,deck-.17,f*.85],.1,dark);t.rod(q*.62,deck-.1,f*.85,.16,.1,rubber)}for(const e of [-1,1])t.rod(q*1.42,.08,e*.24,.05,.05,chrome)}
  t.box(1.42,1.25,.2,.16,.24,.1,0x6b7065);t.rod(1.42,1.3,.26,.04,.02,0xb8301f);t.box(0,.035,0,2.4,.03,.16,0x6b6358);return null},
 // Two pieces that belong together are one entry here, so they are placed as one.
 deskset(t,w=1.4,c){const size=furniture.desk(t,w,c);furniture.swivel(beside(t,0,.68,true));return size},
 dining(t,w=1.1,d=.8,ends=false,c=pine){const size=furniture.table(t,w,d,c);for(const q of [-1,1]){const n=ends?1:Math.max(1,Math.floor(w/.6));for(let i=0;i<n;i++)furniture.chair(ends?turned(t,q*(w/2+.2),0,-q*Math.PI/2):beside(t,((i+.5)/n-.5)*w*q,q*(d/2+.2),q>0))}return size},
 bunk(t,quilt=0x5b6a4a){
  for(const a of [-1,1])for(const b of [-1,1])t.box(a*.43,.8,b*.99,.06,1.6,.06,0x4b5559);
  for(const y of [.38,1.18]){t.box(0,y,0,.88,.06,2,0x59646a);t.box(0,y+.1,0,.82,.15,1.92,linen);t.box(0,y+.17,.3,.86,.06,1.34,quilt);t.box(0,y+.2,-.7,.52,.1,.32,0xf4efe2);t.box(0,y+.18,-.3,.86,.05,.14,linen)}
  for(const y of [.7,1.5])for(const b of [-1,1])t.box(0,y,b*.99,.82,.04,.04,0x4b5559);for(let i=0;i<4;i++)t.box(.46,.55+i*.24,.72,.03,.03,.34,0x4b5559);t.box(.1,.14,.7,.5,.2,.4,0x54503c);return [.94,2.06,1.6]
 },
 lockers(t,n=3,c=0x5f7470){for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*n*.42;t.box(u,.92,0,.41,1.78,.46,c);t.box(u,.92,.235,.37,1.7,.015,shadeHex(c,i%2?1.12:1.04));for(let k=0;k<3;k++)t.box(u,1.52+k*.06,.246,.22,.02,.008,shadeHex(c,.6));t.box(u+.13,.95,.255,.025,.14,.03,chrome);t.box(u,1.7,.246,.12,.05,.006,linen)}t.box(0,.02,0,n*.42,.05,.42,0x2c2f30);return [n*.42,.5,1.82]},
 // A motor driving a pump, bolted to a plinth.
 pump(t,c=0x3f7f84){const dark=shadeHex(c,.7);t.box(0,.12,0,1.7,.24,.8,0x8d8a80);t.disc(-.42,.56,0,.56,.7,.56,c,0);for(let i=0;i<6;i++)t.box(-.42,.3+i*.1,0,.6,.03,.6,dark);t.box(-.42,.95,.0,.26,.12,.26,dark);t.bar([-.1,.52,0],[.3,.52,0],.12,chrome);
  t.disc(.46,.54,0,.62,.3,.62,shadeHex(c,1.12),1.571);t.disc(.46,.54,.17,.3,.06,.3,dark,1.571);for(let i=0;i<6;i++)t.ball(.46+.22*Math.cos(i*1.047),.54+.22*Math.sin(i*1.047),.17,.05,.05,.05,chrome);t.bar([.62,.7,0],[.62,1.5,0],.2,0x7f8a85);t.disc(.62,1.12,0,.32,.06,.32,dark);t.bar([.62,1.4,0],[.62,1.4,-.38],.18,0x7f8a85);t.disc(.62,1.56,0,.3,.04,.3,0xb8301f);return [1.75,.82,1.2]},
 vat(t,c=0x9fb0ae){t.oval(0,0,[[.06,.42,.42,shadeHex(c,.8)],[.3,.5,.5,c],[1.6,.5,.5,c],[1.78,.34,.34,shadeHex(c,1.1)],[1.82,.001,.001,c]],16);for(const y of [.4,1.5])t.oval(0,0,[[y,.52,.52,shadeHex(c,.7)],[y+.06,.52,.52,shadeHex(c,.7)]],16);for(let i=0;i<4;i++)t.box((i%2-.5)*.6,.1,(i>1?.3:-.3),.1,.22,.1,0x4b5559);
  t.disc(0,1.05,.51,.22,.05,.22,linen,1.571);t.box(.03,1.08,.54,.015,.08,.01,0xb8301f);t.bar([.3,1.6,.1],[.3,2,.1],.1,0x7f8a85);t.bar([.3,1.98,.1],[.3,1.98,-.5],.1,0x7f8a85);t.box(0,.42,.53,.26,.16,.01,0xd9b23c);return [1.04,1.06,1.8]},
 panel(t,c=0x7d8982){t.box(0,1,0,1,1.8,.3,c);t.box(0,.05,0,.94,.1,.28,0x2c2f30);for(const q of [-1,1]){t.box(q*.245,1,.155,.46,1.7,.015,shadeHex(c,1.1));t.box(q*.05,.95,.17,.02,.2,.03,chrome)}for(let i=0;i<4;i++){t.disc(-.36+i*.24,1.6,.17,.15,.03,.15,linen,1.571);t.box(-.35+i*.24,1.62,.19,.012,.07,.005,0xb8301f)}for(let i=0;i<8;i++)t.rod(-.36+(i%4)*.24,1.4-Math.floor(i/4)*.1,.17,.045,.03,[0xb8301f,0x58a55c,0xd9a441][i%3]);t.box(-.24,.55,.166,.24,.2,.006,0xe0b23c);t.bar([.2,1.9,-.05],[.2,2.3,-.05],.06,0x7f8a85);return [1,.34,1.9]},
 exam(t,c=0x5f8f8a){for(const a of [-1,1])for(const b of [-1,1])t.box(a*.28,.3,b*.8,.05,.6,.05,chrome);t.box(0,.2,0,.56,.03,1.6,chrome);t.box(0,.64,.12,.72,.12,1.64,c);t.box(0,.8,-.8,.72,.12,.56,c,-.55);t.box(0,.71,.2,.5,.012,1.4,0xf4efe2);t.box(0,.9,-.8,.44,.1,.28,0xf4efe2,-.55);t.box(0,.26,.2,.4,.12,.3,0xf4efe2);return [.76,2.1,.8]},
 medicine(t){t.box(0,.9,0,.9,1.8,.36,0xe4e6df);t.box(0,1.28,.17,.82,.94,.03,0x3f5a5f);for(let j=0;j<3;j++){t.box(0,.86+j*.3,.175,.8,.02,.04,linen);for(let i=0;i<7;i++)t.rod(-.34+i*.113,.94+j*.3,.2,.07,.13,[0xf4efe2,0x9a5a2c,0x7fa39b,0xb8301f,0x3f6f8a][(i*2+j)%5])}for(const q of [-1,1]){t.box(q*.21,.42,.185,.4,.68,.015,0xf4f4ee);t.box(q*.05,.45,.2,.02,.14,.02,chrome)}t.box(0,1.68,.19,.12,.035,.006,0xc82922);t.box(0,1.68,.19,.035,.12,.006,0xc82922);return [.92,.42,1.8]},
 barrels(t,n=3,c=0x3f6f73){for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*n*.64,k=shadeHex(c,i%2?.86:1.06);t.oval(u,0,[[.02,.28,.28,k],[.28,.28,.28,k],[.3,.3,.3,k],[.33,.28,.28,k],[.58,.28,.28,k],[.6,.3,.3,k],[.63,.28,.28,k],[.88,.28,.28,k],[.9,.29,.29,k],[.86,.26,.26,shadeHex(k,.8)],[.86,.001,.001,shadeHex(k,.8)]],12);t.rod(u+.12,.88,.08,.06,.04,chrome)}return [n*.64,.62,.9]},
 // Nets heaped over a low rack, with floats along the edge.
 nets(t,w=1.8,c=0x4c8069){t.box(0,.12,0,w,.08,.9,pine);for(let i=0;i<9;i++)t.ball((i/8-.5)*(w-.5),.3+.12*Math.sin(i*2.3)**2,.12*Math.sin(i*1.7),.6,.42,.72,i%2?c:shadeHex(c,.8));for(let i=0;i<12;i++)t.ball((i/11-.5)*(w-.14),.26+.1*Math.sin(i*3)**2,.4,.11,.11,.11,i%3?0xd9702c:0xf4efe2);return [w,.95,.6]},
 // Steel table with trays of the catch.
 sorting(t,w=2.2){t.box(0,.88,0,w,.05,.8,0xa9b4b4);t.box(0,.94,-.38,w,.1,.03,0xa9b4b4);for(const a of [-1,1])for(const b of [-1,1])t.box(a*(w/2-.08),.43,b*.32,.06,.86,.06,chrome);t.box(0,.2,0,w-.1,.03,.7,0x8f9a9a);const n=Math.floor(w/.62);for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*(w-.1);t.box(u,.94,.05,.5,.08,.5,i%2?0x3f7f84:0xd9d3c2);for(let k=0;k<7;k++)t.ball(u-.17+(k%4)*.11,.99,-.06+Math.floor(k/4)*.2,.13,.06,.2,i%2?0xd98a6a:0xa9b9bd)}return [w,.82,.95]},
 // Gas bottles chained upright.
 bottles(t,n=3){for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*n*.32,c=[0x2e6d52,0xb0392b,0xd7a43a][i%3];t.oval(u,0,[[.02,.12,.12,c],[1.15,.12,.12,c],[1.28,.06,.06,shadeHex(c,.8)],[1.42,.04,.04,chrome],[1.44,.001,.001,chrome]],10)}for(const y of [.5,1])t.box(0,y,.13,n*.32,.03,.012,0x34383a);t.box(0,.7,-.15,n*.32,1.3,.03,0x4b5559);return [n*.32,.34,1.4]},
 // A steel table with a frame half welded, its torch laid down beside it.
 weldtable(t){t.box(0,.82,0,2,.07,1,0x59605f);for(const a of [-1,1])for(const b of [-1,1])t.box(a*.9,.4,b*.4,.09,.8,.09,0x4b5559);for(const b of [-.25,.25])t.box(-.2,.9,b,1.2,.08,.08,0x7e5138);for(const a of [-.75,.35])t.box(a,.9,0,.08,.08,.5,0x7e5138);t.bar([-.75,.95,-.25],[.35,1.25,.25],.06,0x7e5138);t.bar([.6,.88,.3],[.85,.92,.05],.04,0xd7a43a);t.box(.75,.95,-.3,.26,.2,.24,0x2c2f30);t.box(.75,.98,-.17,.18,.1,.02,0x3f6f4a);return [2,1,.95]},
};
const turned=(t,u,o,yaw)=>{const c=Math.cos(yaw),n=Math.sin(yaw),at=(a,b)=>[u+a*c+b*n,o-a*n+b*c],put=k=>(a,y,b,w,h,d,color,rx=0,ry=0)=>{const [p,q]=at(a,b);t[k](p,y,q,w,h,d,color,rx,ry+yaw)};
 return {s:t.s,box:put('box'),rod:(a,y,b,w,h,c)=>{const [p,q]=at(a,b);t.rod(p,y,q,w,h,c)},ball:(a,y,b,...m)=>{const [p,q]=at(a,b);t.ball(p,y,q,...m)},bar:(p,q,w,c)=>{const [a,b]=at(p[0],p[2]),[e,f]=at(q[0],q[2]);t.bar([a,p[1],b],[e,q[1],f],w,c)},oval:(a,b,...m)=>{const [p,q]=at(a,b);t.oval(p,q,...m)},disc:(a,y,b,...m)=>{const [p,q]=at(a,b);t.disc(p,y,q,...m)}}};
const beside=(t,u,o,round)=>turned(t,u,o,round?Math.PI:0);

// ---------------------------------------------------------------- Furnishing rooms
// How much space a piece really takes, chairs and taps included.
function extent(kind,more){
 const e={u0:9,u1:-9,o0:9,o1:-9,top:0},box=(u,y,o,w,h,d,c,rx=0,ry=0)=>{const a=Math.abs(Math.cos(ry)),b=Math.abs(Math.sin(ry)),W=(w*a+d*b)/2,D=(d*a+w*b)/2+Math.abs(Math.sin(rx))*h/2;e.u0=Math.min(e.u0,u-W);e.u1=Math.max(e.u1,u+W);e.o0=Math.min(e.o0,o-D);e.o1=Math.max(e.o1,o+D);e.top=Math.max(e.top,y+h/2+Math.abs(Math.sin(rx))*d/2)};
 const size=furniture[kind]({s:{roll:()=>.5},box,ball:box,rod:(u,y,o,w,h)=>box(u,y,o,w,h,w),disc:(u,y,o,w,h,d,c,rx=0)=>box(u,y,o,w,Math.abs(Math.cos(rx))*h+Math.abs(Math.sin(rx))*d,Math.abs(Math.cos(rx))*d+Math.abs(Math.sin(rx))*h),
  oval:(u,o,rows)=>{for(const [y,a,b,,z=0] of rows)box(u,y,o+z,a*2,0,b*2)},bar:(p,q,w)=>{for(const v of [p,q])box(v[0],v[1],v[2],w,w,w)}},...more);
 if(size)box(0,0,0,size[0],0,size[1]);return e
}
// Sets furniture along the walls of a level's rooms. It keeps clear of doors and their swing, and
// puts nothing tall in front of a window.
function furnish(L){
 const {H}=L,taken=[],over=(a,b)=>a.x0<b.x1-.001&&a.x1>b.x0+.001&&a.z0<b.z1-.001&&a.z1>b.z0+.001,t=wallThick;
 const keep=(alongX,q,c,w,deep)=>taken.push(alongX?{x0:c-w/2,x1:c+w/2,z0:q-deep,z1:q+deep}:{x0:q-deep,x1:q+deep,z0:c-w/2,z1:c+w/2});
 for(const side in L.holes)for(const o of L.holes[side]){const [nx,nz]=sideOf[side];keep(!nx,nx*L.w/2+nz*L.d/2,o.c,o.w+.1,t+(o.w>1.5?.9:1.25))}
 const place=(kind,x,z,turn,more,room,[gx,gz]=[0,0])=>{
  const e=extent(kind,more),c=Math.round(Math.cos(turn)),n=Math.round(Math.sin(turn)),at=(u,o)=>[x+u*c+o*n,z-u*n+o*c],[a,b]=[at(e.u0,e.o0),at(e.u1,e.o1)];
  const r={x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),z0:Math.min(a[1],b[1]),z1:Math.max(a[1],b[1])};
  if(e.top<.1){L.put(kind,x,z,turn,...more);return true}
  if(r.x0<room.x0-.001||r.x1>room.x1+.001||r.z0<room.z0-.001||r.z1>room.z1+.001||taken.some(o=>over({x0:r.x0-gx,x1:r.x1+gx,z0:r.z0-gz,z1:r.z1+gz},o)))return false;
  for(const o of L.panes)if(e.top>o.low-.03&&over(r,o.alongX?{x0:o.c-o.w/2-.06,x1:o.c+o.w/2+.06,z0:o.q-.26,z1:o.q+.26}:{x0:o.q-.26,x1:o.q+.26,z0:o.c-o.w/2-.06,z1:o.c+o.w/2+.06}))return false;
  taken.push(r);L.put(kind,x,z,turn,...more);return true
 };
 const F={keep:(x0,x1,z0,z1)=>taken.push({x0,x1,z0,z1}),
  // A partition with doors in it. way says which side a door swings to: 1 is towards +x or +z's far side.
  split(alongX,q,from,to,color,doors=[],paint=0x7a5638){
   L.partition(alongX,q,from,to,color,doors.map(o=>({c:o.c,w:1.2,top:2.1,bare:o.bare})));
   for(const o of doors){if(o.bare){keep(alongX,q,o.c,1.2,.8);continue}
    // The leaf turns into one room only, and the other side needs just a step.
    const way=o.way||1,s=alongX?-way:way,deep=1.3;L.door(alongX,q,o.c,1.2,2.1,{color:o.color??paint,way});keep(alongX,q,o.c,1.18,.72);
    keep(alongX,q+s*deep/2,o.c-.08,1.42,deep/2)}
  },
  room:(x0,x1,z0,z1)=>({x0,x1,z0,z1}),
  // Along one wall, from its low end to its high end. A piece with no room there tries the other
  // walls, and is left out if none has any.
  line(room,side,items,gap=.04){
   for(const [kind,...more] of items){
    const e=extent(kind,more);let done=false;
    for(const q of side+'BRLF'.replace(side,'')){
     const [nx]=sideOf[q],turn={B:0,F:Math.PI,L:Math.PI/2,R:-Math.PI/2}[q],a0=nx?room.z0:room.x0,a1=nx?room.z1:room.x1,flip=q==='F'||q==='L',lo=flip?e.u1:-e.u0,hi=flip?-e.u0:e.u1,back=-e.o0+.015;
     for(let u=a0+lo+.01;u<=a1-hi+.001&&!done;u+=.04)done=place(kind,nx?(q==='L'?room.x0+back:room.x1-back):u,nx?u:(q==='B'?room.z0+back:room.z1-back),turn,more,room,nx?[0,gap]:[gap,0]);
     if(done)break
    }
    if(!done&&houseParts)console.log('NO ROOM',H.name,side,kind)
   }
  },
  at(room,kind,x,z,turn=0,...more){if(!place(kind,x,z,turn,more,room)&&houseParts)console.log('NO ROOM',H.name,'middle',kind)}
 };
 return F
}

// ---------------------------------------------------------------- The buildings most maps share
// A building drawn elsewhere as one closed shape, opened up. Draw it into `skin` in place of a
// sculpture: walls, windows and doors become real ones, and every other part goes to the side,
// floor or roof it belongs to, cut round the openings. Heights are measured from the ground.
function openShell(name,x,z,w,d,{heights,base=0,upper,face,outer,inner,upstairs=inner,doors,sill=1.6,wx=0,wz=0}){
 const f=d/2,H=openHouse(name,x,z,w,d,heights,base,upper,face),L=H.levels[0],k=H.lid,eave=H.h,holes={},sill_=(y,tall)=>Math.max(y,wallTop+.05+tall/2);
 for(const o of doors)(holes[o.side||='F']||=[]).push({c:o.c,w:o.w,top:o.top});
 for(const U of H.levels)if(!U.i||!upper)U.shell(outer,U.i?upstairs:inner,U.i?{}:holes);
 for(const o of doors){const [nx,nz]=sideOf[o.side];L.door(!nx,nx*(w/2-wallThick/2)+nz*(f-wallThick/2),o.c,o.w,o.top,o)}
 const sideAt=(a,b)=>Math.abs(b)-f>Math.abs(a)-w/2?b>0?'F':'B':a>0?'R':'L';
 const levelAt=y=>H.levels.findLast(U=>y>=U.y-.001)||L,lines=H.levels.flatMap(U=>[U.y,U.y+wallTop]).slice(1);
 const pick=(a,y,b)=>{if(y>eave-.13)return [k,0];const U=levelAt(y);return [y<U.y+wallTop&&!U.i?U.s.base:U.s[y<U.y+wallTop?'base':sideAt(a,b)],U.y]};
 // The part of an upright rectangle that no window or door takes away.
 const cut=(side,u,y,wide,tall)=>{
  let list=[[u-wide/2,u+wide/2,y-tall/2,y+tall/2]];
  const gaps=[...(holes[side]||[]).map(o=>[o.c-o.w/2,o.c+o.w/2,-1,base+o.top]),...H.levels.flatMap(U=>U.panes.filter(o=>o.side===side).map(o=>[o.c-o.w/2-.06,o.c+o.w/2+.06,U.y+o.low-.06,U.y+o.top+.06])),...lines.map(y=>[-99,99,y,y])];
  for(const [a,b,p,q] of gaps)list=list.flatMap(([u0,u1,y0,y1])=>u1<=a||u0>=b||y1<=p||y0>=q?[[u0,u1,y0,y1]]:[[u0,Math.max(u0,a),y0,y1],[Math.min(u1,b),u1,y0,y1],[Math.max(u0,a),Math.min(u1,b),y0,p],[Math.max(u0,a),Math.min(u1,b),q,y1]]).filter(([u0,u1,y0,y1])=>u1-u0>.01&&y1-y0>.004);
  return list
 };
 const skin={roll:L.s.base.roll,
  box(a,y,b,ww,h,dd,color,rx=0,ry=0,rz=0){
   a-=wx;b-=wz;
   if(ww>w-.2&&dd>d-.2&&y<eave-.2){
    // The body itself is made of walls here. Its footing goes round them.
    if(h<1)for(const side of 'FBLR')L.later.push(()=>{const [nx,nz]=sideOf[side];for(const [u0,u1,y0,y1] of cut(side,0,y,nx?dd:ww,h))L.s.base.box(nx?nx*(w/2):(u0+u1)/2,(y0+y1)/2-base,nz?nz*f:(u0+u1)/2,nx?.05:u1-u0,y1-y0,nx?u1-u0:.05,color)});return
   }
   const side=sideAt(a,b),nx=sideOf[side][0],near=Math.abs(nx?Math.abs(a)-w/2:Math.abs(b)-f)<.2;
   if(y>eave-.13||!near||Math.max(Math.abs(rx),Math.abs(ry),Math.abs(rz))>.1){L.later.push(()=>{const [s,o]=pick(a,y,b);s.box(a,y-o,b,ww,h,dd,color,rx,ry,rz)});return}
   L.later.push(()=>{for(const [u0,u1,y0,y1] of cut(side,nx?b:a,y,nx?dd:ww,h)){const u=(u0+u1)/2,m=(y0+y1)/2,[s,o]=pick(a,m,b);s.box(nx?a:u,m-o,nx?u:b,nx?ww:u1-u0,y1-y0,nx?u1-u0:dd,color,rx,ry,rz)}})
  },
  bar(p,q,wide,color){
   const lo=p[1]<q[1]?p:q,hi=lo===p?q:p,at=y=>lo.map((v,i)=>v+(hi[i]-v)*(hi[1]-lo[1]>.001?(y-lo[1])/(hi[1]-lo[1]):y)),marks=[lo[1],...[...lines,eave-.12].filter(y=>y>lo[1]&&y<hi[1]),hi[1]];
   const run=marks[0]===marks.at(-1)?[[lo,hi]]:marks.slice(1).map((y,i)=>[at(marks[i]),at(y)]);
   for(const [m,n] of run){const [s,o]=pick((m[0]+n[0])/2-wx,(m[1]+n[1])/2,(m[2]+n[2])/2-wz);s.bar([m[0]-wx,m[1]-o,m[2]-wz],[n[0]-wx,n[1]-o,n[2]-wz],wide,color)}
  },
  rod(a,y,b,...m){const [s,o]=pick(a-=wx,y,b-=wz);s.rod(a,y-o,b,...m)},geo(g,a,y,b,...m){const [s,o]=pick(a-=wx,y,b-=wz);s.geo(g,a,y-o,b,...m)},
  turned(a,b,rows,...m){const [s,o]=pick(a-=wx,rows[0][0],b-=wz);s.turned(a,b,o?rows.map(([y,...q])=>[y-o,...q]):rows,...m)},
  tri(a,b,c,...m){const v=p=>new T.Vector3(p.x-wx,p.y,p.z-wz);k.tri(v(a),v(b),v(c),...m)},
  // windowUnit() hands its window over, and painted doors are left out.
  window(a,y,b,wide,tall,yaw,o={}){a-=wx;b-=wz;const side=Math.abs(Math.sin(yaw))<.1?Math.cos(yaw)>0?'F':'B':Math.sin(yaw)>0?'R':'L',U=levelAt(y);tall=Math.min(tall,1);U.window(side,sideOf[side][0]?b:a,Math.max(sill_(y-U.y,tall),U.i?1.5:Math.min(sill,9)),wide,tall,o)},
  door:true
 };
 return {H,L,k,skin}
}
// cabin() in missions.js draws these from buildingShell(). `kind` says how to furnish one without
// a name, and `more` draws anything built onto it.
function openCabin(x,z,w,d,c,label,roof,style,{kind,more,face}={}){
 const n=Math.abs(Math.round(x+z)),f=d/2,roll=style==='metal'&&w>7&&{c:-w*.31,w:w*.22,top:2.3,kind:'roll'},home=style==='house';
 const inner=home?[0xd9cdb0,0xc9d2c4,0xd8c3a8][n%3]:style==='metal'?0xb4b8ae:0xd3cbb4;
 const {H,L,k,skin}=openShell(label||kind||'Cottage',x,z,w,d,{heights:[2.62],face,outer:c,inner,sill:home?1.62:1.6,doors:[{c:0,w:1.2,top:2.1,kind:home?'room':'shop',color:home?[0x7c3528,0x2f5361,0x4d5a35,0x6b4427][n%4]:style==='metal'?0x46565b:0x4b5f66},...roll?[roll]:[]]});
 skin.shutter=a=>roll&&a<0;
 buildingShell(skin,w,d,c,roof,style,n);more?.(skin,H,L);
 furnishCabin(H,L,kind||label||'',inner,home&&kind?'office':style);
 if(label&&style==='office')signBoard(L.groups.F,label,0,f+.14,2.78,Math.min(w*.8,3.2));
 else if(label&&!more){
  // Pitched roofs carry the board on posts above the gutter, clear of the slope.
  const l=Math.min(w*.8,3.6),q=f+.34;signBoard(H.roof,label,0,q+.035,3.13,l);
  k.box(0,3.13,q,l+.1,l*96/512+.1,.05,0x4b463e);for(const e of [-1,1]){k.bar([e*l*.38,2.5,q-.05],[e*l*.38,3.3,q-.05],.07,0x4b463e);k.bar([e*l*.38,3.25,q-.05],[e*l*.38,2.95,q-.75],.05,0x4b463e)}
 }
 return finishHouse(H)
}
function furnishCabin(H,L,label,paint,style,at){
 const {w,d}=L,t=wallThick,X=w/2-t,Z=d/2-t,F=furnish(L),is=(...a)=>a.some(q=>label.includes(q)),wood=[0x9a7046,0x8f673f,0xa47a4e],tile=[0xdfe6e0,0x8fb0ae],concrete=[0x8b8a84,0x868580],vinyl=[0xcfc4a8,0xb9b096];
 const wash=[['toilet'],['basin']];
 if(style==='house'){
  // Living room and kitchen in front. Bathroom and bedroom behind.
  const pz=-.12*d/5,px=-(.225+.05)*w/2+.03,back=[-Z,pz-.07],front=[pz+.07,Z];
  F.split(true,pz,-X,X,paint,[{c:px-.69,way:-1},{c:px+.92,way:-1}]);F.split(false,px,-Z,pz-.07,paint);
  L.floor(wood,-X,X,pz,Z,.3,1.7);L.floor(tile,-X,px,-Z,pz,.4,.4);L.floor([0xa8895e,0xa08158],px,X,-Z,pz,.3,1.6);
  const bath=F.room(-X,px-.07,...back),bed=F.room(px+.07,X,...back),main=F.room(-X,X,...front),run=X-(px+1.72);
  F.line(main,'B',[['stove'],['units',Math.max(.8,Math.min(2.2,run-1.72)),true,false],['fridge',[0xd9c98f,0xe4e2d8,0xa9c2bc][Math.abs(Math.round(H.x))%3]]],.02);
  F.line(main,'F',[['dining',1.1,.75,true]]);F.line({...main,x0:.7},'F',[['sofa',[0x8a6a3a,0x5f7d74,0x8d4a34][Math.abs(Math.round(H.z))%3]]]);
  F.line(bath,'L',[['tub',false]]);F.line(bath,'B',[['toilet']]);F.line(bath,'R',[['basin']]);
  F.line(bed,'R',[['bed',1.4,[0x7d3f35,0x3f5f7a,0x5b6a4a][Math.abs(Math.round(H.x+H.z))%3]]]);F.line(bed,'B',[['stand'],['dresser',1,false]]);
  F.at(main,'rug',.2,(front[0]+front[1])/2+.2,0,1.5,.9,0x4b6a72);return
 }
 // Everything else has its washroom at the right, and a second room there if the building is deep enough.
 const px=at??(.21*w)-.18,deep=d>=5.6,mid=deep?.35:0,side0=px+.07,store=is('WAREHOUSE','SHED','LOFT','CANNERY','CHANDLERY','SERVICE','PUMP','FILTER','FIRE CREW','BARRACKS','BUNK');
 const doors=deep?[{c:-Z/2-.1,way:-1},{c:Z/2+.1,way:-1}]:[{c:-.25,way:-1}];
 F.split(false,px,-Z,Z,paint,doors);if(deep)F.split(true,0,side0,X,paint);
 L.floor(store?concrete:is('CLINIC','AID','MARKET','MESS')?[0xe0ddd0,0xa9bdb8]:wood,-X,px,-Z,Z,store?1.6:is('CLINIC','AID','MARKET','MESS')?.5:.3,store?1.6:is('CLINIC','AID','MARKET','MESS')?.5:1.7);
 L.floor(tile,px,X,-Z,deep?0:Z,.4,.4);if(deep)L.floor(store?concrete:vinyl,px,X,0,Z,.6,.6);
 const main=F.room(-X,px-.07,-Z,Z),bath=F.room(side0,X,-Z,deep?-.07:Z),extra=deep&&F.room(side0,X,.07,Z),pair=(side,items,room=main)=>F.line(room,side,items);
 F.line(bath,'B',wash);
 const mx=(main.x0+main.x1)/2,boxes=[0x9a7448,0x8a6a42,0xb08a58,0x7a6248];
 if(is('PUMP')){pair('B',[['pump'],['pump',0x5a7f4a],['panel']]);pair('L',[['barrels',2],['bench',1.8]]);pair('R',[['chest'],['vat']]);if(extra)pair('R',[['deskset',1.2]],extra)}
 else if(is('FILTER')){for(let i=0;i<3;i++)F.at(main,'vat',-X+.75+i*1.12,-Z+.84,0,i===2?0x7fa09a:undefined);pair('L',[['panel'],['barrels',2,0x5a6f8a]]);pair('R',[['cabinet']]);pair('F',[['bench',1.4]])}
 else if(is('CANNERY')){pair('B',[['units',2,true,false],['crates',4]]);pair('L',[['barrels',2],['crates',3]]);F.at(main,'sorting',mx-.4,-.35,0,2.6);pair('R',[['shelf',1.2,1.7,boxes]]);if(extra)pair('R',[['deskset',1.2],['cabinet']],extra)}
 else if(is('LOFT')){pair('B',[['nets',2.2],['nets',1.8,0x3f6f8a],['barrels',2]]);pair('L',[['bench',1.6],['nets',1.4,0x7a5a3a]]);F.at(main,'nets',mx-.5,.1,0,2,0x5a7f4a);pair('R',[['crates',2],['cabinet']]);if(extra)pair('R',[['shelf',1.6,1.7,[0xd9702c,0xe9e0cb,0x3f6f8a]]],extra)}
 else if(is('WAREHOUSE','SHED','CHANDLERY','SERVICE')){
  pair('B',is('SERVICE')?[['bench',2],['chest'],['barrels',2]]:[['crates',5],['crates',3],['shelf',1.8,1.9,boxes],['crates',4]]);pair('L',[['shelf',1.8,1.9,boxes],['barrels',2]]);pair('R',[['crates',2],['shelf',1.2,1.9,boxes]]);
  if(d>6)for(const [i,u] of [-.33,-.02].entries())F.at(main,i?'crates':'shelf',mx+u*(main.x1-main.x0),-.1,0,...i?[4]:[2.2,1.4,is('CHANDLERY')?[0xd9702c,0xe9e0cb,0x3f6f8a,0xd9b23c]:boxes,true]);
  if(extra)pair('R',[['deskset',1.2],['cabinet']],extra)
 }else if(is('BUNK')){F.keep(-.95,.95,0,Z);F.at(main,'bunk',-X+.76,-Z+1.32,0,0x7d3f35);pair('B',[['bunk']]);pair('R',[['stove']]);pair('F',[['dining',1.1,.75,true]]);pair('R',[['lockers',3]])}
 else if(is('BARRACKS')){pair('B',[['bunk'],['stand'],['bunk',0x6a5a42],['lockers',2],['bunk']]);pair('L',[['lockers',3]]);pair('F',[['dining',1.1,.75,true]]);pair('R',[['lockers',2]]);if(extra)pair('R',[['deskset',1.2],['cabinet']],extra)}
 else if(is('FIRE CREW')){pair('B',[['bunk',0x7d3f35],['lockers',3,0x9a3f2b],['bunk',0x7d3f35]]);pair('L',[['barrels',2,0xb8301f],['deskset',1.1]]);pair('R',[['cabinet'],['shelf',1,1.5,[0xb8301f,0xd9b23c,0x2c2f30]]]);pair('F',[['chest']])}
 else if(is('MESS')){pair('B',[['stove'],['stove'],['units',2.2,true,false],['fridge',0xb9c2c2]]);for(const [i,u] of [-.3,.18].entries())F.at(main,'dining',mx+u*(main.x1-main.x0)-.1,.35+.25*i,0,1.9,.8);pair('L',[['cabinet']]);pair('F',[['counter',1.4]]);if(extra)pair('R',[['shelf',1.7,1.8],['crates',2]],extra)}
 else if(is('MARKET')){pair('L',[['cooler',2]]);pair('B',[['shelf',2,1.7],['shelf',1.6,1.7]]);F.at(main,'shelf',mx-.7,-.35,0,1.5,1.2,undefined,true);pair('R',[['counter',1.3,0x8d4a34,0xb9a37c]]);pair('F',[['bin',0xc5542f],['bin',0xd9a441]]);if(!deep)pair('F',[['crates',2]],bath)}
 else if(is('CLINIC','AID')){pair('L',[['exam'],['exam',0x6f8fa0]]);pair('B',[['medicine'],['stand'],['units',1.4,true,false],['medicine']]);pair('F',[['deskset',1.2]]);pair('R',[['cabinet']])}
 else if(is('QUARTERMASTER')){pair('B',[['shelf',1.8,1.8,[0x5b6a4a,0x4a4632,0x8d8a66]],['lockers',3,0x5b6a4a],['shelf',1.4,1.8,[0x5b6a4a,0x4a4632,0x8d8a66]]]);F.at(main,'counter',mx-.9,.45,0,1.9,0x6a6a4a,0xb9a37c);pair('L',[['crates',3,0x6a6a4a]]);pair('R',[['cabinet'],['crates',2,0x6a6a4a]])}
 else if(is('RADIO','AIR CONTROL')){pair('B',[['rack'],['rack'],['deskset',1.3,0x5f6a62],['rack']]);pair('L',[['deskset',1.1]]);pair('R',[['cabinet']]);pair('F',[['sofa',0x5f7d74]])}
 else{pair('B',[['deskset',1.4],['cabinet'],['cabinet'],['deskset',1.3]]);pair('L',[['shelf',1,1.6,[0xe9e0cb,0x3f6f8a,0xb4442c]],['safe']]);pair('F',[['sofa',0x7a5a3a]]);pair('R',[['cabinet'],['stand']]);if(extra)pair('R',[['deskset',1.4],['cabinet']],extra)}
}

// ---------------------------------------------------------------- Dry Creekbed
// Front doors face +z. Returns the open building.
function townHouse(x,z,w,d,name,trim){
 const f=d/2,feed=name.startsWith('FEED'),diner=name==='DINER',parts=name.startsWith('AUTO'),station=name.startsWith('RADIO'),gas=name.startsWith('LONE');
 const wall=feed?0x9b6b45:diner?0xe9dfc8:parts?0xb0603f:station?0xc3b9a0:0xe6c79d,dark=shadeHex(wall,.8),lite=shadeHex(wall,1.1),trimDark=shadeHex(trim,.72),cap=feed?0x5b4a3a:0x6b6358;
 const plaster=feed?0xb08a62:diner?0xcfe0d2:parts?0xc9bfa8:station?0xb7a888:0xe8dcc0;
 const H=openHouse(name,x,z,w,d,diner?[3.1,3]:[feed?3.5:3]),A=H.levels[0],Z=H.levels.at(-1),b=A.s.base,h=H.h,k=H.lid,each=fn=>{for(const q of [-1,1])fn(q)};
 const front=parts?[{c:-1.95,w:1.2,top:2.15},{c:.95,w:2.9,top:2.35},{c:4.5,w:2.4,top:2.35}]:[{c:0,w:1.2,top:2.15}];
 A.shell(wall,plaster,{F:front});
 for(const o of front)A.door(true,f-wallThick/2,o.c,o.w,o.top,{kind:o.w>2?'roll':'shop',color:trim,side:'F'});
 if(diner)Z.shell(wall,0xd8c7a2);
 // Footing, trim and parapets.
 for(const side of 'FBLR'){
  const long=side==='F'||side==='B'?w:d;let u=-long/2;
  for(const o of [...(side==='F'?front:[]),{c:long/2,w:0}]){const e=o.c-o.w/2;if(e-u>.05)A.clad(side,(u+e)/2,e-u,0,.4,.02,.06,feed?0x6d5a49:0x8d7763);u=o.c+o.w/2}
  if(feed&&side==='F')continue;
  const s=Z.s[side],[nx,nz]=sideOf[side],at=(y,tall,deep,wide,color,out)=>s.box(nx*(w/2+out),y-Z.y,nz*(f+out),nx?deep:wide,tall,nx?wide:deep,color);
  if(!feed){at(h+.2,.42,.16,long,wall,-.08);at(h+.43,.07,.26,long+.12,ivory,-.08);at(h-.12,.2,.07,long+.08,trim,.02)}
  if(diner)A.clad(side,0,long+.08,A.h-.14,A.h+.08,.03,.08,trim)
 }
 k.box(0,h+.04,0,w-.3,.08,d-.3,cap);for(let i=1;i<6;i++)k.box((i/6-.5)*w,h+.09,0,.05,.02,d-.4,shadeHex(cap,.86));for(let i=0;i<5;i++)k.box((k.roll()-.5)*(w-1.6),h+.095,(k.roll()-.5)*(d-1.4),.5+k.roll()*.7,.015,.4+k.roll()*.5,shadeHex(cap,i%2?.8:1.14));
 for(let i=0;i<60;i++)k.box((k.roll()-.5)*(w-.7),h+.09,(k.roll()-.5)*(d-.7),.05,.025,.05,shadeHex(cap,i%2?.7:1.3));
 rooftopUnit(k,-1.35,h+.08,-.55,1,0);roofVent(k,1.7,h+.08,-.9,1.1);roofVent(k,2.25,h+.08,.35,.75);
 k.bar([-.1,h+.2,-.4],[1.1,h+.2,-.4],.07,0x8d4f34);k.bar([1.1,h+.2,-.4],[1.1,h+.2,-1.5],.07,0x8d4f34);k.box(.7,h+.2,.75,.8,.24,.8,0x8d9290);k.box(.7,h+.34,.75,.88,.05,.88,0x7b807d);
 const F=A.s.F,face=A.groups.F,sign=(...a)=>shopSign(...a);
 const awn=(L,u,wide,y,a,c)=>{const s=L.s.F,n=Math.round(wide/.24);for(let i=0;i<n;i++){s.box(u+((i+.5)/n-.5)*wide,y,f+.42,wide/n,.06,.84,i%2?a:c,.42);s.box(u+((i+.5)/n-.5)*wide,y-.25,f+.8,wide/n,.16,.03,i%2?a:c)}};
 for(const o of front)b.box(o.c,.03,f+.32,o.w+.3,.06,.62,0x95816b);
 // Side and rear walls: windows, downspouts, a meter box and blown sand along the footing.
 const sides=gas?{L:[-1.78]}:parts?{L:[-2.16]}:station?{L:[-1.76]}:diner?{L:[-2.9,1.6],R:[3.05]}:{};
 for(const L of H.levels)for(const side of 'LR')for(const u of !L.i&&sides[side]||[-d*.27,d*.27])L.window(side,u,L.i?1.75:1.55,.95,L.i?.9:1.05,{frame:trim});
 each(q=>A.clad('B',q*(w/2-.12),.09,.1,h-.1,.08,.09,0x776556));
 A.clad('B',1.1,.42,1.1,1.7,.1,.2,0x7f8580);A.clad('B',1.1,.05,1.7,A.h,.1,.05,0x5f6560);
 for(const [u,y,o,e] of [[-2.3,.26,.45,.5],[-2.35,.74,.42,.42]])b.box(u,y,-f-o,e,e,e,0x9a7448,0,u*2);
 for(let i=0;i<30;i++){const a=b.roll()-.5,q=i%2?1:-1;if(i%4<2){if(q<0||front.every(o=>Math.abs(a*w-o.c)>o.w/2+.5))b.geo(sceneryBall,a*w,.03,q*(f+.12),.5+b.roll()*.7,.16,.3,0xc18c58)}else b.geo(sceneryBall,q*(w/2+.12),.03,a*d,.3,.16,.5+b.roll()*.6,0xc18c58)}
 const inFrom=-w/2+wallThick,inTo=w/2-wallThick,backTo=-f+wallThick,frontTo=f-wallThick,q90=Math.PI/2;

 if(gas){
  each(q=>A.window('F',q*2.3,1.5,1.9,1.3,{frame:trim,bars:2}));sign(face,name,'',0,2.62,f+.16,3.3,'#'+trimDark.toString(16).padStart(6,'0'));
  A.window('B',2.4,1.65,.9,.7,{frame:trim,bars:3});
  A.floor([0xd9d0b8,0xb86a4a],inFrom,inTo,-.75,frontTo,.5,.5);A.floor([0x9c9484,0x948c7d],inFrom,inTo,backTo,-.75,.6,.6);
  // Shop in front. Washroom and the back room behind it.
  A.partition(true,-.75,inFrom,inTo,plaster,[{c:-2.75,w:1.2,top:2.1},{c:1.2,w:1.3,top:2.15,bare:true}]);A.partition(false,-1.7,backTo,-.81,plaster);
  A.door(true,-.75,-2.75,1.2,2.1,{color:0x5f7d74});
  A.put('cooler',-3.4,1.65,q90,2.1);A.put('shelf',-1.55,1.1,q90,1.5,1.2,undefined,true);A.put('counter',2.3,1.05,Math.PI,2,0x8d4a34,0xb9a37c);A.put('till',2.6,1.02,0);A.put('shelf',3.55,.45,-q90,1.4,1.75,[0xe9e0cb,0xb8301f,0x2c2f30,0xd9b23c],false,.3);A.put('stool',2.4,.1,0,0x3c4b50);
  A.put('toilet',-3.35,-2.7,q90);A.put('basin',-2.2,-2.86,0);
  A.put('desk',2.7,-2.6,0,1.4);A.put('swivel',2.7,-1.95,Math.PI);A.put('safe',3.45,-1.35,-q90);A.put('cabinet',1.55,-2.8,0);A.put('crates',-.85,-2.7,0,3);A.put('shelf',.45,-2.88,0,1.1,1.75,[0x2c2f30,0xd9b23c,0xb4442c,0x3f6f8a]);
 }else if(diner){
  // Dining room, kitchen and washroom below. The owner lives upstairs.
  each(q=>{A.window('F',q*2.1,1.45,1.9,1.35,{frame:trim,bars:2});A.window('F',q*4.1,1.45,1.1,1.35,{frame:trim});Z.window('F',q*2.6,1.65,1.3,1.1,{frame:trim,shutter:0xb8402f})});Z.window('B',-3.3,1.7,.7,.6,{frame:trim});Z.window('B',.8,1.75,.7,.8,{frame:trim});A.window('B',-3.1,1.7,1,.7,{frame:trim,bars:3});
  awn(A,-2.9,3.9,2.62,trim,ivory);awn(A,2.9,3.9,2.62,trim,ivory);
  for(let i=0;i<40;i++){const u=(i/39-.5)*(w-.1);if(Math.abs(u)>.8)A.clad('F',u,.12,.02,.66,.05,.04,i%2?0xb9c2c2:0x929c9d)}
  k.box(0,h+.72,f-.35,3.5,.1,.14,0x4b5559);each(q=>k.bar([q*1.5,h,f-.35],[q*1.5,h+.8,f-.35],.09,0x4b5559));k.box(0,h+1.2,f-.35,3.7,.98,.16,0x2f4654);sign(H.roof,name,'Open all night',0,h+1.2,f-.26,3.5,'#a3382a');
  A.floor([0xe6e2d2,0x2f3a3c],inFrom,inTo,-1,frontTo,.5,.5);A.floor([0xb4684a,0xa85f43],inFrom,inTo,backTo,-1,.4,.4);
  A.partition(true,-1,inFrom,3.62,plaster,[{c:.55,w:1.2,top:2.2,bare:true},{c:2.4,w:1.2,top:2.1}]);A.partition(false,1.4,backTo,-1.06,plaster);
  A.door(true,-1,2.4,1.2,2.1,{color:0x4b7a86});
  addStairs(H,4.2,1.5,-2.3,1.1);
  A.put('booth',-3.6,2.95,0);A.put('booth',1.95,2.95,0);
  A.put('counter',-2.35,.35,0,3.5);A.put('till',-.95,.38,Math.PI);for(let i=0;i<5;i++)A.put('stool',-3.8+i*.72,1.08);A.put('jukebox',3.33,.5,-q90);
  A.put('stove',-3.9,-3.45,0);A.put('stove',-3.05,-3.45,0);A.put('units',-1.5,-3.5,0,2);A.put('fridge',-4.4,-1.75,q90,0xb9c2c2);A.put('table',-2.2,-1.45,0,1.7,.7,0xb9c2c2);A.put('fridge',.92,-3.45,0);
  A.put('toilet',4.38,-3.2,-q90);A.put('basin',2.4,-3.56,0);
  for(let i=0;i<5;i++)A.s.PX.box(-3.7+i*.5,1.75,-.92,.36,.46,.02,[0xb8301f,0xf0e7d3,0x2f7f83][i%3]);
  // Upstairs.
  const U=Z,hole={x0:3.6,x1:4.8,z0:-2.3,z1:1.5},boards=[0x9a7046,0x8f673f,0xa47a4e];
  for(const [a0,a1,b0,b1] of [[-w/2+.05,hole.x0,-f+.05,f-.05],[hole.x0,w/2-.05,-f+.05,hole.z0],[hole.x0,w/2-.05,hole.z1,f-.05],[hole.x1,w/2-.05,hole.z0,hole.z1]])U.s.base.box((a0+a1)/2,-.05,(b0+b1)/2,a1-a0,.1,b1-b0,0x7a5a3a);
  U.floor(boards,-1.35,hole.x0,backTo,frontTo,.3,1.9,.012);U.floor(boards,hole.x0,inTo,backTo,hole.z0,.3,1.9,.012);U.floor(boards,hole.x0,inTo,hole.z1,frontTo,.3,1.9,.012);U.floor([0xa8895e,0xa08158],inFrom,-1.35,-.75,frontTo,.3,1.6,.012);U.floor([0xdfe6e0,0x8fb0ae],inFrom,-1.35,backTo,-.75,.4,.4,.012);
  U.partition(false,-1.35,backTo,frontTo,0xd8c7a2,[{c:-2,w:1.2,top:2.1},{c:.6,w:1.2,top:2.1}]);U.partition(true,-.75,inFrom,-1.41,0xd8c7a2);
  U.door(false,-1.35,-2,1.2,2.1,{color:0x8a633f});U.door(false,-1.35,.6,1.2,2.1,{color:0x8a633f});
  U.put('bed',-3.75,2,q90,1.5);U.put('stand',-4.55,.75,q90);U.put('dresser',-2.6,3.5,Math.PI,1.2,false);U.put('rug',-2.9,.6,0,1.8,1.2,0x4b6a72);
  U.put('tub',-4.35,-2.5,0);U.put('toilet',-3.2,-3.35,0);U.put('basin',-2.2,-3.56,0);
  U.put('units',-.42,-3.5,0,1.6);U.put('stove',.8,-3.46,0);U.put('fridge',1.64,-3.45,0);U.put('table',1.3,-1.1,0,1.2,.8);U.put('chair',1.3,-.45,Math.PI);U.put('chair',1.3,-1.75,0);
  U.put('sofa',1.2,3.25,Math.PI);U.put('rug',1.2,1.95,0,2.4,1.5);U.put('television',1.2,.75,0)
 }else if(parts){
  // Shop on the left with the stock room and washroom behind it, two bays on the right.
  A.window('F',-4.25,1.45,2.5,1.4,{frame:trim,bars:3});awn(A,-4.25,3.1,2.42,trim,ivory);
  for(const u of [-5.94,-2.72,5.94])A.clad('F',u,.2,.4,3,.05,.1,dark);for(const u of [-.75,2.62,3.05,5.92]){b.rod(u,.42,f+.62,.16,.84,0xe0a436);b.rod(u,.6,f+.62,.17,.1,0x37332f)}
  for(let i=0;i<4;i++){b.geo(sceneryRod,2.82,.12+i*.2,f+.5,.62,.19,.62,rubber);b.geo(sceneryRod,2.82,.12+i*.2,f+.5,.3,.2,.3,0x494a44)}
  F.box(-.4,3.72,f+.02,7.5,1.95,.12,0x5b3024);for(const u of [-3.6,-1.4,.8,3])k.bar([u,3.1,f-1.3],[u,4.5,f-.04],.07,0x6e6257);sign(face,name,'Tires  •  Batteries  •  Mufflers',-.4,3.72,f+.1,6.9,'#7c3122');
  rooftopUnit(k,3.4,h+.08,1.3,1,0);roofVent(k,-3.9,h+.08,1.2,1);roofVent(k,-4.5,h+.08,-1.8,.8);roofVent(k,4.6,h+.08,-2.3,.9);k.bar([3.4,h+.2,.5],[1.7,h+.2,-.9],.07,0x8d4f34);
  for(let r=0;r<9;r++)for(let i=0;i<12;i++)if(b.roll()<.3)A.clad('B',(i/11-.5)*(w-.5)+(r%2?.12:0),.42,.45+r*.26,.65+r*.26,.005,.02,b.roll()<.5?dark:lite);
  for(let r=0;r<2;r++)for(let i=0;i<8;i++)b.geo(sceneryRod,-4.9+i*.32,.42+r*.72,-f-.42,.64,.22,.64,i%3?rubber:0x2f2f2a,0,0,q90);for(const y of [.08,.82])for(const q of [-.58,-.26])b.bar([-5.2,y,-f+q],[-2.4,y,-f+q],.05,0x77736a);for(const u of [-5.2,-2.4])for(const q of [-.58,-.26])b.bar([u,0,-f+q],[u,1.5,-f+q],.05,0x77736a);
  A.floor([0xcfc4a8,0x8f8a78],inFrom,-.95,-1.5,frontTo,.5,.5);A.floor([0x9c9484,0x948c7d],inFrom,-.95,backTo,-1.5,.6,.6);A.floor([0x8b8a84,0x868580],-.95,inTo,backTo,frontTo,1.7,1.9);
  A.partition(false,-.95,backTo,frontTo,plaster,[{c:-.3,w:1.3,top:2.15,bare:true}]);A.partition(true,-1.5,inFrom,-1.01,plaster,[{c:-4.9,w:1.2,top:2.1},{c:-2.2,w:1.2,top:2.1}]);A.partition(false,-3.9,backTo,-1.56,plaster);
  A.door(true,-1.5,-4.9,1.2,2.1,{color:0x5f7d74});A.door(true,-1.5,-2.2,1.2,2.1);
  A.put('counter',-4.1,.35,0,2.4,0x7a5638,0xb9a37c);A.put('till',-3.5,.35,Math.PI);A.put('shelf',-3.55,-1.2,0,1.3,1.9,[0xb4442c,0xd9b23c,0x2c2f30,0x3f6f8a],false,.3);A.put('shelf',-5.55,2.35,q90,1.9,1.6);A.put('shelf',-3.4,2.75,q90,1.4,1.15,[0x2c2f30,0xb4442c,0xa5a69c,0xd9b23c],true);
  A.put('toilet',-5.35,-3.3,q90);A.put('basin',-4.4,-3.56,0);
  A.put('shelf',-3.5,-2.7,q90,1.8,1.9,[0x9a7448,0x8a6a42,0x2c2f30,0xb4442c]);A.put('crates',-1.68,-3.45,0,2);H.cache={x:-2.5,z:-3,label:'Stock room locker'};
  A.put('bench',2.3,-3.45,0,2.8);A.put('chest',.45,-3.5,0);A.put('tires',5.4,-3.4,0,5);A.put('tires',4.6,-3.45,0,3);A.put('tires',5.45,-2.6,0,2);A.put('shelf',5.6,-.65,-q90,1.8,1.9,[0x2c2f30,0x9aa09c,0xb4442c,0x3f6f8a]);
  // A pickup up on the hoist, with room to walk under it.
  A.put('lift',2.75,-.6,0);const car=new T.Group();car.position.set(2.75,1.05,-.6);car.rotation.y=q90;A.groups.in.add(car);civilianVehicle(car,'pickup',4.2,0x4b7a86);A.solid(1.33,-.6,.3,.4,2.5);A.solid(4.17,-.6,.3,.4,2.5);
  for(const [a,c,r] of [[.7,1.8,.5],[3,-.2,.6],[4.4,2,.42]])b.geo(sceneryRod,a,.047,c,r*2,.006,r*1.4,0x4c4a46)
 }else if(feed){
  // Board and batten behind a tall false front. Shop on the right, hay and sacks on the left.
  for(const side of 'FBLR'){const long=side==='F'||side==='B'?w:d,n=Math.round(long/.22);for(let i=0;i<=n;i++)A.clad(side,(i/n-.5)*long,.05,.4,3.45,.01,.05,i%2?dark:lite)}
  for(let i=0;i<9;i++)F.box(0,2.62+i*.235,f+.07,w+.16,.215,.12,[0x8f623f,0xa0714a,0x966844][i%3],0,0,.0015*Math.sin(i*5));
  F.box(0,4.76,f+.09,w+.5,.16,.3,ivory);F.box(0,4.6,f+.06,w+.3,.12,.2,trim);each(q=>{F.box(q*(w/2+.02),3.62,f+.1,.2,2.2,.16,ivory);k.bar([q*2.2,h+.9,f-.1],[q*2.2,h+.1,f-1.5],.08,0x6d5137)});
  each(q=>{A.window('F',q*2.3,1.5,1.5,1.3,{frame:trim});awn(A,q*2.3,1.9,2.42,ivory,trim)});sign(face,name,'formerly Chuck’s',0,3.72,f+.15,4.9,'#3f4d29');
  b.box(0,.03,f+.5,w+.1,.06,1,0x7c5c3f);for(let i=0;i<Math.round(w/.4);i++)b.box(-w/2+.2+i*.4,.065,f+.5,.36,.02,.98,i%2?0x8a6848:0x765639);
  for(const [u,y,o,a] of [[-2.5,.2,.55,0],[-2.48,.42,.52,.1],[-1.94,.2,.6,.2],[-2.2,.64,.55,-.1]])b.geo(sceneryBall,u,y,f+o,.3,.12,.2,[0xcdb98c,0xb9a273,0xd8c69d][Math.round(y*9)%3],0,a,0);
  b.box(2.2,.3,f+.55,.92,.48,.5,0xd9ac49);for(const q of [-.25,.25])b.box(2.2+q,.3,f+.55,.04,.5,.52,0x7b5a35);
  A.floor([0x8f6a42,0x86623c,0x98734a],inFrom,inTo,backTo,frontTo,.28,1.7);
  A.partition(false,-1.5,backTo,frontTo,plaster,[{c:-.5,w:1.5,top:2.3,bare:true}]);
  A.put('counter',2.6,-.7,0,2.2,0x8a633f,0xb58a58);A.put('till',3.1,-.7,Math.PI);A.put('shelf',2.2,-2.3,0,3.2,2,[0xcdb98c,0xb4442c,0xe9e0cb,0x4e6a3a,0xd9b23c]);for(const [i,c] of [0xcfa75a,0x8d5a34,0xd8cf9c].entries())A.put('bin',3.95,.4+i*.75,-q90,c);
  A.put('sacks',-.5,-2,0,3,1.2);A.put('hay',-3.1,-2.1,0,3);A.put('sacks',-3.4,1.95,0,4,1.4);A.put('hay',-3.95,.3,q90,2);A.put('shelf',-1.78,1.6,-q90,1.2,1.7,[0x59605f,0x8a633f,0xb4442c],false,.3)
 }else{
  // Radio KCTX: lobby, a studio behind glass, the transmitter room and a washroom.
  each(q=>A.window('F',q*2.6,1.5,1.7,1.25,{frame:trim,bars:2}));sign(face,name,'',0,2.64,f+.16,3.3,'#'+trimDark.toString(16).padStart(6,'0'));A.window('B',1.72,1.75,.65,.6,{frame:trim,bars:3});
  k.bar([2.3,h,-1.6],[2.3,h+2.1,-1.6],.08,0x8c8f8a);for(let i=0;i<4;i++)k.bar([1.9,h+.9+i*.36,-1.6],[2.7,h+.9+i*.36,-1.6],.03,0xc9c7ba);k.geo(sceneryRod,-2.3,h+.52,1,.72,.09,.72,0xc9c5b5,1.05);k.bar([-2.3,h+.52,1],[-2.3,h+.72,1.32],.03,0x5b5f5c);k.box(-2.3,h+.2,.8,.1,.4,.1,0x5b5f5c);
  A.floor([0xa9805a,0xa17953],-1.3,inTo,-.5,frontTo,.32,1.6);A.floor([0x5c3b34,0x633f37],inFrom,-1.3,backTo,frontTo,.8,.8);A.floor([0x8b8a84,0x868580],-1.3,2.2,backTo,-.5,.6,.6);A.floor([0xdfe6e0,0x8fb0ae],2.2,inTo,backTo,-.5,.4,.4);
  A.partition(false,-1.3,backTo,frontTo,plaster,[{c:2,w:1.2,top:2.1}]);A.partition(true,-.5,-1.24,inTo,plaster,[{c:.4,w:1.2,top:2.1},{c:3.3,w:1.2,top:2.1}]);A.partition(false,2.2,backTo,-.56,plaster);
  A.door(false,-1.3,2,1.2,2.1,{color:0x7c3122});A.door(true,-.5,.4,1.2,2.1,{color:0x4b5559});A.door(true,-.5,3.3,1.2,2.1,{color:0x5f7d74});
  // Studio window, the lamp over its door and acoustic panels.
  A.pane('PZ',false,-1.3,.4,1.55,1.5,.8,1,{frame:oakDark,curtains:false});A.s.PZ.box(-1.18,2.32,2,.1,.22,.62,0x2c2f30);A.s.PZ.box(-1.12,2.32,2,.02,.15,.52,0xff5a36);
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){if(i<3)A.s.B.box(-2.66+i*.52,1.4+j*.6,backTo+.04,.5,.5,.06,(i+j)%2?0x6b5a48:0x7d6a54);A.s.L.box(inFrom+.04,1.4+j*.6,-1.02+i*.3,.06,.5,.26,(i+j)%2?0x6b5a48:0x7d6a54)}
  A.put('console',-2.9,-.8,-q90);A.put('swivel',-3.75,-.8,q90);A.put('records',-3.5,-2.85,0);A.put('chair',-1.95,-.8,-q90);A.put('records',-4.1,1.6,q90);
  A.put('desk',2,1.55,0,1.5);A.put('swivel',2,.9,0);A.put('sofa',3.2,2.65,Math.PI,0x5f7d74);A.put('rug',.6,1.6,0,1.6,1.9,0x3f5f7a);
  for(let i=0;i<3;i++)A.put('rack',-.75+i*.66,-2.75,0);A.put('bench',1.75,-1.7,-q90,1.5);
  A.put('toilet',3.95,-2.6,-q90);A.put('basin',2.75,-2.86,0)
 }
 if(H.cache)H.tick=fieldCache(x+H.cache.x,z+H.cache.z,H.cache.label);
 return finishHouse(H)
}
