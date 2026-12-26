function check(){
 if(ambush)for(let i=0;i<240;i++)update(1/30);
 clearFog=true;syncEnemyVisibility();select(team());
 zoom=ambush?80:96;focus.copy(V(0,ambush?-62:-24));camera();
 const foes=units.filter(u=>alive(u)&&u.enemy),times=[];
 for(let i=0;i<120;i++){
  clock+=1/60;
  if(i>=60)for(const u of foes)u.p.x+=.035;
  const start=performance.now();drawEnemyVision();times.push(performance.now()-start)
 }
 if(!practice){
  for(const u of foes){
   const sample=visionSamples.get(u);
   if(!sample?.origin||sample.origin.distanceTo(sight(u))>1.2||sample.points.some(p=>!Number.isFinite(p.lengthSq())))throw Error('stale or missing footprint')
  }
 }
 for(const [i,label] of [[0,'static'],[60,'moving']]){
  const t=times.slice(i,i+60).sort((a,b)=>a-b);
  console.log(foes.length,label,'mean/p95/max ms',...[t.reduce((a,b)=>a+b)/60,t[56],t[59]].map(v=>v.toFixed(2)))
 }
}