'use strict';
// Layouts contain data only. Mission scripts own objectives, terrain and story actors.
const mapTitles={dry:'Dry Creekbed',ambush:'Ambush',blank:'Blank skirmish'};
const kitNames={commander:'Commander',rifle:'Rifleman',gunner:'Machine gunner',medic:'Medic',scout:'Scout',engineer:'Engineer',bazooka:'Demolitions Expert',tank:'Behemoth'};
const castNames={farmer:'Ranch hand',pilot:'Pilot',instructor:'Instructor',cow:'Cow',dog:'Yard dog',awebo:'Awebo'};
const propGroups={
 'Plants & rocks':{stalk:'Column cactus',smallStalk:'Young cactus',pear:'Prickly pear',pearPatch:'Large pear',cactus:'Hollow saguaro',grass:'Dry scrub',rock:'Boulder',tree:'Pine',den:'Rock den'},
 'Cover & supplies':{sand:'Sandbags',lowWall:'Low masonry',wall:'High masonry',fence:'Picket fence',drum:'Oil drum',fuel:'Fuel barrel',ice:'Ice locker',pump:'Fuel pump',crate:'Supply crates',cache:'Resupply kit',container:'Container',stack:'Stacked cargo'},
 'People & wildlife':{...castNames,snake:'Snake spawn'},
 'Vehicles':{wreck:'Rolled car',sedan:'70s sedan',suv:'Covered SUV',truck:'Cargo truck',forklift:'Loaded forklift',bus:'School bus',plane:'Transport plane',cutter:'Cutter',engine:'Diesel engine',boxcar:'Boxcar',artillery:'Mobile gun'},
 'Buildings':{mill:'Windpump',cabin:'Farmhouse',barn:'Barn',barracks:'Barracks',mast:'Radio mast'}
};
const propNames=Object.assign({},...Object.values(propGroups));
const layoutKey=map=>'orange-layout-1-'+map;
function parseLayout(text){
 const d=JSON.parse(text);
 if(typeof d.map!=='string'||![1,2].includes(d.version)||!Object.hasOwn(mapTitles,d.map)||!Array.isArray(d.items)||d.items.length>400||typeof d.name!=='string')throw Error('Expected an Orange Alarm layout (up to 400 objects).');
 for(const o of d.items){
  if(!o||typeof o.type!=='string'||!Object.hasOwn({...kitNames,...propNames},o.type)||![o.x,o.z].every(n=>Number.isFinite(n)&&Math.abs(n)<=132)||
    !Number.isInteger(o.turn)||o.turn<0||o.turn>3||o.length!=null&&!(Number.isFinite(o.length)&&o.length>=1&&o.length<=8)||
    o.depth!=null&&!(Number.isFinite(o.depth)&&o.depth>=.3&&o.depth<=1.5)||
    o.paint!=null&&(!Number.isInteger(o.paint)||o.paint<0||o.paint>0xffffff)||
    ['enemy','guard','bags'].some(k=>o[k]!=null&&typeof o[k]!=='boolean'))throw Error('Invalid placement data.');
 }
 // Layouts saved before drums became editable relied on the fixed station props.
 if(d.version===1&&d.map==='dry'&&d.items.length<=397){
  for(let i=0;i<3;i++)d.items.push({type:i===1?'drum':'fuel',x:-6.31+i*.73,z:-3,turn:0})
 }
 d.version=2;
 return d
}
function readLayout(params){
 if(practice&&!tutorialRange())conceptTanks=makeConceptTanks(); // To drive the range's vehicles by hand.
 if(tankTest)return (conceptTanks=ssfTest?ssfRange():makeConceptTanks()).layout();
 const map=params.get('editor')||params.get('test');
 if(!map)return null;
 if(!Object.hasOwn(mapTitles,map)||ambush!==(map==='ambush')||practice)throw Error('Unknown map template.');
 const editing=params.has('editor');
 const state={map,editing,collect:true,ticks:[],props:[],defaults:[],name:mapTitles[map]};
 if(!editing){
  const data=parseLayout(decodeURIComponent(location.hash.slice(1)));
  if(data.map!==map)throw Error('Wrong playtest map.');
  state.items=data.items;state.name=data.name
 }
 return state
}
function loadLayoutProps(){
 layout.collect=false;
 for(const {b,item} of layout.props){
  layout.defaults.push(item);
  scene.remove(...b.meshes);
  blocks.splice(blocks.indexOf(b),1);scenery.splice(scenery.indexOf(b),1)
 }
 layout.props=[];
 if(!layout.editing)for(const o of layout.items)if(propNames[o.type]&&!castNames[o.type])buildLayoutProp(o)
}
// Neutral actors are animated in playtests and never enter a combat roster.
function layoutActor({type,x,z,turn}){
 let root,tick,w=.75,d=.75,h=1.8;
 if(type==='awebo'){
  tick=ptarmigan(x,z);root=tick.root;h=.53
 }else if(type==='cow'||type==='dog'){
  const cow=type==='cow',move=cow?ranchCow(0,0,0,0x803923):yardDog(0,0);
  root=site(x,z);root.add(move.root);
  tick=cow?()=>move(clock):move;
  w=cow?1:3.45;d=cow?3.5:1.15;h=cow?1.6:1
 }else if(type==='instructor'){
  const u=spawn(soldierAsset.scene,soldierAsset.animations,x,z,false,false,true);
  units.pop();scene.remove(u.circle);u.circle.geometry.dispose();u.circle.material.dispose();
  u.actor=true;u.role='instructor';u.carbine.visible=false;instructorKit(u);
  root=u.root;tick=dt=>instructorIdle(u,dt);tick(.1)
 }else{
  const actor=type==='pilot'?courierPilot(x,z):ranchHand(x,z,0xebe4d4);
  root=actor.root;tick=()=>actor.pose(clock,false);tick()
 }
 root.position.copy(groundV(x,z));root.rotation.y=turn*Math.PI/2-(type==='instructor'?.59:0);
 if(turn%2)[w,d]=[d,w];
 if(!layout.editing)layout.ticks.push(tick);
 return {root,w,d,h}
}
// Counterbalance truck. Mast and tines point to -z, the driver sits over the battery.
function portForklift(){
 const g=new T.Group(),s=sculpt(88),yellow=0xeb9f2c,deep=0xc97f1e,lite=0xf5b445,rubber=0x1f2123,steel=0x3a3e40,chrome=0xb9beb6,V3=(x,y,z)=>new T.Vector3(x,y,z);
 // Chassis side profile, nose to tail, pulled across the width.
 const hull=(w,list,c)=>s.loft([-1,-.86,.86,1].map((k,i)=>list.map(([z,y])=>V3(k*w,y+(i%3?0:y>.8?-.05:.03),z+(i%3?0:z>1?-.05:0)))),c);
 hull(.6,[[-.42,.3],[-.5,.62],[-.42,.8],[.12,.82],[.3,1],[1.02,1.02],[1.02,.34]],yellow);
 // Cast counterweight with a tow pin, vents and a rounded stern.
 hull(.64,[[.98,.3],[.98,1.04],[1.5,1.12],[1.72,1.04],[1.84,.84],[1.84,.5],[1.68,.32]],(i,j)=>i===2?lite:deep);
 for(let i=0;i<5;i++)s.box(0,.62+i*.07,1.845,.74,.035,.03,0x2b2a27);s.rod(0,1.13,1.5,.09,.16,steel);s.box(0,.44,1.84,.24,.14,.06,steel);
 s.box(0,1.06,.68,.98,.1,.66,deep);s.box(0,.63,.3,1.24,.05,1.3,steel);
 // Steps, floor mat and dash.
 for(const f of [-1,1]){s.box(f*.66,.42,.16,.14,.05,.5,steel);for(let i=0;i<4;i++)s.box(f*.66,.447,.0+i*.11,.13,.01,.04,0x6b7072);s.box(f*.63,.62,-.36,.05,.5,.24,yellow)}
 s.box(0,.845,-.14,1,.03,.52,0x26282a);s.loft([[V3(-.5,.8,-.46),V3(-.5,1.26,-.5),V3(-.5,1.32,-.36),V3(-.5,.8,-.26)],[V3(.5,.8,-.46),V3(.5,1.26,-.5),V3(.5,1.32,-.36),V3(.5,.8,-.26)]],0x33373a);
 s.box(.2,1.31,-.41,.3,.02,.14,0x9fc4b0,.4);for(let i=0;i<4;i++){s.bar([.24+i*.07,1.28,-.38],[.24+i*.07,1.46,-.3],.018,chrome);s.geo(sceneryBall,.24+i*.07,1.47,-.295,.026,.026,.026,i%2?0xb5352a:0x1b1c1d)}
 // Wheel, column and pedals.
 s.bar([-.12,.86,-.4],[-.12,1.36,-.16],.055,steel);for(let i=0;i<14;i++){const p=k=>{const a=k*Math.PI/7;return [-.12+.19*Math.sin(a),1.37+.08*Math.cos(a),-.15+.17*Math.cos(a)]};s.bar(p(i),p(i+1),.032,0x17181a);if(i%5===0)s.bar([-.12,1.36,-.16],p(i),.024,steel)}s.geo(sceneryBall,.05,1.42,-.1,.03,.035,.03,0x17181a);
 for(const x of [-.26,-.02,.12])s.box(x,.9,-.3,.09,.02,.13,steel,.6);
 // Sprung seat with bolsters, headrest and an orange belt.
 s.box(0,1.16,.56,.5,.12,.5,0x2a2c2f);s.box(0,1.24,.54,.46,.07,.46,0x3a3d41);for(const f of [-1,1]){s.box(f*.23,1.26,.54,.07,.12,.44,0x2a2c2f);s.box(f*.22,1.52,.8,.07,.5,.14,0x2a2c2f,-.16)}s.box(0,1.53,.81,.42,.56,.1,0x3a3d41,-.16);s.box(0,1.87,.86,.26,.14,.08,0x2a2c2f,-.16);
 s.bar([-.24,1.28,.7],[.2,1.3,.42],.035,0xff7a25);
 // Overhead guard of bent tubes, slats and a beacon.
 for(const f of [-1,1]){
  s.bar([f*.52,.8,-.44],[f*.5,2.1,-.2],.075,steel);s.bar([f*.5,2.1,-.2],[f*.48,2.22,-.08],.075,steel);s.bar([f*.48,2.22,-.08],[f*.48,2.24,1.06],.075,steel);s.bar([f*.48,2.24,1.06],[f*.5,2.1,1.18],.075,steel);s.bar([f*.5,2.1,1.18],[f*.52,1.04,1.3],.075,steel);
  s.geo(sceneryBall,f*.43,2.08,-.24,.085,.085,.05,0xfff0bd);s.rod(f*.43,2.08,-.2,.17,.06,steel,Math.PI/2);s.box(f*.5,1.0,1.82,.11,.13,.05,0xb83419);s.box(f*.5,.87,1.83,.11,.06,.04,0xf1a63a);
  s.bar([f*.52,1.98,-.22],[f*.72,1.98,-.28],.02,steel);s.box(f*.74,1.98,-.28,.02,.16,.12,0x23282a)
 }
 for(let i=0;i<7;i++)s.box(0,2.24,-.04+i*.18,.94,.035,.05,steel);
 s.rod(.3,2.3,.98,.14,.05,0x26282a);s.turned(.3,.98,[[2.32,.06],[2.42,.06],[2.45,.001]],0xff6713,10);
 // Propane bottle strapped across the counterweight.
 s.bar([-.34,1.3,1.42],[.34,1.3,1.42],.33,0xd9d4c4);for(const f of [-1,1]){s.bar([f*.34,1.3,1.42],[f*.4,1.3,1.42],.24,0xb9b3a2);s.bar([f*.18,1.3,1.42],[f*.22,1.3,1.42],.35,steel);s.box(f*.2,1.15,1.42,.06,.1,.24,steel)}s.rod(.44,1.3,1.42,.08,.06,0xb08a3c,0,0,Math.PI/2);
 // Tyres with tread blocks, dished rims and hub bolts.
 const wheel=(x,z,r,w)=>{const f=Math.sign(x);s.rod(x,r,z,r*2,w,rubber,0,0,Math.PI/2);for(let i=0;i<18;i++){const a=i*Math.PI/9;s.box(x+(i%2?.04:-.04),r+r*.985*Math.cos(a),z+r*.985*Math.sin(a),w*.62,.045,.075,0x2a2c2f,a)}
  s.rod(x+f*.02,r,z,r*1.26,w,deep,0,0,Math.PI/2);s.rod(x+f*.05,r,z,r*.8,w*.92,0x8d6420,0,0,Math.PI/2);s.rod(x+f*.07,r,z,r*.4,w,steel,0,0,Math.PI/2);for(let i=0;i<6;i++)s.rod(x+f*(w/2+.045),r+r*.42*Math.cos(i*1.047),z+r*.42*Math.sin(i*1.047),.05,.04,chrome,0,0,Math.PI/2)};
 for(const f of [-1,1]){wheel(f*.62,-.3,.37,.27);wheel(f*.56,1.36,.29,.22);
  for(let i=0;i<5;i++){const a=-1.25+i*.62,q=k=>[.44*Math.sin(k),.4+.43*Math.cos(k)];const [u,v]=q(a),[u2,v2]=q(a+.62);s.bar([f*.62,v,-.3+u],[f*.62,v2,-.3+u2],.05,yellow)}
 }
 // Two-stage mast: channels, inner rails, lift ram, chains and hoses.
 for(const f of [-1,1]){
  s.box(f*.42,1.3,-.72,.09,2.34,.15,steel);s.box(f*.375,1.3,-.72,.03,2.3,.09,0x565c5e);s.box(f*.32,1.5,-.76,.07,2.5,.1,0x4a4f51);
  s.bar([f*.18,.4,-.66],[f*.18,1.6,-.66],.085,steel);s.bar([f*.18,1.6,-.66],[f*.18,2.6,-.66],.055,chrome);
  s.rod(f*.18,2.62,-.72,.16,.05,0x26282a,0,0,Math.PI/2);s.box(f*.18,1.75,-.8,.035,1.7,.02,0x26282a);
  s.bar([f*.44,.62,-.6],[f*.5,.72,-.34],.07,chrome);s.bar([f*.26,.9,-.62],[f*.26,2.5,-.64],.022,0x141516)
 }
 for(const [y,w] of [[.3,.92],[1.05,.86],[2.44,.92],[2.74,.72]])s.box(0,y,-.71,w,.12,.09,steel);
 // Carriage, load backrest and tapered forks.
 for(const y of [.42,.86])s.box(0,y,-.87,1.04,.11,.07,0x2f3335);for(let i=0;i<6;i++)s.box(-.46+i*.184,1.3,-.88,.03,.84,.04,steel);for(const y of [.94,1.72])s.box(0,y,-.88,.98,.05,.05,steel);
 for(const f of [-1,1]){s.box(f*.3,.62,-.93,.13,.62,.05,0x4a4f51);s.loft([V3(0,0,0)].flatMap(()=>[[-.93,.33,.05],[-1.6,.33,.04],[-2.02,.33,.012]].map(([z,y,h])=>[V3(f*.3-.065,y-h/2,z),V3(f*.3-.065,y+h/2,z),V3(f*.3+.065,y+h/2,z),V3(f*.3+.065,y-h/2,z)])),0x565c5e)}
 // Pallet with stringers and four strapped cartons.
 const p=.36;for(const x of [-.56,0,.56])s.box(x,p+.07,-1.5,.09,.11,1.1,0x7d5631);for(let i=0;i<7;i++){s.box(0,p+.145,-1.98+i*.16,1.24,.026,.12,i%2?0xc39a60:0xb98d54);if(i%3===0)s.box(0,p+.005,-1.98+i*.16,1.24,.026,.12,0xa67d49)}
 for(const x of [-.3,.3])for(const z of [-1.24,-1.76])for(const y of [0,1]){if(y&&x>0&&z<-1.5)continue;const c=(x>0)===(y>0)?0xb98550:0xc79560,q=p+.42+y*.5;s.box(x,q,z,.57,.49,.5,c);s.box(x,q+.247,z,.07,.006,.51,0xe0c493);s.box(x,q,z-.252,.07,.49,.006,0xd8ba86);s.box(x+Math.sign(x)*.287,q+.06,z+.06,.006,.14,.2,ivory)}
 for(const z of [-1.24,-1.76]){s.box(0,p+.42,z,1.165,.5,.025,0x2b2d2e)}
 const m=s.mesh(g);m.name='Forklift';return g
}
function buildLayoutProp(o){
 const {x,z,type,turn}=o,yaw=turn*Math.PI/2;
 if(type==='fuel'||type==='drum')return oilDrum(x,z,type==='fuel',turn);
 if(['ice','sand','wreck','sedan','suv','pickup','van'].includes(type)){
  const l=o.length??(type==='ice'?2.6:type==='suv'?4.96:4.5),d=o.depth??.58;
  const b=roadside(x,z,turn%2?d:l,turn%2?l:d,type==='sand'?.94:1.86,type,o.paint);
  if(!b.row)b.meshes[0].rotation.y=yaw;return b
 }
 if(type==='pear'||type==='pearPatch'||type==='stalk'||type==='smallStalk'){
  const pear=type==='pear'||type==='pearPatch';
  return plantAt(pear?'pear':'stalk',x,z,({pear:1,pearPatch:1.58,stalk:3.46,smallStalk:1.92})[type],yaw)
 }
 if(type==='wall'||type==='lowWall')return wall(x,z,turn%2?.52:4,turn%2?4:.52,type==='wall'?1.86:.94);
 if(type==='cache'){
  if(layout.editing){const m=fieldCache(x,z,'',true);m.rotation.y=yaw;return {meshes:[m],w:turn%2?.76:1.14,d:turn%2?1.14:.76,h:.61}}
  layout.ticks.push(fieldCache(x,z,'Field supplies',false,yaw));return
 }
 if(['cabin','barn','barracks','fence','container','stack'].includes(type)){
  const root=type==='fence'?picket(x,z,4,false,true):type==='barracks'?baseMission().barracks(x,z):
   type==='container'||type==='stack'?harborMission().container(x,z,0x944b30,type==='stack'?2:1):
   type==='barn'?cabin(x,z,7,5,0x9e4731,'',0x4a4c48):cabin(x,z,5,4,0xb99a71);
  root.position.copy(groundV(x,z));root.rotation.y=yaw;
  const b=blocks.at(-1);if(turn%2)[b.w,b.d]=[b.d,b.w];
  b.meshes=[root];return b
 }
 if(type==='cactus')return hollowSaguaro(x,z,yaw,Math.floor(Math.abs(x+z))%4);
 if(type==='den'||type==='snake'){
  const b=rockDen(x,z,1);b.pen=type==='snake';b.den=yaw;if(turn%2)[b.w,b.d]=[b.d,b.w];b.meshes[0].rotation.y=yaw;
  if(b.pen&&!layout.editing){const s=makeRattler();s.home=b;s.next=1;penSnakes.push(s)}
  return b
 }
 const g=new T.Group();scene.add(g);g.position.copy(groundV(x,z));g.rotation.y=yaw;
 const add=(a,b,c,w,d,h,color,geo=box)=>prop(a,b,c,w,d,h,color,geo,g);
 let w=1,h=1,kind='fixture';
 if(type==='grass'){
  for(let j=0;j<17;j++)add(.18*Math.sin(j*2.4),.18*Math.cos(j*2.4),.13,.066,.06,.33+.14*Math.cos(j),j%2?0xbf9637:0xdcba5e,leaf).rotation.set(Math.cos(j*2.4),0,-Math.sin(j*2.4));
  batchParts(g);return destructible({x,z,w:.68,d:.68,h:.31},'brush',[g])
 }
 if(type==='mill'){
  const wheel=millWheel(g);w=1.65;h=5.2;
  if(!layout.editing)layout.ticks.push(dt=>wheel.rotation.z+=dt*.46)
 }else if(type==='mast'){
  radioMast(g);
  w=1.55;h=6.9
 }else if(Object.hasOwn(propGroups.Vehicles,type)){
  let d,model;
  if(type==='forklift'){model=portForklift();w=1.54;d=3.86;h=2.48}
  if(type==='truck'){model=cargoTruck(true);w=2.65;d=7;h=2.6}
  if(type==='bus'){model=ranchMission().makeBus(true);w=2.69;d=7.5;h=3.1}
  if(type==='plane'){model=airfieldMission().transport(true);w=14.55;d=11;h=4.63}
  if(type==='artillery'){model=harborMission().battery(1,true);w=6.9;d=6.4;h=3.1}
  if(type==='cutter'){model=harborMission().cutter(0,0);w=3.62;d=14;h=4}
  if(type==='engine'||type==='boxcar'){
   model=railMission().railcar(0,type==='engine');w=type==='engine'?12.5:8.3;d=3.1;h=4;
   for(const side of [-1,1])add(0,side*.85,.128,w,.104,.11,0x817e74);
   for(let i=-w/2+.38;i<w/2;i+=.75)add(i,0,.053,.22,3.08,.106,iron)
  }
  if(type!=='truck')model.position.set(0,0,0);
  g.add(model);batchParts(g);if(turn%2)[w,d]=[d,w];
  const b=destructible({x,z,w,d,h},'wreck',[g]);blocks.push(b);return b
 }else if(type==='tree'){
  kind='tree';w=.86;h=3.6;
  const spot=Math.abs(Math.round(x*3+z)),kinds=operation?.tree||['pine'],form=kinds[spot%7%kinds.length];
  // Pines run from young growth to old giants. Everything else varies a little.
  const [tall,wide]={pine:[7.6,8.4],oak:[5.6,5.6],mesquite:[3.7,3.9],palm:[6.4,6.4]}[form],size=form==='pine'?.8+(spot*7%11)*.06:.9+spot%5*.06;
  const m=new T.Mesh(plantShape(form,spot%3),plantPaint());m.scale.set(wide*size,tall*size,wide*size);m.rotation.y=x*7+z;m.castShadow=m.receiveShadow=true;g.add(m);g.userData.form=form
 }else if(type==='rock'){
  w=1.83;h=1.24;kind='stone';
  const s=sculpt(x*3+z*7),tone=operation?.stone||0xa8693f;
  stone(s,-.1,.42,-.06,2,1.75,1.8,tone);stone(s,.62,.24,.52,1,.9,.95,tone);stone(s,-.8,.13,.7,.5,.4,.5,tone);s.mesh(g)
 }else if(type==='pump'){
  w=.8;h=1.6;
  gasPump(g)
 }else{
  w=1.54;h=.98;kind='crate';
  for(const a of [-.38,.38])for(const b of [-.38,.38]){
   add(a,b,.455,.705,.705,.89,0x513121);
   for(let i=0;i<5;i++){
    const offset=(i-2)*.145,c=[0xa27144,0x946139,0xb48150][i%3];
    add(a+offset,b,.92,.14,.72,.062,c);
    for(const s of [-1,1]){
     add(a,b+s*.357,.12+i*.17,.72,.026,.161,c);
     add(a+s*.357,b,.12+i*.17,.026,.72,.161,c)
    }
   }
   for(const s of [-1,1]){
    add(a+s*.232,b,.49,.05,.751,.956,iron);
    add(a,b+s*.371,.47,.058,.023,1.03,0xc6935e).rotation.z=.67;
    add(a+.091,b+s*.375,.69,.174,.016,.085,0xead7ac)
   }
  }
 }
 batchParts(g);
 const b=destructible({x,z,w,d:w,h,fuel:type==='pump',tree:type==='tree'},kind,[g]);blocks.push(b);return b
}
function layoutSoldier(o,preview=false){
 const {x,z,enemy=false,type}=o,yaw=o.turn*Math.PI/2;
 const u=type==='carrier'?spawnCarrier(x,z):type==='heli'?spawnHeli(x,z):type==='tank'||type==='siege'?behemoth(x,z,enemy,type==='siege'):recruit(type,x,z,enemy,preview);
 u.p.copy(groundV(x,z));u.root.rotation.y=yaw-(u.tank?0:.59);
 if(o.type==='gunner')u.watch=!!(o.bags||o.guard);
 u.post=!!o.guard;u.defender=ambush&&enemy;
 if(!u.tank){
  u.max=u.hp=infantryHP(type);
  if(o.bags&&type==='gunner'&&!preview)emplace(u,yaw,true)
 }
 return u
}
function deployLayout(){
 if(layout.editing)return;
 for(const o of layout.items)if(kitNames[o.type])layoutSoldier(o);else if(castNames[o.type])layoutActor(o)
}
function editorURL(map,test){
 const params=new URLSearchParams(options);
 params.delete('editor');params.delete('test');params.delete('battle');
 params.set('mission',map);params.set('seed','43');params.set(test?'test':'editor',map);
 return 'mission.html?'+params
}

// Preview models share the game's builders. Remove temporary registrations
// immediately so editing never modifies the fixed collision grid or cast.
function editorModel(o){
 const counts=[units,blocks,scenery,slots,ridge.works].map(a=>[a,a.length]);
 try{
  if(castNames[o.type])return layoutActor(o);
  if(propNames[o.type]){
   const b=buildLayoutProp(o);
   return {root:b.meshes[0],w:b.w,d:b.d,h:b.h}
  }
  const u=layoutSoldier(o,true);
  scene.remove(u.circle);u.circle.geometry.dispose();u.circle.material.dispose();
  if(!u.tank)pose(u,null,false,0);
  if(o.type==='gunner'&&o.bags){
   emplace(u,o.turn*Math.PI/2,true);u.root.attach(u.bags)
  }
  const size=u.tank?tk(3.3):.72;
  return {root:u.root,w:size,d:size,h:u.tank?tk(2):1.8}
 }finally{for(const [array,n] of counts)array.length=n}
}
function openEditor(){
 document.title='Orange Alarm / Level Editor';
 const names={...kitNames,...propNames};
 const palette=list=>Object.entries(list).map(([id,label])=>'<button data-tool="'+id+'">'+label+'</button>').join('');
 document.body.id='editing';
 document.body.insertAdjacentHTML('beforeend',`
 <style>
 #editing>:not(#world,#overlay,#ed){display:none!important}
 #ed{--ink:#191e1df7;--gold:#ffac50;font:13px Segoe UI,sans-serif}
 #ed header,#ed aside,#ed footer{position:fixed;background:var(--ink);box-shadow:0 3px 16px #26170f44}
 #ed header,#ed footer{inset:0 0 auto;display:flex;align-items:center;gap:7px;padding:10px 16px;flex-wrap:wrap}
 #ed header{border-bottom:2px solid #f68035}
 #ed a{color:var(--gold);font:bold 13px Segoe UI;text-decoration:none;margin-right:8px}
 #ed input[type=text],#ed select{background:#0e1211;color:#fff2dd;border:1px solid #655e50;padding:7px;border-radius:3px;min-width:0}
 #ed input[type=text]{flex:1;width:145px}
 #ed button{padding:8px 10px;font-size:12px}
 #ed button:disabled{opacity:.4;cursor:default}
 #ed button.active,#ed #runLevel{background:var(--gold);color:#27190e}
 #ed aside{top:68px;left:14px;max-height:calc(100vh - 124px);overflow:auto;scrollbar-width:thin;scrollbar-color:#786749 #242920;width:242px;padding:14px;border-radius:5px}
 #ed small{display:block;margin:13px 0 7px}
 #ed section{display:grid;grid-template-columns:1fr 1fr;gap:5px}
 #ed details{border-top:1px solid #514b40;margin-top:6px}
 #ed summary{cursor:pointer;font-weight:600;padding:7px 0;color:#ffbd71}
 #ed section button{padding:6px 3px}
 @media(max-height:780px){#ed aside{padding:9px}#ed small{margin:6px 0 4px}#ed section button{padding:4px 2px}#ed label{margin:4px 0}}
 #ed label{display:block;margin:7px 0;cursor:pointer}
 #ed input{accent-color:#ff9923}
 #ed footer{inset:auto 0 0;color:#d1c8b3;font-size:12px}
 #ed output{color:#ffce78;margin-right:auto;font-weight:bold}
 #ed #info{border-top:1px solid #635c4a;margin-top:14px;line-height:1.65}
 #ed #side{display:flex;gap:12px}
 #ed #side label{font-weight:bold}
 #ed #side label:first-child{color:#ff8767}#ed #side label:last-child{color:#74c9ff}
 #ed #saveNote{color:#cdc6b6;font-size:12px}
 </style>
 <div id="ed"><header><a href="index.html">‹ MENU</a><select id="template" aria-label="Map template"></select>
 <input type="text" id="mapName" maxlength="64" aria-label="Layout name"><span id="saveNote"></span>
 <button id="undoEd">Undo</button><button id="redoEd">Redo</button>
 <button id="resetEd">Reset</button><input type="file" accept=".json" id="fileEd" hidden>
 <button id="importEd">Import</button><button id="exportEd">Export JSON</button><button id="runLevel">▶ Playtest</button></header>
 <aside><section><button data-tool="">↖ Select / drag</button><button id="homeEd">Center map</button></section>
 <details open><summary>Units</summary><div id="side"><label><input name="teamEd" type="radio" id="redEd"> Texans</label><label><input name="teamEd" type="radio" id="blueEd" checked> SSF</label></div>
 <section>${palette(kitNames)}</section></details>${Object.entries(propGroups).map(([title,items],i)=>`<details name="palette" ${i===0?"open":""}><summary>${title}</summary><section>${palette(items)}</section></details>`).join("")}
 <div id="info"></div><label><input id="snapEd" type="checkbox" checked> Snap to 0.5 m</label>
 <label><input id="gridEd" type="checkbox"> Show grid</label></aside>
 <footer><output id="noteEd"></output>WASD / Right drag · Pan &nbsp; Q E · Camera &nbsp; Wheel · Zoom &nbsp; R · Rotate &nbsp; Esc · Select</footer></div>`);
 const key=layoutKey(layout.map),initial=JSON.stringify({version:2,map:layout.map,name:layout.name,items:layout.defaults});
 let doc=parseLayout(initial),selected=-1,brush=null,gesture=null,dirty=true;
 const undo=[],redo=[],models=new Map(),pressed=new Set();
 const status=t=>$('noteEd').textContent=t;
 const message=()=>status(doc.items.length+' editable objects · '+(battle?'Place Texans and SSF units to play':'Terrain, story actors and objectives are fixed'));
 try{const local=localStorage.getItem(key);if(local&&parseLayout(local).map===layout.map)doc=parseLayout(local)}catch{status('Local draft unavailable. Export to save.')}
 function save(){
  try{localStorage.setItem(key,JSON.stringify(doc));$('saveNote').textContent='Saved locally'}
  catch{$('saveNote').textContent='Export to save'}
 }
 function commit(before){
  if(before===JSON.stringify(doc))return;
  undo.push(before);if(undo.length>80)undo.shift();redo.length=0;save();sync()
 }
 // The wash gives Dry Creekbed a wider west side than a blank skirmish.
 const land=creek&&layout?.map!=='blank'?creekArea:[-22,22,creek?-70:-22,22];
 function change(fn){const before=JSON.stringify(doc);fn();commit(before)}
 function historyStep(a,b){
  if(!a.length)return;
  b.push(JSON.stringify(doc));doc=parseLayout(a.pop());selected=-1;brush=gesture=null;save();sync()
 }
 function home(){
  angle=goalAngle=0;zoom=ambush?58:battle?34:27;
  focus.copy(groundV(0,ambush?-54:creek?-12:0));dirty=true
 }
 function build(o){
  const signature=[o.type,o.turn,o.enemy,o.bags,o.length,o.depth,o.paint,o.type==='cactus'?Math.floor(Math.abs(o.x+o.z))%4:['stalk','smallStalk','pear','pearPatch'].includes(o.type)?plantVariant(o.x,o.z):''].join('/');
  let m=models.get(o);
  if(!m||m.signature!==signature){
   if(m)scene.remove(m.root);
   m=editorModel(o);m.signature=signature;models.set(o,m)
  }
  m.root.position.copy(groundV(o.x,o.z));return m
 }
 function blocked(o){
  const {w,d}=build(o);
  const overlaps=b=>Math.abs(o.x-b.x)<(w+b.w)/2&&Math.abs(o.z-b.z)<(d+b.d)/2;
  if(ambush?!insideMap(o.x,o.z,Math.max(w,d)/2):o.x-w/2<land[0]||o.x+w/2>land[1]||o.z-d/2<land[2]||o.z+d/2>land[3])return true;
  if(blocks.some(b=>!b.destroyed&&overlaps(b))||units.some(u=>u.hp>0&&overlaps({...u.p,w:u.tank?tk(3.3):.72,d:u.tank?tk(3.3):.72})))return true;
  return doc.items.some(v=>v!==o&&overlaps({...v,w:build(v).w,d:build(v).d}))
 }
 function tool(o){
  selected=-1;brush=o;gesture=null;sync()
 }
 function rotate(){
  const o=brush||doc.items[selected];if(!o)return;
  change(()=>{const old=o.turn;o.turn=(old+1)%4;if(!brush&&blocked(o)){o.turn=old;build(o);status('Rotation blocked. Move to open ground.')}dirty=true});sync()
 }
 function remove(){if(selected>=0)change(()=>{doc.items.splice(selected,1);selected=-1})}
 function copy(){if(selected>=0)tool({...doc.items[selected]})}
 function sync(){
  dirty=true;
  for(const [o,m] of models)if(o!==brush&&!doc.items.includes(o)){scene.remove(m.root);models.delete(o)}
  for(const o of doc.items)build(o);
  $('mapName').value=doc.name;$('undoEd').disabled=!undo.length;$('redoEd').disabled=!redo.length;
  for(const b of document.querySelectorAll('[data-tool]'))b.classList.toggle('active',b.dataset.tool===(brush?.type||''));
  const o=brush||doc.items[selected];
  message();
  if(!o){$('info').innerHTML='<small>INSPECTOR</small>Pick a model to edit it, or choose a tool and click to place copies.';return}
  if(kitNames[o.type])$(o.enemy?'blueEd':'redEd').checked=true;
  $('info').innerHTML='<small>'+(brush?'PLACING':'SELECTED')+'</small><b>'+names[o.type]+'</b> · '+['South','East','North','West'][o.turn]+
   '<div id="coordsEd"></div><section><button id="rotateEd">Rotate R</button>'+(brush?'<button id="doneEd">Done</button>':'<button id="copyEd">Copy ⇧D</button><button id="deleteEd">Delete</button>')+'</section>'+
   (o.enemy?'<label><input type="checkbox" id="guardEd"> Hold post</label>':'')+
   (o.type==='gunner'?'<label><input type="checkbox" id="bagsEd"> Deploy sandbags</label>':'');
  $('rotateEd').onclick=rotate;
  if(brush){$('doneEd').onclick=()=>tool(null);status('Click to place · Esc to finish')}
  else{$('copyEd').onclick=copy;$('deleteEd').onclick=remove}
  if(['bus','truck','barracks','plane','cutter','engine','boxcar','artillery','mast'].includes(o.type))status('Scenery only · No mission triggers');
  if(o.type==='snake')status('Snake den · Leave 3 m clear in front · R turns the opening');
  for(const k of ['guard','bags'])if($(k+'Ed')){
   const el=$(k+'Ed');el.checked=!!o[k];el.onchange=()=>{change(()=>o[k]=el.checked);sync()}
  }
 }
 for(const [id,label] of Object.entries(mapTitles))$('template').add(new Option(label,id));
 $('template').value=layout.map;
 $('template').onchange=e=>location.assign(editorURL(e.target.value,false));
 $('mapName').onchange=e=>change(()=>doc.name=e.target.value.trim()||layout.name);
 $('undoEd').onclick=()=>historyStep(undo,redo);$('redoEd').onclick=()=>historyStep(redo,undo);
 $('resetEd').onclick=()=>{if(confirm('Restore the original placements?'))change(()=>{doc=parseLayout(initial);tool(null)})};
 $('homeEd').onclick=home;$('gridEd').onchange=()=>dirty=true;
 for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>{
  const type=b.dataset.tool,enemy=$('blueEd').checked;
  tool(type?{type,x:focus.x,z:focus.z,turn:kitNames[type]&&!enemy?2:0,...(kitNames[type]?{enemy}:{})}:null)
 };
 $('blueEd').onchange=$('redEd').onchange=()=>{
  const o=brush||doc.items[selected];if(!o||!kitNames[o.type])return;
  change(()=>{o.enemy=$('blueEd').checked;o.guard=false});sync()
 };
 $('importEd').onclick=()=>$('fileEd').click();
 $('fileEd').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;e.target.value='';
  try{
   const next=parseLayout(await file.text());
   if(next.map!==layout.map)throw Error('Switch to '+mapTitles[next.map]+' before importing.');
   change(()=>{doc=next;tool(null)})
  }catch(err){status(err.message)}
 };
 $('exportEd').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}));
  a.download=(doc.name.replace(/[^a-z0-9_-]+/gi,'-')||layout.map)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 };
 $('runLevel').onclick=()=>{
  if(battle&&[true,false].some(side=>!doc.items.some(o=>kitNames[o.type]&&!!o.enemy===side)))return status('Add at least one unit on each side.');
  const bad=doc.items.find(o=>kitNames[o.type]&&(
   hit(o.x,o.z,.29)||doc.items.some(other=>{
    if(!propNames[other.type])return false;
    const {w,d}=models.get(other);
    return Math.abs(o.x-other.x)<w/2+.29&&Math.abs(o.z-other.z)<d/2+.29
   })));
  if(bad){focus.copy(groundV(bad.x,bad.z));selected=doc.items.indexOf(bad);brush=null;sync();return status('Move this unit out of solid cover.')}
  window.open(editorURL(layout.map,true)+'#'+encodeURIComponent(JSON.stringify(doc)),'_blank','noopener')
 };

 function pick(e){
  const picker=new T.Raycaster();
  picker.setFromCamera({x:e.clientX/width*2-1,y:1-e.clientY/height*2},cam);
  const roots=doc.items.map(o=>models.get(o).root);
  let obj=picker.intersectObjects(roots,true)[0]?.object;
  while(obj&&!roots.includes(obj))obj=obj.parent;
  return roots.indexOf(obj)
 }
 function moveTo(o,p){
  const step=$('snapEd').checked?2:100;
  for(const k of ['x','z'])o[k]=Math.round(p[k]*step)/step;dirty=true
 }
 canvas.onpointerdown=e=>{
  const p=point(e.clientX,e.clientY);if(!p)return;
  canvas.setPointerCapture(e.pointerId);
  if(e.button!==0){gesture={pan:p};return}
  if(brush){
   moveTo(brush,p);
   if(doc.items.length>=400)return status('400 object limit');
   if(blocked(brush))return status('Blocked placement · Choose open ground');
   change(()=>doc.items.push({...brush}));return
  }
  selected=pick(e);sync();
  const o=doc.items[selected];
  if(o)gesture={before:JSON.stringify(doc),o,offset:groundV(o.x,o.z).sub(p),start:{x:o.x,z:o.z}}
 };
 window.onpointermove=null;window.onpointerup=null;
 canvas.onpointermove=e=>{
  const p=point(e.clientX,e.clientY);if(!p)return;
  if(gesture?.pan){focus.add(gesture.pan.clone().sub(p));dirty=true;camera()}
  else if(gesture?.o)moveTo(gesture.o,p.add(gesture.offset));
  else if(brush)moveTo(brush,p)
 };
 canvas.onpointerup=canvas.onpointercancel=e=>{
  const g=gesture;gesture=null;
  if(!g?.o)return;
  if(blocked(g.o)||e.type==='pointercancel'){Object.assign(g.o,g.start);sync();status('Placement blocked · Position restored')}
  else commit(g.before)
 };
 canvas.onpointerleave=()=>{if(brush&&models.has(brush))models.get(brush).root.visible=false;dirty=true};
 canvas.onpointerenter=()=>{if(brush)build(brush).root.visible=true;dirty=true};
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),5,ambush?155:86);dirty=true};
 window.onkeydown=e=>{
  if(e.target.matches('input[type=text],select'))return;
  const k=e.key.toLowerCase();
  if(e.ctrlKey||e.metaKey){
   if(['s','z','y'].includes(k)){e.preventDefault();$(k==='s'?'exportEd':k==='y'||e.shiftKey?'redoEd':'undoEd').click()}
   return
  }
  if(k==='escape'){
   if(gesture?.o)Object.assign(gesture.o,gesture.start);
   tool(null)
  }else if(k==='r')rotate();
  else if(k==='delete')remove();
  else if(k==='d'&&e.shiftKey)copy();
  else if(k==='q'||k==='e'){angle+=Math.PI/4*(k==='q'?-1:1);dirty=true}
  else pressed.add(k)
 };
 window.onkeyup=e=>pressed.delete(e.key.toLowerCase());window.onblur=()=>pressed.clear();
 window.addEventListener('resize',()=>dirty=true);
 function line(points,color,size=1){
  ctx.beginPath();for(const p of points)ctx.lineTo(...at(p,.06));ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke()
 }
 function draw(){
  camera();
  const active=brush||doc.items[selected];
  const invalid=active&&blocked(active);
  if(active)$('coordsEd').textContent='X '+active.x.toFixed(2)+'   /   Z '+active.z.toFixed(2);
  renderer.render(scene,cam);ctx.clearRect(0,0,width,height);
  if($('gridEd').checked){
   const n=Math.ceil(zoom*Math.max(width/height,1)),s=zoom>46?5:1;
   const x=Math.round(focus.x/s)*s,z=Math.round(focus.z/s)*s;
   for(let i=-Math.floor(n/s)*s;i<=n;i+=s)for(const flip of [true,false]){
    const pts=[];for(let j=-n;j<=n;j+=ambush?s:n)pts.push(groundV(x+(flip?i:j),z+(flip?j:i)));
    line(pts,'#fff7cd40')
   }
  }
  if(!ambush)line([V(land[0],land[2]),V(land[1],land[2]),V(land[1],land[3]),V(land[0],land[3]),V(land[0],land[2])],'#ffe6a6',2);
  for(const o of [...doc.items,...(brush?[brush]:[])]){
   const m=models.get(o),p=m.root.position;
   if(!m.root.visible)continue;
   if(kitNames[o.type]){
    const [x,y]=at(p,m.h+.24);
    ctx.fillStyle=o.enemy?'#48bcff':'#ff4b31';ctx.strokeStyle='#201e19';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();ctx.stroke()
   }
   if(o.type==='snake'){ctx.fillStyle='#182420';ctx.font='bold 12px Segoe UI';ctx.textAlign='center';ctx.fillText('SNAKE',...at(p,1.15))}
   if(o===active){
    const c=invalid?'#e52721':'#fff6a1';
    line([[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>groundV(p.x+i*m.w/2,p.z+j*m.d/2)),c,3);
    line([p,p.clone().add(V(0,Math.max(m.w,m.d)/2+.6).applyAxisAngle(Y,o.turn*Math.PI/2))],c,2)
   }
  }
 }
 let last=performance.now();
 function renderEditor(now){
  const dt=Math.min(.06,(now-last)/1000);last=now;
  const x=pressed.has('d')-pressed.has('a'),z=pressed.has('s')-pressed.has('w');
  if(x||z){
   focus.addScaledVector(V(x,z).applyAxisAngle(Y,angle),zoom*dt*.72);
   if(!ambush){focus.x=clamp(focus.x,land[0],land[1]);focus.z=clamp(focus.z,land[2],land[3])}
   dirty=true
  }
  if(dirty){draw();dirty=false}
  requestAnimationFrame(renderEditor)
 }
 for(const u of units)if(u.hp>0){u.root.visible=true;u.circle.visible=false;if(!u.tank)pose(u,null,false,0)}
 visibility();home();sync();renderEditor(last)
}
