'use strict';
// Campaign 2, first test map: "Big Battle Test". battle-kit.js has the models.
// The same map with two ways to get a base, so one of them can be cut:
//  ?base=trucks  Two supply trucks park on their outriggers. Engineers get out and build everything by hand.
//  ?base=mcv     An oil rig on wheels folds out into the base. Buildings and defenses are made in two queues and placed in one go.
// A building is a tank unit that never moves (actor), so everything that hunts, hits and wrecks armour works on it.
function bigBattle(){
const byHand=options.get('base')!=='mcv',TILE=3,enemyBase=V(64,-66),homes=[null,V(-62,66),V(62,-66)];
// Everything one player owns besides units and buildings. Player two's is swapped in while the game works for that side (net.js).
let start=homes[1];
const PLANS={
 core:{name:byHand?'Field HQ':'Mobile base',hp:2400,store:1000},
 barracks:{name:'Barracks',cost:300,time:14,hp:1100,needs:'core',note:'Trains infantry'},
 factory:{name:'Armor Works',cost:500,time:22,hp:1500,needs:'core',note:'Builds Behemoths, Northers, Tin Stars and Roughneck harvesters'},
 yard:{name:'Mech Yard',cost:400,time:18,hp:1300,needs:'factory',note:'Trains Mech Pilots and repairs mechs and armor in its bay. Its radar and satellite uplink let a pilot use Assuming Control and Twin Stick'},
 radar:{name:'Radar Station',cost:450,time:16,hp:1000,needs:'factory',note:'Trains radio operators and guides the jets they call. After an airstrike it needs a minute. Two stations can guide twice as many'},
 depot:{name:'Oil Depot',cost:250,time:12,hp:900,needs:'core',store:1000,note:'Lets you hold $1,000 more, and harvesters sell their oil here. The first one comes with a Roughneck.'},
 sentry:{name:'Sentry Gun',cost:100,time:6,hp:260,needs:'core',note:'A prototype from the eighties: a machine gun, a camera and a steel box. It fires by itself. Lighter than the Gun Nest'},
 nest:{name:'Gun Nest',cost:150,time:8,hp:420,needs:'barracks',note:'A heavy machine gun behind sandbags. A soldier has to man it. Good against infantry'},
 turret:{name:'Cannon Turret',cost:350,time:14,hp:900,needs:'factory',note:'The Behemoth\'s twin guns on an armored base. It fires by itself. Good against armor'}
};
const SIZE={core:[12,12],barracks:[12,9],factory:[15,12],yard:[15,12],radar:[12,9],depot:[12,9],nest:[6,6],turret:[6,6],sentry:[3,3]};
// Laid in 3 m pieces along the grid. SSF men who are shut out pull them down.
const LINES={sand:{name:'Sandbags',cost:10,time:1.2,h:.94,note:'Low cover. Soldiers shoot over it and climb it'},fence:{name:'Fence',cost:10,time:1.2,h:2.15,note:'Stops men on foot. Everyone can see and shoot through it. Enemy tanks flatten it'},wall:{name:'Wall',cost:25,time:2.4,h:1.86,note:'Stops men, tanks and bullets. Explosives break it'}};
// What the guns of a defense do. They aim and fire by themselves.
const GUNS={nest:{armed:true,gun:'mg',wait:.11,range:15,swing:3,dip:.5,fixed:true,seats:[{at:[0,-.8,-.14],on:'turret',gun:true}],doors:[[0,-3.4],[3.4,0],[-3.4,0],[0,3.4]],grip:[.12,.04,-.34]},sentry:{armed:true,gun:'mg',wait:.16,range:13,swing:2.2,dip:.5},turret:{armed:true,wait:3.2,hit:.9,reach:2.6,range:19,swing:1.3,dip:.3}};
const TABS=[['base','Base'],['infantry','Infantry'],['armor','Armor'],['defense','Defense']],HOME={core:'base',barracks:'infantry',factory:'armor',yard:'armor',radar:'infantry',nest:'defense',sentry:'defense',turret:'defense'};
const TROOPS=[['rifle','Rifleman',40,4],['gunner','Machine gunner',80,6],['medic','Medic',70,6],['engineer','Engineer',60,5],['bazooka','Demolitions',110,7],['scout','Scout',60,5]];
const ARMOR=[['tank','Behemoth',450,16,'Main battle tank'],['norther','Norther',400,15,'Two rotary cannons. Comes with a pilot inside, who can climb out'],['tinstar','Tin Star',600,22,'A robot from 1953. It needs no pilot. A rotary gun, and a homing rocket every 30 seconds'],['harvester','Roughneck',250,12,'Pumps raw oil from the black pools and carries it to a depot. One light machine gun']];
const PILOTS=[['pilot','Mech Pilot',90,7,'Climbs into any empty mech. Only he and the Commander can drive one by hand']],SIGNALS=[['radio','Radio operator',90,7,'Calls an airstrike on anything he can see']],GOODS={barracks:TROOPS,factory:ARMOR,yard:PILOTS,radar:SIGNALS};
const STRIKE={cost:200,wait:60,bombs:8};
const WELLS=[[-36,72],[-76,16],[0,2],[74,-16],[28,-76]],SEEPS=[[-72,0],[-36,4],[14,36],[38,-10],[-42,-38]];
const armyCap=45,derrickRate=2.5,tankful=100;
// Each queue holds ten. The MCV makes its buildings half again as fast as PLANS says. A Roughneck's load sells for more than its weight.
const queueMax=10,mcvSpeed=1.5,oilPrice=1.25;
const routes=[routeLine([[-125,40],[-78,40],[-46,26],[-16,14],[10,-12],[40,-22],[60,-44],[62,-60]],6,'gravel'),routeLine([[-62,66],[-56,46],[-46,26]],5,'gravel'),routeLine([[-16,14],[-26,44],[-14,76],[-10,125]],4.4,'gravel'),routeLine([[40,-22],[80,8],[125,18]],4.4,'gravel')];
let cash=700,income=0,placing=null,nextWave=170,wave=0,told='',lastUI='',carrier=null,trucks=[],seepList=[],uiAt=0,lastStep=0,watch=[],smokeAt=0,enemyCore;
let queue=[],jobs=[];
const buildings=[],wells=[],harvesters=[],raiders=[],shop=conceptTanks=makeConceptTanks();
let tab='base',pickedBase=null,faces=null,facing=0,core=null;
const shelf=[null,null,[700,0,null,[],null,homes[2],[],[],'base',null,2,null,[],'']];
function swap(side){
 shelf[view]=[cash,income,placing,trucks,carrier,start,queue,jobs,tab,pickedBase,facing,core,watch,lastUI];
 [cash,income,placing,trucks,carrier,start,queue,jobs,tab,pickedBase,facing,core,watch,lastUI]=shelf[side]
}
const mine=type=>buildings.filter(b=>!b.enemy&&b.u.hp>0&&(!type||b.type===type)),ready=type=>mine(type).filter(b=>b.built);
const store=()=>Math.max(700,ready().reduce((n,b)=>n+(PLANS[b.type].store||0),0));
const money=n=>'$'+Math.floor(n).toLocaleString('en-US');
// The stores limit what the oil brings in. Money that was found always counts in full.
const earn=n=>{const was=cash;cash=Math.max(cash,Math.min(store(),cash+n));income+=cash-was};
const pay=n=>{if(cash<n){say('Not enough money. You need '+money(n)+'.');return false}cash-=n;return true};

// ---- Buildings
const area=(x,z,w,d,pad=0)=>b=>Math.abs(b.x-x)<(b.w+w)/2+pad&&Math.abs(b.z-z)<(b.d+d)/2+pad;
function solid(b){blocks.push(b);for(const [k,l] of cellGrid([b])){if(!cells.has(k))cells.set(k,[]);cells.get(k).push(...l)}sceneryVersion++;return b}
// Whoever stands where something is about to stand steps out of the way.
function clearOut(x,z,w,d){
 for(const v of units)if(!v.actor&&alive(v)&&Math.abs(v.p.x-x)<w/2+.6&&Math.abs(v.p.z-z)<d/2+.6){
  const dx=v.p.x-x,dz=v.p.z-z,side=w/2-Math.abs(dx)<d/2-Math.abs(dz),k=v.tank?2.4:1.1;
  v.path=[side?V(x+(Math.sign(dx)||1)*(w/2+k),v.p.z):V(v.p.x,z+(Math.sign(dz)||1)*(d/2+k))]
 }
}
// Buildings turn in quarters. b.w and b.d are the ground it covers, and `from` gives a spot measured from its own front.
const size=(type,turn=facing)=>turn%2?[SIZE[type][1],SIZE[type][0]]:SIZE[type];
const from=(b,x,z)=>{const a=b.turn*Math.PI/2,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a));return V(b.x+x*c+z*s,b.z-x*s+z*c)};
function raise(type,x,z,enemy=false,model=GUNS[type]?defenseModel(type):baseModel(type,enemy),turn=0){
 const [w,d]=size(type,turn),p=PLANS[type],h=model.h,parts=hullParts(SIZE[type][0]-.5,h,SIZE[type][1]-.5);parts.root.rotation.y=turn*Math.PI/2;
 // A building with an open bay is solid only where its walls are.
 if(model.walls){const s=sculpt(1);for(const [x,z,w,d,h] of model.walls)s.box(x,h/2,z,w,h,d,0);parts.body.children[0].geometry=s.build()}
 // The ground a gun stands on keeps still when it kicks.
 (model.fixed?parts.model:parts.body).add(model.g);model.mount?.(parts);parts.root.position.set(x,0,z);
 const u=tankUnit(parts,enemy,inBlue(enemy)?0x2776e4:0xe53426),b={type,x,z,w,d,h,turn,get enemy(){return u.enemy},model,u,progress:0,built:false,queue:[],made:0};
 Object.assign(u,{kind:{id:p.name,structure:true,tall:h*.5,wide:Math.min(w,d)/2,shoot:()=>true,own:true,...GUNS[type],...(GUNS[type]?{shoot:shop.shoot}:{})},hp:p.hp,max:p.hp,actor:true,dummy:!enemy,plot:b,aimHeight:1.5,post:true});
 // Nobody walks or drives through it. Rounds are stopped by the building itself, so sight lines pass.
 for(const [x,z,w,d,h] of model.walls||[[0,0,SIZE[type][0]-.3,SIZE[type][1]-.3,model.h]]){const p=from(b,x,z);solid({x:p.x,z:p.z,w:turn%2?d:w,d:turn%2?w:d,h,wire:true,kind:'base'})}
 clearOut(x,z,w,d);
 model.show?.(0);fogObject(parts.root);buildings.push(b);return b
}
function finishBuilding(b){
 b.built=true;b.progress=1;b.model.show?.(1);
 if(b.site){scene.remove(b.site.g);b.site=null}
 if(b.u.kind.seats){b.u.crew=[];cars.push(b.u)}
 if(b.enemy)return;
 report('gate',b.u.p,'',1.1);say(PLANS[b.type].name+' ready.'+(b.u.kind.seats?' Select a soldier and right-click it to man the gun.':''));
 if(net.boss&&b.type==='depot'&&!harvesters.some(h=>!h.enemy)){const p=from(b,3.6,SIZE.depot[1]/2+2.4);roughneckHarvester(p.x,p.z)}
 refresh()
}
// The first free spot on open ground near a point, for somebody who comes out of a door.
function outside(b,r){const door=from(b,0,SIZE[b.type][1]/2+1.6+r);for(let i=0;i<400;i++){const a=i*2.4,k=.7*Math.sqrt(i),p=V(door.x+k*Math.sin(a),door.z+k*Math.cos(a));if(!hit(p.x,p.z,r)&&!units.some(v=>alive(v)&&!v.actor&&D(v.p,p)<(v.tank||r>1?2.6:.7)))return p}return door}

// ---- Where a building may stand: whole tiles of clear ground, close to the base.
const snap=(type,p)=>{const [w,d]=size(type),f=(v,n)=>Math.round((v-(n/TILE%2)*TILE/2)/TILE)*TILE+(n/TILE%2)*TILE/2;return V(f(p.x,w),f(p.z,d))};
function tileFree(x,z){
 const near=area(x,z,TILE,TILE,.3);
 return Math.max(Math.abs(x),Math.abs(z))<fieldLimit-3&&!blocks.some(b=>!b.destroyed&&b.kind!=='brush'&&near(b))&&!SEEPS.some(([a,b])=>Math.hypot(a-x,b-z)<6)&&!WELLS.some(([a,b])=>Math.hypot(a-x,b-z)<7)&&!jobs.some(near)&&!buildings.some(b=>b.u.hp>0&&near(b))&&
  !units.some(u=>alive(u)&&(u.enemy||u.tank)&&!u.actor&&u!==carrier&&!trucks.includes(u)&&Math.abs(u.p.x-x)<TILE/2+1&&Math.abs(u.p.z-z)<TILE/2+1)
}
// Near an oil well of his own the player may put up defenses, and nothing else.
const inReach=(type,p)=>type==='core'||(GUNS[type]||type==='line')&&wells.some(w=>w.owner===1&&Math.hypot(w.x-p.x,w.z-p.z)<18)||mine().some(b=>!GUNS[b.type]&&Math.hypot(b.x-p.x,b.z-p.z)<36);
function tiles(type,p){const [w,d]=size(type),list=[];for(let x=-w/2+TILE/2;x<w/2;x+=TILE)for(let z=-d/2+TILE/2;z<d/2;z+=TILE)list.push([p.x+x,p.z+z]);return list}
const fits=(type,p)=>inReach(type,p)&&tiles(type,p).every(([x,z])=>tileFree(x,z));
const green=new T.MeshBasicMaterial({color:0x74e08a,transparent:true,opacity:.42,depthWrite:false}),bad=new T.MeshBasicMaterial({color:0xe5482f,transparent:true,opacity:.5,depthWrite:false}),line=new T.LineBasicMaterial({color:0xcfe8ff});
const frontMark=new T.MeshBasicMaterial({color:0xffcf6b});
function beginPlacing(type,done){
 stopPlacing();const g=new T.Group(),[w,d]=size(type),plane=new T.PlaneGeometry(TILE-.16,TILE-.16).rotateX(-Math.PI/2);
 const marks=tiles(type,V(0,0)).map(([x,z])=>{const m=new T.Mesh(plane,green);m.position.set(x,.09,z);g.add(m);return m});
 const frame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w-.4,4,d-.4)),line);frame.position.y=2;g.add(frame);
 // The arrow shows the front, where the door is or the gun points.
 const arrow=new T.Mesh(new T.ConeGeometry(.9,1.8,3).rotateX(Math.PI/2).scale(1,.1,1),frontMark),a=facing*Math.PI/2,out=SIZE[type][1]/2+1.3;arrow.position.set(out*Math.sin(a),.12,out*Math.cos(a));arrow.rotation.y=a;g.add(arrow);scene.add(g);
 placing={type,g,marks,done,at:null};say('Click the ground to place the '+PLANS[type].name+'. R turns it. Right-click cancels.');refresh()
}
// A quarter turn to the left. The next building keeps it.
function turnPlacing(){if(!placing||placing.line||placing.strike)return false;const {type,done}=placing;facing=(facing+1)%4;beginPlacing(type,done);sound(520,.03,.08);return true}
// ---- Sandbags, fences and walls. Press and drag to lay a line, as often as wanted, until a right-click.
const barriers=[],corner=p=>V(Math.round(p.x/TILE)*TILE,Math.round(p.z/TILE)*TILE),blueprint=new T.MeshBasicMaterial({color:0x5fa8ff,transparent:true,opacity:.34,depthWrite:false});
function beginLine(type){
 stopPlacing();const g=new T.Group();scene.add(g);placing={type,line:true,g,from:null,at:null,along:true,pieces:[]};
 say('Drag to lay '+LINES[type].name.toLowerCase()+'. Right-click when you are done.');refresh()
}
function pieceRow(a,b){
 const dx=b.x-a.x,dz=b.z-a.z;if(dx||dz)placing.along=Math.abs(dx)>=Math.abs(dz);const along=placing.along,d=along?dx:dz,n=Math.min(24,Math.max(1,Math.round(Math.abs(d)/TILE))),s=d<0?-1:1;
 return Array.from({length:n},(_,i)=>{const o=s*(i+.5)*TILE;return {x:a.x+(along?o:0),z:a.z+(along?0:o),along}})
}
const pieceSize=p=>p.along?[TILE,.58]:[.58,TILE];
function pieceFits(p){
 const near=area(p.x,p.z,p.along?TILE-.9:.5,p.along?.5:TILE-.9);
 return inReach('line',p)&&Math.max(Math.abs(p.x),Math.abs(p.z))<fieldLimit-2&&!blocks.some(b=>!b.destroyed&&b.kind!=='brush'&&near(b))&&!jobs.some(near)&&!buildings.some(b=>b.u.hp>0&&near(b))&&!SEEPS.some(([a,b])=>Math.hypot(a-p.x,b-p.z)<6)&&!WELLS.some(([a,b])=>Math.hypot(a-p.x,b-p.z)<5)&&!units.some(u=>alive(u)&&u.enemy&&D(u.p,p)<2.2)
}
function lay(type,list){
 if(net.ask('lay',type,list))return;
 const good=list.filter(pieceFits),{cost}=LINES[type],n=Math.min(good.length,Math.floor(cash/cost));
 if(!good.length)return say(list.some(p=>inReach('line',p))?'Something is in the way there.':'Too far from the base or a well you hold.');if(!n)return say('Not enough money.');
 cash-=n*cost;if(n<good.length)say('The money ran out after '+n+' pieces.');
 for(const p of good.slice(0,n)){
  if(!byHand){putBarrier(type,p);continue}
  // The plan lies on the ground in blue until an engineer has built the piece.
  jobs.push(plan(p,type))
 }
 if(byHand){const picked=chosen().filter(u=>u.role==='engineer');for(const u of picked)if(!u.stationJob){u.manualUntil=0;u.path=[];u.errand=null}}else report('smash',V(good[0].x,good[0].z),'',.6);
 refresh()
}
function plan(p,type){
 const [w,d]=pieceSize(p),{time,h}=LINES[type],g=new T.Group(),m=new T.Mesh(box,blueprint);m.scale.set(w-.1,h,d);m.position.y=h/2;g.position.set(p.x,0,p.z);g.add(m);scene.add(g);
 return {...p,type,w,d,h,time,line:true,built:false,progress:0,u:{hp:1,max:1,p:V(p.x,p.z)},site:{g,stock:g},model:{show(){}}}
}
const walls=[];
function putBarrier(type,p){
 walls.push({type,x:p.x,z:p.z,along:p.along,side:view});
 const n=blocks.length,m=scene.children.length,[w,d]=pieceSize(p);clearOut(p.x,p.z,w,d);
 if(type==='sand')buildLayoutProp({type,x:p.x,z:p.z,turn:p.along?0:1,length:TILE});else if(type==='wall')wall(p.x,p.z,p.along?TILE:.52,p.along?.52:TILE,LINES.wall.h);
 else{const o=TILE/2;chainlink(p.along?[[p.x-o,p.z],[p.x+o,p.z]]:[[p.x,p.z-o],[p.x,p.z+o]])}
 const made=blocks.slice(n);for(const o of scene.children.slice(m))fogObject(o);
 for(const b of made){b.owned=true;b.integrity??=b.durability=70;barriers.push(b);for(const [k,l] of cellGrid([b])){if(!cells.has(k))cells.set(k,[]);cells.get(k).push(...l)}if(b.kind==='sand')lowWalls.push(b)}
 bagRuns.clear();coverSlots(made);sceneryVersion++
}
function showLine(){
 const p=pointer&&point(pointer.x,pointer.y);placing.g.visible=!!p;if(!p)return;
 const q=corner(p),key=[q.x,q.z,placing.from?.x,placing.from?.z].join();if(key===placing.at&&clock<placing.look)return;
 placing.at=key;placing.look=clock+.3;placing.pieces=pieceRow(placing.from||q,q);placing.g.clear();
 for(const s of placing.pieces){const m=new T.Mesh(box,pieceFits(s)?green:bad),[w,d]=pieceSize(s),h=LINES[placing.type].h;m.scale.set(w-.1,h,d);m.position.set(s.x,h/2,s.z);placing.g.add(m)}
}
function lift(){
 if(!placing?.line||!placing.from)return false;
 placing.at=null;showLine();const {type,pieces}=placing;placing.from=null;lay(type,pieces);return true
}
function stopPlacing(){if(!placing)return;scene.remove(placing.g);placing=null;refresh()}
function showPlacing(){
 if(!placing)return;if(placing.line)return showLine();const p=pointer&&point(pointer.x,pointer.y);placing.g.visible=!!p;if(!p)return;
 if(placing.strike){const t=aimed(pointer.x,pointer.y);placing.g.position.copy(t?t.p:p).setY(.06);return}
 const q=snap(placing.type,p);if(placing.at&&D(q,placing.at)<.1&&clock<placing.look)return;
 placing.at=q;placing.look=clock+.3;placing.g.position.copy(q);const near=inReach(placing.type,q);
 placing.marks.forEach(m=>m.material=near&&tileFree(q.x+m.position.x,q.z+m.position.z)?green:bad)
}
function press(button,x,y){
 if(!placing||button===1)return false;
 if(button===2){const {line}=placing;stopPlacing();if(!line)say('Cancelled.');return true}
 const p=point(x,y);if(!p)return true;
 if(placing.strike){const t=aimed(x,y);stopPlacing();strike(p,t);return true}
 if(placing.line){placing.from=corner(p);placing.along=true;return true}
 const q=snap(placing.type,p);
 if(!fits(placing.type,q)){say(inReach(placing.type,q)?'Something is in the way there.':'Too far from the base'+(GUNS[placing.type]?' or a well you hold.':'.'));return true}
 const {done}=placing;stopPlacing();done(q);return true
}

// ---- The vehicles that bring the base
function vehicle(parts,x,z,yaw,stats){
 parts.root.position.set(x,0,z);parts.root.rotation.y=yaw;const u=tankUnit(parts,false,inBlue(false)?0x2776e4:0xe53426);
 Object.assign(u,{hp:stats.hp,max:stats.hp,kind:{own:true,shoot:()=>true,swing:9,range:.1,...stats}});return u
}
function setOut(p){
 if(net.ask('setOut',p,facing))return;
 // The MCV stands on the site itself. The trucks park beside it, one each side.
 if(!byHand){p.turn=facing;carrier.goal=p;carrier.path=route(carrier.p,p,girth(carrier));refresh();return}
 const spots=[[-8.2,0],[8.2,0],[0,9.8],[0,-9.8]].map(([x,z])=>V(p.x+x,p.z+z)).filter(q=>!hit(q.x,q.z,1.7)&&outOfPlay(q)<0).slice(0,2);
 core={p,left:0,turn:facing};trucks.filter(alive).forEach((u,i)=>{const q=spots.sort((a,b)=>D(a,u.p)-D(b,u.p)).shift()||V(p.x+(i?10:-10),p.z);u.goal=q;u.path=route(u.p,q,girth(u))});refresh()
}
function arrive(dt){
 const list=byHand?trucks:[carrier];
 if(net.boss)for(const u of list)if(u.goal&&!u.dummy&&alive(u)){
  // A new order from the player calls it off.
  if(u.manualUntil>clock&&u.path.length&&D(u.path.at(-1),u.goal)>3){for(const v of list)v.goal=null;core=null;say('Deployment called off.');refresh();return}
  if(D(u.p,u.goal)>1.6){if(!u.path.length&&!(clock<u.retry)){u.retry=clock+1.5;u.path=route(u.p,u.goal,girth(u))}continue}
  u.path=[];const turn=wrap((u.goal.turn||0)*Math.PI/2-u.root.rotation.y);
  if(Math.abs(turn)>.02){u.root.rotation.y+=clamp(turn,-dt*1.1,dt*1.1);continue}
  if(!byHand&&!fits('core',u.goal)){u.goal=null;say('Something is in the way. Pick another spot.');refresh();continue}
  u.p.copy(u.goal);u.dummy=true;u.actor=true;u.selected=false;u.circle.visible=false;u.openAt=clock;report('gate',u.p,'',1.2);
  if(byHand)parkTruck(u);else unfold(u);
  refresh()
 }
 for(const u of list)if(u.openAt!=null&&u.rig){
  const was=u.openK||0,k=u.openK=clamp((clock-u.openAt)/(byHand?2.4:10),0,1);u.rig.open(k);
  // The side floors land, the rooms lock and the tower stops.
  if(!byHand)for(const [at,what] of [[.17,'smash'],[.32,'gate'],[.54,'gate'],[.7,'metal']])if(was<at&&k>=at)report(what,u.p,'',.8);
  if(byHand&&k===1&&!u.emptied){u.emptied=true;unload(u)}
  if(!byHand){const b=ready('core')[0]||mine('core')[0];if(b&&!b.built&&net.boss){b.progress=k;if(Math.random()<dt*5)billow(V(b.x+(Math.random()-.5)*11,b.z+(Math.random()-.5)*11,.3),V(0,0,.6),'dust',1,1.1,.5);if(k===1)finishBuilding(b)}}
 }
}
function parkTruck(u){
 u.kind.structure=true;
 solid({x:u.p.x,z:u.p.z,w:2.6,d:7,h:2.5,wire:true,kind:'base'});clearOut(u.p.x,u.p.z,2.6,7);
 if(net.boss&&!mine('core').length){const b=raise('core',core.p.x,core.p.z,false,undefined,core.turn);b.time=26;openSite(b)}
}
function unload(u){
 if(u.stock||!net.boss)return;
 for(let i=0;i<4;i++){const a=V(u.p.x+(i-1.5)*.8,u.p.z-4.2-.5*(i%2)),e=fieldUnit('engineer',a.x,a.z,false,Math.PI);e.architect=i===0;if(net.coop)e.owner=1+i%2;if(i===0)e.carbine.visible=false;fogObject(e.root)}
 say('Engineers out. They are laying the base down now.');refresh()
}
function unfold(u){
 // The truck itself becomes the building: its model moves onto the new one.
 const g=new T.Group();for(const m of [...u.model.children])if(!(m.geometry&&!m.visible))g.add(m);
 units.splice(units.indexOf(u),1);scene.remove(u.root,u.circle);u.hp=0;u.settled=true;
 const b=raise('core',u.goal.x,u.goal.z,false,{g,h:5,tick:u.rig.tick},u.goal.turn);b.time=10;b.auto=true;u.openAt=clock
}

// ---- Building by hand. An engineer with nothing to do walks over and works. More hands are faster.
function openSite(b){b.site=worksite(...SIZE[b.type],b.h);b.site.g.position.set(b.x,0,b.z);b.site.g.rotation.y=b.turn*Math.PI/2;scene.add(b.site.g);fogObject(b.site.g)}
const unfinished=b=>!b.enemy&&b.u.hp>0&&!b.auto&&(!b.built?!!b.site:b.u.hp<b.u.max);
function docks(b){
 if(b.line)return [-1,1].map(q=>b.along?{p:V(b.x,b.z+q*.85),yaw:q>0?Math.PI:0}:{p:V(b.x+q*.85,b.z),yaw:-q*Math.PI/2}).filter(j=>!hit(j.p.x,j.p.z,.28));
 const list=[],a=b.w/2+.75,c=b.d/2+.75,add=(x,z,yaw)=>list.push({p:V(b.x+x,b.z+z),yaw});
 if(b.site){const [x,z]=b.site.table;list.push({p:from(b,x,z),yaw:Math.PI+b.turn*Math.PI/2,plan:true})}
 for(const x of [-.25,.2])add(x*b.w,c,Math.PI);for(const q of [-1,1])for(const z of [.22,-.25])add(q*a,z*b.d,-q*Math.PI/2);for(const x of [.25,-.25])add(x*b.w,-c,0);
 return list.filter(j=>!hit(j.p.x,j.p.z,.28))
}
function release(u){if(u.stationJob?.hand||u.stationJob?.gap){u.carbine.visible=!u.architect;u.stationJob.tool.visible=false;u.stationJob=null}u.errand=null}
const handy=u=>u.role==='engineer'&&!u.enemy&&alive(u)&&!u.stationJob&&!u.errand&&!busyElsewhere(u)&&!u.aid&&!u.fleeing&&!u.toss&&!u.reload&&!(clock<u.manualUntil);
function sendTo(b,list){
 const taken=new Set(units.flatMap(u=>u.stationJob?.hand===b?[u.stationJob.spot]:u.errand?.b===b?[u.errand.spot]:[])),free=docks(b).filter(j=>!taken.has(j.p.x+','+j.p.z));
 for(const u of list){
  // A wall may shut him out. Try the nearest spot first, then the others, and give up on this piece for a while.
  if(clock<u.shutOut?.get(b))continue;
  const spots=free.map(j=>[D(j.p,u.p)+(j.plan?u.architect?-99:30:0),j]).sort((a,b)=>a[0]-b[0]);if(!spots.length)return;
  let sent=false;
  for(const [,j] of spots){
   const path=route(u.p,j.p.clone());if(D(path.at(-1)||u.p,j.p)>.8)continue;
   free.splice(free.indexOf(j),1);u.slot=null;u.watch=false;u.path=path;u.errand={b,path,j,spot:j.p.x+','+j.p.z};sent=true;break
  }
  if(!sent&&!sendThrough(u,b,free))(u.shutOut??=new Map()).set(b,clock+8)
 }
}
// A fence or wall of ours may have closed around him, or around the work. He opens a piece, steps through and shuts it again.
function sendThrough(u,b,free){
 const far=w=>Math.hypot(w.x-u.p.x,w.z-u.p.z)+Math.hypot(w.x-b.x,w.z-b.z),reach=(a,c)=>D(route(a,c.clone()).at(-1)||a,c)<.5;
 for(const w of walls.filter(w=>w.type!=='sand'&&w.side===view).sort((a,c)=>far(a)-far(c)).slice(0,8)){
  const [a,c]=[-1,1].map(q=>w.along?V(w.x,w.z+q*.95):V(w.x+q*.95,w.z)).sort((a,c)=>D(a,u.p)-D(c,u.p));
  if(hit(a.x,a.z,.28)||hit(c.x,c.z,.28)||!reach(u.p,a)||!free.slice(0,4).some(j=>reach(c,j.p)))continue;
  const path=route(u.p,a.clone());u.slot=null;u.watch=false;u.path=path;u.errand={b,path,j:{p:a,yaw:Math.atan2(c.x-a.x,c.z-a.z),through:c},spot:''};return true
 }
}
function torch(){const s=sculpt(5),g=new T.Group();s.bar([0,0,0],[0,.02,.26],.045,KIT.RED);s.bar([0,.02,.24],[0,-.04,.38],.025,KIT.BOLT);s.mesh(g);fogObject(g);g.visible=false;scene.add(g);return g}
function labour(dt){
 if(net.boss)for(const b of [...buildings,...jobs])if(unfinished(b)){
  const team=units.filter(u=>u.stationJob?.hand===b&&u.stationJob.ready).length;
  if(!b.built){
   b.progress=Math.min(1,b.progress+(team?(1+Math.min(4,team))/5:0)*dt/(b.time||PLANS[b.type].time));b.model.show(b.progress);b.site.stock.scale.y=Math.max(.06,1-b.progress);
   if(b.progress>=1){if(b.line){b.built=true;jobs.splice(jobs.indexOf(b),1);scene.remove(b.site.g);putBarrier(b.type,b)}else finishBuilding(b)}
  }else if(team)b.u.hp=Math.min(b.u.max,b.u.hp+team*14*dt);
  if(!(clock<b.call)){b.call=clock+.5;sendTo(b,units.filter(u=>handy(u)&&D(u.p,b.u.p)<(b.built?16:Infinity)).sort((a,c)=>D(a.p,b.u.p)-D(c.p,b.u.p)))}
 }
 for(const u of units){
  if(u.enemy)continue;
  if(u.errand){
   const {b,path,j,spot}=u.errand;
   if(!alive(u)||!unfinished(b)||u.path!==path&&u.path.length){u.errand=null;continue}
   if(u.path.length)continue;
   u.errand=null;if(D(u.p,j.p)>1)continue;
   const grip=j.p.clone().add(V(.55*Math.sin(j.yaw),.55*Math.cos(j.yaw),1.15));
   u.stationJob={[j.through?'gap':'hand']:b,through:j.through,dock:j.p,yaw:j.yaw-.3,x:0,plan:j.plan,spot,grip,tool:u.torch??=torch(),pose:handPose,seed:Math.random()*9,t:0}
  }
  const j=u.stationJob;
  if(j?.gap){
   if(!alive(u)||busyElsewhere(u)){release(u);continue}
   if(j.through){if(D(u.p,j.dock)<.1&&(j.t+=dt)>1.4){j.dock=j.through;j.through=null;j.tool.visible=false;report('metal',u.p,'',.6)}}
   else if(D(u.p,j.dock)<.1){release(u);u.shutOut?.clear()}
   continue
  }
  if(!j?.hand)continue;
  if(!alive(u)||!unfinished(j.hand)||busyElsewhere(u)){release(u);continue}
  j.ready=D(u.p,j.dock)<.1&&!u.moving;
  if(j.ready&&!j.plan&&!(clock<u.spark)&&!kids){u.spark=clock+.09+Math.random()*.16;if(Math.sin(clock*1.3+j.seed)>-.3&&u.root.visible){sparks(j.tip||j.grip,2,0xffd27a);if(Math.random()<.16)report('metal',u.p,'',.5)}}
 }
}
function handPose(u,remember){
 const j=u.stationJob,t=clock*1.6+j.seed,low=j.plan?0:.5+.5*Math.sin(t*.35),axis=X.clone().applyQuaternion(u.root.quaternion);
 u.model.position.y=0;u.carbine.visible=false;swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(axis,j.plan?.42:.12+.3*low));swivel(remember(u.bones.neck),new T.Quaternion().setFromAxisAngle(axis,j.plan?.3:.1));
 const f=V(Math.sin(j.yaw),Math.cos(j.yaw)),side=V(f.z,-f.x),p=j.grip.clone().addScaledVector(side,(j.plan?.2:.14)*Math.sin(t));p.y=j.plan?1.12:1.35-.6*low+.05*Math.sin(t*3);
 reachLeft(u,remember,p,1,V(-.8,0,-1),'R');reachLeft(u,remember,p.clone().addScaledVector(side,j.plan?-.5:-.16).add(V(0,0,j.plan?0:-.1)),.9,V(.8,0,-1));
 j.tool.visible=!j.plan&&u.root.visible;j.tool.position.copy(p).addScaledVector(f,.05);j.tool.rotation.y=j.yaw;j.tip=p.clone().addScaledVector(f,.42)
}

// ---- The MCV's queue. Buildings and defenses are two lines that run side by side. What is finished waits to be placed, and its line goes on.
// Clicking a picture places the one that is ready. Until then every click orders, and pays for, one more.
const lineOf=type=>queue.filter(q=>!GUNS[q.type]===!GUNS[type]),made=type=>queue.find(q=>q.t===1&&(!type||q.type===type));
function enqueue(type,sent){
 if(!sent&&made(type))return beginPlacing(type,p=>place(type,p));if(net.ask('enqueue',type))return;
 if(lineOf(type).length>=queueMax)return say('That queue is full.');if(!pay(PLANS[type].cost))return;queue.push({type,t:0});refresh()
}
function construct(dt){
 if(carrier)carrier.rig.busy=queue.some(q=>q.t<1);
 if(net.boss&&ready('core').length)for(const line of ['barracks','sentry']){const q=lineOf(line).find(q=>q.t<1);if(!q)continue;q.t=Math.min(1,q.t+dt*mcvSpeed/PLANS[q.type].time);if(q.t===1){say(PLANS[q.type].name+' is ready. Click its picture to place it.');sound(740,.08,.3);refresh()}}
 for(const b of buildings)if(b.auto&&!b.built&&!b.enemy&&b.type!=='core'){if(net.boss)b.progress=Math.min(1,b.progress+dt/1.7);b.model.show(b.progress);if(Math.random()<dt*9)billow(V(b.x+(Math.random()-.5)*b.w,b.z+(Math.random()-.5)*b.d,.3),V(0,0,.8),'dust',1.2,1,.55);if(b.progress===1&&net.boss)finishBuilding(b)}
}
function place(type,p){
 if(net.ask('place',type,p,facing))return;
 if(net.on&&!fits(type,p))return say('Something is in the way there.');
 if(!byHand){const q=made(type);if(!q)return;queue.splice(queue.indexOf(q),1);const b=raise(type,p.x,p.z,false,undefined,facing);b.auto=true;report('smash',b.u.p,'',.8);refresh();return}
 if(!pay(PLANS[type].cost))return;
 const b=raise(type,p.x,p.z,false,undefined,facing);openSite(b);const picked=chosen().filter(u=>u.role==='engineer');for(const u of picked){release(u);u.manualUntil=0;u.path=[]}
 sendTo(b,picked.length?picked:units.filter(handy));if(!units.some(u=>u.errand?.b===b))say('The site is marked. Send an engineer to build it.');refresh()
}

// ---- Training and armour. With a Barracks or an Armor Works selected, that one does the work.
const makers=type=>pickedBase?.type===type&&pickedBase.built?[pickedBase]:ready(type);
function train(type,item){
 if(net.ask('train',type,item[0],pickedBase))return;
 const cost=item[2],b=makers(type).sort((a,b)=>a.queue.length-b.queue.length)[0];
 if(!b)return;if(b.queue.length>=queueMax)return say('That queue is full.');
 if(team().length+mine().reduce((n,b)=>n+b.queue.length,0)>=armyCap)return say('The army is at its limit of '+armyCap+'.');
 if(!pay(cost))return;b.queue.push(net.coop?Object.assign([...item],{owner:net.who}):item);refresh()
}
function produce(dt){
 if(!net.boss)return;
 for(const b of ready()){
  const item=b.queue[0];if(!item)continue;
  b.made+=dt/item[3];if(b.made<1)continue;
  b.made=0;b.queue.shift();const [role,name]=item,armor=['tank','norther','tinstar','harvester'].includes(role),p=outside(b,armor?1.5:.3);let u;
  if(role==='harvester')u=roughneckHarvester(p.x,p.z);else{u=role==='norther'?crewedNorther(p):role==='tinstar'?tinStar(p):fieldUnit(role,p.x,p.z,false,0);fogObject(u.root);b.count=(b.count||0)+1;u.owner=item.owner;u.path=route(u.p,from({x:p.x,z:p.z,turn:b.turn},b.count%5*1.3-2.6,5+(b.count%3)*1.2),armor?girth(u):.29)}
  report(armor?'gate':'click',u.p);say(name+' ready.');refresh()
 }
}

// ---- The Mech Yard's bay. Whatever of ours stands still in it is repaired. Damaged armor that is sent there takes turns:
// one in the bay, the rest in a line outside, and each drives out when it is whole.
const bay=b=>from(b,-2.75,-.5),inBay=(b,u)=>D(bay(b),u.p)<2.6;
function service(p,list){
 const armor=list.filter(u=>u.tank&&!u.actor&&!u.dummy&&alive(u)),b=armor.length&&(p?ready('yard').find(area(p.x,p.z,0,0)):ready('yard').sort((a,b)=>D(a.u.p,armor[0].p)-D(b.u.p,armor[0].p))[0]);if(!b)return false;
 const hurt=armor.filter(u=>u.hp<u.max).sort((a,b)=>a.hp/a.max-b.hp/b.max);if(!hurt.length){say('No damage to repair.');return true}
 for(const o of ready('yard'))o.line=(o.line||[]).filter(u=>!hurt.includes(u));
 for(const u of hurt){takeControl(u);u.focus=u.forced=u.slot=null;u.watch=false;u.path=[];u.mendAt=u.manualUntil;b.line.push(u)}
 say((hurt.length>1?hurt.length+' are':(hurt[0].kind?.name||'The Behemoth')+' is')+' on the way to the Mech Yard.');refresh();return true
}
function mend(dt){
 for(const b of ready('yard')){
  const own=units.filter(u=>u.tank&&!u.actor&&!u.enemy&&alive(u)),leave=u=>{const k=b.out=(b.out||0)+1;u.path=route(u.p,from(b,-2.75+(k%3-1)*4,13+k%2*3.5),girth(u));if(u.kind?.harvester){u.heard=u.manualUntil;u.job=u.load>=tankful?'haul':'go'}};
  // Another order, or the loss of its driver, takes it out of the line.
  const line=b.line=(b.line||[]).filter(u=>own.includes(u)&&!u.dummy&&u.manualUntil===u.mendAt);
  if(net.boss)for(const [i,u] of line.entries()){
   const goal=i?from(b,-2.75,9+(i-1)*4.6):bay(b);
   if(!i&&inBay(b,u)&&u.hp>=u.max){line.shift();leave(u);say((u.kind?.name||'Behemoth')+' repaired.');refresh();break}
   if(D(u.p,goal)>(i?1.8:.9)&&!u.path.length&&!(clock<u.retry)){u.retry=clock+1.2;u.path=route(u.p,goal,girth(u))}
  }
  for(const u of own)if(inBay(b,u)){
   if(net.boss&&line.length&&u!==line[0]&&!u.path.length&&!u.dummy&&!(clock<u.retry)){u.retry=clock+2;leave(u);continue}
   if(u.hp>=u.max||u.moving)continue;
   if(net.boss){u.hp=Math.min(u.max,u.hp+u.max*.06*dt);if(u.hp===u.max)refresh()}
   b.mending=clock;if(!(clock<b.spark)&&!kids&&u.root.visible){b.spark=clock+.07+Math.random()*.15;const a=Math.random()*6.3;sparks(V(u.p.x+1.1*Math.sin(a),u.p.z+1.1*Math.cos(a),1+Math.random()*2),3,0xffd27a);if(Math.random()<.2)report('metal',u.p,'',.5)}
  }
 }
}

// ---- Airstrikes. A radio operator goes to where he can see the target, calls the Radar Station, and two jets bomb it.
const redRing=new T.MeshBasicMaterial({color:0xff5233,transparent:true,opacity:.6,depthWrite:false}),strikes=[];
const aimed=(x,y)=>units.find(u=>u.enemy&&alive(u)&&!u.plot&&u.root.visible&&near(u,x,y))||under(x,y,buildings.filter(b=>b.enemy&&b.u.hp>0&&b.u.root.visible))?.u||null;
function noStrike(){
 const list=ready('radar');if(!list.length)return 'The jets need a Radar Station to guide them.';
 const s=Math.ceil(Math.min(...list.map(b=>b.rest||0))-clock);if(s>0)return 'The jets are back in '+s+' seconds.';
 return cash<STRIKE.cost?'Not enough money. You need '+money(STRIKE.cost)+'.':''
}
function aimStrike(){
 const no=noStrike();if(no)return say(no);
 stopPlacing();const g=new T.Mesh(new T.RingGeometry(4.6,5,40).rotateX(-Math.PI/2),redRing);scene.add(g);placing={strike:true,g};say('Click what the jets should bomb. Right-click cancels.');refresh()
}
function strike(p,t){
 if(net.ask('strike',p,t))return;
 const no=noStrike(),u=chosen().filter(u=>u.role==='radio').sort((a,b)=>D(a.p,p)-D(b.p,p))[0];if(no)return say(no);if(!u)return;
 if(u.stationJob?.call)hangUp(u);takeControl(u);u.focus=u.slot=null;u.watch=false;u.path=[];u.air={p,t:t?.enemy?t:null,order:u.manualUntil,tries:0};refresh()
}
function startCall(u,yaw){u.stationJob={call:true,dock:u.p.clone(),yaw,x:0,t:0,pose:callPose}}
function hangUp(u){clearHandset(u);u.carbine.visible=true;u.stationJob=null}
function callIn(dt){
 for(const u of units){
  const a=u.air;if(!a||u.enemy||!net.boss)continue;
  const q=a.t&&alive(a.t)?a.t.p:a.p,stop=()=>{if(u.stationJob?.call)hangUp(u);u.air=null};
  // Any other order calls it off.
  if(!alive(u)||u.manualUntil!==a.order||u.fleeing){stop();continue}
  const j=u.stationJob;
  if(!j){
   // A point inside a house or behind a wreck counts as seen when he sees the ground just in front of it.
   if(canSee(u,q)||canSee(u,q.clone().lerp(u.p,Math.min(1,4/(D(u.p,q)||1))))){u.path=[];if(!u.reload)startCall(u,Math.atan2(q.x-u.p.x,q.z-u.p.z))}
   else if(!u.path.length){if(a.tries++>2){stop();say('The radio operator cannot see the target from anywhere near.');continue}u.path=route(u.p,q.clone())}
   continue
  }
  j.yaw=Math.atan2(q.x-u.p.x,q.z-u.p.z);
  if(j.t>6&&!j.sent){
   const no=noStrike();if(no){stop();say(no);continue}
   j.sent=true;cash-=STRIKE.cost;ready('radar').sort((a,b)=>(a.rest||0)-(b.rest||0))[0].rest=clock+STRIKE.wait;
   const h=mine('core')[0]||u.p;strikes.push(launch(q.x,q.z,Math.atan2(q.x-h.x,q.z-h.z),clock+3.4));say('Jets on the way. Stay clear of the red ring.');refresh()
  }
  if(j.t>12.3)stop()
 }
}
// He lowers the rifle and talks on the handset. The middle part, where he talks, runs slower.
function callPose(u,remember){
 const j=u.stationJob;if(kids)return panelPose(u,remember);
 if(!u.handset){u.handset=fieldHandset(u);u.handset.call(0,b=>b)}
 j.t=Math.min(12.4,j.t+lastStep*(j.t>5.6&&j.t<8.3?1.1:2.4));u.model.position.y=0;u.returnCall=false;u.callTime=clamp(j.t,.001,12.3);u.handset.call(u.callTime,remember)
}
// The same on both screens of two players: everything follows from the place, the heading and the time of the first bomb.
function launch(x,z,yaw,at){
 const g=new T.Group(),jet=launch.jet??=jetFighter(),list=[-1,1].map(q=>{const m=jet.clone();m.rotation.y=Math.PI;m.position.set(q*4.2,q*.5,-q*3);g.add(m);return m});
 g.rotation.order='YXZ';g.visible=false;scene.add(g);const ring=new T.Mesh(new T.RingGeometry(6.6,7.1,48).rotateX(-Math.PI/2),redRing);ring.position.set(x,.08,z);scene.add(ring);jetRoar();
 const bombs=Array.from({length:STRIKE.bombs},(_,i)=>{const s=sculpt(71);s.turned(0,0,[[-.62,.03],[-.45,.2],[0,.26],[.4,.18],[.62,.07]],KIT.SHADE,12);s.turned(0,0,[[-.3,.262],[-.2,.266]],KIT.YELLOW,12);s.box(0,.6,0,.5,.3,.04,KIT.DARK);s.box(0,.6,0,.04,.3,.5,KIT.DARK);const m=new T.Group();s.mesh(m);m.visible=false;scene.add(m);const q=i%2?1.7:-1.7,o=(i-(STRIKE.bombs-1)/2)*1.7,S=Math.sin(yaw),C=Math.cos(yaw);return {m,at:at+i*.09,p:V(x+o*S+q*C,z+o*C-q*S)}});
 return {x,z,yaw,at,g,ring,bombs}
}
function fly(){
 for(const a of strikes)if(a&&!a.gone){
  const t=clock-a.at,S=Math.sin(a.yaw),C=Math.cos(a.yaw),s=46*(t+.75),up=Math.max(0,t-.2);
  a.g.visible=t>-3.2;a.g.position.set(a.x+S*s,19+2.2*up*up,a.z+C*s);a.g.rotation.set(-Math.atan2(4.4*up,46),a.yaw,.12*Math.sin(clock*1.6));
  a.ring.visible=t<0&&clock%.4<.28;
  for(const b of a.bombs)if(!b.done){
   const k=1-(b.at-clock)/.95;if(k<0)continue;
   if(k>=1){b.done=true;scene.remove(b.m);hitWith(b.p);continue}
   b.m.visible=true;const back=(1-k)*26;b.m.position.set(b.p.x-S*back,18*(1-k*k)+.3,b.p.z-C*back);b.m.rotation.set(1.4*k,a.yaw+Math.PI,0,'YXZ')
  }
  if(t>4){a.gone=true;scene.remove(a.g,a.ring)}
 }
}
// A bomb spares nobody. A building is hit anywhere on its ground, not only near the middle.
function hitWith(p){
 detonate(p,{},false,undefined,undefined,{reach:4.6,power:2.6,armor:90,hits:new Map()});
 for(const b of buildings)if(b.u.hp>0&&area(p.x,p.z,0,0,.6)(b))damage(b.u,60,p,true)
}

function tinStar(p){const u=shop.buildMech({...shop.mechs.find(k=>k.mech==='tinstar'),tag:'TIN'},p.x,p.z);u.root.rotation.y=u.was.yaw=u.lastYaw=0;return u}
// Any soldier can pilot it, and its own pilot is already in the seat.
function crewedNorther(p,pilot){
 const u=shop.buildMech({...shop.mechs.find(k=>k.mech==='norther'&&k.enter),tag:'NOR'},p.x,p.z),e=pilot||fieldUnit('pilot',p.x,p.z,false,0);
 u.root.rotation.y=u.was.yaw=u.lastYaw=0;fogObject(e.root);shop.seatPilot(e,u);return u
}
// ---- Defenses pick the nearest enemy they can see, armor first for the cannon.
function defend(dt){
 for(const b of buildings){
  if(!GUNS[b.type]||!b.built||b.u.hp<=0)continue;const u=b.u;u.cd-=dt;
  if(!(clock<b.look)){b.look=clock+.3;const list=units.filter(o=>alive(o)&&o.enemy!==u.enemy&&!plainWalls(o)&&D(u.p,o.p)<unitRange(u)&&sightline(sight(u),sight(o),0)&&clearArmor(u,o)).sort((a,c)=>D(a.p,u.p)-D(c.p,u.p));b.foe=b.type==='turret'&&list.find(o=>o.tank)||list[0]}
  if(u.kind.seats&&!gunReady(u))b.foe=null;
  tankPose(u,b.foe&&alive(b.foe)?b.foe:null,dt)
 }
}

// ---- The harvester: the first Roughneck with a drill for one arm and a machine gun for the other.
function roughneckHarvester(x,z){
 const k={...shop.mechs.find(k=>k.mech==='firstRoughneck'&&!k.enter),id:'Roughneck',tag:'OIL',gun:'mg',speed:3.6,wait:.16,hp:420,range:12,turns:false,dip:.5,shoot:shop.shoot,harvester:true,own:true},u=shop.buildMech(k,x,z);
 const [gunArm,drillArm]=u.mech.arms;u.guns=[u.tips[0]];u.root.rotation.y=0;u.was.yaw=u.lastYaw=0;
 for(const A of [gunArm,drillArm])for(const m of [...A.gun.children,...A.fore.children])if(m.isMesh)m.visible=false;
 {const s=sculpt(61);s.box(0,0,-.05,.24,.3,.6,KIT.YELLOW);s.box(gunArm.q*.18,-.06,0,.2,.28,.42,KIT.SHADE);s.mesh(gunArm.fore);heavyGun(gunArm.gun).position.z=.35;u.tips[0].position.set(0,.03,1.9)}
 {const s=sculpt(62);s.box(0,0,-.1,.34,.4,.7,KIT.YELLOW);s.rod(0,0,.35,.42,.5,KIT.METAL,Math.PI/2);s.bar([0,.22,-.4],[0,.2,.5],.12,KIT.RED);s.mesh(drillArm.fore)}
 const bit=new T.Group(),s=sculpt(63);s.rod(0,0,.95,.13,1.5,KIT.METAL,Math.PI/2);for(let i=0;i<34;i++){const a=i*.62,r=.27*(i<26?1:(34-i)/8);s.box(r*.55*Math.sin(a),r*.55*Math.cos(a),.35+i*.042,r,.05,.09,i%3?KIT.LITE:KIT.BOLT,0,0,-a)}s.rod(0,0,1.78,.1,.2,KIT.BOLT,Math.PI/2);s.mesh(bit);drillArm.gun.add(bit);
 const can=new T.Group(),c=sculpt(64);for(const q of [-1,1])c.turned(q*.62,-1.02,[[.34,.3],[1.3,.3],[1.42,.16],[1.44,.001]],KIT.RED,14);for(const q of [-1,1])c.turned(q*.62,-1.02,[[.7,.31],[.9,.31]],KIT.BONE,14);c.mesh(can);u.mech.torso.add(can);
 fogObject(u.root);Object.assign(u,{bit,drillArm,load:0,job:'go',seep:null});harvesters.push(u);refresh();return u
}
const dropSpot=b=>from(b,b.type==='depot'?3.6:3,SIZE[b.type][1]/2+2.3);
function harvest(dt){
 if(net.boss)for(const u of harvesters){
  if(!alive(u)||u.enemy)continue;
  // An order from the player comes first. Sent to a seep or a depot, it goes back to work there.
  if(u.manualUntil!==u.heard){u.heard=u.manualUntil;u.job='held'}
  const at=(p,r)=>D(u.p,p)<r,go=p=>{if(!u.path.length&&!(clock<u.retry)){u.retry=clock+1.2;u.path=route(u.p,p.clone(),girth(u))}};
  const home=ready().filter(b=>PLANS[b.type].store).sort((a,b)=>D(dropSpot(a),u.p)-D(dropSpot(b),u.p))[0];
  if(u.job==='held'){if(!u.path.length){const s=seepList.find(s=>at(s,6.5));if(s){u.seep=s;u.job='go'}else if(u.load&&home&&at(dropSpot(home),4))u.job='haul'}}
  else if(u.job==='go'){
   u.seep??=seepList.slice().sort((a,b)=>D(a,u.p)+30*harvesters.filter(h=>h!==u&&alive(h)&&h.seep===a).length-D(b,u.p)-30*harvesters.filter(h=>h!==u&&alive(h)&&h.seep===b).length)[0];
   const n=harvesters.filter(h=>h.seep===u.seep).indexOf(u),p=V(u.seep.x+3.4*Math.sin(n*2.1),u.seep.z+3.4*Math.cos(n*2.1));
   if(at(p,1.4)){u.path=[];const a=wrap(Math.atan2(u.seep.x-u.p.x,u.seep.z-u.p.z)-u.root.rotation.y);if(Math.abs(a)>.05)u.root.rotation.y+=clamp(a,-dt*1.6,dt*1.6);else u.job='pump'}else go(p)
  }else if(u.job==='pump'){u.load=Math.min(tankful,u.load+dt*7);if(u.load===tankful)u.job='haul'}
  else if(u.job==='haul'){if(!home)continue;const p=dropSpot(home);if(at(p,2.2)){u.path=[];u.job='drop'}else go(p)}
  else if(u.job==='drop'){const n=Math.min(u.load,dt*34);u.load-=n;earn(n*oilPrice);if(u.load<=.01){u.load=0;u.job='go'}}
 }
}
function harvestPose(dt){
 for(const u of harvesters){
  if(u.hp<=0&&u.sunk>1)continue;u.sunk=(u.sunk||0)+(u.hp<=0?dt:0);shop.mechPose(u,dt);
  const down=u.job==='pump'&&alive(u);u.dig=(u.dig||0)+clamp((down?1:0)-(u.dig||0),-dt*1.5,dt*1.5);
  if(u.dig>0){u.drillArm.fore.rotation.x+=1.05*smooth(u.dig);if(down){u.bit.rotation.z+=dt*9;if(u.root.visible&&Math.random()<dt*7)billow(u.bit.localToWorld(V(0,1.8,0)),V((Math.random()-.5)*1.2,(Math.random()-.5)*1.2,1+Math.random()),'dust',.4,.6,.6)}}
 }
}

// ---- Captured wells. An engineer takes one over at the control box. The SSF takes it back by standing at it.
function makeWells(){
 for(const [x,z] of WELLS){
  const model=oilDerrick(x,z),grip=new T.Object3D(),site=holdSite(x,z+4.1,2.5,'Oil well',false,'capture the oil well'),w={x,z,model,site,owner:0,lost:0,phase:x};
  Object.assign(site,{who:u=>footman(u)&&u.role==='engineer',need:'an engineer',dock:V(x,z+3.75),yaw:Math.PI-.38,grip,guarded:true});grip.position.set(x,1.05,z+3.1);scene.add(grip);if(net.duel)shareWell(w);wells.push(w)
 }
}
// Two players each have their own place at a well, and each sees it as theirs, the enemy's or nobody's.
function shareWell(w){
 const {site}=w,circle=fieldZone(w.x,w.z+4.1,2.5),sites=[null,site];let held=0;
 const twin={...site,circle,marker:site.marker};taskSite(twin);sites.push(twin);
 for(const s of [1,2]){const t=sites[s],open=t.open;t.open=()=>view===s&&open.call(t);Object.defineProperty(t,'done',{get:()=>held===s,set(){}})}
 Object.defineProperties(w,{site:{get:()=>sites[view]},side:{get:()=>held},owner:{get:()=>held?held===view?1:2:0,set(v){held=v?v===1?view:3-view:0;for(const s of [1,2])sites[s].circle.visible=held!==s}}})
}
const OWN=[0xbbb29a,0xe5502f,0x3577dc];
function take(w,owner){
 w.owner=owner;w.lost=0;w.model.own(OWN[w.side??owner]);w.site.done=owner===1;w.site.elapsed=0;w.site.circle.visible=owner!==1;
 if(owner===1)say('Oil well captured. It pays '+'$'+derrickRate.toFixed(2)+' a second.');else if(owner===2&&clock>1)say((net.duel?'The enemy':'The SSF')+' has taken an oil well.')
}
function pumpWells(dt){
 for(const w of wells){
  if(w.owner===1||w.owner&&!net.duel){w.phase+=dt*1.5;w.model.beam.rotation.x=.2*Math.sin(w.phase)}
  if(operatePanel(w.site,dt,true)&&net.boss)take(w,1);
  if(w.owner===1&&net.boss){
   earn(derrickRate*dt);
   const foe=units.some(u=>u.enemy&&!u.tank&&alive(u)&&D(u.p,w)<7),us=team().some(u=>D(u.p,w)<7);
   w.lost=foe&&!us?w.lost+dt:0;if(w.lost>7)take(w,2)
  }
 }
}

// ---- The other side
function enemyForces(){
 const [x,z]=[enemyBase.x,enemyBase.z],put=(type,a,b)=>{const s=raise(type,a,b,true);finishBuilding(s);return s};
 enemyCore=put('core',66,-66);put('barracks',45,-70.5);put('factory',70.5,-45);put('depot',84,-82.5);
 for(const [a,b] of [[46,-54],[54,-50]])dugIn(a,b,-.7);
 sentries([[52,-60],[58,-56,'officer'],[44,-62,'bazooka'],[74,-58,'engineer'],[62,-76],[50,-76],[80,-62,'medic'],[36,-66,'rifle',[[36,-66],[40,-48],[56,-40]]],[38,-65,'rifle',[[38,-65],[42,-47],[58,-39]]]]);
 fieldUnit('siege',56,-52,true,-.8);fieldUnit('tank',72,-34,true,-.8);
 sentries([[-3,5.5],[4,6],[2,-4,'gunner'],[-76,10],[-72,12],[70,-12],[76,-10,'gunner'],[24,-71],[31,-72,'scout'],[28,-69,'bazooka'],[34,-30,'scout'],[-40,-34],[-45,-36]]);
 for(const [i,w] of wells.entries())if(i>1)take(w,2)
}
function raid(){
 wave++;const from=buildings.find(b=>b.enemy&&b.type==='barracks'&&b.u.hp>0),works=buildings.some(b=>b.enemy&&b.type==='factory'&&b.u.hp>0);
 if(!from||units.filter(u=>u.enemy&&!u.actor&&alive(u)).length>44)return;
 let n=net.coop?Math.min(14,4+Math.ceil(wave*1.5)):Math.min(9,2+wave);const roles=['rifle','rifle','gunner','rifle','bazooka','engineer','medic','bazooka','scout'],role=i=>roles[i%roles.length];
 // From the fourth raid, every other one sends its last four men in a carrier.
 if(works&&wave>3&&!(wave%2)&&!kids){const u=fieldUnit('carrier',66,-34,true,0);n-=4;u.cargo=[0,1,2,3].map(i=>role(n+i));u.raid=wave;raiders.push(u)}
 for(let i=0;i<n;i++){const p=V(from.x-4+(i%5)*1.7,from.z+8+Math.floor(i/5)*1.6),u=fieldUnit(role(i),p.x,p.z,true,0);u.raid=wave;raiders.push(u)}
 if(works&&wave>2&&wave%2){const u=fieldUnit(wave%4===1?'siege':'tank',66,-34,true,0);u.raid=wave;raiders.push(u)}
 // A helicopter joins every third raid from the sixth, and heads for whatever of yours is nearest.
 if(works&&wave>5&&wave%3===0&&!kids)gunship(66,-34);
 if(wave===1)say('An SSF raid is on its way.')
}
function gunship(x,z){const u=fieldUnit('heli',x,z,true,0);u.seek=()=>aims().sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0]?.p;return u}
function aims(){const list=[...mine().map(b=>({p:b.u.p,r:Math.max(b.w,b.d)/2+5})),...wells.filter(w=>w.owner===1).map(w=>({p:groundV(w.x,w.z),r:4.6}))];if(!mine().length)list.push({p:ridge.hero.p,r:4});return list}
const goals=new Map();
// Shut out, a raider works on the piece in front of him, and a tank rams it.
function breach(dt){
 for(const u of raiders){
  const b=u.breach;if(!b)continue;if(!alive(u)||u.aware||b.destroyed||D(b,u.p)>3.6&&!u.path.length&&!u.patrol){u.breach=null;u.shut=0;continue}
  if(D(b,u.p)>3.6)continue;u.path=[];u.patrol=null;
  b.integrity-=dt*(u.tank?50:9);if(!u.tank)face(u,Math.atan2(b.x-u.p.x,b.z-u.p.z),dt);if(!(clock<u.knock)){u.knock=clock+.5;sparks(groundV(b.x,b.z).add(V(0,0,.7)),3,0xc19b71);report('impact',groundV(b.x,b.z),'',.5)}
  if(b.integrity<=0){if(b.crush)b.crush.fell(1);else setBroken(b,true);report('smash',groundV(b.x,b.z),'',.7)}
 }
}
function drive(){
 // The men get out when somebody shoots or is seen, or once they are close to what they came for.
 for(const u of [...raiders]){
  const g=goals.get(u.raid);if(!u.cargo?.length||!alive(u)||!(u.aware||u.hp<u.max||g&&D(u.p,g.p)<g.r+8))continue;
  for(const e of unloadCarrier(u)){e.raid=u.raid;e.aware=u.aware;raiders.push(e)}
 }
 for(const u of raiders){
  if(!alive(u)||u.breach||u.path.length||u.patrol||u.aware||clock<u.again)continue;u.again=clock+3+Math.random()*2;
  // A whole raid goes for the same thing until it is gone.
  let g=goals.get(u.raid);const list=aims();if(!g||!list.some(t=>D(t.p,g.p)<.1)){g=list.sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[Math.floor(Math.random()*Math.min(3,list.length))];if(!g)return;goals.set(u.raid,g)}
  // Close to it but with nothing to shoot at, or back at the same spot again: something is in the way.
  // He goes up to the nearest piece and pulls it down.
  const d=D(u.p,g.p),wallIn=barriers.filter(b=>!b.destroyed&&D(b,u.p)<(d<g.r+2.5?9:30)&&(d>=g.r+2.5||D(b,g.p)<d)).sort((a,b)=>D(a,u.p)-D(b,u.p))[0];
  u.shut=u.stood&&D(u.stood,u.p)<1.5?(u.shut||0)+1:0;u.stood=u.p.clone();
  if(wallIn&&(u.shut>1||d<g.r+2.5)){const k=D(wallIn,u.p);u.breach=wallIn;if(k>3.6)patrolUnit(u,[[wallIn.x+(u.p.x-wallIn.x)/k*1.6,wallIn.z+(u.p.z-wallIn.z)/k*1.6]],false);continue}
  if(d<g.r+2.5)continue;
  const a=Math.atan2(u.p.x-g.p.x,u.p.z-g.p.z)+(Math.random()-.5)*1.1;patrolUnit(u,[[g.p.x+g.r*Math.sin(a),g.p.z+g.r*Math.cos(a)]],false)
 }
}

// ---- Things worth money, lying about the map: cases by the trucks and wrecks, and paper intel in the Field Office.
// A soldier has to go there and take them. [x, z, dollars, what it is]
const FINDS=[[-64,-10,625,'Intel'],[40,62,375,'Payroll'],[6,14,375,'Supplies'],[-60,-44,375,'Supplies'],[-30,8,190,'Supplies'],[66,10,190,'Supplies'],[-38,16,125,'Supplies'],[12,24,125,'Supplies'],[50,-14,125,'Supplies'],[-68,-8,125,'Supplies'],[-10,46,125,'Supplies'],[-14,-2,250,'Supplies'],[52,-28,250,'Supplies']],finds=[];
function makeFinds(){
 const open=(x,z,r)=>blocks.every(b=>b.kind==='brush'||Math.abs(x-b.x)>b.w/2+r||Math.abs(z-b.z)>b.d/2+r);
 for(const [x,z,cash,label] of FINDS){
  const papers=label==='Intel',inside=papers||label==='Payroll';let p;
  for(let i=0;!p&&i<500;i++){const r=(inside?.16:.3)*Math.sqrt(i),q=V(x+r*Math.sin(i*2.4),z+r*Math.cos(i*2.4));if(open(q.x,q.z,inside?.5:.8)&&(!inside||Math.abs(q.x-x)<2.6&&Math.abs(q.z-z)<1.7)&&finds.every(f=>D(f.site,q)>3))p=q}
  if(!p)continue;
  const g=papers?intelTable(p.x,p.z):fieldCase(p.x,p.z,false),item=holdSite(p.x,p.z,inside?1.5:1.8,label,false,papers?'take the intel':'take the '+label.toLowerCase());
  Object.assign(item,{who:footman});finds.push({site:item,g,cash,papers,opened:0})
 }
}
// A crate for a table, with folders, loose sheets and a red stamp.
function intelTable(x,z){
 const g=site(x,z),s=sculpt(12),top=new T.Group(),k=sculpt(13);s.box(0,.26,0,.74,.52,.5,0x7b6242);for(const y of [.1,.42])s.box(0,y,0,.78,.06,.54,0x5f4a30);s.mesh(g);
 for(const [a,b,y,r,c] of [[-.14,0,.535,.1,0xd8b878],[-.12,.02,.565,-.14,0xcfa964],[.19,-.02,.53,.3,0xf3ecd8],[.2,.05,.54,-.2,0xfaf5e6]])k.geo(box,a,y,b,.27,.022,.36,c,0,r,0);
 k.geo(box,-.12,.58,.02,.18,.008,.07,0xc22b20,0,-.3,0);k.mesh(top);g.add(top);g.userData.contents=top;return g
}
function gather(dt){
 for(const f of finds){
  if(f.site.done){if(f.opened<1){f.opened=Math.min(1,f.opened+dt*2);if(f.papers)f.g.userData.contents.visible=false;else openSupply(f.g,f.opened)}continue}
  if(!net.boss||!f.site.update(dt,f.papers?2:1.5,footman))continue;
  cash+=f.cash;say(f.papers?'Intel recovered. Headquarters pays '+money(f.cash)+' for it.':f.site.label+' found. +'+money(f.cash)+'.');refresh()
 }
}

// ---- The map: open desert around an old oil road, with rock walls that split it into three ways across.
function build(){
 onGround(()=>{for(const [x,z] of SEEPS)for(let i=0;i<26;i++){const a=i*2.4,r=.9*Math.sqrt(i);dc.fillStyle=i<14?'#17130fd0':'#2a211a66';dc.beginPath();dc.ellipse(x+r*Math.sin(a),z+r*Math.cos(a),1.5-i*.03,1.1-i*.02,a,0,7);dc.fill()}
  for(const [x,z] of WELLS){dc.fillStyle='#3a2d2244';for(let i=0;i<14;i++){const a=i*2.4,r=1.5*Math.sqrt(i);dc.beginPath();dc.ellipse(x+r*Math.sin(a),z+r*Math.cos(a),1.9,1.3,a,0,7);dc.fill()}}});
 const shine=new T.MeshStandardMaterial({color:0x0b0907,roughness:.12,metalness:.3});
 seepList=SEEPS.map(([x,z])=>{for(const [a,b,r] of [[0,0,2.3],[1.7,.9,1.1],[-1.5,1.2,.9]]){const m=new T.Mesh(new T.CircleGeometry(r,22),shine);m.rotation.x=-Math.PI/2;m.position.set(x+a,.03,z+b);m.receiveShadow=true;scene.add(m)}return Object.assign(V(x,z),{bubble:0})});
 for(const [x,z,w,d,h] of [[-20,58,7,16,4],[-26,82,9,6,3.4],[-58,8,16,7,4.4],[-88,-4,12,8,4],[-20,-16,9,17,5],[-4,-36,15,7,4.4],[24,16,8,15,4.6],[44,6,14,7,4],[52,30,8,12,4],[18,62,12,8,3.6],[-62,-24,11,8,3.8],[-74,-62,15,10,4.6],[-28,-66,10,13,4.4],[6,-62,8,11,4],[84,40,13,9,4.4],[60,70,15,9,4],[92,-44,6,10,3.6],[-92,84,8,10,3.6],[-6,92,14,6,3.4]])outcrop(x,z,w,d,h,0xa9693f);
 // The dead pipeline that the road follows.
 {const s=sculpt(77),g=site(0,0);for(const [x0,z0,x1,z1] of [[-52,34,-36,27],[-30,24,-20,20],[14,-18,26,-22],[30,-24,42,-28]]){const n=Math.round(Math.hypot(x1-x0,z1-z0)/3);pipeRun(s,[[x0,.75,z0],[x1,.75,z1]],.38,0x8f5a38);for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;s.box(x,.25,z,.9,.5,.5,0x9c9482);blocks.push({x,z,w:3.1,d:1.6,h:1.15})}}s.mesh(g)}
 makeWells();
 const props={sand:[[-38,-22,0],[-68,-38,1],[-8,10,0],[8,12,1],[-10,-4,1],[10,-6,0],[62,-24,0],[78,-26,0],[20,-64,0],[34,-64,0],[-80,22,1],[-70,24,0],[40,-44,1],[48,-38,0],[58,-34,0],[-24,2,1],[32,-6,1]],
  lowWall:[[-12,22,0],[-4,24,1],[20,2,1],[4,-22,0]],container:[[-14,-2,0],[-12,4,1],[14,-4,1],[52,-28,0]],stack:[[-10,-10,0],[88,-64,1]],wreck:[[-38,16,0],[12,24,1],[50,-14,0],[-68,-8,0],[-10,46,1]],truck:[[6,14,1],[-60,-44,0]],pickup:[[-30,8,0],[66,10,1]],
  drum:[[-32,70,0],[-31,71,0],[-72,18,0],[4,-1,0],[5,0,0],[70,-20,0],[32,-78,0]],fuel:[[-3,-2,0],[24,-79,0],[72,-22,0]],crate:[[-46,2,0],[-49,3,0],[-12,-14,0],[56,-60,0],[58,-61,0],[76,-68,0]],
  tree:[[-90,70,0],[-86,-54,0],[-52,-42,0],[-30,-44,0],[-90,30,0],[-74,-32,0],[-52,18,0],[-28,-2,0],[-40,-10,0],[-82,-20,0],[-90,-40,0],[-54,-54,0],[-44,-80,0],[-12,-84,0],[-14,-52,0],[12,-46,0],[24,-50,0],[10,48,0],[34,48,0],[30,76,0],[44,88,0],[74,58,0],[88,72,0],[68,26,0],[92,18,0],[54,16,0],[2,70,0],[-22,24,0],[24,30,0],[88,-4,0],[58,-6,0]],
  rock:[[-80,-34,0],[-62,-38,0],[-22,36,0],[-60,22,0],[-44,-2,0],[-32,-30,0],[-54,-34,0],[-84,-76,0],[-12,-70,0],[18,-10,0],[30,-16,0],[40,20,0],[62,44,0],[26,48,0],[84,-30,0],[46,-88,0],[10,-82,0],[-88,2,0],[4,80,0],[76,86,0]],cactus:[[-34,-16,0],[-74,30,0],[36,36,0],[-20,-44,0],[64,2,0]],grass:[[-58,54,0],[-40,64,0],[-66,46,0],[-8,30,0],[16,10,0],[30,-46,0],[-50,-16,0],[48,48,0]]};
 for(const [type,list] of Object.entries(props))for(const [x,z,k] of list)fieldProp(type,x,z,k);
 cabin(-64,-10,7,5,0xaa815a,'FIELD OFFICE',0x5b6357);cabin(40,62,7,5,0xb99a71,'PUMP CO.',0x763f32);makeFinds()
}
function deploy(){
 if(!net.duel){deploySide();enemyForces()}else for(const s of [1,2]){setView(s);const n=units.length;deploySide();if(s===2)aboutTurn(units.slice(n))}
 setView(net.me);
 if(net.coop)for(const [i,u] of units.filter(u=>!u.enemy&&u!==carrier&&!trucks.includes(u)).entries())u.owner=u===ridge.hero?1:1+i%2;
 // Dressed ahead of time, so a raid or a full barracks does not hold up the game.
 for(const role of ['rifle','rifle','rifle','gunner','bazooka','engineer'])setAside(role);if(byHand)for(let i=0;i<4;i++)setAside('engineer');
 if(!net.duel)for(const role of ['rifle','rifle','rifle','rifle','rifle','gunner','bazooka','medic'])setAside(role,true)
}
// Player two starts in the far corner, turned to face the other way.
function aboutTurn(list){
 const [a,b]=[homes[1],homes[2]];
 for(const u of list){
  const x=b.x-(u.p.x-a.x),z=b.z-(u.p.z-a.z),r=u.tank?1.8:.35;let p=V(x,z);
  for(let i=0;i<900&&(hit(p.x,p.z,r)||list.some(v=>v!==u&&v.turned&&D(v.p,p)<(u.tank||v.tank?3.6:.9)));i++){const d=.5*Math.sqrt(i);p=V(x+d*Math.sin(i*2.4),z+d*Math.cos(i*2.4))}
  u.p.copy(groundV(p.x,p.z));u.root.rotation.y=wrap(u.root.rotation.y+Math.PI);u.turned=true
 }
}
function deploySide(){
 const start=homes[1];
 fieldSquad(start.x+6,start.z-8,['commander','rifle','rifle','medic','engineer','gunner','rifle','bazooka']);
 if(byHand)trucks=[false,true].map((stock,i)=>{const t=supplyTruck(stock),u=vehicle(t.parts,start.x-4+i*7,start.z+4,Math.PI*.75,{id:stock?'Supply truck':'Engineer truck',tag:stock?'STOCK':'CREW',speed:6,turn:1.5,tall:1.6,hp:500});u.rig=t;u.stock=stock;return u});
 else{const r=rigCarrier();carrier=vehicle(r.parts,start.x,start.z+5,Math.PI*.75,{id:'MCV',tag:'MCV',speed:3.2,turn:.7,tall:2.6,wide:3.4,hp:1600});carrier.rig=r}
 fieldUnit('tank',start.x+14,start.z-2,false,Math.PI*.75);
 if(net.coop)fieldUnit('tank',start.x+14,start.z+5,false,Math.PI*.75)
}
function tick(dt){
 lastStep=dt;
 for(const b of buildings){
  if(b.u.hp>0){if(b.built||b.type==='core')b.model.tick?.(clock,b);continue}
  if(b.gone)continue;b.gone=true;b.queue.length=0;if(b.site){scene.remove(b.site.g);b.site=null}b.u.body.scale.y=.5;b.u.selected=false;if(pickedBase===b)choose(null);if(shelf[3-view]?.[9]===b)shelf[3-view][9]=null;sceneryVersion++;
  for(let i=0;i<4;i++)explosion(V(b.x+(Math.random()-.5)*b.w*.7,b.z+(Math.random()-.5)*b.d*.7,1),true);if(!b.enemy)say(PLANS[b.type].name+' destroyed.');refresh()
 }
 for(const s of net.duel?[1,2]:[view]){setView(s);sideTick(dt);if(ended){setView(net.me);return}}
 setView(net.me);
 defend(dt);conceptTanks.live(dt);fly();if(!faces&&typeof Image!=='undefined')portraits();
 if(!net.duel&&net.boss){if(clock>nextWave){nextWave=clock+(net.coop?80:95);raid()}breach(dt);drive()}
 for(const s of seepList)if(!(clock<s.bubble)){s.bubble=clock+.5+Math.random();const a=Math.random()*6.3,r=Math.random()*1.5;if(!kids)billow(V(s.x+r*Math.sin(a),s.z+r*Math.cos(a),.05),V(0,0,.12),'dust',.18,.5,.35)}
 if(clock>smokeAt){smokeAt=clock+.35;for(const u of [carrier,shelf[3-view]?.[4]])if(u?.path.length&&alive(u))for(const q of [-1,1])billow(u.body.localToWorld(new T.Vector3(q*1.93,5.7,3.02)),V(0,0,1.1),'smoke',.35,1.3,.35);for(const b of buildings)if(b.built&&b.type==='factory'&&b.u.hp>0)billow(from(b,5.6,-3.6).setY(9.9),V(.5,0,1.3),'smoke',.7,2.2,.4)}
 if(clock>uiAt){uiAt=clock+.25;const tags=document.querySelectorAll?.('[data-bar]');if(tags?.forEach)tags.forEach(m=>{m.textContent=bar(m.dataset.bar)});
  const key=[cash>=40,...[40,60,70,80,90,110,150,250,300,350,400,450,500].map(n=>cash>=n)].join();if(key!==lastUI){lastUI=key;refresh()}}
}
// What each player's side does in a step.
function sideTick(dt){
 watch=mine().map(b=>b.u);const begun=mine('core').length>0;
 if(!net.boss){}
 else if(net.duel?ridge.hero.defeatAt<=clock:0)return fieldLoss('Commander lost');
 else if(!net.duel&&enemyCore.u.hp<=0)return fieldWin('SSF command destroyed');
 else if(buildings.some(b=>!b.enemy&&b.type==='core'&&b.gone))return fieldLoss('Base lost');
 else if(!begun&&!(byHand?trucks.some(alive):alive(carrier)))return fieldLoss(byHand?'Supply trucks lost':'MCV lost');
 if(view===net.me)showPlacing();arrive(dt);labour(dt);construct(dt);produce(dt);mend(dt);callIn(dt);harvest(dt);pumpWells(dt);gather(dt)
}
// Live words on the buttons, without building the panel again.
function bar(k){
 if(k==='oil')return money(cash)+' / '+money(store());
 if(k.startsWith('build:')){const l=lineOf(k.slice(6)).filter(q=>q.t<1),q=l[0];return q?PLANS[q.type].name+' '+Math.floor(q.t*100)+'%'+(l.length>1?' · '+(l.length-1)+' waiting':''):''}
 if(k.startsWith('card:')){const t=k.slice(5),own=queue.filter(q=>q.type===t),q=made(t)||own[0],all=q?.t===1?own.filter(q=>q.t===1):own;return !q?money(PLANS[t].cost):(q.t===1?'Place it':q===lineOf(t).find(q=>q.t<1)?Math.floor(q.t*100)+'%':'Waiting')+(all.length>1?' ×'+all.length:'')}
 if(k==='air'){const b=ready('radar').sort((a,b)=>(a.rest||0)-(b.rest||0))[0],s=b?Math.ceil((b.rest||0)-clock):0;return s>0?'Airstrike in '+s+' s':'Airstrike '+money(STRIKE.cost)}
 const list=makers(k),n=list.reduce((n,b)=>n+b.queue.length,0),b=list.find(b=>b.queue.length);return b?b.queue[0][1]+' '+Math.floor(b.made*100)+'%'+(n>1?' · '+(n-1)+' waiting':''):''
}
function pumpOil(){if(net.ask('pumpOil'))return;for(const u of chosen())if(u.kind?.harvester){u.heard=u.manualUntil;u.path=[];u.seep=null;u.job=u.load>=tankful?'haul':'go'}}
function actions(button){
 const span=(k,title)=>{const b=button('<span data-bar="'+k+'">'+bar(k)+'</span>',()=>{});b.disabled=true;b.style.gridColumn='1/-1';b.style.color='#ffcf6b';if(title)b.title=title;return b};
 if(placing){button(placing.line?'Done':placing.strike?'Cancel airstrike':'Cancel placement',()=>{stopPlacing()},true).style.gridColumn='1/-1';if(!placing.line&&!placing.strike)button('R  Turn',turnPlacing).style.gridColumn='1/-1';return}
 const picked=chosen();if(picked.length&&pickedBase)choose(null);
 const hands=picked.some(u=>u.role==='engineer'),head=!mine('core').length;
 if(head){const list=byHand?trucks:[carrier];if(list.some(u=>u?.goal))return;button(byHand?'Choose the base site':'Deploy the MCV',()=>beginPlacing('core',setOut),true).style.gridColumn='1/-1';return}
 span('oil','The oil is sold for you. Each well pays '+'$'+derrickRate.toFixed(2)+' a second. An Oil Depot lets you hold $1,000 more.');
 if(picked.some(u=>u.kind?.harvester))button('Pump oil',pumpOil);
 if(ready('yard').length&&picked.some(u=>u.tank&&!u.dummy&&u.hp<u.max))button('Repair',()=>net.ask('mend')||service(null,chosen())).title='Sends the damaged ones to the Mech Yard. You can also right-click its bay.';
 if(picked.some(u=>u.role==='radio'))button('<span data-bar="air">'+bar('air')+'</span>',aimStrike).title='Two jets drop eight bombs in a row. The operator has to see the target. Your own men are not safe there either.';
 // A finished building waits for its picture to be clicked. Its tab, or the closed menu, says so.
 const waiting=!byHand&&made()?.type,its=GUNS[waiting]?'defense':'base';
 if(picked.length&&!(byHand&&hands)){button(waiting?'Place '+PLANS[waiting].name:'Base menu',()=>{choose(null);select([]);if(waiting){tab=its;beginPlacing(waiting,p=>place(waiting,p))}},!!waiting).title='Build and train. It also shows whenever nobody is selected.';return}
 if(!ready('core').length)return;
 // The tabs. Engineers build, and everything else comes out of a building.
 const open=picked.length?TABS.filter(([k])=>k==='base'||k==='defense'):TABS;if(!open.some(([k])=>k===tab))tab='base';
 const row=document.createElement('div'),grid=document.createElement('div');row.className='shopTabs';grid.className='shopCards';
 const note=text=>{const d=document.createElement('div');d.className='shopNote';d.textContent=text;$('abilities').append(d)};
 if(pickedBase)note(PLANS[pickedBase.type].name+(PLANS[pickedBase.type].note?'. '+PLANS[pickedBase.type].note+'.':''));
 if(pickedBase?.u.crew?.length)button('Climb out',()=>climbDown(pickedBase.u),pickedBase.u.leaving).style.gridColumn='1/-1';
 $('abilities').append(row);for(const [k,name] of open){const done=!byHand&&queue.find(q=>q.t===1&&k===(GUNS[q.type]?'defense':'base')),b=button(name+(done&&tab!==k?' ●':''),()=>{tab=k;refresh()},tab===k);if(done)b.title=PLANS[done.type].name+' is ready to place';row.append(b)}
 const card=(key,name,cost,note,fn,needs)=>{
  const held=!byHand&&queue.some(q=>q.type===key),b=button('<span>'+name+'</span><em'+(held?' data-bar="card:'+key+'">'+bar('card:'+key):'>'+money(cost))+'</em>',fn,!byHand&&!!made(key)),art=faces?.get(key),locked=needs&&!ready(needs).length;if(art)b.prepend(art);
  b.title=locked?'Needs the '+PLANS[needs].name+' first':note;b.disabled=!(!byHand&&made(key))&&(!!locked||cash<cost);if(b.disabled)b.style.opacity=.45;grid.append(b)
 };
 if(tab==='base'||tab==='defense'){
  const line='build:'+(tab==='base'?'barracks':'sentry');if(!byHand&&bar(line))span(line);
  for(const type of tab==='base'?['barracks','factory','depot','yard','radar']:['sentry','nest','turret']){const p=PLANS[type];card(type,p.name,p.cost,p.note,()=>byHand?cash>=p.cost?beginPlacing(type,q=>place(type,q)):say('Not enough money.'):enqueue(type),p.needs)}
 if(tab==='defense')for(const [type,p] of Object.entries(LINES))card(type,p.name,p.cost,p.note+'. '+money(p.cost)+' for every 3 meters',()=>beginLine(type),'core')
 }else{
  const type=tab==='infantry'?'barracks':'factory',also=tab==='infantry'?'radar':'yard';
  if(!ready(type).length)note('Needs the '+PLANS[type].name+' first.');else if(bar(type))span(type);
  for(const t of GOODS[type])card(t[0],t[1],t[2],t[4]||'Trained at the Barracks',()=>train(type,t),type);
  if(ready(also).length&&bar(also))span(also);for(const t of GOODS[also])card(t[0],t[1],t[2],t[4],()=>train(also,t),also)
 }
 $('abilities').append(grid)
}
// ---- Selecting a building. Its own tab opens.
function choose(b){
 if(pickedBase)pickedBase.u.circle.visible=false;pickedBase=b;if(!b)return;
 const c=b.u.circle;c.position.set(b.x,.16,b.z);c.scale.setScalar(Math.hypot(b.w,b.d)/2/tk(1.84));c.visible=true;if(HOME[b.type])tab=HOME[b.type]
}
function under(x,y,list){
 point(x,y);let best=null,near=Infinity;const box=new T.Box3(),spot=new T.Vector3();
 for(const b of list){box.set(V(b.x-b.w/2,b.z-b.d/2,0),V(b.x+b.w/2,b.z+b.d/2,b.h));if(ray.ray.intersectBox(box,spot)){const d=spot.distanceTo(ray.ray.origin);if(d<near){near=d;best=b}}}
 return best
}
function pick(x,y){
 const best=under(x,y,mine());
 if(!best){choose(null);return false}
 select([]);choose(best);sound(520,.03,.08);refresh();return true
}
// A picture of each model for its button, taken once when play starts.
function portraits(){
 faces=new Map();const shots=TROOPS.map(([role])=>headshot(role)),spare=u=>{units.splice(units.indexOf(u),1);scene.remove(u.root,u.circle);u.root.position.set(0,0,0);return u.root};
 const model=(key,root,size,y,yaw=.55)=>{root.rotation.y=yaw;shots.push({key,root,from:new T.Vector3(0,y+size*1.25,size*3.2),at:new T.Vector3(0,y,0)})};
 for(const type of ['barracks','factory','depot','yard','radar']){const m=baseModel(type),big=SIZE[type][0]>12;m.show(1);model(type,m.g,big?17:13.5,big?3.4:2.2)}
 for(const type of ['sentry','nest','turret']){const m=defenseModel(type),parts=hullParts(.1,.1,.1);scene.remove(parts.root);parts.model.add(m.g);m.mount(parts);m.show(1);model(type,parts.root,type==='sentry'?3.5:type==='nest'?5.6:7,type==='sentry'?1.3:1)}
 for(const type of Object.keys(LINES)){
  const lists=[blocks,scenery,rails,wirePanels,barriers,lowWalls,slots].map(a=>[a,a.length]),n=scene.children.length,root=new T.Group();
  if(type==='sand')buildLayoutProp({type,x:0,z:0,turn:0,length:TILE});else if(type==='wall')wall(0,0,TILE,.52,LINES.wall.h);else chainlink([[-1.5,0],[1.5,0]]);
  for(const [a,k] of lists)a.length=k;root.add(...scene.children.slice(n));model(type,root,type==='sand'?3.3:3.6,type==='sand'?.45:1)
 }
 for(const role of ['pilot','radio'])shots.push(headshot(role,spare(fieldUnit(role,0,0))));model('tank',spare(behemoth(0,0,false)),6.2,1);
 model('norther',spare(shop.buildMech(shop.mechs.find(k=>k.mech==='norther'),0,0)),5.4,2.2);
 model('tinstar',spare(tinStar(V(0,0))),6.4,2.4);
 {const was=harvesters.length,u=roughneckHarvester(0,0);harvesters.length=was;model('harvester',spare(u),5,2)}
 faces=photograph(shots);refresh()
}
// Name and health over a building, when it is hurt, going up or pointed at. A square on the map.
function plate(u){
 const b=u.plot;if(!b||u.hp<=0)return;const k=mapScale(),x=150+b.x*k,z=150+b.z*k;mini.fillStyle='#1d1812';mini.fillRect(x-7,z-6,14,12);mini.fillStyle=inBlue(u.enemy)?'#52b6ff':'#ff7546';mini.fillRect(x-5.5,z-4.5,11,9);
 const [i,j]=at(u.p,b.h+1.2),over=pointer&&near(u,pointer.x,pointer.y);if(u.hp>=u.max&&b.built&&!over&&b!==pickedBase)return;
 const text=PLANS[b.type].name+(b.built?'':' '+Math.floor(b.progress*100)+'%');ctx.save();ctx.font='bold 12px Segoe UI';ctx.textAlign='center';const w=Math.max(70,(ctx.measureText(text).width||80)+14);
 ctx.fillStyle='#1c2324e0';ctx.fillRect(i-w/2,j-12,w,24);ctx.fillStyle='#fff4d6';ctx.fillText(text,i,j+2);ctx.fillStyle=b.built?u.enemy?inBlue(true)?'#52b6ff':'#ff7546':'#8dff9e':'#ffcf55';ctx.fillRect(i-w/2+2,j+8,(w-4)*(b.built?u.hp/u.max:b.progress),2.5);ctx.restore()
}
return {title:'Big Battle Test',series:'CAMPAIGN 2 / TEST MAP',ground:0xb98a58,region:'desert',routes,tree:['mesquite'],stone:0xa9693f,
 brief:'Oil country. '+(byHand?'Two supply trucks carry your base. Choose a site, the trucks park on their outriggers, and the engineers build it by hand. Select engineers, or nobody, to order more buildings. More hands build faster.':'The MCV carries your whole base. Deploy it on open ground and it folds out. It makes a building and a defense at the same time, and each stands the moment you place it.')+' Send an engineer to an oil well to capture it. Roughneck harvesters pump the black pools. Everything you pump is sold for dollars. Soldiers can also find supplies and intel worth money in buildings and by trucks and wrecks. Build the Barracks, Armor Works and Oil Depot in any order. The Armor Works opens up the Mech Yard, which trains pilots and repairs armor, and the Radar Station, whose radio operators call airstrikes. Destroy the SSF command post in the northeast.',
 // Driving a mech by hand goes over the yard's radar. An answer here says why it can't be done.
 noDriving:()=>ready('yard').length?'':'That needs a Mech Yard. Its radar and satellite uplink carry the signal.',
 build,deploy,tick,actions,press,service,plate,afterMove:()=>harvestPose(lastStep),
 pick,get lookouts(){return watch},work:workAtStation,workPose:(u,r)=>(u.stationJob.pose||panelPose)(u,r),inField:(x,z)=>SEEPS.some(([a,b])=>Math.hypot(a-x,b-z)<5),
 lift,key:k=>k==='r'&&turnPlacing(),objectives(){const own=wells.filter(w=>w.owner===1).length;return {main:[['Set up the base',ready('core').length>0],net.duel?['Destroy the enemy base or its Commander',ended&&net.won]:['Destroy the SSF command post',!!enemyCore&&enemyCore.u.hp<=0]],
  optional:[['Build a Barracks',ready('barracks').length>0],['Build the Armor Works',ready('factory').length>0],['Build an Oil Depot',ready('depot').length>0],['Capture 3 oil wells ('+own+'/3)',own>2],['Find supplies and intel ('+finds.filter(f=>f.site.done).length+'/'+finds.length+')',finds.every(f=>f.site.done)]]}},
 goal(){
  const list=byHand?trucks:[carrier];
  if(!mine('core').length)return list.some(u=>u?.goal)?(byHand?'The trucks are driving to the site.':'The MCV is driving to the site.'):byHand?'Press Choose the base site, then click open ground.':'Press Deploy the MCV, then click open ground.';
  if(!ready('core').length)return byHand?'The engineers are building the Field HQ.':'The MCV is folding out.';
  if(!mine('barracks').length)return byHand?'Select engineers, or click the Field HQ, to build a Barracks.':'Click the Mobile base, or press Base menu, to queue a Barracks.';
  return money(cash)+' of '+money(store())+' · '+'wells: '+wells.filter(w=>w.owner===1).length+' · '+'harvesters: '+harvesters.filter(alive).length
 },
 // Every well is a square on the map. Only the next one worth taking is named on the screen.
 markers(){
  const k=mapScale(),open=wells.filter(w=>w.owner!==1);for(const w of wells){mini.fillStyle='#1d1812';mini.fillRect(145+w.x*k,145+w.z*k,10,10);mini.fillStyle=w.owner?inBlue(w.owner===2)?'#52b6ff':'#ff7546':'#ffdf62';mini.fillRect(147+w.x*k,147+w.z*k,6,6)}
  const c=mine()[0]||{x:start.x,z:start.z},busy=[...open,...finds.filter(f=>!f.site.done)].filter(w=>w.site.elapsed),next=open.sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0];
  if(placing?.line&&placing.pieces.length){const n=placing.pieces.length,e=placing.pieces[n-1];return [[e.x,e.z,money(n*LINES[placing.type].cost),'#ffcf6b']]}
  if(placing?.strike)return [[placing.g.position.x,placing.g.position.z,'Airstrike','#ff6a4a']];
  if(placing&&!placing.line&&placing.at){const a=facing*Math.PI/2,r=SIZE[placing.type][1]/2+2.4;return [[placing.at.x+r*Math.sin(a),placing.at.z+r*Math.cos(a),onPhone?'Front':'Front · R turns it','#ffcf6b']]}
  return busy.length?busy.map(w=>w.site.marker()):next?[[next.x,next.z+4.1,next.owner?net.duel?'Enemy well':'SSF well':'Oil well',next.owner?'#7fc4ff':'#ffdf62']]:[]
 },
 swap,
 // Two players (net.js): what the other player may ask for, and the state of the base for the other screen.
 asks:{
  setOut(p,f){if(mine('core').length||(byHand?trucks:[carrier]).some(u=>u?.goal)||!fits('core',p))return;facing=f;setOut(p)},
  lay(type,list){lay(type,list)},enqueue(type){if(!PLANS[type].needs||ready(PLANS[type].needs).length)enqueue(type,true)},
  place(type,p,f){if(PLANS[type].needs&&!ready(PLANS[type].needs).length)return;facing=f;place(type,p)},
  train(type,name,b){const item=GOODS[type].find(t=>t[0]===name);pickedBase=b&&!b.enemy?b:null;train(type,item)},pumpOil,mend(){service(null,chosen())},strike
 },
 quietly(run){const keep=[facing,pickedBase];try{run()}finally{[facing,pickedBase]=keep}},
 state(put){
  const n2=v=>Math.round(v*100)/100,sides=net.duel?[1,2]:[view],me=view;
  for(const [i,b] of buildings.entries())put('b'+i,[b.type,b.x,b.z,b.turn,sideFor(b.u),n2(b.progress),+b.built,Math.round(b.u.hp),b.queue.map(q=>q[0]),n2(b.made),+!!b.auto,net.crew(b.u),Math.ceil(b.rest||0)]);
  for(const [i,a] of strikes.entries())put('a'+i,[a.x,a.z,a.yaw,n2(a.at)]);
  for(const s of sides){setView(s);put('s'+s,[Math.round(cash),queue.map(q=>[q.type,n2(q.t)]),jobs.map(j=>[j.type,j.x,j.z,+j.along])])}
  setView(me);
  for(const [i,w] of wells.entries())put('w'+i,w.side??w.owner);
  for(const [i,f] of finds.entries())if(f.site.done)put('f'+i,1);
  for(const [i,w] of walls.entries())put('l'+i,[w.type,w.x,w.z,+w.along])
 },
 apply(k,i,v){
  const me=view;
  if(k==='b'){
   const [type,x,z,turn,side,progress,built,hp,list,made,auto,crew,rest]=v;let b=buildings[i];
   if(!b){
    if(net.duel)setView(side);
    if(type==='core'&&!byHand){carrier.goal=Object.assign(V(x,z),{turn});carrier.dummy=carrier.actor=true;carrier.selected=carrier.circle.visible=false;unfold(carrier);b=buildings[i]}
    else{b=raise(type,x,z,!net.duel&&side===2,undefined,turn);if(!auto&&!built)openSite(b)}
    b.auto=!!auto;if(!net.duel)setView(me)
   }
   if(b.progress!==progress){b.progress=progress;b.model.show?.(progress);if(b.site)b.site.stock.scale.y=Math.max(.06,1-progress)}
   if(net.duel)setView(side);
   if(built&&!b.built)finishBuilding(b);
   if(b.queue.length!==list.length){b.queue=list.map(r=>Object.values(GOODS).flat().find(t=>t[0]===r));if(view===me)refresh()}b.made=made;b.rest=rest;
   if(b.u.crew)net.seats(b.u,crew);setView(me);if(hp<=0&&b.u.hp>0)net.kill(b.u);b.u.hp=hp
  }else if(k==='s'){
   if(net.duel)setView(+i);const before=queue.length+'/'+queue.filter(q=>q.t===1).length;cash=v[0];queue=v[1].map(([type,t])=>({type,t}));
   const key=j=>[j.type,j.x,j.z].join(),now=new Set(v[2].map(j=>j.slice(0,3).join()));
   for(const j of jobs)if(!now.has(key(j)))scene.remove(j.site.g);jobs=jobs.filter(j=>now.has(key(j)));const had=new Set(jobs.map(key));
   for(const j of v[2])if(!had.has(j.slice(0,3).join()))jobs.push(plan({x:j[1],z:j[2],along:!!j[3]},j[0]));
   const changed=before!==queue.length+'/'+queue.filter(q=>q.t===1).length;setView(me);if(changed)refresh()
  }else if(k==='w'){if((wells[i].side??wells[i].owner)!==v)take(wells[i],net.duel?v?v===view?1:2:0:v)}
  // Somebody who joins again does not see the old ones once more.
  else if(k==='a'){if(!strikes[i])strikes[i]=clock<v[3]+3?launch(...v):{gone:true}}
  else if(k==='f'){const s=finds[i].site;s.done=true;s.circle.visible=false}
  else if(k==='l'&&!walls[i])putBarrier(v[0],{x:v[1],z:v[2],along:!!v[3]})
 },
 // A unit the other player has never seen.
 make(kind,x,z,enemy,pilot){
  if(kind==='harvester')return roughneckHarvester(x,z);
  const u=kind==='norther'?crewedNorther(V(x,z),pilot):kind==='tinstar'?tinStar(V(x,z)):kind==='heli'?gunship(x,z):fieldUnit(kind,x,z,enemy,0);fogObject(u.root);return u
 },
 parked(u){if(u.openAt!=null)return;u.path=[];u.dummy=u.actor=true;u.selected=u.circle.visible=false;u.openAt=clock;if(byHand)parkTruck(u)},
 hands(u,job){
  if(job==='call'){if(!u.stationJob)startCall(u,u.root.rotation.y);return}if(u.stationJob?.call)hangUp(u);
  const was=u.stationJob?.hand?u.stationJob:null;
  if(!job){if(was)release(u);return}
  if(was?.spot===job[1])return;const b=job[0]<0?jobs.find(j=>docks(j).some(d=>d.p.x+','+d.p.z===job[1])):buildings[job[0]];if(!b)return;
  const j=docks(b).find(d=>Math.abs(d.p.x-job[1].split(',')[0])+Math.abs(d.p.z-job[1].split(',')[1])<.05);if(!j)return;
  const grip=j.p.clone().add(V(.55*Math.sin(j.yaw),.55*Math.cos(j.yaw),1.15));
  u.stationJob={hand:b,dock:j.p,yaw:j.yaw-.3,x:0,plan:j.plan,spot:job[1],grip,tool:u.torch??=torch(),pose:handPose,seed:Math.random()*9}
 },
 handsOf:u=>u.stationJob?.call?'call':u.stationJob?.hand?[buildings.indexOf(u.stationJob.hand),u.stationJob.spot]:0,
 // For the scripted check.
 test:{PLANS,buildings,wells,harvesters,get queue(){return queue},mine,ready,place,setOut,enqueue,train,fits,snap,beginPlacing,turnPlacing,from,dropSpot,TROOPS,ARMOR,PILOTS,SIGNALS,strike,strikes,bay,grant:n=>{cash=Math.min(store(),cash+n)},cash:()=>cash,raid,gunship,get trucks(){return trucks},get carrier(){return carrier},get enemyCore(){return enemyCore},roughneckHarvester,pick,defend,lay,putBarrier,get jobs(){return jobs},barriers,pieceFits,get picked(){return pickedBase},choose,raiders,goals,finds,SEEPS}}
}
