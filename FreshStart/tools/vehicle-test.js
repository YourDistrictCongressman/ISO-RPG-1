// The Humvee pen: walk to it, climb in, drive in arcs, fire the .50, climb out, and lose one with a crew inside.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)},run=(s,f)=>{for(let i=0;i<s*30;i++){update(1/30);if(f?.())return true}return !f};
 const d=motorPool,fresh=()=>{openDrill(d,true);run(.2);return [d.car,d.units.filter(u=>!u.enemy&&!u.tank)]};
 // The pen stands clear of everything else on the range.
 for(let x=d.x-d.half+1;x<d.x+d.half;x+=1)for(let z=d.z-d.deep+1;z<d.z+7;z+=1){const b=hit(x,z,.3);assert(!b||b.kind==='parked','in the pen: '+[x,z,b?.kind,b?.w,b?.d])}
 let [car,men]=fresh();const total=units.length;
 const click=(u,list)=>{select(list);const [x,y]=at(u.p,.95);return boardOrder(x,y)};
 assert(car.dummy&&!team().includes(car)&&car.blocks&&!car.crew.length,'should start empty');
 // One man: he walks there first, drives, then stands up to the gun.
 assert(click(car,[men[0]]),'order');run(.3);assert(!car.crew.length&&men[0].path.length,'got in from a distance');
 // A later order calls it off.
 select([men[0]]);order(groundV(d.x-16,d.z+5),null,false);run(6);assert(!car.crew.length&&car.dummy,'changed his mind');
 click(car,[men[0]]);assert(run(14,()=>gunReady(car)),'nobody on the gun');assert(chosen()[0]===car&&!units.includes(men[0])&&!car.blocks,'driver');
 const drive=(x,z)=>{select([car]);order(groundV(x,z),null,false);let worst=0,yaw=car.root.rotation.y,p=car.p.clone();
  const ok=run(25,()=>{const turn=Math.abs(wrap(car.root.rotation.y-yaw)),far=D(car.p,p);if(turn>.02&&far<.004)worst++;yaw=car.root.rotation.y;p=car.p.clone();assert(!hit(car.p.x,car.p.z,1),'drove into something');return !car.path.length});
  assert(ok&&D(car.p,V(x,z))<1.2,'did not arrive at '+[x,z]+' but '+car.p.toArray().map(v=>v.toFixed(1)));assert(worst<8,'turned on the spot '+worst)};
 drive(d.x+3,d.z-2);drive(d.x-14,d.z-6);drive(d.x-2,d.z+2);drive(d.x+4,d.z-2);
 assert(run(3,()=>gunReady(car)),'did not go back to the gun');
 const foe=d.units.find(u=>u.enemy&&!u.tank);select([car]);order(foe.p,foe,false);
 assert(run(12,()=>!alive(foe)),'the gun missed');
 // Four more: full, and a driver and gunner at once.
 const rest=men.slice(1);click(car,rest);assert(run(16,()=>car.crew.length===5&&car.crew.every(r=>r.k===1)),'only '+car.crew.length+' in');
 assert(new Set(car.crew.map(r=>r.seat)).size===5&&inSeat(car,0)&&gunReady(car),'seats');assert(roomIn(car)===0,'still room');
 const tank=d.units.find(u=>u.enemy&&u.tank);select([car]);order(tank.p,tank,false);assert(run(15,()=>tank.hp<tank.max-60),'no harm to armor');
 for(const r of car.crew)assert([...r.e.p.toArray(),...r.e.root.quaternion.toArray()].every(Number.isFinite)&&D(r.e.p,car.p)<2,'rider adrift');
 climbDown(car);assert(run(12,()=>car.dummy),'stayed in');
 assert(men.every(u=>units.includes(u)&&alive(u)&&!u.seat&&u.carbine.visible&&Math.abs(u.p.y)<.01&&!hit(u.p.x,u.p.z,.25))&&chosen().length===5,'bad exit');
 assert(units.length===total,'unit list '+units.length+' '+total);
 for(const u of men)order(u.p,null,false);run(1);
 // Seats by choice: a passenger first, then the gunner, then the driver, and each keeps his seat.
 [car,men]=fresh();const has=(e,w)=>car.crew.some(r=>r.e===e&&r.k===1&&seatKind(car.kind.seats[r.seat])===w),load=(list,w)=>{select(list);loadSeat(w);return run(14,()=>list.every(e=>has(e,w)))};
 assert(load([men[2]],'passenger'),'passenger');assert(load([men[1]],'gunner'),'gunner');
 select([car]);const at0=car.p.clone();order(groundV(d.x,d.z),null,false);run(3);assert(D(car.p,at0)<.1&&!car.path.length&&has(men[1],'gunner'),'drove with nobody driving');
 select([men[0]]);loadSeat('gunner');assert(!men[0].mounting,'took a given seat');assert(load([men[0]],'driver'),'driver');
 assert(load(men.slice(3),'passenger')&&car.crew.length===5&&seatsFor(car,'passenger')===0,'four and a gunner');
 drive(d.x-4,d.z-4);assert(has(men[0],'driver')&&has(men[1],'gunner'),'changed seats');
 const was=car.crew.find(r=>r.seat===1).e;giveSeat(car,'gunner');assert(run(3,()=>gunReady(car))&&!has(was,'gunner')&&new Set(car.crew.map(r=>r.seat)).size===5,'swap');
 // One who went up to the gun by himself gives it up to a chosen gunner. With five on their way, a choice moves only one of them.
 [car,men]=fresh();click(car,[men[0]]);assert(run(14,()=>gunReady(car)),'alone');assert(load([men[1]],'gunner')&&run(3,()=>has(men[0],'driver')),'did not give way');
 [car,men]=fresh();click(car,men);run(.5);loadSeat('driver');const pick=men.find(e=>e.mounting.want);assert(pick&&run(18,()=>car.crew.length===5&&has(pick,'driver')&&gunReady(car)),'mixed');
 // Shot up with two inside: they are thrown clear and hurt.
 [car,men]=fresh();click(car,men.slice(0,2));assert(run(12,()=>gunReady(car)&&inSeat(car,0)),'two');damage(car,999,V(0,0));run(.2);
 assert(car.wreckState&&!car.crew.length&&men.slice(0,2).every(u=>units.includes(u)&&u.hp<u.max),'bail out');run(3);
 // Reset with people inside leaves nothing behind.
 [car,men]=fresh();click(car,men);run(10);const roots=men.map(u=>u.root);fresh();
 assert(units.length===total&&roots.every(r=>!r.parent)&&cars.length===1,'reset '+units.length+' '+total);
 console.log('Humvee: in, out, driving, gun, wreck and reset')
}
