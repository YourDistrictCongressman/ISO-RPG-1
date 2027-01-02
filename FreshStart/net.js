'use strict';
// Two players on the Big Battle Test, together (coop) or against each other (duel).
//   mission.html?mission=bigbattle&mode=coop|duel&net=ROOM&seat=1|2
// Seat 1's browser runs the match (the boss). Seat 2's runs the same game to draw it, but where everybody is, who is
// hurt and what gets built comes from seat 1 ten times a second, and its own orders are sent there to be carried out.
// server/worker.js only passes messages between the two.
//
// `view` is the side the game is looking from. In a duel every unit keeps its real side, and `enemy`, `root.visible`
// and the Commander are answered for whoever `view` is. So each player's units are "ours" while their turn is worked
// out, and no rule had to be written twice.
let view=1;
function setView(side){if(side===view)return;operation?.swap?.(side);view=side}
const net=(()=>{
 const q=new URLSearchParams(window.location?.search),room=q.get('net'),on=!!room&&q.get('mission')==='bigbattle',seat=q.get('seat')==='2'?2:1;
 const duel=on&&q.get('mode')==='duel';
 return {on,room,seat,duel,coop:on&&!duel,me:duel?seat:1,guest:on&&seat===2,boss:!on||seat===1,who:seat,
  // Filled in by wire(). On your own these do nothing.
  ask:()=>false,owns:()=>true,wire(){},start(){},kill(){}}
})();
// The second side is blue on both screens.
const inBlue=enemy=>!!enemy!==(view===2),sideFor=u=>net.duel?u.side:u.enemy?2:1;

if(net.on)(()=>{
 const STEP=.1,BUILD=1,r2=v=>Math.round(v*100)/100;
 // Rules both players must share. What is only about your own screen comes from your own settings.
 const shared={speed:1,difficulty:1,cheats:false,godMode:false,clearFog:false,enemyVision:false,autoContact:false,oldReach:false,newTank:false,oldTankSize:false,autoWatch:false,kids:false};
 {
  const q=new URLSearchParams(location.search);let mine={};try{mine=JSON.parse(localStorage.getItem('orange-prefs'))||{}}catch{}
  for(const k in mine)if(!q.has(k)&&!(k in shared))q.set(k,mine[k]);
  for(const k in shared)q.set(k,shared[k]);
  history.replaceState(null,'','?'+q)
 }
 net.owns=u=>net.duel||!u.owner||u.owner===net.who;

 // ---- Who is who
 const ids=new Map(),names=new WeakMap();let last=0;
 const name=(u,id=++last)=>{names.set(u,id);ids.set(id,u);last=Math.max(last,id);return id},idOf=u=>names.get(u)||(net.guest?0:name(u));
 if(net.duel){
  const heroes=[];Object.defineProperty(ridge,'hero',{get:()=>heroes[view],set(u){heroes[view]=u}});
  net.take=u=>{
   if(u.side)return;u.side=u.enemy?3-view:view;const root=u.root,seen=[0,root.visible,root.visible];
   Object.defineProperty(u,'enemy',{get:()=>u.side!==view,set(){},configurable:true});
   Object.defineProperty(root,'visible',{get:()=>seen[view],set(v){seen[view]=v},configurable:true})
  };
  // Everybody on each side, worked out once a step.
  net.rolls=()=>[0,1,2].map(s=>{if(!s)return 0;setView(s);const list=team();if(s===2)setView(net.me);return list});
  net.spot=(u,rolls)=>{const s=view;setView(3-s);u.root.visible=!!u.actor||inTeamSight(rolls[3-s],sight(u),u);setView(s)}
 }

 // ---- Messages. Units, buildings, blocks and places are written down by name.
 const keyOf=b=>[b.kind||(b.sand?'sand':''),b.x.toFixed(1),b.z.toFixed(1)].join(':');
 const findBlock=k=>[...blocks,...ridge.works].find(b=>keyOf(b)===k);
 function enc(v,deep=0){
  if(v==null||typeof v!=='object')return typeof v==='function'?null:typeof v==='number'?r2(v):v;
  if(v.u?.plot===v)return {$b:operation.test.buildings.indexOf(v)};
  if(v.plot)return {$b:operation.test.buildings.indexOf(v.plot),unit:1};
  if(names.has(v))return {$u:names.get(v)};
  if(blocks.includes(v)||ridge.works.includes(v))return {$k:keyOf(v)};
  if(deep>3)return null;
  if(Array.isArray(v))return v.map(x=>enc(x,deep+1));
  const out={};if(v.isVector3)out.$v=1;
  for(const k of Object.keys(v))if(!v.isVector3||k!=='isVector3'){const e=enc(v[k],deep+1);if(e!=null)out[k]=e}
  return out
 }
 function dec(v){
  if(v==null||typeof v!=='object')return v;
  if('$b' in v){const b=operation.test.buildings[v.$b];return v.unit?b?.u:b}
  if('$u' in v)return ids.get(v.$u);if('$k' in v)return findBlock(v.$k);
  if(Array.isArray(v))return v.map(dec);
  const out=v.$v?V(+v.x||0,+v.z||0,+v.y||0):{};
  for(const k of Object.keys(v))if(!'$v x y z __proto__'.split(' ').includes(k)||!v.$v&&k!=='__proto__')out[k]=dec(v[k]);
  return out
 }

 // ---- The line to the other player
 let socket,tries=0,peer=false,playing=false,over=false,heard=0,stopped=false;
 const sent=new Map();
 const key=(()=>{const k='oa.seat.'+net.room+net.seat;let v;try{v=sessionStorage.getItem(k)}catch{}v||=crypto.getRandomValues(new Uint32Array(3)).join('-');try{sessionStorage.setItem(k,v)}catch{}return v})();
 const q=new URLSearchParams(location.search),relay=q.get('relay')||(location.protocol==='file:'?'ws://localhost:8787':location.origin.replace(/^http/,'ws'));
 const post=m=>{if(socket?.readyState===1)socket.send(JSON.stringify(m))};
 function connect(){
  socket=new WebSocket(relay+'/room/'+encodeURIComponent(net.room)+'?seat='+net.seat+'&key='+key);
  socket.onopen=()=>{tries=0;if(net.guest)post({ready:BUILD})};
  socket.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}hear(m)};
  socket.onclose=e=>{
   if(stopped||over)return;
   if(e.code===4001){stopped=true;return board('This match is full','Two players are already in it. Ask for a new link.')}
   if(peer){peer=false;hold()}else if(!playing)board('No connection to the server','Trying again.');
   setTimeout(connect,Math.min(8000,500*2**tries++))
  }
 }
 const link=()=>{const p=new URLSearchParams({mission:'bigbattle',base:options.get('base')||'trucks',mode:net.duel?'duel':'coop',net:net.room,seat:2});if(q.get('relay'))p.set('relay',relay);return location.href.split('?')[0]+'?'+p};
 const esc=t=>String(t).replace(/[<>&"]/g,c=>'&#'+c.charCodeAt(0)+';');
 function board(title,text,extra=''){paused=true;$('dialog').hidden=false;$('dialog').innerHTML='<small>TWO PLAYERS &nbsp; / &nbsp; '+(net.duel?'RED AGAINST BLUE':'CO-OP')+'</small><h2>'+title+'</h2><p>'+text+'</p>'+extra+'<p><button onclick="document.getElementById(\'escapeGame\').click()">Main menu</button></p>'}
 function lobby(){
  board('Waiting for the other player','Send them this link. The battle starts when they have loaded it. Keep this page open and in front.'+(location.hostname==='localhost'?' This link only works on this computer. For someone on your network, open the other address that the server printed.':''),'<p><input id="invite" readonly style="width:100%;box-sizing:border-box;padding:8px" value="'+esc(link())+'"></p><button class="active" id="copyInvite">Copy link</button>');
  $('invite').onclick=e=>e.target.select();$('copyInvite').onclick=()=>{$('invite').select();(navigator.clipboard?.writeText(link())||Promise.reject()).catch(()=>document.execCommand('copy')).finally?.(()=>$('copyInvite').textContent='Copied')}
 }
 // The other player is gone for now.
 function hold(){
  if(over)return;
  board(net.guest?'Lost the other player':'The other player dropped out','The battle is paused. It goes on by itself when they are back'+(net.guest?'. Their computer runs the match, so if they closed the page it is over.':', on the same link.'),!net.guest&&net.coop?'<button class="active" id="goOn">Play on alone</button>':'');
  if($('goOn'))$('goOn').onclick=()=>showPause(false)
 }
 function begin(){playing=true;heard=performance.now();showPause(false)}
 function hear(m){
  heard=performance.now();
  if(m.sys){
   const was=peer;peer=m.sys==='here';
   if(!peer){if(was&&playing)hold();return}
   if(net.guest){if(playing&&m.fresh)return location.reload();post({ready:BUILD})}return
  }
  if(over)return;
  if(net.boss){
   if(m.ready){if(m.ready!==BUILD)return board('Different versions','Both players need to reload the page.');peer=true;sent.clear();if(!playing||paused)begin();post({go:1});tell();return}
   if(m.run)return carryOut(m);
  }else{
   if(m.go)return begin();
   if(m.s)return take(m);
   if(m.echo)return perform(m.echo,m.ids,m.args);
   if(m.say)return rawSay(m.say);
   if(m.end){over=true;net.won=m.end===(net.duel?2:1);operation.result=net.duel?net.won?'Victory':m.text:m.text;return rawFinish(net.won)}
  }
  if('pause' in m)showPause(m.pause)
 }

 // ---- Seat 1 tells seat 2 what has changed
 function tell(){
  const out={},put=(k,v)=>{const t=JSON.stringify(v);if(sent.get(k)!==t){sent.set(k,t);out[k]=v}};
  operation.state(put);
  for(const u of units){
   if(u.plot)continue;const id=idOf(u);
   put('p'+id,[r2(u.p.x),r2(u.p.z),u.tank?r2(u.root.rotation.y):0]);put('u'+id,card(u))
  }
  for(const b of [...blocks,...ridge.works])if(b.destroyed)put('x'+keyOf(b),1);
  post({s:out,c:r2(clock)})
 }
 const flags=['watch','prone','passive','spreadOut','keepBack','fleeing','holdFire','leaving','post','dummy'];
 const kindOf=u=>u.kind?.harvester?'harvester':u.kind?.mech||(u.tank?({SIEGE:'siege',APC:'carrier',HELI:'heli'})[u.kind?.tag]||(u.kind?'car':'tank'):u.role);
 function card(u){
  const c={k:kindOf(u),e:sideFor(u),h:Math.ceil(u.hp),m:Math.round(u.max),f:flags.reduce((n,k,i)=>n|(u[k]?1<<i:0),0)};
  const path=(u.yielding?.path||u.path).slice(0,16);if(path.length)c.g=path.flatMap(p=>[r2(p.x),r2(p.z)]);
  if(u.owner)c.o=u.owner;if(u.frags)c.n=u.frags;if(u.autoWatch!=null)c.w=+u.autoWatch;
  const t=u.forced||u.focus;if(t&&(names.has(t)||t.plot))c.t=enc(t);
  if(u.slot&&!u.slot.b.tank)c.s=[r2(u.slot.p.x),r2(u.slot.p.z)];
  if(u.squadUp)c.q=[u.squadUp.n,u.squadUp.shape,+u.squadUp.together,+u.squadUp.watch];
  if(u.driver)c.d=idOf(u.driver);
  if(u.kind?.harvester)c.j=[u.job,Math.round(u.load)];const hands=operation.handsOf(u);if(hands)c.b=hands;
  if(u.toss?.goal)c.T=[r2(u.toss.goal.x),r2(u.toss.goal.z)];
  if(u.openAt!=null)c.z=1;if(u.hp<=0&&u.lastBlow)c.x=u.lastBlow;
  return c
 }

 // ---- Seat 2 puts it on the screen
 const truth=new WeakMap(),squads=new Map();let fixing=false,hostClock=0;
 const fixed=run=>{const was=fixing;fixing=true;try{return run()}finally{fixing=was}};
 function take(m){
  hostClock=m.c;if(Math.abs(clock-m.c)>1)clock=m.c;rate=clamp(1+(m.c+.06-clock)*.6,.4,1.8);
  fixed(()=>{
   const list=Object.entries(m.s),me=view;
   for(const [k,v] of list)if(k[0]==='u'&&!ids.has(+k.slice(1)))make(+k.slice(1),v,m.s['p'+k.slice(1)]||[0,0,0]);
   for(const [k,v] of list){
    if(k[0]==='x'){const b=findBlock(k.slice(1));if(b&&!b.destroyed)rawBroken(b,true)}
    else if(k[0]!=='u'&&k[0]!=='p')operation.apply(k[0],k.slice(1),v)
   }
   for(const [k,v] of list){
    const u=ids.get(+k.slice(1));if(!u||k[0]!=='u'&&k[0]!=='p')continue;
    const t=truth.get(u)||{};truth.set(u,t);if(k[0]==='p')t.p=v;else{t.c=v;t.path=(v.g||[]).reduce((l,x,i,g)=>i%2?l:[...l,groundV(x,g[i+1])],[])}
   }
   for(const u of [...units])if(truth.has(u)){if(net.duel)setView(u.side);settle(u,truth.get(u))}
   setView(me)
  });
  if(dirty)redraw()
 }
 function make(id,c,p){
  const me=view;if(net.duel)setView(c.e);
  const pilot=c.d&&ids.get(c.d),u=operation.make(c.k,p[0],p[1],!net.duel&&c.e===2,pilot);name(u,id);if(c.d&&!pilot&&u.driver)name(u.driver,c.d);
  u.p.x=p[0];u.p.z=p[1];if(u.tank)u.root.rotation.y=p[2];setView(me);if(view===sideFor(u)&&net.owns(u))dirty=true
 }
 function settle(u,{c,p}){
  if(!c)return;if(!alive(u)){return}
  // Whoever is not walking by himself is put where he belongs.
  if(p&&!u.climb){const far=Math.hypot(p[0]-u.p.x,p[1]-u.p.z);if(far>5||far>.1&&(u.dummy||u.actor||u.stationJob||c.z)){u.p.copy(groundV(p[0],p[1]));if(u.tank)u.root.rotation.y=p[2]}else if(far>1.5)u.p.lerp(groundV(p[0],p[1]),.35)}
  if(c.h<=0)return net.kill(u,c.x);
  if(u.hp!==c.h)dirty=true;u.max=c.m;u.hp=c.h;u.owner=c.o;if(c.w!=null)u.autoWatch=!!c.w;if(c.n!=null||u.frags)u.frags=c.n||0;
  flags.forEach((k,i)=>{const on=!!(c.f>>i&1);if(k==='dummy'?u.crew||u.kind?.enter||c.z:k!=='leaving'||u.crew){if(k==='leaving'&&on&&!u.leaving)rawDown(u);else if(!!u[k]!==on)u[k]=on}});
  if(u.fleeing){u.retreatThreat||=u.p.clone();u.fleeUntil=clock+.5}
  u.focus=c.t?dec(c.t)||null:null;
  if(!u.slot?.b.tank)u.slot=c.s&&slots.find(s=>Math.abs(s.p.x-c.s[0])<.03&&Math.abs(s.p.z-c.s[1])<.03)||null;
  if(c.q){const k=[sideFor(u),c.o,c.q[0]].join();let s=squads.get(k);if(!s)squads.set(k,s={n:c.q[0],dir:null});s.shape=c.q[1];s.together=!!c.q[2];s.watch=!!c.q[3];u.squadUp=s}else u.squadUp=null;
  if(c.j){u.job=c.j[0];u.load=c.j[1]}
  operation.hands(u,c.b);if(c.z)operation.parked(u);
  if(u.kind?.enter){const e=ids.get(c.d);if(e&&!u.driver&&units.includes(e)){conceptTanks.climbIn(e,u)}else if(!c.d&&u.driver&&!conceptTanks.riders.some(r=>r.u===u))conceptTanks.climbOut(u)}
  if(c.T&&!u.toss?.launched&&!u.toss?.goal){aside(()=>{if(!u.toss)equipThrow(u);u.toss.goal=groundV(...c.T)})}
 }
 net.seats=(u,list)=>{
  for(const [id] of list){const e=ids.get(id);if(e&&units.includes(e)&&!u.crew.some(r=>r.e===e))rawAboard(e,u)}
  if(!list.length&&u.crew.length&&!u.leaving)rawDown(u)
 };
 net.crew=u=>u.crew?u.crew.filter(r=>!r.out).map(r=>[idOf(r.e),r.seat]):[];

 // ---- Orders. Seat 2 asks, seat 1 carries them out with the asker's units and side.
 const list=()=>chosen().filter(net.owns).map(idOf);
 const can={};
 let inTick=false,acted=false,dirty=false;
 const mayRun=u=>u&&alive(u)&&!u.enemy&&net.owns(u);
 function aside(run){const was=[thrower,grenading];thrower=null;grenading=false;try{run()}finally{[thrower,grenading]=was}}
 function asOther(idList,run){
  const me=view,was=acting;net.who=2;if(net.duel)setView(2);
  acting=(Array.isArray(idList)?idList:[]).map(i=>ids.get(i)).filter(mayRun);acted=true;
  try{operation.quietly(run)}catch(e){console.warn('Order refused',e)}finally{acting=was;acted=false;net.who=1;setView(me);dirty=true}
 }
 function carryOut(m){
  if(!playing||ended)return;
  asOther(m.ids,()=>{
   const args=(m.args||[]).map(dec);
   if(Object.hasOwn(operation.asks,m.run))return operation.asks[m.run](...args);
   if(Object.hasOwn(can,m.run))can[m.run](...args)
  })
 }
 net.ask=(what,...args)=>{if(!net.guest||fixing)return false;if(!inTick)post({run:what,ids:list(),args:args.map(a=>enc(a))});return true};
 // These also play on seat 2's screen as they happen, whoever did them.
 const echoes=new Set(['deployBags','popSmoke','fireRocket','useCigar','serviceTeam','reloadSelected']);
 function perform(what,idList,args){const was=acting,me=view;acting=idList.map(i=>ids.get(i)).filter(Boolean);if(net.duel&&acting[0])setView(acting[0].side);try{fixed(()=>raw[what]?.(...args.map(dec)))}catch(e){console.warn(e)}finally{acting=was;setView(me)}}

 let rawSay,rawFinish,rawPause,rawBroken,rawDown,rawAboard,rawRefresh;const raw={};
 const showPause=show=>{rawPause(show);if(!show)heard=performance.now()};
 function redraw(){dirty=false;rawRefresh()}
 net.wire=()=>{
  if(net.duel){const push=units.push;units.push=function(...l){for(const u of l)net.take(u);return push.apply(this,l)}}
  // What a player may order. Anything to do with the mouse or the camera stays on his own side.
  const orders={order,assignMedic,forceOrder,sendAboard,climbDown,giveSeat,toggleSpread,toggleProne,overwatch,toggleAutoWatch,toggleReturnFire,toggleSquad,setSquad,deployBags,popSmoke,fireRocket,useCigar,serviceTeam,reloadSelected,keepBack,
   board(e,u){if(mayRun(e))conceptTanks.board(e,u)},leave(u){if(mayRun(u))conceptTanks.climbOut(u)},
   throwAt(u,p){if(mayRun(u)&&u.frags)aside(()=>{const was=acting;acting=[u];equipThrow(u);order(p,null,false);if(grenading)cancelThrow();acting=was})}};
  Object.assign(raw,orders);
  for(const [k,f] of Object.entries(orders))can[k]=(...a)=>{
   // Someone else's unit can be named in an order only as its target.
   if(['climbDown','giveSeat'].includes(k)&&!mayRun(a[0])&&!(a[0]?.plot&&!a[0].enemy))return;
   if(echoes.has(k))post({echo:k,ids:chosen().map(idOf),args:a.map(x=>enc(x))});return f(...a)
  };
  const mine=k=>(...a)=>{
   if(net.boss){if(!acted&&!inTick&&echoes.has(k))post({echo:k,ids:chosen().map(idOf),args:a.map(x=>enc(x))});return raw[k](...a)}
   if(fixing||inTick&&!acting)return fixing?raw[k](...a):undefined;
   // Queued orders are kept here and sent when their turn comes.
   if(planning())return raw[k](...a);
   post({run:k,ids:list(),args:a.map(x=>x instanceof Event?null:enc(x))});return true
  };
  const plainOrder=mine('order');
  order=(p,target,queue,hero)=>{
   if(net.boss||!grenading||fixing)return plainOrder(p,target,queue,hero);
   const u=grenadierAt(p);if(u!==thrower){endThrow(thrower);equipThrow(u)}
   post({run:'throwAt',ids:[idOf(u)],args:[enc(u),enc(p)]});grenading=false;const t=u.toss;setTimeout(()=>{if(u.toss===t&&t&&!t.goal)cancelThrow(u)},1500)
  };
  assignMedic=mine('assignMedic');forceOrder=mine('forceOrder');sendAboard=mine('sendAboard');climbDown=mine('climbDown');giveSeat=mine('giveSeat');toggleSpread=mine('toggleSpread');toggleProne=mine('toggleProne');overwatch=mine('overwatch');
  toggleAutoWatch=mine('toggleAutoWatch');toggleReturnFire=mine('toggleReturnFire');toggleSquad=mine('toggleSquad');setSquad=mine('setSquad');deployBags=mine('deployBags');popSmoke=mine('popSmoke');fireRocket=mine('fireRocket');useCigar=mine('useCigar');serviceTeam=mine('serviceTeam');reloadSelected=mine('reloadSelected');keepBack=mine('keepBack');
  rawDown=raw.climbDown;rawAboard=climbAboard;if(net.guest)climbAboard=(e,u,want)=>{if(fixing)rawAboard(e,u,want)};

  // Words and panels belong to one player. Those of the other side are passed on.
  rawSay=say;say=t=>{
   if(net.boss&&(acted||inTick&&(net.coop||view!==net.me)))post({say:t});
   if(acted||view!==net.me||net.guest&&inTick)return;rawSay(t)
  };
  const talk=speak,call=callOut;speak=(...a)=>{if(view===net.me&&!acted)talk(...a)};callOut=(...a)=>{if(view===net.me)call(...a)};
  rawRefresh=refresh;refresh=()=>{if(acted||inTick||fixing||view!==net.me)dirty=true;else rawRefresh()};
  const pick=select;select=l=>pick(l.filter(net.owns));
  rawPause=pause;pause=show=>{if(!playing||over)return;showPause(show);post({pause:show})};
  const conf=gameSettings;gameSettings=()=>{conf();for(const id of ['setKids','setLevel','setSpeed','setWatch','cheats']){const el=$(id);(id==='cheats'?el:el?.closest('label'))?.remove()}};
  const keep=savePrefs;savePrefs=()=>{let old={};try{old=JSON.parse(localStorage.getItem('orange-prefs'))||{}}catch{}keep();try{const now=JSON.parse(localStorage.getItem('orange-prefs'));for(const k in shared)if(k in old)now[k]=old[k];else delete now[k];localStorage.setItem('orange-prefs',JSON.stringify(now))}catch{}};
  rawFinish=finish;finish=win=>{
   if(net.guest||over)return;const side=net.duel?win?view:3-view:win?1:0,text=operation.result;over=true;
   tell();post({end:side,text});setView(net.me);net.won=side===net.me;if(net.duel&&net.won)operation.result='Victory';rawFinish(net.won)
  };

  // Only seat 1 hurts anyone or breaks anything. On seat 2 a hit still shows.
  const hurt=damage;
  damage=(u,power,source,heavy=false,...rest)=>{
   const me=view;if(net.duel&&u.side)setView(u.side);
   if(net.boss||fixing){const was=u.hp;hurt(u,power,source,heavy,...rest);if(was>0&&u.hp<=0)u.lastBlow=[source?r2(source.x):null,source?r2(source.z):null,+heavy]}
   else if(u.hp>0){const was=u.hp;u.hp=9999;hurt(u,1,source,heavy,...rest);u.hp=was;if(u.mech)conceptTanks.jolt(u,power,source)}
   setView(me)
  };
  net.kill=(u,blow)=>fixed(()=>{const p=blow?.[0]!=null?V(blow[0],blow[1]):null;u.hp=Math.min(u.hp,1)||1;damage(u,99999,p,!!blow?.[2])});
  rawBroken=setBroken;if(net.guest)setBroken=(b,broken,silent)=>{if(fixing||!broken)rawBroken(b,broken,silent)};
  // Units on seat 2 follow seat 1's routes, and slide the last bit to where they really are.
  const walk=moveUnit;
  if(net.guest)moveUnit=(u,aim,dt)=>{
   const t=truth.get(u);if(!t?.p)return walk(u,aim,dt);u.yielding=null;
   while(t.path.length>1&&D(u.p,t.path[0])<.5)t.path.shift();
   u.path=t.path;const went=walk(u,aim,dt);follow(u,dt);return went
  };
  // A helicopter works out its own flight on both screens, and never comes through moveUnit.
  const fly=HELI.fly;if(net.guest)HELI.fly=(u,dt)=>{fly(u,dt);follow(u,dt)};
  const follow=(u,dt)=>{
   const t=truth.get(u);if(!t?.p)return;const dx=t.p[0]-u.p.x,dz=t.p[1]-u.p.z,far=Math.hypot(dx,dz);
   if(far>5){u.p.x=t.p[0];u.p.z=t.p[1]}else if(far>.03&&!u.climb){const k=Math.min(1,dt*(far>1.5?6:3));u.p.x+=dx*k;u.p.z+=dz*k}
   if(u.tank)u.root.rotation.y+=wrap(t.p[2]-u.root.rotation.y)*Math.min(1,dt*4)
  };
  const step=update;let due=0;
  update=dt=>{
   if(!playing)return;
   if(net.guest&&performance.now()-heard>4000&&!paused){hold();return}
   inTick=true;try{step(dt)}finally{inTick=false;setView(net.me)}
   if(net.boss&&!ended&&clock>=due){due=clock+STEP;tell()}
   if(dirty&&!ended)redraw()
  };
 };
 net.start=()=>{
  for(const u of units)if(!u.plot)name(u);
  $('pace').hidden=true;
  if(net.guest)board('Joining the battle','Waiting for the other player\'s computer.');else lobby();
  connect();
  // A browser stops drawing a page nobody is looking at. The match has to go on for the other player.
  const tick=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'])));let was=0;
  tick.onmessage=()=>{const now=performance.now();if(document.hidden&&playing&&!paused&&!ended){let left=Math.min(.5,(now-was)/1000)*rate;for(;left>.001&&!ended;left-=1/30)update(Math.min(1/30,left))}was=now}
 };
 net.debug={ids,truth,tell,get peer(){return peer},get playing(){return playing}}
})();
