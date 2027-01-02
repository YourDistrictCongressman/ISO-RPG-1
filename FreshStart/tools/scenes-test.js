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
  assert(mg.hp===hp&&!mg.lost&&mg.selected&&ridge.radio&&/LZ/.test(mg.line?.text),'he joins and says his line right after the scene');return
 }
 if(operation.repaired){
  const tank=units.find(u=>u.tank&&!u.enemy);assert(tank.hp<tank.max,'starts damaged');
  const e=team().find(u=>u.role==='engineer');let took=false,said=false;
  const s=tick(20,()=>{took||=e.wrench.parent===e.bones['hand.R'];said||=/engine repairs/.test(e.line?.text);return tank.hp>=tank.max});assert(tank.hp===tank.max,'not repaired '+tank.hp);
  assert(took&&said,'wrench '+took+' line '+said);tick(.2);assert(e.wrench.parent===e.bones.chest,'wrench back on the bag');console.log('locks repaired in '+s.toFixed(1)+' s:',e.line.text);
  assert(/bridge/.test(e.line.text),'line');return
 }
 tick(1,()=>insert);let low=0,said='';const drive={swing:0,dip:0,back:0,stop:0,shot:0,ran:0};
 if(process.argv[2]==='base'&&!skip){
  const step=insert,mates=team(),tank=units.find(u=>u.staged),shoot=muzzleFlash;
  muzzleFlash=(u,...rest)=>{if(u===tank)drive.shot||=clock;shoot(u,...rest)};
  insert=dt=>{
   const was=tank.bearing,at=mates.map(u=>u.p.clone());step(dt);
   if(tank.pace>.5)drive.swing+=Math.abs(tank.bearing-was);else if(drive.swing)drive.stop||=clock;
   const nod=tank.body.rotation.x+tank.model.rotation.x;if(!drive.shot){drive.dip=Math.max(drive.dip,nod);if(drive.stop)drive.back=Math.min(drive.back,nod)}
   mates.forEach((u,i)=>drive.ran+=D(u.p,at[i]));
   low=Math.max(low,mates.filter(u=>u.prone).length);for(const u of mates)if(u.line&&!said.includes(u.line.text))said+=u.line.text}
 }
 const rounds=[],shoot=fire;if(process.argv[2]==='ranch')fire=(u,t,...rest)=>{rounds.push([u.role,t.hp,t.max]);shoot(u,t,...rest)};
 play();
 if(process.argv[2]==='ranch'){
  // One round, at a man who has already lost enough HP for it to be true.
  assert(skip||rounds.length===1&&rounds[0][0]==='scout'&&rounds[0][1]<=bulletDamage(team().find(u=>u.role==='scout'),false)&&rounds[0][2]===infantryHP('rifle'),'rounds fired '+JSON.stringify(rounds));
  const s=team().find(u=>u.role==='scout');assert(!s.prone&&!s.watch,'back on his feet');tick(2);assert(!units.some(u=>u.calling),'radio man was alerted')}
 else assert(team().filter(u=>u.role==='bazooka').length===1&&clock<15,'AT joins'),assert(skip||low===4&&said.startsWith('Tank! Get down!Enemy armor down!'),low+' drop, lines: '+said),assert(!team().some(u=>u.prone),'everyone back up'),assert(skip||drive.swing>1.2&&drive.dip>.08&&drive.back<-.04&&drive.shot-drive.stop<.8&&drive.ran>20,'drive, lurch, fire '+JSON.stringify(drive)),assert(team().every(u=>!hit(u.p.x,u.p.z,.2)&&!u.path.length&&!u.patrol&&(skip||u.slot||u.role==='bazooka')),'somebody is stuck or not in cover'),assert(skip||hit(6.7,12,0)===undefined||hit(6.7,12,0)===null,'the shell hit nothing')
}
