// Nobody touches the controls: who sees whom at the start of a mission, and who fires first?
function check(){
 const wait=40,at=u=>u.role+' '+u.p.x.toFixed(1)+','+u.p.z.toFixed(1),first={};
 const contact=()=>team().flatMap(u=>units.filter(e=>e.enemy&&alive(e)&&!e.holdFire).map(e=>[u,e,D(u.p,e.p)])).filter(([u,e,d])=>canSee(u,e.p,e)||canSee(e,u.p,u)).sort((a,b)=>a[2]-b[2]);
 const shoot=fire;
 fire=function(u,t,...rest){first[u.enemy?'enemy':'own']??=clock.toFixed(1)+'s '+at(u)+' at '+at(t)+' '+D(u.p,t.p).toFixed(1)+'m, '+D(from,ridge.hero.p).toFixed(0)+'m in';return shoot(u,t,...rest)};
 const gap=team().flatMap(u=>units.filter(e=>e.enemy&&alive(e)).map(e=>D(u.p,e.p)-unitRange(u)));
 let seen='';
 const from=ridge.hero?.p.clone()||team()[0].p.clone(),go=process.argv.indexOf('--walk');
 if(go>0){select(team());order(V(...process.argv[go+1].split(',').map(Number)),null,false)}
 for(let i=0;i<wait*30&&!ended;i++){
  if(!seen){const c=contact()[0];if(c)seen=clock.toFixed(1)+'s '+at(c[0])+' and '+at(c[1])+' '+c[2].toFixed(1)+'m'+(contact().length>1?' +'+(contact().length-1):'')}
  update(1/30)
 }
 console.log(location.search.match(/mission=(\w+)/)[1],oldReach?'OLD':'NEW','| sight:',seen||'none','| own fires:',first.own||'none','| enemy fires:',first.enemy||'none','| short of range by',Math.min(...gap).toFixed(1))
 // Ambush opens in the middle of a scripted fight, and Fort Switchback sends its first wave at about 20 seconds.
 if(!ambush&&go<0&&!oldReach&&parseFloat(first.own||first.enemy||99)<20)throw Error('combat before the player has moved')
}
