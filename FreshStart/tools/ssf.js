// The SSF Range: every unit stands still until it is woken, comes for the squad, hurts somebody, and is replaced when it falls.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)},run=(s,f)=>{for(let i=0;i<s*30;i++){update(1/30);if(f?.())return true}return false};
 const {pads,squad,wake,reset,look}=conceptTanks,start=pads.map(p=>p.u.p.clone());
 assert(pads.length===(kids?9:11)&&squad.every(alive),'Pads '+pads.length);
 run(6);
 for(const [i,p] of pads.entries())assert(D(p.u.p,start[i])<.6&&p.u.hp===p.u.max&&p.u.rangeBlue,p.name+' did not stand still');
 assert(squad.every(u=>u.hp===u.max),'Somebody was shot while they held fire');
 for(let i=0;i<pads.length;i++)look(1);
 for(const [i,p] of pads.entries()){
  reset();run(.2);for(const u of squad){u.hp=u.max=1e5;u.holdFire=true}
  const u=p.u;if(i%2)wake(p);else damage(u,1,squad[0].p);u.max=1e5;u.hp=1e5-1;
  let men=0;const hit=run(90,()=>{for(const e of p.men)e.hp=e.max=1e5;men=Math.max(men,p.men.length);return squad.some(v=>v.hp<v.max)});
  assert(hit||p.type==='medic',p.name+' never hurt anybody, at '+u.p.toArray().map(n=>n.toFixed(1))+' aware '+!!u.aware);
  assert(!u.rangeBlue&&D(u.p,start[i])>1,p.name+' stayed on the pad');
  if(p.type==='carrier')assert(men===4,'The carrier let out '+men);
  assert(pads.every(q=>q===p||q.u.rangeBlue),p.name+' woke somebody else');
  for(const e of [u,...p.men])damage(e,1e8,squad[0].p);
  assert(run(12,()=>p.u!==u)&&p.u.rangeBlue&&D(p.u.p,start[i])<.6&&!units.includes(u),p.name+' did not come back');
  console.log(p.name,'passed')
 }
 // Losing the whole squad does not end it.
 reset();for(const u of squad)damage(u,1e8,pads[0].u.p);
 assert(run(20,()=>squad.every(alive))&&!ended,'The squad did not come back');
 // All of them at once, for a minute.
 pads.forEach(wake);run(60);assert(!ended,'The range ended');
 console.log('SSF Range passed')
}
