'use strict';
const page=document.getElementById('page'),foot=document.getElementById('foot');
const teams={Texans:'#ff5743',Blue:'#50b3ff',Green:'#83cf58'};
const prefs={showAllUnits:false,enemyVision:false,clearFog:false,autoContact:false,fps:false,kids:false,volume:100,speed:1,difficulty:1,cheats:false,godMode:false,oldReach:false,newTank:false,oldTankSize:false,bonusOpen:false,leftOrders:false,autoWatch:false,reachLine:true};
const cheatKeys=['godMode','enemyVision','reachLine','clearFog','autoContact','oldReach','newTank','oldTankSize','bonusOpen'];
try{Object.assign(prefs,JSON.parse(localStorage.getItem('orange-prefs')))}catch{}
Object.assign(prefs,readQuality(k=>prefs[k]));delete prefs.shadows;delete prefs.quality;
const incoming=new URLSearchParams(location.search||"");
if(incoming.has('kids')){
 for(const k in prefs)if(incoming.has(k))prefs[k]=typeof prefs[k]==='boolean'?incoming.get(k)==='true':+incoming.get(k);
 Object.assign(prefs,readQuality(k=>incoming.get(k)));
 try{localStorage.setItem('orange-prefs',JSON.stringify(prefs));history.replaceState(null,'','index.html')}catch{}
}
// Hidden cheats go back to normal, so nothing runs that Settings does not show. Only the range line is normally on.
if(!prefs.cheats)for(const k of cheatKeys)prefs[k]=k==='reachLine';
let flips=0;
const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let portrait,portraitTimer;
function backdrop(){
 clearTimeout(portraitTimer);
 const art=document.getElementById('art');
 // A phone shows a still picture here and keeps its memory for the mission.
 document.body.classList.toggle('phone',onPhone);if(onPhone)return;
 const src=prefs.kids?null:'splash.html?mission=range&portrait=1&live=1&volume=0&shadows='+(prefs.shadowDetail>0)+'&smoothing='+prefs.smoothing+'&build=09941'+(motion?.matches?'&freeze=1':'');
 if(portrait?.getAttribute('src')===src)return;
 portrait?.remove();portrait=null;
 if(!src)return;
 // Let the menu paint and give immediate navigation priority over WebGL startup.
 portraitTimer=setTimeout(()=>{
  portrait=document.createElement('iframe');
  portrait.setAttribute('aria-hidden','true');portrait.tabIndex=-1;
  portrait.src=src;art.append(portrait)
 },80)
}
window.addEventListener('message',e=>{
 if(portrait&&e.source===portrait.contentWindow&&['convoy-ready','convoy-lost'].includes(e.data))portrait.classList.toggle('ready',e.data==='convoy-ready')
});
motion?.addEventListener('change',backdrop);
function theme(){
 document.body.classList.toggle('kids',prefs.kids);
 document.getElementById('art').hidden=false;
 foot.textContent='OA  /  0.99.41'+(prefs.kids?'     +     KID\'S MODE':'')
}
function back(to='home'){return '<a class="back" href="#'+to+'">&larr; Back</a>'}
function badge(t){return '<span class="mark" style="--team:'+teams[t]+'"></span>'}
// Night Training is always on the main menu, and open to everyone for now. Set this to true to lock it
// until the campaign is won. Its cheat opens it too, for testing.
const bonusLocked=false;
function bonus(){if(!bonusLocked)return true;try{return prefs.bonusOpen||localStorage.getItem('oa.bonus')==='1'}catch{return prefs.bonusOpen}}
function menu(){
 const [view,which]=location.hash.slice(1).split('/');
 const team=Object.hasOwn(teams,which)?which:'Texans';
 const names=Object.keys(teams);
 document.body.classList.toggle('sub',!!view&&view!=='home');
 theme();
 let html='';
 const listing=view==='select'||view==='campaign',testing=view==='debug';
 document.body.classList.toggle('listing',listing||testing);
 const start='mission.html?build=09941&'+new URLSearchParams(prefs);
 if(listing){
  html='<h2>'+(view==='campaign'?'Campaign':'Mission Select')+'</h2>';
  html+='<div class="tabs">'+names.map(t=>'<a aria-current="'+(team===t?'page':'false')+'" style="--team:'+teams[t]+'" href="#'+view+'/'+t+'">'+badge(t)+t+'</a>').join('')+'</div>';
  const missions=[['dry','Dry Creekbed'],['ambush','Ambush'],['ranch','Last Bus at Copper Ranch'],['rail','Dead Freight'],['base','Fort Switchback'],['locks','Twin Falls'],['porch','Porch Lights'],['airfield','Last Flight Out'],['radar','Dead Air'],['harbor','Last Tide']];
  if(view==='campaign'){
   if(team==='Texans'){
    let saved;
    try{saved=localStorage.getItem('oa.texans')}catch{}
    const checkpoint=missions.find(([id])=>id===saved);
    if(checkpoint)html+='<a class="go" href="'+start+'&campaign=texans&mission='+saved+'">Continue · '+checkpoint[1]+'</a>';
    html+='<a id="newCampaign" href="'+start+'&campaign=texans&mission=dry">New campaign</a><p>Progress saves at the start of each mission.'+(checkpoint?' Starting over replaces your checkpoint.':'')+'</p>'
   }else html+='<p>'+team+' campaign coming soon</p>'
  }else for(const [i,[mission,title]] of missions.entries()){
   const id='<b>'+String(i+1).padStart(2,'0')+'</b>';
   html+=team==='Texans'?'<a '+(i?'':'class="go" ')+'href="'+start+'&mission='+mission+'">'+id+title+'</a>':'<button disabled>'+id+' Coming soon</button>'
  }
  if(view==='select')html+='<small>BONUS MISSION</small>'+(bonus()?'<a href="'+start+'&mission=bigfoot">Night Training</a>':'<button disabled>Night Training</button>');
  html+=back()
 }else if(testing){
  html='<h2>Test/Debug</h2><p>Maps and modes still being tried out.</p><a href="'+start+'&mission=range">Test Range</a><a href="'+start+'&mission=tanks">Tank Test (temporary)</a><a href="'+start+'&mission=ssf">SSF Range (temporary)</a><a href="'+start+'&mission=bigbattle&base=trucks">Big Battle Test: Supply Trucks</a><a href="'+start+'&mission=bigbattle&base=mcv">Big Battle Test: MCV</a><a href="'+start+'&mission=mech&view=shoulder">Mech Battle: Cockpit</a><a href="'+start+'&mission=mech&view=twin">Mech Battle: Twin Stick</a><a href="#players">Two Players</a>'+back()
 }else if(view==='settings'){
  html=`<h2>Settings</h2><label>Kid's Mode<input id="kids" type="checkbox"></label>
   <p>Water blasters, balloons and naps. No blood or smoking.</p>
   <label>Difficulty <output id="level"></output><input id="difficulty" type="range" min="0" max="3" step="1"></label>
   <p>Easy gives your units 20% more health. Hard and Very Hard take 20% away. Dry Creekbed also changes how many soldiers each side has.</p>
   <label>Sound volume<input id="volume" type="range" min="0" max="100"></label>
   ${onPhone?'':`<label>Left-click orders (Classic RTS)<input id="leftOrders" type="checkbox"></label>
   <p>Left-click a unit to pick it, then left-click to move or attack. Right-click clears the selection.</p>`}
   <label>Auto Overwatch by default<input id="autoWatch" type="checkbox"></label>
   <p>Everyone starts with this. The button in a mission changes only the selected soldiers. On Overwatch they react at once but hold their spot instead of running to cover.</p>
   <label>Show all units above mini-map<input id="showAllUnits" type="checkbox"></label>
   <label>FPS counter<input id="fps" type="checkbox"></label>
   ${prefs.cheats?`<small>CHEATS AND DEBUG</small>
   <label>God mode<input id="godMode" type="checkbox"></label>
   <p>Your hits kill. Hits on your squad cost 1 HP.</p>
   <label>Enemy vision<input id="enemyVision" type="checkbox"></label>
   <label>Weapon range line<input id="reachLine" type="checkbox"></label>
   <label>Clear fog of war<input id="clearFog" type="checkbox"></label>
   <label>Auto-contact separated units<input id="autoContact" type="checkbox"></label>
   <label>Old sight and weapon range<input id="oldReach" type="checkbox"></label>
   <label>New Behemoth model<input id="newTank" type="checkbox"></label>
   <label>Original Behemoth size<input id="oldTankSize" type="checkbox"></label>
   <label>Unlock Bonus Content<input id="bonusOpen" type="checkbox"></label>
   <p>Opens Night Training without winning the campaign, once it is locked. It’s open to everyone for now.</p>
   <button id="hideCheats">Turn off and hide</button>`:''}
   ${qualityPanel()}
   <label>Game speed<select id="speed"><option value="0.25">0.25x</option><option value="0.5">0.5x</option><option value="1">1x</option><option value="2">2x</option><option value="3">3x</option><option value="4">4x</option></select></label>`+back()
 }else if(view==='tutorial'){
  html='<h2>Tutorial</h2><p>Report to the first drill sergeant as the Commander. Learn the controls and lead your squad through eight tactical drills.</p><a class="go" href="'+start+'&mission=range&tutorial=1">Begin training</a>'+back()
 }else if(view==='players'){
  // A page opened from a folder has no server to meet at.
  html='<h2>Two Players</h2>'+(location.protocol==='file:'?'<p>This needs the game to come from a server. In the game folder, run <b>node server/local.cjs</b> and open the address it prints.</p>':
   '<p>Big Battle Test. You get a link to send to the other player. Your computer runs the battle, so keep the page open.</p>'+[['coop','Co-op','Share one base and its money against the SSF. Each of you has your own soldiers.'],['duel','Red against Blue','Texans on both sides, each with a base. Destroy the other base or its Commander.']].map(([mode,name,note])=>'<small>'+name.toUpperCase()+'</small><p>'+note+'</p>'+[['trucks','Supply Trucks'],['mcv','MCV']].map(([base,label])=>'<a data-match="'+mode+'" data-base="'+base+'" href="#players">'+name+': '+label+'</a>').join('')).join(''))+back('debug')
 }else if(view==='quit'){
  html='<h2>Quit game?</h2><p id="exitText">Close Orange Alarm and end this session?</p><button id="exit">Quit</button>'+back()
 }else{
  // Placing scenery needs a mouse, and a phone closes its own tabs.
  html=[['Tutorial','#tutorial'],['Campaign','#campaign'],['Mission Select','#select'],['Night Training',bonus()?start+'&mission=bigfoot':null,'<small>BONUS MISSION</small>',bonusLocked?'Finish the campaign to unlock it.':'Open for now. Later, finish the campaign to unlock it.'],
   !onPhone&&['Level Editor',start+'&editor=dry'],['Test/Debug','#debug'],['Settings','#settings'],!onPhone&&['Quit','#quit']].filter(Boolean).map(([t,to,tag,note],i)=>{
    const text='<b>0'+(i+1)+'</b>'+(tag?'<span>'+t+tag+'<em>'+note+'</em></span>':t);
    return !to?'<button class="bonus" disabled>'+text+'</button>':'<a '+(tag?'class="bonus" ':'')+'href="'+to+'">'+text+'</a>'
   }).join('')
 }
 page.innerHTML=html;
 if(view==='players')for(const a of page.querySelectorAll('[data-match]'))a.onclick=e=>{
  e.preventDefault();const room=[...crypto.getRandomValues(new Uint8Array(12))].map(n=>n.toString(36).padStart(2,'0')).join('');
  location.href=start+'&'+new URLSearchParams({mission:'bigbattle',base:a.dataset.base,mode:a.dataset.match,net:room,seat:1})
 };
 if(view==='settings')for(const key of Object.keys(prefs)){
  const field=key!=='cheats'&&(prefs.cheats||!cheatKeys.includes(key))&&document.getElementById(key);if(!field)continue;
  const toggle=field.type==='checkbox';
  field[toggle?'checked':'value']=prefs[key];
  field.oninput=()=>{
   prefs[key]=toggle?field.checked:Number(field.value);
   const unlock=key==='fps'&&++flips>=5&&!prefs.cheats;if(unlock)prefs.cheats=true;
   try{localStorage.setItem('orange-prefs',JSON.stringify(prefs))}catch{}
   if(key==='difficulty')levelText();
   theme();if(key==='kids')backdrop();if(unlock)menu()
  }
 }
 const levelText=()=>{const el=document.getElementById('level');if(el)el.value=['Easy','Medium','Hard','Very Hard'][prefs.difficulty]};
 if(view==='settings')levelText();
 if(view==='settings')wireQuality(prefs,()=>{try{localStorage.setItem('orange-prefs',JSON.stringify(prefs))}catch{}backdrop()});
 if(view==='settings'&&prefs.cheats)document.getElementById('hideCheats').onclick=()=>{
  flips=0;for(const k of ['cheats',...cheatKeys])prefs[k]=k==='reachLine';
  try{localStorage.setItem('orange-prefs',JSON.stringify(prefs))}catch{}
  menu()
 };
 const fresh=view==='campaign'&&team==='Texans'&&document.getElementById('newCampaign');
 if(fresh)fresh.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();prologue(()=>{location.href=fresh.href})};
 if(view==='quit')document.getElementById('exit').onclick=()=>{
  window.close();document.getElementById('exitText').textContent='Your browser keeps this tab open. Close it with Ctrl + W.'
 }
}
// The story so far, on black before the first mission. Each passage waits long enough
// to be read, then the next fades in beneath it.
const story=[
 "In 1935 China and Japan made peace, Japan doesn't invade in 1937. China rapidly industrializes.",
 'In 1972 a faltering USSR allies with the Chinese to stabilize their nation. In 1979 the two nations merge into the Sino-Soviet Federation (SSF).',
 'In 1985, after a secret arrangement with Mexico, SSF troops amass in secret on the US border...'
];
let intro;
function prologue(done){
 if(intro)return;
 const root=document.createElement('div');root.id='prologue';root.setAttribute('role','dialog');root.setAttribute('aria-label','The story so far');
 const lines=story.map(text=>{const p=document.createElement('p');p.textContent=text;root.append(p);return p});
 const hint=document.createElement('small');hint.textContent=onPhone?'TAP: NEXT':'CLICK OR SPACE: NEXT     ESC: SKIP';root.append(hint);
 document.body.append(root);portrait?.remove();portrait=null;clearTimeout(portraitTimer);
 let i=-1,timer;
 const leave=()=>{clearTimeout(timer);if(i>story.length)return;i=story.length+1;root.classList.add('out');setTimeout(done,900)};
 const next=()=>{
  clearTimeout(timer);if(++i>=story.length)return leave();
  lines[i].classList.add('shown');
  // About two and a half words a second, after the fade.
  timer=setTimeout(next,2600+story[i].split(' ').length*400)
 };
 intro={next,leave};root.onclick=next;
 // One painted frame on plain black first, so the first passage also fades.
 timer=setTimeout(next,900)
}
// Coming back with the browser's Back button should find the menu, not a black page.
window.addEventListener('pageshow',e=>{if(e.persisted&&intro){document.getElementById('prologue')?.remove();intro=null;backdrop()}});
onhashchange=menu;
onkeydown=e=>{
 if(intro){if(e.key==='Escape')intro.leave();else if(!e.repeat&&[' ','Enter','ArrowRight'].includes(e.key)){e.preventDefault();intro.next()}return}
 if(e.key==='Escape')page.querySelector('.back')?.click()
};
menu();backdrop();
