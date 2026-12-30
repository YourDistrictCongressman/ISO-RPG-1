// node tools/sim.cjs <ambush|ranch|base|locks> 43 --scenes [--skip]   Plays each unit's introduction.
function check(){
 const assert=(ok,label)=>{if(!ok)throw Error(label)},skip=process.argv.includes('--skip');
 const tick=(s,stop=()=>false)=>{let n=0;while(n<s*30&&!ended&&!stop()){update(1/30);n++}return n/30};
 const play=()=>{
  assert(insert,'scene did not start');
  const home=[focus.x,focus.z,zoom],hp=team().map(u=>u.hp),mission=units.filter(u=>u.enemy&&!u.staged&&alive(u)).length;
  let long=0;if(skip){tick(.5);insert(Infinity)}else long=tick(20,()=>!insert);
  assert(!insert,'scene never ended');
  const cast=units.filter(u=>u.staged);
  assert(cast.length&&cast.every(u=>!alive(u)),'someone in the scene is still standing');
  assert(Math.hypot(focus.x-home[0],focus.z-home[1])<.01&&Math.abs(zoom-home[2])<.01,'view not handed back');
  assert(team().every((u,i)=>i>=hp.length||u.hp===hp[i]),'the scene hurt the squad');
  assert(units.filter(u=>u.enemy&&!u.staged&&alive(u)).length===mission,'the scene touched the mission');
  assert([...cast,...team()].every(u=>!u.actor),'someone is still acting');
  console.log(process.argv[2],'scene '+long.toFixed(1)+' s, downed at',cast.map(u=>u.p.x.toFixed(1)+','+u.p.z.toFixed(1)).join(' '))
 };
 if(ambush){
  tick(20,()=>phase);assert(phase,'opening');
  tick(.3);assert(ridge.cigarCue>clock,'cigar cue');useCigar();tick(.1);assert(!ridge.cigarCue,'cue ends when used');
  const mg=ridge.sentry,hp=mg.hp,h=ridge.hero;
  h.p.copy(V(0,-5));h.path=[V(0,-12)];tick(1,()=>insert);
  assert(!h.path.length,'move order not stopped');play();
  assert(mg.hp===hp&&mg.lost&&!mg.root.visible,'gunner still waits to be found');
  h.p.copy(V(0,-26));tick(.2);assert(!insert&&!mg.lost&&mg.line,'his usual line');return
 }
 if(operation.repaired){
  const tank=units.find(u=>u.tank&&!u.enemy);assert(tank.hp<tank.max,'starts damaged');
  const s=tick(20,()=>tank.hp>=tank.max);assert(tank.hp===tank.max,'not repaired '+tank.hp);
  const e=team().find(u=>u.role==='engineer');console.log('locks repaired in '+s.toFixed(1)+' s:',e.line.text);
  assert(/bridge/.test(e.line.text),'line');return
 }
 tick(1,()=>insert);play();
 if(process.argv[2]==='ranch'){const s=team().find(u=>u.role==='scout');assert(!s.prone&&!s.watch,'back on his feet');tick(2);assert(!units.some(u=>u.calling),'radio man was alerted')}
 else assert(team().filter(u=>u.role==='bazooka').length===1&&clock<15,'AT joins')
}
