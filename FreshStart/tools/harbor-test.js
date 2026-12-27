function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)};
 for(const [i,a] of blocks.entries())for(const b of blocks.slice(i+1)){
  assert(Math.abs(a.x-b.x)>=(a.w+b.w)/2-.02||Math.abs(a.z-b.z)>=(a.d+b.d)/2-.02,'overlapping port props at '+[a.x,a.z,b.x,b.z])
 }
 const side=process.argv.includes('--west')?-1:1;
 let warned=false;
 function go(x,z,t){
  if(ended)return;
  if(x!==null){select(team());order(V(x,z),null,false)}
  for(let i=0;i<t*30&&!ended;i++){
   update(1/30);if(operation.goal().includes('Move OUT'))warned=true
  }
  if(process.argv.includes('--verbose'))console.log(Math.round(clock),x,z,team().length,ridge.hero.hp,Math.round(ridge.hero.p.x),Math.round(ridge.hero.p.z),operation.goal())
 }
 function ignite(s){
  const b=scenery.find(b=>b.fuel&&b.x===(s<0?-60:52)&&b.z< -65);
  if(!b.destroyed&&!ended){
   focus.copy(groundV(b.x,b.z));camera();
   const t=sceneryPick(...at(focus,.55),false);
   assert(t?.b===b,'ordinary barrel pick');forceOrder(team(),t)
  }
  go(null,0,7);assert(b.destroyed,'drum '+s)
 }
 // Work up one side of the farm, take that gun, then cross the quay.
 if(side>0){go(24,50,14);go(30,38,8);go(42,24,9);go(42,2,12);useCigar();go(45,-26,13);go(50,-48,11);go(46,-64,8)}
 else{go(-14,54,14);go(-10,38,9);go(-48,27,18);go(-50,2,13);useCigar();go(-50,-28,13);go(-54,-46,10);go(-54,-61,8)}
 ignite(side);
 if(side>0){go(34,-70,10);go(4,-70,13);useCigar();go(-14,-65,10);go(-44,-68,14);ignite(-1)}
 else{go(-44,-67,8);go(-14,-65,13);useCigar();go(4,-70,10);go(34,-70,14);ignite(1)}
 if(side<0){go(48,-46,10);go(42,22,27);go(30,38,11);go(42,14,14);go(45,-43,23);go(34,-70,13)}
 go(side>0?-14:14,-72,12);useCigar();go(0,-82,12);
 if(side<0){select([ridge.hero]);order(V(13,-82),null,false)}
 go(null,0,36);
 // A late clearance can leave the non-interactive landing sequence in progress.
 if(operation.cinematic&&!ended)go(null,0,14);
 console.log(operation.result,Math.round(clock)+'s',team().length+' survivors');
 assert(warned&&ended&&operation.result==='Fleet ashore • Campaign complete',operation.result||'Harbor incomplete')
}