'use strict';
// Campaign 2, first test map: the models. Base buildings, oil derricks, the MCV and the supply trucks.
// bigbattle.js has the rules. Metres, +y up, doors and noses face +z. Tan, riveted and heavy, like the mechs.
// Everything that goes up does it in stages: a list of meshes that grow out of the ground one after another.
const KIT={TAN:0x9d8449,LITE:0xc4a365,SHADE:0x685a39,DEEP:0x4f452e,RED:0xd8392a,METAL:0x5a5850,DARK:0x2f2f2e,BLACK:0x17191a,BOLT:0xd8bf85,BONE:0xe9dfc6,YELLOW:0xe0a02c,RUST:0x7f4c2a,PAD:0xa09078,WOOD:0x8c6238,BLUE:0x2f5fb0};
// The enemy's buildings are the same ones in cold grey.
const SSF={...KIT,TAN:0x68727a,LITE:0x8d989e,SHADE:0x454e56,DEEP:0x343b42,RED:0x2f6fd0,YELLOW:0xb9c2c6,RUST:0x4d5a62};
// And the second player's in two-player battles.
const BLUE={...KIT,RED:0x2f6fd0};
// A casting with its edges cut off, a darker foot and a lighter lid.
function casting(s,x,y,z,w,h,d,c,lid=shadeHex(c,1.16),cut=.22){
 const k=Math.min(cut,w*.3,d*.3),ring=(o,v)=>{const a=w/2-o,b=d/2-o;return [[-a,-b+k],[-a,b-k],[-a+k,b],[a-k,b],[a,b-k],[a,-b+k],[a-k,-b],[-a+k,-b]].map(([p,q])=>new T.Vector3(x+p,v,z+q))};
 const foot=Math.min(.22,h*.2),top=Math.min(.2,h*.18);
 s.loft([ring(-.05,y),ring(-.05,y+foot),ring(0,y+foot+.02),ring(0,y+h-top),ring(k*.6,y+h)],(i,j)=>i<2?shadeHex(c,.66):i<4?c:lid)
}
// Plates, ribs and bolts down one wall. face 0 front, 1 right, 2 back, 3 left.
function plating(s,x,y,z,w,h,d,face,c,n,C){
 const turn=face*Math.PI/2,out=(face%2?w:d)/2,long=face%2?d:w,cs=Math.cos(turn),sn=Math.sin(turn);
 const put=(u,v,o,ww,hh,dd,col)=>s.box(x+u*cs+(out+o)*sn,y+v,z-u*sn+(out+o)*cs,ww,hh,dd,col,0,turn);
 for(let i=0;i<=n;i++){const u=(i/n-.5)*(long-.5);put(u,h/2,.03,.16,h-.5,.1,shadeHex(c,.8));for(const v of [.5,h/2,h-.5])put(u,v,.09,.07,.07,.05,C.BOLT)}
 for(let i=0;i<n;i++)put(((i+.5)/n-.5)*(long-.5),h*.42,.02,(long-.5)/n-.42,h*.44,.06,i%2?c:shadeHex(c,1.1))
}
function hazard(s,x,y,z,w,h=.2,C=KIT){const n=Math.round(w/.4);for(let i=0;i<n;i++)s.box(x+((i+.5)/n-.5)*w,y,z,w/n,h,.05,i%2?C.BLACK:C.YELLOW)}
function lattice(s,w0,w1,h,rows,c,lite,y0=0){
 const at=(a,b,k)=>{const w=(w0+(w1-w0)*k)/2;return [a*w,y0+h*k,b*w]},C=[[-1,-1],[1,-1],[1,1],[-1,1]];
 for(let j=0;j<4;j++){const [a,b]=C[j],[e,f]=C[(j+1)%4];s.bar(at(a,b,0),at(a,b,1),.17,c);
  for(let i=0;i<rows;i++){const k=i/rows,m=(i+1)/rows;s.bar(at(a,b,m),at(e,f,m),.09,lite);s.bar(i%2?at(a,b,k):at(e,f,k),i%2?at(e,f,m):at(a,b,m),.07,lite)}}
}
function baseSlab(s,w,d,C){
 s.box(0,.07,0,w-.2,.14,d-.2,C.PAD);for(let x=-w/2+3;x<w/2-.1;x+=3)s.box(x,.145,0,.06,.01,d-.3,shadeHex(C.PAD,.8));for(let z=-d/2+3;z<d/2-.1;z+=3)s.box(0,.146,z,w-.3,.01,.06,shadeHex(C.PAD,.8));
 for(const a of [-1,1])for(const b of [-1,1]){s.box(a*(w/2-.35),.3,b*(d/2-.35),.34,.5,.34,C.YELLOW);s.box(a*(w/2-.35),.34,b*(d/2-.35),.36,.16,.36,C.BLACK)}
}
// A model is {g, stages, tick}. Each stage is one mesh or group standing on the ground.
function baseModel(type,enemy){
 const blue=inBlue(enemy),sign=blue?'#26406b':'#7b2a1e',C=enemy&&!net.duel?SSF:blue?BLUE:KIT,g=new T.Group(),stages=[],stage=(seed,f)=>{const s=sculpt(seed),root=new T.Group();f(s,root);if(s.count)s.mesh(root);g.add(root);stages.push(root);return root};
 const flag=(s,x,z,h)=>{s.bar([x,0,z],[x,h,z],.09,C.METAL);s.box(x+.75,h-.5,z,1.4,.85,.04,C.RED);s.box(x+.45,h-.5,z,.3,.3,.06,C.BONE,0,0,.78)};
 const lamp=(s,x,y,z)=>{s.box(x,y,z,.3,.2,.22,C.DARK);s.box(x,y-.02,z+.12,.22,.13,.03,0xffe9a6)};
 const moving=[];let w=12,d=12,h=4,walls;
 if(type==='core'){
  h=4.2;
  stage(1,s=>baseSlab(s,12,12,C));
  stage(2,s=>{casting(s,0,.14,-1.4,9.4,3.4,6.6,C.TAN);for(const f of [1,2,3])plating(s,0,.14,-1.4,9.4,3.4,6.6,f,C.TAN,5,C)});
  stage(3,(s,root)=>{
   // Armoured porch, blast door and slit windows.
   casting(s,0,.14,2.3,4.2,2.9,1.6,C.LITE);s.box(0,1.25,3.13,1.7,2.1,.1,C.DARK);for(const q of [-1,1]){s.box(q*.42,1.25,3.19,.74,1.9,.08,C.SHADE);s.box(q*.42,1.75,3.24,.44,.34,.03,0xffd98a)}hazard(s,0,2.52,3.14,2.4);
   for(const q of [-1,1]){plating(s,q*3.4,.14,-1.4,2.4,3.4,6.6,0,C.TAN,2,C);s.box(q*3.4,2.35,1.99,1.7,.34,.08,C.BLACK);s.box(q*3.4,2.35,2.03,1.5,.18,.04,0xffd98a);s.box(q*3.4,2.66,2.1,1.9,.09,.4,C.SHADE,.25);lamp(s,q*1.7,3.1,3.15)}
   signBoard(root,enemy&&!net.duel?'SSF COMMAND':'FIELD HQ',0,3.2,3.45,3.6,sign)
  });
  stage(4,(s,root)=>{
   // Upper deck: operations room, generator stacks and a tank of its own.
   casting(s,-1.6,3.5,-2.2,5,2.2,3.8,C.LITE);s.box(-1.6,4.9,-.26,4.1,.7,.08,C.BLACK);for(let i=0;i<4;i++)s.box(-3.1+i,4.9,-.2,.78,.52,.04,0x8fc3cf);for(const q of [-1,1])s.box(-1.6+q*2.52,4.9,-2.2,.06,.6,2.6,0x5f8894);
   s.turned(3,-3,[[3.5,1.05],[5.2,1.05],[5.5,.7],[5.55,.001]],C.RED,18);s.turned(3,-3,[[4.1,1.08],[4.5,1.08]],C.BONE,18);for(const q of [0,.8])s.turned(3.4-q,-.6,[[3.5,.16],[5.4,.16],[5.42,.22],[5.6,.2]],C.RUST,10);
   for(let i=0;i<9;i++)s.bar([-4.5+i*1.12,3.55,1.75],[-4.5+i*1.12,4.4,1.75],.05,C.YELLOW);s.bar([-4.5,4.4,1.75],[4.46,4.4,1.75],.06,C.YELLOW)});
  stage(5,(s,root)=>{
   const t=sculpt(51),m=new T.Group();lattice(t,1.1,.5,6,5,C.METAL,C.LITE);m.position.set(-3.4,5.6,-3);root.add(m);t.mesh(m);
   const dish=new T.Group(),p=sculpt(52);p.turned(0,0,[[0,.2],[.1,.7],[.35,1.25],[.38,1.25],[.14,.66],[.06,.001]],C.BONE,18);p.bar([0,.1,0],[0,.9,0],.06,C.DARK);const tilt=new T.Group();tilt.rotation.x=1.1;tilt.position.y=.3;dish.add(tilt);p.mesh(tilt);dish.position.set(-3.4,11.7,-3);root.add(dish);moving.push(t=>dish.rotation.y=t*.7);
   flag(s,5.2,3.4,6.4);for(const [x,z,k] of [[-4.6,4.4,0],[-3.1,4.6,.1],[4.4,4.6,-.1]])for(let i=0;i<3;i++)s.box(x,.33+i*.3,z,1.25-.16*i,.28,.55,i%2?0xa98f5c:0x8f7849,0,k)})
 }else if(type==='barracks'){
  d=9;h=3.8;
  stage(1,s=>baseSlab(s,12,9,C));
  // A ribbed arched hut.
  const arch=(s,z0,z1,r,c,wide=1.5)=>s.loft([z0,z1].map(z=>Array.from({length:15},(_,i)=>{const a=Math.PI*i/14;return new T.Vector3(r*wide*Math.cos(a),.14+r*Math.sin(a),z)})),(i,j)=>j===14?C.DARK:typeof c==='function'?c(j):c);
  stage(2,s=>{for(let i=0;i<7;i++)arch(s,-3.9+i*1.02,-3.72+i*1.02,3.42,C.SHADE)});
  stage(3,s=>{for(let i=0;i<6;i++)arch(s,-3.72+i*1.02,-2.88+i*1.02,3.3,j=>(i+j)%3?C.TAN:shadeHex(C.TAN,1.1));arch(s,-3.72,-3.66,3.2,C.LITE)});
  stage(4,(s,root)=>{
   arch(s,2.2,2.5,3.52,C.LITE);casting(s,0,.14,2.9,3.2,2.7,1.5,C.LITE);s.box(0,1.2,3.68,1.3,2.05,.1,C.DARK);s.box(0,1.2,3.74,1.1,1.9,.06,C.RED);s.box(0,1.7,3.79,.5,.34,.03,0xffd98a);hazard(s,0,2.42,3.68,1.8);
   for(const q of [-1,1]){s.box(q*3.1,1.6,2.53,1.3,.9,.06,C.BLACK);s.box(q*3.1,1.6,2.57,1.1,.7,.04,0xffd98a);s.box(q*3.1,1.6,2.6,.07,.74,.04,C.SHADE);lamp(s,q*1.1,2.7,3.72)}
   signBoard(root,enemy&&!net.duel?'SSF BARRACKS':'BARRACKS',0,3.75,3.3,3.2,sign)});
  stage(5,s=>{flag(s,-5.3,3.7,5.6);for(const x of [-2.4,0,2.4])roofVent(s,x,x?2.86:3.4,-1,.8);for(let i=0;i<3;i++){s.box(4.7,.5+i*.02,2+i*.75,.9,.7,.62,i%2?0x6b6140:0x5a5334);s.box(4.7,.88,2+i*.75,.94,.06,.66,0x7d7350)}for(let i=0;i<4;i++)s.box(-4.6,.33+i*.28,3.4,1.5-.12*i,.26,.5,i%2?0xa98f5c:0x8f7849)})
 }else if(type==='factory'){
  w=15;h=6;
  stage(1,s=>{baseSlab(s,15,12,C);hazard(s,0,.1,5.94,6.4,.12)});
  stage(2,s=>{for(let i=0;i<5;i++)for(const q of [-1,1]){s.box(q*6.6,2.6,-5+i*2.3,.4,5,.4,C.SHADE);s.bar([q*6.6,5,-5+i*2.3],[0,6.3,-5+i*2.3],.2,C.SHADE)}});
  stage(3,s=>{for(const q of [-1,1]){casting(s,q*6.3,.14,-.5,1.5,4.6,10,C.TAN);plating(s,q*6.3,.14,-.5,1.5,4.6,10,q>0?1:3,C.TAN,6,C)}casting(s,0,.14,-5.1,12,4.6,1,C.TAN);plating(s,0,.14,-5.1,12,4.6,1,2,C.TAN,6,C);s.box(0,.16,-.3,11.2,.04,9,0x4b4740)});
  stage(4,(s,root)=>{
   // Saw-tooth roof with glass on the steep sides.
   for(let i=0;i<4;i++){const z=-5.2+i*2.45;const P=(x,y,o)=>new T.Vector3(x,y,z+o);for(const q of [-1,1])s.tri(P(q*7,4.7,0),P(q*7,4.7,2.45),P(q*7,6.1,2.2),C.SHADE);s.quad(P(-7,4.7,0),P(7,4.7,0),P(7,6.1,2.2),P(-7,6.1,2.2),i%2?C.LITE:shadeHex(C.LITE,.93));s.quad(P(-7,4.7,2.45),P(7,4.7,2.45),P(7,6.1,2.2),P(-7,6.1,2.2),0x6d98a2);for(let k=-3;k<=3;k++)s.box(k*2.2,5.4,z+2.36,.12,1.3,.1,C.SHADE,-.18)}
   casting(s,0,4.1,4.5,14,1.5,.9,C.LITE);hazard(s,0,4.2,4.98,7);signBoard(root,enemy&&!net.duel?'SSF ARMOR':'ARMOR WORKS',0,5.02,5.05,5,sign)});
  stage(5,(s,root)=>{
   for(const q of [-1,1]){casting(s,q*5.2,.14,4.5,3.4,4,.9,C.LITE);lamp(s,q*3.9,3.7,5);plating(s,q*5.2,.14,4.5,3.4,4,.9,0,C.LITE,3,C)}
   s.turned(5.6,-3.6,[[4.8,.7],[9.4,.5],[9.5,.66],[9.9,.66],[9.9,.4]],C.RUST,14);s.turned(5.6,-3.6,[[8.4,.57],[8.9,.56]],C.BONE,14);s.turned(4,-4,[[4.8,.4],[7.8,.34],[7.9,.44],[8.1,.42]],C.RUST,12);
   // The gantry runs over the work floor.
   const t=sculpt(55),m=new T.Group();t.box(0,4.1,0,10.6,.4,.5,C.YELLOW);t.box(0,3.7,0,.9,.5,.8,C.DARK);t.bar([0,3.5,0],[0,2.2,0],.06,C.BLACK);t.box(0,2.1,0,.3,.3,.3,C.RED);t.mesh(m);root.add(m);moving.push(t=>m.position.z=2.6*Math.sin(t*.35)-.8)})
 }else if(type==='yard'){
  w=15;h=6.4;walls=mechYard(stage,moving,C,sign);
 }else if(type==='radar'){
  d=9;h=5;radarStation(stage,moving,C,sign,flag);
 }else if(type==='depot'){
  d=9;h=4.4;
  stage(1,s=>baseSlab(s,12,9,C));
  stage(2,s=>{for(const x of [-3.4,1.2])storageTank(s,x,-1.5,2.05,2.1,C.LITE,{band:C.RED,stair:x<0?2.6:3.6})});
  stage(3,s=>{s.turned(-3.4,-1.5,[[2.2,2.05],[4.1,2.05],[4.2,2.12],[4.35,2.0],[4.8,.9],[4.85,.001]],C.LITE,24);s.turned(1.2,-1.5,[[2.2,2.05],[4.1,2.05],[4.2,2.12],[4.35,2.0],[4.8,.9],[4.85,.001]],C.LITE,24);for(const x of [-3.4,1.2])s.turned(x,-1.5,[[2.9,2.07],[3.5,2.07]],C.RED,24)});
  stage(4,(s,root)=>{pumpSet(s,-2.4,2.6,0,C.RED,.9);pipeRun(s,[[-1.7,1.5,2.6],[-1.7,1.5,1],[1.2,1.5,1],[1.2,1.5,.4]],.14,C.YELLOW);pipeRun(s,[[-3.4,.5,.6],[-3.4,.5,2.6]],.14,C.YELLOW);casting(s,4.6,.14,-2.4,2,2.6,3,C.TAN);s.box(4.6,1.2,-.86,.9,1.9,.08,C.DARK);signBoard(root,'OIL DEPOT',1.2,.62,2.3,2.6,sign)});
  // The arm the harvesters unload under.
  stage(5,s=>{for(const q of [-1,1])s.bar([3.6+q*.5,.1,2.2],[3.6,4.2,2.6],.16,C.YELLOW);s.bar([3.6,4.2,2.6],[3.6,4.2,4.3],.22,C.YELLOW);s.bar([3.6,4.2,2.9],[3.6,2.7,2.9],.06,C.BLACK);s.turned(3.6,4.1,[[2.5,.12],[2.8,.3],[4.1,.22]],C.DARK,10);flag(s,5.5,3.9,5)})
 }
 // Anything above this stage of the work is not there yet.
 const show=k=>stages.forEach((m,i)=>{const t=clamp(k*stages.length-i,0,1);m.visible=t>0;m.scale.y=Math.max(.02,smooth(t))});
 return {g,w,d,h,walls,show,tick:(t,b)=>{for(const f of moving)f(t,b)}}
}
// The Radar Station: a white dome on a concrete drum, a tall height finder that nods on the roof, and the plotting room,
// whose front is open so the big scope and the consoles show.
function radarStation(stage,moving,C,sign,flag){
 const GREEN=0x6ef0a0,AMBER=0xffc45a,glow=rigCarrier.light??=new T.MeshBasicMaterial({vertexColors:true}),X=-3,R=2.55;
 const lit=(root,seed,f)=>{const s=sculpt(seed);f(s);const m=s.mesh(root);m.material=glow;m.castShadow=false;return m},group=(root,x,y,z)=>{const m=new T.Group();m.position.set(x,y,z);root.add(m);return m};
 stage(1,s=>{baseSlab(s,12,9,C);hazard(s,2.9,.1,4.42,4.6,.12);s.box(2.9,.16,1.9,5.2,.05,4.6,0x58606a)});
 stage(2,s=>{
  s.turned(X,-.9,[[.14,2.9],[.5,2.9],[.56,2.6],[2.5,2.45],[2.56,2.75],[2.8,2.75],[2.84,2.1]],C.TAN,16);for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;s.box(X+2.56*Math.sin(a),1.5,-.9+2.56*Math.cos(a),.3,2,.3,C.SHADE,0,a)}
  s.box(X,1.2,1.62,1.1,2,.2,C.DARK);s.box(X,1.2,1.74,.9,1.8,.06,C.RED);s.box(X,1.7,1.79,.4,.3,.03,0xffd98a);
  casting(s,2.9,.14,-2.3,5.6,3.3,3.6,C.TAN);plating(s,2.9,.14,-2.3,5.6,3.3,3.6,2,C.TAN,3,C);plating(s,2.9,.14,-2.3,5.6,3.3,3.6,1,C.TAN,2,C)
 });
 // The dome, in flat panels with a frame between them.
 stage(3,s=>{
  const ico=new T.IcosahedronGeometry(R,2),p=ico.attributes.position,y=2.75+R*.72,low=y-R*.74,v=i=>new T.Vector3(p.getX(i)+X,Math.max(low,p.getY(i)+y),p.getZ(i)-.9),seen=new Set();
  for(let i=0;i<p.count;i+=3){const t=[v(i),v(i+1),v(i+2)];if(t.every(q=>q.y<=low+.01))continue;s.tri(...t,i/3%4===3?0xf3ecd9:i/3%2?0xe2dac4:0xeae2cd);
   for(const [a,b] of [[0,1],[1,2],[2,0]]){const k=[t[a],t[b]].map(q=>[q.x,q.y,q.z].map(n=>n.toFixed(2)).join()).sort().join(' ');if(!seen.has(k)){seen.add(k);s.bar(t[a].toArray(),t[b].toArray(),.05,0xa9a18c)}}}
  s.turned(X,-.9,[[2.8,1.95],[3.05,1.95],[3.1,1.75]],C.RED,20)
 });
 // The plotting room: the scope and the chart on the back wall, two consoles and a chair at each.
 stage(4,(s,root)=>{
  for(const q of [-1,1])s.box(2.9+q*2.68,.8,1.3,.24,1.3,3.6,C.TAN);for(const q of [-1,1])s.box(2.9+q*2.68,1.48,1.3,.34,.1,3.7,C.LITE);
  s.box(2.9,1.9,-.46,5,2.3,.1,C.DARK);s.bar([.3,3.3,.1],[5.5,3.3,.1],.1,C.SHADE);for(const x of [.5,5.3])s.bar([x,3.3,.1],[x,3.3,-.5],.1,C.SHADE);s.box(2.9,3.34,.0,5.4,.1,1.1,C.SHADE,.12);
  for(const x of [1.5,4.2]){s.box(x,.66,.75,1.7,.95,.7,C.SHADE);s.box(x,1.2,.62,1.7,.16,.9,C.BONE,-.35);s.box(x,.75,2.15,.55,.1,.5,C.RED);s.box(x,1.1,2.42,.55,.6,.09,C.RED);s.rod(x,.45,2.15,.1,.5,C.METAL);s.rod(x,.24,2.15,.5,.06,C.DARK)}
  lit(root,32,k=>{
   const cx=1.75,cy=2.02,z=-.39;for(let i=0;i<28;i++){const a=i*Math.PI/14;k.box(cx+.5*Math.sin(a),cy+.5*Math.cos(a),z,.24,1.0,.01,0x0c3326,0,0,-a)}
   for(const r of [.33,.66,.98])for(let i=0;i<36;i++){const a=i*Math.PI/18;k.box(cx+r*Math.sin(a),cy+r*Math.cos(a),z+.012,.03,r*.18,.01,GREEN,0,0,-a+Math.PI/2)}for(const a of [0,Math.PI/2])k.box(cx,cy,z+.011,1.96,.016,.01,0x2f9e6c,0,0,a);
   for(const [a,r] of [[.7,.5],[2.2,.8],[4,.62],[5.2,.3]])k.box(cx+r*Math.sin(a),cy+r*Math.cos(a),z+.02,.09,.09,.01,AMBER);
   // The chart: the road, the base in red and the targets in amber.
   k.box(4.1,2.02,z,1.95,1.9,.01,0x143044);for(let i=-2;i<3;i++){k.box(4.1+i*.38,2.02,z+.01,.012,1.8,.01,0x2c5a74);k.box(4.1,2.02+i*.36,z+.01,1.85,.012,.01,0x2c5a74)}for(const [a,b] of [[[-.85,-.6],[-.3,-.35]],[[-.3,-.35],[.1,.2]],[[.1,.2],[.8,.55]]])k.bar([4.1+a[0],2.02+a[1],z+.02],[4.1+b[0],2.02+b[1],z+.02],.05,0xd9c28a);k.box(3.5,1.5,z+.03,.16,.16,.01,0xff5a46);for(const [a,b] of [[.6,.7],[.2,.5],[.7,.1]])k.box(4.1+a,2.02+b,z+.03,.1,.1,.01,AMBER,0,0,.78);
   for(const [n,x] of [1.5,4.2].entries()){for(let i=0;i<9;i++)k.box(x-.66+i*.165,1.29,.7,.08,.03,.06,(i*3+n)%4?GREEN:0xff5a46,-.35);k.box(x-.3,1.37,.46,.5,.03,.3,0x0f4a36,-.35);k.box(x+.35,1.37,.46,.5,.03,.3,0x3a3320,-.35);k.box(x-.3,1.39,.46,.4,.02,.02,GREEN,-.35);k.box(x+.35,1.39,.46,.02,.02,.24,AMBER,-.35)}
  });
  // The sweep goes round on the big scope.
  const hand=group(root,1.75,2.02,-.36);lit(hand,33,k=>{k.box(0,.49,0,.03,.98,.01,0xd2ffe2);for(let i=1;i<6;i++)k.box(-.49*Math.sin(-i*.07),.49*Math.cos(i*.07),-.004*i,.07,.97,.004,[0,0x49c98a,0x38a672,0x2a835a,0x1e6346,0x154a36][i],0,0,i*.07)});moving.push(t=>hand.rotation.z=-t*1.5);
  signBoard(root,'RADAR STATION',2.9,.66,3.95,4,sign)
 });
 stage(5,(s,root)=>{
  // The height finder: a tall narrow dish on a turntable that looks up and down.
  s.turned(4.1,-2.6,[[3.4,.8],[3.6,.8],[3.66,.5],[4.1,.45]],C.METAL,16);const turn=group(root,4.1,4.1,-2.6),a=sculpt(37);a.rod(0,.1,0,.9,.2,C.DARK);for(const q of [-1,1])a.bar([q*.42,.15,-.1],[q*.3,1.5,0],.14,C.YELLOW);a.box(0,.5,-.35,.6,.6,.5,C.SHADE);a.mesh(turn);
  const nod=group(turn,0,1.5,0),b=sculpt(38),f=y=>.42*(y/1.9)**2,w=y=>.62*Math.sqrt(Math.max(.12,1-(y/2.05)**2));
  for(let j=0;j<12;j++){const y=-1.9+j*.345,n=y+.345,c=j%4===1?C.RED:C.LITE;b.box(0,(y+n)/2,(f(y)+f(n))/2,w((y+n)/2)*2,.35,.05,c,Math.atan2(f(n)-f(y),.345));for(const q of [-1,1])b.bar([q*w(y),y,f(y)],[q*w(n),n,f(n)],.07,C.METAL)}
  b.bar([0,-.2,0],[0,0,1.2],.07,C.METAL);b.bar([0,.5,.05],[0,0,1.2],.05,C.METAL);b.box(0,0,1.25,.24,.3,.24,C.RED);b.box(0,0,-.1,.7,.24,.24,C.DARK);b.mesh(nod);moving.push(t=>{turn.rotation.y=.5+.9*Math.sin(t*.22);nod.rotation.x=-.25+.3*Math.sin(t*1.3)});
  // Whips, an air conditioner, the generator and the cable from the dome.
  for(const [x,z,h] of [[.6,-3.7,4.6],[1.4,-3.8,3.6],[2.2,-3.7,4.1]]){s.rod(x,3.6,z,.16,.3,C.DARK);s.bar([x,3.7,z],[x+.08,3.7+h*.8,z],.045,C.METAL);s.box(x+.08,3.7+h*.8,z,.09,.12,.09,C.RED)}s.box(1.3,3.7,-2,1,.5,.9,C.SHADE);s.box(1.3,3.97,-2,.8,.05,.7,C.DARK);
  s.box(-4.6,.62,3.1,1.7,.95,.95,C.SHADE);s.box(-4.6,1.14,3.1,1.5,.1,.8,C.DARK);for(let i=0;i<5;i++)s.box(-5.1+i*.25,.65,3.6,.1,.6,.04,C.BLACK);s.turned(-4.1,3,[[1.1,.08],[1.7,.08]],C.RUST,8);
  {let a=[-3.7,.4,3];for(const q of [[-2,.22,2.9],[-.3,.22,1.6],[.2,.4,-.2]]){s.bar(a,q,.08,C.BLACK);a=q}}
  for(let i=0;i<4;i++)s.box(-1.9,.3+i*.26,3.7,1.5-.12*i,.24,.5,i%2?0xa98f5c:0x8f7849);flag(s,-5.5,-3.9,5.4)
 })
}
// The Mech Yard: an open bay on the left that a mech or a tank goes into, and on the right, without a roof, the room where
// pilots train. Behind them stand the Norther's own search radar, built large, and the satellite uplink.
// Returns what is solid, as [x, z, width, depth, height]. The bay is left out, so it can be walked into.
function mechYard(stage,moving,C,sign){
 const B=-2.75,GREEN=0x6ef0a0,AMBER=0xffc45a,CYAN=0x7fd8ee,glow=rigCarrier.light??=new T.MeshBasicMaterial({vertexColors:true});
 const lit=(root,seed,f)=>{const s=sculpt(seed);f(s);const m=s.mesh(root);m.material=glow;m.castShadow=false;return m},group=(root,x,y,z)=>{const m=new T.Group();m.position.set(x,y,z);root.add(m);return m};
 stage(1,s=>{baseSlab(s,15,12,C);s.box(B,.16,.3,6.9,.04,10.8,0x4b4740);hazard(s,B,.12,5.94,6.6,.12);for(const q of [-1,1]){for(let i=0;i<14;i++)s.box(B+q*3.3,.19,-4.6+i*.75,.22,.02,.75,i%2?C.BLACK:C.YELLOW);s.box(B+q*.85,.19,-.5,.7,.02,1.5,C.YELLOW);s.box(B+q*.85,.2,-.5,.5,.02,1.3,0x4b4740)}s.box(4.2,.2,-.1,6.2,.12,11,0x58606a);for(let i=0;i<6;i++)s.box(4.2,.265,-5+i*2,6.1,.01,.05,0x454c55)});
 // The frame over the bay. Nothing covers it, so whatever is being repaired can be seen.
 stage(2,s=>{
  for(const q of [-1,1]){for(const z of [-5.2,0,5]){s.box(B+q*3.75,3.2,z,.42,6.1,.42,C.SHADE);s.box(B+q*3.75,.4,z,.7,.5,.7,C.DARK);s.bar([B+q*3.75,4.9,z],[B+q*2.3,6.2,z],.16,C.SHADE)}s.box(B+q*3.75,6.3,-.1,.5,.4,10.9,C.TAN);s.box(B+q*3.45,6.05,-.1,.14,.16,10.6,C.METAL)}
  for(const z of [-5.2,5]){s.box(B,6.3,z,7.6,.4,.5,C.TAN);hazard(s,B,6.3,z+.27,4.2,.24)}
  casting(s,B,.14,-5.5,7.4,4.7,.8,C.TAN);plating(s,B,.14,-5.5,7.4,4.7,.8,2,C.TAN,4,C)
 });
 // Left side: tool wall, a walkway at the height of the cockpit, a spare gun and drums.
 stage(3,(s,root)=>{
  casting(s,-6.85,.14,-.3,.9,2.1,10.4,C.LITE,C.LITE,.05);s.box(-6.85,2.34,-.3,1.3,.12,10.6,C.METAL);for(let i=0;i<8;i++)s.bar([-7.4,2.4,-5.4+i*1.46],[-7.4,3.3,-5.4+i*1.46],.06,C.YELLOW);for(const y of [2.85,3.3])s.bar([-7.4,y,-5.4],[-7.4,y,4.85],.06,C.YELLOW);
  for(let i=0;i<5;i++){const z=-4.4+i*1.5;s.box(-6.38,1.25,z,.06,1.5,1.2,i%2?C.RED:C.SHADE);for(let k=0;k<4;k++)s.box(-6.34,.75+k*.36,z,.04,.05,1,C.DARK)}
  s.box(-6.3,.5,3.6,.5,.7,1.5,0x4c5236);for(let i=0;i<6;i++){const a=i*Math.PI/3;s.rod(-6.3+.11*Math.sin(a),1.2+.11*Math.cos(a),3.6,.08,1.7,C.DARK,Math.PI/2)}for(const z of [3,4.2])s.box(-6.3,.96,z,.34,.3,.12,C.METAL);
  for(const z of [-4,-2.9,1])s.box(-6.9,2.62,z,.5,.42,.7,z>0?C.RED:0x5b6444);
  for(let i=0;i<12;i++)s.bar([-7.35,.2+i*.18,5.1],[-6.6,.2+i*.18,5.1],.05,C.YELLOW);for(const x of [-7.35,-6.6])s.bar([x,.1,5.1],[x,2.5,5.1],.07,C.YELLOW);
  // The repair chart on the back wall: the mech in outline.
  s.box(B,3.15,-5.02,3.9,2.5,.14,C.DARK);
  lit(root,31,k=>{k.box(B,3.15,-4.94,3.6,2.2,.02,0x0c2a22);const L=(a,b)=>k.bar([B+a[0],3.1+a[1],-4.91],[B+b[0],3.1+b[1],-4.91],.05,GREEN);for(const q of [-1,1]){L([0,.75],[q*.55,.6]);L([q*.55,.6],[q*.6,-.05]);L([q*.6,-.05],[0,-.15]);L([q*.3,-.12],[q*.55,-.5]);L([q*.55,-.5],[q*.35,-.85]);L([q*.2,-.87],[q*.65,-.87]);L([q*.6,.4],[q*.95,.35]);L([q*.95,.5],[q*.95,-.05]);L([q*.8,-.05],[q*1.1,-.05]);k.box(B+q*1.45,3.15,-4.91,.3,1.5,.02,0x134434);for(let i=0;i<6;i++)k.box(B+q*1.45,2.55+i*.24,-4.9,.1+.03*((i*7)%5),.07,.02,i%4?GREEN:AMBER)}L([-.3,.95],[.3,.95]);L([0,.75],[0,.95])})
 });
 // Right side, seen from above: a low wall, server racks, a row of desks and two simulators.
 stage(4,(s,root)=>{
  const wall=(x,z,w,d)=>{s.box(x,.75,z,w,1.1,d,C.TAN);s.box(x,1.34,z,w+.1,.1,d+.1,C.LITE)};wall(7.2,-.1,.24,11.2);wall(1.28,-.1,.24,11.2);wall(2.3,5.5,2.2,.24);wall(6.2,5.5,2.1,.24);for(const x of [3.45,5.1])s.box(x,1.1,5.5,.2,1.9,.3,C.YELLOW);
  s.box(4.2,1.5,-5.55,6.2,2.7,.24,C.TAN);for(let i=0;i<6;i++){const x=1.95+i*.9;s.box(x,1.35,-4.95,.82,2.2,.9,i%3===2?C.SHADE:C.DARK);for(let k=0;k<5;k++)s.box(x,.55+k*.4,-4.49,.68,.28,.03,0x20262a)}s.box(4.2,2.56,-4.95,6.3,.2,1.3,C.SHADE);
  // Desks with their screens, and a chair at each.
  s.box(4.2,1,-2.35,5.4,.1,1,C.LITE);for(const x of [1.7,4.2,6.7])s.box(x,.6,-2.35,.1,.8,.9,C.SHADE);
  for(let i=0;i<4;i++){const x=2.15+i*1.37;s.box(x,1.38,-2.5,.86,.68,.6,C.BONE);s.box(x,1.42,-2.75,.6,.5,.4,C.PAD);s.box(x,1.08,-2,.62,.05,.24,C.SHADE);s.box(x,.72,-1.3,.5,.1,.5,C.RED);s.box(x,1.08,-1.04,.5,.62,.09,C.RED);s.rod(x,.45,-1.3,.1,.45,C.METAL);s.rod(x,.28,-1.3,.5,.06,C.DARK)}
  lit(root,32,k=>{
   for(let i=0;i<4;i++){const x=2.15+i*1.37,c=[GREEN,CYAN,GREEN,AMBER][i];k.box(x,1.4,-2.19,.68,.5,.02,0x0f2f2a);if(i===1)for(let r=1;r<4;r++)for(let a=0;a<12;a++)k.box(x+.075*r*Math.sin(a*.524),1.4+.075*r*Math.cos(a*.524),-2.175,.022,.022,.01,c);else for(let j=0;j<5;j++)k.box(x-.28+.14*((j*3+i)%3)/2+.1,1.58-j*.09,-2.175,.18+.06*((j+i)%3),.035,.01,c)}
   for(let i=0;i<6;i++)for(let r=0;r<5;r++)for(let j=0;j<4;j++)if((i*5+r*3+j*7)%4)k.box(1.95+i*.9-.24+j*.16,.55+r*.4,-4.465,.06,.06,.02,[GREEN,GREEN,AMBER,CYAN,0xff5a46][(i+r*2+j)%5])
  });
  // Simulators: the Norther's seat, two sticks and a wraparound of screens, on a base that rocks while somebody trains.
  for(const [n,x] of [2.75,5.7].entries()){
   s.turned(x,2.3,[[.2,.85],[.34,.85],[.38,.6],[.5,.5]],C.METAL,18);for(const a of [.5,2.6,4.7])s.bar([x+.6*Math.sin(a),.35,2.3+.6*Math.cos(a)],[x+.45*Math.sin(a+.5),.95,2.3+.45*Math.cos(a+.5)],.12,C.BOLT);
   const pod=group(root,x,.95,2.3),p=sculpt(33+n);p.box(0,.05,0,1.7,.14,2.2,C.SHADE);p.box(0,.34,.5,.62,.4,.6,C.DARK);p.box(0,.9,.84,.62,1,.16,C.DARK,-.12);p.box(0,1.46,.9,.36,.24,.14,C.RED,-.12);for(const q of [-1,1]){p.box(q*.55,.42,.3,.24,.5,.9,C.TAN);p.bar([q*.55,.65,.1],[q*.5,.95,0],.06,C.BLACK);p.box(q*.5,.98,0,.1,.14,.1,C.RED);p.box(q*.82,.8,-.35,.1,1.3,1,C.TAN,0,q*.28)}p.box(0,.45,-.75,1.5,.7,.3,C.TAN);p.box(0,1.1,-.92,1.6,.95,.12,C.TAN);p.mesh(pod);
   lit(pod,35+n,k=>{k.box(0,1.12,-.85,1.4,.74,.02,0x6fa6c4);k.box(0,.93,-.835,1.4,.36,.02,0xb98652);for(const [a,b,c] of [[-.4,.16,.2],[.1,.24,.16],[.45,.12,.26]])k.box(a,1.09+b/2,-.82,c,b,.02,0x7d5a3a);k.box(0,1.12,-.81,.18,.02,.01,GREEN);k.box(0,1.12,-.81,.02,.18,.01,GREEN);for(const q of [-1,1])k.box(q*.76,.95,-.36,.02,.66,.8,q>0?0x8d7a58:0x7e93a0,0,q*.28);for(let i=0;i<5;i++)k.box(-.4+i*.2,.83,-.62,.11,.06,.05,[GREEN,AMBER,CYAN][i%3])});
   let busy=0;moving.push((t,b)=>{busy+=((b?.queue.length>n?1:0)-busy)*.04;pod.rotation.set(busy*.13*Math.sin(t*1.9+n*2),0,busy*.15*Math.sin(t*1.3+n))})
  }
 });
 stage(5,(s,root)=>{
  // The name over the way in.
  const plate=signBoard(root,'MECH YARD',B,5.3,6.3,4,sign);plate.scale.y=1.05;
  // Search radar on a mast, the same curved mesh paddle and red feed as on the Norther's back.
  const m=sculpt(37),mast=group(root,2.5,2.65,-4.9);lattice(m,.95,.5,3.6,4,C.METAL,C.LITE);m.box(0,3.66,0,.8,.14,.8,C.SHADE);m.mesh(mast);
  const dish=group(root,2.5,6.4,-4.9),p=sculpt(38),f=x=>.55-.85*(1-(x/1.9)**2)*.5;p.rod(0,.1,0,.42,.3,C.DARK);p.bar([0,.2,0],[0,.75,-.1],.16,C.METAL);for(let i=0;i<9;i++){const x=-1.9+i*.475;p.bar([x,.35,f(x)],[x,1.75,f(x)],.06,C.LITE)}
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){const a=-1.9+i*.475,y=.35+j*.2;p.bar([a,y,f(a)],[a+.475,y,f(a+.475)],j%7?.035:.08,j%7?C.TAN:C.LITE)}p.bar([0,.4,.1],[0,.7,1.2],.07,C.METAL);p.box(0,.8,1.25,.34,.26,.26,C.RED);p.mesh(dish);moving.push(t=>dish.rotation.y=t*1.4);
  // Satellite uplink: a solid white dish that looks up at one spot in the sky, with its cable into the racks.
  s.turned(5.7,-4.85,[[2.65,.6],[2.8,.6],[2.84,.3],[3.5,.26],[3.52,.4],[3.66,.4]],C.METAL,16);
  const up=group(root,5.7,3.95,-4.85),d=sculpt(39);up.rotation.set(.85,-.35,0,'YXZ');d.turned(0,0,[[0,.25],[.1,.8],[.32,1.3],[.6,1.62],[.64,1.62],[.38,1.28],[.16,.78],[.08,.001]],C.BONE,26);for(const a of [0,2.1,4.2])d.bar([1.5*Math.sin(a),.58,1.5*Math.cos(a)],[0,1.6,0],.05,C.METAL);d.rod(0,1.6,0,.3,.34,C.RED);d.box(0,-.12,0,.6,.3,.6,C.SHADE);d.mesh(up);
  {let a=[5.3,3,-4.5];for(const q of [[5,2.72,-4.35],[4.3,2.7,-4.35],[4.1,2.2,-4.4]]){s.bar(a,q,.07,C.BLACK);a=q}}
  // Two arms hang from the frame. They fold away until there is something to weld.
  for(const q of [-1,1]){
   const car=group(root,B+q*3.1,5.95,-.5),a=sculpt(41+q);a.box(0,0,0,.6,.36,.9,C.YELLOW);a.mesh(car);const up=group(car,0,-.15,0),b=sculpt(44+q);b.rod(0,0,0,.34,.5,C.DARK,Math.PI/2);b.box(0,-.85,0,.26,1.6,.3,C.YELLOW);b.mesh(up);const fore=group(up,0,-1.65,0),c=sculpt(47+q);c.rod(0,0,0,.3,.42,C.DARK,Math.PI/2);c.box(0,-.6,0,.2,1.1,.22,C.YELLOW);c.rod(0,-1.25,0,.1,.3,C.METAL);c.rod(0,-1.42,0,.05,.12,C.RED);c.mesh(fore);
   let k=0;moving.push((t,b)=>{k+=((t-(b?.mending??-9)<.6?1:0)-k)*.05;up.rotation.z=q*(.12+k*.1*Math.sin(t*1.1+q));fore.rotation.z=-q*(2.5-k*(1.75+.3*Math.sin(t*1.7+q)));car.position.z=-.5+k*1.1*Math.sin(t*.6+q*1.5)})
  }
 });
 return [[B,-5.5,8.4,.9,4.8],[-6.85,-.1,1.1,11,2.4],[4.2,-.1,6.3,11.4,1.5]]
}
// Defenses. {g} is the base on the ground, and mount() puts the gun on the unit's own turret and cradle.
function defenseModel(type){
 if(type==='sentry')return sentryModel();
 const C=KIT,g=new T.Group(),base=new T.Group(),s=sculpt(91),nest=type==='nest',top=[];baseSlab(s,6,6,C);
 if(nest){
  for(let j=0;j<3;j++)for(let i=0;i<15;i++){const a=(i+(j%2)*.5)*.38+.5,r=2.1-j*.06;s.geo(sceneryBall,r*Math.sin(a+Math.PI-.15),.28+j*.25,r*Math.cos(a+Math.PI-.15),.46,.17,.25,[0xb39c6c,0xa58e60,0x97815a][(i+j)%3],0,a+Math.PI-.15,0)}
  s.turned(0,0,[[.14,.62],[.24,.62],[.3,.3],[.98,.24],[1,.4],[1.04,.4]],C.METAL,14);for(const [x,z] of [[1.15,-.5],[-1.1,-.7]]){s.box(x,.34,z,.5,.4,.36,0x5b6444);s.box(x,.56,z,.54,.05,.4,0x6d7753)}
 }else{
  casting(s,0,.14,0,4,1.3,4,C.TAN);for(const f of [0,1,2,3])plating(s,0,.14,0,4,1.3,4,f,C.TAN,3,C);hazard(s,0,.3,2.14,2.6,.2);s.turned(0,0,[[1.4,1.5],[1.52,1.5],[1.56,1.4]],C.METAL,24)
 }
 s.mesh(base);g.add(base);
 return {g,w:6,d:6,h:nest?1.9:2.8,fixed:true,
  mount(parts){
   // The tank code reads a track, so it gets one that does nothing.
   parts.tracks.push(Object.assign(hitbox(.1,.1,.1),{distance:0,roll(){}}));
   if(nest){
    const deck=new T.Group(),k=1.35;parts.turret.position.y=1.02;deck.scale.setScalar(k);parts.turret.add(deck);gunMount(deck,C.TAN);
    parts.cradle.position.set(0,.35*k,.42*k);const slide=parts.guns[0].parent,gun=new T.Group();gun.scale.setScalar(k);gun.position.z=.09;slide.add(gun);heavyGun(gun);parts.guns[0].position.set(0,.03*k,1.5*k+.09);top.push(parts.turret)
   }else{
    // The Behemoth's own turret and guns.
    const t=behemoth(0,0,false),deck=new T.Group();units.splice(units.indexOf(t),1);scene.remove(t.root,t.circle);
    deck.scale.copy(t.model.scale);deck.position.y=1.56;parts.body.remove(parts.turret);parts.body.add(deck);t.turret.position.set(0,0,0);deck.add(t.turret);Object.assign(parts,{turret:t.turret,cradle:t.cradle,guns:t.guns});top.push(deck)
   }
  },
  show(k){base.scale.y=Math.max(.02,smooth(Math.min(1,k*1.5)));for(const t of top)t.visible=k>=.85}
 }
}
// The remote sentry: a 1980s prototype. Concrete foundation, a big steel post, and on a turntable a lopsided steel housing
// with the Gunner's own M249 lying open beside it and a camera the size of a suitcase on top, all turning together.
function sentryModel(){
 const C={...KIT,TAN:0xa58e62,LITE:0xbda679,SHADE:0x7c6a47},g=new T.Group(),s=sculpt(93),top=[];
 s.loft([[1.18,0],[1.18,.24],[1.08,.34],[0,.35]].map(([r,y])=>[[-r,-r],[-r,r],[r,r],[r,-r]].map(([x,z])=>new T.Vector3(x,y,z))),(i)=>i?0xb3ada0:0x9a9488);
 for(let i=0;i<14;i++){const a=i*2.4;s.geo(rock,1.3*Math.sin(a),.05,1.3*Math.cos(a),.1+.05*(i%3),.07,.09,i%2?0x8f8676:0xa79c88,0,a,0)}
 // Spent brass on the right, where the gun throws it.
 for(let i=0;i<16;i++){const a=i*2.4,r=.07+.07*Math.sqrt(i);s.rod(-.84+r*Math.sin(a)*.7,.36,.5+r*Math.cos(a)*1.5,.026,.085,C.BOLT,Math.PI/2,a*1.7,0)}
 // Foot plate with its bolts, and the post.
 s.box(0,.38,0,1.1,.08,1.1,C.SHADE);for(const a of [-1,1])for(const b of [-1,1]){s.rod(a*.44,.46,b*.44,.12,.12,C.METAL);s.rod(a*.44,.55,b*.44,.05,.12,C.BOLT);s.box(a*.34,.55,0,.2,.28,.06,C.SHADE)}
 casting(s,0,.42,0,.58,1.2,.58,C.TAN,C.LITE,.05);for(const [x,y] of [[-.15,.72],[.13,.9],[-.09,1.12],[.16,1.34],[.14,.62]])s.rod(x,y,.3,.055,.02,C.BLACK,Math.PI/2);s.box(0,1.65,0,.8,.08,.8,C.SHADE);for(const q of [-1,1])s.box(q*.37,1.53,0,.1,.2,.3,C.SHADE);
 // Control box on the post, its switches, the yellow tag and the cables that run down to the ground.
 s.box(.43,1.02,.12,.28,.44,.38,C.TAN);s.box(.43,1.03,.32,.24,.36,.03,C.BLACK);for(let i=0;i<6;i++)s.box(.37+(i%3)*.06,1.12-.1*Math.floor(i/3),.345,.035,.045,.02,[0xd8392a,0xe9dfc6,0x6ecb72][i%3]);s.box(.57,.7,.3,.07,.16,.02,0xf0c61e);
 s.box(.5,1.44,-.14,.32,.22,.28,C.SHADE);for(const q of [-1,1])s.rod(.68,1.44,-.14+q*.07,.07,.06,C.METAL,0,0,Math.PI/2);{let p=[.7,1.44,-.07];for(const q of [[.8,1.34,-.02],[.8,1.16,.02],[.58,1.06,.06]]){s.bar(p,q,.035,C.BLACK);p=q}}
 for(const o of [0,.09]){let p=[.38+o,.8,.22];for(const q of [[.42+o,.56,.36],[.54+o,.4,.5],[.8+o,.37,.62],[1.03+o,.36,.4]]){s.bar(p,q,.04,C.BLACK);p=q}}
 s.mesh(g);
 // A plate cut to a [z,y] outline, between two x.
 const slab=(t,pts,x0,x1,c)=>{const turn=pts.reduce((n,[z,y],i)=>{const [a,b]=pts[(i+1)%pts.length];return n+z*b-a*y},0);t.loft([x0,x1].map(x=>(turn>0?[...pts].reverse():pts).map(([z,y])=>new T.Vector3(x,y,z))),c)};
 return {g,w:3,d:3,h:2.7,fixed:true,
  mount(parts){
   parts.tracks.push(Object.assign(hitbox(.1,.1,.1),{distance:0,roll(){}}));
   const t=sculpt(94),deck=new T.Group();parts.turret.position.y=1.7;parts.turret.add(deck);
   t.turned(0,0,[[0,.44],[.07,.44],[.09,.36],[.16,.36]],C.METAL,22);for(let i=0;i<12;i++){const a=i*Math.PI/6;t.rod(.4*Math.sin(a),.08,.4*Math.cos(a),.05,.04,C.BOLT)}
   // Lopsided: the tall electronics box stands left of the gun and reaches forward, the low one sits behind it, and the gun's right side and top are open.
   casting(t,.47,.16,-.29,.62,.72,1.3,C.TAN,C.LITE,.04);casting(t,-.14,.16,-.42,.6,.54,1.04,C.TAN,C.LITE,.04);
   t.box(.1,.17,.28,.98,.08,.72,C.SHADE);slab(t,[[.08,.2],[.08,.54],[.34,.5],[.66,.36],[.94,.34],[.94,.2]],-.43,-.36,C.TAN);slab(t,[[.34,.2],[.34,.36],[.94,.3],[.94,.2]],.5,.57,C.TAN);
   for(const z of [.2,.5,.84])t.rod(-.44,.28,z,.05,.03,C.BOLT,0,0,Math.PI/2);
   // Door on the long side, its hinges and bolts; louvres behind; a lid, hinge and lifting eyes on top.
   t.box(.79,.53,-.52,.03,.52,.72,C.LITE);for(const y of [.36,.7]){t.rod(.81,y,-.15,.05,.13,C.SHADE);t.rod(.81,y,-.8,.05,.03,C.BOLT,0,0,Math.PI/2)}t.box(.82,.53,-.78,.03,.14,.04,C.DARK);
   for(const z of [-.08,.3])for(const y of [.28,.76])t.rod(.785,y,z,.045,.03,C.BOLT,0,0,Math.PI/2);
   for(const [x,w,h] of [[.47,.46,.44],[-.14,.42,.3]]){t.box(x,.2+h/2+.06,-.95,w,h,.04,C.SHADE);for(let i=0;i<h/.1-1;i++)t.box(x,.32+i*.1,-.98,w-.1,.045,.03,C.DARK)}
   t.box(-.16,.715,-.46,.42,.03,.66,C.TAN);for(const z of [-.68,-.24])t.box(-.39,.72,z,.07,.06,.12,C.SHADE);for(const [x,y,z] of [[-.16,.77,-.84],[.68,.93,.24],[.68,.93,-.84]]){t.box(x-.05,y-.02,z,.03,.1,.05,C.SHADE);t.box(x+.05,y-.02,z,.03,.1,.05,C.SHADE);t.box(x,y+.03,z,.13,.03,.05,C.SHADE)}
   // Gun bed, and the ammunition box on its left with the belt running over into the feed.
   t.box(0,.29,.4,.24,.16,.48,C.SHADE);for(const z of [.3,.58])t.box(-.1,.42,z,.04,.2,.07,C.METAL);
   t.box(.33,.36,.56,.28,.3,.34,0x4c5236);t.box(.33,.525,.56,.3,.03,.36,0x3d422b);t.box(.33,.55,.56,.05,.03,.2,C.DARK);
   for(let i=0;i<8;i++){const a=i/7,x=.27-.17*a,y=.55+.1*Math.sin(Math.PI*(.15+.7*a))+.03*a;t.rod(x,y,.56,.034,.13,C.BOLT,Math.PI/2);t.rod(x,y,.645,.022,.05,0xa8562c,Math.PI/2)}
   // The cable loops out of the housing and back in under the turntable, so it turns with the gun.
   {let p=[.78,.3,-.74];t.rod(.8,.3,-.74,.1,.06,C.METAL,0,0,Math.PI/2);for(const q of [[.94,.28,-.74],[1.06,.16,-.66],[1.06,-.02,-.54],[.9,-.1,-.4],[.42,.05,-.2]]){t.bar(p,q,.055,0x8b8e8c);p=q}}
   // Camera: a plain box clear of the housing on its own neck. The shroud leans forward over two square windows.
   const X=.36,Y=1.06,Z=-.34;t.rod(X,.9,Z,.42,.05,C.METAL);t.rod(X,.97,Z,.26,.14,C.DARK);t.rod(X,1.03,Z,.38,.05,C.METAL);
   slab(t,[[Z-.48,Y],[Z-.48,Y+.38],[Z-.42,Y+.42],[Z+.34,Y+.42],[Z+.3,Y]],X-.37,X+.37,C.LITE);
   slab(t,[[Z+.3,Y+.38],[Z+.3,Y+.43],[Z+.47,Y+.45],[Z+.47,Y+.41]],X-.4,X+.4,C.LITE);slab(t,[[Z+.26,Y-.01],[Z+.26,Y+.04],[Z+.38,Y+.04],[Z+.37,Y-.01]],X-.4,X+.4,C.TAN);
   for(const q of [-1,1])slab(t,[[Z+.26,Y],[Z+.3,Y+.42],[Z+.47,Y+.44],[Z+.36,Y]],X+q*.385-.015,X+q*.385+.015,C.TAN);
   t.box(X-.15,Y+.21,Z+.335,.36,.34,.03,C.BLACK);t.box(X+.2,Y+.21,Z+.335,.28,.34,.03,C.TAN);t.box(X+.2,Y+.24,Z+.35,.2,.2,.03,C.BLACK);
   for(const [x,y,r] of [[-.15,.21,.3],[.2,.24,.17]]){t.rod(X+x,Y+y,Z+.38,r,.08,C.DARK,Math.PI/2);t.rod(X+x,Y+y,Z+.42,r*.8,.02,0x27414e,Math.PI/2);t.rod(X+x,Y+y,Z+.428,r*.45,.02,0x16242c,Math.PI/2);t.rod(X+x-r*.16,Y+y+r*.18,Z+.436,r*.24,.02,0xbfe2ee,Math.PI/2)}
   t.box(X+.2,Y+.085,Z+.355,.05,.05,.03,0xe0352b);
   for(const q of [-1,1])for(const [z,y] of [[-.4,.06],[-.4,.34],[.2,.06],[.2,.34]])t.rod(X+q*.375,Y+y,Z+z,.04,.02,C.BOLT,0,0,Math.PI/2);
   t.mesh(deck);
   ['US ARMY','REMOTE SENTRY GUN','PROTOTYPE'].forEach((text,i)=>{const plate=signBoard(deck,text,.785,.1,.67-i*.098,.5,'#15140f','#e8c75a');plate.rotation.y=Math.PI/2;plate.scale.y=1.05});
   // The infantry gun itself, a size up so it reads from above.
   const k=1.6,slide=parts.guns[0].parent,gun=equipment('M249');parts.cradle.position.set(0,.5,.38);gun.position.set(0,-.02*k,.09);gun.rotation.set(0,0,0);gun.scale.setScalar(k);slide.add(gun);parts.guns[0].position.set(0,.061*k,.808*k+.09);top.push(parts.turret)
  },
  show(k){g.scale.y=Math.max(.02,smooth(Math.min(1,k*1.5)));for(const t of top)t.visible=k>=.85}
 }
}
// Poles and planks round a building that is going up by hand, the drawing table, and the stock that gets used up.
function worksite(w,d,h){
 const tight=w<6,g=new T.Group(),s=sculpt(8),a=w/2+.25,b=d/2+.25,pole=0xb8a070,stock=new T.Group();
 for(const [x0,z0,x1,z1] of [[-a,-b,a,-b],[a,-b,a,b],[-a,b,-a,-b]]){const l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/3);
  for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;s.bar([x,0,z],[x,h,z],.08,pole)}
  for(let y=1.6;y<h;y+=1.6){s.bar([x0,y,z0],[x1,y,z1],.06,pole);s.box((x0+x1)/2,y-.08,(z0+z1)/2,Math.abs(x1-x0)||.5,.06,Math.abs(z1-z0)||.5,KIT.WOOD)}s.bar([x0,.1,z0],[x1,h-.2,z1],.05,pole)}
 s.mesh(g);
 const t=sculpt(9),x=-w/2+(tight?-.4:1.4),z=b+1.5;
 t.box(x,.92,z,1.7,.07,1,KIT.WOOD);for(const q of [-1,1])for(const r of [-1,1])t.bar([x+q*.7,0,z+r*.4],[x+q*.6,.9,z+r*.3],.07,KIT.WOOD);
 t.box(x,.97,z,1.35,.012,.8,0x2d62a8);for(const [u,v,p,q] of [[0,-.28,1.1,.02],[0,.28,1.1,.02],[-.54,0,.02,.56],[.54,0,.02,.56],[.1,0,.02,.4],[-.2,.05,.6,.02]])t.box(x+u,.98,z+v,p,.008,q,0xdcebff);t.bar([x-.6,1,z-.34],[x+.5,1,z-.3],.07,0xe9e4d2);t.mesh(g);
 const k=sculpt(10),X=w/2-(tight?-.5:1.8),Z=b+1.6;
 for(let i=0;i<8;i++)k.box(X-.5+(i%4)*.34,.12+Math.floor(i/4)*.22,Z,.24,.18,3,KIT.METAL);for(let i=0;i<6;i++)k.box(X+1.5,.1+i*.09,Z,1,.07,2.4,i%2?KIT.WOOD:0xa67846);for(const q of [0,.7])k.turned(X-1.4,Z-.5+q,[[0,.16],[1.1,.16],[1.25,.07],[1.34,.07]],q?KIT.RED:0x5a7f86,10);k.mesh(stock);g.add(stock);
 return {g,stock,table:[x,z+.85],plan:[x,1,z]}
}
// A wellhead: derrick, nodding pump and the control box an engineer works at.
function oilDerrick(x,z){
 const g=site(x,z),s=sculpt(x*3+z),beam=new T.Group(),b=sculpt(12),C=KIT;
 s.box(0,.08,0,6.6,.16,6.6,C.PAD);lattice(s,3,1,8,6,C.METAL,C.LITE,.1);s.box(0,8.25,0,1.5,.24,1.5,C.DARK);for(const q of [-1,1])s.bar([q*.5,8.3,0],[0,9.3,0],.09,C.METAL);s.box(0,.5,0,1,.9,1,C.RUST);s.turned(0,0,[[.9,.2],[2.1,.2],[2.2,.34],[2.4,.34]],C.RED,12);
 for(const q of [-1,1]){s.bar([2.3+q*.5,.1,-1.6],[2.3,2.6,-1.1],.14,C.YELLOW);s.bar([2.3+q*.5,.1,-.6],[2.3,2.6,-1.1],.14,C.YELLOW)}casting(s,2.3,.14,-2.7,1,.9,1,C.TAN);
 s.turned(-2.3,-2,[[.16,.8],[2.1,.8],[2.4,.4],[2.42,.001]],C.LITE,16);pipeRun(s,[[-2.3,.4,-1.2],[-2.3,.4,1.6],[-.4,.4,1.6],[-.4,.4,.4]],.1,C.YELLOW);
 s.box(0,.75,2.9,.8,1.2,.4,C.SHADE);s.box(0,1,3.11,.6,.5,.03,C.BLACK);for(let i=0;i<3;i++)s.box(-.18+i*.18,1.05,3.14,.09,.09,.03,[C.RED,C.YELLOW,0x6ecb72][i]);handwheel(s,.75,1,2.9,.3,C.RED);
 s.mesh(g);
 b.box(0,0,0,.24,.3,3.2,C.YELLOW);b.box(0,-.15,1.7,.34,1,.5,C.RED);b.box(0,-.1,-1.6,.6,.7,.5,C.DARK);b.mesh(beam);beam.position.set(2.3,2.7,-1.1);g.add(beam);
 const cloth=new T.Mesh(box,new T.MeshStandardMaterial({color:0xbbb29a,roughness:.9}));cloth.scale.set(1.8,1.1,.05);cloth.position.set(1.15,9.6,0);g.add(cloth);prop(.22,0,9.5,.08,.08,1.9,C.METAL,box,g);
 blocks.push({x,z,w:3.4,d:3.4,h:3,wire:true},{x:x+2.3,z:z-1.5,w:1.6,d:3.2,h:1.2},{x:x-2.3,z:z-2,w:1.7,d:1.7,h:2.3},{x,z:z+2.9,w:1,d:.5,h:1.2});
 return {g,beam,own(c){cloth.material.color.setHex(c).convertSRGBToLinear()}}
}
// Plain boxes the rounds are tested against.
const hitbox=(w,h,d,y=h/2)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d).translate(0,y,0),colors[0]??=plainColor(0));m.visible=false;return m};
function hullParts(w,h,d){
 const root=new T.Group(),model=new T.Group(),body=new T.Group(),turret=new T.Group(),cradle=new T.Group(),slide=new T.Group(),tip=new T.Object3D();
 root.add(model);model.add(hitbox(.1,.1,.1),body);body.add(hitbox(w,h,d),turret);turret.add(hitbox(.1,.1,.1),cradle);slide.position.z=-.09;cradle.add(slide);slide.add(tip);scene.add(root);
 return {root,model,body,tracks:[],turret,cradle,guns:[tip],rise:0}
}
const wheelTrack=(parts,x,z,r,mesh,way=1)=>{const t=hitbox(.4,r*2,r*2,0);t.position.set(x,r,z);t.distance=0;t.roll=()=>{mesh.rotation.x=way*t.distance/r};parts.model.add(t);parts.tracks.push(t)};
// The two supply trucks. One carries engineers under canvas, the other the stock and a crane. Both stand on outriggers.
function supplyTruck(stock){
 const parts=hullParts(2.4,2.5,6.9),raw=cargoTruck(true,!stock),turn=new T.Group();
 scene.remove(raw);turn.rotation.y=Math.PI;turn.add(raw);parts.body.add(turn);
 for(const hub of raw.userData.wheels)wheelTrack(parts,0,-hub.position.z-3.4,.56,hub,-1);
 const legs=[],s=sculpt(stock?71:72),C=KIT;
 for(const q of [-1,1])for(const z of [-3.35,.55]){
  const arm=new T.Group(),foot=new T.Group(),a=sculpt(73),f=sculpt(74);a.box(q*.55,0,0,1.1,.16,.2,C.YELLOW);a.mesh(arm);f.box(0,-.3,0,.14,.7,.14,C.METAL);f.box(0,-.66,0,.5,.07,.5,C.DARK);f.mesh(foot);foot.position.set(q*1.1,0,0);arm.add(foot);arm.position.set(q*.5,.78,z);parts.body.add(arm);legs.push({arm,foot,q})}
 let crane;
 if(stock){
  for(let i=0;i<6;i++)s.box(-.5+(i%3)*.34,1.3+Math.floor(i/3)*.24,-1.6,.26,.2,3,C.METAL);for(let i=0;i<5;i++)s.box(.72,1.28+i*.11,-1.5,.7,.09,2.6,i%2?C.WOOD:0xa67846);
  for(const q of [0,.45])s.turned(-.9,-.5+q,[[1.2,.17],[2.3,.17],[2.45,.07],[2.5,.07]],q?C.RED:0x5a7f86,10);
  crane=new T.Group();const k=sculpt(75);k.turned(0,0,[[0,.34],[.5,.34],[.55,.22],[1.3,.2]],C.YELLOW,14);k.bar([0,1.2,0],[0,2.5,-3.2],.2,C.YELLOW);k.bar([0,.7,0],[0,1.9,-1.7],.11,C.METAL);k.bar([0,2.5,-3.2],[0,1.3,-3.2],.04,C.BLACK);k.box(0,1.2,-3.2,.2,.24,.2,C.RED);k.mesh(crane);crane.position.set(0,1.2,-.4);parts.body.add(crane)
 }else{
  // Tool boards down the sides: shovels, rolls of drawings, hoses.
  for(const q of [-1,1]){s.box(q*1.26,1.45,-1.6,.05,.5,2.9,C.SHADE);for(let i=0;i<6;i++)s.bar([q*1.3,1.3,-2.8+i*.48],[q*1.3,1.62,-2.6+i*.48],.06,[C.WOOD,C.RED,C.METAL][i%3])}s.bar([-.8,3.32,-1],[-.8,3.32,-3],.16,0x2d62a8);s.bar([-.5,3.34,-1],[-.5,3.34,-3],.16,0xe9e4d2)}
 s.mesh(parts.body);
 const open=k=>{const o=smooth(clamp(k*2,0,1)),f=smooth(clamp(k*2-1,0,1));for(const {arm,foot,q} of legs){arm.position.x=q*(.15+.5*o);foot.position.y=.42-.5*f}parts.body.position.y=.1*f};open(0);
 return {parts,open,crane}
}
// The big one: an oil rig, a crane and a command post on one truck, which folds out into the base.
// Nothing grows or pops in. Every part is on the truck from the start and only slides, hinges or telescopes, so
// open(k) is the whole fold-out: k 0 is the truck, 1 the base. busy is set while a building is being made inside.
function rigCarrier(){
 const parts=hullParts(5,4.4,12),C=KIT,b=parts.body,P3=(x,y,z)=>new T.Vector3(x,y,z),F=1.85,R=4.2,AFT=-3.6,FORE=1.1,MID=-1.25,SIDES=[-1,1],GLASS=0x2c444c,SHINE=0x6f929b,WARM=0xffd98a,ICE=0x8fe3ff,GREEN=0x7dff9a,CHROME=0xc4c3ba,low=shadeHex(C.TAN,.8);
 const group=(x,y,z,p=b)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g},part=(g,seed,f)=>{const s=sculpt(seed);f(s);return s.mesh(g)};
 // Lamps and screens: painted like the rest, but not shaded. They come on when the base does.
 const glow=rigCarrier.light??=new T.MeshBasicMaterial({vertexColors:true}),lamps=[],lit=(g,f,always)=>{const s=sculpt(7);f(s);const m=s.mesh(g);m.material=glow;m.castShadow=false;if(!always)lamps.push(m);return m};
 const panes=(g,f)=>{const s=sculpt(6);f((a,b,c,d,t=GLASS)=>s.quad(P3(...a),P3(...b),P3(...c),P3(...d),t));return paintedGlass(s.build(),g)};
 // A plate cut to a side profile of [z,y], from x0 to x1. chunk() also cuts the corners off both ends.
 const side=(s,pts,x0,x1,c,edge=c)=>s.loft([x0,x1].map(x=>pts.map(([z,y])=>P3(x,y,z))),(i,j)=>edge,false)&&[x0,x1].forEach(x=>{const m=pts.reduce((v,[z,y])=>v.add(P3(x,y,z)),P3(0,0,0)).multiplyScalar(1/pts.length);pts.forEach(([z,y],i)=>{const [u,v]=pts[(i+1)%pts.length];s.tri(m,P3(x,y,z),P3(x,v,u),c)})});
 const chunk=(s,pts,w,cut,color)=>{const mz=pts.reduce((n,p)=>n+p[0],0)/pts.length,my=pts.reduce((n,p)=>n+p[1],0)/pts.length,ring=(x,o)=>pts.map(([z,y])=>P3(x,y-Math.sign(y-my)*o*.6,z-Math.sign(z-mz)*o));s.loft([ring(-w,cut),ring(-w+cut,0),ring(w-cut,0),ring(w,cut)],color)};
 const bolts=(s,list,r=.06,c=C.BOLT)=>{for(const [x,y,z] of list)s.box(x,y,z,r,r,r,c)};
 const louvre=(s,x,y,z,w,h,n,c=C.BLACK)=>{for(let i=0;i<n;i++)s.box(x,y-h/2+(i+.5)*h/n,z,w,h/n*.5,.05,c,.5)};
 // A hydraulic ram between two parts that move: barrel on one, polished rod on the other.
 const rams=[],ram=(home,a,to,at,w,len)=>{const g=group(...a,home);part(g,11,s=>{s.bar([0,0,0],[0,0,len],w,C.YELLOW);s.bar([0,0,len-.08],[0,0,len+.03],w*1.25,C.DARK);s.bar([-w*.8,0,0],[w*.8,0,0],w*1.1,C.DARK)});
  const rod=group(0,0,0,g);part(rod,12,s=>{s.bar([0,0,-len],[0,0,0],w*.55,CHROME);s.bar([-w*.8,0,0],[w*.8,0,0],w*1.1,C.DARK)});rams.push({g,rod,home,to,len,at:P3(...at),from:P3(...a)})};
 const within=(home,to,p)=>{for(p=p.clone();to!==home;to=to.parent){to.updateMatrix();p.applyMatrix4(to.matrix)}return p},ahead=P3(0,0,1);
 const press=()=>{for(const r of rams){const d=within(r.home,r.to,r.at).sub(r.from),l=d.length();r.g.quaternion.setFromUnitVectors(ahead,d.normalize());r.rod.position.z=l}};

 // ---- Chassis, and the hull at both ends. The bay between them is open: folded up, it is full.
 part(b,81,s=>{
  for(const q of SIDES){s.box(q*1.15,1.2,-.2,.34,.5,11.4,C.METAL);s.box(q*1.15,1.47,-.2,.5,.06,11.4,C.DARK);for(const z of [-4.6,-2.8,1.6,3.4]){s.bar([0,.86,z],[q*1.6,.86,z],.3,C.DARK);s.bar([q*1.1,.86,z],[q*1.3,1.35,z+.4],.14,C.YELLOW)}}
  s.box(0,1.05,-.4,1.5,.5,9.6,C.DARK);s.box(0,F-.12,MID,4.3,.2,4.7,C.SHADE);
  // Fuel drum on one side and lockers on the other, between the wheels.
  s.bar([1.78,1.08,-1.75],[1.78,1.08,.55],.86,C.RED);for(const z of [-1.3,.1])s.bar([1.78,1.08,z-.06],[1.78,1.08,z+.06],.91,C.METAL);s.box(-1.78,1.1,-.6,.86,.86,2.3,low);for(const z of [-1.35,-.6,.15]){s.box(-2.22,1.1,z,.04,.7,.66,C.TAN);s.box(-2.25,1.3,z,.03,.06,.2,C.BLACK)}
  // Fore hull, under the tower and the crane.
  casting(s,0,1.5,2.1,4.3,R-1.5,2,C.TAN);casting(s,0,1.5,-4.8,4.3,2.5,2.4,C.TAN);
  for(const q of SIDES){const f=q>0?1:3;
   s.box(q*2.2,1.86,2.5,.6,.09,2.9,C.SHADE);s.box(q*2.2,1.86,-4.7,.6,.09,2.1,C.SHADE);s.box(q*2.48,1.76,2.5,.05,.2,2.9,low);s.box(q*2.48,1.76,-4.7,.05,.2,2.1,low);
   // One big bolted plate a side, with a red flash on it.
   s.box(q*2.17,3.05,2.1,.1,1.7,1.5,C.LITE);bolts(s,[[q*2.23,2.35,1.5],[q*2.23,3.75,1.5],[q*2.23,2.35,2.7],[q*2.23,3.75,2.7]],.09);s.box(q*2.235,2.62,2.1,.02,.16,1.1,C.RED);
   s.box(q*2.17,2.85,-4.8,.1,1.5,1.7,C.LITE);bolts(s,[[q*2.23,2.25,-5.5],[q*2.23,3.45,-5.5],[q*2.23,2.25,-4.1],[q*2.23,3.45,-4.1]],.09);for(let i=0;i<6;i++)s.box(q*2.24,2.45+i*.16,-4.8,.05,.07,1.2,C.BLACK,0,0,q*.5);
   // Bay frame: posts, and the rails the roof doors hinge on.
   for(const z of [AFT+.1,-1.75,FORE-.1])s.box(q*2.02,(F+R)/2,z,.2,R-F,.2,C.YELLOW);s.box(q*2.05,R-.1,MID,.2,.2,4.7,C.SHADE)}
  s.box(0,R-.06,-2.7,4.2,.14,1.8,C.LITE);for(const x of [-1.95,1.95])bolts(s,[[x,R+.03,-3.4],[x,R+.03,-2.7],[x,R+.03,-2]],.1);
  // Stern: tail lights, hazard bar, a spare tire and the ladder to the drill floor.
  hazard(s,0,1.72,-6.04,4,.3);for(const q of SIDES){s.box(q*1.75,2.2,-6.03,.5,.26,.08,C.RED);s.box(q*1.75,2.5,-6.03,.5,.16,.08,0xffe9a6);s.bar([q*.28-1.1,1.8,-6.12],[q*.28-1.1,4.5,-6.12],.07,C.YELLOW)}for(let i=0;i<7;i++)s.bar([-1.38,2+i*.36,-6.12],[-.82,2+i*.36,-6.12],.05,C.YELLOW);
  s.bar([.75,2.9,-6.02],[.75,2.9,-6.3],1.5,0x202020);s.bar([.75,2.9,-6.3],[.75,2.9,-6.34],.8,C.TAN);bolts(s,[0,1,2,3,4,5].map(i=>[.75+.28*Math.sin(i*1.05),2.9+.28*Math.cos(i*1.05),-6.35]),.08);
  // Drill floor: feet of the derrick, winch stand and the engine intake.
  for(const q of SIDES){s.box(-.6+q*.82,4.14,-4.05,.24,.5,.5,C.YELLOW);s.box(-.6+q*.95,4.2,-5.45,.16,.55,.5,C.DARK)}
  casting(s,1.3,4,-4.75,1.4,.34,1.9,C.SHADE);s.turned(1.3,-4.75,[[4.3,.66],[4.5,.66],[4.5,.56],[4.36,.56]],C.LITE,20)
 });
 part(b,80,s=>{for(const q of SIDES){s.turned(q*1.93,3.02,[[4,.17],[4.5,.17],[4.5,.24],[5.2,.24],[5.2,.17],[5.6,.17],[5.6,.12]],C.RUST,12);for(let i=0;i<4;i++)s.turned(q*1.93,3.02,[[4.58+i*.16,.255],[4.64+i*.16,.255]],C.DARK,12)}});

 // ---- Cab: an armored tub with a glass house on it, two seats, and the whole dashboard lit.
 part(b,79,s=>{
  const nose=[[3.1,1.2],[5.3,1.2],[5.8,1.8],[5.62,2.78],[3.1,2.78]];chunk(s,nose,2.12,.2,(i,j)=>j===3&&i>0&&i<4?null:i<1||i>3?C.TAN:j===1?C.SHADE:j===2?C.LITE:j===0?C.DARK:C.TAN);
  s.box(0,1.95,4.2,3.9,.08,2.2,C.DARK);s.box(0,3.1,3.14,3.9,2.1,.1,C.SHADE);
  // Face: louvred radiator under a star, lamps in cages, and a heavy lip under the glass.
  const face=(x,y,w,h,c,o=.02,d=.07)=>s.box(x,y,5.8-(y-1.8)*.184+o,w,h,d,c,-.18);
  face(0,2.14,1.9,.66,C.DARK);for(let i=0;i<6;i++)face(0,1.88+i*.1,1.74,.045,C.LITE,.07);for(const q of SIDES){face(q*1.5,2.16,.74,.5,C.SHADE,.03,.12);face(q*1.5,2.16,.56,.34,0xfff2c8,.08);for(const x of [-.1,.1])face(q*1.5+x,2.16,.035,.42,C.DARK,.14,.04);face(q*1.02,2.14,.08,.72,C.YELLOW,.05);s.box(q*1.5,1.42,5.55,.3,.24,.3,C.RED)}
  s.box(0,2.76,5.62,4.02,.14,.2,C.LITE);bolts(s,[-1.8,-1.2,-.6,0,.6,1.2,1.8].map(x=>[x,2.76,5.74]),.07);
  for(let i=0;i<10;i++){const p=k=>{const a=k*Math.PI/5,r=k%2?.15:.37,y=2.36+r*Math.cos(a);return P3(r*Math.sin(a),y,5.93-(y-1.8)*.184)};s.tri(P3(0,2.36,5.84),p(i),p(i+1),C.RED)}
  // Posts, roof, visor and the lamp bar.
  const post=(a,b,w=.15)=>s.bar(a,b,w,C.TAN);
  for(const q of SIDES){post([q*1.98,2.78,5.52],[q*1.74,3.9,4.95],.2);post([q*2.02,2.78,4.3],[q*1.8,3.9,4.3]);post([q*2.02,2.78,3.2],[q*1.8,3.9,3.2],.2);s.box(q*2.06,2.8,4.3,.14,.12,2.3,C.LITE);
   s.box(q*2.14,2.2,4.55,.06,.9,.9,C.LITE);s.box(q*2.19,2.42,4.25,.05,.06,.2,C.BLACK);bolts(s,[[q*2.18,1.85,4.2],[q*2.18,1.85,4.9],[q*2.18,2.55,4.9]],.07);
   s.bar([q*2.05,3.3,5.2],[q*2.5,3.45,5.35],.05,C.DARK);s.box(q*2.52,3.3,5.36,.22,.6,.08,C.DARK);s.box(q*2.52,3.3,5.31,.17,.5,.02,0x8fa9ad)}
  // Armor over the glass: a plate with a slit in place of the back windows, and cheeks up the front corners.
  for(const q of SIDES){for(const [y,h] of [[2.98,.42],[3.68,.4]])s.box(q*(2.06-(y-2.78)*.2),y,3.74,.09,h,1.06,C.LITE,0,0,q*.2);s.box(q*(1.98),3.33,3.74,.05,.3,.9,C.BLACK,0,0,q*.2);bolts(s,[[q*2.07,2.9,3.35],[q*2.07,2.9,4.13],[q*1.93,3.75,3.35],[q*1.93,3.75,4.13]],.08);
   s.quad(P3(q*2.06,2.8,5.64),P3(q*1.5,2.8,5.66),P3(q*1.72,3.5,5.26),P3(q*1.95,3.5,5.24),C.LITE);s.box(q*.9,2.93,5.58,1.3,.26,.08,C.LITE,-.45)}
  post([0,2.78,5.6],[0,3.9,5.0],.2);casting(s,0,3.86,4.02,3.86,.34,2.1,C.TAN);s.box(0,3.93,5.22,3.7,.08,.62,C.LITE,.32);for(const x of [-1.5,0,1.5])s.box(x,3.86,5.1,.1,.18,.5,C.SHADE,.32);
  s.box(0,4.25,4.72,2.9,.1,.16,C.DARK);for(let i=0;i<5;i++)s.box(-1.2+i*.6,4.36,4.74,.4,.24,.16,C.DARK);
  for(const [x,l] of [[-.5,.8],[-.25,.6]]){s.bar([x-.9,4.3,3.7],[x-.9,4.3,3.7+l],.1,0xc8952f);s.bar([x-.9,4.3,3.7+l],[x-.9,4.3,3.82+l],.2,0xc8952f)}
  // Dashboard, wheel, seats and a crew of two in hard hats.
  s.box(0,2.5,5.12,3.7,.5,.4,C.DARK,-.3);s.box(0,2.78,5.1,3.74,.07,.5,0x6b4326,-.2);s.box(0,2.35,4.25,.5,.7,1,C.SHADE);
  for(const q of SIDES){const x=q*.95,coat=q>0?0x5f6b48:0xb0532f;s.box(x,2.3,4.02,.72,.2,.7,0x6b4326);s.box(x,2.85,3.68,.72,1.1,.16,0x6b4326,-.1);
   s.box(x,2.8,3.95,.52,.66,.34,coat);s.box(x,2.46,4.25,.48,.2,.6,0x5b5138);for(const a of SIDES)s.bar([x+a*.3,3.02,3.98],[x+a*.2,2.86,4.56],.15,coat);s.box(x,3.27,3.98,.26,.3,.28,0xc98f66);s.geo(sceneryBall,x,3.42,3.97,.23,.17,.25,q>0?C.YELLOW:C.BONE);s.box(x,3.37,4.12,.4,.03,.3,q>0?C.YELLOW:C.BONE)}
  for(let i=0;i<12;i++){const p=k=>{const a=k*Math.PI/6;return [.95+.27*Math.sin(a),2.86+.22*Math.cos(a),4.62-.14*Math.cos(a)]};s.bar(p(i),p(i+1),.05,C.BLACK);if(i%4===0)s.bar([.95,2.84,4.66],p(i),.04,C.BLACK)}s.bar([.95,2.84,4.66],[.95,2.6,4.95],.07,C.METAL)
 });
 lit(b,s=>{for(const q of SIDES){for(let i=0;i<5;i++)s.box(q*.95-.4+i*.2,2.66,4.94,.12,.1,.02,[GREEN,0xffb640,ICE,0xff4a32,GREEN][i],-.5);s.box(q*.3,2.72,4.93,.34,.22,.02,q>0?GREEN:ICE,-.5)}for(let i=0;i<5;i++)s.box(-1.2+i*.6,4.36,4.83,.32,.17,.02,0xfff2c8)},true);
 panes(b,pane=>{for(const q of SIDES){
  pane([q*.07,2.84,5.53],[q*1.9,2.84,5.5],[q*1.68,3.86,4.98],[q*.07,3.86,5.0]);pane([q*.5,2.84,5.535],[q*.8,2.84,5.535],[q*1.15,3.86,5.0],[q*.85,3.86,5.0],SHINE);
  pane([q*2.0,2.84,5.4],[q*2.02,2.84,4.38],[q*1.8,3.86,4.38],[q*1.77,3.86,4.95]);}});
 for(const q of SIDES){const m=signBoard(b,'MCV 1',q*2.235,2.1,3.28,3.1,'transparent','#3a3222');m.rotation.y=q*Math.PI/2}
 // Dozer blade. It also digs in as the front foot.
 const blade=group(0,1.25,4.75);part(blade,78,s=>{for(const q of SIDES)s.box(q*1.35,-.12,.75,.24,.28,1.3,C.YELLOW);side(s,[[1.35,-.62],[1.56,-.6],[1.38,-.2],[1.4,.2],[1.6,.5],[1.42,.55],[1.24,.2],[1.22,-.2]],-2.35,2.35,C.YELLOW,C.YELLOW);s.box(0,-.6,1.5,4.7,.14,.12,C.METAL);for(const q of SIDES)s.box(q*2.36,-.04,1.42,.08,1.12,.44,C.DARK);
  for(let i=0;i<9;i++)s.box(-2+i*.5,0,1.43,.24,.34,.05,C.BLACK);for(const q of SIDES)s.box(q*.9,0,1.2,.16,.8,.14,C.SHADE)});
 for(const q of SIDES)ram(b,[q*.75,1.7,5.1],blade,[q*.75,.3,1.25],.13,.58);

 // ---- Wheels as tall as a man's chest.
 const tyre=sculpt(82),n=20,r=.86;{const ring=(x,k)=>Array.from({length:n},(_,j)=>{const a=j*2*Math.PI/n;return P3(x,k*Math.cos(a),k*Math.sin(a))});tyre.loft([[-.42,.5],[-.42,.76],[-.32,r],[.32,r],[.42,.76],[.42,.52],[.34,.48],[.3,.24],[.46,.2],[.46,.001]].map(([x,k])=>ring(x,k)),i=>i<6?0x242322:i<7?C.YELLOW:i<8?C.TAN:C.SHADE);
  for(let j=0;j<n;j++){const a=(j+.5)*2*Math.PI/n,q=j%2?1:-1;tyre.box(.17*q,r*Math.cos(a),r*Math.sin(a),.46,.09,.14,0x302e2b,a);tyre.box(.43,.68*Math.cos(a),.68*Math.sin(a),.03,.1,.07,0x302e2b,a)}for(let j=0;j<8;j++){const a=j*Math.PI/4;tyre.box(.35,.36*Math.cos(a),.36*Math.sin(a),.08,.08,.08,C.BOLT)}}
 const shape=tyre.build(),skin=plantPaint();
 for(const q of SIDES)for(const z of [-4.6,-2.8,1.6,3.4]){const m=new T.Mesh(shape,skin);m.castShadow=m.receiveShadow=true;const g=new T.Group();g.position.set(q*1.95,r,z);if(q<0)g.rotation.y=Math.PI;const spin=new T.Group();spin.add(m);g.add(spin);parts.model.add(g);wheelTrack(parts,q*1.95,z,r,spin,q)}
 // Outriggers, one pair at each end, side by side in the frame.
 const legs=[];for(const q of SIDES)for(const z of [-5.75,4.72]){const o=z+q*.15,arm=group(0,1.12,o);part(arm,83,s=>{s.box(q*1.1,0,0,2.3,.34,.26,C.YELLOW);for(let i=0;i<4;i++)s.box(q*(.35+i*.5),0,(z<0?-1:1)*.135,.2,.35,.02,C.BLACK,0,0,.5)});
  const foot=group(q*2.14,0,0,arm);part(foot,84,s=>{s.box(0,0,0,.34,.5,.36,C.DARK);s.turned(0,0,[[-.75,.1],[.55,.1]],CHROME,10);s.turned(0,0,[[-.95,.48],[-.83,.48],[-.72,.16]],C.DARK,12)});legs.push({arm,foot,q})}

 // ---- Side walls. Each is a floor in two leaves, with its stair, railing and legs packed flat on it.
 const decks=[];for(const q of SIDES){
  const g=group(q*2.2,F,MID),tread=(s,y0,y1,l,x)=>{for(let i=0;i<7;i++)s.box(x,y0+(i+.5)*(y1-y0)/7,0,.02,.04,l-.3,shadeHex(C.METAL,1.25))};
  part(g,85,s=>{s.box(q*.07,1.2,0,.14,2.4,4.7,C.TAN);s.box(-q*.005,1.2,0,.02,2.3,4.5,C.METAL);tread(s,.1,2.3,4.6,-q*.02);
   // The outside is armor while it drives.
   for(let i=0;i<4;i++){s.box(q*.16,.6,-1.72+i*1.15,.06,.96,.98,i%2?C.LITE:C.TAN);bolts(s,[[q*.2,.22,-2.1+i*1.15],[q*.2,.98,-2.1+i*1.15],[q*.2,.22,-1.34+i*1.15],[q*.2,.98,-1.34+i*1.15]],.07)}for(let i=0;i<12;i++)s.box(q*.15,.06,-2.1+i*.38,.05,.12,.2,i%2?C.BLACK:C.YELLOW)});
  const leaf=group(q*.14,2.4,0,g);part(leaf,86,s=>{s.box(q*.06,-.6,0,.12,1.2,4.3,C.LITE);s.box(q*.125,-.6,0,.02,1.06,4.1,C.METAL);tread(s,-1.1,-.1,4.2,q*.14);s.box(q*.06,-1.2,0,.14,.06,4.32,C.YELLOW);for(const z of [-1.9,-.6,.6,1.9])s.bar([0,0,z-.16],[0,0,z+.16],.14,C.DARK)});
  const rail=group(q*.15,-1.14,0,leaf);part(rail,87,s=>{for(let i=0;i<6;i++)s.bar([0,0,-2.1+i*.84],[0,.95,-2.1+i*.84],.06,C.YELLOW);for(const y of [.5,.95])s.bar([0,y,-2.1],[0,y,2.1],.055,C.YELLOW);s.box(0,.08,0,.03,.14,4.2,C.YELLOW)});
  const stair=group(-q*.02,1.5,2.33,g);part(stair,88,s=>{for(const a of SIDES)s.box(-q*.04,a*.46,-1.42,.12,.06,2.84,C.YELLOW);for(let i=0;i<9;i++)s.box(-q*.04,0,-.2-i*.3,.05,.88,.2,C.METAL,0,-q*.76)});
  const props=SIDES.map(a=>{const p=group(q*.14,2.25,a*2.26,g);part(p,89,s=>{s.box(0,-.86,0,.13,1.74,.13,C.YELLOW);s.box(0,-1.76,0,.36,.07,.36,C.DARK)});return p});
  for(const z of [-1.55,.35])ram(b,[q*2.3,1.15,z],g,[q*.2,1.05,z-MID],.13,.95);
  decks.push({g,leaf,rail,stair,props,q})}

 // ---- What the bay carries: two rooms on rails. They fill it while it drives, and roll out on to the floors.
 const rooms=SIDES.map(q=>({g:group(q*1.02,F,-1.65),q})),[ops,works]=rooms.map(r=>r.g);
 // Command post, with lit windows, a door on the porch and two exhausts that lie flat on its roof.
 part(ops,61,s=>{casting(s,0,.06,0,1.9,1.74,3.7,C.LITE,shadeHex(C.TAN,1.1),.14);for(const z of [-1.5,1.5])s.box(0,.05,z,1.8,.1,.3,C.DARK);
  s.box(-.96,1.12,-.1,.06,.56,3,C.BLACK);for(let i=0;i<=4;i++)s.box(-.99,1.12,-1.6+i*.75,.06,.62,.08,C.TAN);s.box(-1.05,1.48,-.1,.3,.07,3.2,C.RED,0,0,.3);for(let i=0;i<5;i++)s.box(-.97,.48,-1.45+i*.72,.05,.42,.58,i%2?C.TAN:C.SHADE);
  s.box(.1,.86,1.87,.8,1.5,.06,C.DARK);s.box(.1,.84,1.91,.64,1.36,.05,C.RED);s.box(.1,1.2,1.95,.36,.24,.02,C.BLACK);s.box(-.6,1.2,1.87,.36,.4,.05,C.BLACK);
  s.box(-.35,1.94,1.05,.9,.26,1,C.SHADE);s.turned(-.35,1.05,[[2.07,.36],[2.14,.36],[2.14,.28],[2.08,.28]],C.METAL,14);s.box(.55,1.9,.9,.4,.2,1.2,C.METAL)});
 lit(ops,s=>{for(let i=0;i<4;i++)s.box(-.995,1.12,-1.22+i*.75,.02,.4,.6,WARM);s.box(.1,1.2,1.965,.28,.16,.02,WARM);s.box(-.6,1.2,1.9,.28,.3,.02,WARM);s.box(.1,1.72,1.93,.16,.09,.05,0xff6a3a)});
 const stacks=[-.42,.34].map((x,i)=>{const g=group(x,2.0,-.2-i*.12,ops);part(g,62,s=>{s.turned(0,0,[[-.14,.2],[.2,.2],[.2,.17],[1.25,.17],[1.25,.22],[1.5,.22],[1.5,.14],[1.3,.13]],C.RUST,12);s.turned(0,0,[[.9,.18],[1.05,.18]],C.BONE,12);s.bar([-.26,0,0],[.26,0,0],.12,C.DARK)});return g});
 // Oil works: a tank in three rings that rise out of one another, a pump, and the pipes between.
 part(works,63,s=>{casting(s,0,.06,0,1.9,.56,3.7,C.TAN,C.SHADE,.14);for(const z of [-1.5,1.5])s.box(0,.05,z,1.8,.1,.3,C.DARK);for(let i=0;i<5;i++)s.box(.97,.36,-1.45+i*.72,.05,.3,.58,i%2?C.LITE:C.SHADE);
  s.turned(0,-.86,[[.6,.94],[.72,.94],[.72,.9],[2.0,.9],[2.0,.96],[2.12,.96],[2.12,.82]],C.RED,22);s.turned(0,-.86,[[1.1,.915],[1.5,.915]],C.BONE,22);for(let i=0;i<8;i++){const a=i*Math.PI/4;s.box(.92*Math.sin(a),1.36,-.86+.92*Math.cos(a),.07,1.24,.07,shadeHex(C.RED,.75),0,a)}
  pumpSet(s,.05,1.1,0,C.RED,.66);pipeRun(s,[[.5,1.3,1.1],[.5,1.75,1.1],[.5,1.75,.3],[.3,1.75,-.1]],.09,C.YELLOW,false);pipeRun(s,[[-.72,.8,1.5],[-.72,.8,-.2],[-.5,.8,-.4]],.09,C.YELLOW,false);handwheel(s,-.72,1.1,.7,.2,C.BONE);s.bar([-.72,.8,.7],[-.72,1.1,.7],.06,C.METAL)});
 const tier=(r,seed,lid)=>{const g=group(0,0,-.86,works);part(g,seed,s=>{s.turned(0,0,[[.66,r],[1.94,r],[1.94,r+.05],[2.06,r+.05],[2.06,r-.06],...(lid?[[2.3,r*.5],[2.32,.001]]:[])],C.RED,22);for(let i=0;i<8;i++){const a=i*Math.PI/4+.39;s.box((r+.01)*Math.sin(a),1.3,(r+.01)*Math.cos(a),.06,1.2,.05,shadeHex(C.RED,.75),0,a)}if(lid){s.turned(0,0,[[1.3,r+.015],[1.7,r+.015]],C.BONE,22);s.turned(0,0,[[2.3,.14],[2.42,.14],[2.42,.001]],C.DARK,10)}});return g},tank2=tier(.8,64),tank3=tier(.7,65,true);
 // Roof doors over the front of the bay. Turned over, they are solar wings.
 const doors=SIDES.map(q=>{const g=group(q*2.08,R+.02,-.35);part(g,66,s=>{s.box(-q*1.03,0,0,2.04,.12,2.74,C.TAN);for(const z of [-.9,0,.9])s.box(-q*1.03,.08,z,1.8,.06,.66,C.LITE);s.bar([0,0,-1.3],[0,0,1.3],.16,C.DARK);
   s.box(-q*1.03,-.075,0,1.86,.03,2.56,C.METAL);for(let i=0;i<3;i++)for(let j=0;j<4;j++)s.box(-q*(.44+i*.59),-.1,-.94+j*.63,.53,.03,.57,(i+j)%2?0x1f4468:0x28557d)});return {g,q}});
 // The workshop. Its floor comes up out of the belly once the rooms are out of the way.
 const shop=group(0,0,-.3);part(shop,67,s=>{s.box(0,-.05,0,2.3,.14,2.3,C.METAL);for(const q of SIDES){s.box(q*1.1,.04,0,.12,.06,2.3,C.YELLOW);s.box(0,.04,q*1.1,2.3,.06,.12,C.YELLOW)}s.turned(0,0,[[.02,.8],[.12,.8],[.14,.72],[.14,.001]],C.DARK,20)});
 const job=group(0,.14,0,shop);part(job,68,s=>{for(const a of SIDES){for(const c of SIDES){s.bar([a*.4,0,c*.4],[a*.4,.5,c*.4],.08,C.RED);s.bar([a*.4,0,c*.4],[a*.4,.5,-c*.4],.04,C.LITE)}for(const y of [.04,.5]){s.bar([a*.4,y,-.4],[a*.4,y,.4],.08,C.RED);s.bar([-.4,y,a*.4],[.4,y,a*.4],.08,C.RED)}}});
 const arms=SIDES.map(q=>{const base=group(q*.95,.1,-q*.75,shop);part(base,69,s=>s.turned(0,0,[[0,.2],[.14,.2],[.2,.12],[.26,.12]],C.DARK,12));const up=group(0,.24,0,base);part(up,70,s=>{s.box(0,.36,0,.16,.84,.2,C.YELLOW);s.bar([-.12,0,0],[.12,0,0],.2,C.DARK)});const fore=group(0,.74,0,up);part(fore,71,s=>{s.box(0,.3,0,.12,.66,.15,C.YELLOW);s.bar([-.1,0,0],[.1,0,0],.17,C.DARK);s.bar([0,.6,0],[0,.78,0],.05,CHROME)});const spark=lit(group(0,.82,0,fore),s=>s.geo(sceneryBall,0,0,0,.09,.09,.09,0xd8f4ff),true);spark.visible=false;return {base,up,fore,spark,q}});
 lit(b,s=>{for(const q of SIDES)s.box(q*1.88,R-.24,-.35,.06,.08,2.5,WARM);s.box(0,3.6,FORE-.02,1.6,.1,.04,WARM);for(const q of SIDES)for(let i=0;i<5;i++)s.box(q*1.1-.3+i*.15,2.9,FORE-.02,.09,.07,.03,[GREEN,0xffb640,GREEN,ICE,0xff4a32][i])});

 // ---- Control tower: a shaft in two sections and a glass room on it, with an operator's desk all the way round.
 const shaft=group(-1.08,0,2.1),tower=group(-1.08,0,2.1);part(shaft,72,s=>{casting(s,0,2,0,1.5,2.1,1.4,C.SHADE);for(const q of SIDES)for(let i=0;i<4;i++)s.box(q*.76,2.4+i*.42,0,.05,.14,1,C.YELLOW)});
 part(tower,73,s=>{casting(s,0,2,0,1.2,1.1,1.1,C.METAL);casting(s,0,2.86,0,2,.58,1.84,C.LITE);hazard(s,0,2.98,.93,1.7,.16);for(const a of SIDES)for(const c of SIDES)s.bar([a*.92,3.4,c*.84],[a*.86,4.06,c*.78],.12,C.TAN);s.bar([0,3.4,.86],[0,4.06,.8],.07,C.TAN);
  casting(s,0,4.04,0,2.08,.22,1.92,C.TAN);s.box(0,3.5,0,1.5,.12,1.36,C.DARK);s.box(0,3.44,0,1.1,.16,.96,C.BLACK);s.box(.1,3.62,-.1,.34,.42,.26,0x5f6b48);s.box(.1,3.9,-.1,.2,.2,.2,0xc98f66);s.box(.1,4,-.1,.24,.07,.24,C.YELLOW)});
 lit(tower,s=>{for(const f of [0,1,2,3]){const a=f*Math.PI/2;for(let i=-2;i<3;i++){const u=i*.26;s.box((f%2?.62*Math.sin(a):u),3.6,(f%2?u:.56*Math.cos(a)),.17,.09,.17,[GREEN,ICE,0xffb640,GREEN,ICE][i+2])}}s.box(0,4.02,0,1.2,.03,1.1,WARM)});
 panes(tower,pane=>{for(const a of SIDES){pane([-.9,3.42,a*.86],[.9,3.42,a*.86],[.84,4.06,a*.8],[-.84,4.06,a*.8]);pane([a*.94,3.42,-.8],[a*.94,3.42,.8],[a*.88,4.06,.74],[a*.88,4.06,-.74]);pane([-.5,3.42,a*.865],[-.3,3.42,a*.865],[0,4.06,a*.805],[-.2,4.06,a*.805],SHINE)}});
 const dish=group(.3,4.26,-.2,tower),bowl=group(0,.1,0,dish);part(dish,74,s=>s.turned(0,0,[[0,.2],[.1,.2],[.12,.08],[.2,.08]],C.DARK,10));part(bowl,75,s=>{s.turned(0,0,[[.04,.14],[.1,.42],[.27,.8],[.3,.8],[.14,.4],[.08,.001]],C.BONE,18);s.bar([0,.08,0],[0,.5,0],.05,C.DARK);s.box(0,.52,0,.14,.1,.14,C.RED)});
 const whips=SIDES.map(q=>{const g=group(-.8,4.28,q*.7,tower);part(g,76,s=>{s.bar([0,0,0],[0,.16,0],.1,C.DARK);s.bar([0,.1,0],[0,1.5,0],.03,C.BLACK)});return g});

 // ---- Derrick. It lies along the roof, stands up on its rams, and the upper half slides out of the lower.
 const mast=group(-.6,4.34,-4.05),well=group(0,0,-.72,mast),top=group(0,0,0,well);
 part(well,92,s=>{lattice(s,1.5,1.24,5.2,5,C.YELLOW,C.LITE);for(const y of [0,5.2])for(const a of SIDES){s.box(a*.66,y,0,.16,.2,1.4,C.DARK);s.box(0,y,a*.66,1.4,.2,.16,C.DARK)}for(const a of SIDES)s.box(a*.72,.3,.5,.14,.7,.5,C.DARK)});
 part(top,93,s=>{lattice(s,.94,.66,5,6,C.METAL,C.BONE,.15);s.box(0,5.2,0,1.05,.22,1.05,C.YELLOW);for(const x of [-.2,0,.2])s.bar([x-.04,5.4,0],[x+.04,5.4,0],.5,C.DARK);s.box(0,5.4,.34,.7,.34,.08,C.RED);s.box(0,5.4,-.34,.7,.34,.08,C.RED);s.bar([.42,.4,.42],[.42,6.2,.42],.09,C.RUST);s.turned(.42,.42,[[6.1,.09],[6.25,.15],[6.42,.13]],C.DARK,10)});
 const hookUp=group(0,2.6,0,well);part(hookUp,94,s=>{s.box(0,0,0,.42,.6,.36,C.RED);s.box(0,0,0,.44,.16,.38,C.BONE);s.bar([0,-.3,0],[0,-.62,0],.12,C.DARK);s.bar([0,-.6,0],[0,-2.1,0],.16,CHROME)});
 const line=group(0,2.9,0,well);part(line,95,s=>{for(const x of [-.1,.1])s.bar([x,0,0],[x,1,0],.03,C.BLACK)});
 const flare=new T.Mesh(new T.ConeGeometry(.2,.9,7),new T.MeshBasicMaterial({color:0xffa030}));flare.position.set(.42,6.85,.42);flare.visible=false;top.add(flare);
 const drum=group(-.6,4.3,-5.45);part(drum,96,s=>{s.bar([-.8,0,0],[.8,0,0],.4,0x8b8e8c);for(const x of [-.82,-.02,.8])s.bar([x-.04,0,0],[x+.04,0,0],.72,C.RED);for(let i=0;i<9;i++)s.bar([-.7+i*.07,0,0],[-.67+i*.07,0,0],.46,C.DARK);for(const q of SIDES)s.box(q*.87,.2,0,.04,.16,.1,C.YELLOW)});
 for(const q of SIDES)ram(b,[-.6+q*1.0,4.25,-5.75],mast,[q*.86,2.1,-.1],.15,1.95);
 const fan=group(1.3,4.42,-4.75);part(fan,97,s=>{for(let i=0;i<6;i++){const a=i*Math.PI/3;s.box(.3*Math.sin(a),0,.3*Math.cos(a),.16,.04,.5,C.DARK,.3,a)}s.turned(0,0,[[-.05,.12],[.08,.12],[.1,.001]],C.RED,10)});

 // ---- Crane: a telescopic boom on a turntable, with its own cab and a jib that folds back along the top.
 const crane=group(1.2,R,2.1),J=[-.24,.82,.05];part(crane,98,s=>{s.turned(0,0,[[0,.8],[.1,.8],[.1,.7],[.22,.7]],C.DARK,22);s.box(0,.3,-.05,1.5,.18,1.6,C.YELLOW);for(const q of SIDES)side(s,[[-.55,.36],[.5,.36],[.28,.96],[-.18,1.0]],J[0]+q*.34-.05,J[0]+q*.34+.05,C.YELLOW);
  casting(s,-.1,.32,-.84,1.3,.66,.5,C.SHADE,C.DARK,.1);hazard(s,-.1,.62,-1.11,1.1,.16);s.bar([J[0]-.44,J[1],J[2]],[J[0]+.44,J[1],J[2]],.2,C.DARK);
  s.box(.5,.64,.2,.6,.5,.95,C.YELLOW);s.box(.5,1.42,.15,.64,.08,.95,C.YELLOW);for(const x of [.24,.76])for(const z of [-.24,.62])s.bar([x,.86,z],[x,1.4,z*.85],.06,C.YELLOW);s.box(.5,.98,0,.3,.34,.24,0xb0532f);s.box(.5,1.25,.02,.18,.2,.18,0xc98f66);s.box(.5,1.34,.04,.22,.07,.24,C.BONE)});
 panes(crane,pane=>{pane([.24,.9,.64],[.76,.9,.64],[.76,1.38,.53],[.24,1.38,.53]);for(const x of [.22,.78])pane([x,.9,-.22],[x,.9,.62],[x,1.38,.52],[x,1.38,-.2])});
 const boom=group(...J,crane),inner=group(0,0,0,boom),jib=group(0,.2,4.72,inner);
 const beam=(s,w,h,z0,z1,c)=>{s.box(0,0,(z0+z1)/2,w,h,z1-z0,c);for(const y of [-h/2,h/2])s.box(0,y,(z0+z1)/2,w+.06,.05,z1-z0,shadeHex(c,y>0?1.12:.7))};
 part(boom,99,s=>{beam(s,.46,.5,-.15,4.3,C.YELLOW);s.box(0,0,4.28,.58,.62,.14,C.DARK);for(const q of SIDES){for(let i=0;i<5;i++)s.box(q*.235,0,.9+i*.5,.02,.3,.2,C.BLACK,.5);s.box(q*.235,0,3.6,.02,.3,.5,C.RED)}s.box(0,-.27,1.75,.34,.14,.4,C.DARK)});
 part(inner,100,s=>{beam(s,.34,.36,.4,4.5,C.LITE);s.box(0,0,4.6,.44,.46,.3,C.DARK);for(const q of SIDES)s.bar([q*.19,.2,4.72],[q*.25,.2,4.72],.24,C.METAL)});
 part(jib,101,s=>{for(const q of SIDES){s.bar([q*.13,-.02,0],[q*.07,0,1.9],.07,C.YELLOW);s.bar([q*.13,.02,0],[0,.3,.5],.05,C.YELLOW)}s.bar([0,.3,.5],[0,.04,1.9],.05,C.YELLOW);for(let i=0;i<5;i++)s.bar([-.11+i*.01,0,.25+i*.36],[.11-i*.01,0,.43+i*.36],.04,C.LITE);s.bar([-.1,0,1.92],[.1,0,1.92],.26,C.DARK)});
 ram(crane,[J[0],.42,.72],boom,[0,-.3,1.75],.2,.98);
 const rope=group(0,0,0,crane),block=group(0,0,0,crane);part(rope,102,s=>{for(const x of [-.05,.05])s.bar([x,-1,0],[x,0,0],.03,C.BLACK)});part(block,103,s=>{s.box(0,-.16,0,.24,.34,.2,C.RED);s.box(0,-.16,0,.26,.1,.22,C.BONE);s.bar([0,-.33,0],[0,-.46,0],.06,C.DARK);for(let i=0;i<5;i++){const p=k=>[.11*Math.sin(k*.9),-.57+.11*Math.cos(k*.9),0];s.bar(p(i),p(i+1),.06,C.METAL)}});

 let opened=-1,turn=0,lift=0;
 const t=(a,c)=>smooth(clamp((opened-a)/(c-a),0,1));
 // The boom, and the hook that hangs straight down from wherever its tip is.
 const reach=()=>{crane.rotation.y=Math.PI-(Math.PI-.95)*t(.36,.52)+turn;const p=within(crane,jib,P3(0,0,2.05)),d=.12+t(.62,.8)*(p.y+1.1+lift);rope.position.copy(p);rope.scale.y=d;block.position.set(p.x,p.y-d,p.z);press()};
 const open=k=>{if(k===opened)return;opened=k;b.rotation.set(0,0,0);b.position.y=.12*t(.1,.18);
  for(const {arm,foot,q} of legs){arm.position.x=q*2.05*t(0,.11);foot.position.y=.45-.74*t(.08,.17)}blade.rotation.x=-.16+.5*t(.06,.17);
  for(const {g,leaf,rail,stair,props,q} of decks){const down=q*Math.PI/2*t(.15,.32);g.rotation.z=-down;for(const p of props)p.rotation.z=down;leaf.rotation.z=q*Math.PI*t(.27,.38);rail.rotation.z=-q*Math.PI/2*t(.4,.48);stair.rotation.y=q*(Math.PI+.765)*t(.3,.41)}
  for(const {g,q} of rooms)g.position.x=q*(1.02+2.73*t(.38,.54));
  mast.rotation.x=Math.PI/2*(1-t(.16,.42));const up=3.9*t(.42,.6);top.position.y=up;
  boom.rotation.x=-1.08*t(.2,.38);inner.position.z=3.1*t(.5,.64);jib.rotation.x=-Math.PI+(Math.PI+.5)*t(.54,.68);reach();
  for(const {g,q} of doors)g.rotation.z=-q*2.72*t(.46,.6);
  shop.position.y=1.05+(F-1)*t(.56,.66);for(const a of arms){a.up.rotation.x=1.5-1.3*t(.66,.76)*1;a.fore.rotation.x=-2.9+4.5*t(.66,.78)}
  shaft.position.y=1.5*t(.5,.62);tower.position.y=2.9*t(.5,.7);dish.position.y=4.26+.3*t(.68,.74);bowl.rotation.x=1.05*t(.7,.78);for(const w of whips)w.rotation.x=Math.PI/2*(1-t(.68,.76))*-Math.sign(w.position.z);
  tank2.position.y=1.24*t(.54,.7);tank3.position.y=2.46*t(.54,.72);for(const s of stacks)s.rotation.x=-Math.PI/2*(1-t(.56,.68));
  for(const m of lamps)m.visible=k>.76;flare.visible=k>.97};
 open(0);
 const rig={parts,open,rams,busy:false,tick(c){
  // Nothing of this runs until the part it moves is out.
  const on=t(.8,1),w=rig.busy&&opened===1;dish.rotation.y=c*.8*on;fan.rotation.y=c*9;turn=.4*Math.sin(c*.21)*on;lift=(Math.sin(c*.33)-1)*.8*on;reach();
  const y=2.6+1.1*t(.6,.8)+1.1*Math.sin(c*.5)*on;hookUp.position.y=y;line.position.y=y+.3;line.scale.y=5.1+top.position.y-y-.3;drum.rotation.x=(y-2.6)*4;
  if(opened===1){job.rotation.y=w?c*.5:0;for(const {base,up,fore,spark,q} of arms){base.rotation.y=(w?.35*Math.sin(c*1.3+q):0)+(q>0?-.9:2.24);up.rotation.x=.2+(w?.16*Math.sin(c*1.7+q*2):0);fore.rotation.x=1.6+(w?.2*Math.sin(c*2.3+q):0);spark.visible=w&&Math.sin(c*31+q*2)+Math.sin(c*13)>0}}
  flare.scale.y=1+.3*Math.sin(c*17)+.15*Math.sin(c*29)}};
 return rig
}

// ---- A pool of raw oil. One flat sheet: its picture holds how far each spot is from the shore, and the shader makes the rest of that:
// the black mirror with the sky in it, the rainbow film along the edge, slow bubbles, and the soaked sand around it.
const poolTime={value:0},poolSpan=13;
const poolEdge=(x,z,a)=>{const s=x*.37+z*.61;return 3.35+.42*Math.sin(2*a+s)+.3*Math.sin(3*a+s*2.3)+.17*Math.sin(5*a+s*3.1)+.08*Math.sin(9*a+s*1.7)};
function oilPool(x,z){
 const n=160,data=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=((i+.5)/n-.5)*poolSpan,v=-((j+.5)/n-.5)*poolSpan,deep=poolEdge(x,z,Math.atan2(u,v))-Math.hypot(u,v);
  data[(j*n+i)*4]=Math.round(255*Math.min(1,Math.max(0,deep/6+.5)));data[(j*n+i)*4+3]=255
 }
 const shore=new T.DataTexture(data,n,n,T.RGBAFormat);shore.magFilter=shore.minFilter=T.LinearFilter;shore.needsUpdate=true;
 const m=new T.MeshStandardMaterial({map:shore,transparent:true,depthWrite:false,roughness:.9});
 m.onBeforeCompile=s=>{s.uniforms.poolTime=poolTime;s.uniforms.poolAt={value:new T.Vector2(x,z)};s.fragmentShader=poolShader+s.fragmentShader
  .replace('#include <map_fragment>',`
  vec2 spot=(vUv-.5)*${poolSpan}.*vec2(1.,-1.),there=spot+poolAt;float grain=cloudy(there*3.1),deep=(texture2D(map,vUv).r-.5)*6.+(grain-.5)*.22;
  float oil=smoothstep(-.03,.05,deep),damp=smoothstep(-1.15,-.1,deep+1.3*(cloudy(there*1.5)-.5)+.5*(cloudy(there*6.)-.5))*smoothstep(-2.3,-1.2,deep);
  vec2 drop=floor(there*1.5),at=fract(there*1.5)-.5-.5*(vec2(chance(drop),chance(drop+7.))-.5);float fleck=step(.8,chance(drop+3.))*smoothstep(.03,0.,length(at)+.22*cloudy(there*7.)-.05-.17*chance(drop+9.))*smoothstep(-1.9,-1.,deep);
  diffuseColor.rgb=mix(mix(vec3(.16,.085,.04),vec3(.012,.008,.005),smoothstep(.25,1.,damp)),vec3(.0035,.0028,.0022),max(oil,fleck));
  diffuseColor.a=max(max(oil,fleck*.9),damp*.93);`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.95,.42,damp*damp),.09,max(oil,fleck));')
  .replace('#include <normal_fragment_maps>',`
  vec2 tilt=.5*vec2(cloudy(there*.8+poolTime*.07)-cloudy(there*.8+vec2(.35,0.)+poolTime*.07),cloudy(there*.8-poolTime*.05)-cloudy(there*.8+vec2(0.,.35)-poolTime*.05))*.16*oil,down=vec2(texture2D(map,vUv+vec2(.008,0.)).r-texture2D(map,vUv-vec2(.008,0.)).r,texture2D(map,vUv-vec2(0.,.008)).r-texture2D(map,vUv+vec2(0.,.008)).r)*24.;
  tilt+=down*(1.-oil)*smoothstep(-.55,0.,deep)*.55-down*oil*smoothstep(.16,0.,deep)*.5+(1.-oil)*damp*.7*vec2(cloudy(there*5.)-cloudy(there*5.+vec2(.3,0.)),cloudy(there*5.)-cloudy(there*5.+vec2(0.,.3)));
  float dome=0.;
  for(int i=0;i<4;i++){float k=float(i),t=poolTime/(3.1+.7*k)+k*.37+chance(poolAt+k),n=floor(t),a=fract(t);
   vec2 c=vec2(chance(vec2(n,k)+poolAt)-.5,chance(vec2(k,n)-poolAt)-.5)*3.6,o=spot-c;float l=length(o),r=(.13+.17*chance(vec2(n,k+5.)))*smoothstep(0.,.5,a);
   if(a<.55){if(l<r){tilt=o/r*.95;dome=1.;}else tilt+=o/max(l,.01)*.3*smoothstep(r+.1,r,l)*oil;}
   else{float w=(a-.55)/.45,e=l-r-w*1.3;tilt+=o/max(l,.01)*sin(e*26.)*exp(-7.*abs(e))*(1.-w)*.28*oil;}}
  vec3 upward=normalize(vec3(tilt.x,1.,tilt.y));normal=normalize((viewMatrix*vec4(upward,0.)).xyz);`)
  .replace('#include <emissivemap_fragment>',`
  vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition),back=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
  float glance=pow(1.-clamp(dot(eye,normal),0.,1.),4.),up=max(back.y,.05);vec2 over=back.xz/(up+.25)*1.5+there*.24+poolTime*.012;
  float cloud=smoothstep(.45,.78,.6*cloudy(over*1.5)+.4*cloudy(over*3.7));
  vec3 sky=mix(vec3(.9,.6,.36),vec3(.055,.06,.066),smoothstep(0.,.7,up));sky=mix(sky,vec3(.62,.55,.46),cloud*.8);
  float film=cloudy(there*.75+poolTime*.02)*2.2+cloudy(there*2.3)*.5+glance,thin=oil*smoothstep(1.5,.1,deep)*smoothstep(.42,.72,cloudy(there*.9+4.));
  vec3 rainbow=pow(.5+.5*cos(6.283*(film*1.6+vec3(0.,.33,.67))),vec3(1.6));
  totalEmissiveRadiance+=max(oil,fleck*.6)*(sky*(.1+.75*glance)+rainbow*thin*(.035+.08*cloud+.3*glance)+dome*.02);`)};
 const sheet=new T.Mesh(new T.PlaneGeometry(poolSpan,poolSpan).rotateX(-Math.PI/2),m);sheet.name='Oil pool';sheet.position.set(x,.03,z);sheet.receiveShadow=true;scene.add(sheet);
 // Stones along the shore. The ones in the oil are black with it.
 const s=sculpt(x*5+z*3);for(let i=0;i<26;i++){const a=s.roll()*6.283,out=s.roll()*1.5-.3,r=poolEdge(x,z,a)+out,k=.1+.2*s.roll()*s.roll();stone(s,r*Math.sin(a),k*.2,r*Math.cos(a),k*1.5,k,k*1.2,out<.15?0x17120e:out<.5?0x4a3525:0xa9693f)}s.mesh(site(x,z));
 // Nobody crosses the middle, on foot or on tracks. It is flat, so it hides and stops nothing else.
 for(let v=-3.5;v<3.6;v+=1){let l=0,r=0;for(const w of [-.5,.5])for(const q of [-1,1]){let k=0;while(k<4&&Math.hypot(k,v+w)<poolEdge(x,z,Math.atan2(q*k,v+w))-.7)k+=.1;if(q<0)l=Math.max(l,k);else r=Math.max(r,k)}if(l+r>.4)blocks.push({x:x+(r-l)/2,z:z+v,w:l+r,d:1,h:.1,kind:'oil',natural:true})}
}
const poolShader=`uniform float poolTime;uniform vec2 poolAt;
 float chance(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(chance(i),chance(i+vec2(1,0)),f.x),mix(chance(i+vec2(0,1)),chance(i+vec2(1,1)),f.x),f.y);}
 float cloudy(vec2 p){return .55*soft(p)+.3*soft(p*2.1+17.)+.15*soft(p*4.3+41.);}
`;
