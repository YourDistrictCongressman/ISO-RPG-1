'use strict';
// Squad control pens: a row on the south side of the test range that teaches the newer
// controls one step at a time. A pen is an ordinary drill with a list of steps.
//  say    what to do. The instructor says it and the mission panel shows it (text, or a function of the drill)
//  at     where the gold arrow goes. It points at who to select and never selects for you
//  done   true once the step is finished. The next step starts on the same tick
//  enter  runs once when the step starts
//  fail   returns a reason when the pen has to be reset
// Pens with enemies end when the enemies are dead. The rest end with their last step.
// `mouse` pens use controls that fingers do not have, so phones leave them out.
// The squad-up pens (squads.js) have a row of their own behind it.
const pensZ=36,squadPensZ=56;
{
 const red=d=>d.units.filter(u=>!u.enemy&&alive(u)),foes=d=>d.units.filter(u=>u.enemy&&alive(u));
 const spot=(d,x,z)=>V(d.x+x,d.z+z),still=list=>list.every(u=>!u.path.length&&!u.climb);
 const near=(list,p,r)=>list.every(u=>D(u.p,p)<r);
 const click=u=>({p:u.p,rise:2.3,text:chosen().length?'SHIFT + CLICK':'CLICK'});
 const right=(p,rise=.3,text='RIGHT-CLICK')=>({p,rise,text});
 const middle=list=>list.reduce((a,u)=>a.add(u.p),V(0,0)).divideScalar(list.length||1);
 // The whole team, then whatever comes next.
 const all=(d,next)=>red(d).every(u=>u.selected)?next:{p:middle(red(d)),rise:2.6,text:'PRESS F'};
 const only=(list,next)=>chosen().some(u=>!list.includes(u))?{...click(list[0]),text:'CLICK'}:list.some(u=>!u.selected)?click(list.find(u=>!u.selected)):next;
 const press=(name,text)=>{const b=[...$('abilities').children].find(b=>b.textContent.includes(name));return b?{button:b,text}:null};
 const fight=(d,p=foes(d)[0]?.p)=>p&&!red(d).some(u=>u.focus)?all(d,right(p,2.3)):null;
 const closest=list=>Math.min(...list.flatMap((u,i)=>list.slice(i+1).map(v=>D(u.p,v.p))));
 const shotFired=d=>red(d).some(u=>u.ammo<capacity(u)||u.reload);
 const everyone=n=>({say:'Select all '+n+'. Press F, or drag a box around them.',at:d=>all(d),done:d=>red(d).every(u=>u.selected)});
 const strip=(d,x,z,w)=>prop(d.x+x,d.z+z,.03,w,.16,.02,0xffb129);
 const queued=(kind,units,p)=>running.length>0||planned.some(s=>s.kind===kind&&units.every(u=>s.units.includes(u))&&(!p||D(s.p,p)<2));
 const pair=(d,i)=>red(d).filter(u=>d.units.indexOf(u)>>1===i);
 // He stands there with the grenade ready. The hands-on part is the player's own G throw,
 // without the aiming, which stays the player's.
 const armed=d=>{const u=foes(d)[0];if(!u.toss){equipThrow(u);thrower=null;grenading=false}};
 const early=d=>shotFired(d)||!foes(d).length?'Too early. Spread out and let him throw first.':null;
 // Leaving queue mode by accident should not leave the player stuck.
 const pressV=onPhone?'Press V':'Press V or click the button in the bottom right';
 const queueing=(text,at)=>({
  say:()=>planMode||running.length?text:'Queueing is off. '+pressV+' to carry on. Your orders are kept.',
  at:d=>running.length?null:planMode?at(d):{button:$('planMode'),text:'PRESS V'}});
 const pens=[
  {name:'Tab + camera',mouse:true,walls:[],blue:[],red:[[-5.5,-5.5],[5.5,-5.5,'gunner'],[5.5,5.5,'medic'],[-5.5,5.5,'scout']],
   tip:'Find any soldier without hunting for him with the mouse.',win:'Tab picks the next soldier. Q and E rotate the view, the wheel zooms and Space brings it back to him.',
   steps:[
    {say:'Press Tab to select a soldier, and again for the next one. Visit all four. Shift + Tab goes backwards.',enter:d=>d.memo.tabs=new Set(),
     at:d=>({p:(chosen()[0]||red(d)[0]).p,rise:2.3,text:'PRESS TAB'}),done:d=>d.memo.tabs.size>3},
    {say:'Now slide the view away from him. Use W, A, S and D, the arrow keys, or hold the middle mouse button and move the mouse.',enter:d=>d.memo.from=focus.clone(),
     // Tab slides the view by itself, so it is measured from where that slide ends.
     at:()=>null,done:d=>{if(viewMove)d.memo.from=viewMove.point.clone();return !viewMove&&D(focus,d.memo.from)>4}},
    {say:'Press Q or E to rotate the view, and roll the scroll wheel to zoom in and out. Try both.',enter:d=>Object.assign(d.memo,{goalAngle,zoom}),
     at:()=>null,done:d=>goalAngle!==d.memo.goalAngle&&Math.abs(zoom-d.memo.zoom)>1},
    {say:'Press Space to center the view on the selected soldier.',
     at:()=>chosen()[0]&&{p:chosen()[0].p,rise:2.3,text:'PRESS SPACE'},done:()=>!grab&&chosen().length>0&&D(focus,chosen()[0].p)<.6}]},
  {name:'Group cover',walls:[[-1,1,4.2],[3.6,1.6,1.7],[-2.4,-5,2.6],[2,-5,2.6]],red:[[-2.4,6],[-1.2,6],[0,6],[1.2,6],[2.4,6]],blue:[[-2.4,-5.64],[2,-5.64]],
   tip:'A group sent to a wall stays on the side you click. Whoever does not fit takes cover next to it or waits behind.',win:'Both down. Click the side you want, and the whole group uses that side.',
   steps:[everyone(5),
    {say:'Right-click the ground on the far side of the long wall, the side facing the SSF. Everyone goes to the side you click.',
     at:d=>all(d,right(spot(d,-1,.2))),done:d=>still(red(d))&&red(d).every(u=>u.p.z<d.z+1)&&near(red(d),spot(d,-1,-1),7)},
    {say:'They are exposed there. Now right-click the near side. Anyone the wall has no room for takes the short wall or waits behind.',
     at:d=>all(d,right(spot(d,-1,1.8))),done:d=>still(red(d))&&red(d).every(u=>u.p.z>d.z+1)&&red(d).filter(u=>u.slot).length>2},
    {say:'Everyone is behind cover. Right-click an SSF rifleman to open fire.',at:d=>fight(d),done:d=>!foes(d).length}]},
  {name:'Line up',mouse:true,walls:[],blue:[],red:[[-1.8,6],[-.6,6],[.6,6],[1.8,6],[-.6,7],[.6,7]],build:d=>{strip(d,0,1,10);strip(d,0,-4,2.8)},
   tip:'Draw the line you want your men to stand on.',win:'A long line puts every gun in front. A short one makes ranks. Hold Shift while you draw to add a line as the next waypoint.',
   steps:[everyone(6),
    {say:'Hold the right mouse button at one end of the long gold line, drag to the other end and let go.',
     at:d=>all(d,{...right(spot(d,-5,1),.3,'HOLD RIGHT, DRAG'),also:right(spot(d,5,1),.3,'LET GO')}),
     done:d=>{const l=red(d),x=l.map(u=>u.p.x);return still(l)&&l.every(u=>Math.abs(u.p.z-d.z-1)<.8)&&Math.max(...x)-Math.min(...x)>6.5}},
    {say:'Now drag along the short line. There is no room for one row, so they form ranks behind it.',
     at:d=>all(d,{...right(spot(d,-1.4,-4),.3,'HOLD RIGHT, DRAG'),also:right(spot(d,1.4,-4),.3,'LET GO')}),
     done:d=>{const l=red(d);return still(l)&&l.every(u=>Math.abs(u.p.x-d.x)<2.4&&u.p.z>d.z-5&&u.p.z<d.z)&&l.filter(u=>u.p.z<d.z-3.3).length>1}}]},
  {name:'Spread out',walls:[],blue:[[0,-4.4]],red:[[-1.2,2.4],[0,2.4],[1.2,2.4],[-1.2,3.6],[0,3.6],[1.2,3.6]],rings:[[0,-4.4]],blast:true,
   tip:'That SSF rifleman has a grenade in his hand. Men standing close together all get hit by one blast.',
   win:'Spread out for grenades and tanks. Press X once more to bunch up for small cover. Try the two Blast buttons to compare.',
   steps:[{...everyone(6),enter:armed,fail:early},
    {say:'Your men are bunched up. Press X to open the gaps before he throws.',at:d=>all(d,press('Spread out','PRESS X')),fail:early,done:d=>red(d).every(u=>u.spreadOut)&&still(red(d))&&closest(red(d))>2},
    {say:d=>d.memo.fell?d.memo.report:'Grenade! Watch how many are inside the ring.',at:()=>null,
     enter:d=>{armed(d);d.memo.p=middle(red(d));d.memo.toss=foes(d)[0].toss;d.memo.toss.goal=d.memo.p.clone()},
     draw:d=>{if(!d.memo.fell){groundRing(d.memo.p,outer,'#ff6849',true);groundRing(d.memo.p,inner,'#ff6849')}},
     fail:d=>d.memo.fell?!red(d).length&&d.memo.report:early(d),
     done:d=>{
      const m=d.memo;
      if(!m.fell&&m.toss.launched&&!shots.some(s=>s.m===m.toss.m)){
       m.fell=clock;m.report=(d.units[0].spreadOut?'Spread out: ':'Bunched up: ')+red(d).length+' of 6 still standing.'
      }
      return m.fell&&red(d).length>0&&clock>m.fell+3}},
    {say:d=>d.memo.report+' Now right-click the rifleman who threw it.',at:d=>fight(d),done:d=>!foes(d).length}]},
  {name:'Hold Fire',rangeLine:true,walls:[[0,2.5,5]],red:[[-1.4,3.14],[0,3.14],[1.4,3.14]],blue:[[-4.2,-4],[-5.4,-4.4],[-6.6,-4]],rings:[[1,-4]],
   tip:'Hold Fire means your men will only fire if fired upon. Use it to set an ambush.',win:'Patrol down. Hold Fire is for ambushes and for sneaking past. Two amber bars mark anyone on Hold Fire.',
   steps:[everyone(3),
    {say:'Press H. With Hold Fire on they keep quiet unless they are shot at. The dashed line shows how far they can shoot.',
     at:d=>all(d,press('Hold Fire','PRESS H')),fail:d=>shotFired(d)?'Too early.':null,done:d=>red(d).every(u=>u.passive)},
    {say:'A patrol is coming. Let all three walk to the gold ring.',at:()=>null,
     enter:d=>{startDrill(d);foes(d).forEach((u,i)=>{u.holdFire=true;u.path=[spot(d,2-i*1.2,u.p.z-d.z)]})},
     fail:d=>shotFired(d)?'Too early. The patrol was not in the open yet.':null,done:d=>still(foes(d))},
    {say:'Now! Press H once more to turn Hold Fire off, and everyone fires at once.',
     at:d=>red(d).some(u=>u.passive)?all(d,press('Hold Fire','PRESS H')):null,
     done:d=>{if(shotFired(d))for(const u of foes(d))u.holdFire=false;return !foes(d).length}}]},
  {name:'Auto watch',walls:[[-4,-1.5,5.6,2.2]],red:[[3.2,6.2],[4.4,6.2],[5.6,6.2]],blue:[[-5.6,-3.4],[-4.2,-3.4]],rings:[[1.5,4]],
   tip:'With Auto Overwatch on, a soldier who stands still for a second goes on Overwatch without being told.',
   win:'Both down. Auto Overwatch belongs to the soldiers you switch it on for. Settings can start everyone with it.',
   steps:[everyone(3),
    {say:'Click Auto Overwatch. It changes only the soldiers you have selected.',at:d=>all(d,press('Auto Overwatch','CLICK')),done:d=>red(d).every(autoOn)},
    {say:d=>red(d).every(autoOn)?'Right-click the gold ring, then wait. A second after they stop, OW appears above them.':'Auto Overwatch is off for someone. Select all three and click it again.',
     at:d=>red(d).every(autoOn)?still(red(d))&&near(red(d),spot(d,1.5,4),2.6)?null:all(d,right(spot(d,1.5,4))):all(d,press('Auto Overwatch','CLICK')),
     done:d=>near(red(d),spot(d,1.5,4),2.6)&&red(d).every(onWatch)},
    {say:'Two SSF are coming around the wall. Do nothing. Your men hold still and react at once.',at:()=>null,
     enter:d=>{startDrill(d);foes(d).forEach((u,i)=>u.path=[spot(d,.6,-3.4),spot(d,3-i*1.3,-2.6)])},done:d=>!foes(d).length}]},
  {name:'Order queue',walls:[[-1.6,-2.7,2.4],[1.6,-2.7,2.4]],red:[[-5.4,5.5],[-4.2,5.5],[4.2,5.5],[5.4,5.5]],blue:[[-1.6,-3.34],[1.6,-3.34]],rings:[[-5.4,-3.6],[5.4,-3.6]],
   tip:'Write the plan first, then start everyone at the same moment.',win:'Both down. Use the queue when two groups have to move together.',
   steps:[
    {say:pressV+' to start writing orders. Nobody moves until you say so.',enter:()=>{if(planMode)togglePlan()},at:()=>({button:$('planMode'),text:'PRESS V'}),done:()=>planMode},
    ...[['top',0,-5.4],['bottom',1,5.4]].flatMap(([side,i,x])=>[
     {...queueing('Select the '+side+' two with a box or Shift + click, then right-click the '+side+' gold ring.',d=>only(pair(d,i),right(spot(d,x,-3.6)))),done:d=>queued('move',pair(d,i),spot(d,x,-3.6))},
     {...queueing('Keep the '+side+' two selected and right-click the '+side+' SSF rifleman. They attack him once they reach the ring.',d=>only(pair(d,i),right(d.units[4+i].p,2.3))),done:d=>queued('attack',pair(d,i))}]),
    {...queueing('Both plans are written. Press Enter to start everyone at once.',()=>({button:$('planRun'),text:'PRESS ENTER'})),done:()=>running.length>0},
    {say:'Both pairs move together, then attack.',at:d=>running.length||planMode?null:fight(d),done:d=>!foes(d).length}]}
 ].filter(d=>!(d.mouse&&onPhone));
 // Hands the player a squad that is already tied together, and lets go of it.
 const formed=(d,setup)=>{select(red(d));toggleSquad();Object.assign(wholeSquad(),setup);select([])};
 const anyone=(d,next)=>red(d).every(u=>u.selected)?next:{...click(red(d)[0]),text:'CLICK'};
 const half=(d,i)=>red(d).filter(u=>d.units.indexOf(u)>>2===i);
 const mine=d=>red(d)[0]?.squadUp,arrived=(d,x,z,r)=>still(red(d))&&near(red(d),spot(d,x,z),r);
 const squadPens=[
  {name:'Squad up',walls:[],blue:[],red:[[-4.5,5],[-1.5,6.2],[1,4.6],[3.4,6],[5,4.4,'medic']],rings:[[-1.5,-1.5],[4.8,-4.6]],
   tip:'Tie a group together, then select it and move it as one unit.',win:'One click takes the squad, a double-click takes one soldier, and U ties and splits it.',
   steps:[everyone(5),
    {say:onPhone?'Tap Squad up to make them a squad.':'Press U, or click Squad up in the bottom right, to make them a squad.',at:d=>all(d,press('Squad up','PRESS U')),done:d=>!!wholeSquad(red(d))},
    {say:'A squad acts as one. It keeps its shape, arrives together, and its medic stays at the back. Click any one soldier and the whole squad is selected.',enter:()=>select([]),at:d=>anyone(d),done:d=>red(d).every(u=>u.selected)},
    {say:'Right-click the big gold ring. The small rings show where each soldier will stand. Watch the medic take the back.',
     at:d=>anyone(d,right(spot(d,-1.5,-1.5))),done:d=>arrived(d,-1.5,-1.5,4.5)},
    {say:'You can still use one soldier alone without breaking up the squad. Double-click him.',at:d=>({...click(red(d)[0]),text:'DOUBLE-CLICK'}),done:()=>chosen().length===1},
    {say:'Right-click the far ring. Only he goes, and he is still in the squad.',
     at:d=>chosen().length===1?right(spot(d,4.8,-4.6)):{...click(red(d)[0]),text:'DOUBLE-CLICK'},
     done:d=>still(red(d))&&red(d).filter(u=>D(u.p,spot(d,4.8,-4.6))<1.5).length===1},
    {say:'Click any other soldier. The whole squad is selected again, with him in it.',at:d=>({...click(red(d).find(u=>!u.selected)||red(d)[0]),text:'CLICK'}),done:d=>red(d).every(u=>u.selected)},
    {say:onPhone?'To break up a squad, select it and tap Split squad.':'To break up a squad, select it and press U again. The button now says Split squad.',at:d=>anyone(d,press('Split squad','PRESS U')),done:d=>red(d).every(u=>!u.squadUp)}]},
  {name:'Squad shapes',walls:[],blue:[],red:[[0,-1.2],[-1.3,0],[1.3,0],[-2.6,1.3],[-.7,2.8,'medic'],[.7,2.8,'commander']],
   tip:'Choose how the squad stands: wedge, line or column.',win:'Wedge for open ground, column for tight places, line to bring every gun to bear. They keep the shape when they move.',
   steps:[
    {say:'These six are already a squad. Click any of them.',enter:d=>{formed(d,{shape:'Wedge',together:true,watch:false});d.memo.tried=new Set();d.memo.last='Wedge'},at:d=>anyone(d),done:d=>red(d).every(u=>u.selected)},
    {say:d=>(onPhone?'Tap the Shape button':'Press Y, or click the Shape button in the bottom right')+'. Each press switches to the next shape: line, column, then back to wedge. Try all three. '+squadShapes.map(s=>(d.memo.tried.has(s)?'✓ ':'○ ')+s).join('   '),
     at:d=>anyone(d,press('Shape','PRESS Y')),
     done:d=>{
      const m=d.memo,s=mine(d);
      // A shape counts once they are standing in it.
      if(s&&s.shape!==m.last&&still(red(d))){m.last=s.shape;m.tried.add(s.shape)}
      return m.tried.size===squadShapes.length}}]},
  {name:'Same speed',walls:[],blue:[],red:[[-5,4.4,'scout'],[-3.8,4.4],[-5,5.8,'gunner'],[-3.8,5.8,'medic']],rings:[[3.6,-3.4],[-3.8,3.8]],
   tip:'Units walk at different speeds. Same speed keeps a squad together.',win:'Leave Same speed on to arrive together. Turn it off when the fast ones should run ahead.',
   steps:[
    {say:'This squad has Same speed off. Click it, then right-click the far ring. The Scout gets there first and the machine gunner last.',
     enter:d=>formed(d,{shape:'Wedge',together:false,watch:false}),at:d=>anyone(d,right(spot(d,3.6,-3.4))),done:d=>arrived(d,3.6,-3.4,4)},
    {say:'Click Same speed in the bottom right. It lights up when it is on.',at:d=>anyone(d,press('Same speed','CLICK')),done:d=>!!mine(d)?.together},
    {say:d=>mine(d)?.together?'Right-click the near ring. Now they all arrive at the same moment.':'Same speed is off again. Click it once more.',
     at:d=>anyone(d,mine(d)?.together?right(spot(d,-3.8,3.8)):press('Same speed','CLICK')),done:d=>mine(d)?.together&&arrived(d,-3.8,3.8,4)}]},
  {name:'Squad Overwatch',walls:[[-4,-1.5,5.6,2.2]],blue:[[-5.6,-3.4],[-4.2,-3.4]],red:[[1,6.2],[2.2,6.2],[3.4,6.2],[2.2,7.2,'medic']],rings:[[1.5,4]],
   tip:'On Overwatch, soldiers hold still and shoot sooner. A squad can do that by itself every time it stops.',
   win:'Both down. The squad keeps doing this at every stop until you turn it off. Auto Overwatch is the same thing for single soldiers.',
   steps:[
    {say:'Click the squad, then click Overwatch when stopped in the bottom right.',enter:d=>formed(d,{shape:'Wedge',together:true,watch:false}),
     at:d=>anyone(d,press('Overwatch when stopped','CLICK')),done:d=>!!mine(d)?.watch},
    {say:d=>mine(d)?.watch?'Right-click the gold ring, then wait. A second after they stop, they go on Overwatch.':'Overwatch when stopped is off again. Click it once more.',
     at:d=>!mine(d)?.watch?anyone(d,press('Overwatch when stopped','CLICK')):arrived(d,1.5,4,3.5)?null:anyone(d,right(spot(d,1.5,4))),done:d=>mine(d)?.watch&&arrived(d,1.5,4,3.5)&&red(d).every(onWatch)},
    {say:'Two SSF are coming around the wall. Do nothing. The squad is already on Overwatch and shoots at once.',at:()=>null,
     enter:d=>{startDrill(d);foes(d).forEach((u,i)=>u.path=[spot(d,.6,-3.4),spot(d,3-i*1.3,-2.6)])},done:d=>!foes(d).length}]},
  {name:'Two squads',walls:[],blue:[],red:[[-5.4,4.6],[-4.2,4.6],[-5.4,5.8,'gunner'],[-4.2,5.8,'medic'],[4.2,4.6],[5.4,4.6],[4.2,5.8,'gunner'],[5.4,5.8,'medic']],rings:[[0,-2.5]],
   tip:'Run two squads side by side.',win:'Each squad answers to one click, and together they keep their own shapes.',
   steps:[
    {say:'Select the four at the top with a box or Shift + click, then press U.',at:d=>only(half(d,0),press('Squad up','PRESS U')),done:d=>!!wholeSquad(half(d,0))},
    {say:'Now select the four at the bottom and press U. That is squad 2.',at:d=>only(half(d,1),press('Squad up','PRESS U')),done:d=>!!wholeSquad(half(d,0))&&!!wholeSquad(half(d,1))},
    {say:()=>planned.length?'That order is queued. Press Enter to carry it out.':'Press F for both squads and right-click the gold ring. They go side by side, each in its own shape.',at:d=>all(d,right(spot(d,0,-2.5))),done:d=>arrived(d,0,-2.5,8)}]}
 ];
 const row=(list,x,z)=>list.forEach((d,i)=>drills.push(Object.assign(d,{x:x+17*i,z,step:0,memo:{}})));
 row(pens,-51,pensZ);row(squadPens,-42.5,squadPensZ);
}
// Set off the same blast on a bunched or a spread team.
function blastTrial(d,wide){
 openDrill(d,true);select(d.units);
 if(wide)toggleSpread();
 d.step=wide?1:2;refresh()
}
function resetPenSteps(d){
 dropPlan(d.units);d.units.forEach(cancelRun);
 d.step=0;d.entered=d.done=d.lost=false;d.memo={}
}
function penTick(){
 const d=activeDrill;if(!d?.steps||!d.units.length)return;
 penTalk(d);
 if(d.done||d.lost)return;
 const step=d.steps[d.step];
 if(!d.entered){d.entered=true;step.enter?.(d)}
 const over=step.done(d),why=step.fail?.(d)||!d.units.some(u=>!u.enemy&&alive(u))&&'Team down.';
 if(why){d.lost=why;return refresh()}
 if(!over)return;
 d.entered=false;d.done=++d.step===d.steps.length;
 sound(760,.045,.16);refresh()
}
// The instructor says every step and keeps it up until the next one.
function penTalk(d){
 const words=d.lost||d.done?penBrief(d):(d.step?'':d.tip+' ')+penSay(d);
 if(!d.guide)return;
 if(d.guide.line?.text!==foeText(words)||d.guide.line.until<clock)d.guide.briefAt=clock;
 speak(d.guide,words,1)
}
const penSay=d=>{const {say}=d.steps[d.step];return typeof say==='function'?say(d):say};
function penBrief(d){
 if(d.lost)return d.lost+' Click Reset to try again.';
 if(d.done)return 'Done. '+d.win;
 return 'Step '+(d.step+1)+' of '+d.steps.length+'. '+penSay(d)
}
// The panels cover the arrow's canvas, so it stands on top of them and the button lights up.
let litButton=null;
function penGuide(){
 if(litButton){litButton.style.outline='';litButton=null}
 const d=activeDrill;if(!d?.steps||d.done||d.lost||paused||!d.units.some(u=>!u.enemy&&alive(u)))return;
 const step=d.steps[d.step];if(!d.entered)return;
 step.draw?.(d);
 const next=step.at(d);if(next?.button){
  litButton=next.button;litButton.style.outline='3px solid #ffc22e';
  next.top=Math.min(...[$('plan'),$('abilities')].map(e=>e.getBoundingClientRect()).filter(r=>r.height).map(r=>r.top))
 }
 if(next){clickArrow(next);if(next.also)clickArrow(next.also)}
}
