// Plays every squad control pen the way its text says, then breaks a few on purpose.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)},tick=n=>{while(n--)update(1/30)};
 const pen=name=>drills.find(d=>d.name===name),spot=(d,x,z)=>V(d.x+x,d.z+z);
 const until=(d,step,limit=900)=>{for(let i=0;d.step<step&&!d.lost&&i<limit;i++)tick(1);assert(!d.lost,d.name+' lost: '+d.lost);assert(d.step>=step,d.name+' stuck on '+penBrief(d)+' '+JSON.stringify(d.units.map(u=>[u.enemy,+(u.p.x-d.x).toFixed(1),+(u.p.z-d.z).toFixed(1),u.hp])))};
 const start=name=>{const d=pen(name);openDrill(d,true);assert(!chosen().length,'nobody is picked for the player');tick(2);return d};
 const line=(d,a,z,b)=>{const from=spot(d,a,z),to=spot(d,b,z),p=from.clone().lerp(to,.5);p.line={from,to};order(p,null,false)};
 const all=d=>{select(selectableUnits());tick(1)};
 const play={
  'Tab + camera'(d){for(let i=0;i<4;i++)nextUnit(1);until(d,1);tick(1);grab={x:0,y:0};focus.x+=6;until(d,2);grab=null;tick(5);assert(d.step===2,'waits for Space');focus.copy(chosen()[0].p)},
  'Group cover'(d){all(d);order(spot(d,-1,.3),null,false);until(d,2);order(spot(d,-1,1.7),null,false);until(d,3);const f=d.units.find(u=>u.enemy);order(f.p,f,false)},
  'Line up'(d){all(d);line(d,-5,1,5);until(d,2);line(d,-1.4,-4,1.4)},
  'Spread out'(d){all(d);toggleSpread();until(d,2);until(d,3);assert(d.memo.report.startsWith('Spread out: '),d.memo.report);select(d.units.filter(alive));order(spot(d,-3,-4.4),null,false);until(d,4);toggleSpread();order(spot(d,3.6,-4.4),null,false)},
  'Hold fire'(d){all(d);toggleReturnFire();until(d,3);assert(d.units.every(u=>u.ammo===capacity(u)),'nobody fired');toggleReturnFire()},
  'Auto watch'(d){all(d);if(!autoWatch)toggleAutoWatch();until(d,2);order(spot(d,1.5,4),null,false)},
  'Order queue'(d){
   togglePlan();until(d,1);const men=d.units.filter(u=>!u.enemy),f=d.units.find(u=>u.enemy);
   select(men.slice(0,2));order(spot(d,-5.4,-3.6),null,false);until(d,2);
   select(men.slice(2));order(spot(d,5.4,-3.6),null,false);until(d,3);
   select(men);order(f.p,f,false);until(d,4);assert(men.every(u=>!u.path.length),'nobody moved yet');runPlan()}
 };
 const pens=drills.filter(d=>d.steps);
 assert(pens.length===7&&pens.every(d=>play[d.name]),'seven pens');
 for(const d of pens){
  for(const [x,z] of [[0,-8],[0,8],[-7,0],[7,0]])assert(outOfPlay(spot(d,x,z))<0,'in bounds '+d.name);
  for(const b of blocks)assert(!b.natural||Math.abs(b.x-d.x)>7.3+b.w/2||Math.abs(b.z-d.z)>8+b.d/2,'clear of scenery '+d.name);
 }
 for(let run=0;run<4;run++)for(const {name} of pens){
  const d=start(name);if(name==='Auto watch')autoWatch=false;
  play[name](d);until(d,d.steps.length,1500);
  assert(d.done&&penBrief(d).startsWith('Done.')&&!d.units.some(u=>u.enemy&&alive(u)),'finished '+name);
  console.log(run,name,'done',d.memo.report||'',d.units.filter(u=>!u.enemy&&alive(u)).length+' standing');autoWatch=false
 }
 // A pen is not over while an enemy stands, and going too early is a reset.
 let d=start('Hold fire');all(d);const f=d.units.find(u=>u.enemy);order(f.p,f,false);tick(60);assert(d.lost&&penBrief(d).includes('Reset'),'too early');
 d=start('Hold fire');assert(!d.lost&&!d.step,'reset clears it');
 // Bunched up loses everyone. Spread out does not.
 d=pen('Spread out');blastTrial(d,false);tick(120);assert(d.lost?.startsWith('Bunched up: 0'),'bunched '+d.memo.report);console.log(d.lost);
 blastTrial(d,true);tick(200);assert(!d.lost&&d.memo.report.startsWith('Spread'),'spread');
 // Queue mode closed halfway can be opened again, and a reset leaves no orders behind.
 d=start('Order queue');togglePlan();tick(1);select(d.units.slice(0,2));order(spot(d,-5.4,-3.6),null,false);until(d,2);togglePlan();tick(1);
 assert(penBrief(d).includes('Press V'),'way back');openDrill(d,true);assert(!planned.length&&!running.length,'no leftovers');tick(1);assert(!planMode,'queue closed');
 assert(!drills.slice(0,10).some(d=>d.steps)&&drills[9].name==='Splash','older drills keep their numbers');
 console.log('Pens passed')
}
