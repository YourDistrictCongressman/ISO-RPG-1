function check(){
 const assert=(ok,why)=>{if(!ok)throw Error(why)};
 const u=units[0];
 u.p.set(0,0,0);u.root.rotation.y=0;
 const boot=step=>{
  u.step=step;u.mode='stride';u.changed=-1;
  sample(u,true,b=>b);return u.bones['foot.R'].getWorldPosition(new T.Vector3())
 };
 const start=boot(0);
 assert(start.distanceTo(boot(.99999))<.002,'stride hitch');
 for(let frame=1;frame<=9;frame++){
  const p=boot(frame/30);
  assert(Math.abs(p.z+1.88*frame/30-start.z)<.016,'foot slip')
 }
 if(!kids){
  u.gait=1;u.pace=u.lastPace=3.55;strideLength(u,u.pace);
  for(let i=0;i<24;i++){
   u.step=i/24;pose(u,null,true,1/30);
   const spread=part=>worldPos(u.bones[part+'.L']).x-worldPos(u.bones[part+'.R']).x;
   assert(spread('shin')>.17&&spread('shin')<.26,'knee alignment '+i);
   assert(spread('foot')>.14&&spread('foot')<.22,'boot clearance '+i)
  }
 }
 u.p.copy(V(-15.2,17.03));
 const goal=V(-9.16,4.13);
 u.path=route(u.p,goal);
 assert(D(u.path.at(-1),goal)<.001,'off-grid goal');
 const count=u.path.length;let ran=false;
 for(let i=0;i<500&&u.path.length;i++){
  const before=u.p.clone(),travel=advance(u,0,1/60);
  assert(travel<=3.55/60+.0001,'waypoint snap');
  assert(!ran||travel>0,'unexpected stop');ran ||= travel>0;
  assert(clear(before,u.p,.28),'cut corner')
 }
 assert(D(u.p,goal)<.001,'arrival');
 console.log('Stride loop, foot contact and continuous route passed',count)
}