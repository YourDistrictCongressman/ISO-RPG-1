// --squads plays only the squad-up row and --controls only the other one.
// Plays every squad control pen the way its text says, then breaks a few on purpose.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)},tick=n=>{while(n--)update(1/30)};
 const pen=name=>drills.find(d=>d.name===name),spot=(d,x,z)=>V(d.x+x,d.z+z);
 const until=(d,step,limit=900)=>{for(let i=0;d.step<step&&!d.lost&&i<limit;i++)tick(1);assert(!d.lost,d.name+' lost: '+d.lost);assert(d.step>=step,d.name+' stuck on '+penBrief(d)+' '+JSON.stringify(d.units.map(u=>[u.enemy,+(u.p.x-d.x).toFixed(1),+(u.p.z-d.z).toFixed(1),u.hp])))};
 const start=name=>{const d=pen(name);openDrill(d,true);assert(!chosen().length,'nobody is picked for the player');tick(2);for(const u of d.units)assert(u.enemy||!instructorAt(...at(u.p,.95)),'the instructor takes no clicks meant for a soldier');return d};
 const line=(d,a,z,b)=>{const from=spot(d,a,z),to=spot(d,b,z),p=from.clone().lerp(to,.5);p.line={from,to};order(p,null,false)};
 const all=d=>{select(selectableUnits());tick(1)};
 const play={
  'Tab + camera'(d){for(let i=0;i<4;i++)nextUnit(1);until(d,1);tick(1);assert(d.step===1,'the Tab slide does not count');viewMove=null;focus.x+=6;until(d,2);tick(1);turn(1);tick(30);assert(d.step===2,'turning alone is not enough');zoom+=4;until(d,3);tick(5);assert(d.step===3,'waits for Space');focus.copy(chosen()[0].p)},
  'Group cover'(d){all(d);order(spot(d,-1,.3),null,false);until(d,2);order(spot(d,-1,1.7),null,false);until(d,3);const f=d.units.find(u=>u.enemy);order(f.p,f,false)},
  'Line up'(d){all(d);line(d,-5,1,5);until(d,2);line(d,-1.4,-4,1.4)},
  'Spread out'(d){all(d);toggleSpread();until(d,2);const armed=d.units.find(u=>u.enemy);assert(armed.toss?.m.visible&&!thrower,'grenade in hand, player free to throw');until(d,3);assert(d.memo.report.startsWith('Spread out: '),d.memo.report);const f=d.units.find(u=>u.enemy);assert(!f.toss,'he threw it');select(d.units.filter(u=>!u.enemy&&alive(u)));order(f.p,f,false)},
  'Hold Fire'(d){all(d);toggleReturnFire();until(d,3);assert(d.units.every(u=>u.ammo===capacity(u)),'nobody fired');toggleReturnFire()},
  'Auto watch'(d){all(d);assert(d.step===1,'starts off');toggleAutoWatch();until(d,2);order(spot(d,1.5,4),null,false)},
  'Order queue'(d){
   togglePlan();until(d,1);const men=d.units.filter(u=>!u.enemy),f=d.units.find(u=>u.enemy);
   const g=d.units[5];
   select(men.slice(0,2));order(spot(d,-5.4,-3.6),null,false);until(d,2);order(f.p,f,false);until(d,3);
   select(men.slice(2));order(spot(d,5.4,-3.6),null,false);until(d,4);order(g.p,g,false);until(d,5);assert(men.every(u=>!u.path.length),'nobody moved yet');runPlan()},
  'Squad up'(d){
   all(d);toggleSquad();until(d,2);tick(1);assert(!chosen().length,'let go');select(withSquad([d.units[2]]));until(d,3);assert(chosen().length===5,'one brings all');
   order(spot(d,-1.5,-1.5),null,false);until(d,4);const medic=d.units[4],{dir}=medic.squadUp;assert(d.units.every(u=>u===medic||u.p.dot(dir)>medic.p.dot(dir)+.8),'medic at the back');
   assert(sameType(d.units[0]).length===1,'type pick leaves squads whole');select([d.units[0]]);until(d,5);order(spot(d,4.8,-4.6),null,false);until(d,6);assert(wholeSquad(d.units),'still a squad');
   tick(30);assert(d.step===6,'waits for the squad');select(withSquad([d.units[1]]));until(d,7);toggleSquad()},
  'Squad shapes'(d){
   tick(1);select(d.units);until(d,1);
   const wide=()=>{const x=d.units.map(u=>u.p.x);return Math.max(...x)-Math.min(...x)},seen=[];
   for(let i=0;i<3;i++){nextShape();tick(150);seen.push(wide())}
   console.log('widths',seen.map(n=>n.toFixed(1)).join(' '));assert(seen[0]>3.5&&seen[1]<.7&&seen[2]>2,'really stands in each shape')},
  'Same speed'(d){
   tick(1);const [scout,,mg]=d.units;select(d.units);
   const apart=p=>{let most=0;order(p,null,false);for(let i=0;i<60;i++){tick(1);most=Math.max(most,Math.abs(D(scout.p,p)-D(mg.p,p)))}return most};
   const loose=apart(spot(d,3.6,-3.4));until(d,1);setSquad('together',true);until(d,2);const tight=apart(spot(d,-3.8,3.8));console.log('apart',loose.toFixed(1),tight.toFixed(1));assert(tight<loose-.8,'keeps together')},
  'Squad Overwatch'(d){
   tick(1);const red=d.units.filter(u=>!u.enemy);autoWatch=false;select(red);setSquad('watch',true);until(d,1);order(spot(d,1.5,4),null,false);tick(5);assert(!red.some(onWatch),'not while walking');until(d,2);assert(red.every(onWatch),'on watch')},
  'Two squads'(d){
   select(d.units.slice(0,4));toggleSquad();until(d,1);select(d.units.slice(4));toggleSquad();until(d,2);assert(d.units[0].squadUp.n===1&&d.units[4].squadUp.n===2,'numbers');
   all(d);order(spot(d,0,-2.5),null,false);assert(!acting,'hands back the selection');until(d,3);
   assert(Math.max(...d.units.slice(0,4).map(u=>u.p.x))<Math.min(...d.units.slice(4).map(u=>u.p.x)),'side by side')}
 };
 const pens=drills.filter(d=>d.steps),row=process.argv.includes('--squads')?pens.slice(7):process.argv.includes('--controls')?pens.slice(0,7):pens;
 assert(pens.length===12&&pens.every(d=>play[d.name]),'every pen has a script');
 for(const d of pens){
  for(const [x,z] of [[0,-8],[0,8],[-7,0],[7,0]])assert(outOfPlay(spot(d,x,z))<0,'in bounds '+d.name);
  for(const b of blocks)assert(!b.natural||Math.abs(b.x-d.x)>7.3+b.w/2||Math.abs(b.z-d.z)>8+b.d/2,'clear of scenery '+d.name);
 }
 for(let run=0;run<4;run++)for(const {name} of row){
  const d=start(name);
  play[name](d);until(d,d.steps.length,1500);
  assert(d.done&&penBrief(d).startsWith('Done.')&&!d.units.some(u=>u.enemy&&alive(u)),'finished '+name);
  console.log(run,name,'done',d.memo.report||'',d.units.filter(u=>!u.enemy&&alive(u)).length+' standing');assert(!autoWatch,'the setting is left alone')
 }
 if(row.includes(pens[7]))squadRules(pen('Squad up'));
 if(!row.includes(pens[0]))return console.log('Squad pens passed');
 // A pen is not over while an enemy stands, and going too early is a reset.
 let d=start('Hold Fire');all(d);const f=d.units.find(u=>u.enemy);order(f.p,f,false);tick(60);assert(d.lost&&penBrief(d).includes('Reset'),'too early');
 d=start('Hold Fire');assert(!d.lost&&!d.step,'reset clears it');
 // Bunched up loses everyone. Spread out does not.
 d=pen('Spread out');blastTrial(d,false);tick(120);assert(d.lost?.startsWith('Bunched up: 0'),'bunched '+d.memo.report);console.log(d.lost);
 blastTrial(d,true);tick(200);assert(!d.lost&&d.memo.report.startsWith('Spread'),'spread');
 // Queue mode closed halfway can be opened again, and a reset leaves no orders behind.
 d=start('Order queue');togglePlan();tick(1);select(d.units.slice(0,2));order(spot(d,-5.4,-3.6),null,false);until(d,2);togglePlan();tick(1);
 assert(penBrief(d).includes('Press V'),'way back');openDrill(d,true);assert(!planned.length&&!running.length,'no leftovers');tick(1);assert(!planMode,'queue closed');
 assert(!drills.slice(0,10).some(d=>d.steps)&&drills[9].name==='Splash','older drills keep their numbers');
 console.log('Pens passed')
 // What a squad does outside the lessons.
 function squadRules(d){
  openDrill(d,true);const men=d.units;select(men);toggleSquad();const s=wholeSquad();
  // One shot at anybody frees everybody.
  toggleReturnFire();assert(men.every(u=>holding(u,{})),'quiet');men[0].shotAt=clock;assert(men.every(u=>!holding(u,{})),'answers as one');men[0].shotAt=-99;toggleReturnFire();
  // A queued move keeps the squad's shape too.
  togglePlan();order(spot(d,0,-2.5),null,false);runPlan();tick(240);assert(men.every(u=>D(u.p,spot(d,0,-2.5))<4.5)&&wholeSquad(men)===s,'queued');
  // Changing shape on the way: they arrive in the new one, at the same place.
  select(men);setSquad('shape','Wedge');tick(150);order(spot(d,0,3.5),null,false);tick(10);setSquad('shape','Column');tick(200);
  assert(men.every(u=>Math.abs(u.p.x-d.x)<.7&&Math.abs(u.p.z-d.z-3.5)<4)&&s.shape==='Column','reshaped on the way '+men.map(u=>[(u.p.x-d.x).toFixed(1),(u.p.z-d.z).toFixed(1)]));
  // The places drawn for a queued move are where they end up, for a squad, a crowd and two squads.
  const honest=(list,p,what)=>{select(list);togglePlan();order(p,null,false);const at=new Map([...planned[0].spots]);runPlan();tick(240);for(const [u,q] of at)assert(D(u.p,q)<.6,what+' stands where it was drawn '+D(u.p,q).toFixed(1))};
  honest(men,spot(d,0,-3),'squad');setSquad('shape','Wedge');tick(120);
  // Taking one out, a fallen man, and a squad of one.
  select([men[0]]);toggleSquad();assert(!men[0].squadUp&&squadmates(men[1]).length===4,'one out');
  men[1].hp=0;assert(squadmates(men[2]).length===3&&wholeSquad(men.slice(2))===s,'fallen');
  select(men.slice(2,4));toggleSquad();assert(men.every(u=>!u.squadUp||!alive(u)),'nobody is a squad alone');men[1].hp=men[1].max;
  const pair=pen('Two squads');openDrill(pair,true);tick(1);const eight=pair.units;
  honest(eight,spot(pair,0,-2.5),'crowd');select(eight.slice(0,4));toggleSquad();select(eight.slice(4));toggleSquad();honest(eight,spot(pair,0,3),'two squads');
  togglePlan();openDrill(d,true);assert(!planMode,'queueing does not follow into another pen');
  // A tank leads and the men keep clear of it.
  const t=drills[8];openDrill(t,true);const crew=t.units.filter(u=>!u.enemy);select(crew);toggleSquad();
  for(const shape of squadShapes){setSquad('shape',shape);const f=squadFormation(crew,V(t.x,t.z-5),false,wholeSquad()),o=[...f.offsets];
   for(const [u,a] of o)for(const [v,b] of o)assert(u===v||a.distanceTo(b)>(u.tank||v.tank?tkSide(1.92):.88),shape+' overlap')}
  console.log('Squad rules passed')
 }
}
