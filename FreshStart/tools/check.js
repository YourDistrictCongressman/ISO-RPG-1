function check(){
 let result={duration:units[0].clip?.duration};
 const go=(x,z)=>{select(team());order(V(x,z),null,false)};
 const tick=n=>{for(let i=0;i<n*30&&!ended;i++)update(1/30);return [phase,team().map(u=>[u.p.x.toFixed(1),u.p.z.toFixed(1),u.hp]),units.filter(u=>u.enemy&&alive(u)).length,hold]};
 if(team().length!==1||units.some((u,i)=>D(u.p,V(...starts[i].slice(0,2)))>.01))throw Error('spawn');
 if(process.argv.includes('--fuel')){
  const u=kit(units[0],'scout');
  if(baseSpread({...u,moving:true})<2*handling.movingSpread)throw Error('Scout moving spread');
  for(const pump of [false,true]){
   const b=scenery.find(o=>o.fuel&&(pump?o.z===.45&&o.x===-8.5:o.z<0));
   u.p.copy(pump?V(-8.5,5):V(b.x,-11));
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
  if(!s.body.visible||!denPrize.eggs.every(e=>e.m.visible)||!eggStatus().includes('1/1')||pickups.length!==5)throw Error('full inventory discovery');
  units[0].frags=1;tick(4);
  if(s.group.visible||pickups.length!==4||units[0].frags!==2||!eggStatus().includes('1/1'))throw Error('reward');
  return
 }
 if(process.argv.includes('--cars')){
  if(burningCars.length!==3||scenery.filter(b=>b.kind==='wreck').length!==6)throw Error('vehicle count');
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
 go(-8.5,4);result.scouts=tick(8);
 if(!phase||team().length!==5||!team().some(u=>u.role==='medic'))throw Error('regroup');
 tick(1);
 for(const [x,z,n] of [[-3,2,270],[1,-5,280],[-5,-12,270],[-6,-25,300],[-8,-34,300],[-5,-40,300],[-2,-50,300],[4,-55,300],[9,-59.5,380]]){
  go(x,z);result[z]=tick(n/30)
 }
 document.body.innerHTML='<pre>'+JSON.stringify(result)+'</pre>'
}
