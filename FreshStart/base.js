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
 let drawn='',shownAt='';
 return {
  // Photograph one recruit of each kind with the live renderer.
  shoot(){
   for(const [role,c] of photograph(roster.map(([role])=>headshot(role))))faces.set(role,c);
   for(const [role,name,cost,time] of roster)add(role,name,cost,name+' · ready in '+time+' seconds at the barracks door',face(role));
   const vest=document.createElement('div');vest.innerHTML='<svg viewBox="0 0 52 52"><path fill="#7d8a58" d="M14 7l6 3q6 5 12 0l6-3 3 13-3 3v21q-12 5-24 0V23l-3-3z"/><path fill="#5d6942" d="M15 26h22v3H15zm0 8h22v3H15zM25 13h2v31h-2z"/><path fill="#a4b077" d="M16 28h7v7h-7zm13 0h7v7h-7z"/></svg>';
   add('armor','Flak vests',5,'+30 HP for every soldier, including recruits',vest.firstChild)
  },
  update({credits,queue,armor,wave}){
   const due=clock<deadline?'ETA '+clockText(deadline-clock):'AT THE GATE';
   if(eta.textContent!==due)eta.textContent=due;
   // Half a pixel at a time. Moving it every frame made the browser lay the page out every frame.
   const at=(100*Math.min(1,clock/deadline)).toFixed(1)+'%';
   if(at!==shownAt){
    shownAt=at;truck.style.left=at;line.firstElementChild.style.width=at;ticks.forEach((t,i)=>t.className=i<wave?'past':'')
   }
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
// Small pictures of models for buttons, taken with the live renderer. Each shot is {key,root,from,at}: where the
// camera stands and what it looks at. Returns a canvas for each key.
function photograph(shots){
 const out=new Map(),target=new T.WebGLRenderTarget(208,208,{encoding:T.sRGBEncoding}),set=new T.Scene(),lens=new T.PerspectiveCamera(17,1,.1,200),data=new Uint8Array(208*208*4);
 set.add(new T.HemisphereLight(0xfff0d8,0x5a5142,.62));const sun=new T.DirectionalLight(0xffe7c4,.95);sun.position.set(-2,3,4);set.add(sun);
 const map=sightMap.value;sightMap.value=daylight;
 const tint=renderer.getClearColor(new T.Color()),veil=renderer.getClearAlpha();
 try{
  for(const {key,root,from,at} of shots){
   set.add(root);root.updateMatrixWorld(true);lens.position.copy(from);lens.lookAt(at);
   renderer.setRenderTarget(target);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(set,lens);renderer.readRenderTargetPixels(target,0,0,208,208,data);
   const c=document.createElement('canvas');c.width=c.height=104;const g=c.getContext('2d'),full=document.createElement('canvas');full.width=full.height=208;
   const f=full.getContext('2d'),image=f.createImageData(208,208);for(let y=0;y<208;y++)image.data.set(data.subarray((207-y)*832,(208-y)*832),y*832);f.putImageData(image,0,0);
   g.imageSmoothingQuality='high';g.drawImage(full,0,0,104,104);out.set(key,c);set.remove(root)
  }
 }finally{sightMap.value=map;renderer.setRenderTarget(null);renderer.setClearColor(tint,veil);target.dispose()}
 return out
}
// One soldier of a kind, head and shoulders.
function headshot(type,root=editorModel({type,x:0,z:0,turn:0}).root){
 root.position.set(0,0,0);root.rotation.y=.12;root.updateMatrixWorld(true);
 const skull=root.getObjectByName('head')||root.getObjectByName('Head'),eye=skull?skull.getWorldPosition(new T.Vector3()):new T.Vector3(0,1.6,0);
 return {key:type,root,from:new T.Vector3(eye.x+.35,eye.y+.1,eye.z+3.1),at:new T.Vector3(eye.x,eye.y-.16,eye.z)}
}
// The M998 as it left South Bend in 1985: a wide, flat-sided body, a slotted nose
// with round lamps, X-ribbed doors and an upright split windshield. Faces +x.
function humvee(root,style='slant',paint=0x566443){
 const s=sculpt(paint%89+style.length),clear=sculpt(5),V3=(x,y,z)=>new T.Vector3(x,y,z),lite=shadeHex(paint,1.14),low=shadeHex(paint,.8),dark=shadeHex(paint,.6),black=0x1c1d1a,glass=0x2c444c,shine=0x6f929b,r=.47,axles=[-1.65,1.65];
 // Everything rides high: the frame and geared hubs sit above the axle line.
 s.box(0,.6,0,4.1,.18,.95,black);for(const x of axles){s.bar([x,.52,-.8],[x,.52,.8],.12,0x2b2b27);s.box(x,.56,0,.4,.26,.5,0x2b2b27)}s.bar([-1.5,.5,.2],[1.5,.52,.1],.09,0x33332e);
 // The hull, notched over all four wheels.
 for(const q of [-1,1]){
  s.box(0,.72,q*.98,2.06,.5,.18,paint);s.box(-2.17,.8,q*.98,.1,.36,.18,paint);
  // Flat fender tops with a squared arch cut below them.
  s.box(1.65,1.06,q*.9,1.3,.09,.36,lite);s.box(1.65,1.0,q*1.06,1.3,.08,.05,low);s.box(1.07,.84,q*.94,.1,.42,.26,paint);s.box(2.24,.86,q*.94,.1,.4,.26,paint);
  s.box(-1.65,1.06,q*.98,1.2,.12,.2,paint);s.box(1.65,.8,q*.7,1.16,.5,.06,black);s.box(-1.65,.8,q*.7,1.16,.5,.06,black);
  s.box(0,.47,q*1.0,1.9,.07,.14,dark)
 }
 s.box(-.75,.99,0,3,.12,1.9,paint);s.box(-2.2,.88,0,.09,.4,1.95,paint);
 // One long tilting hood that drops toward the nose.
 s.loft([[2.3,.7,.98,.74],[2.27,.7,1.03,.76],[1.5,.78,1.16,.79],[.62,.86,1.26,.82]].map(([x,a,b,w])=>[[-w,a],[-w*1.0,b-.05],[-w*.95,b],[w*.95,b],[w,b-.05],[w,a]].map(([z,y])=>V3(x,y,z))),(i,j)=>j===2?lite:j===5?black:paint);
 s.box(1.45,1.175,0,1.2,.02,.5,low,0,0,-.12);for(const q of [-1,1])for(let i=0;i<5;i++)s.box(1.05+i*.1,1.23-i*.012,q*.42,.05,.03,.28,dark,0,0,-.12);
 for(const q of [-1,1])s.bar([2.0,1.1,q*.6],[2.0,1.17,q*.6],.05,black);
 // Seven slots, round headlamps, blackout lamp and amber markers.
 s.box(2.305,.85,0,.03,.26,.92,dark);for(let i=-3;i<=3;i++)s.box(2.325,.85,i*.12,.02,.22,.055,black);
 for(const q of [-1,1]){s.rod(2.3,.87,q*.6,.25,.06,low,0,0,Math.PI/2);s.rod(2.33,.87,q*.6,.19,.04,0xfff2c8,0,0,Math.PI/2);s.box(2.3,.95,q*.9,.05,.1,.13,0xe0862a);s.box(2.3,.8,q*.9,.05,.1,.13,black)}
 s.rod(2.31,.98,-.36,.08,.05,black,0,0,Math.PI/2);
 s.box(2.44,.62,0,.14,.17,1.9,black);for(const q of [-.62,.62]){s.box(2.35,.66,q,.2,.1,.09,black);s.geo(sceneryRod,2.53,.6,q,.13,.05,.13,0x77766c,Math.PI/2)}for(const q of [-.3,.3])s.bar([2.5,.62,q],[2.5,1.02,q],.045,black);s.bar([2.5,1.02,-.3],[2.5,1.02,.3],.045,black);
 // Upright two-pane windshield in a heavy frame.
 const top=1.86,wx=.6,wt=.44,W=.93,quad=(a,b,c,d,t)=>(t===glass||t===shine?clear:s).quad(V3(...a),V3(...b),V3(...c),V3(...d),t);
 for(const q of [-1,1]){quad([wx,1.26,q*.05],[wx,1.26,q*W],[wt,top,q*(W-.06)],[wt,top,q*.05],glass);quad([wx+.006,1.32,q*.3],[wx+.006,1.32,q*.42],[wt+.02,top-.06,q*.68],[wt+.02,top-.06,q*.56],shine);s.bar([wx,1.24,q*W],[wt,top,q*(W-.05)],.09,paint);s.bar([wx+.03,1.3,q*.18],[wx-.06,1.62,q*.5],.018,black)}
 s.bar([wx,1.24,0],[wt,top,0],.08,paint);s.bar([wx,1.25,-W],[wx,1.25,W],.09,paint);s.bar([wt,top,-W],[wt,top,W],.09,paint);
 const canvas=0x77714d,cargo=style==='cargo',cab=cargo?-.42:-1.12,cover=cargo?canvas:lite;
 // Roof, then doors with the pressed X and square windows.
 s.loft([[wt+.03,W],[cab,W]].map(([x,w])=>[[-w,top-.04],[-w+.06,top+.03],[w-.06,top+.03],[w,top-.04]].map(([z,y])=>V3(x,y,z))),(i,j)=>j===1?cover:cargo?shadeHex(canvas,.86):paint);
 const doors=cargo?[[-.4,.5]]:[[-.3,.55],[-1.12,-.34]];
 for(const q of [-1,1]){
  for(const [x0,x1] of doors){
   const z=q*1.075,m=(x0+x1)/2,w=x1-x0-.05;
   s.box(m,.98,z,w,.52,.04,paint);for(const [a,b] of [[.77,1.19],[1.19,.77]])s.bar([m-w*.42,a,z+q*.02],[m+w*.42,b,z+q*.02],.035,lite);s.box(m,1.235,z,w,.03,.055,low);s.box(m-w*.36,1.1,z+q*.035,.13,.035,.03,black);
   for(const x of [x0+.03,x1-.03])s.bar([x,1.24,z],[Math.min(x,wt+.02),top-.05,q*(W-.02)],.055,paint);
   quad([x0+.04,1.25,z*.995],[x1-.05,1.25,z*.995],[Math.min(x1-.06,wt),top-.06,q*(W-.03)],[x0+.04,top-.06,q*(W-.03)],glass);quad([m-.16,1.27,z*1.001],[m-.05,1.27,z*1.001],[m+.12,top-.08,q*(W-.02)],[m+.01,top-.08,q*(W-.02)],shine)
  }
  s.bar([.66,1.2,q*1.0],[.7,1.5,q*1.2],.03,black);s.box(.7,1.55,q*1.22,.05,.3,.2,black);s.box(.672,1.55,q*1.22,.012,.24,.15,0x8fa9ad)
 }
 if(cargo){
  // Troop bed: drop sides under a canvas tilt, tied down over the bows.
  s.box(cab-.02,1.44,0,.06,.86,W*2,paint);
  for(const q of [-1,1]){s.box(-1.33,1.2,q*1.03,1.75,.34,.06,paint);for(let i=0;i<4;i++)s.box(-2.05+i*.5,1.2,q*1.07,.05,.34,.03,lite)}
  s.box(-2.21,1.18,0,.05,.34,2,paint);s.box(-2.24,1.18,0,.02,.22,1.5,low);
  const arch=[[-1.02,1.34],[-1.04,1.9],[-.86,2.16],[-.4,2.27],[.4,2.27],[.86,2.16],[1.04,1.9],[1.02,1.34]];
  s.loft([-.46,-.9,-1.34,-1.78,-2.2].map((x,i)=>arch.map(([z,y])=>V3(x,y-(i%2?.035:0),z*(i%2?.985:1)))),(i,j)=>j===7?null:j===3?0x837d57:j%2?canvas:shadeHex(canvas,.92),false);
  s.loft([arch.map(([z,y])=>V3(-.46,y,z)),arch.map(([z,y])=>V3(-.47,y,z))],shadeHex(canvas,.8));
  for(let i=0;i<5;i++)for(const q of [-1,1])s.bar([-.55-i*.4,1.42,q*1.045],[-.55-i*.4,1.26,q*1.075],.014,0xc9bd92);
  // Crates and sacks show under the open tail.
  s.box(-1.9,1.5,-.45,.5,.5,.8,0xa77b45);s.box(-1.9,1.5,-.45,.53,.08,.83,0xc79a5c);s.box(-1.88,1.42,.5,.52,.36,.7,0x66704c);s.box(-1.86,1.76,.42,.5,.3,.6,0xb48a50);for(const z of [.2,.65])s.box(-2.13,1.76,z,.02,.3,.05,0x6e4f2b)
 }else{
  // Sloping back with its cargo hatch. The gun is in vehicles.js.
  const rear=[[cab,top+.03,W-.05],[cab-.5,1.74,.93],[-2.2,1.2,.98]];
  for(let i=1;i<3;i++){const [a,b,c]=rear[i-1],[d,e,f]=rear[i];quad([a,b,-c],[a,b,c],[d,e,f],[d,e,-f],lite);for(const q of [-1,1])quad([a,b,q*c],[d,e,q*f],[d,1.03,q*1.0],[a,1.03,q*1.0],paint)}
  s.box(-1.9,1.49,0,.62,.03,1.3,low,0,0,.62);for(const q of [-.5,.5])s.box(-2.12,1.33,q,.16,.05,.08,black,0,0,.62);
  if(style!=='open')parkedGun(root,paint)
 }
 // Tail lamps, bumperettes, jerrycan, raised exhaust and bowed whip aerials.
 for(const q of [-1,1]){s.box(-2.25,.98,q*.84,.04,.12,.2,0x9f2419);s.box(-2.25,.86,q*.84,.04,.07,.2,0xe0862a);s.box(-2.3,.66,q*.7,.12,.2,.4,black)}
 s.box(-2.33,.98,.3,.17,.42,.32,0x4b5638);s.bar([-2.33,1.22,.2],[-2.33,1.22,.4],.03,0x3b442d);s.bar([-1.0,.62,-1.02],[-1.35,.62,-1.08],.08,0x4b463f);
 s.bar([.95,1.1,-.9],[.95,1.62,-.9],.09,black);s.box(.95,1.66,-.9,.16,.08,.16,black);
 for(const q of cargo?[1]:[-1,1]){let last=[-2.1,1.18,q*.95];for(let i=1;i<=6;i++){const p=[-2.1-.06*i-.012*i*i,1.18+.36*i,q*.95];s.bar(last,p,.022-.002*i,black);last=p}}
 // Four canvas seats either side of the wide tunnel, two in the cargo truck. Dash, wheel and radio.
 s.box(cargo?.1:-.3,1.14,0,cargo?.9:1.6,.2,.42,0x3a3d31);s.box(.42,1.2,0,.26,.24,1.8,0x2a2c26);s.box(.27,1.24,-.56,.04,.14,.34,0x121412);s.box(.2,1.34,.05,.3,.14,.3,0x4a5240);
 for(const x of cargo?[-.02]:[.02,-.76])for(const q of [-1,1]){s.box(x,1.14,q*.56,.44,.14,.5,0x6e6a4a);s.box(x-.23,1.4,q*.56,.1,.5,.5,0x787352,0,0,.12)}
 s.bar([.3,1.24,-.56],[.18,1.36,-.56],.04,black);s.geo(carWheel,.17,1.37,-.56,1,1,1,black,0,Math.PI/2,0);
 s.mesh(root).name='Vehicle humvee';paintedGlass(clear.build(),root);
 root.userData.wheels=[];
 for(const x of axles)for(const q of [-1,1]){
  // Big lugged tyres on plain two-piece rims.
  const w=sculpt(3),n=20,rows=[[-.15,.2],[-.15,r*.88],[-.1,r],[.1,r],[.15,r*.88],[.15,r*.56],[.09,r*.52],[.05,r*.3],[.12,r*.24],[.125,.001]];
  w.loft(rows.map(([d,k])=>Array.from({length:n},(_,j)=>{const a=j*2*Math.PI/n;return V3(k*Math.sin(a),k*Math.cos(a),q*d)})),k=>k<=5?0x1d1d1b:low,false);
  for(let j=0;j<n;j++){const a=(j+.5)*2*Math.PI/n;for(const e of [-1,1])w.box((r+.005)*Math.sin(a+e*.05),(r+.005)*Math.cos(a+e*.05),e*.075,.07,.04,.12,0x262623,0,0,-a)}
  for(let j=0;j<8;j++){const a=j*Math.PI/4;w.geo(sceneryRod,r*.42*Math.sin(a),r*.42*Math.cos(a),q*.095,.03,.03,.03,black,Math.PI/2)}
  const hub=new T.Group();hub.position.set(x,r,q*.875);root.add(hub);w.mesh(hub);root.userData.wheels.push(hub)
 }
 // Drawn at true size, then scaled up to stand right beside the stocky figures.
 root.scale.setScalar(1.48);return root
}
// A tracked excavator, parked with its bucket on the ground. It faces +x, and the house
// above the turntable is swung round by yaw. The cab is on the driver's left.
function excavator(root,yaw=0,paint=0xd39a35){
 const s=sculpt(12),u=sculpt(31),clear=sculpt(6),V3=(x,y,z)=>new T.Vector3(x,y,z),lite=shadeHex(paint,1.1),low=shadeHex(paint,.8),dark=shadeHex(paint,.6),black=0x1e1d1a,iron=0x47443d,worn=0x7c776b,chrome=0xc4c3ba,rust=0x7f4c2a,glass=0x2c444c,shine=0x6f929b;
 // A wheel or drum lying across the machine. Rows are [offset along z, radius].
 const drum=(k,x,y,z,rows,color,n=14)=>k.loft(rows.map(([d,r])=>Array.from({length:n},(_,j)=>V3(x+r*Math.sin(j*2*Math.PI/n),y+r*Math.cos(j*2*Math.PI/n),z+d))),color);
 // A plate cut to a side profile, from z0 to z1.
 const slab=(k,points,z0,z1,color,edge=color)=>{const n=points.length,mid=points.reduce((a,[x,y])=>[a[0]+x/n,a[1]+y/n],[0,0]);points.forEach(([x,y],i)=>{const [a,b]=points[(i+1)%n];k.quad(V3(x,y,z0),V3(a,b,z0),V3(a,b,z1),V3(x,y,z1),edge);for(const z of [z0,z1])k.tri(V3(mid[0],mid[1],z),V3(x,y,z),V3(a,b,z),color)})};
 // Hydraulic ram: barrel, gland, polished rod and an eye at each end.
 const ram=(a,b,z,w,out)=>{const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z];u.bar(at(0),at(out),w,low);u.bar(at(out-.05),at(out+.02),w*1.22,iron);u.bar(at(out),at(1),w*.55,chrome);for(const p of [a,b])drum(u,p[0],p[1],z,[[-w*.7,w*.75],[w*.7,w*.75]],iron,10)};

 // Undercarriage: frames, turntable, then a full run of track plates round each side.
 s.box(0,.62,0,1.7,.24,1.3,iron);for(const x of [-.7,.7])s.box(x,.58,0,.34,.3,1.5,shadeHex(iron,.85));s.turned(0,0,[[.7,.62],[.86,.62],[.86,.7],[.95,.7],[.95,.5]],0x35332d,24);
 for(let i=0;i<20;i++){const a=i*Math.PI/10;s.geo(sceneryRod,.66*Math.sin(a),.87,.66*Math.cos(a),.05,.05,.05,worn)}
 const R=.36,X=1.62,run=2*X,turn=Math.PI*R,plates=46;
 for(const q of [-1,1]){
  const z=q*.93;
  s.box(0,.42,z,2.5,.26,.26,low);s.box(0,.57,z,2.3,.05,.32,iron);s.box(1.18,.42,z,.34,.18,.36,iron);
  for(let i=0;i<plates;i++){
   // Along the bottom, up round the idler, back over the top with a little sag, and down.
   let d=i*(2*run+2*turn)/plates,x,y,a;
   if(d<run){x=-X+d;y=R;a=Math.PI}else if((d-=run)<turn){const t=d/R;x=X+R*Math.sin(t);y=R*Math.cos(t);a=Math.PI-t}
   else if((d-=turn)<run){x=X-d;y=-R+.045*Math.sin(Math.PI*2*d/run)**2;a=0}else{const t=(d-run)/R;x=-X-R*Math.sin(t);y=-R*Math.cos(t);a=-t}
   y=.42-y;const nx=Math.sin(a),ny=Math.cos(a),tone=[0x3a3731,0x423e36,0x35322d][i%3];
   s.box(x,y,z,.18,.035,.5,tone,0,0,-a);s.box(x+nx*.03+ny*.05,y+ny*.03-nx*.05,z,.025,.05,.5,worn,0,0,-a);s.box(x-nx*.05,y-ny*.05,z,.16,.07,.13,black,0,0,-a)
  }
  drum(s,-X,.42,z,[[-.15,.1],[-.13,.16],[-.05,.18],[-.05,.26],[.05,.26],[.05,.18],[.13,.16],[.15,.1]],iron,16);for(let i=0;i<11;i++){const a=i*2*Math.PI/11;s.box(-X+.27*Math.sin(a),.42+.27*Math.cos(a),z,.06,.09,.08,worn,0,0,-a)}
  drum(s,X,.42,z,[[-.16,.08],[-.15,.2],[-.13,.28],[.13,.28],[.15,.2],[.16,.08]],iron,16);
  for(const x of [-X,X]){drum(s,x,.42,z+q*.17,[[-.02,.12],[.02,.12]],low,12);for(let i=0;i<6;i++){const a=i*Math.PI/3;s.box(x+.08*Math.sin(a),.42+.08*Math.cos(a),z+q*.2,.03,.03,.02,worn)}}
  for(let i=0;i<6;i++)drum(s,-1.15+i*.46,.23,z,[[-.17,.1],[-.07,.1],[.07,.1],[.17,.1]],i%2?iron:0x514d44,10);
  for(const x of [-.6,.6])drum(s,x,.66,z,[[-.12,.07],[.12,.07]],iron,10);
  // Dried mud on the frame and a step up to the deck.
  for(let i=0;i<7;i++)s.box(-1+i*.33,.31+.05*s.roll(),z+q*.135,.12+.12*s.roll(),.07,.02,0x8a7050);s.box(.25,.72,q*1.17,.42,.04,.1,iron);for(const x of [.06,.44])s.box(x,.64,q*1.15,.03,.16,.06,iron)
 }
 s.mesh(root).name='Vehicle excavator tracks';

 const top=new T.Group();top.rotation.y=yaw;root.add(top);
 // Deck and the rounded counterweight with its hazard stripes.
 u.box(-.2,1.03,0,3,.15,2.14,low);u.box(-.2,.965,0,2.8,.05,1.9,iron);
 const tail=[[-1.4,-1.08],[-1.72,-1.02],[-1.95,-.72],[-2.03,-.3],[-2.03,.3],[-1.95,.72],[-1.72,1.02],[-1.4,1.08]],ring=(y,k)=>tail.map(([x,z])=>V3(-1.4+(x+1.4)*k,y,z*(.94+.06*k)));
 u.loft([[.9,.86],[.97,1],[1.7,1],[1.8,.93],[1.84,.8]].map(([y,k])=>ring(y,k)),(i,j)=>i===0||i===1?dark:i>2?lite:paint);
 for(let i=0;i<9;i++)u.box(-2.036,1.12,-.27+i*.0675,.012,.15,.034,i%2?0xe8dcc0:black,.5);for(const q of [-1,1]){u.box(-1.99,1.48,q*.5,.05,.1,.17,0x9f2419,0,-q*.2);u.geo(sceneryRod,-1.72,1.87,q*.55,.09,.07,.09,iron);u.box(-1.99,1.13,q*.52,.03,.06,.16,black,0,-q*.2)}
 // Engine house: panelled doors, louvres, latches, hinges, hood, stack and pre-cleaner.
 u.box(-.88,1.47,0,1.06,.72,2.1,paint);u.box(-.88,1.86,0,1.1,.07,2.14,lite);u.box(-.9,1.92,.05,.82,.07,1.5,paint);u.box(-.9,1.965,.05,.7,.02,1.34,low);
 for(const z of [-.4,.1,.6])for(let i=0;i<5;i++)u.box(-1.14+i*.12,1.98,z,.05,.015,.3,black);
 for(const q of [-1,1]){
  for(const x of [-1.14,-.62]){u.box(x,1.47,q*1.055,.48,.62,.02,q>0?lite:paint);u.box(x+.17,1.47,q*1.075,.05,.12,.02,black);for(const y of [1.28,1.66])u.box(x-.22,y,q*1.07,.04,.08,.03,iron)}
  for(let i=0;i<8;i++)u.box(-1.17,1.27+i*.055,q*1.072,.28,.022,.02,black,q*.5);
  u.box(-.6,1.24,q*1.068,.3,.07,.008,rust);u.box(-.94,1.7,q*1.068,.05,.13,.008,rust)
 }
 u.turned(-1.12,.72,[[1.9,.1],[1.96,.1],[1.96,.07],[2.38,.07],[2.4,.05],[2.3,.045]],0x5a4436,12);u.box(-1.15,2.4,.72,.17,.02,.15,0x6a4b36,0,0,.45);
 u.turned(-.66,.74,[[1.9,.06],[2.06,.06],[2.06,.13],[2.12,.14],[2.24,.14],[2.29,.09],[2.3,.001]],0x34332e,14);
 // Fuel and oil tanks on the right, stepped, with caps, tread plate and a tool box.
 u.box(.02,1.45,.75,.68,.7,.62,paint);u.box(.02,1.82,.75,.7,.04,.64,lite);u.box(.72,1.3,.75,.7,.4,.62,paint);u.box(.72,1.52,.75,.7,.04,.62,iron);u.box(1.14,1.2,.75,.14,.22,.6,low);
 for(let i=0;i<6;i++)for(let j=0;j<4;j++)u.box(.46+i*.1,1.545,.52+j*.15,.05,.012,.018,worn,0,(i+j)%2?.8:-.8);
 u.turned(-.1,.62,[[1.84,.07],[1.92,.07],[1.93,.001]],black,12);u.turned(.18,.88,[[1.84,.055],[1.9,.055],[1.91,.001]],0xa8432c,12);
 u.box(.02,1.47,1.065,.56,.5,.015,low);u.box(.18,1.52,1.078,.04,.2,.012,shine);u.box(.72,1.3,1.065,.56,.26,.015,low);u.box(.72,1.38,1.08,.12,.04,.02,black);u.box(-.14,1.27,1.075,.2,.08,.008,rust);
 for(const [a,b] of [[[1.02,1.52,1.02],[1.02,2.12,1.02]],[[1.02,2.12,1.02],[.3,2.36,1.02]],[[.3,2.36,1.02],[-.28,2.36,1.02]],[[-.28,2.36,1.02],[-.28,1.84,1.02]],[[.33,1.82,1.02],[.33,2.35,1.02]]])u.bar(a,b,.035,black);
 // Cab: posts, sills and roof round real glass, with the seat and levers inside.
 const x0=-.24,x1=1.2,z0=-1.07,z1=-.2,sill=1.62,eave=2.62,nose=1.06,post=(a,b,w=.07)=>u.bar(a,b,w,paint);
 u.box((x0+x1)/2,1.14,(z0+z1)/2,x1-x0,.08,z1-z0,black);u.box(x0+.03,1.4,(z0+z1)/2,.06,.5,z1-z0,paint);u.box(x1-.03,1.27,(z0+z1)/2,.06,.24,z1-z0,paint);
 for(const z of [z0,z1]){u.box(.28,1.38,z,1,.48,.05,paint);u.box(.95,1.27,z,.46,.24,.05,paint);u.box(.28,sill,z,1,.05,.07,low);for(const [x,y,e] of [[x0+.03,1.6,x0+.03],[.34,1.6,.34],[x1-.03,1.36,nose]])post([x,y,z],[e,eave,z]);post([x0,eave,z],[nose,eave,z])}
 for(const [x,y] of [[x0+.03,eave],[nose,eave],[x1-.03,1.4]])post([x,y,z0],[x,y,z1]);post([1.13,2.0,z0],[1.13,2.0,z1],.04);
 u.loft([[eave+.01,.03],[eave+.08,.05],[eave+.13,-.02],[eave+.14,-.12]].map(([y,k])=>[[x0-k,z0-k],[x0-k,z1+k],[nose+k*1.6,z1+k],[nose+k*1.6,z0-k]].map(([x,z])=>V3(x,y,z))),i=>i>1?lite:paint);
 u.box(.4,eave+.15,-.63,.56,.03,.5,low);for(const z of [-.95,-.32]){u.box(nose+.02,eave+.2,z,.1,.12,.15,black);u.box(nose+.075,eave+.2,z,.012,.09,.12,0xfff2c8)}u.turned(.02,-.82,[[eave+.14,.07],[eave+.18,.07],[eave+.18,.05],[eave+.29,.045],[eave+.31,.001]],0xe0862a,12);
 const pane=(a,b,c,d,t=glass)=>clear.quad(V3(...a),V3(...b),V3(...c),V3(...d),t);
 pane([1.17,1.42,z0+.04],[1.17,1.42,z1-.04],[nose,eave-.04,z1-.04],[nose,eave-.04,z0+.04]);pane([1.165,1.5,-.62],[1.165,1.5,-.5],[1.075,2.5,-.36],[1.075,2.5,-.48],shine);
 pane([x0+.02,1.68,z0+.05],[x0+.02,1.68,z1-.05],[x0+.02,eave-.05,z1-.05],[x0+.02,eave-.05,z0+.05]);
 for(const z of [z0,z1]){const o=z===z0?-.006:.006;pane([-.17,1.66,z],[.3,1.66,z],[.3,eave-.04,z],[-.17,eave-.04,z]);pane([.38,1.42,z],[1.13,1.42,z],[nose-.03,eave-.04,z],[.38,eave-.04,z]);pane([.55,1.6,z+o],[.66,1.6,z+o],[.92,2.5,z+o],[.81,2.5,z+o],shine)}
 u.box(.2,1.42,-.63,.44,.14,.44,0x3b3a34);u.box(.2,1.54,-.63,.46,.1,.46,0x57503f);u.box(-.03,1.86,-.63,.11,.6,.44,0x5f5745,0,0,.12);u.box(-.08,2.24,-.63,.09,.16,.26,0x57503f,0,0,.12);
 for(const z of [-.93,-.33]){u.box(.24,1.64,z,.46,.12,.11,black);u.bar([.42,1.7,z],[.45,1.9,z],.022,iron);u.geo(sceneryBall,.45,1.92,z,.035,.045,.035,black)}for(const z of [-.72,-.55]){u.bar([.82,1.2,z],[.9,1.72,z],.025,iron);u.box(.8,1.22,z,.2,.03,.1,iron)}
 u.box(1.02,1.62,-.3,.1,.26,.12,iron);u.box(.965,1.66,-.3,.012,.13,.09,shine);u.bar([1.19,1.44,-.85],[1.1,2.35,-.55],.018,black);u.box(1.18,1.4,-.85,.05,.05,.07,black);
 u.box(.42,1.72,z0-.035,.13,.04,.03,black);u.bar([.3,1.72,z0-.05],[.3,2.4,z0-.05],.028,black);u.box(.62,1.36,z0-.03,.42,.03,.02,low);u.bar([1.13,2.05,z0],[1.3,2.16,z0-.2],.025,black);u.box(1.31,2.2,z0-.22,.04,.27,.17,black);u.box(1.285,2.2,z0-.22,.01,.22,.13,0x8fa9ad);

 // Boom: a bent box section between the cab and the tanks, plated along both edges.
 const bz=.13,spine=[[.92,1.38,.3],[1.3,2.08,.4],[1.72,2.66,.48],[2.24,3.0,.5],[2.9,3.05,.42],[3.72,2.86,.26]],edge=side=>spine.map(([x,y,h],i)=>{const [a,b]=[spine[Math.max(0,i-1)],spine[Math.min(5,i+1)]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [x-side*h/2*(b[1]-a[1])/l,y+side*h/2*(b[0]-a[0])/l]}),over=edge(1),under=edge(-1);
 u.loft(spine.map((_,i)=>[[...over[i],bz+.13],[...over[i],bz-.13],[...under[i],bz-.13],[...under[i],bz+.13]].map(p=>V3(...p))),(i,j)=>j===0?lite:j===2?dark:paint);
 for(const line of [over,under])for(let i=1;i<6;i++){const a=line[i-1],b=line[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);u.box((a[0]+b[0])/2,(a[1]+b[1])/2,bz,l+.03,.03,.33,line===over?lite:low,0,0,Math.atan2(b[1]-a[1],b[0]-a[0]))}
 for(const z of [bz-.2,bz+.2]){slab(u,[[.62,1.1],[1.22,1.1],[1.06,1.5],[.84,1.52]],z-.025,z+.025,low);u.box(2.48,3.02,z+(z>bz?-.066:.066),.56,.12,.008,black)}
 for(const [x,y,r] of [[.92,1.38,.1],[2.08,2.88,.09],[3.72,2.86,.11]])drum(u,x,y,bz,[[-.25,r*.7],[-.25,r],[.25,r],[.25,r*.7]],iron,12);
 for(const z of [bz-.23,bz+.23])ram([1.2,1.2],[2.08,2.88],z,.13,.56);
 // Dipper arm with its ram on the boom's back, then the bucket ram and linkage.
 slab(u,[[3.46,3.3],[3.66,3.4],[3.95,3.0],[4.36,1.12],[4.3,.98],[4.16,1.0],[3.6,2.74]],bz-.1,bz+.1,paint,lite);
 for(const z of [bz-.115,bz+.115])slab(u,[[3.5,3.26],[3.66,3.34],[3.9,2.94],[3.72,2.66],[3.62,2.8]],z-.015,z+.015,low);
 for(const z of [bz-.09,bz+.09])slab(u,[[2.0,3.18],[2.36,3.24],[2.24,3.46],[2.12,3.46]],z-.02,z+.02,low);ram([2.18,3.39],[3.58,3.31],bz,.14,.6);drum(u,3.58,3.31,bz,[[-.16,.06],[.16,.06]],iron,10);
 for(const z of [bz-.07,bz+.07])slab(u,[[3.88,3.02],[4.0,2.72],[4.16,2.86],[4.1,2.96]],z-.02,z+.02,low);ram([4.09,2.87],[4.55,1.42],bz,.11,.6);
 for(const z of [bz-.14,bz+.14]){u.bar([4.55,1.42,z],[4.27,1.36,z],.07,iron);u.bar([4.55,1.42,z],[4.52,1.0,z],.07,iron)}
 for(const [x,y] of [[4.27,1.36],[4.55,1.42],[4.25,1.04],[4.52,1.0]])drum(u,x,y,bz,[[-.19,.05],[.19,.05]],worn,10);
 // Bucket: rolled back plate, cheeks, wear strips, side cutters and five worn teeth.
 const shell=[[4.12,.98],[4.4,1.0],[4.66,.9],[4.82,.68],[4.84,.44],[4.72,.22],[4.5,.09],[4.2,.06],[3.92,.08]],w=.42,steel=0x67625a;
 for(let i=1;i<shell.length;i++){const [a,b]=shell[i-1],[c,d]=shell[i],t=i<3?low:i<5?steel:worn,l=Math.hypot(c-a,d-b);u.box((a+c)/2,(b+d)/2,bz,l+.02,.04,w*2,t,0,0,Math.atan2(d-b,c-a));if(i>3)for(const z of [-.24,0,.24])u.box((a+c)/2,(b+d)/2,bz+z,l+.02,.075,.06,iron,0,0,Math.atan2(d-b,c-a))}
 for(const q of [-1,1]){const z=bz+q*w;slab(u,shell,z-.02,z+.02,steel,worn);slab(u,[[3.9,.06],[4.14,.94],[4.22,.9],[4.02,.1]],z-.035,z+.035,worn);for(const [x,y] of [[4.0,.32],[4.08,.6]])u.box(x+.04,y,z+q*.04,.04,.04,.02,black)}
 for(const z of [bz-.13,bz+.13])slab(u,[[4.12,.96],[4.18,1.14],[4.6,1.1],[4.66,.9]],z-.025,z+.025,low);
 for(let i=0;i<5;i++){const z=bz-.36+i*.18;u.box(3.88,.085,z,.16,.07,.1,iron,0,0,-.05);slab(u,[[3.82,.12],[3.82,.045],[3.66,.04]],z-.035,z+.035,0xa19c90)}
 u.box(4.29,.18,bz,.5,.14,w*1.9,0x7a6446);for(let i=0;i<9;i++)u.geo(sceneryBall,4.1+.42*u.roll(),.26+.05*u.roll(),bz-.33+.66*u.roll(),.09,.06,.09,i%2?0x8d8070:0x7a6446,u.roll()*3);
 // Hoses clipped along the boom and looped over the joint, plus a boom lamp.
 const hose=(points,w=.03)=>{for(let i=1;i<points.length;i++)u.bar(points[i-1],points[i],w,black)};
 for(const [k,z] of [[.03,bz-.05],[.03,bz+.05],[.03,bz+.1]])hose([[.5,1.3,z],[.66,1.62,z],...over.slice(1,5).map(([x,y])=>[x-.01,y+k,z]),[3.3,3.13,z]]);
 for(const z of [bz-.05,bz+.05])hose([[3.3,3.13,z],[3.5,3.5,z],[3.74,3.56,z],[3.98,3.34,z],[4.05,3.02,z]]);
 for(const i of [1,2,3,4])u.box(over[i][0]-.01,over[i][1]+.035,bz+.03,.06,.05,.24,iron,0,0,[1,.8,.35,-.05][i-1]);
 for(const q of [-1,1])hose([[.6,1.16,bz+q*.1],[.92,1.12,bz+q*.24],[1.3,1.36,bz+q*.31]]);
 u.box(1.98,2.62,bz+.2,.12,.1,.1,black,0,0,.7);u.box(2.03,2.58,bz+.2,.02,.08,.08,0xfff2c8,0,0,.7);
 u.mesh(top).name='Vehicle excavator';paintedGlass(clear.build(),top);return top
}
// A timber observation post. Three soldiers fit behind its rail.
function lookout(x,z,name='Road overlook'){
 const g=site(x,z,2.5,2.5,3.6);blocks.at(-1).open=true;const s=sculpt(9),wood=0x7a5a3c,lid=sculpt(10),floor=3.42;
 for(const a of [-1,1])for(const b of [-1,1])s.bar([a*1.25,0,b*1.25],[a*1.15,3.3,b*1.15],.2,wood);
 for(const a of [-1,1]){s.bar([a*1.22,.4,-1.2],[a*1.17,2.9,1.15],.09,0x8f6d4a);s.bar([-1.2,.4,-1.22],[1.15,2.9,-1.17],.09,0x8f6d4a)}
 s.box(0,3.3,0,3,.14,3,0x8d6b47);for(let i=0;i<8;i++)s.box(-1.33+i*.38,3.39,0,.34,.05,2.95,i%2?0x9a7650:0x84623f);
 // Boards on three sides. The fourth has a gap at the head of the ladder.
 for(let i=0;i<4;i++){const a=i*Math.PI/2;for(const y of [3.62,3.9,4.14])for(const [u,w] of i?[[0,2.9]]:[[-.93,1.04],[.93,1.04]])s.box(1.42*Math.sin(a)+u*Math.cos(a),y,1.42*Math.cos(a)-u*Math.sin(a),w,.2,.08,[0x5e6a4a,0x6a7551,0x566244][Math.round(y*7)%3],0,a,0)}
 for(let i=0;i<4;i++){const a=i*Math.PI/2;for(let j=0;j<(i?4:2);j++)s.geo(sceneryBall,1.42*Math.sin(a)+(i?-1.05+j*.7:j?.95:-.95)*Math.cos(a),4.3,1.42*Math.cos(a)-(i?-1.05+j*.7:j?.95:-.95)*Math.sin(a),.34,.1,.16,j%2?0xb39c6c:0xa58e60,0,a,0)}
 for(const a of [-1,1])for(const b of [-1,1])lid.bar([a*1.38,3.4,b*1.38],[a*1.38,5.62,b*1.38],.1,wood);
 for(const q of [-1,1])lid.box(0,5.8,q*.86,3.5,.09,1.9,0x5b6357,q*.24);for(let i=0;i<8;i++)for(const q of [-1,1])lid.box(-1.6+i*.457,5.86,q*.86,.05,.05,1.88,0x6d766a,q*.24);
 for(let i=0;i<11;i++)s.box(0,.3+i*.29,1.66-i*.012,.58,.05,.07,wood);for(const q of [-.3,.3])s.bar([q,0,1.7],[q,4.35,1.52],.07,wood);
 // A big spotting telescope on a wooden tripod, pale with a glass front so nobody takes it for a gun.
 {const px=1.02,pz=-1.02,at=(t,h=0)=>[px+.2*t,4.62+.09*t+h,pz-.6*t],pale=0xd9d0b4,black=0x25282a,brass=0xb98d3c;
  for(let i=0;i<3;i++){const a=.35+i*2.094,e=[px+.27*Math.sin(a),3.42,pz+.27*Math.cos(a)];s.bar([px,4.4,pz],e,.05,0x9a6f41);s.box(e[0],3.44,e[2],.08,.05,.08,black)}
  s.rod(px,4.42,pz,.14,.09,black);s.box(px,4.5,pz,.09,.12,.12,brass);
  s.bar(at(-.5),at(.42),.17,pale);s.bar(at(.4),at(.78),.24,pale);s.bar(at(.76),at(.82),.27,black);s.bar(at(.815),at(.83),.21,0x7fb4c4);
  for(const t of [-.12,.2])s.bar(at(t),at(t+.05),.2,black);s.bar(at(-.5),at(-.62),.11,black);s.bar(at(-.6),at(-.72,.05),.09,brass);s.bar(at(-.3,.13),at(.05,.13),.05,black);s.bar([px-.13,4.6,pz+.12],[px+.13,4.6,pz+.12],.045,brass)}
 // An ammunition crate.
 s.box(-1.1,3.56,1.08,.5,.3,.32,0x5b6444);s.mesh(g);
 const cap=new T.Group();lid.mesh(cap);g.add(cap);cap.traverse(m=>{if(m.isMesh)m.material=m.material.clone()});
 const tower=addTower({name,base:0,gap:.58,guard:.6,yaw:Math.PI,away:V(0,1),block:blocks.at(-1),
  way:[{p:V(x,z+2.2)},{p:V(x,z+2,floor),ladder:true},{p:V(x,z+.9,floor)}],
  spots:[V(x+.62,z-.62,floor),V(x-.68,z-.62,floor),V(x+.68,z+.6,floor)],
  boxes:[new T.Box3(V(x-1.6,z-1.6,3.1),V(x+1.6,z+1.6,5.9)),new T.Box3(V(x-.7,z+1.2),V(x+.7,z+2.5,3.3))]});
 cap.traverse(m=>{if(m.isMesh)tower.roof.push(m)});return tower
}
// The switchyard is the only defensible patch of level ground between three passes.
function baseMission(){
 const hub=V(0,4.7),radius=2.2,caches=[],drops=[],wheels=[];
 let deadline=116,shown=false,late=0;
 const waves=[
  [16,'North road',{N:'rrrrr'}],
  [39,'West pass',{W:'rrgrr',N:'rr'}],
  [62,'Both flanks',{W:'grrr',E:'rrgrr'}],
  [87,'Armor north + both flanks',{N:'trrr',E:'rrgr',W:'rgrr'}]
 ];
 const gates={N:[-8.6,-46.5],W:[-46.5,-6.2],E:[46.5,5.2]};
 // Prints lead from the raided cache through the timber to whatever took the supplies.
 const den=[-40,-38],prints=[[-19.6,-6.6],[-21.6,-9.6],[-20.4,-13],[-22.4,-16.4],[-20.8,-20.5],[-21.4,-25],[-23,-29.6],[-22.4,-34],[-26,-37.6],[-31,-36.8]];
 const roster=[['rifle','Rifle',2,4],['medic','Medic',3,5],['gunner','Gunner',4,6],['bazooka','Demolitions',5,7]];
 let probed=false,lurkers=[],credits=6,wave=0,breach=0,losing=false,queue=[],armor=false,door,dish,beacon,zone,signal=0,convoy,departed,stash,board,hermit,overlook,spotted=false,serial=0,fallen=0,calls=0;
 const radio=[[27,'Convoy: “Three trucks, no headlights. Tell us where the road is.”'],[51,'Convoy: “Past the washout. That was close.”'],[76,'Convoy: “We can see your dish from here. Keep talking.”'],[107,'Convoy: “Last bend. Clear the yard!”']];
 // Three passes climb out of the yard. The convoy road runs behind the barracks.
 const convoyZ=x=>21+5*smooth((-12-x)/26)-4*smooth((x-13)/24);
 const convoyLine=x=>convoyZ(x)+(Math.abs(x)>40?5*Math.sin((Math.abs(x)-40)*.06):0);
 const routes=[
  routeLine([[0,13],[0,4],[1.5,-9],[3,-19],[-3,-30],[-9,-46],[-5,-66],[-16,-88],[-20,-118]],5,'dirt'),
  routeLine([[0,6],[-11,4.5],[-20,-1],[-33,-7],[-50,-6],[-66,-14],[-88,-10],[-120,-20]],4.6,'dirt'),
  routeLine([[0,6],[11,4.5],[20,8],[33,9.5],[47,5],[62,8],[84,-2],[118,2]],4.6,'dirt'),
  // The convoy leaves this way, so it stays clear.
  {open:true,...routeLine(Array.from({length:44},(_,i)=>{const x=i*5.6-120;return [x,convoyLine(x)]}),5.2,'gravel')},
  routeLine([[-9.6,21.5],[-10.6,15],[-10.2,8],[-14,2.6]],3,'dirt')
 ];
 function landscape(){
  onGround(()=>{
   dc.fillStyle='#a4997c';dc.beginPath();for(const [x,z] of [[-7,1.4],[7,1.4],[7,18.2],[-7,18.2]])dc.lineTo(x,z);dc.fill();
   dc.strokeStyle='#6f6351';dc.lineWidth=.04;
   for(let i=-6;i<=6;i+=2){dc.beginPath();dc.moveTo(i,2);dc.lineTo(i,18);dc.moveTo(-6.6,i+10);dc.lineTo(6.6,i+10);dc.stroke()}
   for(let i=0;i<7000;i++){dc.fillStyle=i%2?'#ffe6b528':'#271c122a';dc.fillRect(rand()*13.9-7,rand()*16.7+1.4,.08+rand()*.19,.08)}
   // Painted stand-off lines at the entrances and a faded muster stencil.
   dc.fillStyle='#fed59898';
   for(let i=0;i<13;i++){dc.fillRect(-4.4+i*.7,10.65,.46,.18);dc.fillRect(-2.45+i*.39,-.23,.23,.11)}
   dc.font='bold 1.1px Arial';dc.textAlign='center';dc.fillText('S  /  05',0,11.94);
   // Spoil and tyre ruts around the old quarry.
   for(let i=0;i<60;i++){dc.fillStyle=i%2?'#7e6f5722':'#c4ae8426';dc.beginPath();dc.ellipse(22+7*Math.sin(i*3.1),-18+6*Math.cos(i*5.3),1+i%4*.6,.6+i%3*.4,i,0,7);dc.fill()}
  })
 }
 // The map editor's copies stay shut. The one in the yard can be walked into, and recruits step out of it.
 function barracks(x=0,z=15,open=false){
  const house=open&&openShell('BARRACKS',x,z,8,4,{heights:[2.5],outer:0x8f955c,inner:0xb7b58d,doors:[{c:0,w:1.2,top:2.1,side:'B',color:0x624834},{c:0,w:1.2,top:2.1,color:0x79553d}]}),hut=open?house.H.roof:site(x,z,8,4,3.3);
  const part=(x,z,y,w,d,h,c,g=box)=>open&&y<2.49&&g===box?house.skin.box(x,y,z,w,h,d,c):prop(x,z,y,w,d,h,c,g,hut);
  part(0,0,.18,8.3,4.2,.36,0x716957);
  part(0,0,1.33,8,4,2.32,0x8f955c);
  for(const s of [-1,1]){
   part(0,s*1.03,2.81,8.54,2.31,.12,0x35453e).rotation.x=s*.36;
   for(let i=-4;i<=4;i++)part(i,s*1.03,2.88,.068,2.31,.064,0x667467).rotation.x=s*.36;
   for(let i=-3;i<=3;i++)part(i,s*2,1.29,.14,.11,2.36,0x565439);
   for(const x of [-2.5,2.5]){
    if(open){house.L.window(s>0?'F':'B',x,1.55,1.6,.86,{frame:0x534935,bars:3});continue}
    part(x,s*2.05,1.49,1.86,.1,1.07,0x534935);
    part(x,s*2.11,1.49,1.69,.06,.86,0xf8cb77);
    for(let j=-1;j<=1;j++)part(x+j*.43,s*2.15,1.49,.05,.054,.93,0x584a34);
    part(x,s*2.15,1.53,1.71,.062,.055,0x584a34)
   }
  }
  if(!open)part(0,-2.06,1.24,1.65,.12,2.38,0x232926);
  part(0,-2.23,.1,1.9,.62,.2,0x77715a);
  part(0,.03,3.26,8.62,.17,.14,0x292f2c);
  part(3.45,.12,3.38,.31,.31,1.6,0x363d33,pole);
  part(3.45,.12,4.19,.44,.44,.13,0x575e53,pole);
  for(let j=0;j<4;j++)part(0,0,2.56+j*.18,7.98,3.33-j,.16,0x677147);
  if(!open)part(0,2.1,1.21,1.7,.12,2.34,0x43362b);
  if(!open)for(const x of [-.38,.38]){
   part(x,2.18,1.21,.72,.06,2.21,0x79553d);
   part(x*.45,2.24,1.22,.07,.1,.29,0xc78d54)
  }
  for(let j=-2;j<=2;j++)part(4.08,j*.61,.86,.11,.47,1.58,0x596045);
  signBoard(open?house.L.groups.F:hut,'BARRACKS',0,2.25,2.37,3.24,'#823625');
  if(open){
   const {H,L}=house,X=4-wallThick,Z=2-wallThick,F=furnish(L),px=1.3,room=F.room(-X,px-.07,-Z,Z),wash=F.room(px+.07,X,-Z,Z);
   F.split(false,px,-Z,Z,0xb7b58d,[{c:0,way:-1}]);L.floor([0x8f6a42,0x86623c,0x98734a],-X,px,-Z,Z,.28,1.7);L.floor([0xdfe6e0,0x8fb0ae],px,X,-Z,Z,.4,.4);
   F.line(room,'L',[['bunk'],['bunk',0x6a5a42],['bunk',0x7d3f35]]);F.line(room,'F',[['stand']]);F.line(wash,'R',[['toilet'],['basin'],['lockers',3,0x5b6a4a]]);
   batchParts(hut);finishHouse(H)
  }else{batchParts(hut);door=part(0,-2.16,1.23,1.52,.1,2.22,0x624834)}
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
 // Close timber in the northwest, thinner everywhere else past the yard. The prints and the last look at the den stay clear.
 function timber(){
  const roll=sceneryRandom(48),line=new T.CatmullRomCurve3([...prints,den].map(([a,b])=>V(a,b))).getPoints(90),put=[];
  for(let i=0;i<5000&&put.length<190;i++){
   const x=(roll()-.5)*92,z=(roll()-.5)*92,wood=x<-12&&z<-10,p=V(x,z);
   if(!wood&&(Math.max(Math.abs(x),Math.abs(z))<34||x>10&&z<-6&&roll()<.6)||nearRoute(routes,x,z)<1.6||D(p,V(...den))<3||line.some(q=>D(q,p)<(z>q.z?2.3:1.5))
    ||put.some(q=>D(q,p)<(wood?2.9:5))||blocks.some(b=>Math.abs(b.x-x)<b.w/2+1.3&&Math.abs(b.z-z)<b.d/2+1.3))continue;
   put.push(p);fieldProp('tree',x,z)
  }
 }
 function build(){
  landscape();barracks(0,15,true);
  // The west side is wooded. The east side was cut back for a quarry.
  for(const [x,z] of [[-18,15],[-21,18],[-15,17],[-25,14],[-28,19],[-31,12],[-23,9],[-29,6],[-17,-9],[-22,-12],[-26,-9],[-20,-16],[-14,-14],[-29,-15],[-31,-21],[-24,-22],[-17,-22],[-12,-25],[-27,-28],[-19,-30],[-13,-18],[-32,1],
   [14,-6],[10,-14],[31,1],[29,-4],[19,14],[25,13],[29.6,13.3],[16,17],[12,-27],[17,-31],[27,-30],[8,-32],[-6,-14],[32.6,-10.4],[-23.6,-25.4],[-26.2,-27.2],[-29.6,-26.6],[-30.4,-21.4],[-29,-18.6]])if(!blocks.some(b=>Math.hypot(b.x-x,b.z-z)<1.5))fieldProp('tree',x,z);
  for(const [x,z] of [[-12,-6],[-16,11],[-25.4,.8],[8,-8],[15,-1.5],[12,14.5]])fieldProp('rock',x,z);
  for(const [x,z,w,d,h] of [[24,-22,9,5,3.4],[18,-24,4,6,2.6],[29,-17,5,8,3],[21,-13,3.4,2.6,1.7],[-32,-29,6,6,3.4],[-16,-33,5,3,2.4],[33,24,5,7,3],[-32,31.6,5,4,2.6]])outcrop(x,z,w,d,h,0x8d8070);
  for(const [x,z,w,d,h] of [[38,-34,7,6,3.6],[43,-14,4,7,2.8],[-41,38,6,5,3],[24,40,7,4,2.6],[8,-42,5,4,2.4]])outcrop(x,z,w,d,h,0x8d8070);
  for(const [x,z] of [[-2,-37],[-16,-40],[-37,-10.5],[-39,-2],[38,1],[40,10.4]])fieldProp('rock',x,z);
  timber();
  overlook=lookout(16.5,1.9);
  for(const [x,z,turn] of [[-5.9,5.65,1],[6.1,4.6,1],[.4,1.35,0],[-9.6,12.6,1],[9.4,13,1],[-13,.4,1],[13,9.6,1],[-2.5,-11.5,0],[5.4,-15,0]])fieldProp('sand',x,z,turn);
  fieldProp('crate',-7.9,11);fieldProp('crate',8.2,9.4);fieldProp('drum',6.7,12);fieldProp('drum',-6.4,11.4);fieldProp('drum',9.7,9.5);
  fieldProp('fuel',-15,5.4);fieldProp('fuel',14.4,2.6);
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
  fieldProp('van',-14,8.8,1);
  // Quarry plant left behind when the fort was built.
  const swing=-.35;excavator(site(24.5,-9.5,4,2.4,2.8),swing);
  blocks.push({x:24.5+4.3*Math.cos(swing),z:-9.5-4.3*Math.sin(swing),w:1,d:1,h:1});
  zone=fieldZone(hub.x,hub.z,radius);
  // The uplink itself: a field set, a lamp and a map on a folding table in the middle of the ring.
  const desk=site(hub.x,hub.z,1.3,.7,.95),t=sculpt(29);
  for(const x of [-.56,.56])for(const z of [-.27,.27])t.bar([x,0,z],[x*.94,.72,z*.94],.045,0x3b3a30);
  t.box(0,.75,0,1.3,.06,.7,0x86683f);t.box(0,.7,0,1.2,.06,.6,0x5b4a31);
  t.box(-.3,.97,.08,.56,.38,.36,0x4f5a3a);t.box(-.3,.97,-.11,.5,.32,.02,0x2b3127);
  for(const [x,y] of [[-.44,1.03],[-.3,1.03],[-.44,.91]])t.rod(x,y,-.13,.075,.04,0xc9c3ae,Math.PI/2);
  t.box(-.17,.92,-.125,.14,.1,.02,0xd7b04a);t.bar([-.5,1.15,.18],[-.62,2.9,.24],.024,0x23271f);
  t.box(.32,.785,-.02,.52,.012,.46,0xe6dcb8);t.box(.32,.793,-.05,.05,.01,.38,0xb5352a,0,.5);t.rod(.55,.83,.22,.09,.1,0xc9d2cc);
  t.bar([-.02,.8,.12],[.13,.8,.24],.05,0x1f231c);t.mesh(desk);desk.name='Uplink radio';
  prop(-.17,-.13,1.06,.07,.03,.07,ivory,ball,desk).material=beacon.material;
  // Something from the timber line has been at the stores.
  hermit=sasquatch(...den,prints,[[-43,-38.6],[-47,-38.2],[-51.4,-40.6],[-57,-46.6],[-64,-51],[-72,-52.6],[-81,-55],[-97,-57.6]])
 }
 function deploy(){
  speak(fieldUnit('commander',0,6.2),'Our trucks are crossing the pass blind. This uplink is their eyes. Nobody touches it.',6);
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
  const order=queue[0];
  if(!order||order.ready>clock)return;
  // Out through the door from the bunks, or from the yard if somebody is standing in there.
  const [x,z]=[[0,14.2],[0,15.2],...[0,-1,1,-2,2,-3,3,-4,4].map(x=>[x,12])].find(([x,z])=>!hit(x,z)&&!units.some(u=>alive(u)&&D(u.p,V(x,z))<.9))||[];
  if(x===undefined)return;
  const u=fieldUnit(order.role,x,z);
  if(armor){u.hp+=30;u.max+=30}
  queue.shift();
  u.path=route(u.p,V((units.length%5-2)*1.25,9.4));
  speak(u,'Ready for orders!',2);refresh()
 }
 function attack([,name,lanes]){
  say('Contact! '+name);
  for(const [lane,roster] of Object.entries(lanes)){
   const side=lane==='E'?1:lane==='W'?-1:0;
   [...roster].forEach((type,i)=>{
    const offset=(i-(roster.length-1)*.5)*1.25;
    const [ex,ez]=gates[lane];
    const u=fieldUnit(type==='t'?'tank':type==='g'?'gunner':'rifle',side?ex:ex+(type==='t'?0:offset),side?ez+offset:ez+(type==='t'?2:0),true,-side*Math.PI/2);
    const tx=side*1.8+offset*.4,tz=offset*.35-(side?0:1.4),near=Math.min(1,(radius-.3)/Math.hypot(tx,tz)),target=[tx*near,hub.z+tz*near];
    const approach=side?[side*9,5+offset]:[offset+.8,-6];
    const flank=side?[side*6,offset<0?1.7:9.25]:[offset<0?-3.65:3.65,.5];
    patrolUnit(u,type==='t'?[[2,-17],[.8,-4]]:type==='g'?[approach]:[approach,flank,target],false)
   })
  }
 }
 // The first of every three fallen leaves a crate, wherever it falls and whoever
 // is watching. A teal ring keeps it easy to find in the dark.
 function drop(p){
  if(fallen++%3)return;
  const drop=fieldCase(p.x,p.z,false,true);drop.name='Dropped supplies';
  drop.ring=fieldZone(p.x,p.z,.75,0x57e9cb);drops.push(drop)
 }
 const friends0=()=>team().find(u=>u!==ridge.hero);
 function roll(){
  const t=clock-departed;let gone=true;
  for(const [i,car] of convoy.children.entries()){
   const x=t*9-23-i*8.8;car.visible=x<112;if(!car.visible)continue;gone=false;
   const h=x=>horizon.outside(x,convoyLine(x))>0?horizon.surface(x,convoyLine(x))+.04:0;
   car.position.set(x,h(x),convoyLine(x));car.rotation.order='YZX';
   car.rotation.y=-Math.atan2(convoyLine(x+1)-convoyLine(x-1),2);car.rotation.z=Math.atan2(h(x+1.6)-h(x-1.6),3.2)+.008*Math.sin(t*7+i*2);car.rotation.x=.011*Math.sin(t*5.3+i)
  }
  if(!gone)for(const w of wheels)w.rotation[w.userData.axis||'z']=-t*9/.564
 }
 // The dish keeps turning and whatever lives in the timber goes about its night.
 function life(dt){dish.rotation.y=departed?0:Math.sin(clock*.83)*1.17;hermit.update(dt,ended||operation.cinematic?[]:team())}
 function tick(dt){
  // The attacks and the convoy wait for the scene.
  if(!shown){shown=true;if(sceneOn('bazooka'))return armorScene(t=>{for(const row of [...waves,...radio])row[0]+=t;deadline+=t;late=t;speak(ridge.hero,'Our trucks are crossing the pass blind. This uplink is their eyes. Nobody touches it.',6)})}
  if(!board&&typeof Image!=='undefined'){board=musterBoard({roster,waves,deadline,buy:order,recruit:role=>roster.find(r=>r[0]===role)[1]});board.shoot()}
  board?.update({credits,queue,armor,wave});
  if(operation.cinematic){
   const t=clock-departed;
   roll();life(dt);
   if(t>1)focus.x=13*smooth((t-1)/5);
   if(t>6.1)fieldWin('Convoy through the pass');
   return
  }
  const friends=team();
  train(dt);
  if(calls<radio.length&&clock>=radio[calls][0])say(radio[calls++][1],4);
  if(!spotted&&clock>8+late){spotted=true;if(!overlook.riders.length){const u=friends.find(v=>v.role==='scout')||friends0();if(u)speak(u,'That overlook has a clear view of the east road. Right-click it and I will climb up.',6)}}
  if(hermit.update(dt,team())){credits+=3;say('It left the stolen crate. +3 supplies.',4);refresh()}
  dish.rotation.y=Math.sin(clock*.83)*1.17;
  stash();
  for(let i=drops.length-1;i>=0;i--){
   const g=drops[i];
   if(!g.opened&&!friends.some(u=>D(u.p,g.position)<1.35))continue;
   g.opened??=clock;openSupply(g,(clock-g.opened)*3);
   if(g.userData.contents.visible)continue;
   scene.remove(g.ring);drops.splice(i,1);credits++;say('Recovered +1 supply.');refresh()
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
  // On Hard, a small group probes from the southwest before the third attack.
  if(onHard()&&wave===2&&!probed&&clock>51+late){probed=true;say('Movement on the southwest road!');raidFrom(-46.6,27.6,[[-5,13],[-1.2,6.1],[-6,9]])}
  for(const u of lurkers)if(!u.patrol&&!u.path.length&&!u.watch&&!u.fleeing)u.watch=u.prone=true;
  if(wave<waves.length&&clock>=waves[wave][0]){
   attack(waves[wave++]);credits+=3;
   if(wave===3&&onHard()){
    raidFrom(-17,-46.4,[[-11,-9,'gunner'],[-13,-7]]);lurkers=units.slice(-2)
   }
   if(wave===1)speak(ridge.hero,'Get flak jackets early. Have a Demolitions Expert ready for wave four!',6)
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
    rangeView(V(0,20,1.25),15,-.37,44);
    convoy=site(0,0);wheels.length=0;
    for(let i=0;i<4;i++){
     const car=new T.Group();convoy.add(car);car.position.set(-23-i*8.8,0,convoyLine(-23-i*8.8));
     // The third is the big cargo truck. It is built facing -z, and its axles turn about x.
     if(i===2){const turn=new T.Group(),truck=cargoTruck(true,true);turn.rotation.y=-Math.PI/2;turn.add(truck);car.add(turn);for(const w of truck.userData.wheels){w.userData.axis='x';wheels.push(w)}continue}
     humvee(car,i===1?'cargo':'slant',[0x566443,0x5b6847,,0x52603f][i]);wheels.push(...car.userData.wheels)
    }
   }
  }else signal=0
 }
 function goal(){
  const next=waves[wave];
  const alert=losing?'Uplink falling! Enter the ring in '+Math.ceil(7-breach)+'s.':clock>=deadline?'The convoy is at the gate. Hold the ring clear for '+Math.ceil(3-signal)+'s to bring it through.':'Keep the SSF off the uplink until the convoy arrives. '+(next?'Wave '+(wave+1)+'/4 · '+next[1]+' in '+Math.ceil(next[0]-clock)+'s.':'Final wave!');
  return alert
 }
 function markers(){
  const list=[[hub.x,hub.z,losing?'STOP CAPTURE':'UPLINK']];
  for(const item of caches)if(item.mark.visible)list.push([item.p.x,item.p.z,'+3 SUPPLIES','#56e2ce']);
  if(wave<waves.length&&waves[wave][0]-clock<9)for(const lane in waves[wave][2]){
   const [x,z]=gates[lane];
   list.push([x,z,'INBOUND','#ff4e28',true])
  }
  return list
 }
 const tasks=()=>[{x:hub.x,z:hub.z,r:radius,act:'hold the uplink',who:()=>true,hold:true},...caches.filter(c=>c.mark.visible).map(c=>({x:c.p.x,z:c.p.z,r:2.2,act:'collect the supplies',who:()=>true})),...drops.map(g=>({x:g.position.x,z:g.position.z,r:1.35,act:'collect the supplies',who:()=>true}))];
 function objectives(){
  const collected=caches.filter(c=>c.collected).length;
  return {main:[['Keep the uplink on the air until the convoy arrives',clock>=deadline],
   ['Beat back four attacks · '+wave+'/4 so far',wave===4&&!units.some(u=>u.enemy&&alive(u))||departed],
   clock>=deadline&&['Hold the ring clear and bring the trucks through · 3 s',departed]],
   optional:[['Collect supply caches · '+collected+'/'+caches.length,collected===caches.length,caches.some(c=>c.crate.destroyed&&!c.collected)]]}
 }
 return {life,tasks,epilogue(){if(departed)roll()},syncSight(squad){hermit?.sync(squad)},drop,objectives,order,stock:()=>credits,queued:()=>queue,eggFound:()=>!!hermit?.found,hermit:()=>hermit,barracks,title:'Fort Switchback',brief:'The cargo we took back from Train 404 is crossing Switchback Pass tonight in three trucks. The road is washed out in places and the drivers are running without lights, so this uplink talks them through every bend. If it goes dark, we lose the convoy. Hold the yellow ring for just under two minutes while the SSF attacks four times. If they control it alone for seven seconds, the signal is cut. Recruits come out of the barracks behind you. Each attack brings three supplies, and the teal caches hold three more.',routes,region:'mountains',stone:0x85796a,paved:(x,z)=>Math.abs(x)<8&&z>1&&z<19,ground:0x8c8e56,build,deploy,tick,goal,markers}
}
