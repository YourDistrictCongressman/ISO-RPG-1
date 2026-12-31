// Buildings you can enter: rooms, doors, stairs and what may be seen through them.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)},fix=p=>[p.x.toFixed(1),p.z.toFixed(1)]+'';
 phase=1;for(let i=units.length;i--;)if(units[i].enemy)units.splice(i,1);
 const u=team()[0],step=n=>{for(let i=0;i<n*30;i++){for(const v of units)v.hp=100;update(1/30)}};
 const until=(ok,n,msg)=>{for(let i=0;i<n*30;i++){if(ok())return i/30;update(1/30)}throw Error(msg+' '+fix(u.p)+' '+u.tower?.state)};
 const put=p=>{u.tower=u.mount=u.slot=u.focus=null;u.path=[];u.watch=u.prone=false;u.p.copy(p);u.p.y=0};
 const go=p=>{select([u]);order(p,null,false)};
 assert(houses.length,'no buildings here');
 for(const H of houses){
  // Nothing outside pokes in, no furniture pokes out.
  for(const b of blocks)if(b.house!==H)assert(Math.abs(b.x-H.x)>=(b.w+H.w)/2-.02||Math.abs(b.z-H.z)>=(b.d+H.d)/2-.02,H.name+' overlaps '+JSON.stringify([b.x,b.z,b.w,b.d,b.h]));
  for(const L of H.levels)for(const b of L.i?L.solids:blocks.filter(b=>b.house===H))assert(Math.abs(b.x-H.x)+b.w/2<H.w/2+.01&&Math.abs(b.z-H.z)+b.d/2<H.d/2+.01,H.name+' pokes out '+[b.x-H.x,b.z-H.z,b.w,b.d].map(n=>n.toFixed(2)));
  const door=H.doors.find(o=>o.side&&!o.roll),out=door.p.clone().add(V(0,3)),inside=door.p.clone().add(V(0,-1.2));
  assert(!hit(out.x,out.z,.3),H.name+' front blocked');
  // Every bit of floor a man fits on can be walked to.
  for(const L of H.levels){
   const free=[],from=L.i?H.up.top:inside,test=()=>{for(let x=H.x-H.w/2+.5;x<H.x+H.w/2-.4;x+=.5)for(let z=H.z-H.d/2+.5;z<H.z+H.d/2-.4;z+=.5)if(!hit(x,z,.32)){const p=V(x,z),way=L.i||D(p,from)<.3?null:route(from,p);const r=L.i?D(p,from)<.3?[p]:route(V(from.x,from.z),p):way||[p];const end=r.at(-1);free.push([p,!!end&&D(end,p)<.6])}};
   L.i?inStorey(H.up,test):test();
   const bad=free.filter(f=>!f[1]);console.log(H.name,'floor',L.i,'free',free.length,'cut off',bad.length,bad.slice(0,6).map(f=>fix({x:f[0].x-H.x,z:f[0].z-H.z})).join(' '));
   assert(bad.length<free.length*.08,H.name+' has a sealed room')
  }
  // The door lets him in, shuts behind him and hides him.
  put(out);step(.2);assert(!clear(out,inside,.02,true),H.name+' seen through a shut door');
  go(inside.clone().add(V(0,-.3)));until(()=>door.open,6,H.name+' door stays shut');assert(D(u.p,door.p)<2.2,H.name+' opened early');
  until(()=>inFootprint(H,u.p,-.6),6,H.name+' did not get in');until(()=>!door.open&&door.k===0,6,H.name+' door left open');
  assert(H.shown[0],H.name+' roof still on');
  go(out);until(()=>D(u.p,out)<1,8,H.name+' did not get out');step(2);assert(!door.open&&!H.shown[0],H.name+' not closed up again');
  // Every door and shutter answers to the button on it.
  for(const o of H.doors)if(o.hand){workDoor(o);until(()=>o.open,14,H.name+' button '+o.w);step(1);workDoor(o);until(()=>!o.open,14,H.name+' button shut '+o.w)}
  put(out);step(1);
  if(!H.up)continue;
  const t=H.up;put(inside);step(1);
  const far=V(H.x-H.w/2+1.2,H.z-H.d/2+1.2,t.floor);
  select([u]);storeyOrder(t,[u],false,{spot:far});until(()=>levelOf(u)===1,20,'stairs up');until(()=>u.tower.state==='stay'&&!u.moving&&!u.tower.walk?.length&&!u.tower.goal,20,'walk upstairs');
  step(.6);assert(D(u.p,far)<2.2,'upstairs goal '+fix(u.p));assert(H.shown[1]&&!H.shown[0],'upstairs view');
  assert(!clear(u.p,out,.02,true),'sees through the floor');
  const mid=V(H.x,H.z+1,t.floor);storeyOrder(t,[u],false,{spot:mid});step(8);assert(levelOf(u)===1&&D(u.p,mid)<1.5,'second walk upstairs '+fix(u.p));
  go(out);until(()=>!u.tower&&D(u.p,out)<1.2,40,'back outside')
 }
 console.log('houses ok')
}
