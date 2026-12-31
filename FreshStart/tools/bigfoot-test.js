// Walks the squad through the bonus hunt, then checks the rip, the beasts' health and that Kid's Mode has no blood.
function check(){
 const P=operation.probe,log=[],order=(p,who=team())=>{for(const [i,u] of who.entries()){if(u.path.length||D(u.p,V(...p))<2.6||units.some(b=>b.beast&&b.hp>0&&b.root.visible))continue;u.path=route(u.p,V(p[0]+(i%3-1)*1.1,p[1]+(Math.floor(i/3)-1)*1.1),.29)}};
 let last=-1,ripped=0,most=0;const tearing=breakApart;
 const spots=()=>{const {stage,spots:s,clues}=P();return [s.one,s.two,(clues.find(c=>!c.found)?.p||s.camp),s.camp,s.camp,s.cabin,s.hill,s.hill][stage]};
 for(let i=0;i<60*900&&!ended;i++){
  if(i%30===0){order(spots());for(const u of units)if(u.enemy&&!u.beast)throw Error('Nobody else belongs here')}
  update(1/60);most=Math.max(most,units.filter(u=>u.beast&&u.hp>0).length);
  for(const u of units){if(u.rent&&!u.counted){u.counted=true;ripped++}if(!Number.isFinite(u.p.x+u.p.z+u.hp))throw Error('Broken unit '+u.role)}
  if(P().stage!==last){last=P().stage;log.push([last,Math.round(clock),team().length])}
  if(process.argv.includes('--trace')&&i%60===0)for(const u of units)if(u.beast&&(u.hp>0||!u.told)){u.told=u.hp<=0;console.log(Math.round(clock),u.name,u.state,u.hp|0,'near',Math.min(...team().map(v=>D(v.p,u.p))).toFixed(1),u.root.visible,team().map(v=>v.hp|0).join())}
 }
 if(kids&&ripped)throw Error('Nobody comes apart in Kid\'s Mode');
 if(!ended)throw Error('Stuck at stage '+last+' '+JSON.stringify(log)+goalText());
 console.log(operation.result,'at '+Math.round(clock)+'s,',team().length+' of '+units.filter(u=>!u.enemy).length+' home,',ripped+' ripped, stages',JSON.stringify(log));
 function goalText(){return operation.goal()+' '+JSON.stringify(units.filter(u=>u.beast).map(u=>[u.state,u.hp|0,u.p.x|0,u.p.z|0]))}
}
