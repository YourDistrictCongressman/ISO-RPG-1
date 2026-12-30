// Every open task on the map: the hint must be right, and the order must do what it says.
function check(){
 let words='';taskChip=(p,text)=>words=text;taskMark=()=>{};
 const step=s=>{for(let i=0;i<s*30&&!ended;i++)update(1/30)};
 const clean=()=>{for(let i=units.length;i--;)if(units[i].enemy){scene.remove(units[i].root,units[i].circle);units.splice(i,1)}};
 const fail=[],seen=new Set();
 if(typeof phase!=='undefined'&&ambush&&!phase){for(let i=0;i<3000&&!phase;i++)update(1/30)}
 step(1);clean();
 for(let round=0;round<14;round++){
  const fresh=()=>openTasks().find(t=>!seen.has(t.act+t.x.toFixed(1)+t.z.toFixed(1)));let t=fresh();
  // The next one may still be on its way, like the bridge on Twin Falls.
  for(let i=0;i<120&&!t&&!ended;i++){if(harbor)for(const b of blocks)if(b.fuel&&!b.destroyed)setBroken(b,true);for(const u of team())u.hp=u.max;step(.1);clean();t=fresh()}
  if(!t)break;
  seen.add(t.act+t.x.toFixed(1)+t.z.toFixed(1));
  const squad=team().filter(u=>!u.lost),by=squad.filter(u=>canDo(t,u))[0];
  if(!by){fail.push(t.act+': nobody can do it');continue}
  // Bring everyone near, on open ground they can walk from.
  let n=0;for(let i=0;i<900&&n<squad.length;i++){
   const a=i*2.4,r=Math.max(t.r,3)+2+.12*i,p=groundV(t.x+r*Math.sin(a),t.z+r*Math.cos(a)),u=squad[n];
   if(hit(p.x,p.z,girth(u)+.1)||outOfPlay(p)>-1||squad.slice(0,n).some(v=>D(v.p,p)<1.2))continue;
   const way=route(p,groundV(t.x,t.z),girth(u));if(!way.length||D(way.at(-1),t)>t.r)continue;
   takeControl(u);u.path=[];u.slot=null;u.p.copy(p);n++
  }
  const p=groundV(t.x+.4*Math.min(1,t.r/3),t.z+.3);select(squad);step(.1);clean();
  if(!t.open&&!openTasks().some(o=>o.act===t.act&&D(o,t)<.5)){console.log('done on the way',t.act);continue}
  const other=squad.find(u=>!canDo(t,u));
  if(other&&!t.wide&&taskHint(p,[other]))fail.push(t.act+': promised for the wrong soldier');
  const taker=taskHint(p,squad);if(!t.wide&&!taker)fail.push(t.act+': no hint');
  order(p,null,false);if(!words.includes(t.act)&&!t.wide)fail.push(t.act+': says '+words);words='';
  if(taker){const end=taker.path.at(-1)||taker.p;if(D(end,t)>=t.r)fail.push(t.act+': '+taker.role+' sent '+D(end,t).toFixed(1)+' m from it')}
  taskPromises();
  let ok=false;for(let i=0;i<34*30&&!ended;i++){update(1/30);if(i%10===0)clean();if(!openTasks().some(o=>o.act===t.act&&D(o,t)<.5)){ok=true;break}}
  console.log(ok||ended?'ok  ':'STUCK',t.act,(clock).toFixed(0));if(!ok&&!ended)fail.push(t.act+': never finished');
  if(operation?.cinematic||ended)break;step(1);clean()
 }
 if(fail.length)throw Error(fail.join(' | '));
 console.log(seen.size+' tasks')
}
