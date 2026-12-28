'use strict';
const page=document.getElementById('page'),foot=document.getElementById('foot');
const teams={Texans:'#ff5743',Blue:'#50b3ff',Green:'#83cf58'};
const prefs={showAllUnits:false,enemyVision:false,clearFog:false,autoContact:false,fps:false,kids:false,volume:100,shadows:true,speed:1,cheats:false,godMode:false};
const cheatKeys=['godMode','enemyVision','clearFog','autoContact'];
try{Object.assign(prefs,JSON.parse(localStorage.getItem('orange-prefs')))}catch{}
const incoming=new URLSearchParams(location.search||"");
if(incoming.has('kids')){
 for(const k in prefs)if(incoming.has(k))prefs[k]=typeof prefs[k]==='boolean'?incoming.get(k)==='true':+incoming.get(k);
 try{localStorage.setItem('orange-prefs',JSON.stringify(prefs));history.replaceState(null,'','index.html')}catch{}
}
// Hidden cheats are also off, so nothing runs that Settings does not show.
if(!prefs.cheats)for(const k of cheatKeys)prefs[k]=false;
let flips=0;
const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let portrait,portraitTimer;
function backdrop(){
 clearTimeout(portraitTimer);
 const art=document.getElementById('art');
 const src=prefs.kids?null:'splash.html?mission=range&portrait=1&live=1&volume=0&shadows='+prefs.shadows+'&build=0852'+(motion?.matches?'&freeze=1':'');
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
 foot.textContent='OA  /  0.85.2'+(prefs.kids?'     +     KID\'S MODE':'')
}
function back(to='home'){return '<a class="back" href="#'+to+'">&larr; Back</a>'}
function link(dest,title,lead=''){return '<a href="#'+dest+'">'+lead+title+'</a>'}
function badge(t){return '<span class="mark" style="--team:'+teams[t]+'"></span>'}
function menu(){
 const [view,which]=location.hash.slice(1).split('/');
 const team=Object.hasOwn(teams,which)?which:'Texans';
 const names=Object.keys(teams);
 document.body.classList.toggle('sub',!!view&&view!=='home');
 theme();
 let html='';
 const listing=view==='select'||view==='campaign';
 document.body.classList.toggle('listing',listing);
 const start='mission.html?build=0852&'+new URLSearchParams(prefs);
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
    html+='<a href="'+start+'&campaign=texans&mission=dry">New campaign</a><p>Progress saves at the start of each mission.'+(checkpoint?' Starting over replaces your checkpoint.':'')+'</p>'
   }else html+='<p>'+team+' campaign coming soon</p>'
  }else for(const [i,[mission,title]] of missions.entries()){
   const id='<b>'+String(i+1).padStart(2,'0')+'</b>';
   html+=team==='Texans'?'<a '+(i?'':'class="go" ')+'href="'+start+'&mission='+mission+'">'+id+title+'</a>':'<button disabled>'+id+' Coming soon</button>'
  }
  if(view==='select')html+='<small>UNIVERSAL MAPS</small><a href="'+start+'&mission=range">Test Range</a>';
  html+=back()
 }else if(view==='settings'){
  html=`<h2>Settings</h2><label>Kid's Mode<input id="kids" type="checkbox"></label>
   <p>Water blasters, balloons and naps. No blood or smoking.</p>
   <label>Sound volume<input id="volume" type="range" min="0" max="100"></label>
   <label>Show all units above mini-map<input id="showAllUnits" type="checkbox"></label>
   <label>FPS counter<input id="fps" type="checkbox"></label>
   ${prefs.cheats?`<small>CHEATS AND DEBUG</small>
   <label>God mode<input id="godMode" type="checkbox"></label>
   <p>Your hits kill. Hits on your squad cost 1 HP.</p>
   <label>Enemy vision<input id="enemyVision" type="checkbox"></label>
   <label>Clear fog of war<input id="clearFog" type="checkbox"></label>
   <label>Auto-contact separated units<input id="autoContact" type="checkbox"></label>
   <button id="hideCheats">Turn off and hide</button>`:''}
   <label>Shadows<input id="shadows" type="checkbox"></label>
   <label>Game speed<select id="speed"><option value="0.25">0.25x</option><option value="0.5">0.5x</option><option value="1">1x</option><option value="2">2x</option><option value="3">3x</option><option value="4">4x</option></select></label>`+back()
 }else if(view==='tutorial'){
  html='<h2>Tutorial</h2><p>Report to the first drill sergeant as the Commander. Learn the controls and lead your squad through eight tactical drills.</p><a class="go" href="'+start+'&mission=range&tutorial=1">Begin training</a>'+back()
 }else if(view==='quit'){
  html='<h2>Quit game?</h2><p id="exitText">Close Orange Alarm and end this session?</p><button id="exit">Quit</button>'+back()
 }else{
  html=['Tutorial','Campaign','Mission Select','Test Range','Level Editor','Settings','Quit'].map((t,i)=>{
   const label='<b>0'+(i+1)+'</b>';
   return i===4?'<a href="'+start+'&editor=dry">'+label+t+'</a>':i===3?'<a href="'+start+'&mission=range">'+label+t+'</a>':link(['tutorial','campaign','select',null,null,'settings','quit'][i],t,label)
  }).join('')
 }
 page.innerHTML=html;
 if(view==='settings')for(const key of Object.keys(prefs)){
  const field=key!=='cheats'&&(prefs.cheats||!cheatKeys.includes(key))&&document.getElementById(key);if(!field)continue;
  const toggle=field.type==='checkbox';
  field[toggle?'checked':'value']=prefs[key];
  field.oninput=()=>{
   prefs[key]=toggle?field.checked:Number(field.value);
   const unlock=key==='fps'&&++flips>=5&&!prefs.cheats;if(unlock)prefs.cheats=true;
   try{localStorage.setItem('orange-prefs',JSON.stringify(prefs))}catch{}
   theme();if(key==='kids'||key==='shadows')backdrop();if(unlock)menu()
  }
 }
 if(view==='settings'&&prefs.cheats)document.getElementById('hideCheats').onclick=()=>{
  flips=0;for(const k of ['cheats',...cheatKeys])prefs[k]=false;
  try{localStorage.setItem('orange-prefs',JSON.stringify(prefs))}catch{}
  menu()
 };
 if(view==='quit')document.getElementById('exit').onclick=()=>{
  window.close();document.getElementById('exitText').textContent='Your browser keeps this tab open. Close it with Ctrl + W.'
 }
}
onhashchange=menu;
onkeydown=e=>{if(e.key==='Escape')page.querySelector('.back')?.click()};
menu();backdrop();
