'use strict';
// ---- TEMPORARY: the Tank Test map (?mission=tanks) and every concept tank on it.
// To remove it, delete this file, its script tag in tools/mission-shell.html, its name in tools/sim.cjs,
// the menu link, and the lines marked "Tank Test" (search for tankTest and .kind). Nothing else uses it.
const tankTest=new URLSearchParams(window.location?.search).get('mission')==='tanks';
let conceptTanks;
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
const gunTip=(k,r,z,c=DK)=>{k.b(c,0,0,z,r*3.4,r*2.8,r*5);k.cy(BK,0,0,z+r*2.52,r*.8,.02,Q)};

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
['Armadillo','Moving wall. Heavy banded front, machine gun only, squad shelters behind',k=>{
 k.track(.88,.34,[[1.15,.44,.3],[.57,.32,.29],[0,.32,.29],[-.57,.32,.29],[-1.15,.42,.3]]);
 k.cast([[.3,.66,-1.35,1.35,.08,SH],[.6,.7,-1.4,1.62,.1,OL],[.8,.7,-1.38,1.1,.1,SH]]);
 for(let i=0;i<7;i++){const z=1.12-i*.37,h=.32+.36*Math.sin(Math.min(1,(i+1)/4)*Q);
  k.cast([[.72,1.06,z-.24,z+.2,.04,i%2?OL:ED],[.72+h*.55,.98,z-.24,z+.15,.04,i%2?OL:ED],[.72+h,.62,z-.24,z+.08,.04,i%2?OL:ED]]);
  for(const s of [-1,1])k.cy(BO,s*1.03,.84,z,.022,.05,0,Q)}
 k.b(RED,0,.76,1.42,1.5,.09,.32,.5);k.grille(.62,-1.42,1,.24,8);
 k.turret(0,1.38,-.2,()=>{k.cy(SH,0,.02,0,.44,.08);k.add(SPH,OL,0,.05,0,.4,.34,.4);k.b(RED,0,.31,-.06,.14,.12,.4);k.b(DK,0,.18,.36,.22,.18,.16);
  k.gun(0,.18,.4,()=>{k.cy(ME,0,0,.3,.05,.45,Q);for(let i=0;i<4;i++)k.cy(DK,0,0,.16+i*.09,.062,.03,Q);k.cy(DK,0,0,.6,.03,.25,Q)})});
}],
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
  k.gun(0,.52,0,()=>{k.b(OL,0,0,0,.92,.58,1.15);k.b(RED,0,0,-.2,.95,.61,.16);k.b(ED,0,0,.56,.97,.63,.06);k.b(DK,0,0,.585,.88,.54,.03);
   for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=(i-1.5)*.21,y=(j-1)*.17;k.cy(ME,x,y,.6,.078,.05,Q);k.cy(BK,x,y,.61,.064,.05,Q);k.add(CONE,i+j===4?BK:RED,x,y,.63,.05,.14,.05,Q,0,0)}},-.42)});
}],
['Mule','Battle taxi. Half-track: carries four and restocks grenades, light gun up front',k=>{
 k.track(.76,.32,[[.1,.38,.28],[-.35,.3,.27],[-.8,.3,.27],[-1.28,.4,.28]]);
 k.wheel(.76,.36,1.15,.36,.26);
 k.cast([[.32,.52,-1.5,1.5,.06,SH],[.6,.56,-1.6,1.6,.08,OL],[.7,.56,-1.6,1.55,.08,SH]]);
 k.cast([[.7,.5,.75,1.58,.08,OL],[.98,.44,.75,1.5,.1,ED]]);k.b(ME,0,.72,1.6,.7,.26,.04);for(let i=0;i<6;i++)k.b(BK,(i-2.5)*.11,.72,1.62,.05,.2,.03);
 k.fender(.76,.8,1.15,.34,.85,RED,.05);k.cast([[.7,.82,.05,.82,.06,OL],[1.2,.74,.08,.7,.08,ED]]);k.slit(-.3,1.06,.77,.3);k.slit(.3,1.06,.77,.3);
 k.b(DK,0,.73,-.8,1.5,.05,1.6);
 for(const s of [-1,1]){k.b(OL,s*.86,.98,-.8,.06,.5,1.62);k.b(ED,s*.86,1.24,-.8,.09,.04,1.62);k.b(CR,s*.66,.92,-.8,.3,.06,1.4);k.b(RED,s*.9,1.0,-.8,.03,.24,.5);k.bolts(s*.9,1.16,-1.45,6,.26)}
 k.b(OL,0,.92,-1.62,1.7,.36,.05);k.b(CR,0,.88,-.35,.5,.28,.4);k.b(ED,0,.88,-.35,.52,.05,.42);
 k.turret(0,1.22,.38,()=>{k.cy(SH,0,.02,0,.38,.06);k.cast([[.03,.34,-.32,.32,.14,OL],[.27,.26,-.26,.24,.12,ED]]);k.b(DK,0,.14,.32,.2,.16,.12);k.gun(0,.14,.35,()=>{k.cy(ME,0,0,.3,.035,.6,Q);k.cy(DK,0,0,.58,.05,.12,Q)})});
}],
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
['Mudbug','Claw brawler. Two armored claws shield the front and drag wrecks into cover','Driver drops in through a rear roof hatch',k=>{
 chassis(k,{w:.6,t:.8,tw:.34,l:1.05,h:.9,n:2});
 for(const s of [-1,1])k.at(s*.86,.62,1.02,()=>{k.b(ME,0,0,.12,.2,.2,.5);k.cy(ED,0,0,.4,.16,.3);
  k.at(0,0,.42,()=>{k.cast([[-.26,.24,0,.62,.1,SH],[.2,.27,-.04,.7,.12,RED],[.3,.2,.02,.6,.1,RED]]);k.at(-s*.12,0,.62,()=>{k.b(OL,0,0,.16,.14,.34,.42);k.add(CONE,ED,0,0,.44,.11,.24,.16,Q)},0,s*.1);k.at(s*.16,0,.6,()=>{k.b(OL,0,0,.12,.12,.3,.36);k.add(CONE,ED,0,0,.36,.1,.24,.14,Q)},0,-s*.12)},0,-s*.35)});
 k.turret(0,.91,-.2,()=>{tub(k,.56,-.6,.5,.48);seatback(k,-.4);k.hinge(0,.5,-.56,()=>k.at(0,0,.36,()=>lid(k,.76,.7)),[-1.9,0,0]);k.b(OL,0,.47,.34,.8,.06,.24,.2);k.b(DK,0,.22,.54,.3,.26,.16);k.gun(0,.22,.56,()=>{k.cy(ME,0,0,.35,.055,.7,Q);gunTip(k,.045,.7)});
  for(const s of [-1,1])k.ant(s*.3,.46,.36,1.1,.5)});
 return {seat:[0,.28,-.42],tz:-.2,arc:50}}],
['Roadrunner','Open racer. Quickest of the lot, heavy machine gun, driver exposed to snipers','Driver vaults the side, fastest in and out',k=>{
 k.track(.66,.26,[[1.05,.36,.24],[.4,.29,.25],[-.3,.31,.27],[-1.0,.47,.36]]);
 k.cast([[.26,.46,-1.2,1.15,.06,SH],[.44,.5,-1.25,1.55,.1,OL],[.66,.5,-1.22,.75,.1,OL],[.7,.47,-1.2,.7,.1,ED]]);k.fender(.66,.66,1.06,.3,.42,RED,.2);k.fender(.66,.9,-1.0,.32,.5,RED,-.12);
 k.cy(BK,0,.71,-.35,.42,.02);k.turret(0,.7,-.35,()=>{k.cast([[0,.44,-.5,.44,.14,OL],[.26,.42,-.52,.36,.12,ED]],true);k.b(GL,0,.42,.4,.62,.26,.03,-.45);k.b(ME,0,.3,.42,.7,.04,.05);seatback(k,-.42);
  k.b(DK,0,.12,.52,.22,.2,.2);k.gun(0,.14,.6,()=>{k.cy(DK,0,0,.2,.06,.4,Q);k.cy(ME,0,0,.55,.035,.5,Q);for(let i=0;i<4;i++)k.cy(BK,0,0,.1+i*.09,.07,.03,Q)})});
 for(const s of [-1,1]){k.b(ME,s*.36,1.12,-1.16,.05,.7,.05,-.25);k.cy(ME,s*.42,.78,-1.05,.06,.5,Q);k.cy(BK,s*.42,.78,-1.31,.045,.02,Q)}k.b(RED,0,1.46,-1.25,1.15,.05,.34,-.2);
 return {seat:[0,.12,-.45],tz:-.35,arc:50}}],
['Snapper','Living bunker. Drops onto its belly and the shell skirts guard the tracks, but it cannot move','Whole shell tips back so the driver steps in',k=>{
 k.track(.84,.34,[[.95,.4,.3],[.3,.3,.28],[-.35,.3,.28],[-.98,.4,.3]]);k.cast([[.22,.62,-1.2,1.2,.1,SH],[.6,.66,-1.28,1.35,.14,OL],[.74,.66,-1.24,1.0,.14,OL]]);
 for(const s of [-1,1])k.b(CR,s*.32,.8,.5,.3,.06,.4);k.cy(BK,0,.75,-.1,.5,.02);k.at(0,.72,-.15,()=>seatback(k,-.42));
 k.turret(0,.74,0,()=>{k.b(BK,0,.01,-.1,.9,.02,.9);k.hinge(0,0,-1.2,()=>k.at(0,0,1.2,()=>{k.cast([[-.3,1.1,-1.25,1.1,.4,SH],[.06,1.13,-1.28,1.14,.42,RED],[.12,1.08,-1.22,1.1,.42,OL],[.5,.8,-.9,.76,.34,OL],[.72,.42,-.5,.38,.18,ED]],true);
  for(const s of [-1,1])for(const z of [-.62,0,.55])k.add(CONE,ED,s*.72,.6,z,.12,.26,.16,0,0,-s*.7);k.b(OL,0,.72,-.05,.7,.05,.8);
  k.b(DK,0,.24,1.04,.62,.3,.16);k.gun(0,.24,1.06,()=>{k.cy(OL,0,0,.18,.12,.35,Q);k.cy(ME,0,0,.4,.09,.4,Q);k.cy(DK,0,0,.6,.12,.12,Q);k.cy(BK,0,0,.665,.08,.02,Q)})}),[-.62,0,0])});
 return {seat:[0,.2,-.45],tz:0,arc:35}}],
['Longhorn','Shotgun charger. Horned ram bowls over fences, wide canister blast up close','Side door, step up on the track guard',k=>{
 chassis(k,{w:.62,t:.84,tw:.36,l:1.12,h:.96,n:3,r:.35});
 k.b(ME,0,.55,1.52,1.0,.34,.16);k.b(RED,0,.55,1.61,.5,.2,.03);for(const s of [-1,1]){k.at(s*.42,.62,1.52,()=>{k.cy(ED,s*.14,0,0,.12,.3,0,Q);k.cy(WH,s*.4,.05,.05,.09,.36,0,s*-1.2);k.add(CONE,WH,s*.64,.24,.16,.08,.5,.08,.45,0,-s*.45)})}step(k,-1.05,.6,-.1);
 k.turret(0,.97,-.15,()=>{k.cast([[0,.6,-.62,.6,.14,SH],[.08,.66,-.66,.64,.14,OL],[.42,.64,-.62,.56,.14,OL],[.62,.5,-.5,.36,.12,ED]],true);k.b(OL,.16,.61,-.06,.7,.05,.86);k.b(BK,-.655,.27,-.1,.03,.42,.62);seatback(k,-.42);
  k.hinge(-.67,.28,.22,()=>k.at(0,0,-.32,()=>{k.b(OL,0,0,0,.05,.44,.62);k.b(RED,-.03,0,0,.02,.24,.4)}),[0,1.75,0]);k.b(RED,.66,.25,-.05,.04,.22,.6);
  k.b(DK,0,.26,.66,.72,.34,.16);k.gun(0,.26,.7,()=>{for(const s of [-.13,.13]){k.cy(ME,s,0,.3,.115,.6,Q);k.cy(DK,s,0,.58,.14,.1,Q);k.cy(BK,s,0,.635,.1,.02,Q)}})});
 return {seat:[0,.28,-.42],tz:-.15,arc:55}}],
['Mud Dauber','Wall builder. Drops ready-made sandbag walls behind it, small gun for self-defense','Driver climbs in over the front, away from the bags',k=>{
 chassis(k,{w:.62,t:.84,tw:.36,l:1.18,h:.86,n:3});
 for(const s of [-1,1])k.b(OL,s*.62,1.12,-.85,.06,.52,1.05);k.b(ME,0,.9,-.9,1.2,.05,1.2,.0);
 const bag=(x,y,z,q)=>k.add(SPH,q?0xb79b63:0xa58a55,x,y,z,.24,.13,.15);for(let j=0;j<3;j++)for(let i=0;i<3;i++)for(let z=0;z<3;z++)bag(-.4+i*.4,.93+j*.14,-.55-z*.3,(i+j+z)%2);
 k.b(ME,0,.6,-1.62,1.2,.05,.75,-.75);for(let j=0;j<3;j++)for(let i=0;i<4-j%2;i++)bag(-.66+j%2*.22+i*.44,.05+j*.16,-2.18,(i+j)%2);
 k.turret(0,.87,.2,()=>{k.cast([[0,.5,-.42,.5,.14,SH],[.07,.55,-.44,.55,.14,OL],[.5,.5,-.4,.36,.12,ED]],true);seatback(k,-.3);k.hinge(0,.54,-.42,()=>k.at(0,0,.36,()=>lid(k,.78,.68,RED)),[-1.75,0,0]);k.b(DK,.3,.26,.52,.2,.2,.16);k.gun(.3,.26,.54,()=>{k.cy(ME,0,0,.3,.04,.55,Q);k.cy(DK,0,0,.55,.055,.1,Q)});k.b(GL,-.16,.36,.49,.36,.12,.03,-.3)});
 return {seat:[0,.22,.0],tz:.2,arc:50}}],
['Bullfrog','Mortar. Lobs one fat shell over walls and rocks, cannot hit anything close','Rear step and open back, no lid at all',k=>{
 chassis(k,{w:.64,t:.86,tw:.38,l:1.02,h:.86,n:2,r:.34});for(const s of [-1,1]){k.add(SPH,OL,s*.42,.84,.92,.2,.24,.2);k.cy(GL,s*.42,.98,1.08,.1,.05,1.1);k.b(ME,s*1.0,.3,-1.25,.12,.5,.12,-.4);k.cy(ME,s*1.0,.05,-1.38,.17,.05)}
 k.turret(0,.87,-.1,()=>{k.cy(BK,0,.012,-.05,.52,.02);for(const s of [-1,1]){k.b(OL,s*.6,.28,.02,.07,.54,1.0);k.b(RED,s*.645,.3,-.05,.03,.24,.55)}k.b(OL,-.4,.28,.5,.36,.54,.07);k.b(OL,.4,.28,.5,.36,.54,.07);seatback(k,-.46);
  k.gun(0,.24,.42,()=>{k.b(ME,0,0,0,.44,.3,.34);k.cy(OL,0,0,.36,.24,.6,Q);k.cy(ED,0,0,.5,.255,.07,Q);k.cy(ME,0,0,.82,.21,.5,Q);k.cy(DK,0,0,1.05,.245,.12,Q);k.cy(BK,0,0,1.115,.18,.02,Q)},-.95)});
 return {seat:[0,.2,-.42],tz:-.1,arc:40}}],
['Buzzard','Salvager. Crane hauls wrecked tanks off the field and gets them running, light gun','Glass cab door, open on the left',k=>{
 chassis(k,{w:.62,t:.84,tw:.36,l:1.2,h:.88,n:3});
 k.cy(ME,0,.95,-.75,.4,.14);k.at(0,1.0,-.75,()=>{k.b(OL,0,.18,0,.46,.36,.5);k.at(0,.35,0,()=>{for(const s of [-1,1])k.b(YE,s*.13,0,.75,.07,.13,1.6);for(let i=0;i<5;i++)k.b(DK,0,0,.15+i*.3,.24,.06,.07);k.cy(ME,0,0,1.52,.12,.3,0,Q)},-.35)},0,PI*.86);
 k.at(0,1.0,-.75,()=>{k.cy(BK,0,.55,1.43,.012,.6);k.b(RED,0,.2,1.43,.14,.16,.14);k.add(CONE,ME,0,.06,1.45,.06,.2,.06,PI)},0,PI*.86);
 k.at(0,.88,.35,()=>{k.cast([[0,.5,-.5,.55,.1,SH],[.07,.54,-.52,.6,.1,OL],[.3,.54,-.52,.6,.1,OL]],true);seatback(k,-.36);for(const x of [-.5,.5])for(const z of [-.46,.5])k.b(OL,x,.52,z,.06,.46,.06);k.b(RED,0,.77,0,1.12,.06,1.14);k.b(GL,0,.53,.53,.9,.38,.02);k.b(GL,.5,.53,.02,.02,.38,.86);
  k.hinge(-.54,.36,.5,()=>k.at(0,0,-.46,()=>{k.b(OL,0,-.16,0,.05,.32,.88);k.b(ME,0,.2,.42,.04,.4,.04);k.b(ME,0,.2,-.42,.04,.4,.04);k.b(ME,0,.4,0,.04,.04,.88)}),[0,2.9,0]);
  k.turret(.3,.8,.1,()=>{k.cy(ME,0,.04,0,.12,.08);k.gun(0,.14,.1,()=>{k.b(DK,0,0,0,.12,.12,.4);k.cy(ME,0,0,.42,.03,.5,Q)})})});step(k,-1.05,.55,.4);
 return {seat:[0,.26,.12],tz:.35,arc:60}}],
['Thunderhead','Arc coil. Lightning jumps between bunched-up soldiers, short range, slow charge','Hatch behind the coil, power cuts when he climbs out',k=>{
 chassis(k,{w:.62,t:.84,tw:.36,l:1.12,h:.92,n:3});for(const s of [-1,1])for(let i=0;i<3;i++){k.b(ME,s*.84,.98,.42-i*.42,.32,.18,.34);k.b(YE,s*.84,1.08,.42-i*.42,.2,.02,.1)}
 k.turret(0,.93,-.2,()=>{tub(k,.6,-.66,.6,.46);seatback(k,-.46);k.hinge(0,.48,-.62,()=>k.at(0,0,.33,()=>lid(k,.8,.62,RED)),[-1.9,0,0]);k.b(OL,0,.46,.34,.86,.06,.4);
  k.gun(0,.48,.36,()=>{k.cy(DK,0,.06,0,.24,.12);k.cy(CR,0,.35,0,.11,.55);for(let i=0;i<5;i++)k.cy(i%2?ED:0xc46a2c,0,.16+i*.1,0,.2-i*.02,.055);k.add(new T.SphereGeometry(1,12,8),0x8fe8ff,0,.78,0,.19,.19,.19);k.cy(ME,0,.6,0,.15,.04);
   for(const s of [-1,1]){k.cy(ME,s*.16,.5,.3,.03,.62,1.05);k.add(new T.SphereGeometry(1,8,6),0x8fe8ff,s*.16,.66,.58,.06,.06,.06)}},.18)});
 return {seat:[0,.28,-.46],tz:-.2,arc:50}}],
['Skunk','Stink sprayer. Gas cloud flushes squads out of cover without killing, then others shoot','Rear roof hatch, tail stack swings aside',k=>{
 chassis(k,{w:.58,t:.77,tw:.32,l:1.08,h:.9,n:2,c:0x3a3b38,fend:RED});for(const s of [-1,1])k.b(WH,s*.13,.905,.45,.14,.02,.55);for(const s of [-1,1])k.b(WH,s*.13,.755,1.03,.14,.03,.72,.52);
 k.turret(0,.91,-.15,()=>{tub(k,.57,-.6,.54,.48,0x3a3b38);seatback(k,-.42);k.b(0x3a3b38,0,.47,.36,.84,.06,.28);for(const s of [-1,1])k.b(WH,s*.13,.51,.36,.14,.02,.28);k.hinge(0,.5,-.56,()=>k.at(0,0,.33,()=>lid(k,.76,.64,0x3a3b38)),[-2,0,0]);
  k.b(DK,0,.22,.58,.5,.28,.16);k.gun(0,.22,.6,()=>{for(const s of [-.14,.14]){k.cy(ME,s,0,.25,.06,.5,Q);k.cy(0x9dbb3a,s,0,.38,.075,.06,Q);k.cy(DK,s,0,.54,.11,.14,Q);k.cy(BK,s,0,.615,.08,.02,Q)}})});
 for(const s of [-1,1]){k.cy(0x9dbb3a,s*.77,1.08,-.5,.17,.7,Q);k.cy(ED,s*.77,1.08,-.3,.178,.05,Q);k.cy(ED,s*.77,1.08,-.7,.178,.05,Q)}
 k.at(.36,.9,-1.2,()=>{for(let i=0;i<5;i++){const a=i*.28;k.b(i%2?WH:INK,0,.12+i*.2,-.16*Math.sin(a*1.6),.22+.05*i,.22,.22+.04*i,-.2+a*.4)}});
 return {seat:[0,.27,-.42],tz:-.15,arc:55}}],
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
 Armadillo:{speed:3.8,turn:1.9,swing:1.6,range:13,gun:'mg',wait:.11,hp:620,flash:.3},
 Yellowjacket:{speed:6.8,turn:2.8,swing:2,range:13,gun:'rotary',wait:.05,hp:200,flash:.4},
 Scorpion:{speed:5.6,turn:2.4,swing:1.5,range:15,wait:3,hit:.6,reach:2.2,hp:180,over:true,loud:.6,flash:.6},
 'Horned Toad':{speed:5.6,turn:2.5,swing:1.8,range:5.4,gun:'flame',wait:.06,hp:300},
 Coyote:{speed:6.4,turn:2.2,swing:1,range:21,wait:5,hit:2.2,reach:1.6,hp:150,loud:.9,flash:.9},
 Firecracker:{speed:5.2,turn:2.2,swing:.9,range:21,gun:'rockets',wait:11,hp:160,over:true,near:8},
 Mule:{speed:7.4,turn:2.1,swing:2,range:12,gun:'mg',wait:.13,hp:240,flash:.3},
 Badger:{speed:4.8,turn:2.2,swing:1.2,range:10,wait:4.6,hit:1.7,reach:3.8,hp:380,loud:1,flash:.9},
 Mudbug:{speed:5.4,turn:2.4,swing:1.6,range:13,wait:2,hit:.45,reach:2,hp:380,loud:.6,flash:.6},
 Roadrunner:{speed:9.6,turn:3.6,swing:2.2,range:13,gun:'mg',wait:.1,hp:110,flash:.35},
 Snapper:{speed:3.6,turn:1.7,swing:.6,range:15,wait:3.4,hit:.8,reach:2.6,hp:560,loud:.8,flash:.8},
 Longhorn:{speed:7,turn:2.6,swing:1.7,range:6.5,gun:'canister',wait:2.2,hp:320},
 'Mud Dauber':{speed:5.4,turn:2.4,swing:1.8,range:12,wait:1.5,hit:.25,reach:1.4,hp:280,loud:.4,flash:.45},
 Bullfrog:{speed:5,turn:2.2,swing:1.1,range:20,gun:'mortar',wait:5,hp:240,over:true,near:7},
 Buzzard:{speed:5.6,turn:2.3,swing:2,range:12,gun:'mg',wait:.13,hp:260,flash:.3},
 Thunderhead:{speed:5.4,turn:2.4,swing:1.6,range:8,gun:'arc',wait:3,hp:240},
 Skunk:{speed:6.6,turn:2.7,swing:1.8,range:7,gun:'stink',wait:4,hp:200},
 Fiddler:{speed:5,turn:1.9,swing:.8,range:18,wait:6.5,hit:2,reach:3.2,hp:260,loud:1,flash:1},
 'Prairie Dog':{speed:6.2,turn:3,swing:2.1,range:11,wait:1.7,hit:.55,reach:2.6,hp:280,loud:.75,flash:.8},
 Pronghorn:{speed:8.6,turn:3.2,swing:2.2,range:15,wait:2.4,hit:.6,reach:1.8,hp:170,loud:.65,flash:.6}
};
// Fixed layouts: these guns cannot swing all the way round whoever is inside.
const FIXED={Snapper:12,Fiddler:30},OPEN=['Roadrunner','Bullfrog'];
const list=[];
LIGHT.forEach(([name,note,draw],i)=>list.push({id:String(i+1),name,note,draw}));
[...FRESH,...PAIR].forEach(([name,note,entry,draw],i)=>list.push({id:String(i+11),name,note,draw}));
for(const [name,entry] of [['Javelina','Rear turret door, he climbs in from behind'],['Yellowjacket','Two roof wings, he drops in between them'],['Badger','The whole gunhouse tips forward']])
 list.push({id:list.find(k=>k.name===name).id+'B',name,note:list.find(k=>k.name===name).note,entry,draw:KEEP[name],enter:true});
[...FRESH,...PAIR].forEach(([name,note,entry,draw],i)=>list.push({id:i+11+'B',name,note,entry,draw,enter:true}));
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
 ['Ranger','ranger','In place of the Half-Ton. Two rotary cannon','The back door drops into a ramp',{speed:5.2,turn:2.6,swing:2,range:13,gun:'rotary',wait:.04,hp:380,turns:true,flash:.4}]
].flatMap(([name,mech,note,entry,stats],i)=>[false,true].map(enter=>({id:'M'+(i+1)+(enter?'B':''),name,note,mech,tag:'MECH',tall:2.2,dip:.5,...stats,...(enter?{enter,entry}:{})})));
function buildMech(k,x,z){
 const M=mechs[k.mech](!!k.enter),root=new T.Group(),model=new T.Group(),body=new T.Group(),turret=new T.Group(),cradle=new T.Group(),{hip,waist,stance}=M.o;
 // Rounds are tested against plain boxes: one leg each side, the hips and the hull.
 const block=(w,h,d,y)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d).translate(0,y,0),MAT);m.visible=false;return m};
 root.add(model);model.add(block(stance*2,.5,.6,hip),M.root,body);body.add(block(.6,.4,.6,hip+waist),turret);turret.add(block(1.5,1.4,1.5,hip+waist+.8),M.torso,cradle);scene.add(root);
 const tracks=[-1,1].map(sign=>{const t=block(.5,hip,.6,hip/2);t.position.x=sign*stance;model.add(t);return Object.assign(t,{distance:0,unit:1,roll(){}})});
 const tips=M.arms.map(A=>{const slide=new T.Group(),tip=new T.Object3D(),[x,y,z]=A.muzzles[0];slide.position.z=-.09;tip.position.set(x*A.q,y,z+.09);slide.add(tip);A.fore.add(slide);return tip});
 M.pose(0,0,0);cradle.position.y=turret.worldToLocal(tips[0].getWorldPosition(V(0,0))).y;
 const u=enlist(k,{root,model,body,tracks,turret,cradle,guns:k.turns?[tips[0]]:tips,rise:0},x,z);
 Object.assign(u,{mech:M,tips,lids:k.enter?M.hatches:[],aimHeight:hip+waist+.6,go:0,phase:0,low:0,was:{p:u.p.clone(),yaw:PI},base0:M.o.stride});
 setLids(u,k.enter?1:0);mechPose(u,1/60);return u
}
function mechPose(u,dt){
 const M=u.mech,c=u.charge,yaw=u.root.rotation.y,gone=D(u.p,u.was.p),spin=Math.abs(wrap(yaw-u.was.yaw)),far=gone>2?0:gone;
 u.was.p.copy(u.p);u.was.yaw=yaw;
 if(!dt)return;
 // Nobody aims an empty one, so it faces front by itself for whoever climbs in or out.
 if(u.dummy){const r=u.turret.rotation;r.y=wrap(r.y);r.y-=clamp(r.y,-dt*2,dt*2);u.bearing=undefined}
 const dead=u.hp<=0,fast=far/dt,want=dead?0:fast>.15?1:spin/dt>.15?.45:0;
 u.go+=clamp(want-u.go,-dt*4,dt*5);
 // Longer strides at speed, so the legs keep up with the ground.
 M.o.stride=u.base0*(1+.5*Math.min(1,fast/4));
 u.phase=(u.phase+(far+spin*M.o.stance)/(M.o.stride*Math.max(.3,u.go)/.6))%1;
 u.low+=clamp((dead?1:0)-u.low,-dt*2,dt*2);
 const a=u.ajar||0;M.crouch=Math.max(u.low,Math.min(1,a*2.2),c&&!c.run?.45:0);M.open=M.lift=clamp(a*1.7-.7,0,1);M.aim=a||dead?0:1;
 u.tips.forEach((tip,i)=>{
  const slide=tip.parent,A=M.arms[i];if(!u.guns.includes(tip))slide.position.z=Math.min(-.09,slide.position.z+dt*1.35);
  A.kick=clamp((-.09-slide.position.z)/.35,0,1);
  // A rotary spins on for a moment. A revolver turns one chamber a shot.
  if(A.spin){if(A.kick>.02)A.hot=clock+.5;if(u.kind.gun==='rotary')A.turn+=dt*18*clamp((A.hot||0)-clock,0,.5)*2;else{if(A.kick>(A.had||0)+.2)A.goal=(A.goal||0)+PI/3;A.turn+=clamp((A.goal||0)-A.turn,0,dt*9);A.had=A.kick}}
 });
 // Head down for a charge, and up again at the end of it.
 const lean=c?c.run?.3:.3*smooth(c.t/.6):u.tossed>clock?-.34*Math.sin(PI*(u.tossed-clock)/.6):0;u.lean=(u.lean||0)+clamp(lean-(u.lean||0),-dt*3,dt*3);
 M.pose(u.phase,u.go,clock+u.phase);M.torso.rotation.x+=u.lean;for(const A of M.arms)A.fore.rotation.x+=M.aim*(u.cradle.rotation.x-u.lean);
 // Dust under each foot as it comes down.
 M.legs.forEach((L,i)=>{const up=L.g[3].position.y>M.o.ankle+.04;if(!up&&L.up&&u.go>.6){const p=L.g[3].getWorldPosition(V(0,0));p.y=u.p.y+.1;billow(p,V(0,0,.3),'dust',c?1.5:.8,.7,.4)}L.up=up})
}
// ---- The charge: it turns to the target, drops its head, and runs straight. Men are thrown, cover goes down,
// a tank stops it, and so does anything it cannot break.
const chargeWait=10,chargers=()=>chosen().filter(u=>u.kind?.charge&&!u.dummy),flung=[];
function charge(u){
 if(u.charge)return;
 if(u.chargeAt>clock)return say('Charge ready in '+Math.ceil(u.chargeAt-clock)+'s');
 const t=[u.forced,u.focus].find(t=>t&&!t.ground&&t.hp>0&&D(t.p,u.p)<24)||foes(u.p,22).sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0];
 u.chargeAt=clock+chargeWait;u.forced=null;u.charge={t:0,v:0,target:t,yaw:u.root.rotation.y,left:16,hit:new Set()};report('gate',u.p,'',.6)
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
 for(const v of foes(horns,1.7)){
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
  const f=flung[i],{p}=f.v,k=f.t+=dt,q=V(p.x+f.x*dt,p.z+f.z*dt);if(!hit(q.x,q.z,.2)&&outOfPlay(q)<0){p.x=q.x;p.z=q.z}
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
const later=[],glows=[];
const wait=(s,fn)=>later.push({at:clock+s,fn});
const height=t=>t.aimHeight??(t.tank?tk(.92):1+(t.model?.position.y||0));
function round(u,t,spread,hit,ap,reach){
 const tip=u.guns[0],a=tip.getWorldPosition(V(0,0)),v=t.p.clone().addScaledVector(Y,height(t)).sub(a).normalize();
 v.applyAxisAngle(Y,(Math.random()-.5)*spread);v.y+=(Math.random()-.5)*spread*.4;v.normalize();
 const m=prop(a.x,a.z,a.y,.037,.037,.63,0xffdd66);m.castShadow=false;m.material=kids?waterMat:glow;m.geometry=tracer;m.lookAt(a.clone().add(v));
 shots.push({m,u,forced:u.forced,v:v.multiplyScalar(weapons.bullet),ttl:reach/weapons.bullet,power:[hit,ap]})
}
function lob(u,t,{high,slow,scatter,power,reach}){
 const tip=u.guns[0],start=tip.getWorldPosition(V(0,0)),a=Math.random()*2*PI,r=Math.sqrt(Math.random())*scatter,end=t.p.clone().add(V(r*Math.cos(a),r*Math.sin(a),t.tank?.8:.3));
 const time=slow+D(start,end)/40,m=shellModel();scene.add(m);if(kids)m.scale.set(.34,.34,.42);
 const position=k=>{const p=start.clone().lerp(end,k);p.y+=4*high*k*(1-k);return p};
 m.position.copy(start);m.lookAt(position(.05));
 shots.push({u,m,bomb:true,shell:true,volley:{target:t,hits:new Map(),power,reach},origin:start,ttl:time,arc:{time,position:k=>{const p=position(k);m.lookAt(position(Math.min(1.02,k+.02)));return p}}})
}
const foes=(p,r)=>units.filter(v=>v.enemy&&alive(v)&&D(v.p,p)<r+(v.tank?1:0));
const kick=(u,z)=>{u.guns[0].parent.position.z=-.09-z};
const WEAPONS={
 mg(u,t){round(u,t,.075,15,1,unitRange(u)+1);if(!kids)muzzleFlash(u,u.guns[0]);report('gunner',u.p);kick(u,.05)},
 rotary(u,t){round(u,t,.13,10,.5,unitRange(u)+1);if(!kids&&Math.random()<.6)muzzleFlash(u,u.guns[0]);report('gunner',u.p,'',.7);kick(u,.03)},
 canister(u,t){for(let i=0;i<16;i++)round(u,t,.4,17,3,unitRange(u)+1.5);if(!kids)muzzleFlash(u,u.guns[0]);report('shotgun',u.p,'',1.4);kick(u,.26);u.spring-=.8},
 rockets(u,t){
  for(let i=0;i<12;i++)wait(i*.13,()=>{if(!alive(u))return;lob(u,t,{high:5+D(u.p,t.p)*.12,slow:.55,scatter:2.7,power:.4,reach:2.3});if(!kids)muzzleFlash(u,u.guns[0]);report('grenade',u.p,'',.7);kick(u,.08)})
 },
 mortar(u,t){lob(u,t,{high:7,slow:1.1,scatter:.5,power:1.25,reach:4.2});if(!kids)muzzleFlash(u,u.guns[0]);report('tank',u.p,'',.6);kick(u,.3);u.spring-=.7},
 flame(u,t){
  const tip=u.guns[0],a=tip.getWorldPosition(V(0,0)),v=tip.getWorldDirection(V(0,0)),far=unitRange(u);
  for(let i=0;i<2;i++){const w=v.clone().multiplyScalar(14*far*(.08+.95*Math.random()));w.x+=(Math.random()-.5)*16;w.z+=(Math.random()-.5)*16;billow(a,w,'flame',.9+Math.random()*.9,.45+Math.random()*.2,.85,u.station,0,true)}
  for(const o of foes(u.p,far)){const w=o.p.clone().sub(a);w.y=0;if(w.normalize().dot(v)>.93&&clear(u.p,o.p,0,true))damage(o,o.tank?1:5,u.p,true)}
  sound(70+Math.random()*50,.03,.1)
 },
 arc(u,t){
  let from=u.guns[0].getWorldPosition(V(0,0)),power=95;const hit=new Set();
  if(t.ground)bolt(from,t.p.clone());
  for(let v=t.ground?null:t;v&&hit.size<6;){
   const to=v.p.clone().addScaledVector(Y,height(v));bolt(from,to);hit.add(v);damage(v,Math.round(v.tank?55:power),u.p,true);power*=.82;from=to;
   v=foes(v.p,4.2).filter(o=>!hit.has(o)).sort((a,b)=>D(a.p,from)-D(b.p,from))[0]
  }
  illuminate(u.guns[0].getWorldPosition(V(0,0)),0x7fe6ff,6,7,.2);report('surge',u.p)
 },
 stink(u,t){
  for(let i=0;i<14;i++)wait(i*.05,()=>{
   const m=new T.Mesh(ball,new T.MeshBasicMaterial({color:0x9dbb3a,transparent:true,opacity:0,depthWrite:false})),from=u.guns[0].getWorldPosition(V(0,0)),to=t.p.clone().add(V((Math.random()-.5)*4,(Math.random()-.5)*4,.5+Math.random()));
   scene.add(m);glows.push({m,from:clock,until:clock+6,step(k){const g=smooth(Math.min(1,k*5));m.position.lerpVectors(from,to,g);m.scale.setScalar(.4+2.2*g+k);m.material.opacity=.2*(1-smooth((k-.6)/.4))}})
  });
  report('grenade',u.p,'',.4)
 }
};
function bolt(a,b){
 const g=new T.Group(),n=8;let p=a;scene.add(g);
 for(let i=1;i<=n;i++){
  const q=a.clone().lerp(b,i/n);if(i<n)q.add(new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(.7));
  const m=new T.Mesh(box,zap);m.position.copy(p).lerp(q,.5);m.scale.set(.055,.055,p.distanceTo(q));g.add(m);m.lookAt(q);p=q
 }
 glows.push({m:g,from:clock,until:clock+.2,step(){}})
}
const zap=new T.MeshBasicMaterial({color:0xaef4ff});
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
 const e=chosen().filter(e=>!e.tank&&(u.mech||e.role==='engineer')).sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0];
 if(!e)say(u.mech?u.kind.name+' needs a pilot. Select any soldier, then right-click it.':'Tank '+u.kind.id+' needs a driver. Select an Engineer, then right-click it.');
 else if(board(e,u))sound(480,.03,.09);else say('He cannot reach it.');
 return true
}
function sit(e,k,dt){
 e.moving=false;e.seat={...e.seat,k,drop:.51};pose(e,null,false,dt);
 // Legs straight out in front. These cabs are short.
 const x=X.clone().applyQuaternion(e.root.getWorldQuaternion(new T.Quaternion())),bend=(n,a)=>swivel(e.bones[n],new T.Quaternion().setFromAxisAngle(x,a*k));
 e.root.updateMatrixWorld(true);for(const s of ['L','R']){bend('shin.'+s,-1);bend('thigh.'+s,-.08)}e.model.position.y-=.3*k
}
const place=u=>{const s=u.kind.seat;u.body.updateMatrixWorld(true);return u.body.localToWorld(new T.Vector3(s[0],s[1]+.17,s[2]))};
function climbIn(e,u){
 e.boarding=null;e.path=[];units.splice(units.indexOf(e),1);e.selected=false;e.circle.visible=false;
 e.carbine.visible=false;
 u.driver=e;riders.push({e,u,t:0,from:e.p.clone(),yaw:e.root.rotation.y,way:1})
}
function climbOut(u){
 const e=u.driver;if(!e||u.charge||riders.some(r=>r.u===u))return;
 const to=doors(u)[0];if(!to)return say('No room to climb out here.');
 u.path=[];u.focus=u.forced=null;u.pace=0;u.holdBearingUntil=0;u.dummy=true;u.selected=false;u.circle.visible=false;
 scene.attach(e.root);e.root.visible=true;e.root.rotation.set(0,u.root.rotation.y,0);
 riders.push({e,u,t:0,from:to,yaw:u.root.rotation.y,way:-1});refresh()
}
// A mech is climbed point by point. Heights that start with T are measured from its hull, which squats for him.
function climbMech(r,dt){
 const {e,u}=r,M=u.mech,{info}=M,hull=(x,y,z)=>M.root.localToWorld(new T.Vector3(x,y,z)),up=M.torso.position.y;
 M.root.updateWorldMatrix(true,false);
 const way=[r.from,...info.climb.map(([x,y,z])=>hull(x,typeof y==='string'?up+parseFloat(y.slice(1)):y,z)),hull(info.seatX||0,up+info.seatY+.34,M.torso.position.z+info.seatZ)];
 r.t=Math.min(1,r.t+dt/2.6);const n=way.length-1,k=(r.way>0?r.t:1-r.t)*n,i=Math.min(n-1,Math.floor(k)),f=k-i,sits=i===n-1?smooth(f):0;
 const was=e.root.position.clone();e.root.position.lerpVectors(way[i],way[i+1],smooth(f));
 const yaw=u.root.rotation.y+info.yaw*(1-sits);e.root.rotation.y=r.yaw+wrap(yaw-r.yaw)*smooth(k);
 if(sits)sit(e,sits,dt);else{e.step=(e.step+was.distanceTo(e.root.position)/1.3)%1;if(e.seat)e.seat.k=0;e.moving=true;pose(e,null,true,dt)}
}
function ride(dt){
 for(let i=riders.length-1;i>=0;i--){
  const r=riders[i],{e,u}=r,seat=u.mech?null:place(u),turn=u.root.rotation.y+(u.kind.id==='17B'||u.kind.id==='20B'?0:u.turret.rotation.y);
  // Out: wait for the lid first.
  if(r.way<0&&u.ajar<.75)continue;
  if(u.mech){if(Math.abs(wrap(u.turret.rotation.y))>.08||u.ajar<.95&&r.way<0)continue;climbMech(r,dt)}else{
  r.t=Math.min(1,r.t+dt/1.15);const k=smooth(r.way>0?r.t:1-r.t);
  e.root.position.lerpVectors(r.from,seat,k);e.root.position.y+=.75*Math.sin(PI*k);
  e.root.rotation.y=r.yaw+wrap(turn-r.yaw)*k;sit(e,smooth((k-.55)/.45),dt)}
  if(r.t<1)continue;
  riders.splice(i,1);
  if(r.way>0){
   (u.mech?u.mech.torso:['17B','20B'].includes(u.kind.id)?u.body:u.turret).attach(e.root);u.shut=true;u.dummy=false;u.cd=.5;u.bearing=undefined;select([u]);sound(300,.04,.12)
  }else{
   u.driver=null;const gun=e.seat?.gun;if(gun){e.carbine.position.copy(gun.p);e.carbine.quaternion.copy(gun.q)}
   e.seat=null;e.carbine.visible=true;e.model.position.y=0;e.p.copy(r.from);e.root.rotation.set(0,r.yaw,0);e.path=[];e.pace=0;units.push(e);select([e])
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
const CREW=[[-6,46.8],[-2,46.8],[2,46.8],[6,46.8]],mechX=i=>(i-3.5)*6.6,PILOTS=MECHS.filter(k=>k.enter).map((k,i)=>[mechX(i)-2.5,26.6]);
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
 const plain=list.filter(k=>!k.enter),manned=list.filter(k=>k.enter),rows=[plain.slice(0,11),plain.slice(11),manned.slice(0,11),[...manned.slice(11),...OLD]];
 rows.forEach((row,j)=>row.forEach((k,i)=>{
  const x=(i-(row.length-1)/2)*5.5,z=36+j*7.2,u=k.make?enlist(k,k.make(x,z),x,z):build(k,x,z);
  if(k.enter)u.dummy=true;park(u,true);sign(k,x,z+3.1)
 }));
 for(const enter of [false,true])MECHS.filter(k=>!!k.enter===enter).forEach((k,i)=>{
  const x=mechX(i),z=enter?27:18,u=buildMech(k,x,z);if(enter)u.dummy=true;park(u,true);sign(k,x,z+2.6)
 });
 spawnHumvee(...HMV,PI);sign({id:'Humvee',name:'',enter:true,sub:'Driver, gunner and three passengers'},HMV[0],HMV[1]+3.8);
 TARGETS.forEach((_,i)=>putTarget(i));
 select([]);
 focus.set(0,0,20);goalAngle=angle=0
}
let mend=0;
function tick(dt){
 for(let i=later.length-1;i>=0;i--)if(later[i].at<=clock)later.splice(i,1)[0].fn();
 for(let i=glows.length-1;i>=0;i--){const g=glows[i],k=(clock-g.from)/(g.until-g.from);if(k>=1){scene.remove(g.m);if(g.m.material)g.m.material.dispose();glows.splice(i,1)}else g.step(k)}
 for(const e of units){
  const u=e.boarding;if(!u)continue;
  if(!u.dummy||u.driver||u.hp<=0||e.hp<=0){e.boarding=null;continue}
  if(!e.path.length){if(D(e.p,u.p)<3.6)climbIn(e,u);else e.boarding=null;break}
 }
 ride(dt);flingTick(dt);
 for(const u of units){
  if(!u.kind||u.crew)continue; // vehicles.js looks after the Humvee.
  chargeTick(u,dt);if(u.mech)mechPose(u,dt);
  park(u,!u.selected&&!u.path.length&&!u.charge&&u.hp>0);
  if(!u.lids?.length||!u.kind.enter)continue;
  // Open while empty, shut once he is down.
  const goal=u.dummy?1:0;if(u.ajar!==goal)setLids(u,clamp(u.ajar+Math.sign(goal-u.ajar)*dt*1.7,0,1));
  if(u.driver&&!u.dummy)u.driver.root.visible=u.kind.open||u.ajar>.12
 }
 targets.forEach((v,i)=>{if(v.hp>0)return;v.resetAt??=clock+(v.tank?14:7);if(clock>=v.resetAt){clearTarget(v);putTarget(i)}});
 // Shot-up scenery comes back once nobody is near it. Flattened fences stay down until a restart.
 if(clock>mend){mend=clock+1;for(const b of scenery)if(!b.destroyed)b.gone=0;else if(!b.crush&&(b.gone||=clock+25)<clock&&!units.some(u=>D(u.p,b)<7))setBroken(b,false)}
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
 if(u)button('Climb out',()=>climbOut(u)).title='He gets out and it waits here for a driver';
 if(chargers().length)button('Charge',()=>chargers().forEach(charge)).title='Runs head down at the target it was given, or the nearest one. Throws men, breaks cover. '+chargeWait+' second cooldown.'
}
return {list,OLD,mechs:MECHS,charge,build,layout:()=>({map:'blank',editing:false,tanks:true,collect:true,ticks:[tick],props:[],defaults:[],name:'Tank Test',items:[...PROPS,...CREW.map(([x,z])=>({type:'engineer',x,z,turn:2})),...SQUAD,...PILOTS.map(([x,z])=>({type:'rifle',x,z,turn:2}))]}),deploy,brief,actions,orderAt,board,shoot,climbOut,targets,riders}
}
