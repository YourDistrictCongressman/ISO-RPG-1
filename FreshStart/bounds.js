'use strict';
// The edge of play. Orders beyond it are refused with a red crossed circle, a
// line lights up near the cursor, and low fences mark any side without a cliff.
let boxed;
const playArea=()=>boxed!==undefined?boxed:boxed=ambush?null:harbor?[-90,90,-86,90]:practice?[-61,61,-65,25]:creek?[-22,22,-70,22]:[-fieldLimit,fieldLimit,-fieldLimit,fieldLimit];
// Metres past the edge. Zero or less is inside.
function outOfPlay(p){
 const playBox=playArea();
 if(!playBox){const k=Math.abs(p.x)/ridge.width+Math.abs(p.z)/ridge.depth-1;return k*Math.min(ridge.width,ridge.depth)*.7}
 return Math.max(playBox[0]-p.x,p.x-playBox[1],playBox[2]-p.z,p.z-playBox[3])
}
const boundSlack=.9;
const noEntryCursor="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36'%3E%3Cg fill='none' stroke-linecap='round'%3E%3Cg stroke='%23200806' stroke-width='7'%3E%3Ccircle cx='18' cy='18' r='13'/%3E%3Cpath d='M12 12L24 24M24 12L12 24'/%3E%3C/g%3E%3Cg stroke='%23ff3b2b' stroke-width='4'%3E%3Ccircle cx='18' cy='18' r='13'/%3E%3Cpath d='M12 12L24 24M24 12L12 24'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\") 18 18,not-allowed";
let noEntry=null,edgeLine=null;
function edgePath(){
 const playBox=playArea();
 const pts=playBox?[[playBox[0],playBox[2]],[playBox[1],playBox[2]],[playBox[1],playBox[3]],[playBox[0],playBox[3]]]:[[0,-ridge.depth],[ridge.width,0],[0,ridge.depth],[-ridge.width,0]],out=[];
 pts.forEach(([x,z],i)=>{const [a,b]=pts[(i+1)%4],l=Math.hypot(a-x,b-z),n=Math.round(l/1.5);for(let j=0;j<n;j++){const k=(j+.5)/n;out.push([x+(a-x)*k,z+(b-z)*k,Math.atan2(a-x,b-z)])}});
 return out
}
const edgeHeight=(x,z)=>Math.max(heightAt(x,z),horizon.surface?.(x,z)??0);
function refuseOrder(p){
 if(!noEntry){
  noEntry=new T.Group();noEntry.name='Out of bounds';noEntry.visible=false;scene.add(noEntry);
  for(const [c,w,order] of [[0x2a0806,.36,20],[0xff3b2b,.2,21]]){
   const mat=new T.MeshBasicMaterial({color:new T.Color(c).convertSRGBToLinear(),transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide});
   const put=(g,turn)=>{const m=new T.Mesh(g,mat);m.renderOrder=order;m.rotation.set(-Math.PI/2,0,turn);noEntry.add(m)};
   put(new T.RingGeometry(1-w/2,1+w/2,44),0);put(new T.PlaneGeometry(1.42+w*.5,w),Math.PI/4);put(new T.PlaneGeometry(1.42+w*.5,w),-Math.PI/4)
  }
 }
 noEntry.position.set(p.x,edgeHeight(p.x,p.z)+.12,p.z);noEntry.userData.at=performance.now();noEntry.visible=true;
 say(kids?'That is past the edge of the park.':'Out of bounds. Troops cannot go there.');refuseSound()
}
function refuseSound(){sound(170,.05,.11)}
// Runs every frame, paused or not.
function boundsFrame(){
 const now=performance.now();
 if(noEntry?.visible){
  const t=(now-noEntry.userData.at)/1000;
  if(t>1.15)noEntry.visible=false;
  else{const pop=t<.16?1.35-.35*smooth(t/.16):1;noEntry.scale.setScalar(pop*clamp(zoom*.042,.7,2.2));noEntry.rotation.y=angle+cameraOffset;for(const m of noEntry.children)m.material.opacity=1-smooth((t-.7)/.45)}
 }
 const aiming=pointer&&!paused&&!insert&&ready&&!operation?.cinematic&&chosen().length&&!(ambush&&!phase),p=aiming?point(pointer.x,pointer.y):null;
 const d=p?outOfPlay(p):-99,shown=d>-5&&d<70;
 boundsFrame.out=!!p&&d>boundSlack;
 if(!shown){if(edgeLine)edgeLine.m.visible=false;return}
 if(!edgeLine){
  const path=edgePath(),m=new T.InstancedMesh(new T.PlaneGeometry(.22,.95).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:new T.Color(0xff4a30).convertSRGBToLinear(),transparent:true,opacity:.85,depthWrite:false}),path.length);
  m.frustumCulled=false;m.name='Edge of play';scene.add(m);edgeLine={m,path:path.map(([x,z,a])=>[x,edgeHeight(x,z)+.1,z,a])}
 }
 edgeLine.m.visible=true;
 const o=new T.Object3D(),near=smooth((d+5)/4.5);
 // Measure from the nearest point on the line, so a far click still lights it.
 let best=1e9;for(const q of edgeLine.path)best=Math.min(best,Math.hypot(q[0]-p.x,q[2]-p.z));
 edgeLine.path.forEach(([x,y,z,a],i)=>{const k=near*(1-smooth((Math.hypot(x-p.x,z-p.z)-best-3)/11));o.position.set(x,y,z);o.rotation.y=a;o.scale.setScalar(Math.max(.0001,k));o.updateMatrix();edgeLine.m.setMatrixAt(i,o.matrix)});
 edgeLine.m.instanceMatrix.needsUpdate=true
}
// Low fencing just outside the edge. It breaks for roads, water and rock, and
// each region gets what would really stand there.
function edgeFence(region,routes=[]){
 const kind={desert:'wire',badlands:'wire',farmland:'wire',bluffs:'rail',mountains:'rail',suburb:'picket',coast:'rope'}[region]||'wire';
 const s=sculpt(fieldLimit*3+kind.length),lim=playArea(),out=1.25,wood={wire:0x7d6248,rail:0x7a5d40,picket:0xe9e4d4,rope:0x8f7550}[kind];
 const gapFor=(x,z)=>routes.some(r=>r.list.some(p=>Math.hypot(p.x-x,p.z-z)<r.width/2+.75));
 const blocked=(x,z)=>blocks.some(b=>Math.abs(b.x-x)<b.w/2+.45&&Math.abs(b.z-z)<b.d/2+.45);
 const sides=[[lim[0]-out,lim[2]-out,lim[1]+out,lim[2]-out],[lim[1]+out,lim[2]-out,lim[1]+out,lim[3]+out],[lim[1]+out,lim[3]+out,lim[0]-out,lim[3]+out],[lim[0]-out,lim[3]+out,lim[0]-out,lim[2]-out]];
 for(const [x0,z0,x1,z1] of sides){
  const l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/2.5);let last=null;
  for(let i=0;i<=n;i++){
   const k=i/n,x=x0+(x1-x0)*k+.08*(s.roll()-.5),z=z0+(z1-z0)*k+.08*(s.roll()-.5),y=horizon.surface(x,z),road=gapFor(x,z),free=!road&&y>-.05&&y<1.6&&!blocked(x,z)&&!operation?.noFence?.(x,z);
   if(!free){last=null;continue}
   const h=kind==='picket'?.8:kind==='rope'?.85:1.05,lean=.05*(s.roll()-.5),roadside=[-1,1].some(q=>gapFor(x+(x1-x0)/n*q,z+(z1-z0)/n*q));
   s.box(x,y+h/2,z,kind==='rail'?.15:.11,h+.1,kind==='rail'?.15:.11,wood,lean,s.roll()*.3,lean);
   // Painted tops catch the eye. A post beside a road is banded like a barrier.
   if(roadside){for(let j=0;j<5;j++)s.box(x,y+.14+j*.26,z,.2,.26,.2,j%2?0xf3ead6:0xd2432c);s.box(x,y+1.42,z,.24,.06,.24,0x3a3532)}
   else s.box(x,y+h+.03,z,.125,.17,.125,i%2?0xe8661f:0xf0a030);
   if(last&&Math.hypot(last[0]-x,last[2]-z)<3){
    const b=(u,w,c)=>s.bar([last[0],last[1]+u,last[2]],[x,y+u,z],w,c);
    if(kind==='wire')for(const u of [.38,.64,.9])b(u,.022,0x6f6a60);
    if(kind==='rail')for(const u of [.42,.82])b(u,.085,s.roll()<.5?0x86684a:0x75593d);
    if(kind==='picket'){for(const u of [.26,.58])b(u,.05,wood);for(let j=1;j<8;j++){const t=j/8;s.box(last[0]+(x-last[0])*t,(last[1]+(y-last[1])*t)+.4,last[2]+(z-last[2])*t,.09,.74,.09,j%2?wood:0xdcd6c4)}}
    if(kind==='rope'){let p=null;for(let j=0;j<=5;j++){const t=j/5,q=[last[0]+(x-last[0])*t,last[1]+(y-last[1])*t+.74-.2*Math.sin(Math.PI*t),last[2]+(z-last[2])*t];if(p)s.bar(p,q,.045,0xd9c28f);p=q}}
    // A strip of survey tape on every third bay.
    if(i%3===0){const mx=(last[0]+x)/2,mz=(last[2]+z)/2,my=(last[1]+y)/2;for(let j=0;j<2;j++)s.box(mx+.06*j,my+(kind==='rope'?.42:.7),mz+.06*j,.05,.3,.05,0xff7a1f,.3*(s.roll()-.5),0,.3*(s.roll()-.5))}
   }
   last=[x,y,z]
  }
 }
 const m=s.mesh();m.name='Edge fence';return m
}
// Striped sawhorses close every road at the edge. They are a signpost, not a
// wall: anything heavy goes straight through them. A road marked open is left
// clear for the vehicles that use it.
const barricades=[];
function sawhorse(x,z,yaw,seed){
 const g=new T.Group(),s=sculpt(seed+3),w=1.9,pine=0xb98d5a,dark=0x94703f;g.position.set(x,Math.max(0,horizon.surface?.(x,z)??0),z);g.rotation.y=yaw;
 for(const q of [-1,1]){for(const f of [-1,1])s.bar([q*.72,.86,0],[q*.8,.01,f*.36],.075,f>0?pine:dark);s.bar([q*.765,.32,-.23],[q*.765,.32,.23],.05,dark)}
 s.bar([-.75,.3,.22],[.75,.3,.22],.045,dark);
 // The top rail and the board under it carry the stripes on both faces.
 for(const [y,h,d] of [[.93,.17,.11],[.64,.17,.05]]){s.box(0,y,0,w,h,d,0xf4efe2);for(const f of [-1,1])for(let i=0;i<5;i++){const u=-w/2+.2+i*.4,k=.09,z=f*(d/2+.004),v=(a,b)=>new T.Vector3(a,y+b,z);const p=[v(u-.1-k,-h/2),v(u+.1-k,-h/2),v(u+.1+k,h/2),v(u-.1+k,h/2)];s.quad(...(f>0?p:p.reverse()),0xf0641e)}}
 s.box(0,1.022,0,w+.02,.02,.125,0xf0641e);
 if(seed%2)for(const f of [-1,1])s.geo(sceneryRod,.78,1.12,f*.02,.17,.05,.17,0xffa42a,Math.PI/2);
 s.mesh(g);scene.add(g);
 const c=Math.abs(Math.cos(yaw)),n=Math.abs(Math.sin(yaw)),b=destructible({x,z,w:w*c+.45*n,d:w*n+.45*c,h:1.02},'crate',[g]);
 b.integrity=b.durability=45;b.barricade=true;blocks.push(b);barricades.push(b)
}
function closeRoads(routes){
 let seed=0;
 for(const r of routes){
  if(r.open||!/asphalt|county|gravel|dirt/.test(r.kind))continue;
  for(let i=1;i<r.list.length;i++){
   const a=r.list[i-1],b=r.list[i],u=outOfPlay(a),v=outOfPlay(b);
   if(u>0===v>0)continue;
   const k=(.35-u)/(v-u),p=a.clone().lerp(b,clamp(k,0,1.4)),dir=b.clone().sub(a).setY(0).normalize(),yaw=Math.atan2(dir.x,dir.z),n=Math.max(1,Math.floor((r.width+.9)/2));
   for(let j=0;j<n;j++){const o=(j-(n-1)/2)*(r.width+.3)/n,f=.28*Math.sin(seed*2.7+j);sawhorse(p.x+dir.z*o+dir.x*f,p.z-dir.x*o+dir.z*f,yaw+.13*Math.sin(seed*1.9+j*2.3),seed++)}
  }
 }
}
function barricadeTick(){
 if(!barricades.length)return;
 const heavy=units.filter(u=>u.tank&&alive(u)).map(u=>u.p),bus=ridge.bus??=scene.getObjectByName('County bus')||0;if(bus)heavy.push(bus.position);
 for(const b of barricades)if(!b.destroyed&&heavy.some(p=>D(p,b)<(p===bus.position?3.4:2)))setBroken(b,true)
}
