'use strict';
// Campaign 2, first test map: the models. Base buildings, oil derricks, the MCV and the supply trucks.
// bigbattle.js has the rules. Metres, +y up, doors and noses face +z. Tan, riveted and heavy, like the mechs.
// Everything that goes up does it in stages: a list of meshes that grow out of the ground one after another.
const KIT={TAN:0x9d8449,LITE:0xc4a365,SHADE:0x685a39,DEEP:0x4f452e,RED:0xd8392a,METAL:0x5a5850,DARK:0x2f2f2e,BLACK:0x17191a,BOLT:0xd8bf85,BONE:0xe9dfc6,YELLOW:0xe0a02c,RUST:0x7f4c2a,PAD:0xa09078,WOOD:0x8c6238,BLUE:0x2f5fb0};
// The enemy's buildings are the same ones in cold grey.
const SSF={...KIT,TAN:0x68727a,LITE:0x8d989e,SHADE:0x454e56,DEEP:0x343b42,RED:0x2f6fd0,YELLOW:0xb9c2c6,RUST:0x4d5a62};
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
 const C=enemy?SSF:KIT,g=new T.Group(),stages=[],stage=(seed,f)=>{const s=sculpt(seed),root=new T.Group();f(s,root);if(s.count)s.mesh(root);g.add(root);stages.push(root);return root};
 const flag=(s,x,z,h)=>{s.bar([x,0,z],[x,h,z],.09,C.METAL);s.box(x+.75,h-.5,z,1.4,.85,.04,C.RED);s.box(x+.45,h-.5,z,.3,.3,.06,C.BONE,0,0,.78)};
 const lamp=(s,x,y,z)=>{s.box(x,y,z,.3,.2,.22,C.DARK);s.box(x,y-.02,z+.12,.22,.13,.03,0xffe9a6)};
 const moving=[];let w=12,d=12,h=4;
 if(type==='core'){
  h=4.2;
  stage(1,s=>baseSlab(s,12,12,C));
  stage(2,s=>{casting(s,0,.14,-1.4,9.4,3.4,6.6,C.TAN);for(const f of [1,2,3])plating(s,0,.14,-1.4,9.4,3.4,6.6,f,C.TAN,5,C)});
  stage(3,(s,root)=>{
   // Armoured porch, blast door and slit windows.
   casting(s,0,.14,2.3,4.2,2.9,1.6,C.LITE);s.box(0,1.25,3.13,1.7,2.1,.1,C.DARK);for(const q of [-1,1]){s.box(q*.42,1.25,3.19,.74,1.9,.08,C.SHADE);s.box(q*.42,1.75,3.24,.44,.34,.03,0xffd98a)}hazard(s,0,2.52,3.14,2.4);
   for(const q of [-1,1]){plating(s,q*3.4,.14,-1.4,2.4,3.4,6.6,0,C.TAN,2,C);s.box(q*3.4,2.35,1.99,1.7,.34,.08,C.BLACK);s.box(q*3.4,2.35,2.03,1.5,.18,.04,0xffd98a);s.box(q*3.4,2.66,2.1,1.9,.09,.4,C.SHADE,.25);lamp(s,q*1.7,3.1,3.15)}
   signBoard(root,enemy?'SSF COMMAND':'FIELD HQ',0,3.2,3.45,3.6,enemy?'#26406b':'#7b2a1e')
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
   signBoard(root,enemy?'SSF BARRACKS':'BARRACKS',0,3.75,3.3,3.2,enemy?'#26406b':'#7b2a1e')});
  stage(5,s=>{flag(s,-5.3,3.7,5.6);for(const x of [-2.4,0,2.4])roofVent(s,x,x?2.86:3.4,-1,.8);for(let i=0;i<3;i++){s.box(4.7,.5+i*.02,2+i*.75,.9,.7,.62,i%2?0x6b6140:0x5a5334);s.box(4.7,.88,2+i*.75,.94,.06,.66,0x7d7350)}for(let i=0;i<4;i++)s.box(-4.6,.33+i*.28,3.4,1.5-.12*i,.26,.5,i%2?0xa98f5c:0x8f7849)})
 }else if(type==='factory'){
  w=15;h=6;
  stage(1,s=>{baseSlab(s,15,12,C);hazard(s,0,.1,5.94,6.4,.12)});
  stage(2,s=>{for(let i=0;i<5;i++)for(const q of [-1,1]){s.box(q*6.6,2.6,-5+i*2.3,.4,5,.4,C.SHADE);s.bar([q*6.6,5,-5+i*2.3],[0,6.3,-5+i*2.3],.2,C.SHADE)}});
  stage(3,s=>{for(const q of [-1,1]){casting(s,q*6.3,.14,-.5,1.5,4.6,10,C.TAN);plating(s,q*6.3,.14,-.5,1.5,4.6,10,q>0?1:3,C.TAN,6,C)}casting(s,0,.14,-5.1,12,4.6,1,C.TAN);plating(s,0,.14,-5.1,12,4.6,1,2,C.TAN,6,C);s.box(0,.16,-.3,11.2,.04,9,0x4b4740)});
  stage(4,(s,root)=>{
   // Saw-tooth roof with glass on the steep sides.
   for(let i=0;i<4;i++){const z=-5.2+i*2.45;const P=(x,y,o)=>new T.Vector3(x,y,z+o);for(const q of [-1,1])s.tri(P(q*7,4.7,0),P(q*7,4.7,2.45),P(q*7,6.1,2.2),C.SHADE);s.quad(P(-7,4.7,0),P(7,4.7,0),P(7,6.1,2.2),P(-7,6.1,2.2),i%2?C.LITE:shadeHex(C.LITE,.93));s.quad(P(-7,4.7,2.45),P(7,4.7,2.45),P(7,6.1,2.2),P(-7,6.1,2.2),0x6d98a2);for(let k=-3;k<=3;k++)s.box(k*2.2,5.4,z+2.36,.12,1.3,.1,C.SHADE,-.18)}
   casting(s,0,4.1,4.5,14,1.5,.9,C.LITE);hazard(s,0,4.2,4.98,7);signBoard(root,enemy?'SSF ARMOR':'ARMOR WORKS',0,5.02,5.05,5,enemy?'#26406b':'#7b2a1e')});
  stage(5,(s,root)=>{
   for(const q of [-1,1]){casting(s,q*5.2,.14,4.5,3.4,4,.9,C.LITE);lamp(s,q*3.9,3.7,5);plating(s,q*5.2,.14,4.5,3.4,4,.9,0,C.LITE,3,C)}
   s.turned(5.6,-3.6,[[4.8,.7],[9.4,.5],[9.5,.66],[9.9,.66],[9.9,.4]],C.RUST,14);s.turned(5.6,-3.6,[[8.4,.57],[8.9,.56]],C.BONE,14);s.turned(4,-4,[[4.8,.4],[7.8,.34],[7.9,.44],[8.1,.42]],C.RUST,12);
   // The gantry runs over the work floor.
   const t=sculpt(55),m=new T.Group();t.box(0,4.1,0,10.6,.4,.5,C.YELLOW);t.box(0,3.7,0,.9,.5,.8,C.DARK);t.bar([0,3.5,0],[0,2.2,0],.06,C.BLACK);t.box(0,2.1,0,.3,.3,.3,C.RED);t.mesh(m);root.add(m);moving.push(t=>m.position.z=2.6*Math.sin(t*.35)-.8)})
 }else if(type==='depot'){
  d=9;h=4.4;
  stage(1,s=>baseSlab(s,12,9,C));
  stage(2,s=>{for(const x of [-3.4,1.2])storageTank(s,x,-1.5,2.05,2.1,C.LITE,{band:C.RED,stair:x<0?2.6:3.6})});
  stage(3,s=>{s.turned(-3.4,-1.5,[[2.2,2.05],[4.1,2.05],[4.2,2.12],[4.35,2.0],[4.8,.9],[4.85,.001]],C.LITE,24);s.turned(1.2,-1.5,[[2.2,2.05],[4.1,2.05],[4.2,2.12],[4.35,2.0],[4.8,.9],[4.85,.001]],C.LITE,24);for(const x of [-3.4,1.2])s.turned(x,-1.5,[[2.9,2.07],[3.5,2.07]],C.RED,24)});
  stage(4,(s,root)=>{pumpSet(s,-2.4,2.6,0,C.RED,.9);pipeRun(s,[[-1.7,1.5,2.6],[-1.7,1.5,1],[1.2,1.5,1],[1.2,1.5,.4]],.14,C.YELLOW);pipeRun(s,[[-3.4,.5,.6],[-3.4,.5,2.6]],.14,C.YELLOW);casting(s,4.6,.14,-2.4,2,2.6,3,C.TAN);s.box(4.6,1.2,-.86,.9,1.9,.08,C.DARK);signBoard(root,'OIL DEPOT',1.2,.62,2.3,2.6,enemy?'#26406b':'#7b2a1e')});
  // The arm the harvesters unload under.
  stage(5,s=>{for(const q of [-1,1])s.bar([3.6+q*.5,.1,2.2],[3.6,4.2,2.6],.16,C.YELLOW);s.bar([3.6,4.2,2.6],[3.6,4.2,4.3],.22,C.YELLOW);s.bar([3.6,4.2,2.9],[3.6,2.7,2.9],.06,C.BLACK);s.turned(3.6,4.1,[[2.5,.12],[2.8,.3],[4.1,.22]],C.DARK,10);flag(s,5.5,3.9,5)})
 }
 // Anything above this stage of the work is not there yet.
 const show=k=>stages.forEach((m,i)=>{const t=clamp(k*stages.length-i,0,1);m.visible=t>0;m.scale.y=Math.max(.02,smooth(t))});
 return {g,w,d,h,show,tick:t=>{for(const f of moving)f(t)}}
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
// The remote sentry: a 1980s prototype. Concrete foundation, a big steel post, a housing like a filing cabinet on a
// turntable with the Gunner's own M249 built into its front, and a camera the size of a suitcase that turns with it.
function sentryModel(){
 const C={...KIT,TAN:0xa58e62,LITE:0xbda679,SHADE:0x7c6a47},g=new T.Group(),s=sculpt(93),top=[];
 s.loft([[1.18,0],[1.18,.24],[1.08,.34],[0,.35]].map(([r,y])=>[[-r,-r],[-r,r],[r,r],[r,-r]].map(([x,z])=>new T.Vector3(x,y,z))),(i)=>i?0xb3ada0:0x9a9488);
 for(let i=0;i<14;i++){const a=i*2.4;s.geo(rock,1.3*Math.sin(a),.05,1.3*Math.cos(a),.1+.05*(i%3),.07,.09,i%2?0x8f8676:0xa79c88,0,a,0)}
 // Foot plate with its bolts, and the post.
 s.box(0,.38,0,1.16,.08,1.16,C.SHADE);for(const a of [-1,1])for(const b of [-1,1]){s.rod(a*.47,.46,b*.47,.12,.12,C.METAL);s.rod(a*.47,.55,b*.47,.05,.12,C.BOLT);s.box(a*.37,.55,0,.2,.28,.06,C.SHADE)}
 casting(s,0,.42,0,.64,1.02,.64,C.TAN,C.LITE,.06);for(const [x,y] of [[-.16,.7],[.14,.86],[-.1,1.06],[.18,1.24],[.16,.6]])s.rod(x,y,.335,.055,.02,C.BLACK,Math.PI/2);s.box(0,1.47,0,.86,.08,.86,C.SHADE);for(const q of [-1,1])s.box(q*.4,1.36,0,.1,.2,.3,C.SHADE);
 // Control box on the post, its switches, the yellow tag and the cables that run down to the ground.
 s.box(.46,.98,.12,.26,.42,.36,C.TAN);s.box(.46,.99,.31,.22,.34,.03,C.BLACK);for(let i=0;i<6;i++)s.box(.4+(i%3)*.06,1.08-.1*Math.floor(i/3),.335,.03,.04,.02,[0xd8392a,0xe9dfc6,0x6ecb72][i%3]);s.box(.6,.68,.3,.07,.14,.02,0xf0c61e);
 s.box(.52,1.36,-.16,.32,.2,.28,C.SHADE);for(const q of [-1,1])s.rod(.7,1.36,-.16+q*.07,.07,.06,C.METAL,0,0,Math.PI/2);
 for(const o of [0,.09]){let p=[.4+o,.78,.22];for(const q of [[.44+o,.56,.36],[.56+o,.4,.5],[.82+o,.37,.62],[1.05+o,.36,.4]]){s.bar(p,q,.04,C.BLACK);p=q}}
 s.mesh(g);
 return {g,w:3,d:3,h:2.7,fixed:true,
  mount(parts){
   parts.tracks.push(Object.assign(hitbox(.1,.1,.1),{distance:0,roll(){}}));
   const t=sculpt(94),deck=new T.Group();parts.turret.position.y=1.52;parts.turret.add(deck);
   t.turned(0,0,[[0,.44],[.07,.44],[.09,.36],[.16,.36]],C.METAL,22);for(let i=0;i<12;i++){const a=i*Math.PI/6;t.rod(.4*Math.sin(a),.08,.4*Math.cos(a),.05,.04,C.BOLT)}
   // Housing: the big box behind, and two cheeks and a tray that hold the gun.
   casting(t,0,.18,-.34,1.02,.72,1.06,C.TAN,C.LITE,.05);t.box(0,.22,.36,.86,.1,.66,C.SHADE);for(const q of [-1,1]){t.box(q*.4,.4,.38,.1,.4,.62,C.TAN);t.box(q*.46,.56,-.46,.06,.6,.5,C.LITE);for(const y of [.34,.78])for(const z of [-.66,-.26])t.rod(q*.5,y,z,.05,.03,C.BOLT,0,0,Math.PI/2);for(const z of [.16,.6])t.rod(q*.46,.5,z,.05,.03,C.BOLT,0,0,Math.PI/2)}
   t.box(0,.86,.1,.9,.1,.34,C.TAN);
   // The gun sits in a steel bed, under a hood, with its belt box beside it.
   t.box(0,.36,.34,.3,.22,.5,C.SHADE);t.box(0,.79,.3,.72,.06,.36,C.LITE);t.box(-.23,.44,.36,.16,.3,.34,C.DARK);for(const z of [.24,.48])t.box(.16,.47,z,.05,.16,.06,C.METAL);t.box(0,.56,-.9,.8,.5,.08,C.SHADE);for(let i=0;i<4;i++)t.box(0,.4+i*.1,-.95,.66,.04,.03,C.DARK);for(const q of [-1,1])t.box(q*.3,.93,-.6,.1,.08,.2,C.SHADE);
   // The cable from the housing to the junction box on the post.
   {let p=[.53,.44,-.66];for(const q of [[.72,.36,-.64],[.84,.14,-.5],[.8,-.08,-.3],[.68,-.16,-.18]]){t.bar(p,q,.055,0x8b8e8c);p=q}}
   // Camera: a square hood with two lenses, on its own little turntable.
   t.rod(0,1.0,-.3,.34,.06,C.METAL);t.rod(0,1.07,-.3,.24,.12,C.DARK);casting(t,0,1.13,-.3,.66,.4,.74,C.TAN,C.LITE,.03);
   t.box(0,1.33,.08,.56,.3,.03,C.BLACK);for(const [y,h] of [[1.51,.04],[1.15,.04]])t.box(0,y,.14,.68,h,.18,C.TAN);for(const q of [-1,1])t.box(q*.32,1.33,.14,.04,.38,.18,C.TAN);t.box(.06,1.33,.12,.03,.3,.12,C.TAN);
   for(const [x,r] of [[-.12,.25],[.18,.15]]){t.rod(x,1.33,.11,r,.07,C.DARK,Math.PI/2);t.rod(x,1.33,.15,r*.78,.02,0x27414e,Math.PI/2);t.rod(x-.03,1.36,.163,r*.25,.01,0x9fc6d4,Math.PI/2)}
   t.mesh(deck);
   for(const q of [-1,1]){const plate=signBoard(deck,'REMOTE SENTRY GUN',q*.505,.74,-.1,.62,'#15140f','#e8c75a');plate.position.set(q*.5,.7,.02);plate.rotation.y=q*Math.PI/2;plate.scale.y=1.7}
   // The infantry gun itself, a size up so it reads from above.
   const k=1.35,slide=parts.guns[0].parent,gun=equipment('M249');parts.cradle.position.set(0,.5,.3);gun.position.set(0,-.06*k,.09);gun.rotation.set(0,0,0);gun.scale.setScalar(k);slide.add(gun);parts.guns[0].position.set(0,.021*k,.808*k+.09);top.push(parts.turret)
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
// The big one. An oil rig on eight axles' worth of wheel that folds out into the base.
function rigCarrier(){
 const parts=hullParts(4.6,4.4,11.4),C=KIT,b=parts.body,s=sculpt(81);
 const group=(x,y,z,p=b)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g},part=(g,seed,f)=>{const s=sculpt(seed);f(s);return s.mesh(g)};
 // Frame, belly and the armoured core.
 for(const q of [-1,1])s.box(q*1.1,1.25,-.4,.34,.5,11,C.METAL);s.box(0,1.1,-.6,1.6,.5,9.6,C.DARK);
 casting(s,0,1.5,-1.4,4.1,2.5,8.2,C.TAN);for(const f of [1,3])for(let i=0;i<6;i++)s.box((f===1?1:-1)*2.08,1.75,-4.9+i*1.4,.08,.4,1.1,i%2?C.SHADE:C.DEEP);
 hazard(s,0,1.7,-5.54,3.8,.34);for(const q of [-1,1]){s.box(q*1.6,2.5,-5.54,.5,.3,.08,C.RED);s.box(q*1.6,2.9,-5.54,.5,.2,.08,0xffe9a6)}
 // Bow: a sloped cab with slits, a ram and lamps.
 const bow=(z,w,y0,y1)=>[[-w,y0],[-w,y1-.35],[-w+.35,y1],[w-.35,y1],[w,y1-.35],[w,y0]].map(([x,y])=>new T.Vector3(x,y,z));
 s.loft([bow(2.7,2.15,1.1,4.5),bow(4.2,2.15,1.1,4.5),bow(5.1,2.05,1.0,3.3),bow(5.9,1.75,.95,2.3)],(i,j)=>j===5?C.DARK:i===2&&j===2?C.LITE:j===2?shadeHex(C.LITE,.95):C.TAN);
 for(const q of [-1,1]){s.box(q*.95,3.86,4.72,1.45,.5,.08,C.BLACK,-.93);s.box(q*.95,3.88,4.77,1.25,.3,.05,0x8fc3cf,-.93);s.box(q*2.17,3.7,3.5,.05,.5,1,C.BLACK);s.box(q*2.2,3.7,3.5,.04,.32,.8,0x8fc3cf);s.box(q*1.3,1.9,5.95,.5,.3,.14,C.DARK);s.box(q*1.3,1.9,6.03,.36,.18,.05,0xfff2c8);s.box(q*2.3,1.9,3.4,.35,.06,1.2,C.METAL);s.turned(q*1.75,2.2,[[4,.2],[5.5,.2],[5.55,.28],[5.8,.25]],C.RUST,10)}
 s.box(0,1.15,6.1,4.3,.5,.3,C.SHADE);hazard(s,0,1.15,6.27,4.1,.36);s.box(0,4.56,3.5,3,.12,1.2,C.SHADE);for(let i=0;i<5;i++)s.box(-1.2+i*.6,4.7,4,.34,.18,.14,0xffe9a6);
 // Star on the bow.
 for(let i=0;i<10;i++){const p=k=>{const a=k*Math.PI/5,r=k%2?.2:.5;return new T.Vector3(r*Math.sin(a),2.72+r*Math.cos(a)*.8,5.62-r*Math.cos(a)*.48+.03)};s.tri(new T.Vector3(0,2.72,5.65),p(i),p(i+1),C.RED)}
 s.mesh(b);
 // Wheels as tall as a man's chest.
 const tyre=sculpt(82),n=20,r=.98;{const ring=(x,k)=>Array.from({length:n},(_,j)=>{const a=j*2*Math.PI/n;return new T.Vector3(x,k*Math.cos(a),k*Math.sin(a))});tyre.loft([[-.42,.5],[-.42,.86],[-.32,r],[.32,r],[.42,.86],[.42,.5],[.3,.44],[.34,.16],[.44,.001]].map(([x,k])=>ring(x,k)),i=>i<6?0x202020:i<7?C.SHADE:C.TAN);for(let j=0;j<n;j++){const a=(j+.5)*2*Math.PI/n;tyre.box(.16*(j%2?1:-1),r*Math.cos(a),r*Math.sin(a),.44,.07,.15,0x2c2b28,a)}for(let j=0;j<8;j++){const a=j*Math.PI/4;tyre.box(.36,.3*Math.cos(a),.3*Math.sin(a),.08,.07,.07,C.BOLT)}}
 const shape=tyre.build(),skin=plantPaint();
 for(const q of [-1,1])for(const z of [-4.3,-2.1,1.4,3.9]){const m=new T.Mesh(shape,skin);m.castShadow=m.receiveShadow=true;const g=new T.Group();g.position.set(q*1.95,r,z);if(q<0)g.rotation.y=Math.PI;const spin=new T.Group();spin.add(m);g.add(spin);parts.model.add(g);wheelTrack(parts,q*1.95,z,r,spin,q)}
 // Outriggers.
 const legs=[];for(const q of [-1,1])for(const z of [-5,2.5]){const arm=group(0,1.35,z);part(arm,83,s=>{s.box(q*1.2,0,0,2.4,.4,.5,C.YELLOW);for(let i=0;i<3;i++)s.box(q*(.5+i*.7),0,.26,.24,.38,.03,C.BLACK)});const foot=group(q*2.3,0,0,arm);part(foot,84,s=>{s.turned(0,0,[[-.9,.17],[.4,.17]],C.METAL,10);s.turned(0,0,[[-1.1,.62],[-.95,.62],[-.86,.24]],C.DARK,12)});legs.push({arm,foot,q})}
 // Side decks: armour while it drives, floors once they are down, each with a block that rises on it.
 const decks=[];for(const q of [-1,1]){
  const g=group(q*2.12,1.62,-1.4);part(g,85,s=>{s.box(q*.09,1.55,0,.18,3.1,7.8,C.LITE);s.box(q*.2,1.55,0,.06,2.7,7.4,C.TAN);for(let i=0;i<5;i++){s.box(q*.25,1.55,-3.4+i*1.7,.12,2.9,.2,C.SHADE);for(const y of [.3,1.5,2.7])s.box(q*.32,y,-3.4+i*1.7,.06,.1,.1,C.BOLT)}for(let i=0;i<4;i++)s.box(-q*.01,.5+i*.75,0,.02,.06,7.4,C.SHADE)});
  const load=group(q*-.02,1.75,0,g);load.rotation.z=q*Math.PI/2;part(load,86+q,s=>{
   if(q>0){casting(s,0,0,-1.6,2.2,2.2,3.2,C.TAN);s.box(1.12,1.2,-1.6,.06,.5,2.2,0x8fc3cf);s.turned(0,1.7,[[0,.95],[2,.95],[2.3,.5],[2.32,.001]],C.RED,16);s.turned(0,1.7,[[.8,.98],[1.3,.98]],C.BONE,16)}
   else{casting(s,0,0,1.3,2.2,1.9,3.6,C.LITE);for(let i=0;i<6;i++)s.box(-1.12,1,-.1+i*.55,.05,1.1,.3,C.BLACK);for(const z of [-1.1,-2.3])s.turned(0,z,[[0,.5],[1.5,.5],[1.6,.3],[2.4,.28],[2.45,.36]],C.RUST,12)}});
  const strut=group(q*-.02,2.9,0,g);part(strut,89,s=>{for(const z of [-3,3])s.bar([0,0,z],[-q*.01,1.6,z],.16,C.YELLOW)});
  decks.push({g,load,strut,q})}
 // The control tower telescopes, the mast swings up from flat along the roof.
 const tower=group(0,1.7,.9);part(tower,90,s=>{casting(s,0,-1.6,0,2.6,2.4,2.2,C.SHADE);casting(s,0,.8,0,3.1,1.5,2.7,C.LITE);for(const f of [0,1,2,3]){const a=f*Math.PI/2;s.box(1.53*Math.sin(a)*(f%2?1.03:1)*1,1.6,1.38*Math.cos(a),f%2?.06:2.5,.6,f%2?2.1:.06,C.BLACK);s.box(1.57*Math.sin(a)*(f%2?1.02:1),1.6,1.42*Math.cos(a),f%2?.05:2.3,.4,f%2?1.9:.05,0x8fc3cf)}});
 const dish=group(0,2.6,-.5,tower),tilt=group(0,.2,0,dish);tilt.rotation.x=1;part(tilt,91,s=>{s.turned(0,0,[[0,.15],[.08,.5],[.3,1],[.33,1],[.12,.48],[.05,.001]],C.BONE,16);s.bar([0,0,0],[0,.8,0],.05,C.DARK)});
 const mast=group(0,4.05,-4.4),rig=group(0,0,0,mast);part(rig,92,s=>{lattice(s,1.7,.75,8,7,C.YELLOW,C.LITE);s.box(0,8.15,0,1.15,.3,1.15,C.DARK);s.turned(0,0,[[8.3,.3],[8.6,.3]],C.RED,10);s.bar([0,8,0],[0,1,0],.05,C.BLACK);s.box(0,1.2,0,.5,.9,.5,C.RED);s.bar([.45,8.3,.3],[.45,9.3,.3],.08,C.METAL)});
 const flare=new T.Mesh(new T.ConeGeometry(.17,.8,7),new T.MeshBasicMaterial({color:0xffa030}));flare.position.set(.45,9.7,.3);flare.visible=false;rig.add(flare);
 let opened=-1;
 const open=k=>{if(k===opened)return;opened=k;const t=(a,b)=>smooth(clamp((k-a)/(b-a),0,1));
  for(const {arm,foot,q} of legs){arm.position.x=q*(-.15+1.5*t(0,.14));foot.position.y=.45-.68*t(.1,.2)}
  for(const {g,load,strut,q} of decks){g.rotation.z=-q*Math.PI/2*t(.2,.48);const u=t(.5,.72);load.visible=strut.visible=u>.01;load.scale.y=Math.max(.02,u);strut.scale.y=Math.max(.02,u)}
  tower.position.y=1.7+4*t(.4,.66);dish.scale.setScalar(Math.max(.05,t(.62,.74)));
  mast.rotation.x=Math.PI/2*(1-t(.55,.95));flare.visible=k>.97;parts.body.position.y=.12*t(.1,.2)};
 open(0);
 return {parts,open,tick(t){dish.rotation.y=t*.8;flare.scale.y=1+.3*Math.sin(t*17)+.15*Math.sin(t*29)}}
}
