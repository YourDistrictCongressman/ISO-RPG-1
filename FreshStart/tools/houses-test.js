// Buildings you can enter: rooms, doors, stairs and what may be seen through them.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)},fix=p=>[p.x.toFixed(1),p.z.toFixed(1)]+'';
 phase=1;for(let i=units.length;i--;)if(units[i].enemy)units.splice(i,1);
 const u=team()[0];const step=n=>{for(let i=0;i<n*30;i++){for(const v of units)v.hp=100;update(1/30)}};
 const until=(ok,n,msg)=>{for(let i=0;i<n*30;i++){if(ok())return i/30;update(1/30)}throw Error(msg+' '+fix(u.p)+' '+u.tower?.state)};
 const put=p=>{u.tower=u.mount=u.slot=u.focus=null;u.path=[];u.watch=u.prone=false;u.p.copy(p);u.p.y=heightAt(p.x,p.z)};
 const go=p=>{select([u]);order(p,null,false)};
 assert(houses.length,'no buildings here');
 if(ambush)u.actor=false;
 // Weeds, rocks and boulders stay outdoors.
 {const mat=new T.Matrix4(),v=new T.Vector3(),own=new Set(houses.flatMap(H=>[...H.faders.map(e=>e.g),H.doorway,H.closed?.g])),men=new Set(units.map(u=>u.root));
 const look=o=>{
  if(own.has(o)||men.has(o)||!o.visible)return;
  const p=o.isMesh&&(o.isInstancedMesh||/Outcrop|stone/.test(o.name||o.parent.name))&&o.geometry.attributes.position;if(p)o.updateWorldMatrix(true,false);
  for(let i=0;p&&i<(o.isInstancedMesh?o.count:1);i++){
   mat.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(i,mat);mat.premultiply(o.matrixWorld);v.setFromMatrixPosition(mat);if(!houses.some(H=>inFootprint(H,v,2)))continue}
   for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k).applyMatrix4(mat);const H=houses.find(H=>inFootprint(H,v,-.22)&&v.y>H.base+.07&&v.y<H.base+2);assert(!H,(o.name||'Something')+' comes up through the floor of '+H?.name+' '+fix(v))}
  }
  for(const c of o.children)look(c)
 };scene.children.forEach(look)}
 // Furniture may touch walls, windows, doors and other furniture, but not run through them.
 let clips=0;const clip=(H,L,...say)=>{clips++;console.log('CLIP',H.name,L.i,...say)},deep=(a,b,by)=>['x','y','z'].every(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>by);
 for(const H of houses)for(const L of H.levels){
  const pieces=new Map();for(const p of L.parts){const k=p.kind+' '+p.a+','+p.b;if(!pieces.has(k))pieces.set(k,[]);pieces.get(k).push(p.box)}
  const boxOf=(x,y,z,w,h,d)=>new T.Box3(new T.Vector3(x-w/2,y-h/2,z-d/2),new T.Vector3(x+w/2,y+h/2,z+d/2)),list=[...pieces];
  const local=(H,L,b)=>{const [a,c]=H.from(b.x-L.x,b.z-L.z);return [a,L.h/2,c,H.odd?b.d:b.w,L.h,H.odd?b.w:b.d]};
  const walls=(L.i?L.solids:blocks.filter(b=>b.house===H)).filter(b=>b.wall),shell=boxOf(0,L.h/2,0,L.w-2*wallThick,L.h+.2,L.d-2*wallThick);
  for(const [i,[name,parts]] of list.entries()){
   if(!parts.every(b=>shell.clone().expandByScalar(.03).containsBox(b)))clip(H,L,name,'through an outside wall');
   for(const w of walls)if(parts.some(b=>deep(b,boxOf(...local(H,L,w)),.03))){clip(H,L,name,'in the wall at',fix({x:w.x-H.x,z:w.z-H.z}));break}
   // The space a window needs in front of it.
   for(const o of L.panes){const v=boxOf(o.alongX?o.c:o.q,(o.low+o.top)/2,o.alongX?o.q:o.c,o.alongX?o.w+.1:.5,o.top-o.low+.1,o.alongX?.5:o.w+.1);if(parts.some(b=>deep(b,v,.03)))clip(H,L,name,'in front of the window at',o.c.toFixed(2),o.side||'')}
   for(const [other,more] of list.slice(i+1))if(parts.some(a=>more.some(b=>deep(a,b,.012))))clip(H,L,name,'into',other);
   // Every way a door can swing.
   for(const o of H.doors)if(o.level===L.i&&!o.roll)for(const f of o.way?[o.way]:[-1,1]){let bad=false;for(let k=.25;k<=1&&!bad;k+=.25)for(let r=.15;r<o.w&&!bad;r+=.15){const a=o.rest+f*1.72*k,q=new T.Vector3(o.leaf.position.x+r*Math.cos(a),0,o.leaf.position.z-r*Math.sin(a));bad=parts.some(b=>b.min.y<o.top&&q.x>b.min.x+.02&&q.x<b.max.x-.02&&q.z>b.min.z+.02&&q.z<b.max.z-.02&&b.max.y>.1)}if(bad){clip(H,L,'door',fix({x:o.p.x-H.x,z:o.p.z-H.z}),'swings into',name);break}}
  }
 }
 if(!process.argv.includes('--clips'))assert(!clips,clips+' clips');else return;
 for(const H of houses){
  // Everybody else waits well away from this building.
  for(const [i,v] of team().slice(1).entries())for(let k=0,p;k<200;k++){p=V(H.x+(14+k*.2)*Math.sin(k*2.4+i),H.z+(14+k*.2)*Math.cos(k*2.4+i));if(!hit(p.x,p.z,v.tank?2:.4)&&!houseAt(p)){v.path=[];v.p.copy(p);break}}
  // Nothing outside pokes in, no furniture pokes out.
  for(const b of blocks)if(b.house!==H)assert(Math.abs(b.x-H.x)>=(b.w+H.w)/2-.02||Math.abs(b.z-H.z)>=(b.d+H.d)/2-.02,H.name+' overlaps '+JSON.stringify([b.x,b.z,b.w,b.d,b.h]));
  for(const L of H.levels)for(const b of L.i?L.solids:blocks.filter(b=>b.house===H))assert(Math.abs(b.x-H.x)+b.w/2<H.w/2+.01&&Math.abs(b.z-H.z)+b.d/2<H.d/2+.01,H.name+' pokes out '+[b.x-H.x,b.z-H.z,b.w,b.d].map(n=>n.toFixed(2)));
  const door=H.doors.find(o=>o.side&&!o.roll)||H.doors[0],n=V(...H.out(door.side)),step_=k=>door.p.clone().addScaledVector(n,k),out=[3,2.5,2,1.6].map(step_).find(p=>!hit(p.x,p.z,.3))||step_(1.6),inside=step_(-1.2);
  assert(!hit(out.x,out.z,.3),H.name+' front blocked');
  // Every bit of floor a man fits on can be walked to.
  for(const L of H.levels){
   const free=[],from=L.i?H.up.top:inside,test=()=>{for(let x=L.x-(H.odd?L.d:L.w)/2+.5;x<L.x+(H.odd?L.d:L.w)/2-.4;x+=.5)for(let z=L.z-(H.odd?L.w:L.d)/2+.5;z<L.z+(H.odd?L.w:L.d)/2-.4;z+=.5)if(!hit(x,z,.32)){const p=V(x,z),way=L.i||D(p,from)<.3?null:route(from,p);const r=L.i?D(p,from)<.3?[p]:route(V(from.x,from.z),p):way||[p];const end=r.at(-1);free.push([p,!!end&&D(end,p)<.6])}};
   L.i?inStorey(H.up,test):test();
   const bad=free.filter(f=>!f[1]);console.log(H.name,'floor',L.i,'free',free.length,'cut off',bad.length,bad.slice(0,6).map(f=>fix({x:f[0].x-H.x,z:f[0].z-H.z})).join(' '));
   assert(bad.length<Math.max(5,free.length*.08),H.name+' has a sealed room')
  }
  // The door lets him in, shuts behind him and hides him.
  put(out);step(.2);assert(!clear(out,inside,.02,true),H.name+' seen through a shut door');
  if(door.roll){workDoor(door);until(()=>door.k===1,40,H.name+' button');put(out);step(.2)}
  go(step_(-1.5));until(()=>door.open,6,H.name+' door stays shut');assert(door.roll||D(u.p,door.p)<2.2,H.name+' opened early');
  until(()=>inFootprint(H,u.p,-.6),6,H.name+' did not get in');if(!door.roll)until(()=>!door.open&&door.k===0,6,H.name+' door left open');
  assert(H.shown[0],H.name+' roof still on');
  go(out);until(()=>D(u.p,out)<1,8,H.name+' did not get out');if(door.roll){workDoor(door);until(()=>!door.k,40,H.name+' button shut')}step(3.6);assert(!door.open&&!H.shown[0],H.name+' not closed up again '+[door.open,H.shown,team().filter(v=>v!==u&&D(v.p,door.p)<5).map(v=>fix(v.p))]);
  // Every door and shutter answers to the button on it.
  for(const o of H.doors)if(o.hand){workDoor(o);until(()=>o.open,40,H.name+' button '+o.w);step(1);workDoor(o);until(()=>!o.open,40,H.name+' button shut '+o.w)}
  put(out);step(1);
  if(!H.up)continue;
  const t=H.up,U=H.levels[1];put(inside);step(1);
  const far=V(U.x-U.w/2+1.2,U.z-U.d/2+1.2,t.floor);
  select([u]);storeyOrder(t,[u],false,{spot:far});until(()=>levelOf(u)===1,20,'stairs up');until(()=>u.tower.state==='stay'&&!u.moving&&!u.tower.walk?.length&&!u.tower.goal,20,'walk upstairs');
  step(.6);assert(D(u.p,far)<2.2,'upstairs goal '+fix(u.p));assert(H.shown[1]&&!H.shown[0],'upstairs view');
  assert(!clear(u.p,out,.02,true),'sees through the floor');
  const mid=V(U.x,U.z+1,t.floor);storeyOrder(t,[u],false,{spot:mid});step(8);assert(levelOf(u)===1&&D(u.p,mid)<1.5,'second walk upstairs '+fix(u.p));
  go(out);until(()=>!u.tower&&D(u.p,out)<1.2,40,'back outside')
 }
 // Every ladder and outside stair can be reached, climbed and left again.
 const home=(team().find(v=>v!==u&&!v.tank)||u).p.clone();step(.1);
 for(const t of towers)if(!t.cells){
  const near=fix(t.foot),way=route(home,t.foot.clone());console.log('climb',t.name,near,'top',t.top.y.toFixed(1),way.length&&D(way.at(-1),t.foot)<.5?'':'NOT REACHED');
  put(t.foot.clone().addScaledVector(t.away,.3));step(.2);select([u]);towerOrder(t,[u],false);until(()=>u.tower?.state==='stay',25,'climb '+near);assert(u.p.y>t.top.y-.3,'low '+near);
  go(t.foot.clone());until(()=>!u.tower,25,'back down '+near)
 }
 console.log('houses ok')
}
