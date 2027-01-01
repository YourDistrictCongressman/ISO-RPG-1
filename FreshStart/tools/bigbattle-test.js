// Plays the opening of Big Battle Test from deploying the base to a full one, then wins it. --mcv plays the other approach.
function check(){
 const t=operation.test,run=(s,until)=>{for(let i=0;i<s*30&&!ended;i++){update(1/30);if(until?.())return true}return !until},need=(ok,why)=>{if(!ok)throw Error(why+' (at '+clock.toFixed(0)+' s)')};
 const mcv=process.argv.includes('--mcv'),spot=(type,x,z)=>{for(let i=0;i<400;i++){const r=1.4*Math.sqrt(i),q=t.snap(type,V(x+r*Math.sin(i*2.4),z+r*Math.cos(i*2.4)));if(t.fits(type,q))return q}throw Error('No room for '+type)};
 const log=[];
 run(1);const base=spot('core',-62,64);t.setOut(base);
 need(run(90,()=>t.ready('core').length),'The base never went up');log.push('base '+clock.toFixed(0)+' s');
 need(!team().some(u=>u===t.carrier||t.trucks.includes(u)),'The vehicles still take orders');
 const hands=team().filter(u=>u.role==='engineer');need(hands.length===(mcv?1:5),'Engineers: '+hands.length);
 // The nearest well, taken by sending the squad's own engineer to it.
 const w=t.wells[0],e=hands[0];select([e]);order(V(w.x,w.z+4),null,false);need(run(70,()=>w.owner===1),'Nobody captured the well');const was=t.oil();run(10);need(t.oil()>was+15||t.oil()>990,'The well pays nothing');log.push('well '+clock.toFixed(0)+' s');
 for(const type of ['barracks','factory','depot']){
  t.grant(600);
  if(mcv){t.enqueue(type);const o=t.oil();t.enqueue(type);need(t.queue.length===1&&t.oil()===o,'A second click ordered another '+type);need(run(60,()=>t.queue[0]?.t===1),type+' never came out of the queue')}
  const q=spot(type,base.x+(type==='factory'?-18:type==='depot'?2:20),base.z+(type==='depot'?-18:-3));t.place(type,q);
  need(hit(q.x,q.z)===undefined?false:true,'You can walk through the '+type);
  need(run(mcv?5:120,()=>t.ready(type).length),'The '+type+' never went up');log.push(type+' '+clock.toFixed(0)+' s')
 }
 need(units.every(u=>!u.errand),'An engineer never let go of the work');
 const h=t.harvesters[0];need(h&&alive(h),'No harvester came with the depot');
 need(run(90,()=>h.job==='pump'),'The harvester never reached the oil');need(run(90,()=>h.job==='drop'),'The harvester never came back');run(6);need(h.load<5,'The harvester did not unload');log.push('oil load '+clock.toFixed(0)+' s');
 // It can look after itself.
 const foe=fieldUnit('rifle',h.p.x-6,h.p.z-5,true);foe.holdFire=true;const shotAt=run(25,()=>!alive(foe));need(shotAt,'The harvester does not defend itself');
 // An order takes it off the job, and sending it back to a pool starts it again.
 select([h]);order(V(h.p.x+8,h.p.z+2),null,false);run(6);need(h.job==='held','The harvester ignores an order');order(V(-34,36),null,false);need(run(60,()=>h.job==='pump'),'The harvester does not go back to work');
 t.grant(1000);for(const x of t.TROOPS)if(x[0]!=='medic')t.train('barracks',x);t.grant(1000);t.train('factory',t.ARMOR[0]);const n=team().length;need(run(60,()=>team().length>=n+6),'Only '+(team().length-n)+' of 6 were trained');
 for(const u of team()){const b=hit(u.p.x,u.p.z,.1);need(!b,(u.kind?.id||u.role)+' is standing in '+JSON.stringify(b)+' '+u.p.x.toFixed(1)+','+u.p.z.toFixed(1)+' path '+u.path.length+' aid '+!!u.aid)};log.push('army '+team().length);
 // A Norther comes with its pilot in the seat, and he can get out.
 t.grant(1000);t.train('factory',t.ARMOR.find(x=>x[0]==='norther'));let m;need(run(40,()=>m=team().find(u=>u.kind?.mech==='norther'))&&m.driver,'No Norther with a pilot');
 run(3);select([m]);order(V(m.p.x+6,m.p.z+6),null,false);const from=m.p.clone();run(4);need(D(m.p,from)>3,'The Norther does not walk');m.path=[];const crew=m.driver;run(1);conceptTanks.climbOut(m);need(run(15,()=>units.includes(crew))&&m.dummy,'The pilot cannot climb out');select([crew]);conceptTanks.board(crew,m);need(run(25,()=>!m.dummy),'The pilot cannot climb back in');
 // A wreck on the doorstep of the Armor Works does not stop the next one, and nor does one on a soldier's spot.
 {const door=t.ready('factory')[0],{p}=m;p.copy(V(door.x,door.z+door.d/2+3.1));for(let i=0;i<9;i++){const q=V(p.x+(i%3-1)*2.2,p.z+Math.floor(i/3)*2.2);if(!hit(q.x,q.z))blocks.push({x:q.x,z:q.z,w:2.1,d:2.1,h:2})}
 cells.clear();for(const [k,l] of cellGrid(blocks))cells.set(k,l);const before=units.length;t.grant(1000);t.train('factory',t.ARMOR.find(x=>x[0]==='norther'));need(run(40,()=>units.length>before),'The next Norther never came out');const s=fieldUnit('rifle',p.x,p.z,false,0);need(!hit(s.p.x,s.p.z),'A soldier appeared inside the wreck')}
 // Defenses fire by themselves.
 for(const [type,role] of [['nest','rifle'],['turret','tank']]){
  t.grant(600);if(mcv){t.enqueue(type);need(run(40,()=>t.queue[0]?.t===1),type+' never came out of the queue')}
  const q=spot(type,base.x+4,base.z+(type==='nest'?22:30));t.place(type,q);need(run(80,()=>t.ready(type).length),'The '+type+' never went up');
  const others=team().map(u=>[u,u.holdFire]);for(const [u] of others)u.holdFire=true;const d=t.ready(type)[0],foe=fieldUnit(role,q.x+4,q.z+9,true,0);foe.holdFire=true;need(run(40,()=>!alive(foe)),'The '+type+' does not stop a '+role);for(const [u,h] of others)u.holdFire=h
 }
 // A raid reaches the base, buildings take damage and can be lost without ending the mission.
 if(process.argv.includes('--war')){const b0=t.mine().reduce((n,b)=>n+b.u.hp,0);run(240);need(t.mine().reduce((n,b)=>n+b.u.hp,0)<b0,'The raids leave the buildings alone');log.push('after 4 minutes: '+team().length+' alive, '+units.filter(u=>u.enemy&&!u.actor&&alive(u)).length+' SSF, building health '+Math.round(t.mine().reduce((n,b)=>n+b.u.hp,0))+' of '+b0+' in '+t.mine().length+' buildings'+', oil '+Math.round(t.oil()))}
 if(ended)throw Error('Mission ended early: '+operation.result);
 for(const b of t.mine('depot'))damage(b.u,9999,V(0,0));run(2);need(!ended&&!t.ready('depot').length,'A lost depot');
 const core=t.enemyCore.u,tank=team().find(u=>u.tank&&!u.kind);for(const u of units)if(u.enemy&&!u.actor)u.hp=0,u.settled=true;tank.p.copy(V(66,-50));tank.path=[];select([tank]);order(core.p,core,false);const hp=core.hp;run(30);need(core.hp<hp-200,'A tank cannot hurt the command post');
 damage(core,9999,tank.p);run(2);need(ended&&operation.result==='SSF command destroyed','No win');
 console.log((mcv?'mcv: ':'trucks: ')+log.join(', '))
}
