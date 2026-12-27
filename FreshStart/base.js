'use strict';
// Supply convoy timeline and the barracks counter, bottom center.
function musterBoard({roster,waves,deadline,buy,recruit}){
 const board=document.createElement('div');board.id='muster';board.className='panel';
 const clockText=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 board.innerHTML=`<style>
 #commands #muster{display:grid;justify-content:stretch;gap:8px;padding:9px 12px 10px;width:min(620px,100%)}
 #muster .run{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;font:700 12px Consolas,monospace;color:#f2dfbd;letter-spacing:.06em}
 #muster .run b{color:#ffb14f}#muster .line{position:relative;height:18px}#muster .line:before{content:"";position:absolute;inset:8px 0;background:#4a4a3f}
 #muster .line u{position:absolute;left:0;top:8px;height:2px;background:#ffb14f}#muster .line i{position:absolute;top:3px;width:4px;height:12px;margin-left:-2px;background:#ff5a3c}
 #muster .line i.past{background:#6d5a4d}#muster .line svg{position:absolute;top:-1px;width:30px;height:20px;margin-left:-15px}
 #muster .desk{display:flex;gap:6px;align-items:stretch}#commands #muster button{position:relative;flex:1;min-width:0;display:grid;justify-items:center;gap:2px;padding:4px 4px 6px;font-size:13px;line-height:1.15;border-radius:4px}
 #muster button canvas,#muster button svg{width:52px;height:52px}#muster button em{font:700 12px Consolas,monospace;color:#7fe6d4}
 #commands #muster button:disabled{opacity:.42;cursor:default}
 #muster .stock{display:grid;align-content:center;justify-items:center;min-width:74px;font:600 11px "Segoe UI",sans-serif;color:#c9c1ab;border-right:1px solid #ffffff1f;padding-right:8px}#muster .stock b{font:800 27px Consolas,monospace;color:#7fe6d4}
 #muster .queue{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
 #muster .slot{display:grid;grid-template-columns:40px 1fr;column-gap:8px;align-items:center;min-height:44px;padding:3px 9px 3px 4px;background:#0f1413;border:1px solid #ffffff1c;border-radius:4px;font:700 13px "Segoe UI",sans-serif;color:#8d8a7c}
 #muster .slot canvas{width:40px;height:40px;grid-row:1/3}#muster .slot.on{color:#f7ead0;border-color:#ffb14f77}#muster .slot span{display:flex;justify-content:space-between;align-self:end;white-space:nowrap}
 #muster .slot div{height:7px;background:#33362f;border-radius:4px;overflow:hidden;align-self:start;margin-top:3px}#muster .slot div i{display:block;height:100%;background:#ffb14f;margin:0}
 #muster .slot.empty{grid-template-columns:1fr;justify-items:center;font-weight:600}
 @media(max-width:960px){#muster button canvas,#muster button svg{width:36px;height:36px}#commands #muster button{font-size:11px}}
 @media(max-height:720px){#muster button canvas,#muster button svg{width:36px;height:36px}}
 </style><div class="run"><span>CONVOY</span><div class="line"><u></u></div><b></b></div><div class="desk"><div class="stock"><b></b>supplies</div></div><div class="queue"></div>`;
 $('commands').insertBefore(board,$('commands').querySelector('#rangeTools'));
 const line=board.querySelector('.line'),eta=board.querySelector('.run b'),stock=board.querySelector('.stock b'),desk=board.querySelector('.desk'),row=board.querySelector('.queue');
 const ticks=waves.map(([at,name])=>{const i=document.createElement('i');i.style.left=100*at/deadline+'%';i.title='Attack: '+name;line.append(i);return i});
 line.insertAdjacentHTML('beforeend','<svg viewBox="0 0 30 20"><path fill="#ffb14f" d="M1 4h17v10H1zM19 7h6l4 4v3H19z"/><circle cx="7" cy="15" r="3.4" fill="#191d1c" stroke="#ffb14f" stroke-width="2"/><circle cx="23" cy="15" r="3.4" fill="#191d1c" stroke="#ffb14f" stroke-width="2"/></svg>');
 const truck=line.querySelector('svg'),faces=new Map(),buttons=new Map();
 const face=role=>{const c=document.createElement('canvas');c.width=c.height=104;const g=c.getContext('2d');if(faces.has(role))g.drawImage(faces.get(role),0,0);if(role==='medic'){g.fillStyle='#fbf3e0';g.fillRect(70,6,30,30);g.fillStyle='#cf2c22';g.fillRect(81,10,8,22);g.fillRect(74,17,22,8)}return c};
 const add=(role,name,cost,note,art)=>{const b=document.createElement('button');b.title=note;b.append(art);b.insertAdjacentHTML('beforeend','<span>'+name+'</span><em>'+cost+'</em>');b.onclick=()=>buy(role);desk.append(b);buttons.set(role,[b,cost])};
 let drawn='';
 return {
  // Photograph one recruit of each kind with the live renderer.
  shoot(){
   const target=new T.WebGLRenderTarget(208,208,{encoding:T.sRGBEncoding}),set=new T.Scene(),lens=new T.PerspectiveCamera(17,1,.1,20),data=new Uint8Array(208*208*4);
   set.add(new T.HemisphereLight(0xfff0d8,0x5a5142,.62));const sun=new T.DirectionalLight(0xffe7c4,.95);sun.position.set(-2,3,4);set.add(sun);
   const tint=renderer.getClearColor(new T.Color()),veil=renderer.getClearAlpha();
   try{
    for(const [role] of roster){
     const {root}=editorModel({type:role,x:0,z:0,turn:0});set.add(root);root.position.set(0,0,0);root.rotation.y=.12;root.updateMatrixWorld(true);
     const skull=root.getObjectByName('head')||root.getObjectByName('Head'),eye=skull?skull.getWorldPosition(new T.Vector3()):new T.Vector3(0,1.6,0);
     lens.position.set(eye.x+.35,eye.y+.1,eye.z+3.1);lens.lookAt(eye.x,eye.y-.16,eye.z);
     renderer.setRenderTarget(target);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(set,lens);renderer.readRenderTargetPixels(target,0,0,208,208,data);
     const c=document.createElement('canvas');c.width=c.height=104;const g=c.getContext('2d'),full=document.createElement('canvas');full.width=full.height=208;
     const f=full.getContext('2d'),image=f.createImageData(208,208);for(let y=0;y<208;y++)image.data.set(data.subarray((207-y)*832,(208-y)*832),y*832);f.putImageData(image,0,0);
     g.imageSmoothingQuality='high';g.drawImage(full,0,0,104,104);faces.set(role,c);set.remove(root)
    }
   }finally{renderer.setRenderTarget(null);renderer.setClearColor(tint,veil);target.dispose()}
   for(const [role,name,cost,time] of roster)add(role,name,cost,name+' · ready in '+time+' seconds at the barracks door',face(role));
   const vest=document.createElement('div');vest.innerHTML='<svg viewBox="0 0 52 52"><path fill="#7d8a58" d="M14 7l6 3q6 5 12 0l6-3 3 13-3 3v21q-12 5-24 0V23l-3-3z"/><path fill="#5d6942" d="M15 26h22v3H15zm0 8h22v3H15zM25 13h2v31h-2z"/><path fill="#a4b077" d="M16 28h7v7h-7zm13 0h7v7h-7z"/></svg>';
   add('armor','Flak vests',5,'+30 HP for every soldier, including recruits',vest.firstChild)
  },
  update({credits,queue,armor,wave}){
   eta.textContent=clock<deadline?'ETA '+clockText(deadline-clock):'AT THE GATE';
   const at=100*Math.min(1,clock/deadline)+'%';truck.style.left=at;line.firstElementChild.style.width=at;ticks.forEach((t,i)=>t.className=i<wave?'past':'');
   const key=credits+armor+queue.map(q=>q.id).join();
   if(key!==drawn){
    drawn=key;stock.textContent=credits;
    for(const [role,[b,cost]] of buttons){b.disabled=credits<cost||role!=='armor'&&queue.length>2;if(role==='armor')b.hidden=armor}
    row.replaceChildren(...[0,1,2].map(i=>{const q=queue[i],d=document.createElement('div');d.className='slot '+(q?'on':'empty');if(!q){d.textContent=i||queue.length?'Open slot':'Pick a recruit above';return d}
     d.append(face(q.role));d.insertAdjacentHTML('beforeend','<span>'+recruit(q.role)+'<b></b></span><div><i></i></div>');return d}))
   }
   queue.forEach((q,i)=>{const d=row.children[i],left=q.ready-clock;d.querySelector('b').textContent=left<=0?'Exit blocked':i?'Next':Math.ceil(left)+' s';d.querySelector('i').style.width=100*clamp(1-left/q.span,0,1)+'%'})
  }
 }
}
// The switchyard is the only defensible patch of level ground between three passes.
function baseMission(){
 const hub=V(0,6),radius=3.8,deadline=112,caches=[],drops=[];
 const waves=[
  [16,'North road',{N:'rrrrr'}],
  [39,'West pass',{W:'rrgrr',N:'rr'}],
  [62,'Both flanks',{W:'grrr',E:'rrgrr'}],
  [87,'Armor north + both flanks',{N:'trrr',E:'rrgr',W:'rgrr'}]
 ];
 const gates={N:[-5.5,-32.5],W:[-32.5,-7],E:[32.5,9.5]};
 const roster=[['rifle','Rifle',2,4],['medic','Medic',3,5],['gunner','Gunner',4,6],['bazooka','Bazooka',5,7]];
 let credits=6,wave=0,breach=0,losing=false,queue=[],armor=false,door,dish,beacon,zone,signal=0,convoy,departed,stash,board,hermit,serial=0,calls=0;
 const radio=[[27,'Convoy: “Three trucks, no headlights. Tell us where the road is.”'],[51,'Convoy: “Past the washout. That was close.”'],[76,'Convoy: “We can see your dish from here. Keep talking.”'],[103,'Convoy: “Last bend. Clear the yard!”']];
 // Three passes climb out of the yard. The convoy road runs behind the barracks.
 const convoyZ=x=>21+5*smooth((-12-x)/26)-4*smooth((x-13)/24);
 const routes=[
  routeLine([[0,13],[0,4],[1.5,-9],[3,-19],[-3,-30],[-9,-46],[-5,-66],[-16,-88],[-20,-118]],5,'dirt'),
  routeLine([[0,6],[-11,4.5],[-20,-1],[-33,-7],[-50,-6],[-66,-14],[-88,-10],[-120,-20]],4.6,'dirt'),
  routeLine([[0,6],[11,4.5],[20,8],[33,9.5],[47,5],[62,8],[84,-2],[118,2]],4.6,'dirt'),
  // The convoy leaves this way, so it stays clear.
  {open:true,...routeLine(Array.from({length:44},(_,i)=>{const x=i*5.6-120;return [x,convoyZ(x)+(Math.abs(x)>40?5*Math.sin((Math.abs(x)-40)*.06):0)]}),5.2,'gravel')},
  routeLine([[-9,21.5],[-10.5,15],[-9,7],[-13,3]],3.2,'dirt')
 ];
 function landscape(){
  onGround(()=>{
   dc.fillStyle='#a4997c';dc.beginPath();for(const [x,z] of [[-7,1.6],[5.2,1.1],[7.4,4],[7.1,17.8],[-5.8,18.4],[-7.6,14]])dc.lineTo(x,z);dc.fill();
   dc.strokeStyle='#6f6351';dc.lineWidth=.04;
   for(let i=-6;i<=6;i+=2){dc.beginPath();dc.moveTo(i,2);dc.lineTo(i,18);dc.moveTo(-6.6,i+10);dc.lineTo(6.6,i+10);dc.stroke()}
   for(let i=0;i<7000;i++){dc.fillStyle=i%2?'#ffe6b528':'#271c122a';dc.fillRect(rand()*15-7.5,rand()*18+1,.08+rand()*.19,.08)}
   // Painted stand-off lines at the entrances and a faded muster stencil.
   dc.fillStyle='#fed59898';
   for(let i=0;i<13;i++){dc.fillRect(-4.4+i*.7,10.65,.46,.18);dc.fillRect(-2.45+i*.39,-.23,.23,.11)}
   dc.font='bold 1.1px Arial';dc.textAlign='center';dc.fillText('S  /  05',0,11.94);
   // Spoil and tyre ruts around the old quarry.
   for(let i=0;i<60;i++){dc.fillStyle=i%2?'#7e6f5722':'#c4ae8426';dc.beginPath();dc.ellipse(22+7*Math.sin(i*3.1),-18+6*Math.cos(i*5.3),1+i%4*.6,.6+i%3*.4,i,0,7);dc.fill()}
  })
 }
 // An observation post watches the east road from a rock shelf.
 function lookout(x,z){
  const g=site(x,z,2.5,2.5,3.6),s=sculpt(9),wood=0x7a5a3c;
  for(const a of [-1,1])for(const b of [-1,1])s.bar([a*1.15,0,b*1.15],[a*.95,3.3,b*.95],.2,wood);
  for(const a of [-1,1]){s.bar([a*1.1,.4,-1.1],[a,2.9,1],.09,0x8f6d4a);s.bar([-1.1,.4,a*1.1],[1,2.9,a],.09,0x8f6d4a)}
  s.box(0,3.3,0,2.7,.14,2.7,0x8d6b47);for(let i=0;i<7;i++)s.box(-1.15+i*.385,3.39,0,.34,.05,2.6,i%2?0x9a7650:0x84623f);
  for(const a of [-1,1])for(const b of [-1,1])s.bar([a*1.2,3.3,b*1.2],[a*1.2,5.2,b*1.2],.11,wood);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;for(const y of [3.62,3.9,4.14])s.box(1.24*Math.sin(a),y,1.24*Math.cos(a),i===2&&y<4?1.2:2.5,.2,.08,[0x5e6a4a,0x6a7551,0x566244][Math.round(y*7)%3],0,a,0)}
  for(const q of [-1,1])s.box(0,5.45,q*.78,3.1,.09,1.7,0x5b6357,q*.24);
  for(let i=0;i<11;i++)s.box(0,.3+i*.29,1.36-i*.018,.55,.05,.06,wood);for(const q of [-.3,.3])s.bar([q,0,1.4],[q,3.4,1.2],.06,wood);
  s.rod(.7,3.9,.6,.18,.5,0x2f3430,.4);s.mesh(g)
 }
 function barracks(x=0,z=15){
  const hut=site(x,z,8,4,3.3);
  const part=(x,z,y,w,d,h,c,g=box)=>prop(x,z,y,w,d,h,c,g,hut);
  part(0,0,.18,8.3,4.2,.36,0x716957);
  part(0,0,1.33,8,4,2.32,0x8f955c);
  for(const s of [-1,1]){
   part(0,s*1.03,2.81,8.54,2.31,.12,0x35453e).rotation.x=s*.36;
   for(let i=-4;i<=4;i++)part(i,s*1.03,2.88,.068,2.31,.064,0x667467).rotation.x=s*.36;
   for(let i=-3;i<=3;i++)part(i,s*2,1.29,.14,.11,2.36,0x565439);
   for(const x of [-2.5,2.5]){
    part(x,s*2.05,1.49,1.86,.1,1.07,0x534935);
    part(x,s*2.11,1.49,1.69,.06,.86,0xf8cb77);
    for(let j=-1;j<=1;j++)part(x+j*.43,s*2.15,1.49,.05,.054,.93,0x584a34);
    part(x,s*2.15,1.53,1.71,.062,.055,0x584a34)
   }
  }
  part(0,-2.06,1.24,1.65,.12,2.38,0x232926);
  part(0,-2.23,.1,1.9,.62,.2,0x77715a);
  part(0,.03,3.26,8.62,.17,.14,0x292f2c);
  part(3.45,.12,3.38,.31,.31,1.6,0x363d33,pole);
  part(3.45,.12,4.19,.44,.44,.13,0x575e53,pole);
  for(let j=0;j<4;j++)part(0,0,2.56+j*.18,7.98,3.33-j,.16,0x677147);
  part(0,2.1,1.21,1.7,.12,2.34,0x43362b);
  for(const x of [-.38,.38]){
   part(x,2.18,1.21,.72,.06,2.21,0x79553d);
   part(x*.45,2.24,1.22,.07,.1,.29,0xc78d54)
  }
  for(let j=-2;j<=2;j++)part(4.08,j*.61,.86,.11,.47,1.58,0x596045);
  signBoard(hut,'BARRACKS',0,2.25,2.37,3.24,'#823625');
  batchParts(hut);
  door=part(0,-2.16,1.23,1.52,.1,2.22,0x624834);
  // The illuminated dish slews to track the convoy as the broadcast goes out.
  dish=new T.Group();hut.add(dish);dish.position.set(-2.3,4.18,0);
  part(-2.3,0,3.55,.22,.22,1.07,iron,pole);
  part(-2.3,0,4.06,.28,.28,.23,iron,ball);
  const bowl=new T.Mesh(new T.SphereGeometry(1,20,7,0,Math.PI*2,0,1.45),new T.MeshStandardMaterial({color:0xc3c1ad,side:T.DoubleSide}));
  const pivot=new T.Group();dish.add(pivot);pivot.rotation.x=.87;pivot.translateY(.15);
  bowl.scale.y=.48;bowl.rotation.x=Math.PI;bowl.position.y=.48;pivot.add(bowl);
  prop(0,0,-.115,.124,.124,.235,iron,pole,pivot);
  prop(0,0,.47,.065,.065,.94,iron,pole,pivot);
  prop(0,0,.94,.24,.24,.19,ivory,ball,pivot);
  beacon=part(0,-2.22,2.53,.33,.31,.26,ivory,ball);
  beacon.material=new T.MeshBasicMaterial({color:0xffbf44});return hut
 }
 function build(){
  landscape();barracks();
  // The west side is wooded. The east side was cut back for a quarry.
  for(const [x,z] of [[-18,15],[-21,18],[-15,17],[-25,14],[-28,19],[-31,12],[-23,9],[-29,6],[-17,-9],[-22,-12],[-26,-9],[-20,-16],[-14,-14],[-29,-15],[-31,-21],[-24,-22],[-17,-22],[-12,-25],[-27,-28],[-19,-30],[-13,-18],[-32,1],
   [14,-6],[10,-14],[31,1],[29,-4],[19,14],[25,13],[30,16],[16,17],[12,-27],[17,-31],[27,-30],[8,-32],[-6,-14],[32.6,-10.4]])fieldProp('tree',x,z);
  for(const [x,z] of [[-12,-6],[-16,11],[-25,-3],[8,-8],[15,-1.5],[12,14.5]])fieldProp('rock',x,z);
  for(const [x,z,w,d,h] of [[24,-22,9,5,3.4],[18,-24,4,6,2.6],[29,-17,5,8,3],[21,-13,3.4,2.6,1.7],[-32,-29,6,6,3.4],[-16,-33,5,3,2.4],[33,24,5,7,3],[-33,27,5,5,2.6]])outcrop(x,z,w,d,h,0x8d8070);
  lookout(16.5,3);
  for(const [x,z,turn] of [[-5.9,5.65,1],[6.1,4.6,1],[.4,1.35,0],[-9.6,12.6,1],[9.4,13,1],[-13,.4,1],[13,9.6,1],[-2.5,-11.5,0],[5.4,-15,0]])fieldProp('sand',x,z,turn);
  fieldProp('crate',-7.9,11);fieldProp('crate',8.2,9.4);fieldProp('drum',6.7,12);fieldProp('drum',-6.4,11.4);fieldProp('drum',9.7,9.5);
  fieldProp('fuel',-15,1.5);fieldProp('fuel',14.4,6.2);
  for(const [x,z] of [[11.5,-3],[-19,-4.6]]){
   const p=V(x,z),g=fieldCase(p.x,p.z,false),crate=destructible({x:p.x,z:p.z,w:.88,d:.56,h:.44},'fixture',[g]);blocks.push(crate);
   const mark=fieldZone(p.x,p.z,2.2,0x57e9cb);
   caches.push({p,mark,crate,g})
  }
  stash=medicalSupplies(-8.5,-22);
  fieldProp('wreck',-3.4,-7,1);
  fieldProp('pickup',6.4,-12,1);
  fieldProp('fuel',-1.7,-15);
  fieldProp('fuel',5.6,-20.5);
  fieldProp('van',-13.6,8.4,1);
  // Quarry plant left behind when the fort was built.
  const works=site(24.5,-9.5,4.6,2.4,2.2),s=sculpt(12);
  s.box(0,.7,0,4.4,.4,1.5,0xb5813a);for(const q of [-1,1])for(const u of [-1.4,0,1.4])s.rod(u,.4,q*.8,.8,.3,0x27251f,Math.PI/2);
  s.box(1.2,1.5,0,1.5,1.3,1.5,0xc08e40);s.box(1.3,1.8,.77,1,.6,.04,0x2f4650);s.box(-.9,1.2,0,2.2,.7,1.3,0xa87730);
  s.bar([1.9,1.6,.3],[3.1,2.5,.3],.24,0xb5813a);s.bar([3.1,2.5,.3],[3.6,.7,.3],.2,0xb5813a);s.box(3.6,.5,.3,.7,.5,.9,0x6b675c,0,0,.4);
  for(let i=0;i<5;i++)s.box(-1.9,1+i*.12,0,.03,.05,1,0x2b2a26);s.mesh(works);
  zone=fieldZone(hub.x,hub.z,radius);
  // Something from the timber line has been at the stores.
  hermit=sasquatch(-27.4,-23.6,[[-19.6,-6.6],[-21.6,-9.6],[-20.4,-13],[-22.4,-16.4],[-25.4,-19],[-26.8,-21.6]])
 }
 function deploy(){
  speak(fieldUnit('commander',0,6),'Our trucks are crossing the pass blind. This uplink is their eyes. Nobody touches it.',6);
  fieldUnit('rifle',-1.3,2.27);
  fieldUnit('scout',2,4);
  fieldUnit('rifle',4.9,5.3,false,Math.PI/2)
 }
 function buy(role,cost,duration){
  if(paused||ended)return;
  if(credits<cost)return say('Need '+(cost-credits)+' more supplies. Look for teal caches.');
  if(role==='armor'){
   if(armor)return;
   armor=true;for(const u of team()){u.hp+=30;u.max+=30}
   say('Flak jackets issued. All current and future troops gain 30 HP.')
  }else{
   if(queue.length>=3)return say('Barracks queue full.');
   queue.push({role,id:++serial,span:duration,ready:Math.max(clock,queue.at(-1)?.ready||0)+duration})
  }
  credits-=cost;sound(515,.05,.15);refresh()
 }
 const order=role=>role==='armor'?buy('armor',5):buy(...roster.filter(r=>r[0]===role).map(([id,,cost,time])=>[id,cost,time])[0]);
 function train(dt){
  const order=queue[0],open=order&&order.ready-clock<.95;
  door.position.x+=clamp((open?1.46:0)-door.position.x,-dt*3,dt*3);
  if(!order||order.ready>clock)return;
  const x=[0,-1,1,-2,2,-3,3,-4,4].find(x=>!hit(x,12)&&!units.some(u=>alive(u)&&D(u.p,V(x,12))<.9));
  if(x===undefined)return;
  const u=fieldUnit(order.role,x,12);
  if(armor){u.hp+=30;u.max+=30}
  queue.shift();
  u.path=route(u.p,V((units.length%5-2)*1.25,8.5));
  speak(u,'Ready for orders!',2);refresh()
 }
 function attack([,name,lanes]){
  horn([311,370],.12,.55);say('Contact! '+name);
  for(const [lane,roster] of Object.entries(lanes)){
   const side=lane==='E'?1:lane==='W'?-1:0;
   [...roster].forEach((type,i)=>{
    const offset=(i-(roster.length-1)*.5)*1.25;
    const [ex,ez]=gates[lane];
    const u=fieldUnit(type==='t'?'tank':type==='g'?'gunner':'rifle',side?ex:ex+(type==='t'?0:offset),side?ez+offset:ez+(type==='t'?2:0),true,-side*Math.PI/2);
    const target=[side*1.8+offset*.4,6+offset*.35];
    const approach=side?[side*9,5+offset]:[offset+.8,-6];
    const flank=side?[side*6,offset<0?1.7:9.25]:[offset<0?-3.65:3.65,.5];
    patrolUnit(u,type==='t'?[[2,-17],[.8,-4]]:type==='g'?[approach]:[approach,flank,target],false)
   })
  }
 }
 function drop(p){
  if(rand()<.25){
   const drop=fieldCase(p.x,p.z,false,true);fogObject(drop);drops.push(drop)
  }
 }
 const friends0=()=>team().find(u=>u!==ridge.hero);
 function tick(dt){
  if(!board&&typeof Image!=='undefined'){board=musterBoard({roster,waves,deadline,buy:order,recruit:role=>roster.find(r=>r[0]===role)[1]});board.shoot()}
  board?.update({credits,queue,armor,wave});
  if(operation.cinematic){
   const t=clock-departed;
   for(const [i,car] of convoy.children.entries()){
    const x=t*9-23-i*7;car.position.set(x,0,convoyZ(x));
    car.rotation.y=-Math.atan2(convoyZ(x+1)-convoyZ(x-1),2)
   }
   if(t>1)focus.x=13*smooth((t-1)/5);
   if(t>6.1)fieldWin('Convoy through the pass');
   return
  }
  train(dt);
  if(calls<radio.length&&clock>=radio[calls][0])say(radio[calls++][1],4);
  if(calls===1&&!hermit.told&&clock>31){hermit.told=true;const u=friends0();if(u)speak(u,'Something keeps raiding the stores. It left prints by the west cache. Big ones.',6)}
  if(hermit.update(dt,team())){credits+=3;say('It left the stolen crate. +3 supplies.',4);refresh()}
  dish.rotation.y=Math.sin(clock*.83)*1.17;
  const friends=team();
  stash();
  for(let i=drops.length-1;i>=0;i--){
   const g=drops[i];
   if(!g.opened&&!friends.some(u=>D(u.p,g.position)<1.35))continue;
   g.opened??=clock;openSupply(g,(clock-g.opened)*3);
   if(g.userData.contents.visible)continue;
   drops.splice(i,1);credits++;say('Recovered +1 supply.');refresh()
  }
  for(const item of caches)if(item.mark.visible){
   if(item.crate.destroyed){item.mark.visible=false;continue}
   if(item.opened||friends.some(u=>D(u.p,item.p)<2.2)){
    item.opened??=clock;openSupply(item.g,(clock-item.opened)*2);
    if(item.g.userData.contents.visible)continue;
    item.collected=true;item.mark.visible=false;credits+=3;
    say('Quartermaster cache secured. +3 supplies.');sound(880,.07,.19)
   }
  }
  if(wave<waves.length&&clock>=waves[wave][0]){
   attack(waves[wave++]);credits+=3;
   if(wave===1)speak(ridge.hero,'Get flak jackets early. Have a bazooka ready for wave four!',6)
  }
  const held=friends.some(u=>D(u.p,hub)<radius);
  const blue=units.some(u=>u.enemy&&alive(u)&&D(u.p,hub)<radius);
  losing=blue&&!held;
  breach=clamp(breach+dt*(losing?1:-1.5),0,7);
  zone.material.color.setHex(blue?0xff4832:held?0xffcd49:0xff9942);
  beacon.material.color.setHex(blue?0xff4c23:clock%1<.45?0xffde66:0x634d31);
  if(breach>=7)return fieldLoss('Uplink captured');
  if(clock>=deadline&&held&&!blue){
   signal+=dt;dish.rotation.y=0;zone.material.color.setHex(0x62fff0);
   if(signal>=3){
    operation.cinematic=true;departed=clock;
    rangeView(V(0,19,1.25),12,-.37,21);
    convoy=site(0,0);
    for(let i=0;i<3;i++){
     const car=new T.Group();convoy.add(car);car.position.set(-23-i*7,0,convoyZ(-23-i*7));
     civilianVehicle(car,'suv',4.97,[0x506147,0xd6c390,0x506147][i]);
     prop(-.53,0,2.02,1.98,1.64,.11,iron,box,car);
     for(const z of [-.44,.44]){
      prop(-.53,z,2.28,1.76,.74,.49,0xb79457,box,car);
      for(const x of [-1.1,.05])prop(x,z,2.29,.1,.77,.51,0x51452d,box,car)
     }
     batchParts(car)
    }
    horn([277,351,462],.22,.6)
   }
  }else signal=0
 }
 function goal(){
  const next=waves[wave];
  const alert=losing?'Uplink falling! Enter the ring in '+Math.ceil(7-breach)+'s.':clock>=deadline?'The convoy is at the gate. Hold the ring clear for '+Math.ceil(3-signal)+'s to bring it through.':'Keep Blue off the uplink until the convoy arrives. '+(next?'Wave '+(wave+1)+'/4 · '+next[1]+' in '+Math.ceil(next[0]-clock)+'s.':'Final wave!');
  return alert
 }
 function markers(){
  const list=[[0,6,losing?'STOP CAPTURE':'UPLINK']];
  for(const item of caches)if(item.mark.visible)list.push([item.p.x,item.p.z,'+3 SUPPLIES','#56e2ce']);
  if(wave<waves.length&&waves[wave][0]-clock<9)for(const lane in waves[wave][2]){
   const [x,z]=gates[lane];
   list.push([x,z,'INBOUND','#ff4e28',true])
  }
  return list
 }
 function objectives(){
  const collected=caches.filter(c=>c.collected).length;
  return {main:[['Keep the uplink on the air until the convoy arrives',clock>=deadline],
   ['Beat back four attacks · '+wave+'/4 so far',wave===4&&!units.some(u=>u.enemy&&alive(u))||departed],
   clock>=deadline&&['Hold the ring clear and bring the trucks through · 3 s',departed]],
   optional:[['Collect supply caches · '+collected+'/'+caches.length,collected===caches.length,caches.some(c=>c.crate.destroyed&&!c.collected)]]}
 }
 return {drop,objectives,order,stock:()=>credits,queued:()=>queue,eggFound:()=>!!hermit?.found,hermit:()=>hermit,barracks,title:'Fort Switchback',brief:'The cargo we took back from Train 404 is crossing Switchback Pass tonight in three trucks. The road is washed out in places and the drivers are running without lights, so this uplink talks them through every bend. If it goes dark, we lose the convoy. Hold the yellow ring for just under two minutes while Blue attacks four times. If Blue controls it alone for seven seconds, the signal is cut. Recruits come out of the barracks behind you. Each attack brings three supplies, and the teal caches hold three more.',routes,region:'mountains',stone:0x85796a,paved:(x,z)=>Math.abs(x)<8&&z>1&&z<19,ground:0x8c8e56,build,deploy,tick,goal,markers}
}
