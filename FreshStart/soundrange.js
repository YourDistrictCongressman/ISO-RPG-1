'use strict';
// Sound range: a debug board north of the test range. Every sound in the game
// has a pad here, in rows, with a button for each thing it can play.
// To remove it, delete this file, its script tag, its entry in tools/sim.cjs and
// the lines that mention soundRange.
let soundRange=null;
function buildSoundRange(template,clips){
 if(tutorial||options.has('portrait'))return;
 const keep={seed,blocks:blocks.length,scenery:scenery.length,rails:rails.length},pads=[],loops=new Map(),later=[];
 const root=new T.Group();scene.add(root);root.name='Sound range';
 const left=-74,step=6.4,top=-27,gap=9,ticks=[];
 // Models built by shared code land in the scene. Move them under one root so
 // the whole board can be hidden while the camera is elsewhere.
 const gather=make=>{const before=scene.children.length,out=make();for(const m of scene.children.slice(before))root.add(m);return out};
 const shape=(p,draw,yaw=0)=>{const g=new T.Group(),s=sculpt(pads.length+3);g.position.copy(p);g.rotation.y=yaw;root.add(g);draw(s,g);s.mesh(g);return g};
 const steel=0x6f7674,dark=0x3a3f3e,wood=0x8a6442;
 // Every pad plays from the middle of the view, so distance never changes a level.
 const here=()=>focus.clone();
 const post=(s,color)=>{s.box(0,.08,0,.9,.16,.9,0x9b9384);s.rod(0,1.05,0,.12,1.9,dark);s.box(0,2,0,.3,.24,.3,color)};
 const hornPost=color=>(s)=>{post(s,color);for(const q of [-1,1])for(let i=0;i<5;i++)s.rod(-.28-i*.13,2.02+q*.13,q*.13,.12+i*.055,.14,i===4?color:steel,0,0,Math.PI/2)};
 const bellPost=color=>(s)=>{post(s,color);s.turned(0,0,[[1.35,.3],[1.42,.27],[1.6,.19],[1.72,.12],[1.76,.01]],0xd9a93c,14);s.geo(sceneryBall,0,1.34,0,.06,.06,.06,dark)};
 const truck=(color,type,length)=>p=>{const g=new T.Group();g.position.copy(p);g.rotation.y=Math.PI/2;root.add(g);civilianVehicle(g,type,length,color)};
 const soldier=(role,reloads=true)=>p=>{
  const u=gather(()=>kit(spawn(template,clips,p.x,p.z),role));units.pop();root.remove(u.circle);
  u.max=u.hp=100;u.root.rotation.y=-Math.PI/2-.59;u.selected=false;u.watch=u.post=false;u.actor=true;u.cd=99;
  const aim={p:groundV(p.x-14,p.z),hp:1,ground:true,aimHeight:1.3};
  ticks.push(dt=>{u.cd=99;pose(u,u.reload||role==='butler'?null:aim,false,dt);if(u.cycle)cycleShotgun(u)});
  return {u,
   fire(){
    if(u.reload)return;
    u.kick=kickDuration(u);
    const a=u.muzzle.getWorldPosition(new T.Vector3()),dir=u.muzzle.getWorldDirection(new T.Vector3());
    if(!kids){muzzleFlash(u,u.muzzle);smallArmsSmoke(u,a)}
    if(role==='engineer'&&!kids)u.cycle={start:clock};else if(role!=='bazooka')ejectCase(u,dir);
    report(kids?'rifle':{scout:'dmr',engineer:'shotgun',bazooka:'grenade',medic:'medic',gunner:'gunner'}[role]||'rifle',here())
   },
   reload(){if(u.reload)return;u.ammo=0;startReload(u);u.cd=99}}
 };
 const play=(file,level)=>()=>{if(volume&&typeof Audio!=='undefined'){const a=new Audio(file);a.volume=Math.min(1,volume*level);a.play().catch(()=>{})}};
 const loop=(key,clip,level)=>()=>{loops.has(key)?loops.delete(key):loops.set(key,{clip,level,near:()=>0})};
 const chime=(...n)=>()=>sound(...n),call=kind=>()=>report(kind,here());
 const gun=role=>[role,p=>{const s=soldier(role)(p);return [['Fire',s.fire],['Reload',s.reload]]}];
 // Each row: a title, then [name, build(p) => buttons]. A button is [label, action, loop key].
 const rows=[
  ['Guns',[
   ['Rifleman',gun('rifle')[1]],['Scout',gun('scout')[1]],['Engineer',gun('engineer')[1]],['Machine gunner',gun('gunner')[1]],['Medic',gun('medic')[1]],['Commander',gun('commander')[1]],['AT soldier',gun('bazooka')[1]],
   ['Behemoth',p=>{
    const u=gather(()=>behemoth(p.x+.6,p.z,false));units.pop();u.circle&&root.remove(u.circle);u.root.rotation.y=-Math.PI/2;ticks.push(dt=>{u.cd=99;tankPose(u,null,dt)});
    return [['Fire',()=>{for(const tip of u.guns){const a=tip.getWorldPosition(new T.Vector3()),axis=tip.getWorldDirection(new T.Vector3());if(!kids){muzzleFlash(u,tip);cannonBlast(a,axis)}tip.parent.position.z=-.44}u.spring-=1.44;report('tank',here())}]]
   }]]],
  ['Blasts and hits',[
   ['Frag grenade',p=>{gather(()=>{const m=throwable();m.position.set(p.x,.2,p.z);m.scale.setScalar(2.6);scene.add(m)});return [['Explode',()=>{explosion(p);report('blast',here())}]]}],
   ['Fuel drum',p=>{gather(()=>oilDrum(p.x,p.z,true));return [['Explode',()=>{explosion(p,true);report('blast',here())}]]}],
   ['Storage tank',p=>{shape(p,s=>storageTank(s,0,0,1.5,2.4,0xe8e2d0,{stair:0}));return [['Explode',()=>{explosion(p,true);report('inferno',here())}]]}],
   ['Water tank',p=>{shape(p,s=>storageTank(s,0,0,1.3,2.8,0x86a9b4,{stair:0}));return [['Burst',call('surge')]]}],
   ['Bullet on cover',p=>{shape(p,s=>{for(let i=0;i<3;i++)for(let j=0;j<4-i;j++)s.geo(sceneryBall,0,.14+i*.24,(j-(3-i)/2)*.62,.24,.15,.33,i%2?0xb99a6a:0xa98a5c)});return [['Hit',()=>{sparks(p.clone().add(new T.Vector3(-.3,.6,0)),3,0xffc76b);report('impact',here())}]]}],
   ['Bullet on soldier',p=>{shape(p,s=>{s.rod(0,.7,0,.1,1.4,wood);s.box(0,1.05,0,.24,.75,.6,0x6b6f48);s.geo(sceneryBall,0,1.62,0,.17,.2,.17,0xb98663)});return [['Hit',()=>{sparks(p.clone().add(new T.Vector3(-.2,1.1,0)),6,0xff9826);report('splat',here())}]]}],
   ['Rifle butt punch',p=>{shape(p,s=>{s.rod(0,1.2,0,.09,2.4,wood);s.bar([0,2.4,0],[-.7,2.4,0],.09,wood);s.bar([-.7,2.4,0],[-.7,1.9,0],.03,dark);s.rod(-.7,1.3,0,.5,1.2,0x9a3b2c)});return [['Punch',call('punch')]]}]]],
  ['People and animals',[
   ['Rattlesnake',p=>{
    const s=gather(()=>makeRattler()),a={x:p.x-3,z:p.z},b={x:p.x+2.72,z:p.z,w:2,d:1,h:1,pen:true};
    s.next=0;s.track={a,b,length:5.72,path:t=>[a.x+t,a.z]};s.restFor=Infinity;s.arrival=0;s.home=b;s.group.visible=true;s.start=clock-5;s.target={snake:s,hp:1,p:p.clone(),aimHeight:.1};
    ticks.push(()=>rangeWildlife(null,s));return [['Close',call('rattle')],['5 m',()=>report('rattle',here(),'',.5)],['12 m',()=>report('rattle',here(),'',.15)]]
   }],
   ['Awebo',p=>{const bird=gather(()=>ptarmigan(p.x,p.z));ticks.push(dt=>bird(dt,[]));return aweboCalls.map((f,i)=>[String(i+1),play(f,i?.29:.135)])}],
   ['Mr. Bell',p=>{soldier('butler')(p);return [['Greeting',play(bellGreeting,.13)],['Tangerine',play(bellTangerine,1)]]}],
   ['Cigar lighter',p=>{shape(p,s=>{post(s,0x7a4b2c);s.box(0,2.24,0,.12,.24,.07,0xc9ced0);s.geo(sceneryBall,0,2.44,0,.04,.1,.04,0xffb23c)});return [['Flick',call('flick')]]}],
   ['Bigfoot',p=>{shape(p,s=>{s.box(0,.1,0,1,.2,1.6,0x8a7457);s.geo(sceneryBall,0,.22,.1,.3,.06,.55,0x4b3626);for(let i=0;i<5;i++)s.geo(sceneryBall,-.24+i*.12,.22,-.5,.07,.06,.09,0x4b3626)});return [['Footsteps',()=>{sound(92,.3,.5);sound(70,.3,.7)}]]}],
   ['Crop circle saucer',p=>{shape(p,s=>{s.turned(0,0,[[1.3,.01],[1.35,.6],[1.5,1.2],[1.62,.62],[1.7,.5],[1.95,.3],[2.02,.01]],0xaab4b8,20);for(let i=0;i<8;i++)s.geo(sceneryBall,.98*Math.sin(i*Math.PI/4),1.44,.98*Math.cos(i*Math.PI/4),.08,.06,.08,0x9dff7a)});return [['Arrival',play(arrivalCue,.28)]]}]]],
  ['Machines and water',[
   ['Gate',p=>{gather(()=>picket(p.x,p.z,3.6));return [['Swing',call('gate')]]}],
   ['Lift bridge',p=>{shape(p,s=>{for(const q of [-1,1]){s.box(0,1.3,q*1.5,.3,2.6,.3,0x55748a);s.box(0,.6,q*.8,1.6,.14,1.1,wood,q*.35)}s.box(0,2.6,0,.3,.2,3.3,0x55748a)});return [['Move span',call('span')]]}],
   ['Pump valve',p=>{shape(p,s=>{s.rod(0,.6,0,.36,1.2,0x4f6f78);handwheel(s,-.3,1.1,0,.45,0xb8392b,Math.PI/2)});return [['Turn',call('valve')]]}],
   ['Fishing',p=>{shape(p,s=>{s.geo(sceneryBall,0,.02,0,1.3,.05,1.3,0x3f8f9c);s.bar([.8,.1,.8],[-.5,1.9,-.3],.05,wood);s.bar([-.5,1.9,-.3],[-.5,.1,-.3],.015,0xe8e2d0)});return [['Splash',call('splash')]]}],
   ['Burning wreck',p=>{shape(p,(s,g)=>civilianVehicle(g,'wreck',4,0x4b4540));return [['Start / stop',loop('fire','fire',bedLevels.fire),'fire']]}],
   ['River',p=>{shape(p,s=>{for(let i=0;i<5;i++)s.box(-1.2+i*.6,.1,0,.6,.08,3,i%2?0x3f8f9c:0x57a7b0)});return [['Start / stop',loop('river','river',bedLevels.river),'river']]}],
   ['Waterfall',p=>{shape(p,s=>{for(let i=0;i<4;i++)s.box(.5-i*.02,.35+i*.6,0,1.1,.6,2.6-i*.2,i%2?0x7b5a41:0x8d6849);s.box(-.12,1.25,0,.12,2.5,1.5,0xd9eef0);s.geo(sceneryBall,-.7,.03,0,.8,.06,1.1,0x3f8f9c)});return [['Start / stop',loop('falls','falls',bedLevels.falls),'falls']]}],
   ['Sea',p=>{shape(p,s=>{for(let i=0;i<4;i++)s.box(-1+i*.55,.04+i*.02,0,.5,.08,3.2,i===3?0xe9dcb4:i%2?0x2d6e7e:0x3b8291)});return [['Start / stop',loop('sea','sea',bedLevels.sea),'sea']]}],
   ['Rescue Huey',p=>{const h=huey();h.root.position.set(p.x,0,p.z);h.root.scale.setScalar(.5);h.root.rotation.y=.25;root.add(h.root);const beat={};ticks.push(dt=>{if(loops.has('huey')){h.main.rotation.y+=dt*29;h.tail.rotation.z-=dt*47;beat.t=(beat.t||0)+dt;rotorBeat(beat,beat.t,1)}});
    return [['Start / stop',()=>{loops.has('huey')?loops.delete('huey'):loops.set('huey',null)},'huey']]}]]],
  ['Horns',[
   ['Convoy truck',p=>{truck(0x6b7046,'pickup',4)(p);return [['Contact',()=>horn([311,370],.12,.55)],['Arrival',()=>horn([277,351,462],.22,.6)]]}],
   ['County bus',p=>{truck(0xe3a62d,'suv',4)(p);return [['Honk',()=>horn([312,398],.2,.45)]]}],
   ['Train 404',p=>{shape(p,s=>{hornPost(0xe0a02c)(s)});return [['Arriving',()=>horn([285,339,422],.16,.95)],['Whistle',()=>horn([227,284,341],.16,.73)]]}],
   ['Landing craft',p=>{shape(p,hornPost(0x4f7184));return [['New wave',()=>horn([220,277],.16,.7,.8)]]}],
   ['Allied fleet',p=>{shape(p,hornPost(0x8a959a));return [['Fleet horn',()=>horn([98,147,196],.3,1.6)]]}],
   ['Artillery siren',p=>{shape(p,hornPost(0xc23b2c));return [['Siren',()=>horn([366,440],.14,.5,1.18)]]}]]],
  ['Notices',[
   ['Orders',p=>{shape(p,bellPost(0x5b8f5f));return [['Given',call('click')],['Mode',chime(480,.03,.09)],['Refused',refuseSound]]}],
   ['Squad',p=>{shape(p,bellPost(0x4c7fa8));return [['Found',chime(710,.06,.18)],['Medic joins',chime(680,.04,.4)]]}],
   ['Objectives',p=>{shape(p,bellPost(0xd19a35));return [['Bonus done',chime(880,.05,.22)],['Site cleared',chime(740,.08,.36)],['Rail job',chime(750,.055,.37)]]}],
   ['Supplies',p=>{shape(p,bellPost(0xb5533c));return [['Medical',chime(780,.06,.35)],['Restock',chime(860,.06,.28)],['Buy',chime(515,.05,.15)]]}],
   ['Repairs',p=>{shape(p,bellPost(0x7d6fa5));return [['Fixed',chime(640,.04,.23)],['Radio signal',()=>[690,775,860].forEach((f,i)=>later.push([clock+i*.48,()=>sound(f,.045,.31)]))]]}],
   ['Heavy thuds',p=>{shape(p,s=>{s.box(0,.4,0,1.2,.8,1.2,0x6d675c);s.box(0,.85,0,1.3,.1,1.3,0x575248)});return [['Dish falls',chime(93,.12,1.05)],['Aircraft',chime(118,.2,.61)]]}]]]
 ];
 const slab=sculpt(8);
 rows.forEach(([title,list],r)=>{
  const x=top+r*gap;
  list.forEach(([name,build],c)=>{
   const p=V(x,left-c*step);
   slab.box(x,.03,p.z,5.4,.06,5.6,(r+c)%2?0x9c8f79:0xa5977f);for(const q of [-1,1])slab.box(x,.065,p.z+q*2.74,5.4,.02,.09,0xe0a436);
   const pad={name,p,row:r,buttons:[]};pads.push(pad);pad.buttons=build(p)
  });
  pads.push({title,p:V(x,left+6.6),buttons:[]})
 });
 slab.mesh(root);
 seed=keep.seed;blocks.length=keep.blocks;scenery.length=keep.scenery;rails.length=keep.rails;
 const middle=V(top+(rows.length-1)*gap/2+2.5,left-2.6*step),shown=()=>focus.z<-62&&zoom<90;
 const boxes=pad=>{
  // The name sits above its buttons, both under the object.
  const [x,y]=at(V(pad.p.x+2.7,pad.p.z),.1),pitch=Math.abs(at(V(pad.p.x,pad.p.z-step))[0]-at(pad.p)[0])-6,wide=zoom<62,w=wide?Math.min(74,pitch/pad.buttons.length):0,total=w*pad.buttons.length;
  return {x,y,w,wide,list:pad.buttons.map((b,i)=>({b,x:x-total/2+i*w,y:y+12,w:w-2,h:22}))}
 };
 soundRange={
  show(){activeDrill=null;select([]);say('Click a pad, or one of its buttons, to hear it.',5);rangeView(middle,Math.max(48,66*height/width),Math.PI/2,52)},
  tick(dt){
   root.visible=shown();
   for(let i=later.length-1;i>=0;i--)if(clock>=later[i][0])later.splice(i,1)[0][1]();
   if(!root.visible){loops.clear();return}
   for(const t of ticks)t(dt)
  },
  get beds(){return [...loops.values()].filter(Boolean)},
  click(x,y){
   if(!shown())return false;
   let best=null,d=44;
   for(const pad of pads){
    if(!pad.buttons.length)continue;
    const b=boxes(pad);for(const q of b.wide?b.list:[])if(x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h){pad.at=clock;q.b[1]();return true}
    const [a,c]=at(pad.p,.8),l=Math.hypot(a-x,c-y);if(l<d){d=l;best=pad}
   }
   if(!best)return false;
   best.at=clock;best.buttons[0][1]();return true
  },
  labels(){
   if(!shown())return;
   ctx.save();ctx.textAlign='center';
   for(const pad of pads){
    if(pad.title){const [x,y]=at(pad.p,.1);ctx.font='bold 15px Segoe UI';ctx.fillStyle='#1b211df0';ctx.fillRect(x-76,y-14,152,28);ctx.fillStyle='#ffb457';ctx.fillText(pad.title,x,y+5);continue}
    const b=boxes(pad);if(b.x<-60||b.x>width+60||b.y<-20||b.y>height+20)continue;
    ctx.font='bold 12px Segoe UI';const w=ctx.measureText(pad.name).width+14,hot=clock-(pad.at??-9)<.25;
    ctx.fillStyle=hot?'#ffb457':'#1b211df0';ctx.fillRect(b.x-w/2,b.y-9,w,19);ctx.fillStyle=hot?'#201a10':'#fff1ca';ctx.fillText(pad.name,b.x,b.y+5);
    if(!b.wide)continue;
    ctx.font='bold 11px Segoe UI';
    for(const q of b.list){const on=q.b[2]&&loops.has(q.b[2]);ctx.fillStyle=on?'#7fe0a0':'#ffb457';ctx.fillRect(q.x,q.y,q.w,q.h);ctx.fillStyle='#251e13';ctx.fillText(on?'Stop':q.b[2]?'Start':q.b[0],q.x+q.w/2,q.y+15,q.w-4)}
   }
   ctx.restore()
  },
  pads
 };
 root.visible=false
}
