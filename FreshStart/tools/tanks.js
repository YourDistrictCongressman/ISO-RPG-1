// The Tank Test map: every tank drives and hurts something, and every manned one can be entered and left.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)},run=(s,f)=>{for(let i=0;i<s*30;i++){update(1/30);if(f?.())return true}return false};
 const all=units.filter(u=>u.kind),manned=all.filter(u=>u.kind.enter);
 assert(all.length===45&&manned.length===15,'Tanks '+all.length+' '+manned.length);
 run(.3);
 const lane=V(0,8),foe=()=>units.find(u=>u.rangeBlue&&u.tank&&alive(u));
 for(const u of all){
  const name=u.kind.id+' '+u.kind.name;let e;
  if(u.dummy){
   e=units.find(v=>v.role==='engineer'&&alive(v));assert(e,'No Engineer for '+name);
   select([e]);e.p.copy(groundV(u.p.x+3.2,u.p.z+3.4));
   conceptTanks.board(e,u);assert(run(14,()=>!u.dummy),name+': nobody got in');
   assert(!units.includes(e)&&u.driver===e&&u.selected,name+': driver')
  }else select([u]);
  run(.1);assert(!u.block,name+': still parked');
  // Drive to open ground.
  const from=u.p.clone();u.path=route(u.p,V(0,5),girth(u));assert(u.path.length,name+': no way out');
  const spun=u.tracks[0].distance;let t=0;assert(run(40,()=>(t+=1/30,!u.path.length)),name+': stuck at '+u.p.toArray().map(n=>n.toFixed(1)));
  assert(D(u.p,V(0,5))<1.5,name+': stopped '+D(u.p,V(0,5)));if(u.kind.id!=='A')assert(u.tracks[0].distance!==spun,name+': tracks still');
  // Shoot a tank and a soldier from within reach.
  for(const heavy of [true,false]){
   const v=units.find(v=>v.rangeBlue&&!!v.tank===heavy&&alive(v)&&v.p.z<0&&Math.abs(v.p.x)<40);v.hp=v.max=1e4;
   const gap=Math.min(unitRange(u)-1.5,12);u.p.copy(groundV(v.p.x+gap*.6,v.p.z+gap*.8));u.path=[];u.focus=v;u.cd=0;
   const hurt=run(16,()=>v.hp<1e4);if(u.kind.gun!=='stink')assert(hurt,name+': no hit on '+(heavy?'tank':'man'));u.focus=null;v.hp=v.max=heavy?350:100
  }
  assert(u.hp===u.max,name+': hurt itself');
  u.p.copy(from);u.path=[];
  if(e){conceptTanks.climbOut(u);assert(run(6,()=>units.includes(e)),name+': stayed in');assert(u.dummy&&!u.driver&&!e.seat&&Math.abs(e.p.y)<.01&&!hit(e.p.x,e.p.z,.28),name+': bad exit')}
  select([]);run(.2)
 }
 // Targets come back.
 const v=conceptTanks.targets[0];damage(v,999,V(0,0));assert(v.hp<=0,'Target lives');run(9);assert(conceptTanks.targets[0]!==v&&alive(conceptTanks.targets[0]),'Target stayed down');
 assert(!ended,'Mission ended');
 console.log('Tank Test: '+all.length+' tanks drive and shoot, '+manned.length+' can be entered and left')
}
