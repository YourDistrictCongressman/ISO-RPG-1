'use strict';
// Buildings soldiers can walk into: rooms with furniture, doors they open, stairs and a cutaway view.
//
// openHouse() starts one and returns the tools to fill it in. Every part belongs to a side of the
// building (F front, B back, L left, R right), to the partitions, the furniture or the roof, and
// houseTick() decides which of those the player can see through. Nothing here is tied to one map.
const houses=[],houseDoors=[];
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
function openHouse(name,x,z,w,d,heights){
 const f=d/2,H={name,x,z,w,d,h:heights.reduce((a,b)=>a+b),levels:[],faders:[],doors:[],view:[-1,-1]};
 const group=(level,part,y)=>{const g=new T.Group();g.name=name+' '+part;g.position.set(x,y,z);scene.add(g);H.faders.push({g,level,part,k:1,mats:[]});return g};
 houses.push(H);let floor=0;
 for(const [i,h] of heights.entries()){
  const L={i,h,y:floor,solids:[],groups:{},s:{},H};floor+=h;H.levels.push(L);
  for(const [n,part] of ['base','in','F','B','L','R','PX','PZ'].entries()){L.groups[part]=group(i,part,L.y);L.s[part]=sculpt(x*3+z+n*7+i*31)}
  L.solid=(a,b,w,d,h)=>{const o={x:x+a,z:z+b,w,d,h:i?9:h,house:H};(i?L.solids:blocks).push(o);return o};
  // Part of a wall face, cut where the cutaway cuts. u runs along the side, y0 to y1 is its height.
  L.clad=(side,u,wide,y0,y1,out,deep,color)=>{
   const [nx,nz]=sideOf[side],part=(s,a,b)=>b-a>.001&&s.box(nx?nx*(w/2+out):u,(a+b)/2,nz?nz*(f+out):u,nx?deep:wide,b-a,nx?wide:deep,color);
   for(const o of L.holes[side]||[])if(Math.abs(u-o.c)<o.w/2)y0=Math.max(y0,o.top);
   part(L.s.base,y0,Math.min(y1,wallTop));part(L.s[side],Math.max(y0,wallTop),y1)
  };
  L.holes={};
  // One straight wall with openings. Layers are [offset from the middle, thickness, color].
  L.wall=(alongX,q,from,to,holes,layers,upper,tall)=>{
   const run=[...holes].sort((a,b)=>a.c-b.c),bits=[];let at=from;
   for(const o of run){bits.push([at,o.c-o.w/2]);at=o.c+o.w/2}bits.push([at,to]);
   const put=(s,a,b,y0,y1,[o,t,c],k=0)=>s.box(alongX?(a+b)/2:q+o,(y0+y1)/2,alongX?q+o:(a+b)/2,alongX?b-a:t+k,y1-y0,alongX?t+k:b-a,c);
   for(const [a,b] of bits)if(b-a>.02){
    for(const l of layers){put(L.s.base,a,b,0,wallTop,l);put(upper,a,b,wallTop-.015,h,l)}
    // A dark cap finishes the cut and skirting meets the floor.
    put(L.s.base,a,b,wallTop-.02,wallTop+.012,[0,wallThick-.012,0x4a4038]);
    L.solid(alongX?(a+b)/2:q,alongX?q:(a+b)/2,alongX?b-a:wallThick,alongX?wallThick:b-a,tall)
   }
   for(const o of run)for(const l of layers)put(upper,o.c-o.w/2,o.c+o.w/2,o.top,h,l)
  };
  L.shell=(outer,inner,holes={})=>{
   L.holes=holes;const t=wallThick/2,o=t/2;
   for(const side of 'FBLR'){
    const [nx,nz]=sideOf[side],n=nx||nz;
    L.wall(!nx,n*((nx?w/2:f)-t),nx?-f+wallThick:-w/2,nx?f-wallThick:w/2,holes[side]||[],[[n*o,t,outer],[-n*o,t,inner]],L.s[side],H.h)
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
  // A window seen from both sides.
  L.window=(side,u,y,wide,tall,o={})=>{
   const [nx,nz]=sideOf[side],a=nx?nx*Math.PI/2:nz>0?0:Math.PI,put=(k,turn)=>windowUnit(L.s[side],nx?nx*(w/2-k):u,y,nz?nz*(f-k):u,wide,tall,a+turn,o);
   put(0,0);put(wallThick,Math.PI)
  };
  // Furniture. Its front faces a, and a quarter turn swaps its footprint.
  L.put=(kind,a,b,turn=0,...more)=>{
   const c=Math.cos(turn),n=Math.sin(turn),s=L.s.in,to=(u,o)=>[a+u*c+o*n,b-u*n+o*c];
   const tool={s,box:(u,y,o,w,h,d,color,rx=0,ry=0)=>{const [p,q]=to(u,o);s.box(p,y,q,w,h,d,color,rx,turn+ry,0)},rod:(u,y,o,w,h,color)=>{const [p,q]=to(u,o);s.rod(p,y,q,w,h,color)},ball:(u,y,o,w,h,d,color)=>{const [p,q]=to(u,o);s.geo(sceneryBall,p,y,q,w/2,h/2,d/2,color,0,turn,0)},bar:(p,o,w,color)=>{const [a,b]=to(p[0],p[2]),[c,d]=to(o[0],o[2]);s.bar([a,p[1],b],[c,o[1],d],w,color)}};
   const size=furniture[kind](tool,...more);
   if(size)L.solid(a,b,Math.abs(c)>.5?size[0]:size[1],Math.abs(c)>.5?size[1]:size[0],size[2])
  };
  L.door=(alongX,q,c,wide,top,o)=>addDoor(L,alongX,q,c,wide,top,o)
 }
 H.roof=group(heights.length,'roof',0);H.lid=sculpt(x+z*5);
 return H
}
function finishHouse(H){
 for(const L of H.levels)for(const part in L.s)if(L.s[part].count)L.s[part].mesh(L.groups[part]);
 H.lid.mesh(H.roof);
 // Every part fades on its own, so none of them share paint.
 for(const e of H.faders)e.g.traverse(m=>{if(m.isMesh){m.material=m.material.clone();e.mats.push(m)}});
 if(H.up)H.up.cells=cellGrid(H.up.solids);
 // The whole building as one block, for orders pointed at it while it is closed.
 H.hull={x:H.x,z:H.z,w:H.w,d:H.d,h:H.h};
 return H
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

// ---------------------------------------------------------------- Doors
// kind: 'shop' has glass, 'room' is a plain leaf, 'roll' is a garage shutter that only opens by hand.
function addDoor(L,alongX,q,c,w,top,{kind='room',color=0x6d4b30,side}={}){
 const {H}=L,leaf=new T.Group(),s=sculpt(c*7+q*3+w),roll=kind==='roll',dark=shadeHex(color,.72);
 leaf.name=H.name+' door';(side?scene:L.groups.in).add(leaf);
 const spot=V((alongX?c:q),(alongX?q:c)),p=V(H.x+spot.x,H.z+spot.z,L.y);
 leaf.position.set(alongX?c-w/2:q,0,alongX?q:c-w/2);if(side)leaf.position.add(V(H.x,H.z));
 const rest=alongX?0:-Math.PI/2;leaf.rotation.y=rest;
 let grip;
 if(roll){
  leaf.position.y=top;
  for(let y=.1;y<top;y+=.2)s.box(w/2,-y,0,w-.02,.19,.05,(y*5|0)%2?0x8f9791:0x858d87);
  for(let i=1;i<4;i++)for(const f of [-1,1])s.box(w*i/4,-top+1.72,f*.03,w/6,.28,.02,0x31464d);
  for(const f of [-1,1])s.box(w/2,-top+.3,f*.045,.36,.07,.05,0x3a3c3a)
 }else{
  s.box(w/2,top/2,0,w-.03,top-.04,.055,color);
  for(const f of [-1,1]){
   if(kind==='shop'){s.box(w/2,1.38,f*.03,w*.68,1.15,.012,0x31464d);s.box(w*.42,1.46,f*.038,.1,.8,.006,0x4b6a72,0,0,-.35);s.box(w/2,.4,f*.03,w*.72,.32,.012,dark);s.box(w*.54,1.62,f*.044,.32,.17,.008,0xe9dcc0)}
   else{s.box(w/2,1.5,f*.03,w*.62,.82,.012,dark);s.box(w/2,.52,f*.03,w*.62,.68,.012,dark)}
   s.box(w-.1,1.02,f*.06,.05,.2,.06,0xe2c27a)
  }
 }
 s.mesh(leaf);grip=new T.Object3D();grip.position.set(roll?w/2:w-.1,roll?-top+.5:1.02,0);leaf.add(grip);
 if(side){for(const e of [-1,1])L.clad(side,c+e*(w/2+.06),.14,0,top+.12,.03,.14,dark);L.clad(side,c,w+.26,top,top+.14,.03,.14,dark)}
 const block={x:p.x,z:p.z,w:alongX?w:wallThick,d:alongX?wallThick:w,h:roll?H.h:top,door:!roll,shutter:roll,house:H};
 (L.i?L.solids:blocks).push(block);
 if(roll)leaf.traverse(m=>{if(m.isMesh)m.material=m.material.clone()});
 const o={H,level:L.i,w,top,p,leaf,rest,roll,block,alongX,side,open:false,held:false,k:0,swing:1,until:0};
 // He stands a pace back from the leaf, on whichever side he can reach.
 const across=alongX?V(0,1):V(1,0),along=alongX?V(1,0):V(0,1);
 o.spots=[-1,1].map(f=>p.clone().addScaledVector(across,f*.72).addScaledVector(along,roll?0:w*.2));
 o.hand=L.i?null:handyman(o.spots,v=>Math.atan2(p.x-v.x,p.z-v.z),.35,()=>{o.held=!o.open;moveDoor(o,!o.open,o.hand.spot())},grip);
 houseDoors.push(o);H.doors.push(o);return o
}
function moveDoor(o,open,from){
 if(o.open===open)return;
 // Away from whoever pushes it.
 if(open&&!o.k&&from)o.swing=o.alongX?Math.sign(from.z-o.p.z)||1:-Math.sign(from.x-o.p.x)||-1;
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
  const d=D(u.p,o.p),through=!o.roll&&d<1.7&&passing(u,o),standing=Math.abs(u.p.x-o.p.x)<o.block.w/2+.33&&Math.abs(u.p.z-o.p.z)<o.block.d/2+.33;
  if(through&&!o.open)moveDoor(o,true,u.p);
  if(standing){blocked=true;if(o.k&&!o.open)moveDoor(o,true,u.p)}
  // One opened by hand stays open while somebody is near it. Any other shuts behind him.
  if(through||standing||o.held&&d<4)o.until=Math.max(o.until,clock+(o.held?2.5:.45))
 }
 if(o.open&&!o.roll&&clock>o.until&&!blocked)moveDoor(o,false);
 const was=o.k;o.k=clamp(o.k+(o.open?1:-1)*dt*(o.roll?.9:3.4),0,1);
 if(was===o.k)return;
 const k=smooth(o.k),shut=o.k<.3;
 if(o.roll)o.leaf.scale.y=1-.93*k;else o.leaf.rotation.y=o.rest+o.swing*1.72*k;
 if(o.block.destroyed===shut||o.block.destroyed===undefined&&!shut){o.block.destroyed=!shut;sceneryVersion++}
}

// ---------------------------------------------------------------- What the player sees through
// The floor someone is on is open to view: no roof or floor above it, and the walls between it and
// the camera cut down to waist height. With people on both floors the upper one turns half clear.
function houseTick(friends,dt){
 if(!houses.length)return;
 for(const o of houseDoors)doorTick(o,dt);
 const yaw=angle+cameraOffset,cx=Math.sin(yaw),cz=Math.cos(yaw);
 for(const H of houses){
  H.tick?.();
  for(const u of friends)if(inFootprint(H,u.p,.05))H.view[levelOf(u)]=clock+.35;
  // Looking in counts only from the doorstep of an open door, or when an enemy inside is in view.
  if(H.doors.some(o=>o.side&&o.k>.3&&friends.some(u=>D(u.p,o.p)<2.4))||units.some(u=>u.enemy&&alive(u)&&u.root.visible&&inFootprint(H,u.p)))H.view[0]=clock+.35;
  const low=H.view[0]>clock,high=H.view[1]>clock;H.shown=[low,high];
  const step=dt>=1?1:dt*4.5;
  // A shutter between the player and the room is only hinted at.
  for(const o of H.doors)if(o.roll){const n=sideOf[o.side],see=low&&n[0]*cx+n[1]*cz>.15;if(o.see!==see){o.see=see;o.leaf.traverse(m=>{if(m.isMesh){m.material.transparent=see;m.material.opacity=see?.3:1}})}}
  for(const e of H.faders){
   const {part,level}=e,n=sideOf[part],toward=n?n[0]*cx+n[1]*cz>.15:part==='PX'?Math.abs(cz)>.3:part==='PZ'&&Math.abs(cx)>.3;
   let goal=1;
   if(part==='roof')goal=low||high?0:1;
   else if(level)goal=low&&!high?0:high?toward?0:low?.45:1:1;
   else if(low)goal=toward?0:1;
   e.k+=clamp(goal-e.k,-step,step);
   // Rooms nobody can look into are not drawn at all.
   const room=part==='in'||part==='PX'||part==='PZ',closing=H.faders.at(-1).k<1&&!low&&!high;
   e.g.visible=e.k>.02&&(!room||(level?high||low:low)||closing);
   if(e.shownAt===e.k)continue;e.shownAt=e.k;
   for(const m of e.mats){m.material.transparent=e.k<.995;m.material.opacity=e.k;m.material.depthWrite=e.k>.6;m.castShadow=e.k>.5}
  }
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
  const n=o.side&&sideOf[o.side],open=o.H.shown?.[0];
  if(!open&&!(n&&n[0]*Math.sin(yaw)+n[1]*Math.cos(yaw)>.1))continue;
  const [a,b]=at(o.p,1.1),d=Math.hypot(x-a,y-b);
  if(d<near&&(clearFog||o.spots.some(p=>inTeamSight(team(),p)))){near=d;best=o}
 }
 return best
}
function workDoor(o){if(!o.hand.send())say('Nobody can reach the door.')}
function doorHint(){
 const o=pointer&&!paused&&doorAt(pointer.x,pointer.y);if(!o)return;
 const spot=o.hand.spot();if(spot)taskMark(spot);
 pin(o.p.clone().add(V(0,0,1.2)),(leftOrders?'Click':'Right-click')+' to '+(o.open?'close':'open'))
}
// An order aimed at a stair or at the floor above. {t,p} goes up, {down} goes back to the ground.
function storeyPoint(x,y,list){
 if(!houses.some(H=>H.up)||!list.some(u=>!u.tank))return null;
 point(x,y);const q=new T.Vector3();
 for(const H of houses){
  const t=H.up;if(!t||!H.shown?.some(Boolean))continue;
  const above=list.some(u=>u.tower?.t===t),stair=ray.ray.intersectBox(t.stairs,q);
  if(above&&stair)return {down:t.foot.clone(),stair:true};
  if(!above&&stair&&H.shown[0])return {t,p:t.top.clone(),stair:true};
  if(!above&&(H.shown[0]||!H.shown[1]))continue;
  if(ray.ray.intersectPlane(new T.Plane(V(0,0,1),-t.floor),q)&&inFootprint(H,q,-.2))return {t,p:q.clone()}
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
 toilet(t){t.rod(0,.2,.08,.3,.4,enamel);t.box(0,.4,.1,.38,.06,.5,enamel);t.box(0,.44,.1,.36,.03,.46,0xf5f3ea);t.box(0,.62,-.22,.46,.42,.2,enamel);t.box(0,.84,-.22,.5,.04,.24,0xf5f3ea);t.box(-.16,.74,-.11,.08,.03,.03,chrome);t.rod(.34,.62,-.2,.12,.11,0xf5f3ea);return [.5,.7,.85]},
 basin(t){t.rod(0,.38,0,.16,.76,enamel);t.box(0,.82,.02,.58,.14,.42,enamel);t.box(0,.895,.04,.42,.01,.28,0xa9b7b8);t.bar([0,.9,-.15],[0,1.03,-.1],.035,chrome);t.bar([0,1.03,-.1],[0,1,0],.03,chrome);t.box(0,1.62,-.18,.5,.66,.03,pine);t.box(0,1.62,-.16,.42,.58,.015,0x9fc0c6);t.box(-.08,1.68,-.15,.08,.4,.005,0xcfe2e4);return [.58,.42,.9]},
 tub(t){t.box(0,.27,0,.8,.54,1.6,enamel);t.box(0,.545,.02,.6,.01,1.36,0x9ab4b8);t.box(0,.56,0,.84,.04,1.64,0xf5f3ea);t.box(0,.565,.02,.62,.045,1.36,0xb9cccd);t.bar([0,.6,-.74],[0,.76,-.66],.04,chrome);t.bar([-.4,2.05,-.8],[-.4,2.05,.8],.03,chrome);for(let i=0;i<7;i++)t.box(-.4,1.32,-.76+i*.09,.05,1.4,.07,i%2?0x7fa39b:0xd9e4dc);return [.8,1.6,.6]},
 stove(t){t.box(0,.46,0,.76,.92,.64,enamel);t.box(0,.42,.325,.62,.5,.02,0x2c2f30);t.box(0,.72,.345,.6,.035,.04,chrome);for(const a of [-.18,.18])for(const b of [-.14,.15]){t.rod(a,.93,b,.2,.02,0x26282a)}t.box(0,1.08,-.29,.76,.28,.06,enamel);for(let i=0;i<5;i++)t.box(-.28+i*.14,.84,.34,.05,.05,.03,0x26282a);t.rod(.18,1.02,-.14,.24,.16,0xb4442c);t.bar([.3,1.05,-.14],[.46,1.07,-.1],.03,0x26282a);return [.76,.64,.95]},
 fridge(t,c=0xd9c98f){t.box(0,.86,0,.76,1.72,.66,c);t.box(0,1.3,.335,.74,.02,.02,shadeHex(c,.6));t.box(-.3,1.5,.36,.04,.24,.05,chrome);t.box(-.3,1,.36,.04,.44,.05,chrome);t.box(.12,1.48,.34,.16,.2,.008,0xf6f0dd);t.box(.2,1.1,.34,.1,.1,.008,0xc8492e);return [.76,.68,1.72]},
 units(t,long=2,sink=true,upper=true){t.box(0,.43,0,long,.86,.56,0xb98d58);t.box(0,.9,.01,long+.04,.06,.62,0xd6cdb6);const n=Math.round(long/.5);for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*long;t.box(u,.42,.285,long/n-.05,.66,.02,0xc79b64);t.box(u+.14,.62,.305,.03,.1,.03,chrome);if(upper){t.box(u,1.78,-.12,long/n-.02,.62,.32,0xb98d58);t.box(u,1.78,.045,long/n-.06,.54,.015,0xc79b64)}}
  if(sink){t.box(-long*.2,.935,.02,.5,.012,.36,0x8a9696);t.bar([-long*.2,.93,-.2],[-long*.2,1.14,-.16],.035,chrome);t.bar([-long*.2,1.14,-.16],[-long*.2,1.12,0],.03,chrome)}t.rod(long*.3,1.02,-.08,.16,.2,0x4b7a86);t.rod(long*.42,.98,-.05,.1,.12,0xd9b23c);return [long,.6,.92]},
 table(t,w=1.1,d=.8,c=pine){t.box(0,.74,0,w,.05,d,c);for(const a of [-1,1])for(const b of [-1,1])t.box(a*(w/2-.07),.36,b*(d/2-.07),.06,.72,.06,oakDark);t.rod(.12,.8,.06,.09,.09,linen);t.rod(-.16,.775,-.05,.24,.02,linen);return [w,d,.76]},
 chair(t,c=0x9a5a3a){t.box(0,.45,0,.42,.05,.42,c);for(const a of [-1,1])for(const b of [-1,1])t.box(a*.17,.22,b*.17,.04,.44,.04,oakDark);t.box(0,.78,-.19,.42,.36,.04,c);return null},
 booth(t,c=0xa3382a){for(const q of [-1,1]){t.box(q*.78,.24,0,.46,.44,1.1,shadeHex(c,.7));t.box(q*.76,.49,0,.5,.1,1.1,c);t.box(q*1.02,.72,0,.12,.72,1.14,c);t.box(q*1.02,1.1,0,.15,.05,1.16,chrome)}t.box(0,.76,0,.76,.05,1.02,0xd9d3c2);t.box(0,.76,0,.79,.03,1.05,chrome);t.rod(0,.38,0,.1,.74,chrome);t.rod(0,.02,0,.44,.04,chrome);t.rod(0,.84,-.4,.07,.13,0xb8301f);t.rod(.09,.84,-.4,.07,.13,0xd9b23c);t.rod(-.18,.795,.18,.24,.02,0xf4efe2);t.rod(.2,.83,.12,.09,.09,0xf4efe2);return [2.2,1.12,1.12]},
 stool(t,c=0xa3382a){t.rod(0,.3,0,.07,.58,chrome);t.rod(0,.02,0,.34,.04,chrome);t.rod(0,.62,0,.36,.09,c);t.rod(0,.59,0,.38,.03,chrome);return null},
 counter(t,long=3,front=0xb9c2c2,top=0xd9d3c2){t.box(0,.5,0,long,1,.5,front);for(let i=0,n=Math.round(long/.2);i<n;i++)t.box(((i+.5)/n-.5)*long,.52,.255,.04,.9,.02,shadeHex(front,i%2?.8:1.12));t.box(0,1.03,.03,long+.08,.06,.64,top);t.box(0,1.03,.355,long+.08,.07,.015,0xa3382a);return [long,.6,1.06]},
 till(t){t.box(0,1.16,0,.36,.2,.34,0x54584f);t.box(0,1.32,-.08,.34,.16,.14,0x6b7065);t.box(0,1.34,0,.24,.07,.012,0x9ed08a);for(let i=0;i<12;i++)t.box(-.1+(i%4)*.066,1.27,.05+Math.floor(i/4)*.05,.045,.02,.035,0xe9e0cb);return null},
 // Shelving with rows of small goods, open to the front, or to both sides as a gondola.
 shelf(t,long=1.8,tall=1.8,goods=[0xb4442c,0xd9b23c,0x3f6f8a,0xe9e0cb,0x55733f],both=false,deep=.42){
  const rows=Math.max(2,Math.round(tall/.45)),d=both?deep*1.7:deep;
  for(const q of [-1,1])t.box(q*(long/2-.02),tall/2,0,.04,tall,d,0x8d8672);if(both)t.box(0,tall/2,0,long,tall,.04,0xa49c86);else t.box(0,tall/2,-d/2+.02,long,tall,.03,0xa49c86);
  for(let j=0;j<rows;j++){const y=.1+j*(tall-.14)/rows;t.box(0,y,0,long,.035,d,0xb8b09a);for(const f of both?[-1,1]:[1])for(let u=-long/2+.12;u<long/2-.08;){const w=.09+.1*t.s.roll(),h=.12+.17*t.s.roll();if(t.s.roll()<.86)t.box(u+w/2,y+.02+h/2,f*(both?d*.27:.03),w*.88,h,d*(both?.38:.6),goods[Math.floor(t.s.roll()*goods.length)]);u+=w}}
  return [long,d,tall]
 },
 cooler(t,long=2){t.box(0,.98,0,long,1.96,.7,0xdcdcd2);t.box(0,1.88,.02,long,.24,.72,0xb8301f);const n=Math.round(long/.7);for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*long;t.box(u,.94,.352,long/n-.08,1.56,.012,0x9cc4cc);for(let j=0;j<4;j++)for(let k=0;k<4;k++)t.rod(u+(k-1.5)*.13,.34+j*.38,.34,.075,.2,[0xb4442c,0x3f7a4a,0xd9b23c,0x5a3521][(i+j+k)%4]);t.box(u-long/n*.38,.95,.385,.03,.5,.04,chrome)}return [long,.74,2]},
 desk(t,w=1.4,c=0x7a5638){t.box(0,.74,0,w,.05,.7,c);for(const q of [-1,1])t.box(q*(w/2-.2),.36,0,.38,.72,.62,shadeHex(c,.82));for(let i=0;i<3;i++)t.box(w/2-.2,.16+i*.22,.32,.32,.18,.02,c);t.box(-.1,.775,.05,.36,.015,.28,0xf4efe2);t.rod(w*.3,.86,-.1,.2,.05,0x2c2f30);t.box(w*.3,.82,-.1,.22,.1,.2,0x2c2f30);return [w,.7,.78]},
 swivel(t,c=0x3c4b50){t.rod(0,.24,0,.06,.42,0x2c2f30);t.rod(0,.04,0,.46,.05,0x2c2f30);t.box(0,.48,0,.44,.08,.44,c);t.box(0,.8,-.2,.42,.44,.06,c);return null},
 cabinet(t,c=0x6f7a70){t.box(0,.66,0,.46,1.32,.56,c);for(let i=0;i<4;i++){t.box(0,.2+i*.31,.285,.4,.27,.015,shadeHex(c,1.14));t.box(0,.24+i*.31,.3,.14,.03,.03,chrome)}return [.46,.58,1.32]},
 safe(t){t.box(0,.45,0,.66,.9,.6,0x3b4a43);t.box(0,.47,.305,.54,.72,.02,0x4d6057);t.rod(.02,.5,.33,.02,.02,chrome);t.ball(.02,.5,.33,.16,.16,.05,chrome);t.box(-.18,.48,.335,.05,.2,.04,chrome);return [.66,.62,.9]},
 sofa(t,c=0x8a6a3a){t.box(0,.24,0,1.9,.3,.82,shadeHex(c,.75));for(const q of [-1,1]){t.box(q*.44,.44,.06,.84,.16,.66,c);t.box(q*.9,.44,0,.16,.42,.84,c)}t.box(0,.66,-.32,1.9,.5,.2,c);t.box(-.6,.64,-.12,.34,.32,.12,0xc8703a,-.3);return [1.95,.85,.9]},
 television(t){t.box(0,.26,0,.9,.5,.46,oakDark);t.box(0,.77,0,.76,.54,.46,0x6d4b30);t.box(-.08,.79,.235,.5,.4,.02,0x2f3d3c);t.box(-.14,.86,.248,.16,.2,.004,0x567070);for(let i=0;i<2;i++)t.rod(.29,.9-i*.14,.235,.06,.05,chrome);t.bar([0,1.04,0],[-.3,1.5,0],.015,chrome);t.bar([0,1.04,0],[.26,1.5,.05],.015,chrome);return [.9,.5,1.05]},
 dresser(t,w=1.2){t.box(0,.42,0,w,.84,.46,pine);for(let j=0;j<3;j++)for(const q of [-1,1]){t.box(q*w/4,.18+j*.26,.235,w/2-.06,.22,.02,0xa2794e);t.rod(q*w/4,.18+j*.26,.255,.04,.04,0xd6b25a)}t.box(0,1.24,-.2,w*.7,.66,.03,oakDark);t.box(0,1.24,-.18,w*.62,.58,.012,0x9fc0c6);t.box(-w*.3,.9,0,.2,.12,.14,0xb4442c);return [w,.48,.86]},
 stand(t){t.box(0,.28,0,.44,.56,.4,pine);t.box(0,.34,.205,.36,.2,.015,0xa2794e);t.rod(0,.6,0,.14,.06,0x4b7a86);t.rod(0,.68,0,.03,.14,chrome);t.rod(0,.82,0,.28,.2,0xf0d9a0);return [.44,.4,.6]},
 crates(t,n=3,c=0x9a7448){const at=[[0,0,.62,0],[.66,0,.56,.12],[.08,.62,.5,-.14],[-.62,0,.5,.1],[.62,.56,.42,.2]];for(const [u,y,k,a] of at.slice(0,n)){t.box(u,y+k/2,0,k,k,k,c,0,a);for(const e of [-1,1])t.box(u,y+k/2+e*k*.36,0,k+.02,k*.12,k+.02,shadeHex(c,.8),0,a)}return [n>3?1.9:n>1?1.3:.62,.64,n>2?1.1:.62]},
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
 lift(t){for(const q of [-1,1]){t.box(q*1.32,1.25,0,.2,2.5,.3,0xd9862c);t.box(q*1.32,.04,0,.44,.08,.6,0x3a3c3a);for(const f of [-1,1])t.bar([q*1.24,1.02,0],[q*.62,1.04,f*1],.09,0x3a3c3a)}t.box(0,2.52,0,2.84,.14,.2,0xd9862c);return null}
};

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
 for(const L of H.levels)each(q=>{const side=q<0?'L':'R';if(diner&&q>0&&!L.i)return A.window(side,3.05,1.55,.9,1.05,{frame:trim});for(const u of [-d*.27,d*.27])L.window(side,u,1.55,.95,1.05,{frame:trim})});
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
  A.put('cooler',-3.4,1.2,q90,2.1);A.put('shelf',-1.55,1.1,q90,1.5,1.2,undefined,true);A.put('counter',2.3,1.05,Math.PI,2,0x8d4a34,0xb9a37c);A.put('till',2.6,1.02,0);A.put('shelf',3.55,.7,-q90,1.4,1.75,[0xe9e0cb,0xb8301f,0x2c2f30,0xd9b23c],false,.3);A.put('stool',2.4,.1,0,0x3c4b50);
  A.put('toilet',-3.35,-2.7,q90);A.put('basin',-2.2,-2.86,0);
  A.put('desk',2.7,-2.6,0,1.4);A.put('swivel',2.7,-1.95,Math.PI);A.put('safe',3.45,-1.35,-q90);A.put('cabinet',1.55,-2.8,0);A.put('crates',-.85,-2.7,0,3);A.put('shelf',.45,-2.88,0,1.1,1.75,[0x2c2f30,0xd9b23c,0xb4442c,0x3f6f8a]);
 }else if(diner){
  // Dining room, kitchen and washroom below. The owner lives upstairs.
  each(q=>{A.window('F',q*2.1,1.45,1.9,1.35,{frame:trim,bars:2});A.window('F',q*4.1,1.45,1.1,1.35,{frame:trim});Z.window('F',q*2.6,1.55,1.3,1.1,{frame:trim,shutter:0xb8402f})});Z.window('B',-3.3,1.7,.7,.6,{frame:trim});Z.window('B',.8,1.75,1.1,.8,{frame:trim});A.window('B',-3,1.7,1,.7,{frame:trim,bars:3});
  awn(A,-2.9,3.9,2.62,trim,ivory);awn(A,2.9,3.9,2.62,trim,ivory);
  for(let i=0;i<40;i++){const u=(i/39-.5)*(w-.1);if(Math.abs(u)>.8)A.clad('F',u,.12,.02,.66,.05,.04,i%2?0xb9c2c2:0x929c9d)}
  k.box(0,h+.72,f-.35,3.5,.1,.14,0x4b5559);each(q=>k.bar([q*1.5,h,f-.35],[q*1.5,h+.8,f-.35],.09,0x4b5559));k.box(0,h+1.2,f-.35,3.7,.98,.16,0x2f4654);sign(H.roof,name,'Open all night',0,h+1.2,f-.26,3.5,'#a3382a');
  A.floor([0xe6e2d2,0x2f3a3c],inFrom,inTo,-1,frontTo,.5,.5);A.floor([0xb4684a,0xa85f43],inFrom,inTo,backTo,-1,.4,.4);
  A.partition(true,-1,inFrom,3.62,plaster,[{c:.55,w:1.2,top:2.2,bare:true},{c:2.4,w:1.2,top:2.1}]);A.partition(false,1.4,backTo,-1.06,plaster);
  A.door(true,-1,2.4,1.2,2.1,{color:0x4b7a86});
  addStairs(H,4.2,1.5,-2.3,1.1);
  A.put('booth',-3.6,2.95,0);A.put('booth',1.95,2.95,0);
  A.put('counter',-2.35,.35,0,3.5);A.put('till',-.95,.38,Math.PI);for(let i=0;i<5;i++)A.put('stool',-3.8+i*.72,1.08);A.put('jukebox',3.33,.5,-q90);
  A.put('stove',-3.9,-3.45,0);A.put('stove',-3.05,-3.45,0);A.put('units',-1.5,-3.5,0,2);A.put('fridge',-4.4,-1.75,q90,0xb9c2c2);A.put('table',-2.2,-1.45,0,1.7,.7,0xb9c2c2);A.put('fridge',1,-3.4,0);
  A.put('toilet',4.38,-3.2,-q90);A.put('basin',2.4,-3.56,0);
  for(let i=0;i<5;i++)A.s.PX.box(-3.7+i*.5,1.75,-.92,.36,.46,.02,[0xb8301f,0xf0e7d3,0x2f7f83][i%3]);
  // Upstairs.
  const U=Z,hole={x0:3.6,x1:4.8,z0:-2.3,z1:1.5},boards=[0x9a7046,0x8f673f,0xa47a4e];
  for(const [a0,a1,b0,b1] of [[-w/2+.05,hole.x0,-f+.05,f-.05],[hole.x0,w/2-.05,-f+.05,hole.z0],[hole.x0,w/2-.05,hole.z1,f-.05],[hole.x1,w/2-.05,hole.z0,hole.z1]])U.s.base.box((a0+a1)/2,-.05,(b0+b1)/2,a1-a0,.1,b1-b0,0x7a5a3a);
  U.floor(boards,-1.35,hole.x0,backTo,frontTo,.3,1.9,.012);U.floor(boards,hole.x0,inTo,backTo,hole.z0,.3,1.9,.012);U.floor(boards,hole.x0,inTo,hole.z1,frontTo,.3,1.9,.012);U.floor([0xa8895e,0xa08158],inFrom,-1.35,-.75,frontTo,.3,1.6,.012);U.floor([0xdfe6e0,0x8fb0ae],inFrom,-1.35,backTo,-.75,.4,.4,.012);
  U.partition(false,-1.35,backTo,frontTo,0xd8c7a2,[{c:-2,w:1.2,top:2.1},{c:.6,w:1.2,top:2.1}]);U.partition(true,-.75,inFrom,-1.41,0xd8c7a2);
  U.door(false,-1.35,-2,1.2,2.1,{color:0x8a633f});U.door(false,-1.35,.6,1.2,2.1,{color:0x8a633f});
  U.put('bed',-3.75,2,q90,1.5);U.put('stand',-4.55,.75,q90);U.put('dresser',-2.3,3.5,Math.PI,1.2);U.put('rug',-2.9,.6,0,1.8,1.2,0x4b6a72);
  U.put('tub',-4.35,-2.5,0);U.put('toilet',-3.2,-3.35,0);U.put('basin',-2.2,-3.56,0);
  U.put('units',-.42,-3.5,0,1.6);U.put('stove',.8,-3.46,0);U.put('fridge',1.62,-3.45,0);U.put('table',1.3,-1.1,0,1.2,.8);U.put('chair',1.3,-.45,Math.PI);U.put('chair',1.3,-1.75,0);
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
  A.put('shelf',-3.5,-2.7,q90,1.8,1.9,[0x9a7448,0x8a6a42,0x2c2f30,0xb4442c]);A.put('crates',-1.55,-3.45,0,2);H.cache={x:-2.5,z:-3,label:'Stock room locker'};
  A.put('bench',2.3,-3.45,0,2.8);A.put('chest',.45,-3.5,0);A.put('tires',5.4,-3.4,0,5);A.put('tires',4.6,-3.45,0,3);A.put('tires',5.45,-2.6,0,2);A.put('shelf',5.6,-.8,-q90,1.8,1.9,[0x2c2f30,0x9aa09c,0xb4442c,0x3f6f8a]);
  // A pickup up on the hoist, with room to walk under it.
  A.put('lift',2.75,-.6,0);const car=new T.Group();car.position.set(2.75,1.05,-.6);car.rotation.y=q90;A.groups.in.add(car);civilianVehicle(car,'pickup',4.2,0x4b7a86);A.solid(1.43,-.6,.3,.4,2.5);A.solid(4.07,-.6,.3,.4,2.5);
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
  A.put('sacks',-.5,-2,0,3,1.2);A.put('hay',-3.1,-2.1,0,3);A.put('sacks',-3.6,1.95,0,4,1.4);A.put('hay',-3.95,.3,q90,2);A.put('shelf',-1.78,1.6,-q90,1.2,1.7,[0x59605f,0x8a633f,0xb4442c],false,.3)
 }else{
  // Radio KCTX: lobby, a studio behind glass, the transmitter room and a washroom.
  each(q=>A.window('F',q*2.6,1.5,1.7,1.25,{frame:trim,bars:2}));sign(face,name,'',0,2.64,f+.16,3.3,'#'+trimDark.toString(16).padStart(6,'0'));A.window('B',.3,1.75,.9,.6,{frame:trim,bars:3});
  k.bar([2.3,h,-1.6],[2.3,h+2.1,-1.6],.08,0x8c8f8a);for(let i=0;i<4;i++)k.bar([1.9,h+.9+i*.36,-1.6],[2.7,h+.9+i*.36,-1.6],.03,0xc9c7ba);k.geo(sceneryRod,-2.3,h+.52,1,.72,.09,.72,0xc9c5b5,1.05);k.bar([-2.3,h+.52,1],[-2.3,h+.72,1.32],.03,0x5b5f5c);k.box(-2.3,h+.2,.8,.1,.4,.1,0x5b5f5c);
  A.floor([0xa9805a,0xa17953],-1.3,inTo,-.5,frontTo,.32,1.6);A.floor([0x5c3b34,0x633f37],inFrom,-1.3,backTo,frontTo,.8,.8);A.floor([0x8b8a84,0x868580],-1.3,2.2,backTo,-.5,.6,.6);A.floor([0xdfe6e0,0x8fb0ae],2.2,inTo,backTo,-.5,.4,.4);
  A.partition(false,-1.3,backTo,frontTo,plaster,[{c:2,w:1.2,top:2.1}]);A.partition(true,-.5,-1.24,inTo,plaster,[{c:.4,w:1.2,top:2.1},{c:3.3,w:1.2,top:2.1}]);A.partition(false,2.2,backTo,-.56,plaster);
  A.door(false,-1.3,2,1.2,2.1,{color:0x7c3122});A.door(true,-.5,.4,1.2,2.1,{color:0x4b5559});A.door(true,-.5,3.3,1.2,2.1,{color:0x5f7d74});
  // Studio window, the lamp over its door and acoustic panels.
  windowUnit(A.s.PZ,-1.23,1.55,.4,1.5,.8,q90,{frame:oakDark});windowUnit(A.s.PZ,-1.37,1.55,.4,1.5,.8,-q90,{frame:oakDark});A.s.PZ.box(-1.18,2.32,2,.1,.22,.62,0x2c2f30);A.s.PZ.box(-1.12,2.32,2,.02,.15,.52,0xff5a36);
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){A.s.B.box(-4+i*.56,1.4+j*.6,backTo+.04,.5,.5,.06,(i+j)%2?0x6b5a48:0x7d6a54);A.s.L.box(inFrom+.04,1.4+j*.6,-1.2+i*.3,.06,.5,.26,(i+j)%2?0x6b5a48:0x7d6a54)}
  A.put('console',-2.9,-.8,-q90);A.put('swivel',-3.75,-.8,q90);A.put('records',-3.5,-2.85,0);A.put('chair',-1.95,-.8,-q90);A.put('records',-4.1,1.6,q90);
  A.put('desk',2.6,1.2,0,1.5);A.put('swivel',2.6,.5,0);A.put('sofa',3.3,2.75,Math.PI,0x5f7d74);A.put('rug',.6,1.6,0,1.6,1.9,0x3f5f7a);
  for(let i=0;i<3;i++)A.put('rack',-.75+i*.66,-2.75,0);A.put('bench',1.75,-1.7,-q90,1.5);
  A.put('toilet',3.95,-2.6,-q90);A.put('basin',2.75,-2.86,0)
 }
 if(H.cache)H.tick=fieldCache(x+H.cache.x,z+H.cache.z,H.cache.label);
 return finishHouse(H)
}
