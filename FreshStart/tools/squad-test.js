// Group cover orders, drawn lines, Hold Fire and Auto Overwatch.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)},tick=n=>{while(n--)update(1/30)};
 phase=1;rally.set(500,0,500);
 const men=units.filter(u=>!u.enemy&&!u.dummy&&!u.tank).slice(0,4),foe=units.find(u=>u.enemy&&!u.tank);
 for(const u of units){u.absorbed=u.actor=null;u.lost=!men.includes(u);
  // Losing the Behemoth ends Twin Falls, so ours waits up the road, whole and out of the fight.
  if(u.tank&&!u.enemy){u.lost=false;u.holdFire=true;u.hp=u.max;u.p.z-=8}}
 const reset=home=>{running=[];for(const [i,u] of men.entries()){takeControl(u);u.path=[];u.slot=u.focus=null;u.watch=u.prone=u.passive=false;u.hp=u.max||100;u.p.copy(groundV(home.x+i,home.z))}select(men)};
 const home=men[0].p.clone();
 // With the Twin Falls bridge up, nobody can reach cover on the far bank.
 if(fieldId==='locks')hit(0,0,.29).destroyed=true;
 // Each face of every piece of cover: nobody may be sent to the other side of it.
 let sent=0,wrong=0,faces=0;
 for(const b of blocks)for(const n of [V(1,0),V(-1,0),V(0,1),V(0,-1)]){
  if(b.destroyed||!slots.some(s=>s.b===b&&s.normal.dot(n)>.99))continue;
  const p=groundV(b.x+n.x*(b.w/2+.36),b.z+n.z*(b.d/2+.36));if(hit(p.x,p.z,.3)||outOfPlay(p)>-6)continue;
  reset(home);
  // A narrow end may give way to the long side beside it, so judge from the side the order chose.
  const plan=coverPlan(p,men),at=plan.anchor||p;order(p,null,false);faces++;
  // A tree hides one man. The rest may not stand in a file behind him.
  const k=plan.find(s=>s?.normal)?.normal.x?'z':'x';
  if(plan.length&&plan.every(Boolean))assert(plan.some(s=>Math.abs(s.p[k]-plan[0].p[k])>.3),'one file behind '+[b.x,b.z]);
  for(const u of men){
   const q=u.slot?.p||u.path.at(-1);if(!q)continue;
   sent++;
   if(!clear(at,q,.01)){wrong++;if(process.argv.includes('--list'))console.log(JSON.stringify({b:[b.x,b.z,b.w,b.d,b.h],n:[n.x,n.z],at:[at.x,at.z],q:[q.x,q.z],slot:!!u.slot}))}
  }
 }
 console.log(faces+' faces, '+sent+' places, '+wrong+' across the wall');
 // A few places are walled in by other scenery, and the walk ends at the nearest open ground.
 assert(faces>10&&wrong<=sent*.01,'other side of cover');
 // A line on open ground: everyone on it, evenly spaced. A short one makes ranks behind it.
 let a;for(let i=0;i<4000&&!a;i++){const q=groundV(home.x+20*Math.sin(i)*(i/4000),home.z+20*Math.cos(i*1.7)*(i/4000));if(outOfPlay(q)<-8&&!(operation?.tasks?.()||[]).some(t=>D(q,t)<t.r+3)&&[0,1,2,3,4,5,6].every(x=>[-3,-1.5,0,1.5,3].every(z=>!hit(q.x+x,q.z+z,.5))))a=q}
 assert(a,'open ground');
 reset(V(a.x+3,a.z+3));
 const b=groundV(a.x+6,a.z),line=(from,to)=>Object.assign(from.clone().lerp(to,.5),{line:{from,to}});
 order(line(a,b),null,false);tick(150);
 const xs=men.map(u=>u.p.x).sort((p,q)=>p-q);
 assert(men.every(u=>Math.abs(u.p.z-a.z)<.5)&&xs.slice(1).every((x,i)=>Math.abs(x-xs[i]-2)<.5),'even line '+xs);
 const spots=[...lineUp(men,{from:a,to:groundV(a.x+1.4,a.z)}).values()];
 assert(new Set(spots.map(p=>p.z.toFixed(1))).size===2,'two ranks');
 // A squad in a mission: picked, moved and shaped as one, and gone when one man is left.
 reset(V(a.x,a.z+5));toggleSquad();const tied=wholeSquad(men);assert(tied&&withSquad([men[2]]).length===4,'one brings all');
 setSquad('shape','Line');order(groundV(a.x+2,a.z-1),null,false);tick(240);
 const flank=men.filter(u=>!rearRank(u)&&u.role!=='commander').map(u=>u.p.z);assert(men.every(u=>!u.path.length)&&Math.max(...flank)-Math.min(...flank)<.7,'in line '+flank);
 const hp=men.map(u=>u.hp);for(const u of men.slice(1))u.hp=0;refresh();assert(!men[0].squadUp,'nobody is a squad alone');
 men.forEach((u,i)=>{u.hp=hp[i];u.squadUp=null});squadSetup.shape='Wedge';
 console.log('squad '+tied.n+' passed');
 if(!foe)return console.log('Squad orders passed (no enemy here for the stances)');
 // Stances. The enemy stands in the open and never fires.
 foe.lost=false;foe.actor=null;foe.hp=foe.max=1e4;foe.holdFire=foe.watch=foe.post=true;clearFog=true;
 // Some maps walk their enemies about, so he is put back before every step.
 const [u]=men,post=groundV(a.x+6,a.z),face=n=>{while(n--){foe.p.copy(post);tick(1)}};for(const v of men)v.holdFire=v!==u;
 reset(a);select([u]);u.p.copy(a);face(60);assert(foe.hp<1e4,'fires by default');
 toggleReturnFire();face(30);const quiet=foe.hp;face(150);assert(u.passive&&foe.hp===quiet,'holds fire');
 u.shotAt=clock;face(90);assert(foe.hp<quiet,'returns fire');
 face(240);const calm=foe.hp;face(90);assert(foe.hp===calm,'quiet again');
 order(foe.p,foe,false);face(90);assert(foe.hp<calm,'attack order still works');
 toggleReturnFire();assert(!u.passive,'released');
 // Auto Overwatch: off unless asked for, on once he has stood still, off while he walks.
 foe.lost=true;reset(a);u.p.copy(a);tick(90);assert(!onWatch(u),'off by default');
 autoWatch=true;tick(60);assert(onWatch(u)&&!u.watch&&u.kneel===1,'on watch');
 order(b,null,false);tick(5);assert(!onWatch(u),'walking');
 // The button is for the selection only and beats the setting, both ways. Everyone else follows the setting.
 const other=men[1];select([u]);toggleAutoWatch();assert(!autoOn(u)&&autoOn(other)&&autoWatch,'one soldier off');
 autoWatch=false;assert(!autoOn(other),'the rest follow the setting');toggleAutoWatch();assert(autoOn(u)&&!autoOn(other)&&!autoWatch,'one soldier on');
 u.path=[];tick(60);assert(onWatch(u)&&!onWatch(other),'only he goes on watch');
 select([u,other]);toggleAutoWatch();assert(autoOn(u)&&autoOn(other),'a mixed group all switch on');toggleAutoWatch();assert(!autoOn(u)&&!autoOn(other),'then off');
 console.log('Squad orders passed')
}
