function check(){
 let count=0,fail=0;
 function walk(u,b){
  const a=u.p,r=u.tank?tk(1.18):.29;
  if(hit(b.x,b.z,r)||D(a,b)<1)return;
  // Nobody walks into a hangar whose doors are shut.
  const H=houseAt(b);if(H&&H.doors.every(o=>o.roll))return;
  const path=route(a,b.clone(),r);
  const v={...u,p:a.clone(),root:new T.Group(),path};
  count++;
  let idle=0;
  for(let i=0;i<4000&&path.length&&idle<100;i++){
   if(v.climb){v.p.copy(v.climb.end);path.shift();v.climb=null}
   else idle=advance(v,0,1/30)?0:idle+1
  }
  if(path.length||D(v.p,b)>.1){
   const xy=p=>[p.x,p.z].map(n=>n.toFixed(2)).join(',');
   if(++fail<=8)console.error(fieldId,u.role||'rifle',xy(a),'to',xy(b),'stopped',xy(v.p),idle>=100?'stuck':'partial')
  }
 }
 // Cross the channel in its playable state after the pump objective.
 if(fieldId==='locks')hit(0,0,.29).destroyed=true;
 const player=team()[0];
 for(const u of units){
  if(u.dummy||u.actor)continue;
  const r=u.tank?tk(1.18):.29;
  for(let i=0;i<6;i++){
   const angle=i*Math.PI/3+.19;
   const b=groundV(u.p.x+6*Math.cos(angle),u.p.z+6*Math.sin(angle));
   if(ambush||harbor?!insideMap(b.x,b.z,r):Math.abs(b.x)>fieldLimit||b.z>fieldSouth||b.z<-(creek?70:fieldLimit))continue;
   walk(u,b)
  }
  if(u.enemy&&!u.tank)walk(player,u.p)
 }
 if(fieldId==='radar'){
  // The squad can push the Engineer just inside the planner's clearance margin.
  walk({...player,p:V(8.813,23.073)},V(14,-.32))
 }
 if(creek){
  // Include the maximum wash width, scattered bank flecks and a metre of dry ground.
  for(const lot of lots)for(let z=lot.z;z<=lot.lane+2;z+=.075){
   if(creekCenter(z)+3.16+1>lot.x-4)throw Error('Creek overlaps lot at '+lot.x+','+z)
  }
  for(let z=3;z<=12;z++)for(let x=-17;x<=-6;x++)walk(player,V(x,z));
  for(const p of checkpoints)walk(player,p)
 }
 console.log(fieldId,count,'routes,',fail,'failed');
 if(!count||fail)process.exitCode=1
}
