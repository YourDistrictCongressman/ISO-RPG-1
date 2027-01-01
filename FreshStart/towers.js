'use strict';
// Places soldiers can climb: a lookout with a ladder, storage tanks with a
// stair. Each tower is a line of points from the ground to its floor. u.tower
// holds the soldier's place on that line, and u.mount the tower they are
// walking to. Height is real, so rounds, sight and blasts all use it.
const towers=[];
const towerSight=1.35,towerRange=1.25;
// way: [{p,ladder}], foot first. A ladder flag means the climb up to that point
// is on rungs. spots: standing places on the floor. roof: meshes that fade
// while someone is inside. swing: a door at the foot. guard: share of a rifle round that gets through.
function addTower(o){
 const t={roof:[],guard:1,riders:[],...o};let length=0;
 t.way=t.way.map((w,i,list)=>({...w,at:length+=i?w.p.distanceTo(list[i-1].p):0}));
 t.length=length;t.foot=t.way[0].p;t.top=t.way.at(-1).p;
 towers.push(t);return t
}
// Storage tanks, and anything else that looks for clear ground, wait here until the collision grid exists.
const climbTanks=[];
const aloft=u=>u.tower?.state==='stay'&&!u.tower.t.cells;
// Height above the local ground, for anything that measures a straight line.
const lift=p=>Math.max(0,(p.y||0)-heightAt(p.x,p.z)-1);
function towerRoom(t,u){return t.riders.includes(u)||t.riders.filter(alive).length<t.spots.length}
function boardTower(u,t){
 const taken=t.riders.filter(v=>alive(v)&&v!==u).map(v=>v.tower.spot);
 const spot=t.cells?0:t.spots.findIndex((_,i)=>!taken.includes(i));if(spot<0)return false;
 t.riders=t.riders.filter(v=>alive(v)&&v!==u);t.riders.push(u);
 u.tower={t,spot,s:0,state:'up',goal:u.mountGoal};u.mount=null;u.slot=null;u.watch=u.prone=false;u.pace=0;u.path=[];
 u.climbSeat=null;return true
}
function leaveTower(u){
 const {t}=u.tower;
 t.riders=t.riders.filter(v=>v!==u);
 if(u.climbSeat){stowWeapon(u,0);u.climbSeat=null}
 u.tower=null;u.model.position.y=0;u.p.y=heightAt(u.p.x,u.p.z)
}
// The weapon rides on the back while both hands are on the rungs.
function stowWeapon(u,k){
 const gun=u.carbine;
 if(k<=0){
  if(!u.climbSeat)return;
  const {parent,pos,rot}=u.climbSeat;parent.add(gun);gun.position.copy(pos);gun.quaternion.copy(rot);u.climbSeat=null;return
 }
 if(!u.climbSeat){u.climbSeat={parent:gun.parent,pos:gun.position.clone(),rot:gun.quaternion.clone()};u.root.add(gun)}
 const {parent,pos,rot}=u.climbSeat,h=u.holster,back=h?u.root.worldToLocal(localPoint(h,V(0,-.04,.03))):u.root.worldToLocal(worldPos(u.bones.chest)).add(V(-.19,-.28,-.07));
 gun.position.copy(u.root.worldToLocal(parent.localToWorld(pos.clone()))).lerp(back,k);
 gun.quaternion.copy(u.root.quaternion).invert().multiply(parent.getWorldQuaternion(new T.Quaternion())).multiply(rot)
  .slerp(h?u.root.getWorldQuaternion(new T.Quaternion()).invert().multiply(h.getWorldQuaternion(new T.Quaternion())).multiply(new T.Quaternion().setFromAxisAngle(X,Math.PI/2)):new T.Quaternion().setFromEuler(new T.Euler(-1.53,0,-.44,'ZXY')),k)
}
// Returns true while the soldier is busy climbing.
function towerStep(u,dt){
 if(u.mount&&!u.tower){
  if(D(u.p,u.mount.foot)<.42&&(!u.path.length||D(u.path.at(-1),u.mount.foot)<.5)){
   if(!boardTower(u,u.mount)){u.mount=null;u.path=[];return false}
  }else{if(!u.path.length)u.mount=null;return false}
 }
 const c=u.tower;if(!c)return false;
 const {t}=c,seat=t.spots[c.spot];
 if(c.state==='stay'){
  if(t.cells)return upstairsStep(u,dt);
  if(!u.path.length)return false;
  u.tower.state='down'
 }
 if(c.state==='up'&&u.path.length)c.state='down';
 // The last stretch runs from the top of the way to a standing place.
 const total=t.length+t.top.distanceTo(seat),up=c.state==='up';
 const next=t.way.findIndex(w=>w.at>c.s+(up?1e-4:-1e-4)),ladder=next>0&&t.way[next].ladder;
 const speed=ladder?up?1.75:2.3:infantrySpeed(u)*.62;
 const [a,b]=next>0?[t.way[next-1].p,t.way[next].p]:[t.top,seat];
 const dir=b.clone().sub(a);dir.y=0;
 const yaw=ladder?t.yaw:Math.atan2(up?dir.x:-dir.x,up?dir.z:-dir.z);
 const error=dir.lengthSq()>1e-6||ladder?Math.abs(face(u,yaw,dt)):0;
 if(error<.5)c.s=clamp(c.s+(up?1:-1)*speed*dt,0,total);
 const i=t.way.findIndex(w=>w.at>c.s);
 if(i>0)u.p.lerpVectors(t.way[i-1].p,t.way[i].p,(c.s-t.way[i-1].at)/(t.way[i].at-t.way[i-1].at));
 else u.p.lerpVectors(t.top,seat,total>t.length?(c.s-t.length)/(total-t.length):1);
 u.exposed=null;u.sheltered=false;u.aware=null;u.lean=0;u.cd=Math.max(u.cd,.2);
 c.rungs=ladder?1:0;u.moving=!ladder&&error<.5;
 if(u.moving)u.step=(u.step+speed*dt/strideLength(u,speed))%1;
 pose(u,null,u.moving,dt);
 u.circle.position.copy(u.p);u.circle.position.y+=.048;u.circle.visible=!!u.selected&&!u.enemy;
 if(up&&c.s>=total){c.state='stay';c.rungs=0;u.pace=0;u.moving=false;refresh()}
 if(!up&&c.s<=0){
  const goal=u.path.at(-1);
  leaveTower(u);u.pace=.8;
  if(goal)u.path=route(u.p,goal.clone())
 }
 return true
}
// Hand over hand. Each hand and foot holds its rung, then moves up two.
function ladderPose(u,remember){
 const c=u.tower,k=c.hold=clamp((c.hold||0)+(c.rungs?.09:-.09),0,1),w=smooth(k);
 stowWeapon(u,w);if(!w)return false;
 const gap=c.t.gap||.52,axis=X.clone().applyQuaternion(u.root.quaternion),out=V(0,1).applyQuaternion(u.root.quaternion);
 const bend=(b,a)=>swivel(remember(b),new T.Quaternion().setFromAxisAngle(axis,a*w));
 for(const [bone,q] of u.neutral)remember(bone).quaternion.slerp(q,w);
 u.bones.pelvis.position.y+=(u.hipY-u.bones.pelvis.position.y)*w;
 bend(u.spine,.12);bend(u.bones.neck,-.24);
 const base=u.p.y-c.t.base;
 // Where a limb is, in rungs above the ground: still, then a quick reach.
 const hold=(height,odd)=>{const n=(height/gap-odd)/2,f=n-Math.floor(n);return (2*(Math.floor(n)+smooth((f-.62)/.38))+odd)*gap};
 const hip=worldPos(u.bones.pelvis).y-u.p.y-.05;
 for(const [side,odd,x] of [['L',0,.13],['R',1,-.13]]){
  const foot=hold(base+.62,odd)-base+.06,down=clamp(hip-foot,.3,.86),reach=.3,l=.46,L=Math.min(.905,Math.hypot(reach,down));
  const knee=Math.PI-Math.acos(clamp(1-L*L/(2*l*l),-1,1)),thigh=Math.atan2(reach,down)+knee/2;
  bend(u.bones['thigh.'+side],-thigh);bend(u.bones['shin.'+side],knee);bend(u.bones['foot.'+side],thigh-knee-.12);
  const y=hold(base+1.62,1-odd)+c.t.base+.12;
  reachLeft(u,remember,u.p.clone().addScaledVector(out,.4).addScaledVector(axis,x*1.35).setY(y),w,V(side==='L'?.8:-.8,-.4,-.6),side)
 }
 return true
}
// Fade the roof for anyone inside. A tower that is destroyed drops its crew.
function towerTick(dt){
 while(climbTanks.length){const o=climbTanks.pop();o.call?o():tankTower(...o)}
 for(const t of towers){
  // A door at the foot opens for whoever is on his way through it.
  if(t.swing){const near=t.riders.some(u=>u.p.y<.3)||units.some(u=>u.mount===t&&D(u.p,t.foot)<1.6);t.swung=clamp((t.swung||0)+(near?2.4:-2.4)*dt,0,1);t.swing.rotation.y=-1.85*smooth(t.swung)}
  t.riders=t.riders.filter(u=>u.tower?.t===t&&(alive(u)||!u.settled));
  if(t.block?.destroyed){
   for(const u of units)if(u.mount===t){u.mount=null;u.path=[]}
   for(const u of [...t.riders]){leaveTower(u);if(alive(u)&&!hit(t.foot.x,t.foot.z))damage(u,45,V(t.block.x,t.block.z),true);if(alive(u)){const p=groundV(t.foot.x,t.foot.z);u.p.copy(p)}}
   t.riders=[];continue
  }
  const inside=t.riders.some(u=>alive(u)&&u.p.y>t.top.y-1.6),goal=inside?.16:1;
  t.fade=(t.fade??1)+clamp(goal-(t.fade??1),-dt*2.6,dt*2.6);
  for(const m of t.roof){m.material.transparent=t.fade<.995;m.material.opacity=t.fade;m.material.depthWrite=t.fade>.6;m.castShadow=true}
 }
}
function towerAt(x,y){
 if(!towers.length)return;
 point(x,y);
 let best=null,d=Infinity;const q=new T.Vector3();
 for(const t of towers)if(!t.block?.destroyed)for(const box of t.boxes)if(ray.ray.intersectBox(box,q)){
  const l=q.distanceToSquared(ray.ray.origin);if(l<d){d=l;best=t}
 }
 return best
}
function towerOrder(t,list,queue){
 const climbers=list.filter(u=>!u.tank&&u.role!=='butler'),room=t.spots.length-t.riders.filter(u=>alive(u)&&!list.includes(u)).length;
 if(!climbers.length)return say('Only soldiers on foot can climb that.');
 if(room<=0)return say('No room left up there.');
 climbers.sort((a,b)=>(b.tower?.t===t)-(a.tower?.t===t)||D(a.p,t.foot)-D(b.p,t.foot));
 let sent=0;
 climbers.forEach((u,i)=>{
  if(u.tower?.t===t&&i<room){u.path=[];if(u.tower.state==='down')u.tower.state='up';sent++;return}
  takeControl(u);u.focus=u.pursuing=null;u.watch=false;u.slot=null;u.post=false;
  const from=queue&&u.path.at(-1)||u.p,stop=t.foot.clone();
  // Anyone who does not fit waits at the bottom.
  if(i>=room){stop.copy(groundV(t.foot.x+t.away.x*(1.1+.5*Math.floor((i-room)/3))+t.away.z*((i-room)%3-1)*1.1,t.foot.z+t.away.z*(1.1+.5*Math.floor((i-room)/3))-t.away.x*((i-room)%3-1)*1.1))}
  const leg=route(from,stop);
  if(!leg.length&&D(from,stop)>.4)return;
  u.path=queue?[...u.path,...leg]:leg;if(i<room){u.mount=t;sent++}
 });
 if(!sent)say('No path from here.');else if(climbers.length>room)say(room===1?'Room for one up there.':'Room for '+room+' up there.');
 refresh();report('click')
}
function towerHint(x,y){
 const t=towerAt(x,y);if(!t)return false;
 const list=chosen().filter(u=>!u.tank);if(!list.length)return false;
 const [a,b]=at(t.top,2.6),here=list.every(u=>u.tower?.t===t),msg=here?t.name:t.warn?'Right-click to climb · can explode':'Right-click to climb';
 if(!msg)return true;
 ctx.save();ctx.textAlign='center';ctx.font='bold 13px Segoe UI';const w=ctx.measureText(msg).width+20;
 ctx.fillStyle='#1b211df0';ctx.fillRect(a-w/2,b-16,w,22);ctx.fillStyle=t.warn?'#ffb457':'#fff1ca';ctx.fillText(msg,a,b);ctx.restore();
 canvas.style.cursor='pointer';return true
}
// A stair wound round a storage tank, matching storageTank's own steps.
function tankTower(b,stair){
 const h=b.h,r=b.r,steps=Math.round(h/.21),sweep=Math.min(5.4,h*1.55/r),c=(a,k,y)=>V(b.x+k*Math.sin(a),b.z+k*Math.cos(a),y);
 const start=stair-1.05/r,foot=c(start,r+.75,0),way=[{p:foot}];
 // The block is a square, so step off its corner if the stair starts there.
 for(let k=r+.75;hit(foot.x,foot.z,.3)&&k<r+3;k+=.2)foot.copy(c(start,k,0));
 if(hit(foot.x,foot.z,.3)||!insideMap(foot.x,foot.z,.4))return;
 const n=Math.ceil(sweep*r/.7);
 for(let i=0;i<=n;i++)way.push({p:c(stair+sweep*i/n,r+.33,.32+i*(h-.2)/n)});
 const end=stair+sweep;way.push({p:c(end+.12,r-.45,h+.2)});
 const spots=[0,.9,-.9].map(a=>c(end+.12+a,r-.75,h+.27));
 const g=V(Math.sin(start),Math.cos(start));
 return addTower({name:'Tank roof',warn:!!b.vat&&!b.water,block:b,way,spots,away:g,base:0,boxes:[new T.Box3(V(b.x-r*.8,b.z-r*.8,h-.1),V(b.x+r*.8,b.z+r*.8,h+1)),
  new T.Box3(V(foot.x-.7,foot.z-.7,0),V(foot.x+.7,foot.z+.7,1.6))]})
}
