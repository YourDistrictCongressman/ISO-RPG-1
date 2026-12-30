// Squad training. One sergeant per drill, in this order. Every pen can be reset and
// replayed at any time without touching the progress in the mission log.
const basics={name:'Field basics',x:-52,z:-29,walls:[],stage:0};
const course=[basics,...[0,1,3,4,2,5,6,7].map(i=>drills[i])];
const reportRadius=4;
// live is the drill the sergeant is coaching. lesson is how far the course has come.
let lesson=0,passed=false,reporting=true,live=null,practiceMark,exitMark,shotDone=false,nearbyStaff;
function staff(){return course[lesson]}
function trainingObjectives(){return course.map(d=>[d.name,!!d.passed])}
function trainingTip(d=live||staff()){
 if(d===basics)return basics.atExit?'Press C to '+(kids?'blow bubbles':'smoke a cigar')+' and heal. Combat cuts it short.':
  !basics.stage?'Left-click the wounded Commander.':
  shotDone?'Right-click the green square to exit.':
  basics.stage===1?'Right-click the gold square to move. Right-click the range target to attack. To give several orders at once, hold Shift and right-click the gold square, then the range target, then the green exit.':'Right-click the range target to attack.';
 return [
  d.inCover?'Right-click the enemy and take him out.':'Low walls are half cover. Tall walls are full cover. Click your rifleman, then right-click the low wall.',
  'Click your rifleman. Press G, then click the gold ring to throw over the wall.',
  'Click your rifleman, then right-click the gold ring to get around the enemy’s cover and take him out.',
  'Click your rifleman, then press O for Overwatch. You hold still, react faster and shoot straighter.',
  d.mopUp?'He is patched up. Now take out the enemy.':'Click your wounded rifleman, then right-click the gold ring. The medic heals anyone close by.',
  d.moveNow?'Select your rifleman and move him up to the gold circle to flank and take him out.':'Select your machine gunner and fire on the enemy machine gunner. Units under fire become suppressed, less accurate and slow to switch targets.',
  d.mopUp?'The tank holds here. Take out both gunners with your riflemen.':d.started?'Select only the tank and right-click the gold ring. Your men shoot better when it stops.':'Select each rifleman and right-click the tank to follow behind it.',
  'Pick the tank or the rifleman to break the wall. Ctrl + right-click it with the tank, or press G and throw a grenade over it. Then take out the guard.'
 ][drills.indexOf(d)]
}
function escortsReady(){
 const [tank,...team]=drills[6].units;
 return team.filter(u=>alive(u)&&u.slot?.b.tank===tank&&u.sheltered).length
}
// The sergeant the Commander should walk to, if any.
function expectedStaff(){
 return reporting?staff():passed?course[lesson+1]:live!==staff()?staff():null
}
function callOver(d){
 if(insert)return;
 const home=focus.clone(),size=zoom;
 d.guide.calling=true;
 cutaway(1.95,t=>{
  const k=smooth(t/.48)*smooth((1.95-t)/.48);
  focus.lerpVectors(home,d.guide.p,k);
  zoom=size+(12-size)*k
 },()=>{d.guide.calling=false})
}
function reportToStaff(){
 const h=ridge.hero,p=(expectedStaff()||staff()).guide.p;
 activeDrill=null;select([h]);order(V(p.x+1.4,p.z+1.2),null,false);
 rangeView(h.p.clone().lerp(p,.5),Math.max(18,D(h.p,p)+7),Math.PI/2)
}
// Open a drill for the course, or replay one. Only the first run counts.
function beginDrill(d,reset=true){
 live=d;d.open=true;
 if(d===staff()&&!passed)reporting=false;
 activeDrill=null;
 practiceMark.visible=exitMark.visible=false;
 if(d===basics){
  const h=ridge.hero;
  if(reset){
   takeControl(h);if(h.toss)endThrow(h);
   if(h.recovery){h.recovery.end=clock;recover(h)}
   h.hp=h.max/2;h.readyAt=0;basics.atExit=basics.done=false;basics.stage=0;
   h.p.copy(d.guide.p).add(V(1.4,1.2));h.climb=null;h.slot=null;
   d.target.hp=d.target.max;d.target.model.rotation.x=0;
   shotDone=false;h.orders=[];h.focus=h.aware=null;h.path=[]
  }
  exitMark.visible=!basics.done&&basics.stage>0;practiceMark.visible=!basics.done&&basics.stage===1;
  select(basics.stage?[h]:[]);
  rangeView(V(basics.x-1.5,-25),Math.max(18,30*height/width),Math.PI/2)
 }else{if(reset)d.done=false;openDrill(d,reset)}
 if(!d.done)instructorLine(d,trainingTip(d))
}
function nextLesson(){
 if(!passed||lesson===course.length-1)return;
 lesson++;passed=false;reporting=true;
 reportToStaff()
}
// What each drill needs besides the fight itself.
function coach(d){
 const [lead,runner,foe]=d.units;
 if(d===drills[0]&&!d.started){
  const ready=!!lead.slot&&d.props.includes(lead.slot.b)&&lead.slot.normal.z>0&&!lead.path.length&&D(lead.p,lead.slot.p)<.25;
  if(ready&&!d.inCover){d.inCover=true;instructorLine(d,trainingTip(d))}
  d.inCover=ready
 }
 if(d===drills[5]&&d.started){
  if(!d.moveNow&&suppressed(foe)){d.moveNow=true;instructorLine(d,trainingTip(d))}
  // The gunners trade misses until the rifleman sets off. The enemy keeps his
  // eyes on the gunner until the rifleman is beside him.
  if(d.duel&&runner.path.length)d.duel=false;
  if(alive(foe))foe.focus=d.boundHP==null&&alive(lead)?lead:null
 }
 if(d===drills[6]&&!d.started&&escortsReady()===3){startDrill(d);instructorLine(d,trainingTip(d));refresh()}
}
// Nobody in the Suppression drill drops out before the flank is reached.
function trainingFloor(u,power){
 const d=drills[5];
 if(u.station!==d)return power;
 return u.enemy?d.boundHP==null?Math.min(power,Math.max(0,u.hp-60)):power:Math.min(power,Math.max(0,u.hp-65))
}
function drillDone(d){
 if(d===basics)return basics.atExit&&ridge.hero.hp>ridge.hero.max/2;
 const lead=d.units[0],clear=d.units.every(u=>!u.enemy||!alive(u));
 // The skill comes first, and no drill is over while an enemy is standing.
 const skill=[d.started,lead.frags<fragLimit(lead),true,d.first!=null,lead.healed,true,
  alive(lead)&&D(lead.p,V(d.x,d.z-18))<2,d.props[0]?.destroyed][drills.indexOf(d)];
 if(skill&&!clear&&!d.mopUp&&[drills[4],drills[6]].includes(d)){d.mopUp=true;instructorLine(d,trainingTip(d))}
 return skill&&clear
}
function trainingTick(){
 const h=ridge.hero;
 if(h.orders?.length&&!h.path.length&&!h.climb&&!h.focus&&!h.toss){
  const {p,target}=h.orders.shift();
  if(!target||alive(target))order(p,target,false,h)
 }
 const previous=nearbyStaff;
 nearbyStaff=course.find(s=>D(h.p,s.guide.p)<reportRadius);
 const next=expectedStaff();
 if(next&&nearbyStaff&&(nearbyStaff!==previous||reporting)){
  if(nearbyStaff===next){
   if(passed){lesson++;passed=false}
   beginDrill(next,next!==live&&!next.started);return
  }
  if(nearbyStaff!==previous)callOver(next)
 }
 const d=live;
 if(!d||d.done)return;
 if(d===basics){
  if(!basics.stage&&h.selected||basics.stage===1&&D(h.p,practiceMark.position)<1.35){
   basics.stage++;practiceMark.visible=basics.stage===1;exitMark.visible=true;
   instructorLine(d,trainingTip());sound(760,.045,.16);refresh();return
  }
  if(shotDone&&!basics.atExit&&D(h.p,exitMark.position)<1.35){
   basics.atExit=true;exitMark.visible=false;
   if(h.hp<=h.max/2)instructorLine(d,trainingTip())
  }
 }else{
  coach(d);
  const red=d.units.filter(u=>!u.enemy);
  if(!red.some(alive)||d===drills[4]&&!alive(red[0])||d===drills[3]&&d.started&&d.first==null&&d.units.some(u=>u.enemy&&alive(u)&&!u.path.length)){
   if(!d.lost){d.lost=true;instructorLine(d,'Click Reset to try again.')}
   return
  }
 }
 if(!drillDone(d))return;
 d.done=true;exitMark.visible=practiceMark.visible=false;
 if(d===staff()&&!passed){d.passed=passed=true;sound(760,.045,.16)}
 const last=course.every(s=>s.passed);
 instructorLine(d,last?'Feel free to click reset and retry any drill.':expectedStaff()?'Done. Report to the next sergeant.':'Done.','last');
 refresh()
}
// The one thing to click next, wherever the drill has got to.
function nextClick(){
 const h=ridge.hero,left=u=>({p:u.p,rise:u.tank?tk(3.1):2.3,text:'CLICK'}),right=(p,rise=.3,text='RIGHT-CLICK')=>({p,rise,text});
 const key=(k,text)=>{const b=[...$('abilities').children].find(b=>b.textContent.trim().startsWith(k+' ')||b.dataset?.key===k||k==='C'&&b.id==='recover');return b?{button:b,text}:null};
 const alone=u=>u.selected&&!team().some(v=>v!==u&&v.selected),via=(u,step)=>alive(u)?alone(u)?step:left(u):null;
 const next=expectedStaff();
 if(next&&(!live||live.done||reporting)){
  if(h.path.length)return null;
  return h.selected?{...right(V(next.guide.p.x+1.4,next.guide.p.z+1.2)),at:next.guide}:left(h)
 }
 const d=live;
 if(!d||d.done||d.lost)return null;
 if(d===basics){
  if(!basics.stage||!h.selected)return left(h);
  if(h.path.length||h.focus||h.recovery)return null;
  if(basics.stage===1)return right(practiceMark.position);
  if(!shotDone)return right(d.target.p,2.3);
  return basics.atExit?key('C','PRESS C'):right(exitMark.position)
 }
 const [a,b]=d.units,foe=d.units.find(u=>u.enemy&&alive(u)),mark=d.mark&&V(d.x+d.mark[0],d.z+d.mark[1]);
 if(d.mopUp){
  const men=d.units.filter(u=>!u.enemy&&!u.tank&&alive(u)&&u.role!=='medic');
  if(!foe||men.some(u=>u.focus))return null;
  return men.some(u=>u.selected)&&!d.units.some(u=>u.tank&&u.selected)?right(foe.p,2.3):men.length?left(men[0]):null
 }
 switch(drills.indexOf(d)){
  case 0:return a.path.length||a.focus?null:via(a,d.inCover?foe&&right(foe.p,2.3):right(V(d.props[0].x,d.props[0].z),1));
  case 1:return a.toss&&!grenading?null:grenading?{p:mark,rise:.3,text:'CLICK'}:via(a,key('G','PRESS G'));
  case 2:return b.path.length||D(b.p,mark)<1.3?null:via(b,right(mark));
  case 3:return a.watch?null:via(a,key('O','PRESS O'));
  case 4:return a.path.length||D(a.p,mark)<1.6?null:via(a,right(mark));
  case 5:if(!d.moveNow)return a.focus?null:via(a,foe&&right(foe.p,2.3));return b.path.length||D(b.p,mark)<1.5?null:via(b,right(mark));
  case 6:{
   if(d.started)return a.path.length||D(a.p,mark)<2?null:via(a,right(mark));
   const man=d.units.slice(1,4).find(u=>alive(u)&&u.slot?.b.tank!==a);
   return man?man.selected&&!a.selected?right(a.p,3.1,window.touchText?'HOLD':undefined):left(man):null
  }
  case 7:{
   const tank=d.units.find(u=>u.tank&&!u.enemy),wall=d.props[0];
   if(!wall.destroyed){
    if(tank.forced||a.toss&&!grenading)return null;
    if(grenading)return {p:mark,rise:.3,text:'CLICK'};
    if(alive(tank)&&tank.selected)return right(V(d.x,d.z),2.3,'CTRL + RIGHT-CLICK');
    if(alive(a)&&a.selected)return key('G','PRESS G');
    // Either man will do, so both get an arrow.
    return alive(tank)?{...left(tank),also:alive(a)?left(a):null}:left(a)
   }
   return foe&&!a.focus&&!tank.focus?a.selected||tank.selected?right(foe.p,2.3):left(tank):null
  }
 }
 return null
}
// A bouncing arrow over the next thing to click, or at the edge when it is out of view.
function clickArrow({p,rise,text,button,top}){
 let x,y;
 if(button){const r=button.getBoundingClientRect();x=r.left+r.width/2;y=(top??r.top)-3}
 else [x,y]=at(p,rise);
 let turn=0;
 const brief=$('brief').getBoundingClientRect(),under=!button&&x-70<brief.right&&y-72<brief.bottom&&x>40&&y>40;
 if(under){[x,y]=at(p,-.15);y+=6;turn=Math.PI}
 else if(!button&&(x<60||x>width-60||y<110||y>height-70)){
  const cx=width/2,cy=height/2,k=Math.min((width/2-70)/Math.abs(x-cx||1),(height/2-120)/Math.abs(y-cy||1));
  turn=Math.atan2(y-cy,x-cx)-Math.PI/2;x=cx+(x-cx)*k;y=cy+(y-cy)*k
 }
 // A button sits in a corner, so its arrow grows with the window.
 const big=button?Math.max(1,height/800):1,hop=7+6*Math.sin(performance.now()*.0065);
 ctx.save();ctx.translate(x,y);ctx.rotate(turn);ctx.scale(big,big);ctx.translate(0,-hop);
 ctx.beginPath();for(const [a,b] of [[0,0],[17,-20],[7,-20],[7,-42],[-7,-42],[-7,-20],[-17,-20]])ctx.lineTo(a,b);ctx.closePath();
 ctx.fillStyle='#ffc22e';ctx.strokeStyle='#241909';ctx.lineWidth=3;ctx.lineJoin='round';ctx.stroke();ctx.fill();ctx.restore();
 ctx.save();ctx.font='bold '+Math.round(13*big)+'px Segoe UI';ctx.textAlign='center';
 const w=(ctx.measureText(text).width||80)+16,tall=22*big,ty=under?y+hop+58:turn?y:y-(hop+56)*big;
 ctx.fillStyle='#241909ee';const lx=clamp(x,w/2+4,width-w/2-4);ctx.fillRect(lx-w/2,ty-12*big,w,tall);ctx.fillStyle='#ffd45e';ctx.fillText(text,lx,ty+4*big);ctx.restore()
}
// Finished pens go dark until they are reset. The soldiers in them stay on show.
function trainingFog(){
 const n=256,span=160,data=new Uint8Array(n*n*3).fill(255),map=new T.DataTexture(data,n,n,T.RGBFormat);
 map.minFilter=map.magFilter=T.LinearFilter;map.generateMipmaps=false;map.needsUpdate=true;
 sightMap.value=map;sightSpan.value=span;fogObject(scene);
 let shown='';
 return ()=>{
  const dark=course.filter(d=>d.passed&&d.done),key=dark.map(d=>d.name).join();
  if(key===shown)return;shown=key;data.fill(255);
  const cell=v=>Math.round((v/span+.5)*n);
  for(const d of dark)for(let j=cell(d.z-(d.length?28:8));j<=cell(d.z+8);j++)data.fill(0,(j*n+cell(d.x-5.8))*3,(j*n+cell(d.x+5.8)+1)*3);
  map.needsUpdate=true
 }
}
