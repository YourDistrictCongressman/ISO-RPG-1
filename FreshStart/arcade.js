'use strict';
// An arcade cabinet on the test range and in the Dead Air barracks that plays a tiny Dry Creekbed.
// To remove it, delete this file, its script tag, its entry in tools/sim.cjs and the lines that mention arcade.
const tinySize=[160,208];
// The whole game on one low resolution canvas. With demo set it plays itself.
function tinyCreek(canvas,demo=false){
 const [W,H]=tinySize,c=canvas.getContext('2d'),rnd=Math.random,ground=document.createElement('canvas');
 canvas.width=ground.width=W;canvas.height=ground.height=H;c.imageSmoothingEnabled=false;
 const beep=(...n)=>{if(!demo)sound(...n)},near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 // Low things stop bullets unless the shooter is right behind them.
 const rocks=[[18,150,14,8],[62,158,16,7],[112,150,15,8],[36,128,10,7],[88,126,12,7],[136,120,12,7],[14,88,13,8],[52,78,14,7],[96,84,14,7],[70,46,13,7],[118,58,12,7],[30,44,12,7]].map(([x,y,w,h],i)=>({x,y,w,h,car:i===4||i===8}));
 const walls=[{x:4,y:52,w:22,h:16,shop:0x9c4a34},{x:128,y:80,w:28,h:18,shop:0xb5a07a},{x:40,y:18,w:24,h:15,shop:0x6f7f86}];
 const solid=[...rocks,...walls],relay={x:124,y:34},cache={x:20,y:108},pump={x:142,y:106};
 let s;
 const px=(g,x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)};
 const hex=n=>'#'+n.toString(16).padStart(6,'0');
 const bank=(x,o)=>112+o+6*Math.sin(x*.045)+2*Math.sin(x*.16);
 (()=>{
  const g=ground.getContext('2d');px(g,0,0,W,H,'#c98f55');
  for(let i=0;i<900;i++)px(g,rnd()*W,rnd()*H,1+rnd()*2,1,['#d59f66','#bd8249','#dcab74'][i%3]);
  // Main Street up the middle, then the creek with its cracked bed.
  for(let y=0;y<H;y++){const x=80+6*Math.sin(y*.03);px(g,x-9,y,18,1,'#8d7a63');if(y%9<4)px(g,x,y,1,1,'#e8d9a8');if(rnd()<.5)px(g,x-9+rnd()*17,y,2,1,'#7c6b56')}
  for(let x=0;x<W;x++){const a=bank(x,-9),b=bank(x,9);px(g,x,a-2,1,3,'#8a5a34');px(g,x,a,1,b-a,'#b8a07c');px(g,x,b,1,2,'#e0b47c')}
  for(let i=0;i<130;i++){const x=rnd()*W,y=bank(x,-7+rnd()*14);px(g,x,y,2+rnd()*4,1,i%2?'#9c8562':'#cbb48e')}
  for(const [x,y] of [[8,176],[148,170],[40,186],[104,182],[152,60],[92,14],[8,24],[60,102]]){px(g,x,y-5,2,8,'#4f7a3a');px(g,x-2,y-2,2,1,'#4f7a3a');px(g,x-2,y-4,1,3,'#4f7a3a');px(g,x+2,y-1,2,1,'#3f652f');px(g,x+3,y-3,1,3,'#3f652f')}
  for(const b of rocks){
   px(g,b.x-1,b.y+b.h-1,b.w+3,2,'#6d482b66');
   if(b.car){px(g,b.x,b.y+2,b.w,b.h-3,'#3f6f86');px(g,b.x+3,b.y,b.w-6,3,'#23363f');px(g,b.x+1,b.y+b.h-2,3,2,'#1c1c1c');px(g,b.x+b.w-4,b.y+b.h-2,3,2,'#1c1c1c')}
   else{px(g,b.x+1,b.y,b.w-2,b.h,'#a4623c');px(g,b.x,b.y+2,b.w,b.h-3,'#a4623c');px(g,b.x+2,b.y+1,b.w-6,2,'#cf8a5a');px(g,b.x+1,b.y+b.h-2,b.w-2,2,'#74412a')}
  }
  for(const b of walls){
   px(g,b.x-1,b.y+b.h-1,b.w+4,3,'#5a3b2466');px(g,b.x,b.y,b.w,b.h,hex(b.shop));px(g,b.x,b.y,b.w,b.h-6,hex(shadeHex(b.shop,.72)));px(g,b.x,b.y+b.h-7,b.w,1,'#f0e2c0');
   px(g,b.x+b.w/2-2,b.y+b.h-5,4,5,'#2b1f18');for(const q of [3,b.w-7])px(g,b.x+q,b.y+b.h-5,4,3,'#ffd98a')
  }
  px(g,pump.x-6,pump.y-8,13,3,'#e8e0cc');px(g,pump.x-6,pump.y-5,13,1,'#c0392b');px(g,pump.x-5,pump.y-4,1,6,'#ddd');px(g,pump.x+5,pump.y-4,1,6,'#ddd');px(g,pump.x-1,pump.y-3,3,5,'#c0392b')
 })();
 const blocked=(x,y,r=2.5)=>x<4||x>W-4||y<16||y>H-6||solid.some(b=>x>b.x-r&&x<b.x+b.w+r&&y>b.y-r&&y<b.y+b.h+r);
 function man(x,y,foe,hp,lead){return {x,y,foe,hp,max:hp,lead,cd:.4+rnd(),face:foe?1:-1,step:0,hurt:0}}
 function reset(level=1,score=0){
  s={level,score,clock:0,phase:'play',fuse:false,hold:0,frags:3,wave:0,told:3,line:'GET THE FUSE',shots:[],bits:[],bombs:[],kit:true,goal:null,
   men:[man(80,196,false,6,true),man(70,200,false,3),man(90,200,false,3)],
   foes:[[30,98],[66,92],[102,100],[140,140],[20,74],[90,60],[58,40],[132,50],[112,30]].slice(0,6+level).map(([x,y])=>man(x,y,true,2))};
  for(const f of s.foes){f.home={x:f.x,y:f.y};for(let i=0;i<40&&blocked(f.x,f.y);i++){f.x+=rnd()*8-4;f.y+=rnd()*8-4}}
 }
 const seen=(a,b)=>{
  const d=near(a,b),n=Math.ceil(d/3);
  for(let i=1;i<n;i++){const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n;if(walls.some(w=>x>w.x&&x<w.x+w.w&&y>w.y&&y<w.y+w.h))return false}
  return true
 };
 function walk(u,goal,speed,dt){
  const d=near(u,goal);if(d<1.2)return false;
  const a=Math.atan2(goal.y-u.y,goal.x-u.x);
  // Try straight on, then feel round whatever is in the way.
  for(const o of [0,.6,-.6,1.2,-1.2,1.8,-1.8].map(v=>v*(u.side||1))){
   const x=u.x+Math.cos(a+o)*speed*dt,y=u.y+Math.sin(a+o)*speed*dt;
   if(!blocked(x,y)){u.x=x;u.y=y;u.step+=dt*9;if(Math.abs(o)>1)u.side=Math.sign(o);return true}
  }
  return false
 }
 // Shortest way round the rocks on a four pixel grid. It is worked out again when the goal moves.
 function follow(u,goal,speed,dt){
  if(!u.way||near(u.aim,goal)>5){
   const n=W/4,at=p=>Math.floor(clamp(p.y,17,H-7)/4)*n+Math.floor(clamp(p.x,4,W-5)/4),from=at(goal),to=at(u),back=new Map([[from,from]]),list=[from];
   for(let i=0;i<list.length&&!back.has(to);i++)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const x=list[i]%n+a,y=Math.floor(list[i]/n)+b,k=y*n+x;
    if(x<1||x>=n-1||y<4||back.has(k)||k!==to&&blocked(x*4+2,y*4+2,3))continue;back.set(k,list[i]);list.push(k)
   }
   u.aim={...goal};u.way=[];for(let k=to;back.has(k)&&k!==from;)u.way.push({x:(k=back.get(k))%n*4+2,y:Math.floor(k/n)*4+2});
   if(u.way.length)u.way.push(goal)
  }
  while(u.way.length&&near(u,u.way[0])<2.5)u.way.shift();
  if(!u.way.length){u.way=null;return false}
  if(walk(u,u.way[0],speed,dt))return true;
  u.way=null;return false
 }
 function boom(x,y){
  beep(70,.14,.4);for(let i=0;i<26;i++)s.bits.push({x,y,u:(rnd()-.5)*70,v:(rnd()-.5)*70,t:.35+rnd()*.35,c:['#fff1b0','#ffb03a','#e2541e','#5b4a40'][i%4]});
  for(const f of [...s.foes,...s.men])if(near(f,{x,y})<17)hurt(f,f.foe?3:1)
 }
 function hurt(u,n){
  u.hp-=n;u.hurt=.15;for(let i=0;i<5;i++)s.bits.push({x:u.x,y:u.y-3,u:(rnd()-.5)*30,v:-rnd()*26,t:.3,c:'#b5261c'});
  if(u.hp>0)return;
  if(u.foe){s.score+=100;beep(330,.03,.08)}else{beep(150,.06,.25);if(!u.lead)tell('MAN DOWN')}
 }
 const tell=t=>{s.line=t;s.told=2.4};
 // It lands on the crosshair, or as far that way as he can throw.
 function frag(){
  const h=s?.men[0];if(!h||s.phase!=='play'||!s.frags)return;
  const a=s.aim||{x:h.x,y:h.y-46},k=Math.min(1,74/(near(a,h)||1)),to={x:h.x+(a.x-h.x)*k,y:Math.max(16,h.y+(a.y-h.y)*k)};
  s.frags--;s.bombs.push({from:{x:h.x,y:h.y-4},to,t:0});beep(440,.03,.09)
 }
 // The cabinet's own player heads for each job in turn and hangs back when hurt.
 function drive(h){
  const f=s.foes.filter(v=>near(v,h)<48).sort((a,b)=>near(a,h)-near(b,h))[0];
  s.aim=f&&{x:f.x,y:f.y};if(f&&s.frags&&s.clock%7<.05)frag();
  if(f&&near(f,h)<40&&s.phase==='play'&&s.clock%3<1.9)return {x:h.x+6*Math.sin(s.clock),y:h.y+3};
  return !s.fuse?cache:h.hp<3&&s.kit?pump:relay
 }
 function step(dt,input={}){
  if(!s)reset();
  s.clock+=dt;s.told-=dt;
  for(const b of s.bits){b.t-=dt;b.x+=b.u*dt;b.y+=b.v*dt;b.v+=40*dt}
  s.bits=s.bits.filter(b=>b.t>0);
  if(s.phase!=='play'){if(demo&&s.clock-s.end>4)reset();return}
  const h=s.men[0];
  if(demo)s.goal=drive(h);else if(input.x||input.y){s.goal=null;walk(h,{x:h.x+input.x*9,y:h.y+input.y*9},24,dt)}
  if(!demo)s.aim=input.aim||s.aim;
  if(s.goal)follow(h,s.goal,24,dt);
  s.men.slice(1).forEach((m,i)=>{const o={x:h.x+(i?11:-11),y:h.y+7};if(near(m,o)>30)follow(m,o,30,dt);else if(near(m,o)>4)walk(m,o,27,dt)});
  // The leader shoots where the player aims. Everyone else fires at the closest thing they can see.
  for(const u of [...s.men,...s.foes]){
   u.hurt-=dt;u.cd-=dt;
   const mine=u.lead&&!demo,list=u.foe?s.men:s.foes,t=mine?s.aim:list.filter(v=>near(u,v)<(u.foe?58:62)&&seen(u,v)).sort((a,b)=>near(u,a)-near(u,b))[0];
   if(t)u.face=t.y<u.y?-1:1;
   if(u.foe){
    if(t)u.awake=6;else u.awake=(u.awake||0)-dt;
    const push=s.wave||u.awake>0;
    if(push&&!(t&&near(u,t)<34))walk(u,t||h,11+2*s.level,dt);else if(!push&&u.home&&s.clock%4<1.2)walk(u,{x:u.home.x+8*Math.sin(u.home.x+Math.floor(s.clock/4)*2),y:u.home.y},9,dt)
   }
   if(!t||u.cd>0||mine&&!input.fire)continue;
   u.cd=u.foe?1.25-.08*Math.min(5,s.level):mine?.18:u.lead?.34:.62;
   // A shot leaves from the chest, so the player's is aimed from there too.
   const a=Math.atan2(t.y-u.y+(mine?3:0),t.x-u.x)+(rnd()-.5)*(u.foe?.24:mine?.05:.12),v=u.foe?74:130;
   s.shots.push({x:u.x+Math.cos(a)*4,y:u.y-3+Math.sin(a)*4,u:Math.cos(a)*v,v:Math.sin(a)*v,foe:u.foe,t:0});
   beep(u.foe?210:260,.012,.03)
  }
  for(const b of s.shots){
   b.t+=dt;b.x+=b.u*dt;b.y+=b.v*dt;const run=b.t*Math.hypot(b.u,b.v);
   if(b.x<0||b.x>W||b.y<12||b.y>H||run>72){b.dead=true;continue}
   if(run>9&&solid.some(w=>b.x>w.x&&b.x<w.x+w.w&&b.y+3>w.y&&b.y+3<w.y+w.h)){b.dead=true;s.bits.push({x:b.x,y:b.y,u:0,v:-12,t:.2,c:'#e8c79a'});continue}
   const t=(b.foe?s.men:s.foes).find(u=>u.hp>0&&Math.abs(u.x-b.x)<3.4&&Math.abs(u.y-3-b.y)<4.6);
   if(t){hurt(t,1);b.dead=true}
  }
  for(const b of s.bombs)if((b.t+=dt*1.5)>=1){b.dead=true;boom(b.to.x,b.to.y)}
  s.shots=s.shots.filter(b=>!b.dead);s.bombs=s.bombs.filter(b=>!b.dead);
  s.foes=s.foes.filter(u=>u.hp>0);s.men=s.men.filter(u=>u.lead||u.hp>0);
  if(h.hp<=0)return over('lost');
  if(!s.fuse&&near(h,cache)<8){s.fuse=true;s.score+=250;tell('TAKE IT TO THE RELAY');beep(880,.05,.2)}
  if(s.kit&&near(h,pump)<9&&s.men.some(u=>u.hp<u.max)){s.kit=false;for(const u of s.men)u.hp=u.max;s.frags++;tell('PATCHED UP');beep(780,.05,.25)}
  if(s.fuse&&near(h,relay)<13){
   if(!s.wave){s.wave=1;tell('HOLD THE RELAY!');reinforce()}
   s.hold+=dt;
   if(s.hold>5&&s.wave===1){s.wave=2;tell('MORE OF THEM!');reinforce()}
   if(s.hold>=12){s.score+=1000+Math.max(0,Math.round(120-s.clock))*10+s.men.length*200;over('won')}
  }
 }
 function reinforce(){for(let i=0;i<3+s.level;i++){let x=i%2?8:W-8,y=20+i*10;while(blocked(x,y))y+=3;s.foes.push(man(x,y,true,2))}}
 function over(phase){s.phase=phase;s.end=s.clock;beep(phase==='won'?880:120,.08,.5);best(s.score)}
 let top=0;try{top=+localStorage.getItem('oa.tiny')||0}catch{}
 function best(v){if(demo||v<=top)return;top=v;try{localStorage.setItem('oa.tiny',v)}catch{}}
 const text=(t,x,y,color='#fff6d8',align='center',size=8)=>{c.font='bold '+size+'px monospace';c.textAlign=align;c.fillStyle='#1a120c';c.fillText(t,x+1,y+1);c.fillStyle=color;c.fillText(t,x,y)};
 function sprite(u){
  const x=Math.round(u.x),y=Math.round(u.y),leg=Math.floor(u.step)%2,skin=u.foe?'#c99b7a':'#e2ab80',coat=u.hurt>0?'#fff':u.foe?'#5a626e':'#7b7a45';
  px(c,x-3,y+1,7,2,'#00000040');px(c,x-2,y-1,2,leg?2:3,'#3d3328');px(c,x+1,y-1,2,leg?3:2,'#3d3328');
  px(c,x-2,y-5,5,4,coat);if(!u.foe)px(c,x-2,y-5,5,1,'#f0641e');
  px(c,x-1,y-8,3,3,u.face<0?'#6b4a30':skin);
  if(u.lead){px(c,x-3,y-8,7,1,'#a8763f');px(c,x-1,y-10,3,2,'#a8763f')}else px(c,x-1,y-9,3,2,u.foe?'#3c434d':'#7b7a45');
  if(!u.lead||!s.aim)px(c,x+3,u.face<0?y-7:y-4,1,4,'#1c1c1c');
  if(u.lead&&s.aim){const d=near(s.aim,u)||1;for(let i=2;i<6;i++)px(c,x+(s.aim.x-u.x)/d*i,y-3+(s.aim.y-u.y)/d*i,1,1,'#1c1c1c')}
  if(u.lead&&s.fuse)px(c,x-4,y-5,2,4,'#ffd23f')
 }
 const h0=[0,0];
 function draw(waiting){
  if(!s)reset();
  c.drawImage(ground,...h0);
  if(!s.fuse){px(c,cache.x-4,cache.y-3,8,6,'#6b4a2a');px(c,cache.x-4,cache.y-1,8,1,'#ffd23f');if(s.clock%1<.6)text('v',cache.x,cache.y-6,'#ffd23f')}
  if(s.kit){px(c,pump.x+7,pump.y-1,6,5,'#eee');px(c,pump.x+9,pump.y,2,3,'#d02a20');px(c,pump.x+8,pump.y+1,4,1,'#d02a20')}
  // The relay mast and its ring.
  c.strokeStyle=s.fuse&&s.clock%.6<.4?'#ffd23f':'#ffffff55';c.beginPath();c.ellipse(relay.x,relay.y,13,8,0,0,7);c.stroke();
  for(let i=0;i<5;i++){px(c,relay.x-3+i*.5,relay.y-4-i*4,1,4,'#c0392b');px(c,relay.x+3-i*.5,relay.y-4-i*4,1,4,'#c0392b');px(c,relay.x-2+i*.4,relay.y-3-i*4,5-i,1,'#eadfc8')}
  px(c,relay.x,relay.y-25,1,2,s.clock%.8<.4?'#ff5a3a':'#7a2418');
  for(const u of [...s.men,...s.foes].filter(u=>u.hp>0).sort((a,b)=>a.y-b.y))sprite(u);
  for(const b of s.shots)px(c,b.x,b.y,2,1,b.foe?'#ff8a5a':'#fff4b0');
  for(const b of s.bombs)px(c,b.from.x+(b.to.x-b.from.x)*b.t,b.from.y+(b.to.y-b.from.y)*b.t-16*Math.sin(b.t*Math.PI),2,2,'#20281a');
  for(const b of s.bits)px(c,b.x,b.y,2,2,b.c);
  if(s.aim&&!demo&&s.phase==='play')for(const [a,b] of [[-4,0],[3,0],[0,-4],[0,3]])px(c,s.aim.x+a-(b?0:.5),s.aim.y+b-(a?0:.5),a?2:1,b?2:1,'#fff6d8');
  px(c,0,0,W,12,'#1b130d');text(String(s.score).padStart(5,'0'),3,9,'#ffb23a','left');text('HI '+top,W/2,9,'#e8dcc0');
  for(let i=0;i<s.men[0].max;i++)px(c,W-5-i*5,3,4,5,i<s.men[0].hp?'#e23b2a':'#4a2c22');
  for(let i=0;i<s.frags;i++){px(c,3+i*6,H-8,4,5,'#4d6b34');px(c,4+i*6,H-10,2,2,'#c9c2a8')}
  if(s.hold&&s.phase==='play'){px(c,40,16,80,5,'#1b130d');px(c,41,17,78*Math.min(1,s.hold/12),3,'#ffd23f')}
  if(waiting||demo){px(c,14,68,W-28,44,'#1b130dd8');text('DRY CREEKBED',W/2,84,'#ff8a2a','center',14);if(s.clock%1.2<.8||waiting)text(demo?'INSERT COIN':'PRESS START',W/2,102)}
  else if(s.phase!=='play'){px(c,14,76,W-28,40,'#1b130dd8');text(s.phase==='won'?'TOWN SAVED':'SQUAD LOST',W/2,92,s.phase==='won'?'#8dff9a':'#ff6a4a','center',13);text(s.phase==='won'?'START: LEVEL '+(s.level+1):'PRESS START',W/2,108)}
  else if(s.told>0)text(s.line,W/2,30,'#fff2c0')
 }
 reset();
 return {step,draw,frag,get over(){return s.phase!=='play'},get state(){return s},start(){s.phase==='won'?reset(s.level+1,s.score):reset()}}
}
// The cabinet stands by the neighbors. Its screen plays the demo until somebody takes a turn.
let arcade=null;
function creekCabinet(x,z,shown=()=>true){
 const root=new T.Group(),s=sculpt(91),side=0x7a2f22,trim=0xf2a33c,dark=0x1d1a19;root.name='Arcade cabinet';root.position.set(x,0,z);scene.add(root);
 // Side panels follow the cabinet's profile, front toward the south.
 const shape=[[-.42,0],[.36,0],[.36,.78],[.5,.9],[.46,1.02],[.12,1.12],[.02,1.62],[.2,1.72],[.2,1.98],[-.42,1.98]];
 for(const f of [-1,1])for(const [o,color] of [[.36,side],[.39,trim]]){
  const face=new T.ShapeGeometry(new T.Shape(shape.map(([b,y])=>new T.Vector2(o>.37?b*.94-.004:b,o>.37?.02+y*.97:y))));s.geo(face,f*o,0,0,1,1,1,o>.37?side:color,0,-Math.PI/2,0);s.geo(face,f*o,0,0,-1,1,1,o>.37?side:color,0,Math.PI/2,0)
 }
 for(let i=1;i<shape.length;i++){const [b,y]=shape[i-1],[d,h]=shape[i];if(i<5)s.quad(new T.Vector3(-.36,y,b),new T.Vector3(.36,y,b),new T.Vector3(.36,h,d),new T.Vector3(-.36,h,d),i===2?trim:dark);for(const f of [-1,1])s.bar([f*.375,y,b],[f*.375,h,d],.035,trim)}
 s.box(0,1,-.4,.72,1.96,.04,dark);s.box(0,1.97,-.11,.74,.04,.64,dark);s.quad(new T.Vector3(-.36,1.02,.46),new T.Vector3(.36,1.02,.46),new T.Vector3(.36,1.12,.12),new T.Vector3(-.36,1.12,.12),0x2f3a3c);
 s.box(0,.42,.37,.3,.34,.02,0x3a3634);for(const q of [-.06,.06])s.box(q,.46,.385,.03,.1,.01,0xffa040);
 // Stick, buttons and a stripe of creek along each side.
 s.rod(-.18,1.12,.3,.03,.12,0xb9bfba);s.geo(sceneryBall,-.18,1.2,.3,.04,.04,.04,0xd62f22);for(let i=0;i<3;i++)s.rod(.06+i*.1,1.08-.0*i,.3,.06,.04,[0xf2c230,0x3a8fd0,0xd62f22][i]);
 for(const f of [-1,1]){s.box(f*.392,.55,-.05,.01,.16,.7,0xd9a25a);s.box(f*.394,.52,-.05,.01,.05,.7,0x4f86a0);s.geo(sceneryBall,f*.392,1.45,-.2,.006,.12,.12,trim)}
 s.box(0,.02,0,1.3,.04,1.3,0x9c8f79);s.mesh(root);
 const pane=(canvas,w,h,y,b,tilt)=>{const map=new T.CanvasTexture(canvas);map.magFilter=T.NearestFilter;map.minFilter=T.LinearFilter;map.generateMipmaps=false;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));m.position.set(0,y,b);m.rotation.x=tilt;root.add(m);return map};
 const sign=document.createElement('canvas');sign.width=256;sign.height=84;{const g=sign.getContext('2d'),f=g.createLinearGradient(0,0,0,84);f.addColorStop(0,'#ffcf5a');f.addColorStop(1,'#e2561c');g.fillStyle=f;g.fillRect(0,0,256,84);g.fillStyle='#5a1f12';g.font='bold 34px Georgia, serif';g.textAlign='center';g.fillText('DRY',128,36);g.fillText('CREEKBED',128,70)}
 pane(sign,.7,.24,1.85,.205,0);
 const glass=document.createElement('canvas'),demo=tinyCreek(glass,true),screen=pane(glass,.62,.52,1.37,.082,-.2);
 let next=0;
 const close=()=>shown()&&focus.x>x-14&&focus.x<x+14&&Math.abs(focus.z-z)<14&&zoom<40;
 // On a mission a soldier plays, not the commander behind the screen. It is worked like the
 // garage and hangar buttons: a right-click sends the nearest man to the spot in front of it.
 const stand=V(x,z+.88),player=handyman([stand],()=>Math.PI,.7,()=>playArcade()),on=(px,py)=>{const [a,b]=at(V(x,z),1.1);return Math.hypot(px-a,(py-b)*.6)<=Math.max(20,.6*height/zoom)};
 return arcade={root,
  show(){activeDrill=null;select([]);rangeView(V(x,z,1.1),Math.max(4.4,5*height/width),0,26)},
  tick(dt=0){player.step(dt);if(clock<next||!close())return;const step=Math.min(.1,clock-next+.05);next=clock+.05;demo.step(step);demo.draw();screen.needsUpdate=true},
  // In the range it opens at once.
  click(px,py){if(!close()||!on(px,py))return false;playArcade();return true},
  penEntry:V(x,z,2.2),gateLabel:()=>'Right-click to play',gateSpot:()=>player.spot(),
  gateAt:(px,py)=>shown()&&on(px,py)&&player.seen(),
  toggleGate(){if(!player.send())say('Nobody can reach the cabinet.')},
  label(){
   if(!practice||!close())return;const [a,b]=at(V(x,z),2.2),t='Click to play';ctx.save();ctx.font='bold 13px Segoe UI';ctx.textAlign='center';const w=ctx.measureText(t).width+18;
   ctx.fillStyle='#1b211df0';ctx.fillRect(a-w/2,b-24,w,24);ctx.fillStyle='#ffb457';ctx.fillText(t,a,b-7);ctx.restore()
  }}
}
function playArcade(){
 if(document.getElementById('arcade'))return;
 const box=document.createElement('div');box.id='arcade';
 box.innerHTML='<style>#arcade{position:fixed;inset:0;z-index:60;background:#0b0806e8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;touch-action:none;user-select:none;font:bold 14px Segoe UI,sans-serif;color:#f6e6c2}#arcade canvas{image-rendering:pixelated;height:min(76vh,calc(94vw*1.3));aspect-ratio:160/208;border:10px solid #2a1711;border-radius:14px;outline:4px solid #f2a33c;box-shadow:0 0 70px #ff8a2a55;cursor:crosshair;touch-action:none}#arcade div{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}#arcade span{text-align:center;padding:0 12px}#arcade button{font:inherit;color:#201a10;background:#ffb457;border:0;border-radius:4px;padding:11px 20px;cursor:pointer}</style><canvas></canvas><div><button data-a="start">Start</button><button data-a="frag">Grenade</button><button data-a="exit">Leave</button></div><span>'+(onPhone?'Left thumb moves. Right thumb aims and fires. Your men shoot by themselves.':'WASD or the arrows move. Aim with the mouse and hold to fire. G or Space throws a grenade at the crosshair. Your men shoot by themselves.')+'</span>';
 document.body.appendChild(box);
 const view=box.querySelector('canvas'),game=tinyCreek(view),held={};let last=0,waiting=true,aim=null,fire=false,move=null,turn=null,live=true;
 const start=()=>{if(waiting||game.over){waiting=false;aim=null;game.start()}};
 // A mission waits while somebody plays.
 const held0=!practice&&!paused;if(held0)paused=true;
 const leave=()=>{live=false;if(held0)paused=false;box.remove();removeEventListener('keydown',key,true);removeEventListener('keyup',key,true);for(const k in keys)keys[k]=false};
 // The range must not hear these keys.
 function key(e){
  const k=e.key.toLowerCase(),on=e.type==='keydown';e.stopImmediatePropagation();
  if(k==='tab')return;e.preventDefault();
  if(on&&!e.repeat){if(k==='escape')return leave();if(k==='enter')start();if(k===' '&&(waiting||game.over))start();else if(k===' '||k==='g')waiting||game.frag()}
  held[k]=on
 }
 addEventListener('keydown',key,true);addEventListener('keyup',key,true);
 const spot=e=>{const r=view.getBoundingClientRect(),b=view.clientLeft;aim={x:(e.clientX-r.left-b)/(r.width-2*b)*tinySize[0],y:(e.clientY-r.top-b)/(r.height-2*b)*tinySize[1]}};
 // Each thumb is a stick, centered where it came down: the left half of the screen moves, the right half aims.
 const stick=(o,e)=>{const x=e.clientX-o.x,y=e.clientY-o.y,d=Math.hypot(x,y);return d<8?null:{x:x/d,y:y/d}};
 box.onpointerdown=e=>{
  if(e.target.closest('button'))return;
  if(waiting||game.over)return start();
  if(e.pointerType!=='touch'){spot(e);fire=e.button===0||fire;return}
  const o={id:e.pointerId,x:e.clientX,y:e.clientY,to:null};if(e.clientX<innerWidth/2)move=o;else turn=o
 };
 box.onpointermove=e=>{if(e.pointerType!=='touch')return spot(e);for(const o of [move,turn])if(o?.id===e.pointerId)o.to=stick(o,e)||o.to};
 box.onpointerup=box.onpointercancel=e=>{if(e.pointerType!=='touch'){if(e.button===0)fire=false;return}if(move?.id===e.pointerId)move=null;if(turn?.id===e.pointerId)turn=null};
 box.oncontextmenu=e=>e.preventDefault();
 for(const b of box.querySelectorAll('button'))b.onclick=()=>{b.blur();({start,frag:()=>waiting||game.frag(),exit:leave})[b.dataset.a]()};
 const loop=t=>{
  if(!live)return;
  const dt=Math.min(.05,(t-last)/1000||0);last=t;
  const x=(held.d||held.arrowright?1:0)-(held.a||held.arrowleft?1:0),y=(held.s||held.arrowdown?1:0)-(held.w||held.arrowup?1:0);
  if(turn?.to){const h=game.state.men[0];aim={x:h.x+turn.to.x*46,y:h.y+turn.to.y*46}}
  if(!waiting)game.step(dt,{x:x||move?.to?.x||0,y:y||move?.to?.y||0,aim,fire:fire||!!turn?.to});
  game.draw(waiting);requestAnimationFrame(loop)
 };
 requestAnimationFrame(loop)
}
