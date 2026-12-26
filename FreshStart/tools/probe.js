function check(){
 const tick=t=>{for(let i=0;i<t*30&&!ended;i++)update(1/30)};
 const h=ridge.hero;
 const summary=label=>console.log(label,team().length,team().find(u=>u.tank)?.hp,units.filter(u=>u.defender&&alive(u)).length,h.hp,Math.round(h.p.x),Math.round(h.p.z),ridge.progress);
 tick(7);
 for(const g of ridge.groups){
  if(g.found)continue;
  select([h]);order(g.p,null,false);
  for(let i=0;i<1300&&!g.found;i++)update(1/30);
 }
 summary('recruited');
 const go=(x,z,sec)=>{select(team());order(groundV(x,z),null,false);tick(sec);summary([x,z])};
 go(0,-23,35);
 console.log('radio',ridge.radio,team().map(u=>Math.round(u.p.z)).join(','));
 go(-21,-22,11);
 go(-21,-33,6);go(-22,-40,10);go(-15,-46,10);go(-8,-52,9);go(-3,-58,9);go(0,-63,15);
 console.log(team().map(u=>u.role+' '+Math.round(u.p.x)+' '+Math.round(u.p.z)).join(','))
}