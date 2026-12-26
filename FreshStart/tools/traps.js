function check(){
 const hero=ridge.hero;
 hero.keepBack=true;
 const march=marchFormation(team(),V(0,-15),false);
 if(march.line.some(u=>march.offsets.get(u).dot(march.dir)<=march.offsets.get(hero).dot(march.dir)))throw Error('Commander not in rear');
 hero.keepBack=false;
 if(harbor){
  const tank=team().find(u=>u.tank),enemy=units.find(u=>u.enemy&&!u.tank);
  for(const u of units)if(u!==hero&&u!==enemy&&u!==tank)u.lost=true;
  for(const u of [tank,enemy]){u.post=u.holdFire=u.watch=true;u.patrol=null}
  tank.p.copy(V(0,74));hero.p.copy(V(-2.1,74));enemy.p.copy(V(2.1,74));enemy.hp=500;
  select([hero]);order(enemy.p,enemy,false);
  if(!hero.path.length)throw Error('No firing position around armor');
  for(let i=0;i<180;i++)update(1/30);
  if(enemy.hp===500)throw Error('Commander failed to engage across armor');
  return
 }
 const starts={ranch:[[-5.7,-9],[-18.3,-10]],radar:[[9.5,-9],[-9.5,-9]],airfield:[[19.7,-13.1],[-11.55,-8]],porch:[[15.27,23]]}[process.argv[2]];
 for(const [x,z] of starts){
  const a=V(x,z);
  for(const b of fieldId==='porch'?[V(0,24)]:[V(0,18),V(-4,10),V(4,10),V(0,0)]){
   const path=route(a,b);
   if(!path.length||D(path.at(-1),b)>1.1)throw Error('Trapped at '+[x,z]);
   const u=ridge.hero;u.p.copy(a);u.path=path;u.pace=0;
   for(let i=0;i<90&&D(u.p,a)<1.5;i++)advance(u,0,1/30);
   if(D(u.p,a)<1)throw Error('Cannot leave '+[x,z]);
  }
 }
}