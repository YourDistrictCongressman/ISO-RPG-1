'use strict';
// Shore life for Last Tide: brown pelicans and crabs. Both join the awebos list, so clicks,
// bullets and blasts find them there. They make up their minds with their own dice. Their splashes
// and deaths use the shared effects, which can shift how a seeded battle plays out.
const shoreDice=sceneryRandom(404),between=(a,b)=>a+(b-a)*shoreDice();
const near1=(v,to,step)=>v+clamp(to-v,-step,step),turnTo=(yaw,to,step)=>yaw+clamp(Math.atan2(Math.sin(to-yaw),Math.cos(to-yaw)),-step,step);
// The closest living unit, and whether it is on the move.
function shoreVisitor(p,reach){
 let best=null,dist=reach;
 for(const u of units)if(alive(u)&&!u.dummy){const d=D(u.p,p)-(u.tank?1.6:0);if(d<dist){best=u;dist=d}}
 return best&&{u:best,d:dist,moving:best.moving||best.path?.length>0}
}
// White water where something goes in or comes out.
function plop(p,size=1){
 report('splash',p,'',Math.min(1.2,.5*size+.2));
 for(const k of [1,.55])shockRing(p.clone().setY(p.y-.26),k*size,0xe6f4f0);
 spray(p.clone().add(V(0,0,.08)),true,.75*size);
 // Sea water, not the toy blue of the water guns.
 if(!kids){const m=effects.at(-1).m,c=new T.Color();for(let i=0;i<m.count;i++)m.setColorAt(i,c.setHex(i%3?0xeaf6f3:0xa9cfcc).convertSRGBToLinear())}
}
// ---------------------------------------------------------------- Pelican
const pelicanPaint={back:0x6d6257,wing:0x7d7469,silver:0xa69e91,dark:0x2e2a28,belly:0x4c423b,nape:0x6e3420,white:0xf3ecdb,crown:0xf0d98c,bill:0xc9b38a,hook:0xd98a3a,pouch:0x8a6a4a,leg:0x2f3134};
let pelicanKit;
function pelicanParts(){
 if(pelicanKit)return pelicanKit;
 const c=pelicanPaint,P=(x,y,z)=>new T.Vector3(x,y,z),kit={};
 const down=(x,y,z,up)=>up>.15?[Math.sin(z*70)*Math.sin(x*60)>.35?c.silver:c.back,1]:up<-.35?c.belly:[c.back,.86];
 kit.body=skin('pelican body',[['e',0,0,.02,.15,.145,.27,.05],['e',0,.01,.18,.115,.115,.13,.07],['c',0,.02,-.2,.1,0,.045,-.36,.045,.07],['c',0,.03,.2,.085,0,.09,.29,.062,.05],...both([['e',.085,-.05,-.08,.06,.07,.11,.05]])],.02,down);
 kit.low=skin('pelican neck',[['c',0,0,0,.062,0,.24,0,.047,.03]],.013,(x,y,z,up,out)=>z>.012?c.white:c.nape);
 kit.high=skin('pelican throat',[['c',0,0,0,.048,0,.22,0,.043,.03]],.012,(x,y,z)=>y>.14||z>.008?c.white:c.nape);
 const h=sculpt(21);
 kit.skull=skin('pelican head',[['e',0,.012,.02,.05,.052,.078,.02],['c',0,.0,.06,.036,0,-.005,.12,.024,.02],['c',0,.03,-.045,.02,0,.045,-.085,.006,.02]],.0095,(x,y,z,up)=>up>.35&&z>-.05?c.crown:c.white);
 // A long flat upper bill with a ridge and a hooked nail.
 h.loft([[.1,.03,.024],[.2,.026,.017],[.34,.023,.012],[.45,.021,.01],[.485,.012,.012]].map(([z,w,t])=>[P(-w,-.012,z),P(-w*.6,t-.008,z),P(0,t,z),P(w*.6,t-.008,z),P(w,-.012,z)]),(i,j)=>i>3?c.hook:j===1||j===2?0xb8a079:c.bill);
 h.bar([0,.0,.475],[0,-.03,.492],.018,c.hook);
 for(const q of [-1,1]){h.geo(sceneryBall,q*.043,.022,.052,.012,.013,.013,0xe9dcc0);h.geo(sceneryBall,q*.05,.023,.054,.0075,.0085,.0085,0x17120f)}
 kit.bill=h.build();
 // The lower bill hangs from its own joint and carries the pouch.
 const j=sculpt(22),n=9;
 j.loft([[0,.03,.012],[.12,.027,.03],[.24,.022,.026],[.35,.014,.012],[.385,.004,.004]].map(([z,w,d])=>Array.from({length:n},(_,i)=>{const a=Math.PI*i/(n-1);return P(w*Math.cos(a),-d*Math.sin(a),z)})),(i,k)=>k===0||k===n-2?c.bill:c.pouch);
 kit.jaw=j.build();
 // Wings are built for the left side and mirrored. Two joints: shoulder and wrist.
 for(const q of [-1,1]){
  const a=sculpt(23),b=sculpt(24),f=sculpt(25),quill=(s,x0,z0,x1,z1,w,y,tone)=>{const d=P(x1-x0,0,z1-z0).normalize(),o=P(-d.z*w,0,d.x*w);s.quad(P(q*(x0-o.x),y,z0-o.z),P(q*(x0+o.x),y,z0+o.z),P(q*(x1+o.x*.55),y-.012,z1+o.z*.55),P(q*(x1-o.x*.55),y-.012,z1-o.z*.55),tone)};
  const slab=(s,rows,tone)=>s.loft(rows.map(([x,lead,trail,t])=>[P(q*x,0,lead),P(q*x,t,lead-.035),P(q*x,t*.7,(lead+trail)/2),P(q*x,0,trail),P(q*x,-t*.5,(lead+trail)/2)]),tone);
  slab(a,[[0,.1,-.1,.03],[.16,.115,-.12,.028],[.33,.135,-.12,.024],[.5,.12,-.11,.02]],(i,k)=>k===0?c.dark:k===1?c.back:k===2?c.silver:c.belly);
  for(let i=0;i<11;i++)quill(a,.02+i*.047,-.07,.015+i*.05,-.3+.02*Math.sin(i),.03,.006+.0012*i,i%2?c.dark:0x413a35);
  for(let i=0;i<9;i++)quill(a,.03+i*.056,-.02,.03+i*.058,-.19,.032,.016,i%2?c.silver:c.wing);
  slab(b,[[0,.12,-.1,.02],[.18,.1,-.07,.016],[.36,.045,-.03,.01],[.42,.01,-.02,.004]],(i,k)=>k===0?c.dark:k===1?c.back:k===2?c.wing:c.belly);
  for(let i=0;i<12;i++){const k=i/11;quill(b,.02+k*.36,-.05+.04*k,.03+k*.36+.3*k*k,-.3+.27*k**1.6,.029-.008*k,.004+.001*i,i%2?c.dark:0x38322e)}
  for(let i=0;i<7;i++)quill(b,.03+i*.05,-.0,.03+i*.056,-.16+.012*i,.03,.014,i%2?c.silver:c.wing);
  // The closed wing lies along the flank with the long quills crossed over the tail.
  for(let r=0;r<3;r++)for(let i=0;i<6;i++){const y=.055-.028*i+.01*r,x=.142-.012*Math.abs(i-2)+.006*r;f.geo(sceneryBall,q*x,y,.1-.14*r-.012*i,.012,.025,.11,r===2?c.dark:i%2?c.silver:c.wing,.12,q*-.12*r,0)}
  for(let i=0;i<4;i++)f.geo(sceneryBall,q*(.075-.008*i),.05+.012*i,-.32-.02*i,.012,.016,.15,c.dark,-.06,q*-.2,0);
  f.geo(sceneryBall,q*.13,.03,.15,.022,.07,.07,c.back);
  kit['in'+q]=a.build();kit['out'+q]=b.build();kit['shut'+q]=f.build();
  const l=sculpt(26);l.bar([0,.03,0],[0,-.17,.0],.03,c.leg);l.geo(sceneryBall,0,.02,0,.045,.06,.055,c.back);
  // All four toes are webbed.
  const heel=P(0,-.178,-.03),toes=[-.62,-.12,.34,.9].map((v,i)=>P(q*Math.sin(v)*.12,-.186,.02+Math.cos(v)*[.1,.125,.12,.05][i]));
  for(let i=0;i<4;i++)l.bar([0,-.17,0],toes[i].toArray(),.016,c.leg);for(let i=1;i<4;i++)l.tri(heel,toes[i-1],toes[i],0x3c3e42);
  kit['leg'+q]=l.build()
 }
 const t=sculpt(27);for(let i=-3;i<=3;i++)t.quad(P(i*.014-.02,.05,-.3),P(i*.014+.02,.05,-.3),P(i*.03+.018,.045-.004*Math.abs(i),-.47+.012*Math.abs(i)),P(i*.03-.018,.045-.004*Math.abs(i),-.47+.012*Math.abs(i)),i%2?c.back:c.dark);
 kit.tail=t.build();
 plantPaint();return pelicanKit=kit
}
function pelican(perch,shore,index){
 const kit=pelicanParts(),root=new T.Group(),body=new T.Group(),low=new T.Group(),high=new T.Group(),head=new T.Group(),jaw=new T.Group(),wings=[],shut=[],legs=[];
 const add=(parent,g,casts=true)=>{const m=new T.Mesh(g,sceneryPaint);m.castShadow=casts;m.receiveShadow=true;parent.add(m);return m};
 root.name='Pelican';scene.add(root);root.add(body);body.add(low);low.add(high);high.add(head);head.add(jaw);
 skinMesh(body,kit.body);add(body,kit.tail,false);skinMesh(low,kit.low);skinMesh(high,kit.high);skinMesh(head,kit.skull);add(head,kit.bill);add(jaw,kit.jaw,false);
 low.position.set(0,.085,.27);high.position.y=.235;head.position.y=.225;jaw.position.set(0,-.014,.095);
 for(const q of [-1,1]){
  const inner=new T.Group(),outer=new T.Group(),leg=new T.Group();
  body.add(inner);inner.position.set(q*.1,.07,.07);inner.add(outer);outer.position.set(q*.5,0,0);add(inner,kit['in'+q]);add(outer,kit['out'+q]);wings.push({inner,outer,q});
  shut.push(add(body,kit['shut'+q]));
  root.add(leg);add(leg,kit['leg'+q],false);legs.push(leg)
 }
 root.scale.setScalar(1.12);
 const p=root.position,home=perch,cast=index*1.7;
 const target={p,root,hp:1,max:1,aimHeight:.45,size:.42,label:'pelican',wild:true};awebos.push(target);
 let mode='perch',act='look',age=0,span=between(1,4),calm=0,alarm=0,from=null,path=null,seen=null,look=0,scan=index*.05,goal=null,step=0,end=null,orbit=null,plunge=null,meal=0,wake=0;
 let open=0,phase=cast,amp=0,effort=0;
 perch.bird=target;p.set(perch.x,perch.y,perch.z);root.rotation.y=perch.yaw??between(0,6.3);
 // A pose is a set of joint angles that every frame moves toward.
 const now={pitch:-.5,rise:.36,low:-.05,high:-.35,head:.95,yaw:0,jaw:0,pouch:1,roll:0,legs:0,tuck:0},want={...now};
 const free=q=>!q.bird&&q!==perch&&!q.block?.destroyed;
 function leave(){if(perch){perch.bird=null;perch=null}}
 // Pick a line through the air that clears the cranes, stacks and roofs.
 function fly(to,o={}){
  leave();const air=p.y>3,a=p.clone(),b=new T.Vector3(to.x,to.y,to.z),L0=Math.max(1,D(a,b)),side=V((b.z-a.z)/L0,-(b.x-a.x)/L0),top=o.level?b.y:clamp(Math.max(a.y,b.y)+L0*.3,Math.max(a.y,b.y)+.8,13);
  let best,cost=1e9;
  for(const off of [0,.18,-.18,.36,-.36,.6,-.6]){
   const mid=a.clone().lerp(b,.5).addScaledVector(side,off*L0+(shoreDice()-.5)*2),pts=[];let len=0,bad=Math.abs(off)*.6;
   for(let i=0;i<=28;i++){const k=i/28,q=new T.Vector3((1-k)*(1-k)*a.x+2*k*(1-k)*mid.x+k*k*b.x,0,(1-k)*(1-k)*a.z+2*k*(1-k)*mid.z+k*k*b.z);if(i)len+=D(q,pts[i-1].q);pts.push({q,s:len})}
   const climb=Math.min(len/2,12);
   for(const v of pts){v.y=top+(a.y-top)*(1-smooth(v.s/climb))+(b.y-top)*(1-smooth((len-v.s)/climb));if(v.s<1.5||len-v.s<1.5)continue;for(const w of shore.tall())if(v.y<w.h+.5&&Math.abs(v.q.x-w.x)<w.w/2+1&&Math.abs(v.q.z-w.z)<w.d/2+1)bad+=1}
   if(bad<cost){cost=bad;best={pts,len,climb,top}}
  }
  path={...best,s:0,to:o.perch,then:o.then,air};if(o.perch){perch=o.perch;perch.bird=target}
  mode='fly';age=0;meal=0
 }
 // Away from trouble: another perch if a quiet one is free, otherwise circle until it is over.
 function flee(){
  from??=p.clone();calm=clock+between(7,13);
  const rooms=shore.perches.filter(q=>free(q)&&D(q,from)>14&&D(q,p)>6&&D(q,p)<75&&!shoreVisitor(q,8)).sort((a,b)=>D(a,p)-D(b,p));
  const q=rooms[Math.floor(shoreDice()*Math.min(3,rooms.length))];
  if(q)fly(q,{perch:q});else circle()
 }
 function circle(){
  const c=home.sky,r=c.r+index%3*1.4,d=Math.max(r+.5,D(p,c)),a=Math.atan2(p.x-c.x,p.z-c.z)+Math.acos(r/d),h=c.h+index%3*.9;
  fly({x:c.x+r*Math.sin(a),y:h,z:c.z+r*Math.cos(a)},{level:true,then:()=>{mode='soar';orbit={c,r,a,h}}})
 }
 function idle(next){act=next||['look','look','preen','stretch','yawn','shake','look','walk'][Math.floor(shoreDice()*8)];if(act==='walk'&&!perch.roam)act='look';age=0;span={look:between(2,6),preen:between(2.6,4.5),stretch:2.8,yawn:2.4,shake:1,walk:5}[act];look=between(-1.1,1.1);
  if(act==='walk'){for(let i=0;i<8;i++){const a=between(0,6.3),q=V(perch.x+perch.roam*Math.sin(a),perch.z+perch.roam*Math.cos(a));if(!hit(q.x,q.z,.4)&&clear(p,q,.3)){goal=q;return}}act='look'}
 }
 // Fold up, drop, vanish, and come up with something in the pouch.
 function hunt(){
  const c=home.sky;if(!c.sea||shore.busy())return false;
  const x=home.x+between(-9,9),z=between(-101,-93);if(!shore.open(x,z))return false;
  const back=perch;
  fly({x,y:9.5,z},{level:true,then:()=>{mode='plunge';plunge={v:0,back};age=0}});return true
 }
 function rise(){
  const back=plunge.back,q=free(back)?back:shore.perches.find(q=>q.sky===home.sky&&free(q));
  if(q)fly(q,{perch:q});else circle();wake=1.6
 }
 function place(yaw){
  const k=open,w=wings;
  body.rotation.set(now.pitch,0,now.roll);body.position.y=now.rise;
  low.rotation.x=now.low;high.rotation.set(now.high,0,0);low.rotation.y=now.yaw*.45;high.rotation.y=now.yaw*.45;head.rotation.set(now.head,now.yaw*.3,0);
  jaw.rotation.x=now.jaw;jaw.scale.set(1+.22*(now.pouch-1),now.pouch,1);
  const beat=Math.sin(phase),lag=Math.sin(phase-.95);
  for(const {inner,outer,q} of w){
   inner.visible=k>.06;inner.scale.set(Math.max(.05,k),1,1);
   inner.rotation.set(0,q*(.12+now.tuck),q*(.1+amp*.72*beat-.22*(1-k)));outer.rotation.set(0,q*(.1+now.tuck*.75),q*(-.14+amp*.75*lag))
  }
  for(const s of shut)s.visible=k<.62;
  legs.forEach((l,i)=>{l.visible=mode!=='swim'&&mode!=='plunge';l.position.set((i?1:-1)*.07,Math.max(.187,now.rise-.17)+.13*now.legs,-.02-.2*now.legs);l.rotation.x=1.45*now.legs})
 }
 function ease(dt,rate=7){const k=1-Math.exp(-rate*dt);for(const n in now)now[n]+=(want[n]-now[n])*k}
 const set=(pitch,rise,l,h,hd,rest)=>Object.assign(want,{pitch,rise,low:l,high:h,head:hd,yaw:0,jaw:0,pouch:1,roll:0,legs:0,tuck:0},rest);
 function tickPerch(dt){
  if(perch.block?.destroyed)return flee();
  if(alarm&&clock>=alarm){alarm=0;return flee()}
  if(clock>=scan){
   scan=clock+.2;seen=shoreVisitor(p,7);
   if(seen){const r=p.y>3?.8:seen.u.tank?5:2.7;if(seen.d<(seen.moving?r:r*.55)){from=seen.u.p.clone();return flee()}}
  }
  if(age>span&&!(clock>calm&&act!=='walk'&&shoreDice()<.2&&hunt()))idle();
  if(mode!=='perch')return;
  let spread=0;
  set(-.55,.37,.15,-.12,1.0,{yaw:look*.6,head:.95});
  if(act==='look')want.yaw=look+.25*Math.sin(age*.9);
  if(seen&&(seen.moving||seen.d<3.4)){
   // Tall and wary, with one eye on whoever it is.
   const d=seen.u.p,a=Math.atan2(d.x-p.x,d.z-p.z)-root.rotation.y;set(-.7,.385,.4,.12,.25,{yaw:clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.6,1.6)});if(act!=='look'){act='look';age=0}
   if(Math.abs(want.yaw)>1.5)root.rotation.y=turnTo(root.rotation.y,root.rotation.y+want.yaw,dt*1.6)
  }else if(act==='preen'){const q=look<0?-1:1;Object.assign(want,{low:-.2,high:.35,head:1.5+.12*Math.sin(age*17),yaw:q*2.5,jaw:.06+.05*Math.sin(age*17)})}
  else if(act==='yawn'){const k=Math.sin(Math.PI*clamp(age/span,0,1));Object.assign(want,{pitch:-.75,low:.3,high:-.1,head:.95-1.9*k,jaw:.55*k,pouch:1+2.1*k,yaw:0})}
  else if(act==='stretch'){spread=smooth(age/.6)*smooth((span-age)/.6);Object.assign(want,{pitch:-.72,low:.25,head:.6,yaw:0})}
  else if(act==='shake'){want.roll=.13*Math.sin(age*38)*Math.sin(Math.PI*age/span);want.pouch=1.4+.5*Math.sin(age*38)}
  if(act==='walk'&&goal){
   const d=D(p,goal);if(d<.08){age=span}
   else{root.rotation.y=turnTo(root.rotation.y,Math.atan2(goal.x-p.x,goal.z-p.z),dt*3);const v=.42*dt;p.x+=v*Math.sin(root.rotation.y);p.z+=v*Math.cos(root.rotation.y);step+=dt*8.5;want.roll=.12*Math.sin(step);want.yaw=0;want.head=.9+.08*Math.sin(step*2)}
  }
  open=near1(open,spread,dt*3);amp=near1(amp,spread*.35,dt*2);phase+=dt*(spread?6:2);ease(dt,act==='shake'?25:6);place();
  if(act==='walk')legs.forEach((l,i)=>{const s=(i?1:-1)*Math.sin(step);l.rotation.x=.5*(i?1:-1)*Math.cos(step);l.position.y+=.04*Math.max(0,s)})
 }
 function tickFly(dt){
  const f=path,left=f.len-f.s,landing=!!f.to&&left<6,k=f.air?1:smooth((f.s+.4)/5),v=Math.min(2.4+5.8*k,f.to?1.7+6.5*smooth(left/8):9);
  if(f.to&&(f.to.block?.destroyed||left<10&&left>2&&shoreVisitor(f.to,f.to.y>3?1:2.6))){from=V(f.to.x,f.to.z);perch=f.to;return circle()}
  f.s=Math.min(f.len,f.s+v*dt);
  let i=1;while(i<f.pts.length-1&&f.pts[i].s<f.s)i++;
  const a=f.pts[i-1],b=f.pts[i],m=clamp((f.s-a.s)/Math.max(.001,b.s-a.s),0,1),y=f.top+(f.pts[0].y-f.top)*(1-smooth(f.s/f.climb))+(f.pts.at(-1).y-f.top)*(1-smooth((f.len-f.s)/f.climb));
  const was=root.rotation.y,fall=y-p.y;p.set(a.q.x+(b.q.x-a.q.x)*m,y,a.q.z+(b.q.z-a.q.z)*m);
  root.rotation.y=turnTo(was,Math.atan2(b.q.x-a.q.x,b.q.z-a.q.z),dt*(f.s<2?7:2.6));
  const bank=clamp(-(root.rotation.y-was)/Math.max(dt,.001)*.55,-.6,.6),climbing=fall>.012,hard=landing||!f.air&&f.s<f.climb||climbing;
  effort=near1(effort,hard?1:Math.sin(clock*1.15+cast)>.1?.6:0,dt*2.5);amp=landing?.8:effort;phase+=dt*(6.5+5.5*effort);open=near1(open,1,dt*5);
  // Neck drawn back on the shoulders and feet trailing. It rears up and reaches out to land.
  const e=landing?smooth((5-left)/4):0;
  set(-.08-.75*e-(climbing?.2:0),.36,-1.05+.7*e,.75-.6*e,.42+.55*e+(climbing?.25:0),{roll:bank,legs:1-e});
  ease(dt,6);place();body.position.y+=.05*amp*-Math.sin(phase);
  if(wake>0&&f.s<7){wake-=dt;if(clock>=meal){meal=clock+.16;shockRing(V(p.x,p.z,-.4),.5,0xe6f4f0)}}
  if(f.s>=f.len){if(f.then)return f.then();if(!f.to)return circle();mode='perch';p.set(f.to.x,f.to.y,f.to.z);from=null;idle('look');if(shoreDice()<.5)idle('shake')}
 }
 function tickSoar(dt){
  // The same way round for everyone, so a frightened flock turns as one.
  orbit.a+=6.6/orbit.r*dt;const {c,r,a}=orbit;p.set(c.x+r*Math.sin(a),orbit.h+.5*Math.sin(clock*.6+cast),c.z+r*Math.cos(a));
  root.rotation.y=turnTo(root.rotation.y,a+Math.PI/2,dt*3);
  effort=near1(effort,Math.sin(clock*.9+cast)>.55?.6:0,dt*2);amp=effort;phase+=dt*(6.5+3*effort);open=near1(open,1,dt*5);
  set(-.05,.36,-1.05,.75,.42,{legs:1,roll:-.32});ease(dt,4);place();
  if(alarm){calm=Math.max(calm,clock+between(6,11));alarm=0}
  if(clock>calm){calm=clock+3;const q=shore.perches.filter(q=>free(q)&&!shoreVisitor(q,6)&&D(q,p)<60).sort((a,b)=>(a!==home)-(b!==home)||D(a,p)-D(b,p))[0];if(q)fly(q,{perch:q})}
 }
 function tickPlunge(dt){
  plunge.v+=13*dt;const a=root.rotation.y,x=p.x+3*dt*Math.sin(a),z=p.z+3*dt*Math.cos(a);if(shore.open(x,z)){p.x=x;p.z=z}p.y-=plunge.v*dt;
  set(1.25,.36,.25,-.1,.0,{legs:1,tuck:.9});open=near1(open,.6,dt*3);amp=near1(amp,0,dt*5);ease(dt,9);place();
  if(p.y<.1){plop(V(p.x,p.z,0),1.5);mode='swim';age=-.55;root.visible=false;span=between(7,14);p.y=-.62;open=0;meal=shoreDice()<.75?1:0;Object.assign(now,{pitch:.1,low:.2,high:.1,head:1.1,pouch:meal?4.6:2.2,tuck:0,legs:0})}
 }
 function tickSwim(dt){
  if(age<0)return;if(!root.visible){root.visible=true;plop(V(p.x,p.z,0),.7)}
  p.y=-.47-.1*Math.max(0,1-age*2)+.025*Math.sin(clock*1.7+cast);
  const drain=smooth(age/1.6),gulp=smooth((age-1.7)/.5)*smooth((4.3-age)/.5);
  // Let the water out with the bill down, then tip it up and swallow.
  if(age<4.4)set(-.05,.36,.15,-.1,1.35-2.15*gulp,{pouch:(meal?4.6:2.2)-(meal?1.2:1)*drain-(meal?2.4*smooth((age-2.9)/1.2):0),jaw:.1*(1-drain)+.08*Math.abs(Math.sin(age*9))*gulp});
  else{set(-.03,.36,.05,-.2,.9,{yaw:.6*Math.sin(age*.7)});const v=.28*dt,x=p.x+v*Math.sin(root.rotation.y),z=p.z+v*Math.cos(root.rotation.y);if(shore.open(x,z)){p.x=x;p.z=z}else root.rotation.y+=dt;root.rotation.y+=.25*dt*Math.sin(clock*.4+cast)}
  want.roll=.04*Math.sin(clock*1.3+cast);open=near1(open,0,dt*3);amp=0;ease(dt,6);place();
  if(alarm&&clock>=alarm){alarm=0;calm=clock+10;return rise()}
  if(age>span||shore.busy())rise()
 }
 // Shot: it folds up and drops, wherever that is, and floats if that is the sea.
 function tickDead(dt){
  if(end.still){if(end.sea){p.y=end.floor+.03*Math.sin(clock*1.5+cast);root.rotation.z=end.lie+.05*Math.sin(clock*1.1+cast)}return}
  const b=hit(p.x,p.z,0),onTop=b&&p.y>=heightAt(p.x,p.z)+b.h-.35,sea=!b&&shore.wet(p.x,p.z)||b&&b.h<.3&&shore.wet(p.x,p.z);
  if(b&&!onTop&&!sea){end.v.x*=-.3;end.v.z*=-.3}
  if(!end.sea)end.v.y-=11*dt;p.addScaledVector(end.v,dt);root.rotation.y+=end.spin*dt;
  const floor=sea?shore.surface(p.x,p.z)-.05:onTop?heightAt(p.x,p.z)+b.h:heightAt(p.x,p.z);
  end.t+=dt;const k=smooth(end.t/.5);root.rotation.z=end.lie*k;
  // Face down with the wings thrown wide, one farther than the other, and the neck out along the ground.
  open=near1(open,.9,dt*4);amp=near1(amp,0,dt*1.5);phase+=dt*13*(1-k);
  set(.04,.11,1.25,.2,.12,{yaw:end.side*1.1,jaw:.22,pouch:1.5,tuck:.3,legs:1});ease(dt,7);place();
  wings[end.side>0?0:1].inner.rotation.y*=2.2;legs.forEach(l=>l.position.y=Math.min(l.position.y,.06+.13*(1-k)));
  if(p.y<=floor+.02){
   p.y=floor+.02;
   if(end.sea){if(end.t>end.over)end.still=true}
   else if(sea){plop(V(p.x,p.z,floor+.05),1.2);end.sea=true;end.floor=floor+.02;end.over=end.t+1.2;end.v.set(0,0,0);end.spin=0}
   else if(end.v.y<-2.4&&!end.hit){end.hit=true;report('splat',p,'',.6);feathers(p.clone().add(V(0,0,.15)),8,1,true);end.v.y*=-.22;end.v.x*=.4;end.v.z*=.4;end.spin*=.3}
   else{end.v.set(0,0,0);end.spin=0;if(end.t>1.3)end.still=true}
  }
 }
 // Blown up: head, wings, rump and feet go their own ways.
 function tear(source,at){
  root.updateMatrixWorld(true);root.visible=false;end.still=true;
  const piece=o=>{const list=[];o.traverse(m=>{if(m.isMesh)list.push([m.geometry,m.matrixWorld,m.material])});return list},ahead=new T.Vector3(0,0,1),trunk=body.children.find(m=>m.isMesh),half=(z,axis)=>[sliceSkin(trunk.geometry,[[new T.Vector3(0,0,z),axis]]),trunk.matrixWorld,trunk.material];
  const fling=(list,power,name)=>{const m=flingPiece(list,source,power,name);if(m)spray(m.position,false,.4,source)};
  fling([...piece(head),...piece(high).slice(0,1)],3.6,'head');fling([half(.05,ahead),...piece(low).slice(0,1)],2,'chest');fling([half(-.06,ahead.clone().negate()),[kit.tail,body.matrixWorld,sceneryPaint]],2.3,'rump');
  for(const {inner,outer,q} of wings){if(open>.3){fling([[kit['in'+q],inner.matrixWorld,sceneryPaint]],3,'wing');fling([[kit['out'+q],outer.matrixWorld,sceneryPaint]],3.8,'wing')}else fling([[kit['shut'+q],body.matrixWorld,sceneryPaint]],3.2,'wing')}
  for(const l of legs)if(shoreDice()<.8)fling(piece(l),3.8,'shin');
  spray(at,false,1.15,source)
 }
 target.awebo={body,
  kill(source,blast){
   if(!target.hp)return;
   const at=body.getWorldPosition(V(0,0)),src=source||at,away=at.clone().sub(src).setY(0);if(away.lengthSq()<.001)away.set(1,0,0);away.normalize();
   leave();if(path?.to?.bird===target)path.to.bird=null;target.hp=0;const flying=mode==='fly'||mode==='soar'||mode==='plunge',a=root.rotation.y;root.visible=true;
   end={t:0,side:shoreDice()<.5?-1:1,spin:between(-3,3),v:flying?V(5*Math.sin(a),5*Math.cos(a),.6):V(0,0,1.6)};end.lie=end.side*.16;end.v.addScaledVector(away,blast?3.4:1);if(blast)end.v.y+=3.5;
   mode='dead';feathers(at,blast?64:30,blast?3.1:1.8,true);
   if(blast&&!kids)tear(src,at);else spray(at,kids,.7,src)
  },
  // Not everyone lifts off at once.
  scare(q,radius){if(!target.hp||alarm)return;const d=q.distanceTo(p);if(d<radius*(mode==='perch'?1:.8)){from=q.clone();alarm=clock+.08+.5*shoreDice()+.02*d}}
 };
 place();
 return Object.assign(dt=>{
  if(mode==='dead')return tickDead(dt);
  age+=dt;
  if(mode==='perch')tickPerch(dt);else if(mode==='fly')tickFly(dt);else if(mode==='soar')tickSoar(dt);else if(mode==='plunge')tickPlunge(dt);else tickSwim(dt);
  root.userData.action=mode==='perch'?act:mode
 },{target,idle,hunt})
}
// ---------------------------------------------------------------- Crab
// Blue crabs work the edge of the quay. Pale ghost crabs dig in up by the cottages.
const crabPaint=[{shell:0x4f6a58,edge:0x9fb29a,arm:0x3f7fb0,tip:0xd8452e,leg:0x5a94b8,belly:0xe9e4d2},{shell:0xd9b98a,edge:0xf2dfb8,arm:0xf0d9ae,tip:0xffffff,leg:0xe2c08e,belly:0xf7efd9}];
const crabKits=[];
function crabParts(kind){
 if(crabKits[kind])return crabKits[kind];
 const c=crabPaint[kind],P=(x,y,z)=>new T.Vector3(x,y,z),kit={};
 const s=sculpt(31+kind),ring=(k,y)=>Array.from({length:18},(_,i)=>{const a=i*Math.PI/9,sx=Math.sin(a),cz=Math.cos(a),spike=cz>.1&&i%2&&k>.9?1.1:1,w=(Math.abs(sx)>.97&&k>.9?1.24:1)*spike;return P(.19*k*sx*w,y,.115*k*cz*spike+(cz<0?.012:0))});
 // Shell: a low dome with a toothed front edge and two long side spines.
 s.loft([ring(.55,-.045),ring(.92,-.018),ring(1,.004),ring(.86,.035),ring(.5,.058),ring(.12,.064)],(i,j)=>i<2?c.belly:i<4?c.edge:c.shell);
 for(let i=0;i<9;i++){const a=i*2.4,r=.03+.011*i;s.geo(sceneryBall,1.35*r*Math.sin(a),.056-.12*r,.75*r*Math.cos(a),.009,.005,.009,shadeHex(c.shell,i%2?1.35:.7))}
 for(const q of [-1,1]){s.bar([q*.045,.01,.1],[q*.055,.075,.118],.013,c.edge);s.geo(sceneryBall,q*.056,.084,.12,.015,.018,.015,0x14110f);s.geo(sceneryBall,q*.06,.09,.132,.005,.005,.004,0xf5f0e4)}
 for(const q of [-1,1])s.bar([q*.015,-.01,.108],[q*.02,-.035,.122],.018,c.belly);
 kit.shell=s.build();
 for(const q of [-1,1]){
  // The arm reaches forward and in. The upper finger opens on its own joint.
  const a=sculpt(33),big=q>0?1.18:1;a.bar([0,0,0],[q*.085,.01,.05],.036,c.arm);a.geo(sceneryBall,q*.09,.012,.055,.026,.024,.026,c.arm);
  a.geo(sceneryBall,q*.075,.014,.115,.034*big,.036*big,.058*big,c.arm);a.geo(leaf,q*.06,.004,.195,.034*big,.1*big,.03,c.tip,1.62,0,0);kit['arm'+q]=a.build();
  const f=sculpt(34);f.geo(leaf,0,.006,.045,.032*big,.1*big,.026,c.tip,1.48,0,0);f.geo(sceneryBall,0,0,0,.018,.018,.02,c.arm);kit['nip'+q]=f.build()
 }
 const l=sculpt(35);l.bar([0,0,0],[.1,.05,0],.026,c.leg);l.geo(sceneryBall,.1,.05,0,.015,.015,.015,c.leg);l.bar([.1,.05,0],[.165,-.01,0],.02,c.leg);l.geo(leaf,.182,-.05,0,.018,.09,.018,kind?c.edge:c.tip,Math.PI,0,.3);kit.leg=l.build();
 const b=sculpt(36);b.geo(sceneryBall,0,0,0,.03,.018,.024,c.belly);b.geo(sceneryBall,.02,.008,0,.016,.012,.016,0xe7a58c);kit.meat=b.build();
 plantPaint();return crabKits[kind]=kit
}
// Every leg on the map is one batch per kind, so a crab costs five draws instead of thirteen.
function crabLegs(kind,count){
 const m=new T.InstancedMesh(crabParts(kind).leg,sceneryPaint,count*8);m.name='Crab legs';m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.array.fill(0);
 // This paint is shared with batches that are tinted, so a batch without tints would not draw.
 const white=new T.Color(1,1,1);for(let i=0;i<m.count;i++)m.setColorAt(i,white);
 scene.add(m);return m
}
function crab(x,z,kind,legs,slot,shore){
 const kit=crabParts(kind),root=new T.Group(),body=new T.Group(),claws=[],home=V(x,z),size=between(.95,1.25);
 root.name='Crab';scene.add(root);root.add(body);root.position.copy(home);root.rotation.y=between(0,6.3);root.scale.setScalar(size);
 const add=(parent,g,casts=false)=>{const m=new T.Mesh(g,sceneryPaint);m.castShadow=casts;m.receiveShadow=true;parent.add(m);return m};
 add(body,kit.shell,true);
 for(const q of [-1,1]){const arm=new T.Group(),nip=new T.Group();body.add(arm);arm.position.set(q*.105,-.005,.085);arm.add(nip);nip.position.set(q*.072,.03,.15);add(arm,kit['arm'+q]);add(nip,kit['nip'+q]);claws.push({arm,nip,q})}
 const p=root.position,cast=slot*2.1,target={p,root,hp:1,max:1,aimHeight:.09,size:.24,label:'crab',wild:true};awebos.push(target);
 let mode='forage',age=0,span=between(1,4),goal=null,step=0,scan=slot*.03,seen=null,scared=0,sunk=0,rear=0,pick=0,end=null,out=true;
 const den=kind?home.clone():null,joint=new T.Object3D(),worldLeg=new T.Matrix4();
 // The nearest way out: down its own hole, or over the side.
 const refuge=()=>den||V(clamp(p.x,x-2.5,x+2.5),shore.edge);
 const free=q=>!hit(q.x,q.z,.2)||hit(q.x,q.z,.2).h<.3;
 function scuttle(to,v,dt){
  const d=D(p,to);if(d<.05)return true;
  // Sideways, whichever side needs less of a turn.
  const way=Math.atan2(to.x-p.x,to.z-p.z),a=way-Math.PI/2,b=way+Math.PI/2,off=q=>Math.abs(Math.atan2(Math.sin(q-root.rotation.y),Math.cos(q-root.rotation.y)));
  root.rotation.y=turnTo(root.rotation.y,off(a)<off(b)?a:b,dt*(4+v*2.4));
  const s=Math.min(d,v*dt),q=V(p.x+(to.x-p.x)*s/d,p.z+(to.z-p.z)*s/d);
  if(!den&&q.z<shore.edge+.5||free(q)||!free(p)){p.x=q.x;p.z=q.z}else return true;
  step+=s*26;return false
 }
 function drawLegs(curl=0){
  root.updateMatrixWorld(true);
  for(let i=0;i<8;i++){
   const q=i<4?-1:1,j=i%4,t=step+(j%2?Math.PI:0)+(q>0?Math.PI:0),yaw=(j-1.5)*.42;
   joint.position.set(q*.12,-.012,.05-.045*j);joint.rotation.set(0,(q>0?0:Math.PI)+q*yaw,0);
   joint.rotateZ(.05+(mode==='run'||mode==='walk'?.3*Math.max(0,Math.sin(t)):.02*Math.sin(clock*2+i))+curl*(-1.5+.12*Math.sin(i*5)));joint.rotateY(mode==='run'||mode==='walk'?.22*Math.cos(t):0);
   joint.scale.setScalar(end?.lost?.[i]?0:1);joint.updateMatrix();legs.setMatrixAt(slot*8+i,worldLeg.multiplyMatrices(body.matrixWorld,joint.matrix))
  }
  legs.instanceMatrix.needsUpdate=true
 }
 function hideLegs(){for(let i=0;i<8;i++)legs.setMatrixAt(slot*8+i,worldLeg.makeScale(0,0,0));legs.instanceMatrix.needsUpdate=true}
 function dust(){for(let i=0;i<4;i++)billow(V(p.x+.1*Math.sin(i*1.6),p.z+.1*Math.cos(i*1.6),.04),V(.5*Math.sin(i*1.6),.5*Math.cos(i*1.6),.5),'dust',.3,.6,.5)}
 function vanish(){root.visible=false;hideLegs();mode='hid';age=0;span=between(4,9);if(!den)plop(V(p.x,shore.edge-.25,-.1),.45)}
 target.awebo={body,
  kill(source,blast,crushed){
   // Under the sand or under the sea nothing reaches it.
   if(!target.hp||mode==='hid')return;
   target.hp=0;root.updateMatrixWorld(true);const at=body.getWorldPosition(V(0,0)),src=source||at,away=at.clone().sub(src).setY(0);if(away.lengthSq()<.001)away.set(1,0,0);away.normalize();
   const part=o=>{const list=[];o.traverse(m=>{if(m.isMesh)list.push([m.geometry,m.matrixWorld,m.material])});return list},toss=(list,power)=>flingPiece(list,src,power,'shell');
   end={t:0,v:away.multiplyScalar(blast?3:1.1).setY(blast?4.6:2.3),lost:[],turn:shoreDice()<.5?-1:1,crushed};mode='dead';report('impact',at,'',1.4);
   for(let i=0;i<(crushed?3:blast?9:4)&&!kids;i++)flingPiece([[kit.meat,new T.Matrix4().setPosition(at.clone().add(V(.1*Math.sin(i*2),.1*Math.cos(i*2)))),sceneryPaint]],src,blast?3:1.5,'meat');
   if(blast&&!kids){
    // Shell halves, both claws and most of the legs.
    for(const f of [-1,1])toss([[sliceSkin(kit.shell,[[new T.Vector3(f*.004,0,0),new T.Vector3(f,0,0)]]),body.matrixWorld,sceneryPaint]],2.8);
    for(const c of claws)toss(part(c.arm),3.8);
    const m=new T.Matrix4();for(let i=0;i<8;i++)if(shoreDice()<.7){legs.getMatrixAt(slot*8+i,m);toss([[kit.leg,m.clone(),sceneryPaint]],3.6)}
    root.visible=false;hideLegs();end.still=true;return
   }
   if(crushed){root.scale.set(size*1.12,size*.22,size*1.12);p.y=.012;end.still=true;report('splat',at,'',.7);drawLegs();return}
   if(!kids){const c=claws[shoreDice()<.5?0:1];toss(part(c.arm),2.4);c.arm.visible=false;for(let i=0;i<2;i++)end.lost[Math.floor(shoreDice()*8)]=true}
  },
  scare(q,radius){if(target.hp&&D(q,p)<radius*.75)scared=clock+between(4,8)}
 };
 function dead(dt){
  if(end.still)return;
  // Over on its back with the legs drawn in.
  end.t+=dt;end.v.y-=11*dt;const q=p.clone().addScaledVector(end.v,dt),b=hit(q.x,q.z,.05);if(b&&b.h>.3&&q.y<b.h){end.v.x*=-.4;end.v.z*=-.4}else p.copy(q);
  const sea=shore.wet(p.x,p.z),floor=(sea?shore.surface(p.x,p.z)-.02:heightAt(p.x,p.z))+.012;
  body.rotation.z=end.turn*Math.PI*smooth(end.t/.42);body.position.y=.075;for(const {arm,q} of claws)arm.rotation.set(.3,-q*.5,0);
  if(p.y<=floor&&end.v.y<0){p.y=floor;if(sea&&!end.wet){end.wet=true;plop(p.clone(),.5)}if(end.v.y<-1.4&&!sea){end.v.y*=-.3;end.v.x*=.5;end.v.z*=.5}else{end.v.set(0,0,0);if(end.t>1)end.still=true}}
  drawLegs(smooth(end.t/.7)*.62)
 }
 body.position.y=.078;
 return dt=>{
  root.userData.action=mode;
  if(mode==='dead')return dead(dt);
  age+=dt;
  if(clock>=scan){
   scan=clock+.13;seen=mode==='hid'?shoreVisitor(p,4.6):shoreVisitor(p,3.4);
   // Nothing with tracks stops for a crab.
   if(seen?.u.tank&&seen.moving&&mode!=='hid'){const u=seen.u,a=u.root.rotation.y,dx=p.x-u.p.x,dz=p.z-u.p.z;if(Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<2.1&&Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<1.35)return target.awebo.kill(u.p,false,true)}
  }
  if(mode==='hid'){if(seen||clock<scared)age=Math.min(age,span-2);if(age>span){mode='peek';age=0;span=between(1.4,3);root.visible=true;out=false;if(!den){p.z=shore.edge;p.y=-.34}}return}
  const danger=clock<scared||seen&&seen.d<(seen.u.tank?3.4:seen.moving?1.9:1.1);
  if(danger&&mode!=='run'&&mode!=='sink'){mode=mode==='peek'?'sink':'run';age=0}
  let raise=0,snap=0;
  if(mode==='run'){if(scuttle(refuge(),3.1,dt)||age>4){mode='sink';age=0;if(den)dust()}}
  else if(mode==='sink'){step+=dt*22;const k=age/.45;if(den)sunk=k;else{p.z=shore.edge-.16*smooth(k);p.y=.05-.42*k*k}if(k>=1){sunk=1;return vanish()}}
  else if(mode==='peek'){
   // Eyes first, a good look round, then the rest.
   const k=smooth(age/.5)*.45+.55*smooth((age-span)/.5);if(den)sunk=1-k;else{p.y=-.34+.39*k;p.z=shore.edge-.16*(1-k)}
   if(age>span+.55){sunk=0;out=true;mode='walk';age=0;span=4;goal=V(x+between(-.8,.8),z+between(-.5,.7))}
  }else if(seen){
   // Too close to ignore, not close enough to run from: up go the claws.
   if(mode!=='threat'){mode='threat';age=0}
   raise=1;snap=Math.max(0,Math.sin(age*7+cast));root.rotation.y=turnTo(root.rotation.y,Math.atan2(seen.u.p.x-p.x,seen.u.p.z-p.z),dt*6);
   if(seen.d<2.4)scuttle(V(p.x+(p.x-seen.u.p.x)*.4,p.z+(p.z-seen.u.p.z)*.4),.35,dt)
  }else{
   if(mode==='threat'){mode='forage';age=0;span=2}
   if(mode==='walk'&&goal&&(scuttle(goal,.55+.25*Math.sin(cast),dt)||age>span)){mode='forage';age=0;span=between(1.5,5)}
   if(mode==='forage'){pick+=dt*5.4;if(age>span){mode='walk';age=0;span=5;const a=between(0,6.3),r=between(.3,1.5);goal=V(x+1.6*r*Math.sin(a),den?z+r*Math.cos(a):Math.max(shore.edge+.25,z+.7*r*Math.cos(a)))}}
  }
  rear=near1(rear,raise,dt*5);
  if(out&&mode!=='sink')p.y=den||p.z>shore.edge+.45?heightAt(p.x,p.z):.05;
  body.position.y=.078+.02*rear+(mode==='run'?.012*Math.abs(Math.sin(step)):0)-(den?.2*sunk:0);body.rotation.set(-.42*rear,0,rear*.09*Math.sin(age*5));
  // Picking: one claw to the mouth, then the other.
  for(const {arm,nip,q} of claws){const eat=mode==='forage'?Math.max(0,Math.sin(pick+(q>0?0:Math.PI))):0;arm.rotation.set(.32-1.15*rear+.35*(mode==='forage'?1-eat:0)-.25*eat,q*(.55*rear-.55*eat-.1),q*.25*rear);nip.rotation.x=-.12-.6*rear*(.35+.65*snap)-.35*Math.max(0,eat-.6)}
  if(D(focus,p)<zoom*1.6)drawLegs()
 }
}
// ---------------------------------------------------------------- Port Isabel
// Works out who lives where. Called once the port is built.
function shoreLife({wet,surface,busy}){
 let obstacles,version;
 const sea=x=>({x:clamp(x,-70,70),z:-101,r:7,h:11,sea:true}),west=sea(-48),mid=sea(14),east=sea(56),town={x:3,z:66,r:9,h:12},cots={x:-47,z:60,r:8,h:11},edge=-86.2;
 const perches=[
  // Benches, drying racks and an upturned skiff around the cottages, within sight of the landing.
  [22.4,78.76,.98,town],[31.6,70.76,.98,town],[16.5,72.5,0,town,1.3],[-18,41,.98,cots],[-41.8,40,1.845,cots],[-39.7,40,1.845,cots],[-56.6,79.6,1.845,cots],[-54.8,79.6,1.845,cots],[-42,82,.98,cots],
  // Bollards along the quay, and container roofs behind them.
  ...[-59,-49].map(x=>[x,-85.6,.62,west]),[-19,-85.6,.62,mid],[-9,-85.6,.62,mid],[11,-85.6,.62,mid],[21,-85.6,.62,mid],...[41,51,61,71].map(x=>[x,-85.6,.62,east]),[-22,-69,null,mid],[19.6,-66,null,mid],[36,-61,null,east],[-44,-61,null,west],[72.1,-61,null,east],[24,-82.5,0,mid,1.4]
 ].map(([x,z,y,sky,roam])=>{const block=y===null?blocks.find(b=>b.x===x&&b.z===z):null;return {x,z,y:y??(block?.h??0),sky,roam,block,bird:null}});
 const shore={perches,wet,surface,busy,edge,open:(x,z)=>z<-91&&z>-108&&Math.abs(x+83)>16&&Math.abs(x)<84,
  tall(){if(version!==sceneryVersion){version=sceneryVersion;obstacles=blocks.filter(b=>!b.destroyed&&b.h>2.4);for(const x of [37,74])obstacles.push({x,z:-80,w:9.5,d:9,h:18},{x,z:-94,w:3.5,d:20,h:14})}return obstacles}};
 const birds=[0,1,3,4,5,9,11,12,15,16,24].map((n,i)=>pelican(perches[n],shore,i));
 const spots=[[[-59,-84.4],[-45,-84.5],[-16,-84.4],[-14.6,-84.8],[4,-84.5],[6.4,-84.8],[15,-84.6],[26,-84.6],[44,-84.5],[55,-84.6]],[[17.6,80.8],[25.6,80.6],[13.4,71.4],[-15,43.6],[-20.6,43.2],[-38.6,42.4],[-44.6,41.6],[-39,83.4]]];
 const crabs=spots.flatMap((list,kind)=>{const legs=crabLegs(kind,list.length);return list.map(([x,z],i)=>crab(x,z,kind,legs,i,shore))});
 return {birds,crabs,perches,spots,tick(dt){for(const f of birds)f(dt);for(const f of crabs)f(dt)}}
}
// Holes and the sand thrown out of them, painted into the ground.
function paintBurrows(list){
 onGround(()=>{for(const [x,z] of list){dc.fillStyle='#d8bf8f88';dc.beginPath();dc.ellipse(x+.12,z+.16,.34,.26,.4,0,7);dc.fill();dc.fillStyle='#2a1e14';dc.beginPath();dc.ellipse(x,z,.15,.11,0,0,7);dc.fill()}})
}
