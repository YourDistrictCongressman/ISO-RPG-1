// Re-equip in place, preserving orders, selection and mission state.
let soldierAsset;
function changeMode(enabled){
 if(kids===enabled)return;
 if(thrower){
  const u=thrower;if(u.toss.approach)u.path=[];endThrow(u);
 }
 if(cargo.runner)leaveTruck(cargo.runner);
 kids=enabled;clearCases();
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
 effects.length=0;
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
   const copy=behemoth(u.p.x,u.p.z,u.enemy);units.pop();
   scene.remove(copy.circle,copy.root);u.root.remove(u.model);u.root.add(copy.model);
   u.body=copy.body;u.tracks=copy.tracks;u.lastYaw=u.root.rotation.y;u.model=copy.model;copy.cradle.rotation.copy(u.cradle.rotation);copy.turret.rotation.copy(u.turret.rotation);u.cradle=copy.cradle;u.turret=copy.turret;u.guns=copy.guns;
   if(u.wreckState){dressWreck(u);updateWreck(u)}
   continue
  }
  if(u.drop)scene.remove(u.carbine);
  const copy=spawn(soldierAsset.scene,soldierAsset.animations,0,ambush?8:19,u.enemy,false,true,u.role||'rifle');
  if(u.role)kit(copy,u.role);
  units.pop();scene.remove(copy.circle,copy.root);
  if(copy.bags)scene.remove(copy.bags);
  u.root.remove(u.model);u.root.add(copy.model);
  for(const k of ['model','mixer','clip','carbine','pump','mag','bolt','socketPos','holster','bones','muzzle','rest','spine','neutral','hipY','trim'])u[k]=copy[k];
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
 return {kids,volume:Math.round(100*volume),shadows:renderer.shadowMap.enabled,speed:rate,fps:showFPS,enemyVision:showVision,clearFog,autoContact,showAllUnits,cheats,godMode,oldReach,difficulty}
}
function savePrefs(){
 const prefs=currentPrefs();
 try{localStorage.setItem('orange-prefs',JSON.stringify(prefs))}catch{}
 for(const name in prefs)options.set(name,prefs[name]);
 try{history.replaceState(null,'','?'+options+location.hash)}catch{}
 $('escapeGame').href='index.html?'+new URLSearchParams(prefs)
}
function gameSettings(){
 const dlg=$('dialog');
 dlg.innerHTML=`<small>ORANGE ALARM / PAUSED</small><h2>Settings</h2>
 <label>Kid's Mode<input id="setKids" type="checkbox"></label>
 <label>Difficulty <output id="setLevelRead"></output><input id="setLevel" type="range" min="0" max="2" step="1"></label>
 <label>Sound volume<input id="setVolume" type="range" min="0" max="100"></label>
 <label>Shadows<input id="setShadows" type="checkbox"></label>
 <label>Show all units above mini-map<input id="setRoster" type="checkbox"></label>
 <label>FPS counter<input id="setFps" type="checkbox"></label>
 <label>Game speed <output id="setRead"></output><input id="setSpeed" type="range" min="0" max="5" step="1"></label>
 ${cheats?`<div id="cheats"><small>CHEATS AND DEBUG</small>
 <label>God mode<input id="setGod" type="checkbox"></label>
 <label>Enemy vision<input id="setVision" type="checkbox"></label>
 <label>Clear fog of war<input id="setFog" type="checkbox"></label>
 <label>Auto-contact separated units<input id="setContact" type="checkbox"></label>
 <label>Old sight and weapon range<input id="setReach" type="checkbox"></label>
 <button id="hideCheats">Turn off and hide</button></div>`:''}
 <button class="active" id="continueGame">Resume</button><button id="backPause">Back</button>`;
 $('setKids').checked=kids;$('setKids').onchange=e=>{changeMode(e.target.checked);savePrefs()};
 $('setLevel').value=difficulty;$('setLevelRead').value=levels[difficulty][0];
 $('setLevel').oninput=e=>{difficulty=+e.target.value;$('setLevelRead').value=levels[difficulty][0];for(const u of units)if(!u.enemy&&!u.dummy&&u.hp>0)toughen(u);refresh();savePrefs()};
 $('setVolume').value=volume*100;$('setVolume').oninput=e=>{volume=e.target.value/100;savePrefs()};
 $('setRoster').checked=showAllUnits;$('setRoster').onchange=e=>{showAllUnits=e.target.checked;refresh();savePrefs()};
 if(cheats){
  $('setGod').checked=godMode;$('setGod').onchange=e=>{godMode=e.target.checked;savePrefs()};
  $('setVision').checked=showVision;$('setVision').onchange=e=>{showVision=e.target.checked;savePrefs()};
  $('setFog').checked=clearFog;$('setFog').onchange=e=>{clearFog=e.target.checked;syncEnemyVisibility();savePrefs()};
  $('setContact').checked=autoContact;$('setContact').onchange=e=>{autoContact=e.target.checked;contactSeparatedUnits();savePrefs()};
  $('setReach').checked=oldReach;$('setReach').onchange=e=>{oldReach=e.target.checked;savePrefs()};
  $('hideCheats').onclick=()=>{cheats=godMode=oldReach=showVision=clearFog=autoContact=false;syncEnemyVisibility();savePrefs();gameSettings()}
 }
 let flips=0;
 $('setFps').checked=showFPS;$('setFps').onchange=e=>{showFPS=e.target.checked;resetMeter();if(++flips===5&&!cheats){cheats=true;savePrefs();gameSettings()}else savePrefs()};
 $('setShadows').checked=renderer.shadowMap.enabled;
 $('setShadows').onchange=e=>{
  renderer.shadowMap.enabled=e.target.checked;
  scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});savePrefs()
 };
 $('setSpeed').value=speeds.indexOf(rate);$('setRead').value=rate+'x';
 $('setSpeed').oninput=e=>{rate=speeds[+e.target.value];$('setRead').value=rate+'x';speedUI();savePrefs()};
 $('continueGame').onclick=()=>pause(false);$('backPause').onclick=()=>pause(true)
}
let resetMeter;
