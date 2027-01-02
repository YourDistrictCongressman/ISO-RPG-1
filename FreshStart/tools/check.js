function check(){
 let result={duration:units[0].clip?.duration};
 const go=(x,z)=>{select(team());order(V(x,z),null,false)};
 const tick=n=>{for(let i=0;i<n*30&&!ended;i++)update(1/30);return [phase,team().map(u=>[u.p.x.toFixed(1),u.p.z.toFixed(1),u.hp]),units.filter(u=>u.enemy&&alive(u)).length,hold]};
 if(team().length!==1||starts.some(p=>!(!difficulty&&(p[0]===-5.3||p[0]===15))&&!units.some(u=>D(u.p,V(...p.slice(0,2)))<.01)))throw Error('spawn');
 if(process.argv.includes('--fuel')){
  const u=kit(units[0],'scout');
  if(baseSpread({...u,moving:true})<2*handling.movingSpread)throw Error('Scout moving spread');
  for(const pump of [false,true]){
   const b=scenery.find(o=>o.fuel&&(pump?o.z===forecourt.pumps&&o.x>-12:o.z<0&&o.z!==forecourt.pumps));
   u.p.copy(pump?V(-11,3):V(b.x,-14));
   forceOrder([u],{ground:true,b,hp:1,p:groundV(b.x,b.z),aimHeight:Math.min(.8,b.h*.65)});
   for(let i=0;i<300&&!b.destroyed;i++)update(1/30);
   if(!b.destroyed||b.meshes.some(m=>m.visible))throw Error('Scout could not ignite '+(pump?'pump':'barrel'))
  }
  return
 }
 if(process.argv.includes('--den')){
  if(!denPrize||!eggStatus().includes('0/1'))throw Error('no den');
  const {s,p}=denPrize;
  tick(1);if(s.body.visible||denPrize.eggs.some(e=>e.m.visible))throw Error('den visible through fog');
  if(s.curl!==1)throw Error('no coil');
  units[0].p.copy(p);tick(.3);
  if(!s.body.visible||!denPrize.eggs.every(e=>e.m.visible)||!eggStatus().includes('1/1')||pickups.length!==11)throw Error('full inventory discovery');
  units[0].frags=1;tick(4);
  if(s.group.visible||pickups.length!==10||units[0].frags!==2||!eggStatus().includes('1/1'))throw Error('reward');
  return
 }
 if(process.argv.includes('--cars')){
  if(burningCars.length!==4||scenery.filter(b=>b.kind==='wreck').length!==8)throw Error('vehicle count');
  for(const t of [1,61,121,301]){
   clock=t;effects.length=0;wreckPlumes();
   if(burningCars.some(b=>D(b.fireOrigin,b)>Math.max(b.w,b.d)/2||b.fireOrigin.x>=b.x))throw Error('misplaced smoke');
   if(effects.some(e=>e.kind==='flame')!==(t<60)||effects.some(e=>e.kind==='soot')!==(t<300)||effects.some(e=>e.kind==='soot'&&(e.opacity>.5)!==(t<120)))throw Error('wreck timing '+t)
  }
  return
 }
 const original=angle;
 for(const direction of [1,-1])for(let i=0;i<8;i++){
  const before=angle;
  turn(direction);rotateCamera(.18);
  if(Math.abs(angle-before-direction*Math.PI/8)>.001)throw Error('rotation midpoint');
  rotateCamera(.3);
  if(Math.abs(angle-before-direction*Math.PI/4)>.001)throw Error('rotation step')
 }
 if(Math.abs(angle-original)>.001)throw Error('rotation return');
 go(rally.x,rally.z+3);result.scouts=tick(9);
 if(!phase)throw Error('regroup');
 go(-8.5,4);tick(8);
 if(!phase||(difficulty===3?!team().length:team().length!==8-difficulty)||difficulty<3&&!team().some(u=>u.role==='medic'))throw Error('regroup');
 tick(1);
 // Frag the dug-in groups the way the field dialogue suggests, then walk on.
 const frag=(x,z,count)=>{
  if(process.argv.includes('--rush'))return;
  for(let k=0;k<count&&!ended;k++){
   if(!units.some(u=>u.enemy&&alive(u)&&D(u.p,V(x,z))<4))return;
   const foe=units.filter(u=>u.enemy&&alive(u)&&D(u.p,V(x,z))<4)[0];
   select(team().filter(u=>u.frags));if(!chosen().length)return;
   toggleThrow();if(!grenading)return;
   order(foe.p.clone(),null,false);for(let i=0;i<240&&thrower;i++)update(1/30)
  }
 };
 for(const [x,z,n] of [[-3,2,270],[1,-5,280],[-5,-12,270],[-6,-25,300],[-8,-34,300],[-9,-33.4,300],[-10,-45.4,300],[-6,-53,300],[9,-59.5,440]]){
  go(x,z);result[z]=tick(n/30);
  if(relay.dropped){go(relay.dropped.p.x,relay.dropped.p.z);tick(8);go(x,z);tick(n/30)}
  if(z===-5)frag(-3.4,-23,3);if(z===-34)frag(3.2,-41.4,4);if(z===-53){frag(2.2,-58.4,2);frag(9,-59.5,3)}
  // Let the medic work before the next push.
  // Hold in cover while the medic works, and shoot whoever comes looking.
  if(!process.argv.includes('--rush')){select(team());if(!chosen().every(u=>u.watch))overwatch();tick(14)}
 }
 document.body.innerHTML='<pre>'+JSON.stringify(result)+'</pre>'
}
