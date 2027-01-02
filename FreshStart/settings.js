// Re-equip in place, preserving orders, selection and mission state.
let soldierAsset;
// Swap a tank's model where it stands, live or burnt out.
function refitTank(u){
 if(u.kind)return;
 const copy=behemoth(u.p.x,u.p.z,u.enemy);units.pop();
 copy.model.position.y=u.model.position.y;copy.model.rotation.copy(u.model.rotation);scene.remove(copy.circle,copy.root);u.root.remove(u.model);u.root.add(copy.model);
 u.body=copy.body;u.tracks=copy.tracks;u.lastYaw=u.root.rotation.y;u.model=copy.model;copy.cradle.rotation.copy(u.cradle.rotation);copy.turret.rotation.copy(u.turret.rotation);u.cradle=copy.cradle;u.turret=copy.turret;u.guns=copy.guns;u.rise=copy.rise;u.base=copy.base;u.rest=null;
 if(u.wreckState){dressWreck(u);updateWreck(u)}
 for(const t of u.oldTracks||[])t.dispose?.();
 u.circle.geometry=copy.circle.geometry;
}
function refitTanks(){
 tankSize=oldTankSize?1:tankGrowth;
 for(const u of units)if(u.tank&&!u.shattered)refitTank(u);
 refresh()
}
function changeMode(enabled){
 if(kids===enabled)return;
 if(thrower){
  const u=thrower;if(u.toss.approach)u.path=[];endThrow(u);
 }
 if(cargo.runner)leaveTruck(cargo.runner);
 kids=enabled;clearCases();
 for(const {u} of reserve)scene.remove(u.root,u.circle);reserve.length=0;
 for(const item of pickups){
  const m=throwable();m.position.copy(item.m.position);m.rotation.copy(item.m.rotation);
  scene.remove(item.m);scene.add(m);item.m=m
 }
 for(const s of fallenSnakes)scene.remove(s.group);fallenSnakes.length=0;
 for(const v of rangeRemains){scene.remove(v.root);if(v.drop)scene.remove(v.carbine)}
 rangeRemains.length=0;updateStains();
 for(const b of butts)scene.remove(b.m);
 butts.length=0;
 for(const e of effects)retireEffect(e);
 washAway();effects.length=0;screens.length=0;sceneryVersion++;
 for(const s of shots){
  if(s.fruit)continue;
  if(s.bomb){
   const replacement=s.shell?shellModel():throwable();
   if(s.shell){replacement.quaternion.copy(s.m.quaternion);if(kids)replacement.scale.set(.34,.34,.42)}
   replacement.position.copy(s.m.position);scene.remove(s.m);scene.add(replacement);s.m=replacement
  }else{
   s.m.material=kids?waterMat:glow;s.m.geometry=kids?ball:tracer;
   s.m.scale.set(kids?.103:.037,kids?.103:.037,.6)
  }
 }
 // Use the same outfitting code as a fresh deployment. Temporary roots
 // are removed immediately, leaving the existing unit identity intact.
 const oldSeed=seed;
 for(const u of units.slice()){
  clearHandset(u);if(u.shattered||u.dummy)continue;
  if(u.tank){
   refitTank(u);continue
  }
  if(u.drop)scene.remove(u.carbine);
  const copy=spawn(soldierAsset.scene,soldierAsset.animations,0,ambush?8:19,u.enemy,false,true,u.role||'rifle');
  if(u.role)kit(copy,u.role);
  units.pop();scene.remove(copy.circle,copy.root);
  if(copy.bags)scene.remove(copy.bags);
  u.root.remove(u.model);u.root.add(copy.model);
  for(const k of ['model','mixer','clip','carbine','hands','pump','mag','bolt','socketPos','holster','bones','muzzle','rest','spine','neutral','hipY','trim'])u[k]=copy[k];
  if(u.recovery){u.recovery.stick=u.recovery.lighter=u.recovery.pipe=null;if(kids)equipPipe(u);else equipCigar(u)}
  u.recoilRest=u.gripRest=u.recoil=u.mode=u.smoke=u.rawHip=u.drop=null;
  if(u.hp<=0){
   u.settled=true;u.impact=null;u.mixer.setTime(250/30);closeEyes(u);relaxGrip(u);fogObject(u.root)
  }else pose(u,null,false,0)
 }
 seed=oldSeed;refresh();
 if(!practice&&!operation)$('brief').querySelector('small').textContent=(kids?'SPLASH TEAM':ambush?'TEXANS CAMPAIGN':'ORANGE ALARM')+(ambush?' / 02':battle?' / SKIRMISH':' / 01')
}
function currentPrefs(){
 return {kids,volume:Math.round(100*volume),...graphics,speed:rate,fps:showFPS,enemyVision:showVision,clearFog,autoContact,showAllUnits,cheats,godMode,oldReach,newTank,oldTankSize,bonusOpen:cheats&&options.get('bonusOpen')==='true',difficulty,leftOrders,autoWatch,reachLine:showRange}
}
function savePrefs(){
 const prefs=currentPrefs();
 try{localStorage.setItem('orange-prefs',JSON.stringify(prefs))}catch{}
 for(const name in prefs)options.set(name,prefs[name]);
 options.delete('shadows');options.delete('quality');
 try{history.replaceState(null,'','?'+options+location.hash)}catch{}
 $('escapeGame').href='index.html?'+new URLSearchParams(prefs)
}
function gameSettings(){
 const dlg=$('dialog');
 dlg.innerHTML=`<small>ORANGE ALARM / PAUSED</small><h2>Settings</h2>
 <label>Kid's Mode<input id="setKids" type="checkbox"></label>
 <label>Difficulty <output id="setLevelRead"></output><input id="setLevel" type="range" min="0" max="3" step="1"></label>
 <label>Sound volume<input id="setVolume" type="range" min="0" max="100"></label>
 ${onPhone?'':'<label>Left-click orders (Classic RTS)<input id="setLeft" type="checkbox"></label><p>Left-click a unit to pick it, then left-click to move or attack. Right-click clears the selection.</p>'}
 <label>Auto Overwatch by default<input id="setWatch" type="checkbox"></label><p>Everyone starts with this. The button in a mission changes only the selected soldiers. On Overwatch they react at once but hold their spot instead of running to cover.</p>
 ${qualityPanel()}
 <label>Show all units above mini-map<input id="setRoster" type="checkbox"></label>
 <label>FPS counter<input id="setFps" type="checkbox"></label>
 <label>Game speed <output id="setRead"></output><input id="setSpeed" type="range" min="0" max="5" step="1"></label>
 ${cheats?`<div id="cheats"><small>CHEATS AND DEBUG</small>
 <label>God mode<input id="setGod" type="checkbox"></label>
 <label>Enemy vision<input id="setVision" type="checkbox"></label>
 <label>Weapon range line<input id="setRange" type="checkbox"></label>
 <label>Clear fog of war<input id="setFog" type="checkbox"></label>
 <label>Auto-contact separated units<input id="setContact" type="checkbox"></label>
 <label>Old sight and weapon range<input id="setReach" type="checkbox"></label>
 <label>New Behemoth model<input id="setTank" type="checkbox"></label>
 <label>Original Behemoth size<input id="setTankSize" type="checkbox"></label>
 <label>Unlock Bonus Content<input id="setBonus" type="checkbox"></label>
 <button id="hideCheats">Turn off and hide</button></div>`:''}
 <button class="active" id="continueGame">Resume</button><button id="backPause">Back</button>`;
 $('setKids').checked=kids;$('setKids').onchange=e=>{changeMode(e.target.checked);savePrefs()};
 $('setLevel').value=difficulty;$('setLevelRead').value=levels[difficulty][0];
 $('setLevel').oninput=e=>{difficulty=+e.target.value;$('setLevelRead').value=levels[difficulty][0];for(const u of units)if(!u.enemy&&!u.dummy&&u.hp>0)toughen(u);refresh();savePrefs()};
 $('setVolume').value=volume*100;$('setVolume').oninput=e=>{volume=e.target.value/100;savePrefs()};
 $('setWatch').checked=autoWatch;$('setWatch').onchange=e=>{autoWatch=e.target.checked;refresh();savePrefs()};
 $('setRoster').checked=showAllUnits;$('setRoster').onchange=e=>{showAllUnits=e.target.checked;refresh();savePrefs()};
 if(cheats){
  $('setGod').checked=godMode;$('setGod').onchange=e=>{godMode=e.target.checked;savePrefs()};
  $('setVision').checked=showVision;$('setVision').onchange=e=>{showVision=e.target.checked;savePrefs()};
  $('setRange').checked=showRange;$('setRange').onchange=e=>{showRange=e.target.checked;savePrefs()};
  $('setFog').checked=clearFog;$('setFog').onchange=e=>{clearFog=e.target.checked;syncEnemyVisibility();savePrefs()};
  $('setContact').checked=autoContact;$('setContact').onchange=e=>{autoContact=e.target.checked;contactSeparatedUnits();savePrefs()};
  $('setReach').checked=oldReach;$('setReach').onchange=e=>{oldReach=e.target.checked;savePrefs()};
  $('setTank').checked=newTank;$('setTank').onchange=e=>{newTank=e.target.checked;refitTanks();savePrefs()};
  $('setTankSize').checked=oldTankSize;$('setTankSize').onchange=e=>{oldTankSize=e.target.checked;refitTanks();savePrefs()};
  $('setBonus').checked=options.get('bonusOpen')==='true';$('setBonus').onchange=e=>{options.set('bonusOpen',e.target.checked);savePrefs()};
  $('hideCheats').onclick=()=>{const refit=newTank||oldTankSize;cheats=godMode=oldReach=showVision=clearFog=autoContact=newTank=oldTankSize=false;showRange=true;if(refit)refitTanks();syncEnemyVisibility();savePrefs();gameSettings()}
 }
 if(!onPhone){$('setLeft').checked=leftOrders;$('setLeft').onchange=e=>{leftOrders=e.target.checked;savePrefs()}}
 let flips=0;
 $('setFps').checked=showFPS;$('setFps').onchange=e=>{showFPS=e.target.checked;resetMeter();if(++flips===5&&!cheats){cheats=true;savePrefs();gameSettings()}else savePrefs()};
 wireQuality(graphics,()=>{applyGraphics();savePrefs()});
 $('setSpeed').value=speeds.indexOf(rate);$('setRead').value=rate+'x';
 $('setSpeed').oninput=e=>{rate=speeds[+e.target.value];$('setRead').value=rate+'x';speedUI();savePrefs()};
 $('continueGame').onclick=()=>pause(false);$('backPause').onclick=()=>pause(true)
}
let resetMeter;
// Left-click orders (Classic RTS). The left button picks and gives orders, and the right button
// clears the selection. On a friend it heals, repairs or forms up behind the tank.
function mouseWords(t){
 if(!leftOrders||onPhone||!/right.click|Drag to select/i.test(t))return t;
 return t.replace(/<b>Left click \/ drag<\/b> select/,'<b>Left click</b> a unit to select it · <b>Drag</b> select several')
  .replace(/<b>Right click<\/b> move or target/,'<b>Left click</b> anywhere else to move or target · <b>Right click</b> clear the selection')
  .replace(/right-click(?! (?:the tank to (?:follow|rejoin)|a damaged tank|to heal|to queue patients|a green-marked ally))/gi,m=>m[0]==='r'?'left-click':m==='RIGHT-CLICK'?'LEFT-CLICK':'Left-click')
}
// Everything the game writes on screen passes through here, as it is written.
function watchWords(){
 if(onPhone||typeof MutationObserver==='undefined'||options.get('portrait')!=null)return;
 const fix=n=>{if(n.nodeType===3){const t=mouseWords(n.data);if(t!==n.data)n.data=t}else for(const c of n.childNodes)fix(c)};
 const watch=new MutationObserver(list=>{if(!leftOrders)return;for(const c of list)if(c.type==='characterData')fix(c.target);else for(const n of c.addedNodes)if(n.isConnected)fix(n)});
 for(const id of ['dialog','hint','brief','commands','actions','sergeant'])watch.observe($(id),{childList:true,characterData:true,subtree:true});
 const fill=ctx.fillText,measure=ctx.measureText;
 ctx.fillText=(t,...rest)=>fill.call(ctx,mouseWords(String(t)),...rest);
 ctx.measureText=t=>measure.call(ctx,mouseWords(String(t)));
 if(leftOrders)fix($('hint'))
}
