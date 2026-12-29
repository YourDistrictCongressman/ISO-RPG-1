// Both sides must begin out of each other's sight and range, and stay that way
// until the player moves. Waiting patrols must not wander into view either.
function check(){
 const wait=45,at=u=>u.role+' '+u.p.x.toFixed(1)+','+u.p.z.toFixed(1),met=new Map(),go=process.argv.indexOf('--walk');
 const from=(ridge.hero||team()[0]).p.clone(),shoot=fire;let first='';
 fire=function(u,t,...rest){first||=clock.toFixed(1)+'s '+at(u)+' at '+at(t)+' '+D(u.p,t.p).toFixed(1)+'m, '+D(from,(ridge.hero||team()[0]).p).toFixed(0)+'m in';return shoot(u,t,...rest)};
 const look=()=>{
  for(const e of units)if(e.enemy&&alive(e)&&!met.has(e))for(const u of team())if(canSee(u,sight(e),e)||canSee(e,sight(u),u)){met.set(e,clock.toFixed(1)+'s '+at(u)+' / '+at(e)+' '+D(u.p,e.p).toFixed(1)+'m');break}
 };
 look();
 const near=Math.min(...team().flatMap(u=>units.filter(e=>e.enemy&&alive(e)).map(e=>D(u.p,e.p))));
 if(go>0){select(team());order(V(...process.argv[go+1].split(',').map(Number)),null,false)}
 for(let i=0;i<wait*30&&!ended;i++){update(1/30);if(i%5===0)look()}
 console.log(process.argv[2],'| nearest',near.toFixed(1),'| seen',met.size,'| shot',first||'none');
 if(go<0||process.argv.includes('--list'))for(const line of met.values())console.log('   '+line);
 // Fort Switchback's first wave comes to the player. Ambush opens in the middle of a fight.
 if(go<0&&(met.size||first)&&process.argv[2]!=='base'&&!ambush)throw Error('in contact before the player has moved')
}
