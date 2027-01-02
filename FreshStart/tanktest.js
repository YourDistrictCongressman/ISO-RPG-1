'use strict';
// ---- The Tank Test map (?mission=tanks), which is temporary, and every concept tank on it.
// Dead Air also builds its Norther here (buildMech, live, orderAt, actions, hint), so keep those if the map goes.
const ssfTest=new URLSearchParams(window.location?.search).get('mission')==='ssf'; // ssfrange.js, on the same empty ground.
const tankTest=ssfTest||new URLSearchParams(window.location?.search).get('mission')==='tanks';
let conceptTanks;
// ---- The Rocket button, for every Tin Star picked. net.js wraps it as it does Smoke.
const rocketWait=30,hasRocket=u=>u.kind?.rocket===true&&!u.dummy,rocketLeft=list=>Math.max(0,Math.ceil(Math.min(...list.map(u=>u.rocketAt||0))-clock));
function rocketButton(){
 const b=$('rocket'),list=b&&chosen().filter(hasRocket);if(!list?.length)return;
 const left=rocketLeft(list),label='Rocket'+(left?'  '+left+'s':'');if(b.textContent!==label)b.textContent=label;b.disabled=!!left&&!planning()
}
function fireRocket(){
 const list=chosen().filter(hasRocket);if(!list.length||paused||ended)return;
 if(planAbility('Rocket',list,fireRocket,1.5))return;
 const loaded=list.filter(u=>!(u.rocketAt>clock));
 if(!loaded.length)return say('Rocket ready in '+rocketLeft(list)+'s');
 if(!loaded.filter(conceptTanks.rocketOff).length)say('No enemy in sight within reach of the rocket.');else rocketButton()
}
function makeConceptTanks(){
const OL=0x8b743f,ED=0xc4a365,SH=0x594c31,ME=0x4a4944,DK=0x28282a,BK=0x15191b,BO=0xd8bf85,RED=0xe53426,GL=0x9edfe9,YE=0xf2b632,CR=0x9a6a3a,WH=0xe9e2cf,INK=0x20211f;
const PI=Math.PI,Q=PI/2,CUBE=new T.BoxGeometry(),RND=new T.CylinderGeometry(1,1,1,14),CONE=new T.CylinderGeometry(0,1,1,6),SPH=new T.SphereGeometry(1,12,6,0,7,0,Q),BALL=new T.SphereGeometry(1,12,8);
const MAT=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.12,flatShading:true,side:T.DoubleSide});
const col=c=>new T.Color(c).convertSRGBToLinear();
// Collects boxes and castings into parts that can move on their own. Metres, front is +z.
function kit(){
 const parts=[],runs=[];let cur,st;
 // A part starts its own frame. Whatever is drawn inside f belongs to it.
 function part(name,x,y,z,f,turn){
  const keep=[cur,st],m=new T.Matrix4().makeTranslation(x,y,z);if(st)m.premultiply(st[st.length-1]);
  const p={name,parent:cur,at:m,xyz:[],rgb:[],open:null};parts.push(p);cur=p;st=[new T.Matrix4()];
  if(turn)st[0].makeRotationX(turn);f?.();if(keep[0])[cur,st]=keep;return p
 }
 part('hull',0,0,0);
 const push=(p,c)=>{const v=new T.Vector3(...p).applyMatrix4(st[st.length-1]);cur.xyz.push(v.x,v.y,v.z);cur.rgb.push(c.r,c.g,c.b)};
 function add(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z);
  const v=new T.Vector3(),k=col(c);for(let i=0;i<g.index.count;i++){v.fromBufferAttribute(g.attributes.position,g.index.getX(i)).applyMatrix4(m);push([v.x,v.y,v.z],k)}
 }
 const b=(...a)=>add(CUBE,...a),cy=(c,x,y,z,r,h,rx=0,rz=0)=>add(RND,c,x,y,z,r,h,r,rx,0,rz);
 const face=(c,...p)=>{const k=col(c);for(let i=2;i<p.length;i++)for(const q of [p[0],p[i-1],p[i]])push(q,k)};
 // rows: height, half width, rear, front, corner cut, colour
 function cast(rows,open){let prev;for(const [y,w,r,f,k,c] of rows){
  const row=[[-w,r+k],[-w,f-k],[-w+k,f],[w-k,f],[w,f-k],[w,r+k],[w-k,r],[-w+k,r]].map(([x,z])=>[x,y,z]);
  if(!prev)face(c,...row.slice().reverse());else prev.forEach((p,i)=>{const j=(i+1)%8;face(c,p,prev[j],row[j],row[i])});prev=row}
  if(!open)face(rows[rows.length-1][5],...prev)}
 function at(x,y,z,f,rx=0,ry=0,rz=0){const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'));m.setPosition(x,y,z);st.push(st[st.length-1].clone().multiply(m));f();st.pop()}
 const turret=(x,y,z,f)=>part('turret',x,y,z,f),gun=(x,y,z,f,lift)=>part('gun',x,y,z,f,lift).lift=lift||0;
 // A lid or door, drawn shut. open is how far it swings about its hinge.
 const hinge=(x,y,z,f,open)=>{part('hinge',x,y,z,f).open=open};
 // wheels [[z,y,r]...]; the belt wraps round them
 const track=(x,w,ws)=>runs.push({x,w,ws}),wheel=(x,y,z,r,w)=>runs.push({x,w,ws:[[z,y,r]],loose:true});
 const fender=(x,y,z,w,d,c=RED,rx=0)=>{for(const s of [-1,1]){b(c,s*x,y,z,w,.05,d,rx);for(const dx of [-.4,.4])for(const dz of [-.36,.36])cy(BO,s*x+dx*w,y+.03-dz*d*Math.sin(rx),z+dz*d,.018,.03)}};
 const hatch=(x,y,z,r=.2)=>{cy(SH,x,y,z,r*1.12,.04);cy(OL,x,y+.035,z,r,.04);b(ME,x,y+.065,z,r*.8,.025,.035)};
 const slit=(x,y,z,w=.16)=>{b(ME,x,y,z,w*1.2,.08,.07);b(GL,x,y+.005,z+.03,w,.05,.03)};
 const ant=(x,y,z,h=.9,rx=-.12)=>{cy(BK,x,y,z,.035,.08);cy(DK,x,y+h/2,z-h/2*Math.sin(-rx),.01,h,rx)};
 const bolts=(x,y,z,n,dz)=>{for(let i=0;i<n;i++)cy(BO,x,y,z+i*dz,.016,.025,0,Q)};
 const grille=(y,z,w,h,n=6)=>{b(ME,0,y,z,w,h,.05);for(let i=0;i<n;i++)b(BK,(i-(n-1)/2)*w/n,y,z-.02,w/n*.55,h*.75,.04)};
 return {parts,runs,add,b,cy,cast,at,turret,gun,hinge,track,wheel,fender,hatch,slit,ant,bolts,grille}
}
// The Firecracker's launcher. Mech Battle bolts two of them on the player's Norther.
const rocketBox=k=>{k.b(OL,0,0,0,.92,.58,1.15);k.b(RED,0,0,-.2,.95,.61,.16);k.b(ED,0,0,.56,.97,.63,.06);k.b(DK,0,0,.585,.88,.54,.03);
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=(i-1.5)*.21,y=(j-1)*.17;k.cy(ME,x,y,.6,.078,.05,Q);k.cy(BK,x,y,.61,.064,.05,Q);k.add(CONE,i+j===4?BK:RED,x,y,.63,.05,.14,.05,Q,0,0)}};
const gunTip=(k,r,z,c=DK)=>{k.b(c,0,0,z,r*3.4,r*2.8,r*5);k.cy(BK,0,0,z+r*2.52,r*.8,.02,Q)};

// A 0 keeps the place of a concept Matt dropped, so the rest keep their numbers.
const LIGHT=[
['Jackrabbit','Scout. Fastest thing on tracks, thin skin, rapid light cannon',k=>{
 k.track(.68,.28,[[.85,.42,.3],[.3,.3,.28],[-.3,.3,.28],[-.85,.4,.3]]);
 k.cast([[.28,.52,-1.05,1.0,.06,SH],[.55,.54,-1.12,1.22,.06,OL],[.82,.54,-1.1,.55,.06,OL],[.86,.52,-1.08,.5,.06,ED]]);
 k.fender(.68,.8,.88,.32,.5,RED,.22);k.fender(.68,.79,-.92,.32,.42,RED,-.22);k.grille(.6,-1.13,.8,.2);k.slit(-.25,.8,.72);
 k.turret(0,.88,-.15,()=>{k.cast([[0,.42,-.42,.42,.2,SH],[.06,.46,-.46,.46,.22,OL],[.34,.3,-.34,.28,.16,ED]]);k.b(DK,0,.18,.42,.26,.2,.18);
  k.gun(0,.18,.45,()=>{k.cy(ME,0,0,.5,.035,1,Q);k.cy(OL,0,0,.2,.06,.35,Q);gunTip(k,.035,1.02)});
  k.hatch(0,.36,-.05,.17);k.ant(-.24,.3,-.3,1.05,-.22);k.ant(.24,.3,-.3,1.05,-.22)});
}],
['Javelina','All-rounder. A baby Behemoth: one stubby gun, half the punch, twice as often',k=>{
 k.track(.83,.36,[[1.12,.46,.33],[.56,.32,.3],[0,.32,.3],[-.56,.32,.3],[-1.12,.44,.33]]);
 k.cast([[.3,.62,-1.3,1.3,.08,SH],[.62,.65,-1.42,1.5,.08,OL],[.95,.65,-1.38,.85,.08,OL],[1.0,.63,-1.36,.8,.08,ED]]);
 k.fender(.83,.88,1.14,.42,.58,RED,.22);k.fender(.83,.88,-1.14,.42,.58,RED,-.22);k.grille(.72,-1.43,1,.26,8);
 for(const s of [-1,1]){k.add(CONE,WH,s*.45,.68,1.56,.07,.34,.07,.5,0,0);k.b(OL,s*.83,.88,0,.4,.05,1.7)}
 k.turret(0,1.0,-.15,()=>{k.cast([[0,.64,-.62,.6,.26,SH],[.08,.7,-.68,.66,.28,OL],[.38,.66,-.62,.6,.26,OL],[.46,.56,-.54,.48,.22,ED]]);
  for(const s of [-1,1])k.b(RED,s*.69,.22,0,.04,.24,.5);k.b(DK,0,.24,.68,.5,.34,.2);
  k.gun(0,.24,.7,()=>{k.cy(OL,0,0,.25,.12,.4,Q);k.cy(ME,0,0,.55,.09,.5,Q);gunTip(k,.085,.88,DK)});
  k.b(DK,0,.25,-.8,.8,.3,.3);k.hatch(-.22,.48,-.1,.2);k.slit(.24,.5,.2);k.ant(.4,.4,-.75)});
}],
0,
['Yellowjacket','Infantry shredder. Rotary gun pins squads, useless against heavy armor',k=>{
 k.track(.74,.3,[[1.02,.44,.32],[.36,.33,.31],[-.36,.33,.31],[-1.02,.42,.32]]);
 k.cast([[.3,.56,-1.2,1.2,.07,SH],[.58,.58,-1.3,1.4,.07,OL],[.9,.58,-1.26,.75,.07,OL],[.95,.56,-1.24,.7,.07,ED]]);
 k.fender(.74,.86,1.04,.35,.52,RED,.22);k.fender(.74,.86,-1.04,.35,.52,RED,-.22);k.grille(.68,-1.31,.9,.24);
 for(let i=0;i<5;i++)k.b(i%2?DK:YE,(i-2)*.2,.64,1.36,.2,.05,.2,.62);
 k.turret(0,.96,-.15,()=>{k.cast([[0,.5,-.6,.42,.2,SH],[.07,.55,-.66,.46,.22,OL],[.42,.44,-.56,.36,.18,ED]]);
  for(let i=0;i<4;i++)k.b(i%2?DK:YE,0,.44,-.5+i*.13,.8,.04,.13);
  k.b(DK,0,.24,.48,.4,.34,.2);k.cy(ME,.62,.2,-.05,.26,.24,0,Q);k.cy(YE,.75,.2,-.05,.18,.03,0,Q);k.b(ME,.42,.26,.3,.3,.1,.42,0,-.5);
  k.gun(0,.24,.55,()=>{k.cy(DK,0,0,.12,.17,.2,Q);for(let i=0;i<6;i++){const a=i*Math.PI/3;k.cy(ME,Math.cos(a)*.1,Math.sin(a)*.1,.6,.034,.95,Q)}for(const z of [.45,.98])k.cy(DK,0,0,z,.15,.05,Q)});
  k.hatch(-.18,.44,.12,.15);k.ant(-.36,.36,-.5)});
}],
['Scorpion','Peeker. Turret on a raised arm shoots over walls while the hull hides',k=>{
 k.track(.74,.32,[[1.12,.42,.3],[.56,.3,.28],[0,.3,.28],[-.56,.3,.28],[-1.12,.42,.3]]);
 k.cast([[.28,.54,-1.3,1.3,.06,SH],[.52,.57,-1.4,1.5,.06,OL],[.76,.57,-1.36,.8,.06,OL],[.8,.55,-1.34,.75,.06,ED]]);
 k.fender(.74,.79,1.14,.38,.5,RED,.2);k.fender(.74,.79,-1.14,.38,.5,RED,-.2);k.grille(.6,-1.41,.9,.2);k.hatch(-.2,.8,.4,.18);k.slit(.2,.82,.6);
 k.cy(ME,0,.86,-.75,.4,.14);
 for(const s of [-1,1]){k.b(OL,s*.2,1.25,-.98,.12,.95,.22,-.5);k.cy(DK,s*.2,1.66,-1.2,.17,.16,0,Q);k.b(OL,s*.2,1.93,-.88,.12,.85,.2,.9);k.cy(ED,s*.29,1.66,-1.2,.08,.05,0,Q)}
 k.cy(ME,0,1.2,-.72,.05,.8,-.55);
 k.turret(0,2.12,-.4,()=>{k.cast([[-.06,.34,-.4,.38,.14,SH],[.02,.38,-.44,.42,.16,OL],[.3,.32,-.36,.34,.14,ED]]);for(const s of [-1,1])k.b(RED,s*.37,.13,0,.05,.18,.42);
  k.b(DK,0,.12,.44,.28,.22,.14);k.gun(0,.12,.45,()=>{k.cy(OL,0,0,.2,.075,.35,Q);k.cy(ME,0,0,.55,.05,.75,Q);gunTip(k,.05,.98)});k.slit(.15,.32,.15,.12)});
}],
['Horned Toad','Bunker clearer. Short flame jet empties cover; rear fuel tanks can blow',k=>{
 k.track(.88,.36,[[1.0,.42,.32],[.34,.33,.31],[-.34,.33,.31],[-1.0,.42,.32]]);
 k.cast([[.28,.7,-1.15,1.2,.1,SH],[.55,.74,-1.25,1.42,.14,OL],[.82,.74,-1.2,.9,.14,OL],[.87,.7,-1.16,.85,.14,ED]]);
 k.fender(.92,.82,1.02,.44,.55,RED,.2);k.fender(.92,.82,-1.02,.44,.55,RED,-.2);
 for(const s of [-1,1]){k.cy(RED,s*.36,1.12,-1.0,.25,.75,Q);k.cy(ED,s*.36,1.12,-1.2,.262,.05,Q);k.cy(ED,s*.36,1.12,-.8,.262,.05,Q);k.cy(ME,s*.36,1.12,-1.39,.12,.05,Q);k.b(OL,s*.92,.82,0,.4,.05,1.5);
  for(let i=0;i<4;i++)k.add(CONE,ED,s*1.08,.84,.52-i*.35,.07,.22,.07,0,0,-s*1.2)}
 k.turret(0,.88,.05,()=>{k.cast([[0,.6,-.55,.6,.28,SH],[.1,.68,-.6,.68,.3,OL],[.36,.46,-.42,.44,.2,ED]]);
  for(const a of [-2.5,-1.9,-1.25,1.25,1.9,2.5])k.add(CONE,ED,Math.sin(a)*.62,.3,Math.cos(a)*.56,.09,.34,.09,Math.cos(a)*.9,0,-Math.sin(a)*.9);
  for(const s of [-1,1])k.add(CONE,WH,s*.24,.48,.24,.08,.36,.08,-.35,0,-s*.25);
  k.b(DK,0,.2,.66,.36,.26,.2);k.gun(0,.2,.7,()=>{k.cy(ME,0,0,.22,.1,.4,Q);k.cy(OL,0,0,.45,.13,.12,Q);k.cy(DK,0,0,.58,.15,.16,Q);k.cy(0xff9a2e,0,0,.665,.09,.02,Q);k.cy(ED,0,-.14,.25,.03,.5,Q)});k.hatch(0,.38,-.12,.16)});
}],
['Coyote','Tank hunter. Lies low, one long high-velocity shot, then has to run',k=>{
 k.track(.77,.3,[[1.28,.4,.28],[.77,.29,.27],[.26,.29,.27],[-.26,.29,.27],[-.77,.29,.27],[-1.28,.4,.28]]);
 k.cast([[.27,.58,-1.45,1.45,.06,SH],[.46,.61,-1.55,1.72,.06,OL],[.72,.61,-1.5,.7,.06,OL],[.76,.58,-1.48,.65,.06,ED]]);
 k.fender(.77,.75,1.3,.36,.48,RED,.2);k.fender(.77,.75,-1.3,.36,.48,RED,-.2);k.grille(.56,-1.56,.95,.18,8);
 for(const s of [-1,1])k.b(OL,s*.77,.75,0,.34,.04,2.0);
 k.turret(0,.78,-.4,()=>{k.cy(SH,0,.02,0,.55,.06);k.b(DK,0,.07,-.12,.8,.05,.85);
  for(const s of [-1,1]){k.b(OL,s*.47,.22,-.1,.07,.36,.95,0,s*.1);k.b(RED,s*.515,.24,-.2,.03,.2,.45,0,s*.1)}
  k.b(OL,-.28,.24,.44,.42,.4,.07,-.35,-.35);k.b(OL,.28,.24,.44,.42,.4,.07,-.35,.35);k.b(ED,0,.12,-.62,.75,.2,.06);
  for(let i=0;i<4;i++)k.cy(YE,-.24+i*.1,.16,-.45,.035,.36,Q);
  k.gun(0,.28,.35,()=>{k.b(ME,0,0,-.35,.2,.2,.5);k.cy(OL,0,0,.3,.085,.6,Q);k.cy(ME,0,0,1.2,.05,1.5,Q);k.cy(RED,0,0,.64,.09,.08,Q);gunTip(k,.05,1.98)})});
}],
['Firecracker','Artillery. Rocket box rains on marked ground, helpless while reloading',k=>{
 k.track(.78,.32,[[1.08,.44,.31],[.54,.32,.29],[0,.32,.29],[-.54,.32,.29],[-1.08,.44,.31]]);
 k.cast([[.3,.58,-1.25,1.25,.07,SH],[.58,.61,-1.35,1.42,.07,OL],[.86,.61,-1.3,.95,.07,OL],[.9,.58,-1.28,.9,.07,ED]]);
 k.fender(.78,.85,1.1,.38,.54,RED,.22);k.fender(.78,.85,-1.1,.38,.54,RED,-.22);k.grille(.68,-1.36,.95,.24);
 k.cast([[.88,.42,.4,.98,.08,OL],[1.16,.36,.42,.84,.08,ED]]);k.slit(-.16,1.04,.92,.2);k.slit(.18,1.04,.92,.2);
 k.turret(0,.92,-.45,()=>{k.cy(ME,0,.05,0,.44,.12);for(const s of [-1,1])k.b(OL,s*.52,.32,0,.08,.55,.34);
  k.gun(0,.52,0,()=>rocketBox(k),-.42)});
}],
0,
['Badger','Breacher. Dozer blade clears wrecks and digs cover, short demolition gun',k=>{
 k.track(.86,.38,[[1.02,.44,.33],[.5,.32,.3],[0,.32,.3],[-.5,.32,.3],[-1.02,.44,.33]]);
 k.cast([[.3,.64,-1.25,1.2,.08,SH],[.6,.67,-1.35,1.35,.08,OL],[.95,.67,-1.3,.9,.08,OL],[1.0,.64,-1.28,.85,.08,ED]]);
 k.fender(.86,.88,-1.05,.44,.55,RED,-.2);k.grille(.72,-1.36,1,.26,8);
 for(const s of [-1,1]){k.b(OL,s*.86,.86,.3,.42,.05,1.9);k.b(ME,s*.5,.45,1.4,.1,.12,.7);k.cy(ED,s*.5,.68,1.38,.05,.6,1.2)}
 k.b(OL,0,.24,1.72,2.3,.32,.08,.3);k.b(OL,0,.53,1.7,2.3,.32,.08,-.15);k.b(OL,0,.79,1.78,2.3,.26,.08,.5*-1+1);k.b(ED,0,.08,1.8,2.3,.09,.1,.3);
 for(let i=0;i<9;i++)k.b(i%2?DK:YE,(i-4)*.255,.53,1.752,.255,.2,.03,-.15);
 k.turret(0,1.0,-.2,()=>{k.cast([[0,.56,-.56,.54,.12,SH],[.06,.62,-.62,.6,.12,OL],[.4,.6,-.58,.52,.12,OL],[.46,.54,-.52,.46,.12,ED]]);for(const s of [-1,1])k.b(RED,s*.625,.22,-.05,.04,.22,.55);
  k.b(DK,0,.24,.62,.52,.36,.16);k.gun(0,.24,.66,()=>{k.cy(OL,0,0,.12,.2,.25,Q);k.cy(ME,0,0,.36,.165,.35,Q);k.cy(DK,0,0,.5,.19,.12,Q);k.cy(BK,0,0,.565,.13,.02,Q)},-.12);
  k.hatch(-.2,.48,-.12,.19);k.slit(.24,.5,.2);k.ant(.42,.44,-.45)});
}]];

// Shared small hull. o: w half hull, t track centre, tw track width, l half length, h deck height, n middle wheels, r end wheel
function chassis(k,o){
 const {w=.6,t=.8,tw=.34,l=1.15,h=.95,n=3,r=.32,nose=.3,fend=RED,c=OL}=o,ws=[[l,.13+r,r]];
 for(const s of [1,-1])ws.push([s*l*.31,.31,.29]);ws.push([-l,.11+r,r]);k.track(t,tw,ws);
 k.cast([[.28,w-.04,-l-.12,l+.1,.07,SH],[h*.62,w,-l-.24,l+nose,.08,c],[h-.05,w,-l-.2,l-.35,.08,c],[h,w-.02,-l-.18,l-.4,.08,ED]]);
 if(fend!==null){k.fender(t,h-.07+(r-.3),l+.02,tw+.06,.52,fend,.22);k.fender(t,h-.07+(r-.3),-l-.02,tw+.06,.52,fend,-.22)}
 k.grille(h*.72,-l-.25,w*1.5,h*.26,7)
}
// Open-topped gunhouse: the driver sits inside it.
const tub=(k,w,b,f,h,c=OL,cut=.2)=>{k.cy(BK,0,.012,0,w*.86,.02);k.cast([[0,w-.05,b+.04,f-.04,cut,SH],[.08,w,b,f,cut,c],[h*.8,w-.03,b+.03,f-.04,cut,c],[h,w-.11,b+.11,f-.14,cut*.8,ED]],true)};
const lid=(k,w,d,c=OL)=>{k.b(c,0,.02,0,w,.045,d);k.b(SH,0,-.01,0,w*.86,.03,d*.86);for(const x of [-.4,.4])for(const z of [-.4,.4])k.cy(BO,x*w,.05,z*d,.017,.02)};
const plates=(k,w,y,z,d)=>{for(const s of [-1,1])k.b(RED,s*w,y,z,.04,.22,d)};
const seatback=(k,z)=>{k.b(CR,0,.28,z,.5,.5,.09,-.25);k.b(SH,0,.28,z-.05,.56,.56,.05,-.25)};
const step=(k,x,y,z)=>{k.b(ME,x,y,z,.05,.03,.34);k.b(ME,x-Math.sign(x)*.06,y,z-.16,.12,.03,.03);k.b(ME,x-Math.sign(x)*.06,y,z+.16,.12,.03,.03)};
const rot=(k,z)=>{k.cy(DK,0,0,z-.38,.17,.2,Q);for(let i=0;i<6;i++){const a=i*PI/3;k.cy(ME,Math.cos(a)*.1,Math.sin(a)*.1,z+.08,.034,.95,Q)}for(const d of [-.05,.46])k.cy(DK,0,0,z+d,.15,.05,Q)};

const KEEP={
Yellowjacket:k=>{
 chassis(k,{w:.58,t:.77,tw:.32,l:1.1,h:.92,n:2,r:.33});
 for(let i=0;i<5;i++)k.b(i%2?DK:YE,(i-2)*.2,.66,1.33,.2,.05,.2,.7);
 k.turret(0,.93,-.2,()=>{tub(k,.6,-.66,.56,.52);seatback(k,-.42);
  for(const s of [-1,1])k.hinge(s*.5,.53,-.08,()=>{k.at(-s*.25,0,0,()=>{lid(k,.49,.86);for(let i=0;i<4;i++)k.b(i%2?DK:YE,0,.05,-.33+i*.2,.44,.02,.2)})},[0,0,-s*1.95]);
  k.b(OL,0,.5,.42,.8,.07,.2,.2);k.b(GL,0,.42,.545,.42,.09,.03);
  k.b(DK,0,.22,.6,.4,.32,.18);k.gun(0,.22,.62,()=>rot(k,.5));k.cy(ME,.66,.22,-.02,.24,.2,0,Q);k.cy(YE,.77,.22,-.02,.17,.03,0,Q);k.b(ME,.46,.24,.42,.3,.1,.42,0,-.5);k.ant(-.42,.45,-.55)});
 return {seat:[0,.28,-.42],tz:-.2,arc:60}},
Javelina:k=>{
 chassis(k,{w:.66,t:.88,tw:.38,l:1.2,h:.97,n:3,r:.34});
 for(const s of [-1,1]){k.add(CONE,WH,s*.45,.7,1.52,.08,.4,.08,.5);k.b(OL,s*.88,.9,0,.4,.05,1.8)}
 for(const y of [.35,.62])k.b(ME,.0,y,-1.52,.5,.04,.06);
 k.turret(0,.98,-.1,()=>{k.cy(BK,0,.012,0,.6,.02);
  k.cast([[0,.67,-.6,.64,.22,SH],[.08,.72,-.62,.7,.24,OL],[.46,.69,-.6,.65,.24,OL],[.58,.58,-.56,.5,.2,ED]],true);
  k.b(ED,0,.58,.12,1.12,.05,.72);k.hatch(-.24,.61,.12,.19);k.slit(.26,.64,.38,.2);plates(k,.71,.25,.05,.5);
  k.b(BK,0,.3,-.6,.86,.5,.03);
  // Rear bustle is the door, hung on the left.
  k.hinge(-.5,0,-.63,()=>k.at(.5,.3,-.13,()=>{k.b(OL,0,0,0,.98,.54,.12);k.b(DK,0,.0,-.16,.8,.36,.24);k.b(ME,.36,.02,.08,.06,.16,.05);k.ant(-.3,.18,-.14)}),[0,1.9,0]);
  k.b(OL,0,.6,-.38,1.02,.05,.4);
  k.b(DK,0,.27,.72,.52,.36,.2);k.gun(0,.27,.75,()=>{k.cy(OL,0,0,.25,.13,.4,Q);k.cy(ME,0,0,.55,.1,.5,Q);gunTip(k,.09,.88)})});
 return {seat:[0,.28,-.32],tz:-.1,arc:50}},
Badger:k=>{
 chassis(k,{w:.66,t:.88,tw:.38,l:1.1,h:.98,n:3,r:.34,nose:.15});
 for(const s of [-1,1]){k.b(OL,s*.88,.9,0,.42,.05,1.7);k.b(ME,s*.5,.45,1.4,.1,.12,.7);k.cy(ED,s*.5,.68,1.36,.05,.6,1.2);step(k,s*1.09,.6,-.5)}
 k.b(OL,0,.24,1.72,2.34,.32,.08,.3);k.b(OL,0,.53,1.7,2.34,.32,.08,-.15);k.b(OL,0,.8,1.77,2.34,.26,.08,.4);k.b(ED,0,.08,1.8,2.34,.09,.1,.3);
 for(let i=0;i<9;i++)k.b(i%2?DK:YE,(i-4)*.26,.53,1.752,.26,.2,.03,-.15);
 k.turret(0,1.0,-.15,()=>{k.cy(ME,0,.02,0,.68,.05);k.cy(BK,0,.05,0,.58,.02);seatback(k,-.35);
  // The whole gunhouse tips forward on a front hinge.
  k.hinge(0,.05,.58,()=>k.at(0,0,-.58,()=>{k.cast([[0,.62,-.62,.58,.14,SH],[.07,.68,-.66,.64,.14,OL],[.44,.66,-.62,.56,.14,OL],[.56,.58,-.54,.46,.12,ED]]);k.b(BK,0,-.005,0,1.05,.01,1.0);plates(k,.68,.25,-.05,.6);
   k.b(DK,0,.26,.66,.54,.38,.16);k.gun(0,.26,.7,()=>{k.cy(OL,0,0,.12,.21,.25,Q);k.cy(ME,0,0,.36,.17,.35,Q);k.cy(DK,0,0,.5,.2,.12,Q);k.cy(BK,0,0,.565,.14,.02,Q)},-.12);
   k.slit(.22,.6,.25,.2);k.slit(-.22,.6,.25,.2);k.ant(.44,.5,-.45);k.b(ME,0,.3,-.67,.4,.05,.05)}),[.8,0,0]);
  });
 return {seat:[0,.28,-.38],tz:-.15,arc:45}}
};

const FRESH=[
0,0,0,0,0,
['Bullfrog','Mortar. Lobs one fat shell over walls and rocks, cannot hit anything close','Rear step and open back, no lid at all',k=>{
 chassis(k,{w:.64,t:.86,tw:.38,l:1.02,h:.86,n:2,r:.34});for(const s of [-1,1]){k.add(SPH,OL,s*.42,.84,.92,.2,.24,.2);k.cy(GL,s*.42,.98,1.08,.1,.05,1.1);k.b(ME,s*1.0,.3,-1.25,.12,.5,.12,-.4);k.cy(ME,s*1.0,.05,-1.38,.17,.05)}
 k.turret(0,.87,-.1,()=>{k.cy(BK,0,.012,-.05,.52,.02);for(const s of [-1,1]){k.b(OL,s*.6,.28,.02,.07,.54,1.0);k.b(RED,s*.645,.3,-.05,.03,.24,.55)}k.b(OL,-.4,.28,.5,.36,.54,.07);k.b(OL,.4,.28,.5,.36,.54,.07);seatback(k,-.46);
  k.gun(0,.24,.42,()=>{k.b(ME,0,0,0,.44,.3,.34);k.cy(OL,0,0,.36,.24,.6,Q);k.cy(ED,0,0,.5,.255,.07,Q);k.cy(ME,0,0,.82,.21,.5,Q);k.cy(DK,0,0,1.05,.245,.12,Q);k.cy(BK,0,0,1.115,.18,.02,Q)},-.95)});
 return {seat:[0,.2,-.42],tz:-.1,arc:40}}],
0,0,0,
['Fiddler','Lopsided gun. One oversized cannon beside the driver, huge hit, slow to swing','Bubble hatch over the driver on the left',k=>{
 chassis(k,{w:.66,t:.88,tw:.36,l:1.2,h:.9,n:3,r:.34});
 k.at(-.42,.9,-.1,()=>{k.cast([[0,.4,-.5,.5,.12,SH],[.07,.43,-.52,.54,.12,OL],[.36,.38,-.46,.42,.12,ED]],true);k.cy(BK,0,.012,0,.36,.02);seatback(k,-.42);k.hinge(0,.38,-.46,()=>k.at(0,0,.4,()=>{k.b(OL,0,.02,0,.7,.05,.8);k.b(GL,0,.05,.2,.5,.03,.3)}),[-1.75,0,0])});
 k.turret(.42,.9,-.15,()=>{k.cy(ME,0,.05,0,.42,.1);k.cast([[.1,.4,-.75,.6,.14,SH],[.16,.43,-.8,.64,.14,RED],[.6,.4,-.74,.58,.14,RED],[.68,.32,-.64,.5,.12,ED]]);k.b(DK,0,.38,.66,.5,.42,.16);k.gun(0,.38,.7,()=>{k.cy(OL,0,0,.3,.17,.55,Q);k.cy(ME,0,0,.8,.125,.7,Q);gunTip(k,.13,1.15)})});
 for(let i=0;i<3;i++)k.b(ED,-.88,.93,-.5+i*.2,.26,.04,.12);
 return {seat:[-.42,.24,-.35],tz:-.15,tx:.42,arc:30}}]
];

// Two concepts from Matt's pictures. 21 takes the riveted hull, fat turret and stub barrel of an old
// light tank. 22 takes only the qualities he asked for: sleek, fast, light, small. Both shapes are our own.
const PAIR=[
['Prairie Dog','Stubby brawler. Fat snub cannon, quick reload, short reach, pops out and barks','Cupola tips back and he drops in',k=>{
 // Big drive sprocket in front, two sprung bogies, mudguards that wrap right over the tracks.
 k.track(.8,.36,[[1.0,.56,.4],[.42,.26,.24],[.0,.26,.24],[-.46,.26,.24],[-.88,.26,.24],[-1.12,.5,.32]]);
 k.cast([[.3,.58,-1.12,1.02,.08,SH],[.62,.62,-1.24,1.3,.1,OL],[.98,.62,-1.2,.92,.1,OL],[1.06,.58,-1.14,.8,.1,ED]]);
 for(const s of [-1,1]){
  // Five plates make each mudguard one round sweep.
  for(let i=0;i<7;i++){const a=-.35+i*.36,r=.56;k.b(i===2||i===3?RED:OL,s*.8,.56+r*Math.sin(a),1.0+r*Math.cos(a),.46,.05,.23,-a+Q)}
  k.b(OL,s*.8,1.02,-.12,.46,.05,1.75);k.b(ED,s*1.03,1.02,-.12,.03,.07,1.75);k.b(RED,s*.8,.9,-1.2,.46,.05,.5,-.75);
  for(const z of [.21,-.67]){k.b(ME,s*.8,.5,z,.1,.2,.5);for(let i=0;i<3;i++)k.cy(DK,s*.9,.62,z-.14+i*.14,.07,.14)}
  k.bolts(s*.625,.9,-1.0,8,.24);k.cy(ME,s*.42,.92,-1.32,.09,.42,.5);k.cy(BK,s*.42,1.12,-1.43,.07,.02,.5)}
 // One bug-eyed headlamp, a driver's hood and a bedroll.
 k.at(.34,.98,1.12,()=>{k.cy(ME,0,0,0,.17,.2,Q);k.cy(0xfff0bd,0,0,.11,.14,.03,Q)});k.at(-.24,.98,.98,()=>{k.cast([[-.16,.24,-.3,.2,.06,OL],[.16,.2,-.3,.06,.06,ED]]);k.b(GL,0,.05,.14,.26,.07,.05,-.4)});
 k.cy(CR,0,1.2,-1.02,.13,.9,0,Q);for(const x of [-.28,.28])k.cy(DK,x,1.2,-1.02,.138,.05,0,Q);
 k.turret(0,1.06,-.12,()=>{k.cy(ME,0,.02,0,.62,.06);k.cast([[.03,.6,-.62,.52,.26,SH],[.14,.7,-.74,.62,.3,OL],[.46,.7,-.74,.6,.3,OL],[.62,.54,-.58,.42,.24,ED]]);
  for(const s of [-1,1]){k.b(RED,s*.71,.3,-.06,.04,.2,.5);for(const z of [-.24,.12])k.cy(BO,s*.735,.3,z,.025,.03,0,Q);for(let i=0;i<2;i++)k.cy(DK,s*(.62+i*.02),.56-i*.0,.2-i*.17,.06,.28,.75)}
  k.cy(BK,-.12,.625,-.18,.26,.02);k.at(-.12,.62,-.18,()=>k.cy(SH,0,.05,0,.34,.1));
  k.hinge(-.12,.72,-.5,()=>k.at(0,0,.32,()=>{k.cy(OL,0,.05,0,.33,.12);k.add(SPH,ED,0,.1,0,.3,.14,.3);for(let i=0;i<5;i++){const a=(i-2)*.6;k.b(GL,.33*Math.sin(a),.05,.33*Math.cos(a),.12,.06,.03,0,a)}}),[-1.9,0,0]);
  k.b(DK,0,.3,.64,.62,.42,.2);k.ant(.42,.52,-.5,1.0,-.3);
  k.gun(0,.3,.7,()=>{k.cy(OL,0,0,.12,.27,.24,Q);k.cy(RED,0,0,.25,.285,.07,Q);k.cy(ME,0,0,.4,.22,.3,Q);k.cy(DK,0,0,.58,.27,.14,Q);k.cy(BK,0,0,.655,.19,.02,Q)})});
 return {seat:[-.12,.3,-.55]}}],
['Pronghorn','Sprinter. Low, quick and thin-skinned, hits once and is gone','Canopy slides forward and he drops in flat',k=>{
 k.track(.84,.34,[[1.3,.45,.32],[.66,.32,.3],[.0,.32,.3],[-.66,.32,.3],[-1.28,.45,.32]]);
 k.cast([[.26,.6,-1.38,1.35,.08,SH],[.44,.66,-1.5,1.86,.3,OL],[.72,.66,-1.52,.95,.2,OL],[.84,.6,-1.5,.35,.16,ED]]);
 for(const s of [-1,1]){
  // Fenders swell over the front wheels and run back into slanted skirts.
  k.at(s*.86,0,0,()=>{k.cast([[.62,.22,.72,1.72,.1,OL],[.82,.21,.62,1.5,.12,OL],[.96,.14,.6,1.2,.1,RED]]);k.cast([[.6,.21,-1.62,.72,.06,OL],[.84,.21,-1.6,.72,.06,OL],[.9,.16,-1.52,.72,.06,ED]]);
   k.b(OL,s*.2,.56,-.38,.05,.3,1.9,0,0,s*.12);k.b(RED,s*.235,.56,-.62,.03,.12,.8,0,0,s*.12);for(let i=0;i<3;i++)k.b(SH,s*.23,.56,.1+i*.2,.03,.16,.06,0,0,s*.12);
   k.b(GL,0,.76,1.63,.26,.05,.05,.3);k.cy(ME,s*-.02,.72,-1.66,.1,.16,Q);k.cy(0xff9a2e,s*-.02,.72,-1.75,.07,.02,Q)})}
 k.b(RED,0,.66,1.4,.5,.03,.55,.33);k.grille(.62,-1.53,1.0,.2,9);for(let i=0;i<4;i++)k.b(DK,0,.86,-1.38+i*.1,.8,.03,.05);
 k.turret(0,.84,-.35,()=>{k.cy(BK,0,.012,-.05,.5,.02);k.cy(ME,0,.0,0,.6,.04);k.cast([[.02,.62,-.72,.6,.3,SH],[.1,.74,-.86,.78,.42,OL],[.28,.62,-.8,.5,.34,OL],[.36,.44,-.6,.2,.2,ED]]);
  for(const s of [-1,1]){k.b(RED,s*.7,.2,-.3,.05,.1,.6,0,s*.12);k.ant(s*.4,.32,-.62,1.05,-.55)}
  k.hinge(0,.36,.22,()=>k.at(0,0,-.4,()=>{k.cast([[0,.36,-.4,.4,.12,OL],[.12,.26,-.32,.2,.1,ED]]);k.b(GL,0,.08,.31,.44,.09,.04,-1.0)}),[1.25,0,0]);
  k.b(DK,0,.2,.68,.34,.2,.22);k.gun(0,.2,.74,()=>{k.cy(OL,0,0,.24,.1,.44,Q);k.cy(ME,0,0,.8,.062,.9,Q);k.cy(RED,0,0,.5,.075,.06,Q);gunTip(k,.06,1.3)})});
 return {seat:[0,.12,-.72]}}]
];

const LIMB=PI/180;
// How each one drives and shoots. speed m/s, turn and swing rad/s, range in metres before the game's 40% bonus,
// wait seconds between shots, hit = share of a Behemoth shell, reach = blast radius, hp. A gun name picks the weapon below.
const STATS={
 Jackrabbit:{speed:9,turn:3.4,swing:2.4,range:13,wait:.9,hit:.2,reach:1.3,hp:140,loud:.4,flash:.45},
 Javelina:{speed:6,turn:2.6,swing:1.7,range:14,wait:2.6,hit:.65,reach:2.4,hp:260,loud:.7,flash:.75},
 Yellowjacket:{speed:6.8,turn:2.8,swing:2,range:13,gun:'rotary',wait:.05,hp:200,flash:.4},
 Scorpion:{speed:5.6,turn:2.4,swing:1.5,range:15,wait:3,hit:.6,reach:2.2,hp:180,over:true,loud:.6,flash:.6},
 'Horned Toad':{speed:5.6,turn:2.5,swing:1.8,range:5.4,gun:'flame',wait:.06,hp:300},
 Coyote:{speed:6.4,turn:2.2,swing:1,range:21,wait:5,hit:2.2,reach:1.6,hp:150,loud:.9,flash:.9},
 Firecracker:{speed:5.2,turn:2.2,swing:.9,range:21,gun:'rockets',wait:11,hp:160,over:true,near:8},
 Badger:{speed:4.8,turn:2.2,swing:1.2,range:10,wait:4.6,hit:1.7,reach:3.8,hp:380,loud:1,flash:.9},
 Bullfrog:{speed:5,turn:2.2,swing:1.1,range:20,gun:'mortar',wait:5,hp:240,over:true,near:7},
 Fiddler:{speed:5,turn:1.9,swing:.8,range:18,wait:6.5,hit:2,reach:3.2,hp:260,loud:1,flash:1},
 'Prairie Dog':{speed:6.2,turn:3,swing:2.1,range:11,wait:1.7,hit:.55,reach:2.6,hp:280,loud:.75,flash:.8},
 Pronghorn:{speed:8.6,turn:3.2,swing:2.2,range:15,wait:2.4,hit:.6,reach:1.8,hp:170,loud:.65,flash:.6}
};
// Fixed layouts: these guns cannot swing all the way round whoever is inside.
const FIXED={Fiddler:30},OPEN=['Bullfrog'];
const list=[];
LIGHT.forEach((k,i)=>{if(k){const [name,note,draw]=k;list.push({id:String(i+1),name,note,draw})}});
[...FRESH,...PAIR].forEach((k,i)=>{if(k){const [name,note,entry,draw]=k;list.push({id:String(i+11),name,note,draw})}});
for(const [name,entry] of [['Javelina','Rear turret door, he climbs in from behind'],['Yellowjacket','Two roof wings, he drops in between them'],['Badger','The whole gunhouse tips forward']])
 list.push({id:list.find(k=>k.name===name).id+'B',name,note:list.find(k=>k.name===name).note,entry,draw:KEEP[name],enter:true});
[...FRESH,...PAIR].forEach((k,i)=>{if(k){const [name,note,entry,draw]=k;list.push({id:i+11+'B',name,note,entry,draw,enter:true})}});
for(const k of list){
 const s=STATS[k.name],info=k.draw(kit())||{};
 Object.assign(k,s,{seat:info.seat,open:OPEN.includes(k.name)});
 const arc=k.enter?info.arc||55:FIXED[k.name];if(arc)k.arc=arc*LIMB;
 if(!k.enter)k.id+='';
}

// ---- From drawing to a tank the game can drive.
const shapes=new Map(),wheelShapes=new Map();
function bakeShape(xyz,rgb){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();return g
}
function drawn(f){const k=kit();f(k);return bakeShape(k.parts[0].xyz,k.parts[0].rgb)}
// Track links and wheels are drawn many times over, so the camera must judge them by the whole tank.
const wide=g=>{g.boundingSphere=new T.Sphere(new T.Vector3(0,.6,0),3.4);return g};
const wheelShape=()=>wheelShapes.get(0)||wheelShapes.set(0,wide(drawn(k=>{
 k.cy(BK,0,0,0,1,.8,0,Q);k.cy(OL,.4,0,0,.74,.1,0,Q);k.cy(SH,.43,0,0,.5,.12,0,Q);k.cy(ED,.46,0,0,.2,.15,0,Q);
 for(let i=0;i<5;i++){const a=i*1.257;k.cy(DK,.44,Math.sin(a)*.36,Math.cos(a)*.36,.08,.15,0,Q)}}))).get(0);
function shape(k){
 if(shapes.has(k.draw))return shapes.get(k.draw);
 const d=kit();k.draw(d);
 for(const p of d.parts){
  p.g=bakeShape(p.xyz,p.rgb);
  if(p.name==='gun'){let z=0;for(let i=0;i<p.xyz.length;i+=3){const y=p.xyz[i+1],f=p.xyz[i+2];z=Math.max(z,f*Math.cos(p.lift)-y*Math.sin(p.lift))}p.tip=z}
 }
 for(const r of d.runs)if(!r.loose){
  // The belt is the outline round the wheels, cut into equal links.
  const pts=[];for(const [z,y,q] of r.ws)for(let i=0;i<48;i++){const a=i/24*PI;pts.push([z+q*Math.cos(a),y+q*Math.sin(a)])}
  pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const half=p=>{const h=[];for(const q of p){while(h.length>1&&cr(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q)}h.pop();return h};
  r.H=[...half(pts),...half(pts.slice().reverse())];r.L=r.H.map((p,i)=>{const q=r.H[(i+1)%r.H.length];return Math.hypot(q[0]-p[0],q[1]-p[1])});
  r.tot=r.L.reduce((a,c)=>a+c);r.n=Math.round(r.tot/.12);r.step=r.tot/r.n;
  r.link=wide(drawn(k=>{k.b(DK,0,0,0,r.w,.05,r.step*1.14);k.b(ME,0,-.03,0,r.w*.96,.03,r.step*.5)}))
 }
 shapes.set(k.draw,d);return d
}
const O=new T.Object3D();
function rollTrack(track){
 const {run:r,wheels,sign}=track,d=track.distance;
 if(r)for(let i=0;i<r.n;i++){
  let s=(((i*r.step-d)%r.tot)+r.tot)%r.tot,j=0;while(s>r.L[j]&&j<r.L.length-1)s-=r.L[j++];
  const p=r.H[j],q=r.H[(j+1)%r.H.length],k=s/r.L[j];
  O.position.set(0,p[1]+(q[1]-p[1])*k,p[0]+(q[0]-p[0])*k);O.rotation.set(-Math.atan2(q[1]-p[1],q[0]-p[0]),0,0);O.scale.set(1,1,1);O.updateMatrix();track.setMatrixAt(i,O.matrix)
 }
 const n=wheels.spots.length;
 wheels.spots.forEach(([x,z,y,R,w],i)=>{
  O.position.set(sign*x,y,z);O.rotation.set(sign*d/R,sign>0?0:PI,0,'YXZ');O.scale.set(w,R-.025,R-.025);O.updateMatrix();wheels.setMatrixAt(i+(sign>0?n:0),O.matrix)
 });
 O.rotation.order='XYZ';track.instanceMatrix.needsUpdate=wheels.instanceMatrix.needsUpdate=true
}
// ---- Walking mechs, from mechs.js. They drive, aim and shoot as tanks do. mechPose turns that into steps.
const mechs=makeMechs(),MECHS=[
 ['Brahma','firstBrahma','Two stubby howitzers and horns to charge with','The hump swings up, he climbs in from behind',{speed:3.4,turn:2,swing:1.5,range:13,wait:3.2,hit:.8,reach:3,hp:640,loud:.9,flash:.9,charge:true}],
 ['Gunslinger','firstGunslinger','Giant revolvers, left then right, over most cover','The hat tips back and the chest drops, he walks up the front',{speed:4.8,turn:2.8,swing:2.3,range:16,wait:.7,hit:.3,reach:1.4,hp:300,turns:true,loud:.5,flash:.5}],
 ['Roughneck','firstRoughneck','Two drill-pipe cannons, long reach','He climbs the side and in through the cage gate',{speed:3,turn:1.8,swing:1.2,range:18,wait:2,hit:.9,reach:2.6,hp:460,turns:true,loud:.9,flash:.9,open:true}],
 ['Half-Ton','firstHalfTon','A double-barrel on each side','It squats and he takes the driver\'s door',{speed:5.2,turn:2.6,swing:2,range:7,gun:'canister',wait:.9,hp:280,turns:true,open:true}],
 ['Maverick','maverick','The Brahma redesigned. Howitzers and long horns to charge with','Two roof hatches, he climbs the rear rungs',{speed:3.4,turn:2,swing:1.5,range:13,wait:3.2,hit:.8,reach:3,hp:680,loud:.9,flash:.9,charge:true}],
 ['Gunslinger II','gunslinger','The Gunslinger redesigned. Revolver cannon','The overhead plate tips back and the chest drops',{speed:4.8,turn:2.8,swing:2.3,range:16,wait:.55,hit:.25,reach:1.4,hp:320,turns:true,loud:.5,flash:.5}],
 ['Roughneck II','roughneck','The Roughneck redesigned. Long-recoil siege cannon','The near gun lifts, he takes the side door',{speed:3,turn:1.8,swing:1.2,range:18,wait:2,hit:.9,reach:2.6,hp:520,turns:true,loud:.9,flash:.9,open:true}],
 ['Ranger','ranger','In place of the Half-Ton. Two rotary cannon','The back door drops into a ramp',{speed:5.2,turn:2.6,swing:2,range:13,gun:'rotary',wait:.04,hp:380,turns:true,flash:.4}],
 ['Mustang','mustang','Light scout, the fastest mech. Two autocannon','The side plate drops as a step, he climbs in under the roll bars',{speed:7.5,turn:3.4,swing:2.6,range:14,gun:'mg',wait:.08,hp:200,turns:true,open:true,flash:.35}],
 0, // The Lawman, cut by Matt. The 0 keeps the others' numbers.
 // Its back is fixed to its four hips, so it turns its whole body to aim.
 ['Diamondback','diamondback','Four-legged siege gun. The longest reach and the hardest hit','It kneels, the long hatch lifts, he climbs over the side',{speed:2.8,turn:1.3,swing:.8,arc:.14,range:21,wait:4.5,hit:1.3,reach:2.8,hp:560,loud:1,flash:1,tall:1.5}],
 ['Norther','norther','Anti-air, with the Ranger\'s two rotary cannon. Good against infantry until there are aircraft','The glass bubble lifts, he climbs in over the nose',{crewOnly:true,speed:4.4,turn:2.4,swing:2.2,range:15,gun:'rotary',wait:.04,swivel:.5,hp:340,turns:true,open:true,flash:.45}],
 ['Tin Star','tinstar','A parade robot from 1953 that nobody has to drive. A rotary gun in its belly, and one big homing rocket every '+rocketWait+' seconds','',{selfOnly:true,speed:4,turn:2.2,swing:2,range:14,gun:'rotary',wait:.04,hp:480,flash:.45,tall:2.6,rocket:true}]
// crewOnly leaves out the self-driven version, selfOnly the crewed one.
].flatMap((m,i)=>{if(!m)return [];const [name,mech,note,entry,stats]=m;return (stats.crewOnly?[true]:stats.selfOnly?[false]:[false,true]).map(enter=>({id:'M'+(i+1)+(enter?'B':''),name,note,mech,tag:'MECH',tall:2.2,dip:.5,...stats,...(enter?{enter,entry}:{})}))});
function buildMech(k,x,z){
 const M=mechs[k.mech](!!k.enter),root=new T.Group(),model=new T.Group(),body=new T.Group(),turret=new T.Group(),cradle=new T.Group(),{hip,waist,stance}=M.o;
 // Rounds are tested against plain boxes: one leg each side, the hips and the hull.
 const block=(w,h,d,y)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d).translate(0,y,0),MAT);m.visible=false;return m};
 root.add(model);model.add(block(stance*2,.5,.6,hip),M.root,body);body.add(block(.6,.4,.6,hip+waist),turret);turret.add(block(1.5,M.o.pair?1:1.4,1.5+(M.o.pair||0),hip+waist+(M.o.pair?.45:.8)),M.torso,cradle);scene.add(root);
 const tracks=[-1,1].map(sign=>{const t=block(.5,hip,.6,hip/2);t.position.x=sign*stance;model.add(t);return Object.assign(t,{distance:0,unit:1,roll(){}})});
 const tips=M.arms.map(A=>{const slide=new T.Group(),tip=new T.Object3D(),[x,y,z]=A.muzzles[0];slide.position.z=-.09;tip.position.set(x*A.q,y,z+.09);slide.add(tip);A.fore.add(slide);return tip});
 M.pose(0,0,0);cradle.position.y=turret.worldToLocal(tips[0].getWorldPosition(V(0,0))).y;
 const u=enlist(k,{root,model,body,tracks,turret,cradle,guns:k.turns?[tips[0]]:tips,rise:0},x,z);
 Object.assign(u,{mech:M,tips,lids:k.enter?M.hatches:[],aimHeight:hip+waist+.6,go:0,phase:0,low:0,was:{p:u.p.clone(),yaw:PI},base0:M.o.stride});
 setLids(u,k.enter?1:0);mechPose(u,1/60);return u
}
function mechPose(u,dt){
 const M=u.mech,c=u.charge,yaw=u.root.rotation.y,gone=D(u.p,u.was.p),spin=Math.abs(wrap(yaw-u.was.yaw)),far=gone>2?0:gone;
 // Driven by hand it can walk backward.
 u.back=!!u.byHand&&(u.p.x-u.was.p.x)*Math.sin(yaw)+(u.p.z-u.was.p.z)*Math.cos(yaw)<0;
 u.was.p.copy(u.p);u.was.yaw=yaw;
 if(!dt)return;
 if(M.rocket)M.rocket.visible=!(u.rocketAt>clock+1);
 // Nobody aims an empty one, so it faces front by itself for whoever climbs in or out.
 if(u.dummy){const r=u.turret.rotation;r.y=wrap(r.y);r.y-=clamp(r.y,-dt*2,dt*2);u.bearing=undefined}
 const dead=u.hp<=0,fast=far/dt,want=dead?0:fast>.15?1:spin/dt>.15?.45:0;
 u.go+=clamp(want-u.go,-dt*4,dt*5);
 // Longer strides at speed, so the legs keep up with the ground.
 M.o.stride=u.base0*(1+.5*Math.min(1,fast/4));
 u.phase=(u.phase+((u.back?-far:far)+spin*M.o.stance)/(M.o.stride*Math.max(.3,u.go)/.6)+1)%1;
 u.low+=clamp((dead?1:0)-u.low,-dt*2,dt*2);
 const a=u.ajar||0;M.crouch=Math.max(u.low,Math.min(1,a*2.2),c&&!c.run?.45:0,rock(u,dt));M.open=M.lift=clamp(a*1.7-.7,0,1);M.aim=a||dead?0:1;
 u.tips.forEach((tip,i)=>{
  const slide=tip.parent,A=M.arms[i];if(!u.guns.includes(tip))slide.position.z=Math.min(-.09,slide.position.z+dt*1.35);
  A.kick=clamp((-.09-slide.position.z)/.35,0,1);
  // A rotary spins on for a moment. A revolver turns one chamber a shot.
  if(A.spin){if(A.kick>.02)A.hot=clock+.5;if(u.kind.gun==='rotary')A.turn+=dt*18*clamp((A.hot||0)-clock,0,.5)*2;else{if(A.kick>(A.had||0)+.2)A.goal=(A.goal||0)+PI/3;A.turn+=clamp((A.goal||0)-A.turn,0,dt*9);A.had=A.kick}}
 });
 // Head down for a charge, and up again at the end of it.
 const lean=c?c.run?.3:.3*smooth(c.t/.6):u.tossed>clock?-.34*Math.sin(PI*(u.tossed-clock)/.6):0;u.lean=(u.lean||0)+clamp(lean-(u.lean||0),-dt*3,dt*3);
 M.pose(u.phase,u.go,clock+u.phase);M.torso.rotation.x+=u.lean+(u.jolt?.x||0);M.torso.rotation.z+=u.jolt?.z||0;for(const A of M.arms)if(A.yoke)swivelGun(u,A,dt);else A.fore.rotation.x+=M.aim*(u.cradle.rotation.x-u.lean);M.feed?.();
 // Dust under each foot as it comes down.
 M.legs.forEach((L,i)=>{const up=L.g[3].position.y>M.o.ankle+.04;if(!up&&L.up&&u.go>.6){const p=L.g[3].getWorldPosition(V(0,0));p.y=u.p.y+.1;billow(p,V(0,0,.3),'dust',c?1.5:.8,.7,.4)}L.up=up})
}
// The Norther's guns turn and tip one by one, so both can meet on a man right in front of the cockpit, and reach ahead of the
// hull as it comes round. They turn in less than out, because the bow is in the way.
function swivelGun(u,A,dt){
 let yaw=0,tip=u.cradle.rotation.x-u.lean;
 if(u.aimAt&&u.mech.aim){A.up.updateWorldMatrix(true,false);const p=A.up.worldToLocal(u.aimAt.clone()).sub(A.yoke.position);yaw=A.q*clamp(A.q*Math.atan2(p.x,p.z),-.78,.95);tip=clamp(-Math.atan2(p.y,Math.hypot(p.x,p.z)),-.6,.8)}
 A.yaw+=clamp(yaw-A.yaw,-dt*5,dt*5);A.tip+=clamp(tip-A.tip,-dt*5,dt*5);A.yoke.rotation.y=A.yaw;A.fore.rotation.x+=u.mech.aim*A.tip
}
// ---- A rocket, a shell or a grenade rocks a mech: it reels away from the blast, gives half a step, dips at the knees and
// holds its fire a moment. Bullets don't. The next hit within .8 s only shakes it, so nobody can pin it in place.
function jolt(u,power,source){
 if(!source||power<40||u.hp<=0)return;
 const d=u.p.clone().sub(source).setY(0);if(d.lengthSq()<.01)d.set(-Math.sin(u.root.rotation.y),0,-Math.cos(u.root.rotation.y));d.normalize();
 const size=clamp(power/150,.45,1.2),fresh=!(clock<u.jolt?.at+.8),p=u.p.clone().addScaledVector(Y,u.aimHeight+.3).addScaledVector(d,-1);
 u.jolt={at:clock,d,size,from:source.clone(),push:fresh&&!u.charge&&!u.dummy&&!net.guest?.9*size:0,spot:u.mech.torso.worldToLocal(p.clone()),smoke:0,x:0,z:0};
 if(fresh){u.pace=0;u.drift?.set(0,0,0);u.cd=Math.max(u.cd,.5*size)}
 sparks(p,Math.round(34*size),kids?0x66eeff:0xffc04a);sparks(p,12,kids?0xffffff:0x6b6250);report('metal',u.p,'',2.2*size);report('impact',u.p,'',2.4*size);
 if(!kids){illuminate(p,0xffb239,3.5,5,.14);for(let i=0;i<3;i++)billow(p,V(-d.x*(1+i),-d.z*(1+i),.6+i*.5),'soot',1.5+i*.5,.9+i*.2,.6)}
}
// The sway of the last hit, returned as how far the knees give. It smokes from there for a while, and for good once badly hurt.
function rock(u,dt){
 const j=u.jolt,hurt=u.hp<u.max*.35;if(!j)return 0;
 const t=clock-j.at,yaw=u.root.rotation.y+u.turret.rotation.y,sway=t<2?.4*j.size*Math.sin(8*t)*Math.exp(-2.6*t):0;
 j.x=sway*(j.d.x*Math.sin(yaw)+j.d.z*Math.cos(yaw));j.z=-sway*(j.d.x*Math.cos(yaw)-j.d.z*Math.sin(yaw));
 if(j.push>0&&u.hp>0){const s=Math.min(j.push,dt*2.6),x=u.p.x+j.d.x*s,z=u.p.z+j.d.z*s;j.push-=s;if(!hit(x,z,girth(u))&&outOfPlay({x,z})<-1.2){u.p.x=x;u.p.z=z}else j.push=0}
 if(!kids&&u.hp>0&&(t<2.5*j.size||hurt)&&clock>j.smoke){j.smoke=clock+(hurt?.3:.13);billow(u.mech.torso.localToWorld(j.spot.clone()),V(.2,.1,1.3),'soot',hurt?1.5:1,1.3,.45)}
 return .5*j.size*Math.sin(PI*clamp(t/.55,0,1))
}
// ---- The Tin Star's rocket. It goes straight up, tips over and follows its target down.
const rocketReach=30;
function rocketOff(u){
 const near=t=>D(t.p,u.p)<rocketReach,t=[u.forced,u.focus].find(t=>t&&(t.ground||t.hp>0)&&near(t))||foes(u.p,rocketReach,u.enemy).filter(o=>near(o)&&sightline(sight(u),sight(o),0)).sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0];
 if(!t)return false;
 const R=u.mech.rocket,start=R.getWorldPosition(V(0,0)),m=R.clone(),end=V(0,0),time=1.3+D(u.p,t.p)/26,high=7+D(u.p,t.p)*.12;scene.add(m);
 const position=k=>{if(k<.9&&(t.ground||alive(t)))end.copy(t.p).setY(t.p.y+(t.tank?.8:.3));const p=start.clone().lerp(end,k**1.7);p.y=start.y+(end.y-start.y)*k+4*high*k*(1-k);return p};
 position(0);m.position.copy(start);
 shots.push({u,m,bomb:true,shell:true,volley:{target:t,hits:new Map(),power:4,reach:4.5},origin:start,ttl:time,arc:{time,position(k){
  const p=position(k),way=position(k+.02).sub(p).normalize();m.quaternion.setFromUnitVectors(Y,way);billow(p.clone().addScaledVector(way,-.3),way.multiplyScalar(-2),'dust',.9,.8,.6);
  if(k>=1)for(let i=0;i<22;i++){const a=i*.9,cap=i>7,r=cap?1.1+.5*(i%3):.3;billow(p.clone().add(V(r*Math.sin(a),r*Math.cos(a),cap?3.4+.4*(i%2):i*.45)),V(.5*Math.sin(a),.5*Math.cos(a),1.1),'dust',cap?2.6:1.7,1.9,.75)}
  return p}}});
 u.rocketAt=clock+rocketWait;u.spring-=1.2;for(let i=0;i<8;i++)billow(start,V(Math.sin(i)*2,Math.cos(i)*2,.3),'dust',1.5,.9,.6);report('grenade',u.p,'',1.3);hearNoise(u.p,23.5,u);return true
}
// ---- The charge: it turns to the target, drops its head, and runs straight. Men are thrown, cover goes down,
// a tank stops it, and so does anything it cannot break.
const chargeWait=10,chargers=()=>chosen().filter(u=>u.kind?.charge&&!u.dummy),flung=[];
function charge(u){
 if(u.charge)return;
 if(u.chargeAt>clock)return say('Charge ready in '+Math.ceil(u.chargeAt-clock)+'s');
 const own=grip?.u===u&&!grip.locked,t=own?grip.target?.foe&&D(grip.target.foe.p,u.p)<24&&grip.target.foe:[u.forced,u.focus].find(t=>t&&!t.ground&&t.hp>0&&D(t.p,u.p)<24)||foes(u.p,22,u.enemy).sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0];
 u.chargeAt=clock+chargeWait;u.forced=null;u.charge={t:0,v:0,target:t,yaw:own?grip.yaw:u.root.rotation.y,left:16,hit:new Set()};report('gate',u.p,'',.6)
}
function chargeTick(u,dt){
 const c=u.charge;if(!c)return;
 const stop=()=>{u.charge=null;u.tossed=clock+.6;u.cd=Math.max(u.cd,.8)};
 if(u.hp<=0){u.charge=null;return}
 u.path=[];u.cd=Math.max(u.cd,.3);u.holdBearingUntil=0;c.t+=dt;
 if(!c.run){
  const t=c.target;if(t&&t.hp>0){c.yaw=Math.atan2(t.p.x-u.p.x,t.p.z-u.p.z);c.left=D(t.p,u.p)+3}
  const off=wrap(c.yaw-u.root.rotation.y);u.root.rotation.y+=clamp(off,-dt*3.2,dt*3.2);
  c.run=c.t>.7&&Math.abs(off)<.05;return
 }
 c.v=Math.min(12,c.v+dt*20);const step=Math.min(c.left,c.v*dt),x=Math.sin(c.yaw),z=Math.cos(c.yaw),q=groundV(u.p.x+x*step,u.p.z+z*step),horns=groundV(q.x+x*1.5,q.z+z*1.5);
 for(const v of foes(horns,1.7,u.enemy)){
  if(c.hit.has(v)||v.station!==u.station)continue;c.hit.add(v);
  if(v.tank){damage(v,240,u.p.clone(),true);v.spring-=1.6;report('impact',v.p,'',2.4);sparks(horns.clone().setY(horns.y+1.3),14,0xffb239);return stop()}
  damage(v,9999,u.p.clone(),true);report(kids?'splash':'splat',v.p,'',1.3);
  const side=(v.p.x-u.p.x)*z-(v.p.z-u.p.z)*x<0?-1:1;flung.push({v,t:0,x:x*7+z*side*3,z:z*7-x*side*3})
 }
 for(const b of blocks){
  if(b.destroyed||!b.crush&&!b.durability||distanceFromProp(horns,b)>1.5)continue;
  if(b.crush)b.crush.fell((b.w>b.d?z:x)<0?-1:1);else setBroken(b,true);
  c.v*=.7;report('impact',horns,'',1.8)
 }
 if(hit(q.x,q.z,tk(1.14))||outOfPlay(q)>-1.2){report('impact',horns,'',1.6);return stop()}
 u.p.copy(q);if((c.left-=step)<.01)stop()
}
function flingTick(dt){
 for(let i=flung.length-1;i>=0;i--){
  const f=flung[i],{p}=f.v,k=f.t+=dt;
  if(f.to){
   if(!alive(f.v))f.v.dodge=null;
   const a=Math.min(1,k/AIR);p.lerpVectors(f.from,f.to,.72*a+.28*smooth((k-AIR)/ROLL));
   p.y=heightAt(p.x,p.z)+Math.max(0,f.h*(1-a)+4*a*(1-a));
   if(a===1&&!f.down){f.down=true;report('impact',p,'',.8);for(const s of [-.3,.3])billow(p.clone().add(V(s,0,.1)),V(0,0,.35),'dust',1.1,.9,.5)}
   if(k>=AIR+ROLL)flung.splice(i,1);continue
  }
  const q=V(p.x+f.x*dt,p.z+f.z*dt);if(!hit(q.x,q.z,.2)&&outOfPlay(q)<0){p.x=q.x;p.z=q.z}
  p.y=heightAt(p.x,p.z)+Math.max(0,1.9*Math.sin(PI*Math.min(1,k/.75)));if(k>=.75)flung.splice(i,1)
 }
}
const moment=new T.Euler(0,0,0,'YXZ');
function setLids(u,k){
 u.ajar=k;if(u.mech)return;for(const h of u.lids){const e=smooth(k);h.g.quaternion.setFromEuler(moment.set(h.open[0]*e,h.open[1]*e,h.open[2]*e))}
}
function build(k,x,z){
 const d=shape(k),root=new T.Group(),model=new T.Group(),body=new T.Group(),guns=[],lids=[],made=new Map(),tracks=[];
 const spots=d.runs.flatMap(r=>r.ws.map(([z,y,q])=>[r.x,z,y,q,r.w])),wheels=new T.InstancedMesh(wheelShape(),MAT,2*spots.length);wheels.spots=spots;
 const show=m=>{m.castShadow=m.receiveShadow=true;return m};
 // armorHit tests the first child of the model, the body and the turret.
 root.add(model);model.add(show(wheels),body);scene.add(root);
 let turret,cradle;
 for(const p of d.parts){
  const g=p.name==='hull'?body:new T.Group();made.set(p,g);
  if(p.parent){g.applyMatrix4(p.at);made.get(p.parent).add(g)}
  const m=show(new T.Mesh(p.g,MAT));
  if(p.name==='gun'){
   // Barrels rest at -.09 and kick back from there, as on the Behemoth.
   const slide=new T.Group(),tip=new T.Object3D();slide.position.z=-.09;m.position.z=.09;
   tip.position.set(0,p.tip*Math.sin(-p.lift),p.tip*Math.cos(p.lift)+.09);tip.rotation.x=p.lift;slide.add(m,tip);g.add(slide);guns.push(tip);cradle=g
  }else g.add(m);
  if(p.name==='turret')turret=g;if(p.name==='hinge')lids.push({g,open:p.open})
 }
 // Children were added in drawing order. Keep the castings first.
 const run=d.runs.find(r=>!r.loose);
 for(const sign of [-1,1]){
  const t=show(new T.InstancedMesh(run.link,MAT,run.n));t.position.x=sign*run.x;Object.assign(t,{distance:0,unit:1,sign,run,wheels,roll:rollTrack});
  rollTrack(t);tracks.push(t);model.add(t)
 }
 const u=enlist(k,{root,model,body,tracks,turret,cradle,guns,rise:turret.position.y},x,z);
 u.lids=lids;setLids(u,k.enter?1:0);return u
}
function enlist(k,parts,x,z){
 parts.root.position.copy(groundV(x,z));parts.root.rotation.y=PI;
 const u=parts.p?parts:tankUnit(parts,false,RED);
 u.kind=k;if(k.hp)u.hp=u.max=k.hp;
 if(!k.old){scene.remove(u.circle);u.circle.geometry.dispose();u.circle.material.dispose();u.circle=ring(1.62,RED);u.circle.visible=false}
 return u
}

// ---- Every Behemoth the game has had, from the old release zips and the two switches in Settings.
const PAST={
'0.9':(team,toy)=>{
 const olive=toy?0x23abae:0x8b743f,edge=toy?0xffae31:0xc4a365,shade=toy?0x187184:0x594c31,
 metal=0x4a4944,dark=0x28282a,black=0x15191b,bolt=0xd8bf85;
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,12),pin=new T.CylinderGeometry(1,1,1,6);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.12});
 let xyz=[],rgb=[];
 function add(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));
  m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z);
  const v=new T.Vector3(),color=new T.Color(c).convertSRGBToLinear();
  for(let i=0;i<(g.index?.count??g.attributes.position.count);i++){
   v.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i).applyMatrix4(m);
   xyz.push(v.x,v.y,v.z);rgb.push(color.r,color.g,color.b)
  }
 }
 function panel(c,...points){
  const col=new T.Color(c).convertSRGBToLinear();
  for(let i=2;i<points.length;i++)for(const p of [points[0],points[i-1],points[i]]){
   xyz.push(...p);rgb.push(col.r,col.g,col.b)
  }
 }
 // Each level describes the half-width, rear, nose, and corner cuts of the casting.
 function cast(rows){
  let prev;
  for(const [y,w,b,f,k,c] of rows){
   const row=[[-w,b+k],[-w,f-k],[-w+k,f],[w-k,f],[w,f-k],[w,b+k],[w-k,b],[-w+k,b]].map(([x,z])=>[x,y,z]);
   if(!prev)panel(c,...row.slice().reverse());
   else prev.forEach((p,i)=>{const j=(i+1)%8;panel(c,p,prev[j],row[j],row[i])});
   prev=row
  }
  panel(rows.at(-1)[5],...prev)
 }
 function bake(name){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;mesh.name=name;
  xyz=[];rgb=[];return mesh
 }
 const block=(...args)=>add(cube,...args);
 const cyl=(c,x,y,z,r,h,rx=0,rz=0)=>add(r<.05?pin:round,c,x,y,z,r,h,r,rx,0,rz);
 const Q=Math.PI/2;
 cast([[.2,.99,-1.99,1.99,.18,shade],[.65,1.16,-2.22,2.35,.12,olive],[1.19,1.13,-2.14,1.49,.14,olive],[1.26,1.07,-2.06,1.4,.14,edge]]);
 block(shade,0,1.265,-1.71,1.66,.05,.6);
 for(let i=-7;i<=7;i++)block(metal,i*.104,1.3,-1.71,.061,.05,.55);
 for(const s of [-1,1]){
  const x=1.27*s;
  block(black,x,.58,0,.52,.78,3.69);
  // Continuous track shoes wrapped around the drive sprocket and idler.
  for(let i=0;i<17;i++)for(const y of [.077,1.063])block(metal,x,y,(i-8)*.213,.72,.122,.2);
  for(const end of [-1,1])for(let i=1;i<9;i++){
   const a=i*Math.PI/9;
   block(i%2?metal:0x393737,x,.57-.493*Math.cos(a),end*(1.704+.493*Math.sin(a)),.72,.123,.16,-end*a);
   block(dark,x,.57-.559*Math.cos(a),end*(1.704+.559*Math.sin(a)),.65,.036,.06,-end*a)
  }
  for(let i=-3;i<=3;i++){
   const y=Math.abs(i)===3?.56:.427,z=i*.566;
   cyl(dark,x,y,z,.311,.64,0,Q);
   cyl(shade,x+s*.32,y,z,.243,.03,0,Q);
   cyl(olive,x+s*.341,y,z,.19,.038,0,Q);
   cyl(metal,x+s*.367,y,z,.102,.056,0,Q);
   cyl(edge,x+s*.403,y,z,.052,.027,0,Q)
  }
  block(shade,x,1.135,0,.81,.116,3.76);
  for(let i=0;i<6;i++)block(i===0?team:olive,x,1.213,1.56-i*.625,.795,.085,.606);
  block(team,x,1.117,2.044,.79,.11,.51,.54);
  block(team,x,.855,2.284,.79,.112,.31,1.08);
  for(const dx of [-.304,.304])for(const [y,z] of [[1.26,1.37],[1.2,2.02],[.85,2.36]])cyl(bolt,x+dx,y,z,.029,.059,.6);
  block(shade,s*.905,1.347,.54,.405,.207,1.59);
  block(olive,s*.905,1.47,.54,.38,.05,1.55);
  block(metal,s*.614,.94,1.93,.18,.13,.36,.56);
  cyl(edge,s*.614,1.011,2.06,.067,.071,Q);
  cyl(olive,x,1.46,-1.32,.215,1.28,Q);
  for(const z of [-1.91,-1.55,-1.02,-.73])cyl(shade,x,1.46,z,.224,.06,Q);
  cyl(edge,x,1.46,-1.97,.134,.032,Q);
  for(let i=0;i<4;i++)cyl(bolt,s*1.67,1.145,i*.71-.96,.031,.034,0,Q)
 }
 const hull=bake('Behemoth hull');
 cyl(metal,0,.037,0,1.006,.18);
 cast([[.083,1,-1.18,1.04,.43,shade],[.21,1.129,-1.295,1.136,.46,olive],[.844,.995,-1.166,1,.419,olive],[.921,.926,-1.105,.949,.387,edge]]);
 block(team,0,.925,-.069,.51,.018,1.99);
 block(shade,0,.41,-1.281,1.14,.427,.266);
 for(let i=-4;i<=4;i++)block(metal,i*.108,.425,-1.421,.064,.29,.03);
 for(const s of [-1,1]){
  const x=s*.485;
  block(team,s*1.068,.529,-.114,.036,.68,.849,0,0,s*.208);
  block(team,s*.962,.888,-.114,.029,.116,.847,0,0,s*.73);
  for(const z of [-.485,.248])for(const y of [.288,.77])cyl(bolt,s*(1.183-y*.21),y,z,.031,.063,0,Q);
  block(shade,x,.514,1.018,.853,.768,.4);
  block(olive,x,.53,1.19,.789,.691,.21);
  for(const dx of [-.318,.318])for(const y of [.26,.804])cyl(bolt,x+dx,y,1.302,.033,.042,Q);
  cyl(metal,x,.53,1.31,.247,.153,Q);
  cyl(edge,x,.53,1.383,.206,.087,Q);
  cyl(shade,x,.948,.068,.228,.06);
  cyl(olive,x,1.009,.068,.196,.09);
  block(shade,x,1.065,.068,.141,.035,.051);
  block(shade,s*.953,.531,-.923,.304,.274,.471);
  for(let i=0;i<3;i++){
   const z=-.725-.181*i;
   cyl(metal,s*1.063,.734,z,.081,.39,0,-s*.643);
   cyl(edge,s*1.17,.878,z,.085,.069,0,-s*.643);
   cyl(black,s*1.194,.91,z,.059,.018,0,-s*.643)
  }
 }
 cyl(shade,0,.993,-.754,.234,.166);cyl(metal,0,1.125,-.754,.098,.165);
 cyl(dark,0,1.71,-.754,.016,1.16);
 block(metal,.563,.975,-.655,.318,.092,.263);
 block(0x8ad5dd,.563,1.008,-.52,.23,.05,.032);
 const turret=bake('Faceted turret');
 cyl(toy?0x37bfea:olive,0,0,1.454,.121,2.702,Q);
 cyl(shade,0,0,.448,.171,.466,Q);
 cyl(edge,0,0,.666,.178,.069,Q);
 cyl(metal,0,0,2.413,.132,.097,Q);
 cyl(toy?0xff892b:olive,0,0,2.695,.168,.481,Q);
 // Recessed bore and slotted brake.
 for(let i=0;i<3;i++){
  block(dark,0,.162,2.548+.117*i,.075,.017,.06);
  block(dark,0,0,2.548+.117*i,.34,.088,.061)
 }
 add(new T.RingGeometry(.109,.169,12),edge,0,0,2.939,1,1,1);
 cyl(toy?0x42faff:black,0,0,2.937,.11,.002,Q);
 const gun=bake('Recoil assembly');
 return {hull,turret,gun}
},
'0.10':(team,toy)=>{
 const olive=toy?0x23abae:0x8b743f,edge=toy?0xffae31:0xc4a365,shade=toy?0x187184:0x594c31,
 metal=0x4a4944,dark=0x28282a,black=0x15191b,bolt=0xd8bf85;
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,12),pin=new T.CylinderGeometry(1,1,1,6);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.12});
 let xyz=[],rgb=[];
 function add(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));
  m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z);
  const v=new T.Vector3(),color=new T.Color(c).convertSRGBToLinear();
  for(let i=0;i<(g.index?.count??g.attributes.position.count);i++){
   v.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i).applyMatrix4(m);
   xyz.push(v.x,v.y,v.z);rgb.push(color.r,color.g,color.b)
  }
 }
 function panel(c,...points){
  const col=new T.Color(c).convertSRGBToLinear();
  for(let i=2;i<points.length;i++)for(const p of [points[0],points[i-1],points[i]]){
   xyz.push(...p);rgb.push(col.r,col.g,col.b)
  }
 }
 // Each level describes the half-width, rear, nose, and corner cuts of the casting.
 function cast(rows){
  let prev;
  for(const [y,w,b,f,k,c] of rows){
   const row=[[-w,b+k],[-w,f-k],[-w+k,f],[w-k,f],[w,f-k],[w,b+k],[w-k,b],[-w+k,b]].map(([x,z])=>[x,y,z]);
   if(!prev)panel(c,...row.slice().reverse());
   else prev.forEach((p,i)=>{const j=(i+1)%8;panel(c,p,prev[j],row[j],row[i])});
   prev=row
  }
  panel(rows.at(-1)[5],...prev)
 }
 function bake(name){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;mesh.name=name;
  xyz=[];rgb=[];return mesh
 }
 const block=(...args)=>add(cube,...args);
 const cyl=(c,x,y,z,r,h,rx=0,rz=0)=>add(r<.05?pin:round,c,x,y,z,r,h,r,rx,0,rz);
 const Q=Math.PI/2;
 cast([[.2,.99,-1.99,1.99,.18,shade],[.65,1.16,-2.22,2.35,.12,olive],[1.19,1.13,-2.14,1.49,.14,olive],[1.26,1.07,-2.06,1.4,.14,edge]]);
 block(shade,0,1.265,-1.71,1.66,.05,.6);
 for(let i=-7;i<=7;i++)block(metal,i*.104,1.3,-1.71,.061,.05,.55);
 for(const s of [-1,1]){
  const x=1.27*s;
  block(shade,x,1.135,0,.81,.116,3.76);
  for(let i=0;i<6;i++)block(i===0?team:olive,x,1.213,1.56-i*.625,.795,.085,.606);
  block(team,x,1.117,2.044,.79,.11,.51,.54);
  block(team,x,.855,2.284,.79,.112,.31,1.08);
  for(const dx of [-.304,.304])for(const [y,z] of [[1.26,1.37],[1.2,2.02],[.85,2.36]])cyl(bolt,x+dx,y,z,.029,.059,.6);
  block(shade,s*.905,1.347,.54,.405,.207,1.59);
  block(olive,s*.905,1.47,.54,.38,.05,1.55);
  block(metal,s*.614,.94,1.93,.18,.13,.36,.56);
  cyl(edge,s*.614,1.011,2.06,.067,.071,Q);
  cyl(olive,x,1.46,-1.32,.215,1.28,Q);
  for(const z of [-1.91,-1.55,-1.02,-.73])cyl(shade,x,1.46,z,.224,.06,Q);
  cyl(edge,x,1.46,-1.97,.134,.032,Q);
  for(let i=0;i<4;i++)cyl(bolt,s*1.67,1.145,i*.71-.96,.031,.034,0,Q)
 }
 const hull=bake('Suspended hull');
 for(const s of [-1,1]){
  const x=1.27*s;
  block(black,x,.58,0,.52,.78,3.69);
  for(let i=-3;i<=3;i++){
   const y=Math.abs(i)===3?.56:.427,z=i*.566;
   cyl(dark,x,y,z,.311,.64,0,Q);
   cyl(shade,x+s*.32,y,z,.243,.03,0,Q);
   cyl(olive,x+s*.341,y,z,.19,.038,0,Q);
   cyl(metal,x+s*.367,y,z,.102,.056,0,Q);
   cyl(edge,x+s*.403,y,z,.052,.027,0,Q)
  }
 }
 const bogies=bake('Running gear');
 block(metal,0,0,0,.72,.115,.185);
 block(dark,0,-.065,0,.68,.04,.072);
 for(const side of [-1,1])block(0x8b8168,.34*side,0,0,.062,.072,.123);
 const link=bake('Track shoe');
 cyl(metal,0,.037,0,1.006,.18);
 cast([[.083,1,-1.18,1.04,.43,shade],[.21,1.129,-1.295,1.136,.46,olive],[.844,.995,-1.166,1,.419,olive],[.921,.926,-1.105,.949,.387,edge]]);
 block(team,0,.925,-.069,.51,.018,1.99);
 block(shade,0,.41,-1.281,1.14,.427,.266);
 for(let i=-4;i<=4;i++)block(metal,i*.108,.425,-1.421,.064,.29,.03);
 for(const s of [-1,1]){
  const x=s*.485;
  block(team,s*1.068,.529,-.114,.036,.68,.849,0,0,s*.208);
  block(team,s*.962,.888,-.114,.029,.116,.847,0,0,s*.73);
  for(const z of [-.485,.248])for(const y of [.288,.77])cyl(bolt,s*(1.183-y*.21),y,z,.031,.063,0,Q);
  // Taper the mantlets into a pair of closely set trunnions.
  const barrel=s*.36;
  add(new T.CylinderGeometry(.246,.353,.37,12),olive,barrel,.523,1.159,1,1,1,Q);
  cyl(shade,barrel,.523,1.116,.348,.064,Q);
  cyl(metal,barrel,.523,1.344,.245,.094,Q);
  cyl(edge,barrel,.523,1.399,.198,.045,Q);
  cyl(shade,x,.948,.068,.228,.06);
  cyl(olive,x,1.009,.068,.196,.09);
  block(shade,x,1.065,.068,.141,.035,.051);
  block(shade,s*.953,.531,-.923,.304,.274,.471);
  for(let i=0;i<3;i++){
   const z=-.725-.181*i;
   cyl(metal,s*1.063,.734,z,.081,.39,0,-s*.643);
   cyl(edge,s*1.17,.878,z,.085,.069,0,-s*.643);
   cyl(black,s*1.194,.91,z,.059,.018,0,-s*.643)
  }
 }
 cyl(shade,0,.993,-.754,.234,.166);cyl(metal,0,1.125,-.754,.098,.165);
 cyl(dark,0,1.71,-.754,.016,1.16);
 block(metal,.563,.975,-.655,.318,.092,.263);
 block(0x8ad5dd,.563,1.008,-.52,.23,.05,.032);
 const turret=bake('Faceted turret');
 cyl(toy?0x37bfea:olive,0,0,2.47,.116,4.734,Q);
 cyl(shade,0,0,.448,.171,.466,Q);
 cyl(edge,0,0,.666,.178,.069,Q);
 cyl(metal,0,0,4.445,.132,.097,Q);
 cyl(toy?0xff892b:olive,0,0,4.727,.168,.481,Q);
 // Recessed bore and slotted brake.
 for(let i=0;i<3;i++){
  block(dark,0,.162,4.58+.117*i,.075,.017,.06);
  block(dark,0,0,4.58+.117*i,.34,.088,.061)
 }
 add(new T.RingGeometry(.109,.169,12),edge,0,0,4.971,1,1,1);
 cyl(toy?0x42faff:black,0,0,4.969,.11,.002,Q);
 const gun=bake('Recoil assembly');
 return {hull,turret,gun,bogies,link}
},
'0.11':(team,toy)=>{
 const olive=toy?0x23abae:0x8b743f,edge=toy?0xffae31:0xc4a365,shade=toy?0x187184:0x594c31,
 metal=0x4a4944,dark=0x28282a,black=0x15191b,bolt=0xd8bf85;
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,12),pin=new T.CylinderGeometry(1,1,1,6);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.12});
 let xyz=[],rgb=[];
 function add(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));
  m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z);
  const v=new T.Vector3(),color=new T.Color(c).convertSRGBToLinear();
  for(let i=0;i<(g.index?.count??g.attributes.position.count);i++){
   v.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i).applyMatrix4(m);
   xyz.push(v.x,v.y,v.z);rgb.push(color.r,color.g,color.b)
  }
 }
 function panel(c,...points){
  const col=new T.Color(c).convertSRGBToLinear();
  for(let i=2;i<points.length;i++)for(const p of [points[0],points[i-1],points[i]]){
   xyz.push(...p);rgb.push(col.r,col.g,col.b)
  }
 }
 // Each level describes the half-width, rear, nose, and corner cuts of the casting.
 function cast(rows){
  let prev;
  for(const [y,w,b,f,k,c] of rows){
   const row=[[-w,b+k],[-w,f-k],[-w+k,f],[w-k,f],[w,f-k],[w,b+k],[w-k,b],[-w+k,b]].map(([x,z])=>[x,y,z]);
   if(!prev)panel(c,...row.slice().reverse());
   else prev.forEach((p,i)=>{const j=(i+1)%8;panel(c,p,prev[j],row[j],row[i])});
   prev=row
  }
  panel(rows.at(-1)[5],...prev)
 }
 function bake(name){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;mesh.name=name;
  xyz=[];rgb=[];return mesh
 }
 const block=(...args)=>add(cube,...args);
 const cyl=(c,x,y,z,r,h,rx=0,rz=0)=>add(r<.05?pin:round,c,x,y,z,r,h,r,rx,0,rz);
 const Q=Math.PI/2;
 // Low glacis, raised fighting compartment and a separate rear engine deck.
 cast([[.21,1,-2,1.99,.13,shade],[.7,1.15,-2.25,2.30,.1,olive],
       [1.09,1.16,-2.2,1.49,.1,olive],[1.16,1.12,-2.14,1.4,.09,edge]]);
 cast([[1.13,1.22,-2.01,1.38,.09,shade],[1.43,1.22,-1.99,1.34,.09,olive],
       [1.48,1.18,-1.94,1.29,.09,edge]]);
 block(olive,0,.98,1.931,2.13,.074,1.12,.44);
 block(shade,0,.728,2.43,2.14,.073,.061,.44);
 block(metal,0,1.096,-2.183,2.28,.342,.255);
 for(let i=-7;i<=7;i++)block(dark,i*.115,1.097,-2.316,.064,.212,.022);
 for(const s of [-1,1]){
  const x=1.27*s;
  // Short corner fenders leave the upper run and returning links exposed.
  block(olive,s*1.632,1.012,0,.097,.185,3.71);
  block(edge,s*1.632,1.111,0,.102,.027,3.71);
  for(let i=0;i<6;i++)cyl(bolt,s*1.683,1.012,i*.649-1.62,.024,.023,0,Q);
  for(const end of [-1,1]){
   const angle=end*.23;
   block(shade,x,1.181,1.825*end,.842,.085,.626,angle);
   block(team,x,1.239,1.825*end,.824,.077,.601,angle);
   for(const dx of [-.324,.324])for(const dz of [-.213,.213])
    cyl(bolt,x+dx,1.286-dz*angle,1.825*end+dz,.024,.029,angle)
  }
  block(team,s*.99,1.511,-1.61,.51,.07,.737);
  block(shade,s*1.235,1.278,-.12,.037,.213,2.36);
  for(let i=0;i<5;i++)block(olive,s*1.255,1.285,.814-i*.47,.048,.174,.442);
  for(const z of [-1.81,-1.36])cyl(bolt,s*1.156,1.55,z,.026,.025);
  cyl(metal,s*.916,1.259,1.351,.086,.106,Q);
  cyl(edge,s*.916,1.259,1.41,.058,.018,Q);
  for(let i=0;i<3;i++)cyl(bolt,s*.939,.821+i*.13,2.349-.274*i,.023,.044,.44)
 }
 const hull=bake('Suspended hull');
 for(const s of [-1,1]){
  const x=1.27*s;
  block(black,x,.58,0,.52,.78,3.69);
  for(let i=-3;i<=3;i++){
   const y=Math.abs(i)===3?.56:.427,z=i*.566;
   cyl(dark,x,y,z,.311,.64,0,Q);
   cyl(shade,x+s*.32,y,z,.243,.03,0,Q);
   cyl(olive,x+s*.341,y,z,.19,.038,0,Q);
   cyl(metal,x+s*.367,y,z,.102,.056,0,Q);
   cyl(edge,x+s*.403,y,z,.052,.027,0,Q)
  }
 }
 const bogies=bake('Running gear');
 block(metal,0,0,0,.72,.115,.185);
 block(dark,0,-.065,0,.68,.04,.072);
 for(const side of [-1,1])block(0x8b8168,.34*side,0,0,.062,.072,.123);
 const link=bake('Track shoe');
 // The octagon, flat bustle and black mantlet form three distinct silhouettes.
 cyl(metal,0,.041,0,.948,.143);
 block(dark,0,.35,-1.408,1.459,.528,.848);
 block(toy?edge:0x47494b,0,.627,-1.424,1.478,.057,.838);
 for(let i=-5;i<=5;i++)block(black,i*.105,.361,-1.84,.067,.268,.027);
 for(const s of [-1,1]){
  block(metal,s*.735,.336,-1.509,.037,.379,.528);
  for(const z of [-1.696,-1.32])cyl(bolt,s*.757,.466,z,.021,.021,0,Q)
 }
 cast([[.065,1.057,-1.026,1.038,.607,shade],
       [.154,1.145,-1.127,1.122,.661,olive],
       [.547,1.109,-1.086,1.099,.637,olive],
       [.699,.985,-.968,.975,.565,edge]]);
 block(dark,0,.333,1.11,1.006,.492,.247);
 block(metal,0,.591,1.112,1.018,.052,.227);
 for(const s of [-1,1]){
  block(team,s*1.139,.354,.005,.048,.42,.882,0,0,s*.089);
  for(const z of [-.369,.371])for(const y of [.212,.49])cyl(bolt,s*(1.198-y*.089),y,z,.021,.035,0,Q);
  const x=s*.293;
  cyl(shade,x,.343,1.23,.176,.086,Q);
  cyl(edge,x,.343,1.281,.151,.05,Q);
  // Rear cheek launchers follow the swept-back corners.
  block(shade,s*.853,.413,-.792,.24,.218,.477,0,-s*.64);
  for(let i=0;i<3;i++){
   const z=-.611-.147*i,dx=s*(1.057-.141*i);
   cyl(metal,dx,.595,z,.069,.328,0,-s*.763);
   cyl(olive,dx+s*.095,.696,z,.074,.048,0,-s*.763);
   cyl(black,dx+s*.113,.716,z,.052,.018,0,-s*.763)
  }
 }
 cyl(shade,-.347,.722,-.394,.272,.06);
 cyl(metal,-.347,.786,-.394,.253,.082);
 cyl(toy?olive:0x535354,-.347,.835,-.394,.207,.021);
 block(dark,-.347,.858,-.418,.134,.038,.042);
 cyl(black,.384,.689,-1.517,.093,.098);
 cyl(dark,.384,1.32,-1.517,.016,1.23);
 block(metal,.362,.749,.553,.207,.103,.144);
 block(0x9edfe9,.362,.763,.629,.184,.071,.021);
 for(const x of [-.6,0,.6])for(let i=0;i<3;i++)block(shade,x,.707,-.66+i*.049,.134,.014,.022);
 const turret=bake('Octagonal turret');
 cyl(toy?0x37bfea:metal,0,0,1.514,.089,2.95,Q);
 cyl(olive,0,0,.448,.14,.732,Q);
 cyl(edge,0,0,.811,.144,.063,Q);
 cyl(dark,0,0,.856,.095,.034,Q);
 block(toy?0xff892b:dark,0,0,2.883,.256,.221,.352);
 block(toy?edge:metal,0,.115,2.882,.225,.019,.342);
 for(let i=0;i<3;i++)block(black,0,0,2.779+.09*i,.26,.096,.047);
 add(new T.RingGeometry(.069,.103,12),shade,0,0,3.061,1,1,1);
 cyl(toy?0x42faff:black,0,0,3.061,.068,.004,Q);
 const gun=bake('Recoil assembly');
 return {hull,turret,gun,bogies,link}
},
'0.12':(team,toy)=>{
 const olive=toy?0x23abae:0x8b743f,edge=toy?0xffae31:0xc4a365,shade=toy?0x187184:0x594c31,
 metal=0x4a4944,dark=0x28282a,black=0x15191b,bolt=0xd8bf85;
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,12),pin=new T.CylinderGeometry(1,1,1,6);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.12});
 let xyz=[],rgb=[];
 function add(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));
  m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z);
  const v=new T.Vector3(),color=new T.Color(c).convertSRGBToLinear();
  for(let i=0;i<(g.index?.count??g.attributes.position.count);i++){
   v.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i).applyMatrix4(m);
   xyz.push(v.x,v.y,v.z);rgb.push(color.r,color.g,color.b)
  }
 }
 function panel(c,...points){
  const col=new T.Color(c).convertSRGBToLinear();
  for(let i=2;i<points.length;i++)for(const p of [points[0],points[i-1],points[i]]){
   xyz.push(...p);rgb.push(col.r,col.g,col.b)
  }
 }
 // Each level describes the half-width, rear, nose, and corner cuts of the casting.
 function cast(rows){
  let prev;
  for(const [y,w,b,f,k,c] of rows){
   const row=[[-w,b+k],[-w,f-k],[-w+k,f],[w-k,f],[w,f-k],[w,b+k],[w-k,b],[-w+k,b]].map(([x,z])=>[x,y,z]);
   if(!prev)panel(c,...row.slice().reverse());
   else prev.forEach((p,i)=>{const j=(i+1)%8;panel(c,p,prev[j],row[j],row[i])});
   prev=row
  }
  panel(rows.at(-1)[5],...prev)
 }
 function bake(name){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;mesh.name=name;
  xyz=[];rgb=[];return mesh
 }
 const block=(...args)=>add(cube,...args);
 const cyl=(c,x,y,z,r,h,rx=0,rz=0)=>add(r<.05?pin:round,c,x,y,z,r,h,r,rx,0,rz);
 const Q=Math.PI/2;
 // Low glacis, raised fighting compartment and a separate rear engine deck.
 cast([[.21,.84,-2,1.99,.13,shade],[.7,.856,-2.25,2.30,.1,olive],
       [1.09,.856,-2.2,1.49,.1,olive],[1.16,.854,-2.14,1.4,.09,edge]]);
 cast([[1.13,.83,-1.54,1.38,.09,shade],[1.43,1.17,-1.55,1.34,.09,olive],
       [1.48,1.14,-1.56,1.29,.09,edge]]);
 block(olive,0,.98,1.931,1.60,.074,1.12,.44);
 block(shade,0,.728,2.43,1.603,.073,.061,.44);
 block(olive,0,1.296,-1.847,1.65,.356,.637);
 block(metal,0,1.096,-2.183,1.725,.342,.255);
 for(let i=-7;i<=7;i++)block(dark,i*.115,1.097,-2.316,.064,.212,.022);
 for(const s of [-1,1]){
  const x=1.27*s;
  block(team,s*.968,1.511,-1.42,.39,.07,.484);
  block(shade,s*1.16,1.363,-.12,.037,.134,2.36);
  for(let i=0;i<5;i++)block(olive,s*1.18,1.365,.814-i*.47,.048,.109,.442);
  for(const z of [-1.59,-1.26])cyl(bolt,s*1.109,1.55,z,.026,.025);
  cyl(metal,s*.732,1.259,1.351,.086,.106,Q);
  cyl(edge,s*.732,1.259,1.41,.058,.018,Q);
  for(let i=0;i<3;i++)cyl(bolt,s*.738,.821+i*.13,2.349-.274*i,.023,.044,.44)
 }
 const hull=bake('Suspended hull');
 for(const s of [-1,1]){
  const x=1.27*s;
  // Short corner fenders leave the upper run and returning links exposed.
  block(olive,s*1.726,1.012,0,.097,.185,3.71);
  block(edge,s*1.726,1.111,0,.102,.027,3.71);
  for(let i=0;i<6;i++)cyl(bolt,s*1.778,1.012,i*.649-1.62,.024,.023,0,Q);
  for(const end of [-1,1]){
   const angle=end*.23;
   block(shade,x,1.251,1.90*end,.726,.085,.626,angle);
   block(team,x,1.331,1.90*end,.705,.077,.601,angle);
   for(const dx of [-.286,.286])for(const dz of [-.213,.213])
    cyl(bolt,x+dx,1.377-dz*angle,1.90*end+dz,.024,.029,angle)
  }
  block(black,x,.58,0,.52,.78,3.69);
  for(let i=-3;i<=3;i++){
   const y=Math.abs(i)===3?.56:.427,z=i*.566;
   cyl(dark,x,y,z,.311,.64,0,Q);
   cyl(shade,x+s*.32,y,z,.243,.03,0,Q);
   cyl(olive,x+s*.341,y,z,.19,.038,0,Q);
   cyl(metal,x+s*.367,y,z,.102,.056,0,Q);
   cyl(edge,x+s*.403,y,z,.052,.027,0,Q)
  }
 }
 const bogies=bake('Running gear');
 block(metal,0,0,0,.72,.115,.185);
 block(dark,0,-.065,0,.68,.04,.072);
 for(const side of [-1,1])block(0x8b8168,.34*side,0,0,.062,.072,.123);
 const link=bake('Track shoe');
 // The octagon, flat bustle and black mantlet form three distinct silhouettes.
 cyl(metal,0,.041,0,.948,.143);
 block(dark,0,.35,-1.408,1.459,.528,.848);
 block(toy?edge:0x47494b,0,.627,-1.424,1.478,.057,.838);
 for(let i=-5;i<=5;i++)block(black,i*.105,.361,-1.84,.067,.268,.027);
 for(const s of [-1,1]){
  block(metal,s*.735,.336,-1.509,.037,.379,.528);
  for(const z of [-1.696,-1.32])cyl(bolt,s*.757,.466,z,.021,.021,0,Q)
 }
 cast([[.065,1.057,-1.026,1.038,.607,shade],
       [.154,1.145,-1.127,1.122,.661,olive],
       [.547,1.109,-1.086,1.099,.637,olive],
       [.699,.985,-.968,.975,.565,edge]]);
 block(dark,0,.333,1.11,1.006,.492,.247);
 block(metal,0,.591,1.112,1.018,.052,.227);
 for(const s of [-1,1]){
  block(team,s*1.139,.354,.005,.048,.42,.882,0,0,s*.089);
  for(const z of [-.369,.371])for(const y of [.212,.49])cyl(bolt,s*(1.198-y*.089),y,z,.021,.035,0,Q);
  const x=s*.293;
  cyl(shade,x,.343,1.23,.176,.086,Q);
  cyl(edge,x,.343,1.281,.151,.05,Q);
  // Rear cheek launchers follow the swept-back corners.
  block(shade,s*.853,.413,-.792,.24,.218,.477,0,-s*.64);
  for(let i=0;i<3;i++){
   const z=-.611-.147*i,dx=s*(1.057-.141*i);
   cyl(metal,dx,.595,z,.069,.328,0,-s*.763);
   cyl(olive,dx+s*.095,.696,z,.074,.048,0,-s*.763);
   cyl(black,dx+s*.113,.716,z,.052,.018,0,-s*.763)
  }
 }
 cyl(shade,-.347,.722,-.394,.272,.06);
 cyl(metal,-.347,.786,-.394,.253,.082);
 cyl(toy?olive:0x535354,-.347,.835,-.394,.207,.021);
 block(dark,-.347,.858,-.418,.134,.038,.042);
 cyl(black,.384,.689,-1.517,.093,.098);
 cyl(dark,.384,1.32,-1.517,.016,1.23);
 block(metal,.362,.749,.553,.207,.103,.144);
 block(0x9edfe9,.362,.763,.629,.184,.071,.021);
 for(const x of [-.6,0,.6])for(let i=0;i<3;i++)block(shade,x,.707,-.66+i*.049,.134,.014,.022);
 const turret=bake('Octagonal turret');
 cyl(toy?0x37bfea:metal,0,0,1.514,.089,2.95,Q);
 cyl(olive,0,0,.448,.14,.732,Q);
 cyl(edge,0,0,.811,.144,.063,Q);
 cyl(dark,0,0,.856,.095,.034,Q);
 block(toy?0xff892b:dark,0,0,2.883,.256,.221,.352);
 block(toy?edge:metal,0,.115,2.882,.225,.019,.342);
 for(let i=0;i<3;i++)block(black,0,0,2.779+.09*i,.26,.096,.047);
 add(new T.RingGeometry(.069,.103,12),shade,0,0,3.061,1,1,1);
 cyl(toy?0x42faff:black,0,0,3.061,.068,.004,Q);
 const gun=bake('Recoil assembly');
 return {hull,turret,gun,bogies,link}
}
};
function pastTank(v,x,z){
 const early=v==='0.9',long=early||v==='0.10',wideHull=v==='0.11',p=PAST[v](RED,false);
 const root=new T.Group(),model=new T.Group(),body=new T.Group(),turret=new T.Group(),cradle=new T.Group(),guns=[],tracks=[];
 root.add(model);scene.add(root);model.scale.set(.76,long||wideHull?.76:.663,.76);
 const hull=p.hull.clone();
 if(early)model.add(new T.Group());else{const b=p.bogies.clone();model.add(b);for(const m of [b,hull]){m.scale.x=.68/.76;m.scale.z=.945}}
 model.add(body);body.add(hull,turret);
 for(const s of [-1,1]){
  // The very first one had its tracks cast into the hull. They never moved.
  const t=new T.InstancedMesh((p.link||p.hull).geometry,p.hull.material,early?0:50);
  if(!early)t.scale.set(.68/.76,1,.945);t.position.x=s*1.27*t.scale.x;t.distance=0;t.unit=.76*t.scale.z;t.castShadow=t.receiveShadow=true;if(early)t.roll=()=>{};
  setTrack(t);tracks.push(t);model.add(t)
 }
 const [y,back,gx,gy,gz,tip]=early?[1.39,-.17,.485,.53,1.14,2.94]:long?[1.39,-.62,.36,.523,1.14,4.972]:wideHull?[1.39,-.62,.293,.343,1.14,3.063]:[1.495,-.185,.293,.343,1.14,3.063];
 if(!early&&(long||wideHull))turret.scale.set(.82,.91,.88);
 turret.position.set(0,y,back);turret.add(p.turret.clone(),cradle);cradle.position.set(0,gy,gz+.09);
 for(const s of [-1,1]){const g=p.gun.clone(),o=new T.Object3D();g.position.set(s*gx,0,-.09);o.position.z=tip;g.add(o);cradle.add(g);guns.push(o)}
 return {root,model,body,tracks,turret,cradle,guns,rise:y}
}
function sized(big,painted,x,z){
 const keep=[tankSize,newTank];tankSize=big?tankGrowth:1;newTank=painted;
 try{return behemoth(x,z,false)}finally{[tankSize,newTank]=keep}
}
const OLD=[
 ['A','Behemoth 0.9','The very first. Long low hull, tracks that never turned',(x,z)=>pastTank('0.9',x,z)],
 ['B','Behemoth 0.10','Moving tracks and very long barrels',(x,z)=>pastTank('0.10',x,z)],
 ['C','Behemoth 0.11','Wide stepped hull and the eight-sided turret, one release only',(x,z)=>pastTank('0.11',x,z)],
 ['D','Behemoth 0.12','The one you know as the old Behemoth, up to about 0.62',(x,z)=>pastTank('0.12',x,z)],
 ['E','Detailed, small','Today\'s model at the original size',(x,z)=>sized(false,false,x,z)],
 ['F','Detailed, big','Today\'s Behemoth, as it is in the missions',(x,z)=>sized(true,false,x,z)],
 ['G','Painted, small','New Behemoth model at the original size',(x,z)=>sized(false,true,x,z)],
 ['H','Painted, big','New Behemoth model from Settings',(x,z)=>sized(true,true,x,z)]
].map(([id,name,note,make])=>({id,name,note,make,old:true}));

// ---- Weapons other than a plain cannon.
const later=[];
const wait=(s,fn)=>later.push({at:clock+s,fn});
const height=t=>t.aimHeight??(t.tank?tk(.92):1+(t.model?.position.y||0));
function round(u,t,spread,hit,ap,reach){
 const tip=u.guns[0],a=tip.getWorldPosition(V(0,0)),v=t.p.clone().addScaledVector(Y,height(t)).sub(a).normalize();
 v.applyAxisAngle(Y,(Math.random()-.5)*spread);v.y+=(Math.random()-.5)*spread*.4;v.normalize();
 const m=prop(a.x,a.z,a.y,.037,.63,.037,0xffdd66);m.castShadow=false;m.material=kids?waterMat:glow;m.geometry=tracer;m.lookAt(a.clone().add(v));
 shots.push({m,u,forced:u.forced,v:v.multiplyScalar(weapons.bullet),ttl:reach/weapons.bullet,power:[hit,ap]})
}
function lob(u,t,{high,slow,scatter,power,reach}){
 const tip=u.guns[0],start=tip.getWorldPosition(V(0,0)),a=Math.random()*2*PI,r=Math.sqrt(Math.random())*scatter,end=t.p.clone().add(V(r*Math.cos(a),r*Math.sin(a),t.tank?.8:.3));
 const time=slow+D(start,end)/40,m=shellModel();scene.add(m);if(kids)m.scale.set(.34,.34,.42);
 const position=k=>{const p=start.clone().lerp(end,k);p.y+=4*high*k*(1-k);return p};
 m.position.copy(start);m.lookAt(position(.05));
 shots.push({u,m,bomb:true,shell:true,volley:{target:t,hits:new Map(),power,reach},origin:start,ttl:time,arc:{time,position:k=>{const p=position(k);m.lookAt(position(Math.min(1.02,k+.02)));return p}}})
}
const foes=(p,r,enemy=false)=>units.filter(v=>v.enemy!==enemy&&!(v.dummy&&v.kind)&&alive(v)&&D(v.p,p)<r+(v.tank?1:0));
const kick=(u,z)=>{u.guns[0].parent.position.z=-.09-z};
const WEAPONS={
 mg(u,t){round(u,t,.075,15,1,unitRange(u)+1);if(!kids)muzzleFlash(u,u.guns[0]);report('gunner',u.p);kick(u,.05)},
 rotary(u,t){round(u,t,u.byHand?.025:.13,10,.5,unitRange(u)+1);if(!kids&&Math.random()<.6)muzzleFlash(u,u.guns[0]);report('gunner',u.p,'',.7);kick(u,.03)},
 canister(u,t){for(let i=0;i<16;i++)round(u,t,.4,17,3,unitRange(u)+1.5);if(!kids)muzzleFlash(u,u.guns[0]);report('shotgun',u.p,'',1.4);kick(u,.26);u.spring-=.8},
 rockets(u,t){
  for(let i=0;i<12;i++)wait(i*.13,()=>{if(!alive(u))return;lob(u,t,{high:5+D(u.p,t.p)*.12,slow:.55,scatter:2.7,power:.4,reach:2.3});if(!kids)muzzleFlash(u,u.guns[0]);report('grenade',u.p,'',.7);kick(u,.08)})
 },
 mortar(u,t){lob(u,t,{high:7,slow:1.1,scatter:.5,power:1.25,reach:4.2});if(!kids)muzzleFlash(u,u.guns[0]);report('tank',u.p,'',.6);kick(u,.3);u.spring-=.7},
 flame(u,t){
  const tip=u.guns[0],a=tip.getWorldPosition(V(0,0)),v=tip.getWorldDirection(V(0,0)),far=unitRange(u);
  for(let i=0;i<2;i++){const w=v.clone().multiplyScalar(14*far*(.08+.95*Math.random()));w.x+=(Math.random()-.5)*16;w.z+=(Math.random()-.5)*16;billow(a,w,'flame',.9+Math.random()*.9,.45+Math.random()*.2,.85,u.station,0,true)}
  for(const o of foes(u.p,far,u.enemy)){const w=o.p.clone().sub(a);w.y=0;if(w.normalize().dot(v)>.93&&clear(u.p,o.p,0,true))damage(o,o.tank?1:5,u.p,true)}
  sound(70+Math.random()*50,.03,.1)
 }
};
// Ready to fire at t. A cannon is left to tankPose, which gets false.
function shoot(u,t){
 const k=u.kind,gun=WEAPONS[k.gun];if(k.turns)u.guns=[u.tips[+(u.guns[0]===u.tips[0])]];if(!gun)return false;
 u.cd=k.wait;u.holdBearingUntil=clock+3;
 if(k.near&&D(u.p,t.p)<k.near){if(!(u.told>clock)){u.told=clock+4;callOut?.(u,'lane','Too close for this gun.',6)}u.cd=.3;return true}
 gun(u,t);if(u.forced===t&&!t.ground&&!['mg','rotary','flame'].includes(k.gun))u.forced=null;
 return true
}

// ---- Getting in and out.
const riders=[];
const doors=u=>(u.mech?[1,1.25,1.5].map(k=>u.mech.info.path[1].map(n=>n*k)):[[-2.1,-.3],[2.1,-.3],[0,-2.6],[-1.7,-1.7],[1.7,-1.7]]).map(([x,z])=>{const a=u.root.rotation.y;return groundV(u.p.x+x*Math.cos(a)+z*Math.sin(a),u.p.z-x*Math.sin(a)+z*Math.cos(a))}).filter(p=>!hit(p.x,p.z,.32)&&outOfPlay(p)<=0&&Math.max(Math.abs(p.x-u.p.x),Math.abs(p.z-u.p.z))>1.42);
const emptyAt=(x,y)=>{let best,near2=Infinity;for(const u of units)if(u.kind?.enter&&u.dummy&&u.hp>0&&near(u,x,y)){const [a,b]=at(u.p,u.kind.tall||.95),d=Math.hypot(x-a,y-b);if(d<near2){best=u;near2=d}}return best};
function board(e,u){
 for(const p of doors(u).sort((a,b)=>D(a,e.p)-D(b,e.p))){const path=route(e.p,p,.29);if(!path.length&&D(e.p,p)>.4)continue;takeControl(e);e.slot=null;e.watch=false;e.focus=null;e.path=path;e.boarding=u;return true}
}
function orderAt(x,y){
 const u=emptyAt(x,y);if(!u)return false;
 // A mission can need its Engineer and Commander on foot, so they pilot only when nobody else is sent.
 const spare=e=>/engineer|commander/.test(e.role||'')-/pilot/.test(e.role||''),e=chosen().filter(e=>!e.tank&&(u.mech||e.role==='engineer')).sort((a,b)=>spare(a)-spare(b)||D(a.p,u.p)-D(b.p,u.p))[0];
 if(!e)say(u.mech?u.kind.name+' needs a pilot. Select any soldier, then right-click it.':'Tank '+u.kind.id+' needs a driver. Select an Engineer, then right-click it.');
 else if(net.ask('board',e,u)||board(e,u))sound(480,.03,.09);else say('He cannot reach it.');
 return true
}
function sit(e,k,dt,upright){
 e.moving=false;e.seat={...e.seat,k,drop:.51+.6*Math.max(0,e.model.scale.y-1)};pose(e,null,false,dt);if(upright)return;
 // Legs straight out in front. These cabs are short.
 const x=X.clone().applyQuaternion(e.root.getWorldQuaternion(new T.Quaternion())),bend=(n,a)=>swivel(e.bones[n],new T.Quaternion().setFromAxisAngle(x,a*k));
 e.root.updateMatrixWorld(true);for(const s of ['L','R']){bend('shin.'+s,-1);bend('thigh.'+s,-.08)}e.model.position.y-=.3*k
}
const place=u=>{const s=u.kind.seat;u.body.updateMatrixWorld(true);return u.body.localToWorld(new T.Vector3(s[0],s[1]+.17,s[2]))};
function climbIn(e,u){
 e.boarding=null;e.path=[];units.splice(units.indexOf(e),1);e.selected=false;e.circle.visible=false;
 e.carbine.visible=!!u.mech?.info.board;
 u.driver=e;batchNext=0;riders.push({e,u,t:0,from:e.p.clone(),yaw:e.root.rotation.y,way:1})
}
// Puts a pilot straight in the seat, for a mech that rolls out crewed.
function seatPilot(e,u){u.dummy=true;climbIn(e,u);Object.assign(riders.at(-1),{t:1,quiet:true});u.root.updateMatrixWorld(true);ride(1/30)}
// Set back on his feet at p, from the seat or from a ladder.
function stand(u,e,p,yaw){
 u.driver=u.controls=null;scene.attach(e.root);const gun=e.seat?.gun;if(gun){e.carbine.position.copy(gun.p);e.carbine.quaternion.copy(gun.q)}
 // Last, so a weapon that was put away goes back in his hand as it was before.
 stowWeapon(e,0);
 e.seat=null;e.carbine.visible=e.root.visible=true;e.model.position.y=0;e.p.copy(p);e.root.rotation.set(0,yaw,0);e.path=[];e.pace=0;units.push(e);batchNext=0
}
// A mech that is destroyed throws its pilot clear, and hurts him. He flies out of the cab, hits the ground rolling,
// lies there a moment and gets up. flingTick carries him, so a man killed on the way still comes down.
const AIR=.9,ROLL=.6,LIE=2.2;
function bail(u){
 const e=u.driver,i=riders.findIndex(r=>r.u===u),cab=worldPos(e.root),yaw=u.root.rotation.y;if(i>=0)riders.splice(i,1);
 // Off to one side if there is room, then anywhere there is.
 const open=p=>!hit(p.x,p.z,.32)&&outOfPlay(p)<=0,out=(rand()<.5?1:-1)*1.9,way=[0,.5,-.5,1,-1,1.6,-1.6,2.2,3.1].map(a=>yaw+out+a*Math.sign(out));
 const to=[3.8,3].flatMap(r=>way.map(a=>groundV(u.p.x+r*Math.sin(a),u.p.z+r*Math.cos(a)))).find(p=>open(p)&&open(groundV(p.x*.7+u.p.x*.3,p.z*.7+u.p.z*.3)))||doors(u)[0]||groundV(u.p.x,u.p.z);
 const from=groundV(cab.x,cab.z),h=cab.y-from.y;stand(u,e,from,yaw);damage(e,45+Math.round(rand()*30),u.p.clone(),true);
 flung.push({v:e,t:0,from,to,h});e.p.y+=h;
 // He goes over sideways, along the way he was thrown.
 if(alive(e))e.dodge={t:0,step:tumble,yaw:Math.atan2(from.z-to.z,to.x-from.x)}
}
function tumble(e,dt){
 const d=e.dodge,t=d.t+=dt,down=t<LIE,k=smooth(t/.35),held=1-smooth((t-LIE)/.45),turn=-2*PI*(Math.min(1,t/AIR)+smooth((t-AIR)/ROLL));
 e.root.rotation.y+=wrap(d.yaw-e.root.rotation.y)*Math.min(1,dt*12);
 e.prone=down;e.hunker=down?clock+.1:0;e.moving=false;e.exposed=null;e.sheltered=false;if(down)e.kneel=e.flat=k;else if(t<LIE+.6){e.kneel=1;e.flat=1-smooth((t-LIE)/.6)}
 e.model.quaternion.identity();e.model.position.x=0;pose(e,null,false,dt);
 const mid=.17,y=e.model.position.y-mid;
 if(t<AIR+ROLL){e.model.rotation.z=turn;e.model.position.x=-y*Math.sin(turn);e.model.position.y=mid+y*Math.cos(turn)+.06*(1-Math.cos(turn))}
 e.root.updateMatrixWorld(true);stowWeapon(e,held);
 // A rifle lies along his back, whichever way up that is.
 if(!e.holster&&held){
  const tilt=e.model.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(X,1.05*e.flat)),gun=e.carbine,back=V(-.19,-.28,-.07);
  gun.position.sub(back).add(back.applyQuaternion(tilt));gun.quaternion.premultiply(tilt)
 }
 // Arms and legs fly about in the air. Then his hands are under him, to push himself up.
 const air=1-smooth((t-AIR)/.25),chest=worldPos(e.bones.chest),body=e.model.getWorldQuaternion(new T.Quaternion()),keep=b=>{if(!e.rest.has(b))e.rest.set(b,b.quaternion.clone());return b};
 for(const [i,side] of SIDES.entries()){
  const q=i?-1:1,w=Math.sin(t*13+i*2.2);
  const to=new T.Vector3(q*(.3+.2*air),-.12*(1-air)+.3*w*air,.3+.12*air*w).applyQuaternion(body).add(chest);if(!air)to.y=Math.max(to.y,e.p.y+.03);
  limb(e,side,false,to,held);
  if(air)for(const [n,a] of [['thigh.',.45*w],['shin.',.5+.35*w]])swivel(keep(e.bones[n+side]),new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(body),a*air*k))
 }
 if(t>=LIE+1){stowWeapon(e,0);e.prone=false;e.dodge=null;if(e.path.length&&!clear(e.p,e.path[0]))e.path.splice(0,1,...route(e.p,e.path[0]))}
}
function climbOut(u){
 const e=u.driver;if(!e||u.charge||riders.some(r=>r.u===u))return;
 const to=doors(u)[0];if(!to)return say('No room to climb out here.');
 u.path=[];u.focus=u.forced=null;u.pace=0;u.holdBearingUntil=0;u.dummy=true;u.selected=false;u.circle.visible=false;
 e.root.visible=true;riders.push({e,u,t:0,from:to,yaw:u.root.rotation.y,way:-1});refresh()
}
// A mech is climbed point by point. Heights that start with T are measured from its hull, which squats for him.
function climbMech(r,dt){
 if(r.u.mech.info.board)return climbByHand(r,dt);
 const {e,u}=r,M=u.mech,{info}=M,hull=(x,y,z)=>M.root.localToWorld(new T.Vector3(x,y,z)),up=M.torso.position.y;
 M.root.updateWorldMatrix(true,false);
 const way=[r.from,...info.climb.map(([x,y,z])=>hull(x,typeof y==='string'?up+parseFloat(y.slice(1)):y,z)),hull(info.seatX||0,up+info.seatY+.34,M.torso.position.z+info.seatZ)];
 r.t=Math.min(1,r.t+dt/2.6);const n=way.length-1,k=(r.way>0?r.t:1-r.t)*n,i=Math.min(n-1,Math.floor(k)),f=k-i,sits=i===n-1?smooth(f):0;
 const was=e.root.position.clone();e.root.position.lerpVectors(way[i],way[i+1],smooth(f));
 const yaw=u.root.rotation.y+info.yaw*(1-sits);e.root.rotation.y=r.yaw+wrap(yaw-r.yaw)*smooth(k);
 if(sits)sit(e,sits,dt,true);else{e.step=(e.step+was.distanceTo(e.root.position)/1.3)%1;if(e.seat)e.seat.k=0;e.moving=true;pose(e,null,true,dt)}
}
// The full climb, for a mech whose info.board lists every hold (mechs.js). Hands and feet stay on their holds while
// the body moves past them. Climbing out is the same thing backwards.
const SIDES=['L','R'],worldTurn=o=>o.getWorldQuaternion(new T.Quaternion());
// reachLeft solves any two-part limb. Legs bend forward at the knee, arms out and back at the elbow.
function limb(e,side,leg,to,w=1,stick,hold=1){
 const b=e.bones,q=side==='L'?1:-1,root={quaternion:worldTurn(e.root)},names=leg?['thigh.','shin.','foot.']:['upper_arm.','forearm.','hand.'];
 const man={root,bones:Object.fromEntries(['upper_arm.','forearm.','hand.'].map((n,i)=>[n+side,b[names[i]+side]]))},keep=b=>{if(!e.rest.has(b))e.rest.set(b,b.quaternion.clone());return b},pole=leg?V(.27*q,1):stick?V(.3*q,-.5,-.8):V(.8*q,-.55,-.45);
 // On a stick the fist closes round the grip, thumb on top.
 if(stick)poseArm(man,keep,side,to,1,pole,worldTurn(b['hand.'+side]).slerp(worldTurn(stick.grip),hold));else reachLeft(man,keep,to,w,pole,side)
}
function climbByHand(r,dt){
 const {e,u}=r,M=u.mech,B=M.info.board,yaw=u.root.rotation.y,share=([a,b],s)=>smooth(clamp((s-a)/(b-a),0,1));
 r.t=Math.min(1,r.t+dt/B.time);const s=r.way>0?r.t:1-r.t,ground=M.torso.worldToLocal(u.p.clone()).y,at=(x,y,z)=>M.torso.localToWorld(new T.Vector3(x,y??ground,z));
 let i=B.body.findIndex(k=>k[0]>=s);i=Math.max(1,i);const [a,b]=[B.body[i-1],B.body[i]],f=(s-a[0])/(b[0]-a[0]),by=j=>(a[j]??ground)+((b[j]??ground)-(a[j]??ground))*f;
 const near=share([0,B.body[1][0]],s),turn=share(B.turn,s),k=share(B.sit,s),held=share([B.body[1][0],B.body[1][0]+.06],s);
 const tall=Math.max(0,e.model.scale.y-1),was=e.root.position.clone();e.root.position.copy(r.from).lerp(at(0,by(1),by(2)+tall*k),near);
 e.root.rotation.y=r.yaw+wrap(yaw+PI-r.yaw)*near-PI*turn;
 if(!held){e.step=(e.step+was.distanceTo(e.root.position)/1.3)%1;stowWeapon(e,0);e.seat=null;e.carbine.visible=true;e.moving=true;pose(e,null,true,dt);return}
 // A tall man sits low and leans back, hat and all, to fit under the glass.
 // Put away first: sitting down moves a weapon that is still in his hand, and he would get it back held like that.
 stowWeapon(e,held);e.moving=false;e.seat={k,drop:.51+.4*tall,recline:3.2*tall};pose(e,null,false,dt);
 const keep=b=>{if(!e.rest.has(b))e.rest.set(b,b.quaternion.clone());return b},loose=held*(1-k);
 for(const [b,q] of e.neutral)keep(b).quaternion.slerp(q,loose);
 e.bones.pelvis.position.y+=(e.hipY-e.bones.pelvis.position.y)*loose;
 swivel(keep(e.spine),new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(e.root.quaternion),by(3)*loose));
 e.root.updateMatrixWorld(true);
 // A rifle rides on his back, and stays behind the seat while he drives. A pistol goes in its holster.
 stowWeapon(e,held);e.carbine.visible=k<.5||!!e.holster;
 for(const side of SIDES)for(const leg of [true,false]){
  const moves=B[(leg?'leg':'arm')+side],spot=m=>m[2]==='stick'?worldPos(M.sticks[side==='L'?0:1].grip):at(m[2],m[3],m[4]);
  const n=moves.findLastIndex(m=>s>=m[0]),m=moves[n],rest=leg?at(side==='L'?-.11:.11,ground+.1,B.body[1][2]):null,from=n>0?spot(moves[n-1]):rest;
  if(!m){if(leg)limb(e,side,true,rest,held);continue}
  const g=share(m,s),to=spot(m);
  // An arm comes off the rifle to its first hold.
  if(!from){limb(e,side,false,to,g);continue}
  to.lerpVectors(from,to,g);const swing=Math.sin(PI*g);to.add(V((m[6]??.1)*swing*Math.sin(yaw),(m[6]??.1)*swing*Math.cos(yaw),(m[5]||0)*swing));
  limb(e,side,leg,to,1,m[2]==='stick'&&M.sticks[side==='L'?0:1],g)
 }
}
// At the controls: both sticks forward to walk, one against the other to turn, and a pull on the trigger hand as it fires.
const LIMBS=['upper_arm.','forearm.','hand.','thigh.','shin.','foot.'];
function work(u,dt){
 const e=u.driver,M=u.mech;if(!M?.sticks||!e||u.dummy||u.hp<=0||!e.root.visible)return;
 const c=u.controls??={walk:0,turn:0,hold:SIDES.flatMap(s=>LIMBS.map(n=>e.bones[n+s])).concat(e.bones.head).map(b=>[b,b.quaternion.clone()]),yaw:u.root.rotation.y,aim:u.turret.rotation.y};
 const hull=wrap(u.root.rotation.y-c.yaw)/dt,ring=wrap(u.turret.rotation.y-c.aim)/dt;c.yaw=u.root.rotation.y;c.aim=u.turret.rotation.y;
 const ease=(n,to)=>c[n]+=clamp(to-c[n],-dt*5,dt*5);ease('walk',u.back?-u.go:u.go);ease('turn',clamp((hull+ring)*.6,-1,1));
 for(const [b,q] of c.hold)b.quaternion.copy(q);
 M.sticks.forEach((s,i)=>{const kick=M.arms[i].kick;s.g.rotation.set(.3*c.walk-.26*s.q*c.turn-.1*kick,0,-.24*c.turn);s.boot.rotation.set(s.g.rotation.x*.55,0,s.g.rotation.z*.55)});
 e.bones.head.rotateY(.45*c.turn);M.torso.updateWorldMatrix(true,true);
 SIDES.forEach((side,i)=>{const q=i?-1:1;limb(e,side,false,worldPos(M.sticks[i].grip),1,M.sticks[i]);
  const p=.07*clamp(c.walk*Math.sin(u.phase*2*PI)*q-c.turn*q,-1,1);limb(e,side,true,M.torso.localToWorld(new T.Vector3(q*.16,.35-p*.5,.33+p)))})
}
// He stays in his seat, and sinks with it as a mech squats, until his own climb begins.
function loose({e,u}){if(e.root.parent!==scene){scene.attach(e.root);e.root.rotation.set(0,u.root.rotation.y,0)}}
function ride(dt){
 for(let i=riders.length-1;i>=0;i--){
  const r=riders[i],{e,u}=r,seat=u.mech?null:place(u),turn=u.root.rotation.y+(u.kind.id==='20B'?0:u.turret.rotation.y);
  // Out: wait for the lid first.
  if(r.way<0&&u.ajar<.75)continue;
  if(u.mech){if(Math.abs(wrap(u.turret.rotation.y))>.08||u.ajar<.95&&r.way<0)continue;loose(r);climbMech(r,dt)}else{loose(r);
  r.t=Math.min(1,r.t+dt/1.15);const k=smooth(r.way>0?r.t:1-r.t);
  e.root.position.lerpVectors(r.from,seat,k);e.root.position.y+=.75*Math.sin(PI*k);
  e.root.rotation.y=r.yaw+wrap(turn-r.yaw)*k;sit(e,smooth((k-.55)/.45),dt)}
  if(r.t<1)continue;
  riders.splice(i,1);
  if(r.way>0){
   (u.mech?u.mech.torso:u.kind.id==='20B'?u.body:u.turret).attach(e.root);u.shut=true;u.dummy=false;batchNext=0;u.cd=.5;u.bearing=undefined;if(!r.quiet){select([u]);sound(300,.04,.12)}
  }else{
   stand(u,e,r.from,r.yaw);select([e])
  }
 }
}

// ---- Targets that come back.
const TARGETS=[];
for(const [x,z] of [[-22,-9],[-20.8,-9.8],[-19.6,-9],[-21.4,-11],[-20,-11.2]])TARGETS.push(['rifle',x,z]);
for(let i=0;i<5;i++)TARGETS.push(['rifle',-30+i*2.6,-24]);
for(const x of [-9.4,-8,-6.6])TARGETS.push(['rifle',x,-20.2]);
for(const [x,z] of [[12,-31],[13.4,-31.8],[14.8,-31]])TARGETS.push(['rifle',x,z]);
for(const [x,z,turn] of [[0,-10,0],[8,-23,1],[-3,-36,0],[24,-30,2.4]])TARGETS.push(['tank',x,z,turn]);
const targets=TARGETS.map(()=>null);
function putTarget(i){
 const [type,x,z,turn=0]=TARGETS[i];
 const v=type==='tank'?behemoth(x,z,true):recruit('rifle',x,z,true);
 v.rangeBlue=v.post=true;v.root.rotation.y=type==='tank'?turn:-.59;v.max=v.hp;v.root.visible=true;targets[i]=v
}
function clearTarget(v){
 for(let i=effects.length-1;i>=0;i--)if(effects[i].wreck===v){retireEffect(effects[i]);effects.splice(i,1)}
 scene.remove(v.root,v.circle);if(v.drop)scene.remove(v.carbine);if(units.includes(v))units.splice(units.indexOf(v),1)
}
const PROPS=[
 ...[-9.6,-5.1].map(x=>({type:'sand',x,z:-18.8,turn:0})),{type:'sand',x:-22,z:-22.2,turn:0},{type:'sand',x:-26.5,z:-22.2,turn:0},
 {type:'wall',x:11.4,z:-28.6,turn:0},{type:'wall',x:15.4,z:-28.6,turn:0},{type:'lowWall',x:19.5,z:-12,turn:0},{type:'lowWall',x:23.5,z:-12,turn:0},
 {type:'fence',x:20,z:-17,turn:0},{type:'fence',x:24,z:-17,turn:0},{type:'fence',x:28,z:-17,turn:0},{type:'sand',x:20.5,z:-7,turn:0},{type:'sand',x:26,z:-7,turn:0},
 {type:'fuel',x:-14,z:-14,turn:0},{type:'fuel',x:-13.2,z:-14.3,turn:0},{type:'drum',x:-13.6,z:-15,turn:0},{type:'crate',x:33,z:-10,turn:0},{type:'crate',x:33,z:-13,turn:1},
 {type:'sedan',x:-34,z:-13,turn:1},{type:'suv',x:-38,z:-16,turn:0},{type:'truck',x:36,z:-24,turn:1},{type:'container',x:-14,z:-34,turn:1},{type:'container',x:-22,z:-38,turn:0},
 {type:'rock',x:4,z:-44,turn:0},{type:'rock',x:7,z:-42,turn:0},{type:'rock',x:-36,z:-34,turn:0},{type:'rock',x:33,z:-40,turn:0}
];
const CREW=[[-6,46.8],[-2,46.8],[2,46.8],[6,46.8]],mechX=i=>(i-6.4)*6.4,PILOTS=MECHS.filter(k=>k.enter).map((k,i)=>[mechX(i)-2.5,26.6,k.mech!=='norther']);
const HMV=[38,20],SQUAD=['rifle','gunner','medic','scout','rifle'].map((type,i)=>({type,x:42.5,z:16.5+i*1.8,turn:2}));
function sign(k,x,z){
 const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
 g.fillStyle='#2a201a';g.fillRect(0,0,512,128);g.fillStyle=k.enter?'#8fe8c0':k.old?'#9fc4ff':'#ffb35f';g.fillRect(0,0,512,8);
 g.fillStyle='#fff0c4';g.textAlign='center';g.font='bold 62px Segoe UI';g.fillText(k.id+'  '+k.name,256,68,490);
 g.font='34px Segoe UI';g.fillStyle='#cbb994';g.fillText(k.sub||(k.mech&&k.enter?'Any soldier can pilot it':k.enter?'Needs an Engineer':k.old?'Behemoth version':'Drives itself'),256,110,490);
 const m=new T.Mesh(new T.PlaneGeometry(4.6,1.15),new T.MeshBasicMaterial({map:new T.CanvasTexture(c)}));m.material.map.encoding=T.sRGBEncoding;
 m.rotation.x=-PI/2;m.position.set(x,.03,z);m.renderOrder=1;scene.add(m)
}
// Parked tanks are solid, so paths go round them. A tank that is picked or moving is not.
function park(u,on){
 if(!!u.block===on)return;
 if(on){u.block={x:u.p.x,z:u.p.z,w:2.2,d:2.2,h:.9,kind:'parked'};for(const [k,l] of cellGrid([u.block])){if(!cells.has(k))cells.set(k,[]);cells.get(k).push(...l)}}
 else{for(const l of cells.values()){const i=l.indexOf(u.block);if(i>=0)l.splice(i,1)}u.block=null}
}
function deploy(){
 const plain=list.filter(k=>!k.enter),manned=list.filter(k=>k.enter),rows=[plain,manned,OLD];
 rows.forEach((row,j)=>row.forEach((k,i)=>{
  const x=(i-(row.length-1)/2)*5.5,z=36+j*7.2,u=k.make?enlist(k,k.make(x,z),x,z):build(k,x,z);
  if(k.enter)u.dummy=true;park(u,true);sign(k,x,z+3.1)
 }));
 for(const enter of [false,true])MECHS.filter(k=>!!k.enter===enter).forEach((k,i)=>{
  const x=mechX(i),z=enter?27:18,u=buildMech(k,x,z);if(enter)u.dummy=true;park(u,true);sign(k,x,z+2.6)
 });
 // The Norther has its own pilot.
 for(const [x,z,plain] of PILOTS)if(!plain)fieldUnit('pilot',x,z,false,PI);
 spawnHumvee(...HMV,PI);sign({id:'Humvee',name:'',enter:true,sub:'Driver, gunner and three passengers'},HMV[0],HMV[1]+3.8);
 TARGETS.forEach((_,i)=>putTarget(i));
 select([]);
 focus.set(0,0,20);goalAngle=angle=0
}
// Everything a mech or a tank needs each frame, on any map that has one.
function live(dt){
 for(let i=later.length-1;i>=0;i--)if(later[i].at<=clock)later.splice(i,1)[0].fn();
 for(const e of units){
  const u=e.boarding;if(!u)continue;
  if(!u.dummy||u.driver||u.hp<=0||e.hp<=0){e.boarding=null;continue}
  if(!e.path.length){if(D(e.p,u.p)<3.6)climbIn(e,u);else e.boarding=null;break}
 }
 ride(dt);flingTick(dt);rocketButton();
 for(const u of [...units]){
  if(!u.kind||u.crew||u.kind.own)continue; // vehicles.js looks after the Humvee, and a mission after its own.
  if(u.hp<=0&&u.driver)bail(u);
  chargeTick(u,dt);if(u.mech)mechPose(u,dt);
  park(u,!operation?.noParking&&!u.selected&&!u.path.length&&!u.charge&&u.hp>0);
  if(!u.lids?.length||!u.kind.enter)continue;
  // Open while empty, shut once he is down.
  const goal=u.dummy?1:0;if(u.ajar!==goal)setLids(u,clamp(u.ajar+Math.sign(goal-u.ajar)*dt*1.7,0,1));
  if(u.driver&&!u.dummy){u.driver.root.visible=u.kind.open||u.ajar>.12;work(u,dt)}
 }
}
let mend=0;
function tick(dt){
 live(dt);
 targets.forEach((v,i)=>{if(v.hp>0)return;v.resetAt??=clock+(v.tank?14:7);if(clock>=v.resetAt){clearTarget(v);putTarget(i)}});
 mendScenery()
}
// Shot-up scenery comes back once nobody is near it. Flattened fences stay down until a restart.
function mendScenery(){
 if(clock>mend){mend=clock+1;for(const b of scenery)if(!b.destroyed)b.gone=0;else if(!b.crush&&(b.gone||=clock+25)<clock&&!units.some(u=>D(u.p,b)<7))setBroken(b,false)}
}
// ---- Driving by hand: the Norther, and on the Test/Debug maps anything with armor and a gun. J: from over its shoulder. M: from above, as a twin-stick shooter. WASD walks, the mouse
// aims and the left button fires. The same key gives it back. The camera and the range belong to it only meanwhile.
let grip=null,freed=-1e9;
// On a mission only the Norther can be driven, and only by the mech pilot and the Commander. Big Battle keeps that rule for
// what has a driver's seat. The other Test/Debug maps let anyone try anything.
const mission=new URLSearchParams(window.location?.search).get('mission'),testing=tankTest||practice,trying=testing||mission==='bigbattle';
const knows=u=>testing||trying&&!u.driver||/^(pilot|commander)$/.test(u.driver?.role);
const drivable=u=>u.tank&&!u.enemy&&u.hp>0&&!u.dummy&&!u.actor&&!u.lost&&u.guns?.length&&(!u.kind||(!u.kind.enter||!!u.driver)&&!u.kind.fly&&!u.kind.fixed&&!(u.kind.range<1))&&(!u.station||u.station===activeDrill||u.station.started)&&(!u.crew||!u.leaving&&u.crew.some(r=>r.seat===0||!r.given));
const handy=()=>onPhone?[]:chosen().filter(u=>drivable(u)&&(trying||u.kind?.mech==='norther'));
function takeOver(mode){
 if(grip?.locked)return true;
 if(net.on){if(!handy().length)return false;say('Driving by hand is not in two-player battles yet.');return true}
 if(grip&&(grip.mode===mode||paused)){letGo();return true}
 const own=handy(),u=grip?.u||own.find(knows);if(!own.length||tutorial||paused||ended)return false;
 if(!u){say('Only a mech pilot or the Commander can do that.');return true}
 const no=operation?.noDriving?.();if(no){say(no);return true}
 return hold(u,mode)
}
// locked: the map decides who is driven and how, and the controls stay with the player (mechbattle.js).
function hold(u,mode,locked=false){
 const fresh=!grip;if(grip)unlock();
 if(fresh){
  if(grenading)cancelThrow();drag=drawn=grab=null;select([u]);viewMove=viewBack=null;turnClock=turnDuration;
  u.path=[];u.focus=u.forced=null;u.byHand=dt=>drive(u,dt);
  grip={u,held:{},was:{zoom,angle:goalAngle,rise:cameraRise,sky:scene.background}}
 }
 Object.assign(grip,{mode,locked,lean:null,fire:false,yaw:u.root.rotation.y+u.turret.rotation.y,pitch:-.08,aim:null,foe:null});
 if(mode==='shoulder'){handView=shoulder;if(scene.background?.getHex?.()===0x322b28)scene.background=new T.Color(0xf8ca8d);lock()}
 report('click');refresh();return true
}
function lock(){try{canvas.requestPointerLock?.()?.catch?.(()=>{})}catch{}}
// Back from the shoulder view to the usual camera.
function unlock(){
 if(!handView)return;
 handView=null;cam.isPerspectiveCamera=false;cam.isOrthographicCamera=true;cam.near=-60;
 const w=grip.was;zoom=w.zoom;angle=goalAngle=w.angle;cameraRise=w.rise;wheelGoal=null;scene.background=w.sky;
 if(document.pointerLockElement===canvas)document.exitPointerLock()
}
function letGo(){
 if(!grip)return;
 const {u}=grip;unlock();if(grip.mode==='shoulder')focus.copy(u.p);grip=null;u.byHand=null;u.pace=0;u.holdBearingUntil=clock+1;if(practice)focus.y=1;canvas.style.cursor='';refresh()
}
// Once a frame, before anything moves. False when nobody is driven.
function steer(){
 if(!grip)return false;
 const {u}=grip;
 if(u.hp<=0||!grip.locked&&(!drivable(u)||!u.selected)||ended||acting||operation?.cinematic){letGo();return false}
 if(operation?.noDriving?.()){letGo();say('The Mech Yard is gone, and its signal with it. The pilot takes your orders again.');return false}
 return true
}
const ahead=(yaw,pitch=0)=>new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
// From above, the view leans to where the mouse is, so the ground ahead fills the screen. He stays well inside it.
const LEAN=.6;
function follow(dt=0){
 if(!grip)return; // Lost during this very frame.
 const {u,mode,yaw}=grip;focus.copy(u.p);
 if(mode==='twin'){
  const a=angle+cameraOffset,x=pointer?clamp(pointer.x/innerWidth*2-1,-1,1)*LEAN*zoom*innerWidth/innerHeight/2:0,z=pointer?clamp(pointer.y/innerHeight*2-1,-1,1)*LEAN*zoom/2*Math.hypot(55,cameraRise)/cameraRise:0;
  focus.add((grip.lean||=new T.Vector3()).lerp(new T.Vector3(x*Math.cos(a)+z*Math.sin(a),0,z*Math.cos(a)-x*Math.sin(a)),1-Math.exp(-6*dt)))
 }
 // The view shakes with a hit.
 const j=u.jolt,t=j?clock-j.at:9;if(t<.6)focus.add(V(Math.sin(t*61),Math.cos(t*47)).multiplyScalar(.45*j.size*Math.exp(-6*t)));
 // From behind, the light and the shadows are centered on what is ahead.
 if(mode==='shoulder'){focus.addScaledVector(ahead(yaw),12);zoom=14;wheelGoal=null;angle=goalAngle=yaw+PI-cameraOffset}
}
function shoulder(){
 const {u,yaw,pitch}=grip,look=ahead(yaw,pitch),from=u.p.clone().addScaledVector(Y,(grip.eye||(u.mech?u.aimHeight:u.rise||1)+1.54)+(u.altitude||0)),to=from.clone().addScaledVector(look,u.mech?-6.4:-7.6).add(new T.Vector3(-Math.cos(yaw),0,Math.sin(yaw)).multiplyScalar(2.3)).addScaledVector(Y,.5);
 if(grip.seat){lens(grip.seat(),look,u);return}
 // Nothing solid may come between him and the camera.
 const open=p=>{const b=hit(p.x,p.z,.25),y=heightAt(p.x,p.z);return p.y>y+.3&&(!b||b.wire||b.h+y<p.y)};let k=.25;
 while(k<1&&open(from.clone().lerp(to,k+.05)))k+=.05;
 lens(new T.Vector3().lerpVectors(from,to,k),look,u)
}
function lens(eye,look,u){
 cam.position.copy(eye);const j=u.jolt,t=j?clock-j.at:9;if(t<.6)cam.position.add(new T.Vector3(Math.sin(t*61),Math.cos(t*53),Math.sin(t*47)).multiplyScalar(.28*j.size*Math.exp(-6*t)));cam.lookAt(cam.position.clone().add(look));
 const h=.3*Math.tan(.48),w=h*innerWidth/innerHeight;cam.near=.3;cam.far=420;
 cam.isOrthographicCamera=false;cam.isPerspectiveCamera=true;cam.projectionMatrix.makePerspective(-w,w,h,-h,.3,420);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld()
}
const marks=u=>units.filter(v=>v.enemy&&alive(v)&&v.root.visible&&v.station===u.station&&!operation?.unseen?.(v));
// Where the shot goes: a point, and the enemy it is on.
function sightAhead(){
 const {u,mode}=grip;let foe=null,best=300;
 if(mode==='shoulder'){
  const look=ahead(grip.yaw,grip.pitch),eye=cam.position,start=eye.clone().sub(u.p).setY(0).length()+1.5,p=new T.Vector3();
  for(let d=start;d<best;d+=.35){p.copy(eye).addScaledVector(look,d);const b=hit(p.x,p.z,0),y=heightAt(p.x,p.z);if(p.y<y||b&&!b.wire&&b.h+y>p.y)best=d}
  for(const v of marks(u)){
   const c=v.p.clone().addScaledVector(Y,v.tank?tk(.92):height(v)).sub(eye),d=c.dot(look);if(d<start||d>best)continue;
   const off=c.addScaledVector(look,-d);if(Math.hypot(off.x,off.z)<(v.tank?1.5:.5)&&Math.abs(off.y)<(v.tank?1:.95)){best=d;foe=v}
  }
  // Too close in front of him, the torso would spin round to reach it.
  p.copy(eye).addScaledVector(look,Math.max(best,start+5));return {p,foe}
 }
 // What the mouse is on comes first: an enemy, or the side of anything solid. The guns tilt up or down to it.
 if(pointer){
  const q=point(pointer.x,pointer.y).clone(),{origin,direction}=ray.ray,v=orderTargetAt(pointer.x,pointer.y),p=new T.Vector3();grip.spot=q.clone().sub(u.p).setY(0);
  // A shell would fly through the wall he is behind.
  if(v&&v.station===u.station&&(SPRAY.has(u.kind?.gun)||u.kind?.over||sightline(sight(u),sight(v),0))){grip.yaw=Math.atan2(v.p.x-u.p.x,v.p.z-u.p.z);return {p:v.p.clone().addScaledVector(Y,height(v)),foe:v}}
  for(let d=q.clone().sub(origin).dot(direction)-14;;d+=.15){
   p.copy(origin).addScaledVector(direction,d);const y=heightAt(p.x,p.z);if(p.y<=y)break;const b=hit(p.x,p.z,0);
   if(b&&b.h+y>=p.y&&D(p,u.p)>2){grip.yaw=Math.atan2(p.x-u.p.x,p.z-u.p.z);return {p}}
  }
 }
 const q=grip.spot||ahead(grip.yaw).multiplyScalar(8),far=Math.max(3.2,q.length()),dir=q.clone().normalize();grip.yaw=Math.atan2(dir.x,dir.z);
 for(const v of marks(u)){
  const to=v.p.clone().sub(u.p).setY(0),d=to.dot(dir);if(d<1||d>best||to.addScaledVector(dir,-d).length()>(v.tank?1.6:.7)||!sightline(sight(u),sight(v),0))continue;
  best=d;foe=v
 }
 const p=u.p.clone().addScaledVector(dir,foe?best:far);
 if(foe)p.lerp(foe.p,.7).setY(foe.p.y+height(foe));else p.y=heightAt(p.x,p.z)+.6;
 return {p,foe}
}
const SPRAY=new Set(['rotary','mg']);
// Keeps what is driven out of walls and on the map. It slides along what it meets.
function shift(u,v,dt){
 const free=(a,b)=>!hit(a,b,girth(u))&&outOfPlay({x:a,z:b})<-1.2;
 if(free(u.p.x+v.x*dt,u.p.z+v.z*dt)){u.p.x+=v.x*dt;u.p.z+=v.z*dt}
 else if(Math.abs(v.x)>.05&&free(u.p.x+v.x*dt,u.p.z)){u.p.x+=v.x*dt;v.z=0}
 else if(Math.abs(v.z)>.05&&free(u.p.x,u.p.z+v.z*dt)){u.p.z+=v.z*dt;v.x=0}
 else v.set(0,0,0)
}
// Tracks and wheels roll the way the hull points. From behind, W and S drive and A and D steer. From above, the hull swings
// round to where he pushes, or backs up if that is behind it. Wheels only turn while they roll.
function roll(u,dt,x,z,want){
 const k=u.kind,yaw=u.root.rotation.y,top=(k?.speed>1?k.speed:k?.steer?10:tankTopSpeed)*(u.boost||1)*(u.strain||1),wheels=!!k?.steer;let gas=0,turn=0,v=grip.v||0;
 if(grip.mode==='twin'){if(want.lengthSq()){const off=wrap(Math.atan2(want.x,want.z)-yaw),back=Math.abs(off)>2,err=back?wrap(off+PI):off;turn=clamp(err*3,-1,1);gas=(back?-.6:1)*clamp(1.5-Math.abs(err),wheels?.35:0,1)}}
 else{gas=z>0?-.6:-z;turn=wheels?-x*Math.sign(v):-x}
 // A gun that swings only part of the way needs the hull to do the rest.
 if(!turn&&k?.arc){const off=wrap(grip.yaw-yaw);if(Math.abs(off)>k.arc*.6)turn=clamp(off*3,-1,1)}
 v+=clamp(gas*top-v,-dt*(gas*v>0?4:9),dt*(gas*v<0?9:top*.55));u.hullAim=yaw+turn*1.2;
 if(wheels){u.yawSpeed=0;u.hullAim=u.root.rotation.y=yaw+turn*Math.min(k.turn,Math.abs(v)/3.9)*dt}
 const way=ahead(u.root.rotation.y),step=way.clone().multiplyScalar(v);shift(u,step,dt);grip.v=v=step.dot(way);
 u.pace=Math.abs(v);moveUnit(u,yaw,dt);u.back=v<-.05;u.pace=u.crew?v:Math.abs(v)
}
function walk(u,dt,x,z,want){
 const {mode}=grip,yaw=u.root.rotation.y,v=u.drift||=new T.Vector3();let along=1;u.hullAim=null;
 if(x||z){
  const way=Math.atan2(want.x,want.z),back=Math.abs(wrap(way-grip.yaw))>2;
  // Walking away from where he aims, the legs go backward instead of turning round.
  u.hullAim=back?way+PI:way;along=.35+.65*Math.abs(Math.cos(way-yaw));want.multiplyScalar(u.kind.speed*(u.boost||1)*(u.strain||1)*along*(back?.8:1))
 }else if(mode==='shoulder'&&Math.abs(wrap(grip.yaw-yaw))>1)u.hullAim=grip.yaw;
 // One with its back fixed to its hips turns all of itself to aim.
 if(u.kind.arc)u.hullAim=grip.yaw;
 v.add(want.sub(v).clampLength(0,dt*16*(u.boost||1)));shift(u,v,dt);
 u.pace=v.length();moveUnit(u,yaw,dt);u.pace=v.length()
}
// The right button: horns or a homing rocket, for what has them.
function special(){
 const {u,target:s}=grip;
 if(u.kind?.charge)charge(u);else if(hasRocket(u)){u.focus=s?.foe||s&&{p:s.p.clone(),ground:true,hp:1,station:u.station};fireRocket();u.focus=null}
}
function drive(u,dt){
 const {held:h,mode}=grip,x=+!!(h.d||h.arrowright)-+!!(h.a||h.arrowleft),z=+!!(h.s||h.arrowdown)-+!!(h.w||h.arrowup),want=new T.Vector3(x,0,z).normalize().applyAxisAngle(Y,mode==='twin'?angle+cameraOffset:grip.yaw+PI),was=u.p.clone();
 u.path=[];u.focus=u.forced=null;
 if(u.charge){u.drift?.set(0,0,0);grip.v=0}else(u.mech?walk:roll)(u,dt,x,z,want);
 u.moving=Math.abs(u.pace)>.1;if(u.moving)u.stillAt=clock;
 const s=grip.target=sightAhead();u.cd-=dt;u.holdBearingUntil=clock+1;
 // The barrels follow the mouse all the time and fire only while the button is down.
 if(!grip.fire&&u.cd<.02)u.cd=.02;
 tankPose(u,s.foe&&!SPRAY.has(u.kind?.gun)?s.foe:{p:s.p,aimHeight:0,ground:true,hp:1,station:u.station},dt,D(was,u.p)*(u.back?-1:1));
 u.circle.position.copy(u.p);u.circle.position.y+=.048;u.circle.visible=mode==='twin'
}
// The sight on the screen, and a dot where the guns point until they catch up with it.
function reticle(){
 if(!grip)return false;
 canvas.style.cursor='none';
 const {u,mode,target:s}=grip,[x,y]=mode==='shoulder'?[innerWidth/2,innerHeight/2]:pointer?[pointer.x,pointer.y]:s?at(s.p):[innerWidth/2,innerHeight/2],hot=s?.foe;
 ctx.save();ctx.lineCap='round';
 for(const [w,c] of [[5,'#1b120ccc'],[2,hot?'#ff5a3c':'#fff1b3']]){
  ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.arc(x,y,13,0,2*PI);
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ctx.moveTo(x+a*9,y+b*9);ctx.lineTo(x+a*20,y+b*20)}
  ctx.stroke()
 }
 ctx.fillStyle=hot?'#ff5a3c':'#fff1b3';ctx.beginPath();ctx.arc(x,y,2,0,2*PI);ctx.fill();
 // A red arc shows where a hit came from.
 const j=u.jolt,t=j?clock-j.at:9;
 if(t<1.2&&!j.quiet){const w=Math.atan2(j.from.x-u.p.x,j.from.z-u.p.z),a=(mode==='shoulder'?grip.yaw:angle+cameraOffset+PI)-w-PI/2;ctx.globalAlpha=1-t/1.2;for(const [b,c] of [[9,'#1b120ccc'],[6,'#ff4a32']]){ctx.lineWidth=b;ctx.strokeStyle=c;ctx.beginPath();ctx.arc(x,y,46,a-.5,a+.5);ctx.stroke()}ctx.globalAlpha=1}
 if(s&&Math.abs(wrap(Math.atan2(s.p.x-u.p.x,s.p.z-u.p.z)-u.root.rotation.y-u.turret.rotation.y))>.04){
  const d=D(s.p,u.p),[a,b]=at(u.p.clone().addScaledVector(ahead(u.root.rotation.y+u.turret.rotation.y),d).setY(s.p.y));ctx.strokeStyle='#fff1b3';ctx.lineWidth=2;ctx.beginPath();ctx.arc(a,b,5,0,2*PI);ctx.stroke()
 }
 ctx.restore();return true
}
const driving=()=>grip&&(grip.locked?operation.driving:(grip.u.mech?'WASD walk':grip.mode==='twin'?'WASD drive':'W and S drive, A and D steer')+'   |   Mouse aims   |   Hold the left button to fire   |   '+(grip.u.kind?.charge?'Right-click charges   |   ':hasRocket(grip.u)?'Right-click launches the rocket   |   ':'')+(grip.mode==='shoulder'?'J':'M')+' or Esc gives back command');
// These come before the game's own keys and clicks, and leave them alone when nobody is driven.
const WALK=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
window.addEventListener?.('keydown',e=>{
 if(e.key==='Escape'&&performance.now()-freed<400)return e.stopImmediatePropagation();
 if(!grip||paused)return;
 const k=e.key.toLowerCase();if(k==='j'||k==='m'||grip.mode==='twin'&&(k==='q'||k==='e')||k==='k'||/^f\d/.test(k))return;
 if(grip.locked&&k==='escape')return;
 e.stopImmediatePropagation();if(k==='escape')return letGo();
 if(grip.locked&&operation.steerKey(k,e))return;
 if(WALK.has(k)){e.preventDefault();grip.held[k]=true}else if(k===' '||k==='tab')e.preventDefault()
},true);
window.addEventListener?.('keyup',e=>{if(grip)grip.held[e.key.toLowerCase()]=false},true);
window.addEventListener?.('blur',()=>{if(grip){grip.held={};grip.fire=false}});
window.addEventListener?.('pointerdown',e=>{
 if(!grip||paused||e.target!==canvas)return;
 e.stopImmediatePropagation();if(e.button===0)grip.fire=true;else if(e.button===2)grip.locked?operation.special():special();if(grip.mode==='shoulder'&&document.pointerLockElement!==canvas)lock()
},true);
window.addEventListener?.('pointerup',e=>{if(grip&&e.button===0)grip.fire=false},true);
window.addEventListener?.('mousemove',e=>{
 if(grip?.mode!=='shoulder'||paused)return;
 grip.yaw=wrap(grip.yaw-(e.movementX||0)*.0023);grip.pitch=clamp(grip.pitch-(e.movementY||0)*.0019,-.6,.35)
},true);
// The browser lets go of the mouse on Esc. That press must not pause the game as well.
document.addEventListener?.('pointerlockchange',()=>{if(grip?.mode==='shoulder'&&document.pointerLockElement!==canvas){freed=performance.now();if(!grip.locked)letGo();else if(!paused)pause(true)}});
// Says what a right-click on an empty mech does.
function hint(x,y){
 const u=emptyAt(x,y);if(!u?.mech||!chosen().some(e=>!e.tank))return false;
 pin(u.p.clone().add(V(0,0,4.6)),(leftOrders?'Click':'Right-click')+(u.hp<u.max&&chosen().every(e=>e.role==='engineer')?' to repair the ':' to pilot the ')+u.kind.name);canvas.style.cursor='pointer';return true
}
function brief(){
 const u=chosen().find(u=>u.kind);
 if(!u)return'Click a tank or a mech to pick it, right-click to move or attack, Ctrl + right-click to shoot any spot. Open ones need a driver: select the pilot beside a mech and right-click the mech, or an Engineer for a tank. The Humvee is east of the mechs, with five soldiers to load. Targets do not shoot back and return after a few seconds.';
 if(u.crew)return 'Humvee. Right-click to drive or attack. Press Driver or Gunner to change who sits there. Four people and a gunner fit.';
 const k=u.kind,top=k.speed||tankTopSpeed;
 return k.id+'  '+k.name+'. '+k.note+'.\n'+(k.entry?k.entry+'. ':'')+'Speed '+top+' m/s, '+u.max+' HP, '+(k.mech?'torso ':'turret ')+(k.arc?'swings '+Math.round(k.arc/LIMB)+'° each way':'turns all the way round')+', reach '+Math.round(unitRange(u))+' m.'
}
function actions(button){
 const u=chosen().find(u=>u.driver&&!u.dummy);
 if(u)button('Climb out',()=>net.ask('leave',u)||climbOut(u)).title='He gets out and it waits here for a driver';
 if(handy().some(knows))for(const [mode,label,about] of [['shoulder','J  Assuming Control','Drive it yourself from over its shoulder'],['twin','M  Twin Stick','Drive it yourself from above']]){
  const b=button(label,()=>{takeOver(mode);document.activeElement?.blur?.()},grip?.mode===mode);if(b)b.title='Experimental. '+about+'. WASD moves, the mouse aims, the left button fires, with no limit on range. The same key gives it back.'
  const no=b&&operation?.noDriving?.();if(no){b.style.opacity=.45;b.title=no}
 }
 if(chosen().some(hasRocket)){const b=button('',fireRocket);if(b){b.id='rocket';rocketButton();b.title='At the target it was given, or the nearest enemy it can see within '+rocketReach+' m. It follows its target. '+rocketWait+' second cooldown.'}}
 if(chargers().length)button('Charge',()=>chargers().forEach(charge)).title='Runs head down at the target it was given, or the nearest one. Throws men, breaks cover. '+chargeWait+' second cooldown.'
}
return {hold,release:letGo,lock,rocketBox:()=>drawn(rocketBox),paint:MAT,clearTarget,sign,mendScenery,jolt,climbing:()=>riders.map(r=>r.u).filter(alive),takeOver,steer,follow,reticle,driving,get grip(){return grip},list,OLD,mechs:MECHS,charge,build,buildMech,mechPose,live,rocketOff,hint,layout:()=>({map:'blank',editing:false,tanks:true,collect:true,ticks:[tick],props:[],defaults:[],name:'Tank Test',items:[...PROPS,...CREW.map(([x,z])=>({type:'engineer',x,z,turn:2})),...SQUAD,...PILOTS.filter(p=>p[2]).map(([x,z])=>({type:'rifle',x,z,turn:2}))]}),deploy,brief,actions,orderAt,board,climbIn,seatPilot,shoot,climbOut,targets,riders}
}
