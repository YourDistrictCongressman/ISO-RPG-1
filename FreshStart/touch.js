'use strict';
// Finger controls. Fingers are turned into the orders the mouse already gives, so the
// game has one set of rules. Mouse and keyboard events are never looked at here.
//
// Tap: select, move, attack or open. Hold: aim first, slide, let go to give the order.
// One finger drags the camera, two zoom, pan and turn it. The phone layout, larger
// buttons and wording at the end are only used where `onPhone` is true (quality.js).
const holdTime=330,slop=10,reachPx=24;
const fingers=new Map();
let aiming=false,boxArmed=false,forceArmed=false,pinch=null,holdTimer,tapSkips=null,spent=false;
const isFinger=e=>e.pointerType==='touch'||onPhone&&e.pointerType==='pen';
// The nearest of these units under a fingertip.
function underFinger(list,x,y){
 let best=null,d=Infinity;
 for(const u of list){
  if(!alive(u)||!u.root.visible)continue;
  const [i,j]=at(u.p,.95+u.model.position.y*.55),far=Math.hypot(x-i,(y-j)*.65);
  if(far<d&&(far<reachPx||near(u,x,y))){d=far;best=u}
 }
 return best&&{u:best,d}
}
const press=(x,y,more)=>canvas.onpointerdown({finger:true,button:2,clientX:x,clientY:y,ctrlKey:false,shiftKey:false,...more});
const canAct=()=>!(paused||insert||operation?.cinematic||ridge.flight||!ready||ended||ambush&&!phase);
function arm(what,on){
 boxArmed=what==='box'&&on;forceArmed=what==='force'&&on;touchTools()
}
// Slide the ground along with the fingers: the view looks down at an angle, so a
// pixel up the screen covers more ground than a pixel across it.
function dragView(dx,dy,scale=zoom/height){
 const yaw=angle+cameraOffset,s=Math.sin(yaw),c=Math.cos(yaw);
 dx*=scale;dy*=scale*Math.hypot(55,cameraRise)/cameraRise;
 focus.x-=c*dx+s*dy;focus.z-=-s*dx+c*dy
}
function zoomTo(size,x,y){
 size=clamp(size,practice?1.35:4.5,ambush||harbor?83:practice?Math.max(144,116*height/width):Math.max(41,fieldLimit*1.05));
 // Keep whatever is between the fingers between the fingers.
 dragView(width/2-x,height/2-y,(zoom-size)/height);zoom=size
}
function tap(x,y){
 if(plotting||grenading)return press(x,y,{button:0});
 if(practice){
  if(tutorial&&chosen().length&&basicOrderAt(x,y)&&!forceArmed)return press(x,y);
  // Where the training arrow asks for an order, a soldier standing there is not picked.
  const next=tutorial&&nextClick();
  if(next&&next.text==='RIGHT-CLICK'){const [i,j]=at(next.p,Math.min(next.rise,1));if(Math.hypot(i-x,j-y)<30)return press(x,y)}
  if(!forceArmed){press(x,y,{button:0});if(!drag)return;drag=null}
 }
 if(forceArmed){press(x,y,{ctrlKey:true});return arm()}
 const own=underFinger(team(),x,y),foe=underFinger(units.filter(u=>u.enemy),x,y);
 // A crowd at the relay covers the ring. The fuse carrier still gets the order.
 if(own&&!foe&&creek&&!relay.job?.worker){const p=point(x,y);if(p&&relayOrder(p,chosen())){lastPick=null;return order(groundV(p.x,p.z),null,false)}}
 // The one soldier already selected does not get in the way of an order beside him.
 const alone=own&&own.u.selected&&chosen().length===1;
 if(own&&(!foe||own.d<=foe.d)){
  const again=doubled(own.u);
  if(again||!alone)return select(again?own.u.squadUp?[own.u]:sameType(own.u):squadmates(own.u))
 }else lastPick=null;
 if(!own&&trainAt(x,y))return selectTrain();
 if(!chosen().length&&!toyTrain.on)return say('Tap a soldier to select him.');
 if(foe)[x,y]=at(foe.u.p,.95+foe.u.model.position.y*.55);
 press(x,y)
}
function release(x,y){
 if(plotting||grenading)return press(x,y,{button:0});
 press(x,y,{ctrlKey:forceArmed});if(forceArmed)arm()
}
function startPinch(){
 const [a,b]=[...fingers.values()];
 pinch={d:Math.max(30,Math.hypot(a.x-b.x,a.y-b.y)),zoom:viewMove?.size??wheelGoal??zoom,x:(a.x+b.x)/2,y:(a.y+b.y)/2,twist:Math.atan2(b.y-a.y,b.x-a.x)}
}
function settle(){clearTimeout(holdTimer);aiming=false;pointer=null}
const onFinger=(type,fn)=>window.addEventListener(type,e=>{
 if(!isFinger(e)||e.target!==canvas||layout?.editing)return;
 e.stopImmediatePropagation();fn(e)
},true);
onFinger('pointerdown',e=>{
 e.preventDefault();unlockSound();
 const x=e.clientX,y=e.clientY;
 if(!fingers.size){spent=false;tapSkips=insert||ridge.flight||null}
 fingers.set(e.pointerId,{x,y,x0:x,y0:y});
 if(!canAct()){spent=true;return}
 if(fingers.size>1){
  // A second finger always means the camera, whatever the first was about to do.
  settle();drag=null;spent=true;
  if(fingers.size===2)startPinch();
  return
 }
 if(boxArmed){drag={x,y,a:x,b:y};return}
 if(plotting||grenading){aiming=true;pointer={x,y};return}
 holdTimer=setTimeout(()=>{
  if(spent||!canAct()||!chosen().length)return;
  const f=[...fingers.values()][0];if(!f||f.moved)return;
  aiming=true;pointer={x:f.x,y:f.y,ctrlKey:forceArmed};navigator.vibrate?.(12)
 },holdTime)
});
onFinger('pointermove',e=>{
 const f=fingers.get(e.pointerId);if(!f)return;
 const dx=e.clientX-f.x,dy=e.clientY-f.y;f.x=e.clientX;f.y=e.clientY;
 if(!canAct()){settle();drag=null;spent=true;return}
 if(fingers.size===2&&pinch){
  viewMove=viewBack=wheelGoal=null;
  const [a,b]=[...fingers.values()],x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  dragView(x-pinch.x,y-pinch.y);pinch.x=x;pinch.y=y;
  zoomTo(pinch.zoom*pinch.d/Math.max(30,Math.hypot(a.x-b.x,a.y-b.y)),x,y);
  const now=Math.atan2(b.y-a.y,b.x-a.x),by=wrap(now-pinch.twist);
  // About 15 degrees starts a turn. Close fingers wobble, so they need a little more,
  // and so does each further turn in the same gesture.
  const start=pinch.turned?.45:clamp(24/Math.hypot(a.x-b.x,a.y-b.y),.26,.45);
  if(Math.abs(by)>start){turn(by>0?1:-1);pinch.twist=now;pinch.turned=true}
  return
 }
 if(spent&&!f.moved)return;
 if(drag){drag.a=f.x;drag.b=f.y;return}
 if(aiming){pointer={x:f.x,y:f.y,ctrlKey:forceArmed};return}
 if(!f.moved){
  if(Math.hypot(f.x-f.x0,f.y-f.y0)<slop)return;
  f.moved=true;clearTimeout(holdTimer);return
 }
 viewMove=viewBack=null;dragView(dx,dy)
});
onFinger('pointerup',e=>{
 unlockSound();
 const f=fingers.get(e.pointerId);if(!fingers.delete(e.pointerId))return;
 if(fingers.size){
  // Back to one finger: it keeps dragging the camera and never gives an order.
  pinch=null;for(const g of fingers.values())g.moved=true;
  if(fingers.size===2)startPinch();
  return
 }
 pinch=null;
 const x=e.clientX,y=e.clientY,aimed=aiming;settle();
 if(tapSkips){
  if(tapSkips===insert)insert(Infinity);else if(ridge.flight&&tapSkips===ridge.flight&&!paused)finish(true);
  tapSkips=null;return
 }
 if(!canAct()||spent){drag=null;return}
 if(drag){drag.a=x;drag.b=y;arm();window.onpointerup({shiftKey:false,finger:true});return}
 if(aimed)release(x,y);else if(!f.moved)tap(x,y)
});
onFinger('pointercancel',e=>{
 fingers.delete(e.pointerId);pinch=null;settle();drag=null;spent=true
});
canvas.style.touchAction='none';
// Drag a finger across the minimap to sweep the view.
$('map').style.touchAction='none';
$('map').addEventListener('pointermove',e=>{if(isFinger(e)&&!paused)$('map').onclick({target:$('map'),clientX:e.clientX,clientY:e.clientY})});

// ---- Everything below is for phones and tablets only.
function touchTools(){
 const box=$('touchTools');if(!box)return;
 const list=chosen(),off=!!(ambush&&!phase);
 if(!list.length)forceArmed=false;
 if(box.hidden!==off)box.hidden=off;
 for(const [id,on,shown] of [['touchBox',boxArmed,true],['touchForce',forceArmed,list.length>0],['touchNone',false,list.length>0]]){
  const b=$(id);b.className=on?'active':'';b.disabled=!shown
 }
 $('planMode').hidden=$('plan').hidden;
 document.body.classList.toggle('boxing',boxArmed)
}
const touchManual=()=>`<b>Tap</b> a soldier to select him · <b>Double-tap</b> for every unit of that type on screen<br>
<b>Tap</b> the ground to move, an enemy to attack, a red drum to ignite it<br>
<b>Hold</b> to aim first. Shields show the cover each soldier will take. Slide to adjust and let go to give the order.<br>
<b>Hold on a friendly</b> to heal him with a medic, repair a tank with an engineer or form up behind a tank<br>
<b>Drag</b> to move the camera · <b>Pinch</b> to zoom · <b>Twist two fingers</b> to turn<br>
<b>Box select</b> then drag around your soldiers · <b>Force fire</b> then tap to shoot friends, snakes or cover<br>
<b>Queue orders</b> numbers each order instead of carrying it out. <b>Execute</b> starts them all together. A unit must be within ${planRadius} m of where its orders start.<br>
<b>${kids?'Balloon':'Frag'}</b> then hold, slide and let go to throw. The inner ring has full effect. Tap the button again to cancel.<br>
<b>Tap the mini-map</b> to look elsewhere · tap the mission panel to open it</p>`;
const ability=name=>({G:()=>kids?'Balloon':'Frag',O:()=>'Overwatch',C:()=>kids?'Bubbles':'Cigar',B:()=>'Sandbags',Z:()=>'Prone',V:()=>'Queue orders',K:()=>kids?'Mist':'Smoke',X:()=>'Spread out',F:()=>'Select all',H:()=>'Hold Fire',U:()=>'Squad up',Y:()=>'Shape'}[name.toUpperCase()]?.()||name);
const wording=[
 [/^Drag to select .*zoom$|^Right-click order .*pause$/,()=>clock<40?'Tap to select, move or attack   |   Hold to aim first   |   Drag to look around':''],
 [/^Orders are being queued.*/,'Orders are being queued   |   Tap Execute to start them'],
 [/ To give several orders at once, hold Shift and right-click [^.]*\./,''],
 [/^Right-click (to )/,'Let go $1'],
 [/^Click to throw/,'Hold, slide and let go to throw'],[/^Click to mark the throw/,'Hold, slide and let go to mark the throw'],[/^Click to queue$/,'Let go to queue'],
 [/right-click (the tank|a damaged tank) to/gi,(m,t)=>(m[0]==='R'?'Hold':'hold')+' a finger on '+t+' to'],
 [/Rotate with Q or E/g,'Twist two fingers'],[/Q \/ E orbit/g,'Twist to orbit'],[/Wheel to zoom/g,'Pinch to zoom'],[/\bScroll or\b/g,'Pinch or'],
 [/[Pp]ress G, then click/g,(m)=>(m[0]==='P'?'Tap ':'tap ')+ability('G')+', then hold and let go on'],[/([Pp])ress G and click/g,(m,p)=>(p==='P'?'Tap ':'tap ')+ability('G')+' and then'],
 [/\b[Pp]ress Enter\b/g,'Tap Execute'],[/PRESS ENTER/g,'TAP EXECUTE'],[/ with a box or Shift \+ click/g,' with Box select'],[/SHIFT \+ CLICK/g,'BOX SELECT'],[/, or drag a box around them/g,''],
 [/Ctrl \+ right-click cover/g,'Tap Force fire, then cover,'],[/Ctrl \+ (?:right-)?click/gi,m=>m==='CTRL + RIGHT-CLICK'?'FORCE FIRE, THEN TAP':'tap Force fire, then'],[/hold Ctrl and right-click/g,'tap Force fire, then'],
 [/\bPRESS ([A-Z])\b/g,(m,k)=>'TAP '+ability(k).toUpperCase()],[/\b([Pp])ress ([A-Z])\b(?! again)/g,(m,p,k)=>(p==='P'?'Tap ':'tap ')+ability(k)],[/press Z again/g,'tap Prone again'],
 [/\bC heals\b/g,()=>ability('C')+' heals'],[/\bB deploys\b/g,'Sandbags deploys'],[/\bC activates\b/g,()=>ability('C')+' activates'],[/1-5 inspect units\. /g,''],
 [/ Space centers the camera[^.]*\.(?: Tab switches[^.]*\.)?/g,' Tap a soldier’s button on the left to center on him.'],[/Esc opens the field manual/g,'The pause button opens the field manual'],
 [/Esc cancels/g,'Tap the button again to cancel'],
 [/RIGHT-CLICK|LEFT-CLICK|\bCLICK\b/g,'TAP'],[/\b(?:Right|Left)-click\b|\bClick\b/g,'Tap'],[/\b(?:right|left)-click\b|\bclick\b/g,'tap']
];
const reworded=new Map();
function rewrite(t){
 if(!/click|press|ctrl|shift|scroll|wheel|\besc\b|space|Q or E|Q \/ E|Orders are being|1-5|\b[CB] (heals|dep|act)/i.test(t))return t;
 let out=reworded.get(t);
 if(out===undefined){
  out=t;for(const [from,to] of wording)out=out.replace(from,to);
  if(reworded.size>600)reworded.clear();
  // The idle hint goes away after a while, so it is never remembered.
  if(!/^Drag to select|^Right-click order/.test(t))reworded.set(t,out)
 }
 return out
}
const shortLabel=t=>t.replace(/^(?:[A-Z]|Enter) {1,2}(?=[A-Z])/,'').replace(/ · F$/,'').replace('Execute selected','Selected only');
function relabel(root){
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 if(root.nodeType===3)return relabelText(root);
 for(let n=walk.nextNode();n;n=walk.nextNode())relabelText(n)
}
function relabelText(n){
 const b=n.parentElement?.closest('button');let t=n.data;
 if(b&&b.firstChild===n){const key=/^([A-Z]) {1,2}(?=[A-Z])/.exec(t);if(key)b.dataset.key=key[1];t=shortLabel(t)}
 t=rewrite(t);if(t!==n.data)n.data=t
}
// The field manual is a list of keys. Swap the whole list for the finger version.
function touchDialog(){
 const p=[...$('dialog').querySelectorAll('p')].find(p=>p.innerHTML.includes('<b>Left click'));
 if(p){const i=p.innerHTML.indexOf('<b>Left click');p.innerHTML=p.innerHTML.slice(0,i)+touchManual()}
 // Keep Resume in reach without scrolling past the manual.
 const row=$('settings')&&$('resume')?.closest('p'),head=$('dialog').querySelector('h2');
 if(row&&head&&head.nextElementSibling!==row)head.after(row);
 relabel($('dialog'))
}
function phoneLayout(){
 document.body.classList.add('touch');
 window.touchText=rewrite;window.touchLabel=t=>rewrite(shortLabel(t));
 const css=document.createElement('style');
 css.textContent=`
body.touch{-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:none;overscroll-behavior:none;--map:104px;--edge:10px;--acts:min(268px,calc(100vw - 134px))}
.touch button,.touch select{font-family:system-ui,sans-serif;touch-action:manipulation}
.touch button:hover:not(.active){background:#363932;color:#fff2ce}
.touch .active:hover{background:#ffae54}
.touch #top{top:10px;right:10px;padding:0;background:none;border:0;box-shadow:none;max-width:none}
.touch #top>*:not(#pause){display:none}
.touch #top #pause{width:48px;height:46px;font-size:0;padding:0;background:#191d1cf2;border:1px solid #eed0a443;border-radius:6px}
.touch #pause:before{content:'';display:block;width:5px;height:17px;margin:auto;border:solid #fff2ce;border-width:0 5px;box-sizing:content-box}
.touch #fps{font-family:ui-monospace,monospace;top:62px;right:10px;padding:3px 7px;font-size:12px}
.touch #brief{left:10px;top:10px;width:auto;max-width:min(42vw,360px);min-height:46px;padding:6px 12px;pointer-events:auto;font-size:13px;max-height:none;overflow:visible}
.touch #brief>small,.touch #brief>h1,.touch #brief>#logPanel{display:none}
.touch #brief:not(.open) #goal{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.touch #brief:not(.open) #detail:not(.tell){display:none}
.touch #brief #repair{margin-top:5px;padding-top:4px}.touch #brief #repair strong{font-size:13px}.touch #brief #percent{font-size:13px}.touch #brief #progress{height:8px;margin:4px 0 2px}
.touch #brief.open{max-width:min(64vw,420px);max-height:calc(100dvh - 20px);overflow:auto;touch-action:pan-y;z-index:4}
.touch #brief.open>small,.touch #brief.open>h1{display:block}.touch #brief.open>#logPanel:not([hidden]){display:block}
.touch #missionLog{max-height:none}
.touch #brief.blank:not(.open):has(#logPanel[hidden]){display:none}
.touch .blank #goal:before{content:'Mission log';line-height:32px;font-weight:600}
.touch #roster{max-height:calc(100dvh - var(--map) - 96px);touch-action:pan-y;padding:5px;gap:4px;border-radius:6px}
.touch #roster button{min-height:36px;font-size:12px}
.touch #roster.squads{width:176px;max-height:calc(100dvh - var(--map) - 96px)}
.touch #roster.squads div button{min-height:34px;min-width:34px;padding:3px 4px}
.touch #actions{gap:5px}
.touch #actions .panel{padding:0;background:none;border:0;box-shadow:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
.touch #actions .panel[hidden]{display:none}
.touch #actions button{min-height:44px;font-size:11px;font-weight:600;line-height:1.15;padding:4px 1px;text-align:center;background:#191d1ce8;border:1px solid #eed0a455;border-radius:6px;white-space:normal;grid-column:auto}
.touch #actions button:disabled{opacity:.45}
.touch #actions button.active{background:#ffae54;color:#27190e}
.touch #touchTools button{border-color:#ff9c4699}
.touch #plan button,.touch #touchTools #planMode{border-color:#7fe6d499}
.touch #actions #planMode.active,.touch #actions #planRun:not(:disabled){background:#7fe6d4;color:#10201d}
.touch #actions #planRun{grid-column:span 2}.touch #actions #planSome{grid-column:1/-1}
.touch:has(#dialog:not([hidden])) :is(#actions,#commands,#roster,#map,#brief,#top){visibility:hidden}
.touch #planNote{grid-column:1/-1;background:#191d1ce8;border-radius:4px;padding:3px 8px;text-align:right}
.touch #abilities{max-height:none;overflow:visible}
.touch #commands{left:calc(var(--edge) + var(--map) + 10px)}
.touch.ambush #commands{left:calc(var(--edge) + 186px)}
.touch #hint{font-size:12px;padding:6px 10px}
.touch #commands #rangeTools{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;touch-action:pan-x}
.touch #commands #rangeTools button{min-height:40px;font-size:12px;padding:5px 10px;flex:none}
.touch #commands #muster button{min-height:44px;padding:3px}
.touch #muster button canvas,.touch #muster button svg{width:26px!important;height:26px!important}
.touch #muster .slot.empty,.touch #muster.shut>:not(.run),.touch #muster .queue:not(:has(.on)){display:none}
.touch #dialog{max-height:calc(100dvh - 16px);width:min(560px,96vw);padding:16px 20px;line-height:1.5;touch-action:pan-y;overscroll-behavior:contain}
.touch #dialog h2{font-size:25px}.touch #dialog button{min-height:46px;padding:10px 16px}
.touch #dialog input[type=checkbox]{width:26px;height:26px}.touch #dialog input[type=range]{height:34px}.touch #dialog select{min-height:36px;font-size:16px}
.touch.pickup:after{content:"EXTRACTION   /   TAP TO SKIP"}
.touch.boxing #world{outline:3px solid #ffae54;outline-offset:-3px}
@media(orientation:portrait){
 .touch #commands,.touch.ambush #commands{left:10px;right:10px;bottom:auto;top:92px}
 .touch #brief{max-width:calc(100vw - 80px)}.touch #brief.open{max-width:calc(100vw - 20px)}
 .touch #roster,.touch #roster.squads{max-height:34vh}
}`;
 document.head.append(css);
 const tools=document.createElement('div');tools.className='panel';tools.id='touchTools';
 for(const [id,text,fn] of [['touchBox','Box select',()=>arm('box',!boxArmed)],['touchForce','Force fire',()=>arm('force',!forceArmed)],['touchNone','Deselect',()=>{arm();select([])}]]){
  const b=document.createElement('button');b.id=id;b.textContent=text;b.onclick=fn;tools.append(b)
 }
 tools.append($('planMode'));$('actions').prepend(tools);
 const draw=refresh;refresh=function(){draw();touchTools()};
 $('brief').addEventListener('click',e=>{if(!e.target.closest('summary'))$('brief').classList.toggle('open')});
 // The number at the start of a squad's row selects the whole squad.
 $('roster').addEventListener('click',e=>{const n=/^Squad (\d)$/.exec(e.target.title||'');if(n)groupKey(+n[1],false)});
 // Fort Switchback's recruiting board folds away when its convoy line is tapped.
 $('commands').addEventListener('click',e=>{if(e.target.closest('#muster .run'))$('muster').classList.toggle('shut')});
 for(const type of ['gesturestart','contextmenu'])document.addEventListener(type,e=>e.preventDefault());
 // Labels drawn on the battlefield: sharp on dense screens, in the phone's own font.
 const fit=onresize,fill=ctx.fillText,measure=ctx.measureText,font=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'font');
 const dense=Math.min(2,devicePixelRatio||1);
 window.onresize=()=>{fit();ctx.canvas.width=width*dense;ctx.canvas.height=height*dense;ctx.canvas.style.cssText='width:100%;height:100%';ctx.scale(dense,dense)};
 window.onresize();
 ctx.fillText=(t,...rest)=>fill.call(ctx,rewrite(String(t)),...rest);
 ctx.measureText=t=>measure.call(ctx,rewrite(String(t)));
 Object.defineProperty(ctx,'font',{get(){return font.get.call(ctx)},set(v){font.set.call(ctx,v.replace(/["']?Segoe UI["']?.*$/,'system-ui, sans-serif'))}});
 // Reword whatever the game writes, as it writes it.
 const watch=new MutationObserver(changes=>{
  if(changes.some(c=>$('dialog').contains(c.target)))touchDialog();
  $('brief').classList.toggle('blank',!$('goal').textContent.trim());
  for(const c of changes)if(c.type==='characterData')relabelText(c.target);else for(const n of c.addedNodes)if(n.isConnected&&!$('dialog').contains(n))relabel(n)
 });
 for(const id of ['dialog','hint','brief','commands','actions','roster','sergeant'])watch.observe($(id),{childList:true,characterData:true,subtree:true});
 $('brief').classList.toggle('blank',!$('goal').textContent.trim());
 relabel(document.body);touchDialog();touchTools()
}
if(onPhone&&!layout?.editing&&options.get('portrait')==null)phoneLayout();
