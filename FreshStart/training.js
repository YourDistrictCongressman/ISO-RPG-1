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
  basics.stage===1?'Right-click the gold square to move. Hold Shift to queue the bullseye and the exit.':'Right-click the bullseye to attack.';
 return [
  d.inCover?'Right-click the enemy to fire.':'Low walls are half cover. Tall walls are full cover. Right-click the low wall.',
  'Press G, then click the gold ring to throw over the wall.',
  'Right-click the gold ring with your rifleman to get around the enemy’s cover.',
  'Press O for Overwatch. You hold still, react faster and shoot straighter.',
  'Move your wounded rifleman back to the gold ring. The medic heals anyone close by.',
  d.moveNow?'Select your rifleman and move him up to the gold circle to flank and take him out.':'Select your machine gunner and fire on the enemy machine gunner. Units under fire become suppressed, less accurate and slow to switch targets.',
  d.started?'Select only the tank and right-click the gold ring. Your men shoot better when it stops.':'Select each rifleman and right-click the tank to follow behind it.',
  'Break the wall: Ctrl + right-click it with the tank, or throw a grenade at it. Then take out the guard.'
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
 return [d.started&&lead.slot&&lead.firstShot!=null,clear&&lead.frags<fragLimit(lead),clear,d.first!=null,lead.healed,clear,
  alive(lead)&&D(lead.p,V(d.x,d.z-18))<2&&d.units.some(u=>!u.enemy&&u.firstShot!=null),d.props[0]?.destroyed&&clear][drills.indexOf(d)]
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
