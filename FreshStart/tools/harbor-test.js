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
  const b=scenery.find(b=>b.fuel&&b.x===54*s&&b.z< -69);
  if(!b.destroyed&&!ended){
   focus.copy(groundV(b.x,b.z));camera();
   const t=sceneryPick(...at(focus,.55),false);
   assert(t?.b===b,'ordinary barrel pick');forceOrder(team(),t)
  }
  go(null,0,7);assert(b.destroyed,'drum '+s)
 }
 go(side*10,56,11);go(side*30,38,12);
 go(side*46,25,9);go(side*46,-3,12);useCigar();
 go(side*46,-32,13);go(side*47,-55,11);go(side*54,-62,6);ignite(side);
 go(side*45,-71,7);go(side*17,-71,13);useCigar();go(0,-70,9);
 go(-side*21,-71,10);go(-side*45,-71,13);ignite(-side);
 if(side<0){go(47,-46,10);go(46,26,27);go(30,38,11);go(46,14,14);go(46,-43,23);go(43,-72,13)}
 go(-side*42,-82,8);useCigar();go(-side*15,-82,13);go(0,-82,10);
 if(side<0){select([ridge.hero]);order(V(15,-84),null,false)}
 go(null,0,36);
 // A late clearance can leave the non-interactive landing sequence in progress.
 if(operation.cinematic&&!ended)go(null,0,7);
 console.log(operation.result,Math.round(clock)+'s',team().length+' survivors');
 assert(warned&&ended&&operation.result==='Fleet ashore • Campaign complete',operation.result||'Harbor incomplete')
}