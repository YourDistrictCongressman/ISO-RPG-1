// Plays the opening of Big Battle Test from deploying the base to a full one, then wins it. --mcv plays the other approach.
function check(){
 let winning=false;const t=operation.test,run=(s,until)=>{for(let i=0;i<s*30&&!ended;i++){update(1/30);if(until?.())return true}if(ended&&!winning)throw Error('Mission ended early: '+operation.result+' (at '+clock.toFixed(0)+' s)');return !until},need=(ok,why)=>{if(!ok)throw Error(why+' (at '+clock.toFixed(0)+' s)')};
 const mcv=process.argv.includes('--mcv'),spot=(type,x,z)=>{for(let i=0;i<400;i++){const r=1.4*Math.sqrt(i),q=t.snap(type,V(x+r*Math.sin(i*2.4),z+r*Math.cos(i*2.4)));if(t.fits(type,q))return q}throw Error('No room for '+type)};
 const log=[];
 // Folding out, no ram of the MCV is pulled apart or pushed through its own end.
 if(mcv){const r=rigCarrier();for(let k=0;k<=50;k++){r.open(k/50);for(const {rod,len} of r.rams){const l=rod.position.z/len;need(l>=1&&l<=2,'A ram of the MCV comes apart at '+k/50+': '+l.toFixed(2))}}scene.remove(r.parts.root)}
 run(1);const base=spot('core',-62,64);if(mcv){t.beginPlacing('core',()=>{});t.turnPlacing()}t.setOut(base);if(mcv){for(let i=0;i<3;i++)t.turnPlacing();operation.press(2,0,0)}
 need(run(90,()=>t.ready('core').length),'The base never went up');log.push('base '+clock.toFixed(0)+' s');
 if(mcv)need(t.ready('core')[0].turn===1&&Math.abs(t.ready('core')[0].u.root.rotation.y-Math.PI/2)<.01,'The MCV did not turn its base');
 need(!team().some(u=>u===t.carrier||t.trucks.includes(u)),'The vehicles still take orders');
 const hands=team().filter(u=>u.role==='engineer');need(hands.length===(mcv?1:5),'Engineers: '+hands.length);
 // The middle of every oil pool is closed to men and vehicles. They go round, and a harvester has room at the edge.
 for(const [x,z] of t.SEEPS){need(hit(x,z)?.kind==='oil','The oil at '+x+','+z+' can be walked on');for(const r of [.29,1.18]){const a=V(x-7,z-5),b=V(x+5,z+7.5);if(hit(a.x,a.z,r)||hit(b.x,b.z,r))continue;const way=[a,...route(a.clone(),b.clone(),r)];need(D(way.at(-1),b)<1,'No way round the oil at '+x+','+z);for(let i=1;i<way.length;i++)for(let k=0;k<=1;k+=.1)need(hit(way[i-1].x+(way[i].x-way[i-1].x)*k,way[i-1].z+(way[i].z-way[i-1].z)*k,.2)?.kind!=='oil','A path crosses the oil at '+x+','+z)}for(let n=0;n<3;n++)need(!hit(x+5.2*Math.sin(n*2.1),z+5.2*Math.cos(n*2.1),1.18),'No room to pump at '+x+','+z)}
 // Everything worth money can be walked to, and pays when a soldier takes it, even with full stores.
 need(t.finds.length===13,'Finds: '+t.finds.length);for(const f of t.finds){const p=V(f.site.x,f.site.z),r=route(V(-62,40),p.clone());need(r.length&&D(r.at(-1),p)<f.site.r-.2,'Nobody can reach the '+f.site.label+' at '+p.x.toFixed(0)+','+p.z.toFixed(0))}
 for(const [x,z] of t.SEEPS)need(blocks.every(b=>b.kind==='brush'||b.kind==='oil'||Math.abs(x-b.x)>b.w/2+2.5||Math.abs(z-b.z)>b.d/2+2.5),'Something stands in the oil at '+x+','+z);
 {const f=t.finds[0],u=team().find(u=>u.role==='rifle'),back=u.p.clone(),was=t.cash();u.p.copy(V(f.site.x,f.site.z+4.5));u.path=[];select([u]);order(V(f.site.x,f.site.z),null,false);need(run(25,()=>f.site.done),'The intel cannot be taken');need(t.cash()>=was+500,'The intel pays nothing');u.p.copy(back);u.path=[]}
 // The nearest well, taken by sending the squad's own engineer to it.
 const w=t.wells[0],e=hands[0];select([e]);order(V(w.x,w.z+4),null,false);need(run(70,()=>w.owner===1),'Nobody captured the well');const was=t.cash();run(10);need(t.cash()>was+22||t.cash()>990,'The well pays nothing');log.push('well '+clock.toFixed(0)+' s');
 for(const type of ['barracks','factory','depot']){
  t.grant(600);
  if(mcv){t.enqueue(type);need(run(60,()=>t.queue[0]?.t===1),type+' never came out of the queue');const o=t.cash();t.enqueue(type);operation.press(2,0,0);need(t.queue.length===1&&t.cash()===o,'Clicking a finished '+type+' ordered another')}
  // The Armor Works faces east and the Oil Depot north, away from the camera.
  if(type!=='barracks'){t.beginPlacing(type,()=>{});t.turnPlacing();operation.press(2,0,0)}
  const q=spot(type,base.x+(type==='factory'?-18:type==='depot'?2:20),base.z+(type==='depot'?-18:-3));t.place(type,q);
  need(hit(q.x,q.z)===undefined?false:true,'You can walk through the '+type);
  need(run(mcv?5:120,()=>t.ready(type).length),'The '+type+' never went up');log.push(type+' '+clock.toFixed(0)+' s')
 }
 {const f=t.ready('factory')[0],d=t.ready('depot')[0];need(f.turn===1&&f.w===12&&f.d===15&&f.u.root.rotation.y>1.5&&t.from(f,0,9).x>f.x+8,'The Armor Works did not turn');need(d.turn===2&&t.dropSpot(d).z<d.z-5,'The Oil Depot did not turn');for(let i=0;i<3;i++)t.turnPlacing();t.beginPlacing('depot',()=>{});t.turnPlacing();t.turnPlacing();operation.press(2,0,0)}
 need(units.every(u=>!u.errand),'An engineer never let go of the work');
 const h=t.harvesters[0];need(h&&alive(h),'No harvester came with the depot');
 need(run(90,()=>h.job==='pump'),'The harvester never reached the oil');need(run(90,()=>h.job==='drop'),'The harvester never came back');run(6);need(h.load<5,'The harvester did not unload');log.push('oil load '+clock.toFixed(0)+' s');
 // It can look after itself.
 const foe=fieldUnit('rifle',h.p.x-6,h.p.z-5,true);foe.holdFire=true;const shotAt=run(25,()=>!alive(foe));need(shotAt,'The harvester does not defend itself');
 // An order takes it off the job, and sending it back to a pool starts it again.
 select([h]);order(V(h.p.x+8,h.p.z+2),null,false);run(6);need(h.job==='held','The harvester ignores an order');order(V(-36,4),null,false);need(run(60,()=>h.job==='pump'),'The harvester does not go back to work');
 t.grant(1000);for(const x of t.TROOPS)if(x[0]!=='medic')t.train('barracks',x);t.grant(1000);t.train('factory',t.ARMOR[0]);const ours=()=>units.filter(u=>!u.hostile).length,n=ours();need(run(60,()=>ours()>=n+6),'Only '+(ours()-n)+' of 6 were trained');
 for(const u of team()){const b=hit(u.p.x,u.p.z,.1);need(!b,(u.kind?.id||u.role)+' is standing in '+JSON.stringify(b)+' '+u.p.x.toFixed(1)+','+u.p.z.toFixed(1)+' path '+u.path.length+' aid '+!!u.aid)};log.push('army '+team().length);
 // A Norther comes with its pilot in the seat, and he can get out.
 t.grant(1000);t.train('factory',t.ARMOR.find(x=>x[0]==='norther'));let m;need(run(40,()=>m=team().find(u=>u.kind?.mech==='norther'))&&m.driver,'No Norther with a pilot');{const f=t.ready('factory')[0];need(D(m.p,t.from(f,0,9))<7,'The Norther did not come out of the turned door')}
 // A Tin Star comes out with nobody in it, and obeys.
 {t.grant(1000);t.train('factory',t.ARMOR.find(x=>x[0]==='tinstar'));let s;need(run(40,()=>s=team().find(u=>u.kind?.mech==='tinstar'))&&!s.driver&&!s.dummy,'No Tin Star');run(3);select([s]);const was=s.p.clone();order(V(s.p.x-6,s.p.z+6),null,false);run(4);need(D(s.p,was)>3,'The Tin Star does not walk')}
 run(3);select([m]);order(V(m.p.x+6,m.p.z+6),null,false);const from=m.p.clone();run(4);need(D(m.p,from)>3,'The Norther does not walk');m.path=[];const crew=m.driver;run(1);conceptTanks.climbOut(m);need(run(15,()=>units.includes(crew))&&m.dummy,'The pilot cannot climb out');select([crew]);conceptTanks.board(crew,m);need(run(25,()=>!m.dummy),'The pilot cannot climb back in');
 // A wreck on the doorstep of the Armor Works does not stop the next one, and nor does one on a soldier's spot.
 {const door=t.ready('factory')[0],{p}=m;p.copy(t.from(door,0,9.1));for(let i=0;i<9;i++){const q=V(p.x+(i%3-1)*2.2,p.z+Math.floor(i/3)*2.2);if(!hit(q.x,q.z))blocks.push({x:q.x,z:q.z,w:2.1,d:2.1,h:2})}
 cells.clear();for(const [k,l] of cellGrid(blocks))cells.set(k,l);const before=units.length;t.grant(1000);t.train('factory',t.ARMOR.find(x=>x[0]==='norther'));need(run(40,()=>units.length>before),'The next Norther never came out');const s=fieldUnit('rifle',p.x,p.z,false,0);need(!hit(s.p.x,s.p.z),'A soldier appeared inside the wreck')}
 // Ten deep, and the MCV makes a building and a defense at the same time, half again as fast. What is finished waits while its line goes on.
 {const b=t.ready('barracks')[0];for(let i=0;i<12;i++){t.grant(100);t.train('barracks',t.TROOPS[0])}need(b.queue.length===10,'The Barracks holds '+b.queue.length);b.queue.length=0;b.made=0}
 if(mcv){for(const type of ['depot','sentry'])for(let i=0;i<12;i++){t.grant(1000);t.enqueue(type)}need(t.queue.length===20,'The MCV holds '+t.queue.length);
  const at=clock,first=type=>t.queue.find(q=>q.type===type);need(run(40,()=>first('sentry').t===1),'No sentry');need(first('depot').t>.2,'The depot waited for the sentry');need(run(40,()=>first('depot').t===1)&&Math.abs(clock-at-t.PLANS.depot.time/1.5)<.5,'The depot took '+(clock-at).toFixed(1)+' s');
  need(t.queue.filter(q=>q.type==='sentry')[1].t>0,'The line stopped at the finished sentry');t.queue.length=0}
 // Defenses fire by themselves.
 for(const [type,role] of [['sentry','rifle'],['nest','rifle'],['turret','tank']]){
  t.grant(600);if(mcv){t.enqueue(type);need(run(40,()=>t.queue[0]?.t===1),type+' never came out of the queue')}
  const q=spot(type,base.x+4,base.z+(type==='sentry'?15:type==='nest'?22:30));t.place(type,q);need(run(80,()=>t.ready(type).length),'The '+type+' never went up');
  const others=team().map(u=>[u,u.holdFire]);for(const [u] of others)u.holdFire=true;const d=t.ready(type)[0],foe=fieldUnit(role,q.x+4,q.z+9,true,0);foe.holdFire=true;
  if(type==='nest'){const was=foe.hp;run(6);need(foe.hp===was,'An empty Gun Nest fires');const man=team().find(u=>u.role==='rifle'&&!u.stationJob);man.p.copy(V(q.x+7,q.z));man.path=[];need(sendAboard(d.u,[man]),'Nobody is sent to the gun');need(run(20,()=>d.u.crew.length&&!units.includes(man)),'Nobody mans the gun')}
  need(run(40,()=>!alive(foe)),'The '+type+' does not stop a '+role);
  if(type==='nest'){const n=units.length;climbDown(d.u);need(run(8,()=>units.length>n&&!d.u.crew.length),'The gunner cannot climb out')}
 for(const [u,h] of others)u.holdFire=h
 }
 // Lines: sandbags can be climbed, walls stop everyone, and a ring of them does not keep SSF out for good.
 {
  const clear=(x,z,n)=>{for(let i=0;i<900;i++){const r=1.5*Math.sqrt(i),q={x:Math.round((x+r*Math.sin(i*2.4))/3)*3,z:Math.round((z+r*Math.cos(i*2.4))/3)*3};const list=[];for(let k=0;k<n;k++)for(const s of [0,n])list.push({x:q.x+(k+.5)*3,z:q.z+s*3,along:true},{x:q.x+s*3,z:q.z+(k+.5)*3,along:false});if(list.every(t.pieceFits))return {...q,list}}throw Error('No room for a ring')};
  const man=team().find(u=>u.role==='rifle'&&!u.stationJob),laid=(type,list)=>{t.grant(900);for(const b of t.mine())b.u.hp=b.u.max;const n=t.barriers.length,o=t.cash();t.lay(type,list);need(t.cash()<o,'The '+type+' is free');need(run(mcv?1:150,()=>!t.jobs.length&&t.barriers.length>n),'The '+type+' never went up: '+t.jobs.length+' left'+(ended?', mission over: '+operation.result:''))};
  ridge.hero.hp=ridge.hero.max=9999;const ring=clear(base.x+6,base.z+10,3),mid=V(ring.x+4.5,ring.z+4.5),out=V(ring.x+4.5,ring.z-3);
  laid('sand',ring.list);need(t.barriers.filter(b=>b.kind==='sand').length>=12,'Sandbags are missing');
  man.p.copy(out);man.path=[];select([man]);order(mid,null,false);need(run(25,()=>D(man.p,mid)<1.5),'A soldier cannot climb the sandbags');order(out,null,false);run(12);
  for(const b of t.barriers)if(!b.destroyed)setBroken(b,true);
  const ring2=clear(base.x+6,base.z+10,3),mid2=V(ring2.x+4.5,ring2.z+4.5);t.grant(600);if(mcv){t.enqueue('sentry');run(40,()=>t.queue[0]?.t===1)}const core2=t.ready('sentry').length;t.place('sentry',mid2);need(run(80,()=>t.ready('sentry').length>core2),'No sentry in the ring');{const near=units.filter(u=>u.enemy&&alive(u)&&D(u.p,mid2)<12);for(const u of near)damage(u,9999,V(0,0))}laid('wall',ring2.list);need(ring2.list.every(p=>hit(p.x,p.z)),'The wall has holes');
  man.p.copy(V(ring2.x+4.5,ring2.z-3));man.path=[];order(mid2,null,false);run(12);need(D(man.p,mid2)>2,'A soldier walked through the wall');
  log.push('lines '+clock.toFixed(0)+' s');
  const f0=t.barriers.length,g=clear(base.x-10,base.z+14,2);laid('fence',g.list);need(t.barriers.length>=f0+8&&t.barriers.at(-1).wire,'No fence')
  // Shut out of the walled ring with nobody to shoot at, a raider pulls a piece down.
  const own=team().map(u=>[u,u.p.clone(),u.holdFire]);for(const [u] of own){u.p.copy(V(-90,90));u.path=[];u.holdFire=true}
  const foe=fieldUnit('rifle',ring2.x+4.5,ring2.z-4,true,0);foe.raid=99;foe.hp=foe.max=9999;t.raiders.push(foe);const goal=t.ready('sentry').at(-1);t.goals.set(99,{p:goal.u.p,r:6.5});const away=units.filter(u=>!u.enemy&&u!==goal.u&&u.dummy);for(const u of away)units.splice(units.indexOf(u),1);const broken=()=>t.barriers.some(b=>b.kind==='wall'&&b.destroyed)||goal.u.hp<goal.u.max;need(run(90,broken),'A raider never breaks through: '+JSON.stringify([foe.shut,foe.p,!!foe.aware,foe.aware&&foe.aware.kind?.id,foe.path.length,!!foe.patrol,foe.breach?.integrity,ring2.x,ring2.z,goal.u.p]));log.push('breach '+clock.toFixed(0)+' s');damage(foe,99999,V(0,0));units.push(...away);for(const [u,p,h] of own){u.p.copy(p);u.holdFire=h}
 }
 // A well of your own takes defenses but no other buildings, and only while you hold it.
 {const far=t.wells.find(w=>w.x===0),near=(ty)=>{for(let i=0;i<600;i++){const r=.7*Math.sqrt(i),q=t.snap(ty,V(far.x+r*Math.sin(i*2.4),far.z+r*Math.cos(i*2.4)));if(t.fits(ty,q))return q}},had=far.owner;far.owner=1;need(near('sentry')&&!near('barracks'),'Building at a well');far.owner=0;need(!near('sentry'),'Building at a well nobody holds');far.owner=had}
 // A raid reaches the base, buildings take damage and can be lost without ending the mission.
 // A helicopter flies to the base over the walls, does harm there, and comes down in flames.
 if(process.argv.includes('--war')){const u=t.gunship(66,-34),sum=()=>t.mine().reduce((n,b)=>n+b.u.hp,0)+team().reduce((n,v)=>n+v.hp,0);need(run(60,()=>!alive(u)||D(u.p,V(66,-34))>30)&&D(u.p,V(66,-34))>30,'The helicopter stays home');const b0=sum(),far=D(u.p,V(66,-34)),at=clock;need(run(60,()=>!alive(u)||sum()<b0),'The helicopter does no harm');run(90,()=>!alive(u));const own=!alive(u),took=clock-at;if(!own)damage(u,9999,V(0,0));run(3);need(u.wreckState?.down&&u.model.position.y<1,'It hangs in the air');log.push('helicopter '+far.toFixed(0)+' m, '+(own?'shot down after '+took.toFixed(0)+' s':'still flying after 90 s'))}
 // A carrier brings the last men of a raid and lets them out when it gets there.
 if(process.argv.includes('--war')){const u=fieldUnit('carrier',66,-34,true,0);u.raid=98;u.cargo=['rifle','gunner'];t.raiders.push(u);const n=t.raiders.length;need(run(90,()=>!alive(u)||!u.cargo.length),'The carrier keeps its men');need(t.raiders.length>=n+2||!alive(u),'Nobody got out');log.push('carrier '+(alive(u)?'unloaded':'lost')+' after driving '+D(u.p,V(66,-34)).toFixed(0)+' m')}
 // Nobody commands the army here, so the Commander and the base itself are made to last. This checks that the raids come and do harm.
 if(process.argv.includes('--war')){const safe=[ridge.hero,t.ready('core')[0].u].map(u=>[u,u.hp,u.max]);for(const [u] of safe)u.hp=u.max=99999;const b0=t.mine().reduce((n,b)=>n+b.u.hp,0);run(240);need(t.mine().reduce((n,b)=>n+b.u.hp,0)<b0,'The raids leave the buildings alone');log.push('after 4 minutes: '+team().length+' alive, '+units.filter(u=>u.enemy&&!u.actor&&alive(u)).length+' SSF, building health '+Math.round(t.mine().reduce((n,b)=>n+b.u.hp,0))+' of '+b0+' in '+t.mine().length+' buildings'+', oil '+Math.round(t.cash()));for(const [u,hp,max] of safe){u.hp=hp;u.max=max}}
 // Driving it by hand waits for a Mech Yard. The yard repairs a damaged mech and a tank one after the other, trains a pilot, and its loss ends the driving.
 {
  // Raiders are taken out first, so nobody shoots at what is being repaired.
  const quiet=()=>{for(const u of units)if(u.enemy&&!u.actor&&alive(u))damage(u,99999,V(0,0))},m=operation.make('norther',base.x+8,base.z-12,false);quiet();if(!mcv&&!team().some(u=>u.role==='engineer'))operation.make('engineer',base.x+6,base.z-10,false);
  select([m]);conceptTanks.takeOver('twin');need(!conceptTanks.grip,'Driven by hand without a Mech Yard');
  t.grant(1000);if(mcv){t.enqueue('yard');need(run(60,()=>t.queue[0]?.t===1),'The Mech Yard never came out of the queue')}
  const q=spot('yard',base.x+2,base.z-34);t.place('yard',q);need(run(mcv?5:120,()=>t.ready('yard').length),'The Mech Yard never went up');
  const y=t.ready('yard')[0],bay=t.bay(y),tank=team().find(u=>u.tank&&!u.kind)||operation.make('tank',base.x+14,base.z-12,false);need(!hit(bay.x,bay.z,girth(tank))&&hit(y.x+4,y.z),'The bay is not open');need(!t.fits('sentry',t.snap('sentry',bay)),'A gun fits into the bay');
  quiet();for(const [u,dx] of [[m,-4],[tank,3]]){u.p.copy(V(bay.x+dx,y.z+14));u.path=[];u.hp=u.max*.4}
  select([m,tank]);order(bay,null,false);need(y.line.length===2,'Nobody is sent to the yard');const first=y.line[0],second=y.line[1];
  need(run(40,()=>first.hp>first.max*.6)&&D(first.p,bay)<2.6&&D(second.p,bay)>3,'The first is not repaired in the bay');need(run(70,()=>first.hp===first.max&&second.hp===second.max),'Not both repaired: '+[m.hp,tank.hp,D(m.p,bay),D(tank.p,bay)].map(n=>n.toFixed(1)));need(run(20,()=>D(first.p,bay)>6&&D(second.p,bay)>6),'The bay is not cleared');
  const n=team().filter(u=>u.role==='pilot').length;t.train('yard',t.PILOTS[0]);need(run(20,()=>team().filter(u=>u.role==='pilot').length>n),'No Mech Pilot');
  select([m]);conceptTanks.takeOver('twin');need(conceptTanks.grip?.u===m,'Cannot be driven by hand with a Mech Yard');run(1);damage(y.u,9999,V(0,0));run(1);conceptTanks.steer();need(!conceptTanks.grip,'Still driven by hand without its yard');log.push('yard '+clock.toFixed(0)+' s')
 }
 // An engineer who has been fenced in still gets out to build, and the fence stays shut.
 if(!mcv){
  const u=operation.make('engineer',base.x-14,base.z+20,false),c=V(Math.round(u.p.x/3)*3,Math.round(u.p.z/3)*3);for(let i=0;i<300;i++){const q=V(c.x+3*Math.round(.5*Math.sqrt(i)*Math.sin(i*2.4)),c.z+3*Math.round(.5*Math.sqrt(i)*Math.cos(i*2.4)));const l=[];for(const k of [1.5,4.5])l.push({x:q.x+k,z:q.z,along:true},{x:q.x+k,z:q.z+6,along:true},{x:q.x,z:q.z+k,along:false},{x:q.x+6,z:q.z+k,along:false});if(l.every(t.pieceFits)&&!hit(q.x+3,q.z+3)){for(const p of l)t.putBarrier('fence',p);u.p.copy(V(q.x+3,q.z+3));break}}
  const in0=u.p.clone(),n=t.barriers.filter(b=>b.destroyed).length;u.path=[];for(const v of team())if(v!==u&&v.role==='engineer'){v.holdBack=true;v.manualUntil=clock+99}
  need(D(route(u.p,V(base.x,base.z+12)).at(-1),in0)<5,'The fence does not hold him');t.grant(300);const q=spot('sentry',base.x+6,base.z+18);t.place('sentry',q);
  need(run(60,()=>D(u.p,in0)>6),'A fenced-in engineer never gets out');need(t.barriers.filter(b=>b.destroyed).length===n,'He broke the fence');for(const v of team())if(v!==u&&v.role==='engineer'){v.holdBack=false;v.manualUntil=0}log.push('fenced in '+clock.toFixed(0)+' s')
 }
 // A radio operator walks to where he can see the target and calls two jets. They hit it, cost money and need a pause.
 {
  for(const u of units)if(u.enemy&&!u.actor&&alive(u))damage(u,99999,V(0,0));
  t.grant(1000);if(mcv){t.enqueue('radar');need(run(60,()=>t.queue[0]?.t===1),'The Radar Station never came out of the queue')}
  const q=spot('radar',base.x+2,base.z-34);t.place('radar',q);need(run(mcv?5:120,()=>t.ready('radar').length),'The Radar Station never went up');{const r=t.ready('radar')[0].u;r.hp=r.max=99999}
  t.grant(1000);t.train('radar',t.SIGNALS[0]);let u;need(run(20,()=>u=team().find(u=>u.role==='radio')),'No radio operator');u.hp=u.max=9999;
  const far=V(-20,-5),tank=fieldUnit('tank',far.x,far.z,true,0);tank.dummy=true;u.p.copy(V(-52,26));u.path=[];select([u]);t.grant(1000);const was=t.cash();t.strike(far,tank);
  const quiet=()=>{for(const v of units)if(v.enemy&&!v.actor&&v!==tank&&alive(v))damage(v,99999,V(0,0))};
  need(run(60,()=>{quiet();return t.strikes.length})&&D(u.p,tank.p)<visionRange(u)+5,'No jets were called');const paid=was-t.cash();need(paid>150,'The airstrike is free: '+paid);need(D(u.p,tank.p)>12,'The operator walked right up to it');
  const hp=tank.hp;need(run(8,()=>!alive(tank)),'Eight bombs leave a tank standing: '+hp+' to '+tank.hp);run(5);need(!u.stationJob&&u.carbine.visible&&t.strikes[0].gone,'The call or the jets never end');
  t.strike(far,null);need(!u.air,'No pause between airstrikes');run(60);
  // Walking off ends the call, and nobody pays for it.
  quiet();run(3);t.grant(1000);t.strike(u.p.clone().add(V(3,0)),null);need(run(8,()=>u.stationJob),'He does not call: '+JSON.stringify([u.hp,u.fleeing,!!u.air,u.path.length,!!u.reload,t.ready('radar').map(b=>b.rest-clock),t.cash()]));order(u.p.clone().add(V(-5,0)),null,false);run(9);need(t.strikes.length===1&&!u.air,'A new order does not end the call');
  const core=t.enemyCore.u,at=core.hp;u.p.copy(V(core.p.x-14,core.p.z+4));u.path=[];u.hp=u.max=9999;t.grant(1000);t.strike(core.p,core);need(run(20,()=>{quiet();return t.strikes.length>1}),'No strike on the command post');run(6);need(core.hp<at-500&&core.hp>0,'The command post: '+at+' to '+core.hp);log.push('airstrike '+clock.toFixed(0)+' s, command post '+at+' to '+Math.round(core.hp))
 }
 if(ended)throw Error('Mission ended early: '+operation.result);
 for(const b of t.mine('depot'))damage(b.u,9999,V(0,0));run(2);need(!ended&&!t.ready('depot').length,'A lost depot');
 const core=t.enemyCore.u,tank=team().find(u=>u.tank&&!u.kind);for(const u of units)if(u.enemy&&!u.actor)u.hp=0,u.settled=true;tank.p.copy(V(66,-50));tank.path=[];select([tank]);order(core.p,core,false);const hp=core.hp;run(30);need(core.hp<hp-200,'A tank cannot hurt the command post');
 winning=true;damage(core,9999,tank.p);run(2);need(ended&&operation.result==='SSF command destroyed','No win');
 console.log((mcv?'mcv: ':'trucks: ')+log.join(', '))
}
