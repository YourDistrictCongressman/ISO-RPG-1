// Walks the squad through the bonus hunt, then checks the rip, the beasts' health and that Kid's Mode has no blood.
// With --roam it leaves the trail instead, and checks that they come for it out there and are never caught standing.
function roamCheck(){
 const P=operation.probe,ways=[[50,50],[56,-6],[10,-6],[-50,20],[-52,-50],[30,-52],[-10,40]];let w=0,stood=0,worst=0,watched=0,bolts=0,laid=0,was=null;
 for(const u of team())u.hp=u.max=900;
 for(let i=0;i<60*420;i++){
  const s=P(),go=s.stage<2?s.spots[['one','two','three'][s.marks.indexOf(false)]]:ways[w%ways.length];
  if(i%30===0){if(s.stage>1&&D(ridge.hero.p,V(...go))<4)w++;for(const [k,u] of team().entries())if(!u.actor&&!u.path.length)u.path=route(u.p,V(go[0]+k%3-1,go[1]+Math.floor(k/3)-1),.29)}
  update(1/60);
  const b=s.roam().prowler;if(b!==was){if(b)watched++;was=b}
  stood=b&&b.state==='watch'&&b.root.visible?stood+1/60:0;worst=Math.max(worst,stood);if(b?.bolted&&!b.noted){bolts++;b.noted=true}if(b&&!b.bolted)b.noted=false;
  if(process.argv.includes('--trace')){for(const u of units)if(!u.enemy&&u.hp<=0&&!u.told){u.told=1;console.log(clock|0,'stage',s.stage,u.role,'died',u.rent,units.filter(b=>b.beast).map(b=>b.state+' '+(b.hp|0)+' '+(!!b.raiding)+' '+D(b.p,u.p).toFixed(1)).join('; '))}}
  for(const u of team()){if(u.downed&&!u.laid)laid++;u.laid=!!u.downed;if(u.downed&&u.downed.t>4)throw Error('Never got up')}
 }
 const {rushes}=P().roam();console.log('roamed',w,'legs: hidden',watched,'times, seen and gone',bolts,', ambushes',rushes,', knocked down',laid,', longest in view while hiding',worst.toFixed(2)+'s, squad',team().map(u=>u.hp|0).join());
 if(rushes<3||worst>.6)throw Error('The woods are too quiet');
 // A grenade at its feet must hurt it, and enough of them must finish it.
 const b=units.find(u=>u.beast&&u.hp>0)||P().roam().spare();b.place(ridge.hero.p.x+9,ridge.hero.p.z);if(b.parked)b.hunt(9);const hp=b.hp;detonate(b.p.clone());if(!(b.hp<hp-500))throw Error('Grenades do nothing');
 for(let i=0;i<9&&b.hp>0;i++)detonate(b.p.clone());if(b.hp>0)throw Error('Grenades never finish it');for(let i=0;i<60;i++)update(1/60);console.log('grenades: '+hp+' to dead')
}
// Visit places in any order, then go wherever the map says. Every place must do its part, and the night must end.
// With --rush it only looks in and runs on, whatever is going on by then. The squad can't die here. tools/night-orders.cjs runs all the orders.
function orderCheck(tour){
 const P=operation.probe,{spots}=P(),left=[...tour],log=[],rush=process.argv.includes('--rush');let last=-1,stay=0,told=false;
 const did=p=>{const s=P();return {one:s.marks[0],two:s.marks[1],three:s.marks[2],camp:s.campSeen&&s.first.hp<=0,cabin:s.cabinDone,hill:s.pyreSeen||s.stage===7,lost:s.rescued}[p]};
 for(let i=0;i<30*1200&&!ended;i++){
  for(const u of team())u.hp=u.max;
  const main=operation.markers().find(m=>m.length===3),to=left.length?spots[left[0]]:main;
  if(i%15===0&&to)for(const [k,u] of team().entries())if(!u.actor&&!u.path.length&&D(u.p,V(to[0],to[1]))>2)u.path=route(u.p,V(to[0]+(k?(k%3-1)*.9:0),to[1]+(k?(Math.floor(k/3)-1)*.9:0)),.29);
  if(P().stage===7)left.length=0;
  if(left.length&&D(ridge.hero.p,V(...to))<2.2){stay+=1/30;if(stay>150)throw Error(left[0]+' never did anything, '+tour+' '+log.join(' '))}
  if(left.length&&stay>2&&(rush||did(left[0]))){log.push(left.shift()+'@'+Math.round(clock)+'/'+P().stage);stay=0;for(const u of team())u.path=[]}
  update(1/30);if(P().stage!==last){last=P().stage;log.push('>'+last)}
  if(P().cabin.leaving.size&&P().cabin.view[0]>clock)throw Error(tour+': the cabin roof opened before anyone went in');
  if(clock<P().talking){told=true;if(units.some(u=>u.beast&&u.hp>0&&['lurk','charge','roar','smash','swipe','leap','pound','grab'].includes(u.state)))throw Error(tour+': attacked while Boone is talking')}
 }
 const s=P(),named=tour.join(' ')||'nothing first',late=log.join(' ');
 if(!ended||!/let you go|asleep/.test(operation.result))throw Error(named+': stuck at stage '+s.stage+', '+operation.goal()+' '+late);
 if(!s.cabinDone||s.pair.some(b=>b.hp>0)||s.old.hp>0)throw Error(named+': a fight was skipped '+late);
 if(!s.met||s.cabin.leaving.size)throw Error(named+': the men never came out of the cabin');
 if(s.rescued&&!told)throw Error(named+': Boone never told his story');
 if(s.riders.length!==team().length||team().some(u=>!u.aboard))throw Error(named+': somebody was left behind');
 console.log(named+': home at '+Math.round(clock)+'s '+log.join(' '))
}
function check(){
 if(process.argv.includes('--roam'))return roamCheck();
 const tour=process.argv.find(a=>a.startsWith('--order='));if(tour)return orderCheck(tour.slice(8).split(',').filter(Boolean));
 let glimpsed=0,lingers=0;const P=operation.probe,log=[],order=(p,who=team())=>{for(const [i,u] of who.entries()){if(u.path.length||D(u.p,V(...p))<2.6||units.some(b=>b.beast&&b.hp>0&&b.root.visible))continue;u.path=route(u.p,V(p[0]+(i%3-1)*1.1,p[1]+(Math.floor(i/3)-1)*1.1),.29)}};
 let last=-1,ripped=0,most=0;const tearing=breakApart;
 const spots=()=>{const {stage,spots:s,clues}=P();return [s.one,P().marks[1]?s.three:s.two,(clues.find(c=>!c.found)?.p||s.camp),s.camp,s.camp,s.cabin,s.hill,s.hill][stage]};
 for(let i=0;i<60*900&&!ended;i++){
  // Running past or away it may only be glimpsed.
  for(const b of new Set([...units,P().first]))if(b.beast&&(b.state==='cross'||b.state==='slip')&&!insert){b.shown=b.root.visible&&!behindTree(b.p)?(b.shown||0)+1/60:0;b.ran=(b.ran||0)+1/60;if(b.shown)b.showed=(b.showed||0)+1/60;glimpsed=Math.max(glimpsed,b.shown)}
  if(i%30===0){order(spots());for(const u of units)if(u.enemy&&!u.beast)throw Error('Nobody else belongs here')}
  for(const b of units)if(b.beast){if(b.state==='linger'&&b.was!=='linger')lingers++;b.was=b.state}
  update(1/60);most=Math.max(most,units.filter(u=>u.beast&&u.hp>0).length);
  for(const u of units){if(u.rent&&!u.counted){u.counted=true;ripped++}if(!Number.isFinite(u.p.x+u.p.z+u.hp))throw Error('Broken unit '+u.role)}
  if(P().stage!==last){last=P().stage;log.push([last,Math.round(clock),team().length])}
  if(process.argv.includes('--trace')&&i%60===0)for(const u of units)if(u.beast&&(u.hp>0||!u.told)){u.told=u.hp<=0;console.log(Math.round(clock),u.name,u.state,u.hp|0,'near',Math.min(...team().map(v=>D(v.p,u.p))).toFixed(1),u.root.visible,team().map(v=>v.hp|0).join())}
 }
 if(kids&&ripped)throw Error('Nobody comes apart in Kid\'s Mode');
 if(!ended)throw Error('Stuck at stage '+last+' '+JSON.stringify(log)+goalText());
 if(glimpsed>.4)throw Error('In plain sight for '+glimpsed.toFixed(2)+'s while running past');
 const ran=[...new Set([...units,P().first])].filter(b=>b.ran);console.log('running past or away: '+ran.reduce((n,b)=>n+b.ran,0).toFixed(1)+'s, in view '+ran.reduce((n,b)=>n+(b.showed||0),0).toFixed(1)+'s, longest '+glimpsed.toFixed(2)+'s, pauses after a big blow '+lingers);
 console.log(operation.result,'at '+Math.round(clock)+'s,',team().length+' of '+units.filter(u=>!u.enemy).length+' home,',ripped+' ripped, stages',JSON.stringify(log));
 function goalText(){return operation.goal()+' '+JSON.stringify(units.filter(u=>u.beast).map(u=>[u.state,u.hp|0,u.p.x|0,u.p.z|0]))}
}
