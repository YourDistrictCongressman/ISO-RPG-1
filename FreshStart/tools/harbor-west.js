function check(){
 function go(x,z,t){
  if(ended)return;
  if(x!==null){select(team());order(V(x,z),null,false)}
  for(let i=0;i<t*30&&!ended;i++)update(1/30);
  console.log(clock.toFixed(1),x,z,operation.goal(),team().length,ridge.hero.hp,Math.round(ridge.hero.p.x),Math.round(ridge.hero.p.z))
 }
 function drum(s){
  const b=scenery.find(b=>b.fuel&&b.x===s*15);
  if(!b.destroyed)forceOrder(team(),{ground:true,b,hp:1,p:groundV(b.x,b.z),aimHeight:.65});
  go(null,0,4)
 }
 select(team().filter(u=>u.tank));order(V(-17,1),null,false);go(null,0,5);go(-12,13,5);go(-17,4,6);useCigar();go(-15,0,3);drum(-1);go(-10,-2,4);go(0,-2,5);go(12,-3,6);useCigar();drum(1);go(21,6,8);go(13,-3,6);go(0,-13,42);
 if(!ended||!operation.result.includes('complete'))throw Error(operation.result||'incomplete')
}