'use strict';
// Squad-up, everywhere but the tutorial. U ties the selected units into one squad. A click on anyone then selects all of them, and they move in a shape, facing the way
// they are going. Double-click, Tab or a roster button still picks one soldier.
//
// A squad is {n, shape, together, watch, dir}, shared by its members as u.squadUp. Hold
// Fire and Spread out stay on the soldiers, and their buttons act on the whole squad.
const squadShapes=['Wedge','Line','Column'];
// A new squad starts with whatever was set last.
const squadSetup={shape:'Wedge',together:true,watch:false};
const canSquadUp=()=>!tutorial;
const squadmates=u=>u.squadUp?team().filter(v=>v.squadUp===u.squadUp):[u];
const withSquad=list=>[...new Set(list.flatMap(squadmates))];
// The squad, when the list is exactly one whole squad.
function wholeSquad(list=chosen()){
 const s=list[0]?.squadUp;
 return s&&list.every(u=>u.squadUp===s)&&squadmates(list[0]).length===list.length?s:null
}
function toggleSquad(){
 if(!canSquadUp())return;
 const list=chosen(),s=list[0]?.squadUp,whole=wholeSquad(list);
 if(s&&list.every(u=>u.squadUp===s)){
  for(const u of list)u.squadUp=null;
  say(whole?'Squad '+s.n+' split up.':'Out of squad '+s.n+'.')
 }else{
  if(list.length<2)return say('Select two or more units to squad up.');
  const used=new Set(selectableUnits().filter(u=>!list.includes(u)).map(u=>u.squadUp?.n));
  // Ambush already has squads 1 to 4. One of them keeps its number, and any other mix counts on from 5.
  const id=ambush&&list.every(u=>u.squad===list[0].squad)&&list[0].squad;
  let n=id&&!used.has(id)?id:ambush?5:1;while(used.has(n))n++;
  const squad={n,...squadSetup,dir:null};
  for(const u of list)u.squadUp=squad;
  say('Squad '+n+' formed · '+list.length+' units')
 }
 report('click');refresh()
}
// One man on his own is not a squad, whether the rest left or fell.
function endLoneSquads(){for(const u of team())if(u.squadUp&&squadmates(u).length<2)u.squadUp=null}
function setSquad(key,value){
 const s=wholeSquad();if(!s)return;
 s[key]=squadSetup[key]=value;
 if(key==='shape')reshape(chosen());
 refresh()
}
function nextShape(){
 const s=wholeSquad();if(s)setSquad('shape',squadShapes[(squadShapes.indexOf(s.shape)+1)%squadShapes.length])
}
// A squad in the open takes its new shape on the spot, or on the way if it is walking.
// Anyone in cover, on Overwatch or busy keeps his place until the next order.
function reshape(list){
 if(planning())return;
 const s=list[0].squadUp,walking=list.some(u=>u.path[0]?.march?.squad===s);
 if(list.some(u=>u.slot||u.watch||u.toss||u.aid||u.focus||u.climb||u.tower||u.path.some(q=>q.march?.squad!==s||q.march!==u.path[0].march)))return say(s.shape+' on the next move.');
 order(walking?s.goal.clone():list.reduce((a,u)=>a.add(u.p),V(0,0)).divideScalar(list.length),null,false)
}
function squadButtons(button,list){
 if(!canSquadUp())return;
 const s=wholeSquad(list);
 if(!s){
  const leaving=list[0].squadUp&&list.every(u=>u.squadUp===list[0].squadUp);
  if(leaving||list.length>1)button(leaving?'U  Leave squad':'U  Squad up',toggleSquad).title=leaving?'Take the selected units out of their squad.':'Tie the selected units together. They are selected and moved as one.';
  return
 }
 button('U  Split squad '+s.n,toggleSquad,true).title='Turn this squad back into separate units.';
 button('Y  Shape: '+s.shape,nextShape).title='Wedge, line or column. Medics and the Commander stay at the back.';
 button('Same speed',()=>setSquad('together',!s.together),s.together).title='Everyone walks at a pace that gets the whole squad there at the same time.';
 button('Overwatch when stopped',()=>setSquad('watch',!s.watch),s.watch).title='This squad goes on Overwatch by itself whenever it stops.'
}
// Where everyone goes for a move to p, in the form marchFormation uses.
function squadFormation(list,p,queue,s){
 const start=u=>legStart(u,queue);
 const middle=list.reduce((a,u)=>a.add(start(u)),V(0,0)).divideScalar(list.length);
 // A step too short to have a direction keeps the last one.
 let dir=p.clone().sub(middle);dir.y=0;
 if(dir.length()<1)dir=s.dir?.clone()||V(0,-1);
 dir.normalize();
 const side=V(dir.z,-dir.x),gap=list.some(u=>u.spreadOut)?2.6:1.28,back=u=>rearRank(u)||u.role==='commander';
 const tanks=list.filter(u=>u.tank),foot=list.filter(u=>!u.tank),rear=foot.filter(back),line=foot.filter(u=>!back(u)),offsets=new Map();
 // Hand out places in the order the men already stand, so that they do not cross.
 const place=(men,spots)=>{
  const along=s.shape==='Column'?dir:side,i=s.shape==='Column'?1:0,sign=i?-1:1;
  spots.sort((a,b)=>sign*(a[i]-b[i]));
  men.sort((a,b)=>start(a).dot(along)-start(b).dot(along)).forEach((u,j)=>offsets.set(u,spots[j]))
 };
 const row=(n,depth,wide)=>Array.from({length:n},(_,i)=>[(i-(n-1)/2)*wide,depth]),file=(n,depth,step)=>Array.from({length:n},(_,i)=>[0,depth+i*step]);
 // Places are [to the right, back]. Tanks lead, then the front men, then the rear.
 const column=s.shape==='Column',hull=tkEnd(3.2);
 let depth=0;
 if(tanks.length){place(tanks,column?file(tanks.length,0,tkEnd(4.6)):row(tanks.length,0,tkSide(2.4)));depth=(column?(tanks.length-1)*tkEnd(4.6):0)+hull}
 if(column){place(line,file(line.length,depth,gap));place(rear,file(rear.length,depth+line.length*gap,gap))}
 else if(s.shape==='Line'){place(line,row(line.length,depth,gap));place(rear,row(rear.length,depth+(line.length?Math.max(2.3,gap):0),gap))}
 else{
  place(line,line.map((_,i)=>{const k=Math.ceil(i/2);return [(i%2?1:-1)*k*gap,depth+k*gap]}));
  place(rear,file(rear.length,depth+(line.length?(Math.floor(line.length/2)+1)*gap:0),gap))
 }
 const deep=[...offsets.values()].map(o=>o[1]),center=(Math.min(...deep)+Math.max(...deep))/2;
 for(const [u,[x,z]] of offsets)offsets.set(u,side.clone().multiplyScalar(x).addScaledVector(dir,center-z));
 return {offsets,dir,side,line,gap:Math.max(2.3,gap),squad:s}
}
// Same speed: whoever has the longest walk left sets the time, and the rest fill it.
function squadPace(u,march,top){
 const left=v=>{let n=0,a=v.p;for(const b of v.path){n+=D(a,b);a=b}return n};
 let time=0;
 for(const v of march.offsets.keys())if(alive(v)&&v.path[0]?.march===march)time=Math.max(time,left(v)/(v.tank?tankTopSpeed:infantrySpeed(v)));
 return clamp(left(u)/(time||1),top*.35,top)
}
// Several groups sent to open ground at once go side by side, each in its own shape: who goes
// where, or null when the order is an ordinary one.
function squadParts(p,target,queue,list){
 if(target||p.line||p.coverTank||p.tower||wholeSquad(list)||!list.some(u=>u.squadUp)||coverPlan(p,list).length)return null;
 const groups=new Map();
 for(const u of list){const key=u.squadUp||0;groups.set(key,[...groups.get(key)||[],u])}
 if(groups.size<2)return null;
 const middle=men=>men.reduce((a,u)=>a.add(legStart(u,queue)),V(0,0)).divideScalar(men.length);
 const dir=p.clone().sub(middle(list));dir.y=0;if(!dir.lengthSq())dir.z=-1;dir.normalize();
 const side=V(dir.z,-dir.x);
 const parts=[...groups].map(([s,men])=>{
  const xs=s?[...squadFormation(men,p,queue,s).offsets.values()].map(o=>o.dot(side)):[Math.sqrt(men.length)*.7,-Math.sqrt(men.length)*.7];
  return {men,at:middle(men).dot(side),wide:Math.max(...xs)-Math.min(...xs)+2.4}
 }).sort((a,b)=>a.at-b.at);
 let x=-parts.reduce((n,g)=>n+g.wide,0)/2;
 for(const g of parts){const q=p.clone().addScaledVector(side,x+g.wide/2);g.p=groundV(q.x,q.z);x+=g.wide}
 return parts
}
// Returns true when it has given the orders itself.
function orderSquads(p,target,queue){
 const parts=squadParts(p,target,queue,chosen());if(!parts)return false;
 const before=acting;
 try{for(const g of parts){acting=g.men;order(g.p,null,queue)}}
 finally{acting=before}
 refresh();return true
}
// The places a squad will take, shown under the pointer.
function squadPreview(p,list){
 const s=wholeSquad(list);if(!s||outOfPlay(p)>boundSlack)return;
 for(const [u,o] of squadFormation(list,p,keys.shift,s).offsets)spotMark(groundV(p.x+o.x,p.z+o.z),u.tank)
}
// The squad's number, on the left of the health bar.
function squadBadge(u,x,y){
 chip(x-7,y-7,14,14,u.selected?'#ffc22e':'#1b1a16d9',3);
 ctx.fillStyle=u.selected?'#241909':'#ffc22e';ctx.font='bold 11px Segoe UI';ctx.textAlign='center';ctx.fillText(u.squadUp.n,x,y+4)
}
