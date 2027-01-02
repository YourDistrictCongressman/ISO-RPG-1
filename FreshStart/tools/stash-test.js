function check(){
 const ok=(c,m)=>{if(!c)throw Error(m)};
 const fixed={'LONE STAR GAS':1,DINER:1,'FEED & SEED':1,'RADIO KCTX':1};
 const filled=houses.filter(H=>H.stash);
 ok(filled.length===2&&filled.some(H=>H.stash==='medical')&&filled.some(H=>H.stash==='general')&&filled.every(H=>fixed[H.name]),'two stocked buildings');
 ok(houses.find(H=>H.name==='AUTO PARTS').tick,'locker kept');
 phase=1;for(const u of units)u.lost=u.absorbed=null;
 // Nobody else about, and no medic, so only the supplies can heal.
 for(let i=units.length;i--;)if(units[i].enemy||units[i].role==='medic'){scene.remove(units[i].root);units.splice(i,1)}
 const step=s=>{for(let i=0;i<s*30;i++)update(1/30)};
 const u=team()[0];
 for(const H of Object.keys(stashSpots).map(n=>houses.find(h=>h.name===n))){
  const [a,b]=stashSpots[H.name],x=H.x+a,z=H.z+b;
  for(const o of blocks)if(!o.destroyed&&Math.abs(o.x-x)<o.w/2+.42&&Math.abs(o.z-z)<o.d/2+.27&&(o.h||1)>.05)throw Error(H.name+' case overlaps a block '+[o.x-H.x,o.z-H.z,o.w,o.d,o.h].map(n=>n.toFixed(2)));
 }
 for(const H of filled){
  const [a,b]=stashSpots[H.name],x=H.x+a,z=H.z+b;
  for(const v of team()){v.hp=30;v.frags=0}
  select([u]);u.p.copy(groundV(H.x,H.z+H.d/2+1.6));u.path=[];step(.5);
  order(V(x,z),null,false);step(14);
  const healed=team().every(v=>v.hp>45),armed=u.frags>0;
  ok(healed,H.name+' '+H.stash+' did not heal '+u.hp+' at '+(u.p.x-H.x).toFixed(1)+','+(u.p.z-H.z).toFixed(1));
  ok(armed===(H.stash==='general'),H.name+' grenades');
 }
 document.body.innerHTML='stashes: '+filled.map(H=>H.name+' '+H.stash).join(', ');console.log(document.body.innerHTML)
}
