// Run with node tools/sim.cjs range --audit [trials]. No gameplay overrides.
function check(){
 const n=Number(process.argv[4])||12, tick=k=>{while(k--)update(1/30)};
 const move=(u,p)=>{select([u]);order(p,null,false)};
 const hp=u=>Math.max(0,u.hp);
 for(const [i,modes] of [
  [0,['open','wall']],[1,['rifles','grenade']],[2,['hold','flank','preflank','anchor','anchorFlank','bothReady','overwatchHold','overwatchFlank']],
  [3,['normal','watch']],[4,['hold','extract','preextract','delayHalf','delayOne']],
  [5,['hold','rush','bound','unsupported']],[6,['away','hold','park','salvo']]
 ]){
  const d=drills[i];
  for(const mode of modes){
   if(process.env.DRILL&&d.name!==process.env.DRILL)continue;
   if(process.env.MODE&&!mode.startsWith(process.env.MODE))continue;
   const totals={};
   for(let j=0;j<n;j++){
    // Seed cosmetic and peek randomness separately from weapon dispersion.
    let rng=4253+j*4973;
    Math.random=()=>((rng=16807*rng%2147483647)/2147483647);
    seed=1234+j*15879;
    if(i===0)coverTrial(mode==='wall');else openDrill(d,true);
    const [a,b,c]=d.units,red=d.units.filter(u=>!u.enemy),blue=d.units.filter(u=>u.enemy);
    const p=(x,z)=>V(d.x+x,d.z+z),goal=d.mark&&p(...d.mark);
    if(i===0)seed=1234+j*15879;
    if(mode==='watch')overwatch();
    if(mode==='preextract'){move(a,goal);tick(90)}
    if(['anchor','anchorFlank','bothReady'].includes(mode)){move(a,p(-2,3.64));tick(35)}
    if(mode==='preflank'||mode==='bothReady'){move(b,goal);tick(90)}
    if(mode.startsWith('overwatch')){
     move(a,p(-2,3.64));tick(35);overwatch();order(c.p,c,false)
    }
    if(mode==='away'){move(a,p(6,5));tick(120)}
    if(mode==='park'||mode==='salvo'){move(a,goal);tick(75)}
    if(mode==='grenade'){
     select([a]);toggleThrow();tick(32);
     if(!previewThrow(thrower,goal).valid)throw Error('arc');
     order(goal,null,false)
    }else startDrill(d);
    if(mode==='flank'||mode==='anchorFlank')move(b,goal);
    if(mode==='extract')move(a,goal);
    if(mode==='unsupported')a.holdFire=true;
    if(mode==='rush'||mode==='unsupported')move(b,goal);
    let fled=false,reached=false,heal=false,reload=false,hull=0,arrived=false,protectedShots=0;
    let before=red.map(u=>u.ammo),f=0,finish=null;
    for(;f<300;f++){
     if(mode==='overwatchFlank'&&f===20)move(b,goal);
     if((mode==='delayHalf'&&f===15||mode==='delayOne'&&f===30)&&alive(a))move(a,goal);
     if(mode==='bound'&&!arrived&&blue.every(v=>!alive(v)||suppressed(v))){arrived=true;move(b,goal)}
     if(mode==='salvo'&&f===35&&alive(blue[0])){select([a]);order(blue[0].p,blue[0],false)}
     tick(1);
     if(goal&&(i!==2||alive(c))&&D((i===2||i===5?b:a).p,goal)<1.2)reached=true;
     if(a.healed)heal=true;
     if(b?.fleeing)fled=true;
     if(red.some(u=>u.reload))reload=true;
     if(i===6){
      hull=Math.max(hull,red.filter(u=>u.slot?.b.tank===a&&u.sheltered).length);
      red.forEach((u,k)=>{if(!u.tank&&u.ammo<before[k]&&u.slot?.b.tank===a&&u.sheltered)protectedShots++});
      before=red.map(u=>u.ammo)
     }
     if(process.env.TRACE&&j===0&&f%10===0)console.log(mode,f,red.map(u=>[+(u.p.x-d.x).toFixed(1),+(u.p.z-d.z).toFixed(1),hp(u),u.fleeing?'retreat':u.sheltered?'cover':u.path.length?'walk':'still',u.ammo].join(':')).join(' '),blue.map(hp));
     if(finish===null&&(!blue.some(alive)||!red.some(alive)))finish=f;
     if(finish!==null&&f>=finish+5&&(i!==4||heal||!alive(a))&&(i!==5||d.boundHP!=null||!alive(b)||mode==='hold'))break
    }
    const row={wins:+(!blue.some(alive)&&red.some(alive)),time:(finish??300)/30,red:red.reduce((s,u)=>s+hp(u),0),blue:blue.reduce((s,u)=>s+hp(u),0),loss:red.filter(u=>!alive(u)).length};
    if(i===0)row.draw=+(!alive(a)&&!alive(b));
    if(i===2)Object.assign(row,{fled:+fled,flankerFired:+(b.ammo<15)});
    if(i===3)Object.assign(row,{shot:d.first??-1,missed:+(d.first==null)});
    if(i===4)Object.assign(row,{treatedAlive:+(heal&&alive(a)),heal:+heal,rescued:+alive(a),woundedHP:hp(a)});
    if(i===5)Object.assign(row,{runnerHP:d.boundHP??0,secured:+!!d.boundHP,covered:+d.coveredBound});
    if(i===6)Object.assign(row,{infantry:hp(b)+hp(c)+hp(red[3]),allThree:+(hull===3),any:+!!hull,protectedShots,tank:hp(a)});
    if(goal&&i!==1)row.ring=+reached;
    for(const [k,v] of Object.entries(row))totals[k]=(totals[k]||0)+v;
    clearDrill(d)
   }
   for(const k of ['time','red','blue','shot','woundedHP','runnerHP','protectedShots','tank','infantry'])if(k in totals)totals[k]=+(totals[k]/n).toFixed(2);
   console.log(d.name,mode,n,JSON.stringify(totals))
  }
 }
}