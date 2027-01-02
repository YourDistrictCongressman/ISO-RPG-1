const weapons={
 bullet:238,shell:158,fragTime:.265,blast:130,beastBlast:7,tankDelay:[6,6],shellCore:.65,shellRadius:2.5,
 capacity:15,box:50,reload:2,gunnerReload:5,commanderReload:3,burst:6,gap:.08,pause:.55,
 // A tank salvo on soldiers: how far it reaches, and the share everyone but the man aimed at takes.
 tankSplash:{radius:3,share:.3},
 // A rocket bursts beside people as well: this much close in, fading to nothing at the edge.
 rocket:{splash:55,core:.65,radius:3.5},
 // Sandbags stop bullets and wear out slowly. This is the share of a round's damage they take.
 bagWear:.05,
 // A bomb suit lets through this much of a blast and of a bullet.
 suit:[.37,.9],
 // A Scout works the trigger slowly. This multiplies the rifle's delay between shots.
 scoutPace:4.2,
 delay:[.295,.4,.36],jitter:.085,rifle:[27,12,17],gunner:[16,7],medic:15,armor:[4,1]
};
// The collision sample is on the outside of the soldier. Trace through
// the pose so a center hit isn't mistaken for a hit on the near arm.
function hitMultiplier(u,p,velocity){
 const b=u.bones;
 if(!b||u.beast)return 1;
 const ray=new T.Ray(p,velocity.clone().normalize());
 const head=worldPos(b.head);
 head.y+=.145;
 if(ray.distanceSqToPoint(head)<=.12**2)return 1.2;
 const hips=worldPos(b.pelvis);
 if(ray.closestPointToPoint(hips,V(0,0)).y<hips.y)return .8;
 if(ray.distanceSqToSegment(hips,worldPos(b.neck))<=.20**2)return 1;
 for(const side of ['L','R']){
  const elbow=worldPos(b['forearm.'+side]);
  if(ray.distanceSqToSegment(worldPos(b['upper_arm.'+side]),elbow)<=.10**2||
     ray.distanceSqToSegment(elbow,worldPos(b['hand.'+side]))<=.09**2)return .8
 }
 return 1
}
function machineGun(u){return u.role==='gunner'||u.role==='commander'}
function reloadTime(u){return u.role==='engineer'?.52+.76*(capacity(u)-u.ammo):u.role==='bazooka'?3.6:u.role==='commander'?weapons.commanderReload:u.role==='gunner'?weapons.gunnerReload:weapons.reload}
// Whoever carries the 1911.
const sidearm=u=>u.role==='medic'||u.role==='pilot'||u.role==='officer';
function infantryHP(role){
 return role==='commander'?180:role==='gunner'?140:role==='scout'?85:100
}
function capacity(u){return u.role==='engineer'?5:u.role==='scout'?5:u.role==='bazooka'?1:machineGun(u)?weapons.box:weapons.capacity}
function pelletDamage(distance){
 // Full force to 5 metres, two shells kill at 7, spent by 11.
 return 1+14*(1-smooth((distance-5)/6))**2
}
function bulletDamage(u,armor){
 if(u.role==='engineer')return armor?.25:pelletDamage(0);
 if(u.role==='bazooka')return armor?155:78;
 const side=Number(!!u.enemy);
 if(u.role==='scout')return 2*(armor?weapons.armor[side]:weapons.rifle[battle?2:side]);
 return armor?weapons.armor[side]:machineGun(u)?weapons.gunner[side]:sidearm(u)?weapons.medic:weapons.rifle[battle?2:side]
}
// Release a held carbine into world space and ease it onto its flat side.
function releaseGun(scene,gun,side,elevation=0){
 scene.attach(gun);
 const origin=gun.position.clone(),rotation=gun.quaternion.clone();
 const dir=gun.getWorldDirection(new THREE.Vector3());
 const heading=Math.atan2(dir.x,dir.z);
 const flat=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,heading+.54*side,side*Math.PI/2,'YXZ'));
 const bounds=new THREE.Box3();
 gun.updateMatrixWorld(true);
 const inverse=gun.matrixWorld.clone().invert();
 gun.traverse(m=>{
  if(!m.geometry)return;
  m.geometry.computeBoundingBox();
  bounds.union(m.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(m.matrixWorld)))
 });
 const floor=elevation-bounds.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(flat)).min.y;
 const duration=Math.sqrt(2*Math.max(.01,origin.y-floor)/9.81);
 return seconds=>{
  const k=Math.min(1,seconds/duration);
  gun.position.copy(origin);
  gun.position.x+=k*.43*side*Math.cos(heading);
  gun.position.z-=k*.43*side*Math.sin(heading);
  gun.position.y+=(floor-origin.y)*k*k;
  gun.quaternion.copy(rotation).slerp(flat,k);
 }
}
// Equipment is authored in the rifle rig's grip coordinates, +Z toward the muzzle.
// Bake rigid details once per type so the belt and sights don't cost a draw each.
// A closed loop from the left shoulder across the chest to the right hip, under
// the arm and back up behind. Measured just clear of the shirt; s=-1 mirrors it.
const loopPoints=[[.114,.286,-.01],[.104,.278,.079],[.059,.239,.144],[.001,.188,.177],[-.057,.137,.183],[-.113,.088,.17],[-.168,.041,.137],[-.213,.001,.076],[-.215,-.001,-.01],[-.182,.028,-.079],[-.136,.068,-.115],[-.096,.104,-.134],[-.057,.137,-.141],[-.015,.175,-.146],[.042,.224,-.141],[.099,.274,-.096]];
// The Gunner's belts, one row a round: where it lies on his shirt and straps,
// and which way it faces, in thousandths. Measured against the finished body.
const beltLinks=[[169,283,20,476,879,5],[171,280,44,461,875,152],[169,274,68,393,868,303],[165,264,90,284,852,441],[159,252,111,159,812,562],[147,239,128,47,737,674],[136,224,144,-13,607,794],[121,208,153,10,447,894],[108,192,162,125,250,960],[91,177,169,237,100,966],[75,161,177,264,41,964],[58,148,172,222,33,975],[40,132,175,142,10,990],[21,116,177,87,-35,996],[3,100,178,11,-59,998],[-16,84,175,-71,-82,994],[-35,69,172,-114,-132,985],[-54,54,167,-134,-193,972],[-73,39,161,-137,-221,966],[-92,25,154,-92,-235,968],[-110,11,150,-86,-299,950],[-126,-5,158,-167,-365,916],[-141,-19,158,-284,-419,862],[-149,-20,143,-490,-436,755],[-141,-10,125,-565,-382,731],[-158,-21,110,-702,-233,673],[-174,-30,94,-775,-127,619],[-188,-37,75,-852,-90,515],[-198,-40,52,-939,-99,328],[-204,-39,29,-985,-124,117],[-205,-34,4,-982,-160,-104],[-201,-26,-18,-928,-202,-313],[-194,-16,-40,-840,-243,-486],[-185,-3,-58,-737,-274,-618],[-173,11,-75,-625,-289,-725],[-160,25,-90,-512,-279,-812],[-145,41,-102,-427,-248,-870],[-130,57,-113,-377,-201,-904],[-113,73,-123,-320,-142,-937],[-96,89,-130,-223,-94,-970],[-78,105,-133,-143,-72,-987],[-60,121,-137,-114,-63,-991],[-42,138,-139,-104,-56,-993],[-23,154,-142,-78,-50,-996],[-5,170,-145,-10,-47,-999],[14,186,-144,73,-29,-997],[33,201,-143,135,29,-990],[52,217,-140,187,143,-972],[71,231,-133,239,300,-924],[89,244,-122,286,478,-831],[106,255,-108,308,643,-701],[121,263,-90,297,771,-564],[133,269,-70,282,849,-448],[144,276,-49,298,888,-350],[154,282,-27,363,898,-251],[162,284,-4,435,891,-134]];
const loops={};
function loopFrame(dir,out,s){
 const across=dir.clone().cross(out).multiplyScalar(s);
 return {out,across,tilt:new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(across.clone().cross(out),across,out))}
}
function beltLink(i,s){
 const n=beltLinks.length,[x,y,z,a,b,c]=beltLinks[i],[u,v,w]=beltLinks[(i+1)%n],[d,e,f]=beltLinks[(i+n-1)%n];
 const p=new T.Vector3(s*x,y,z).divideScalar(1000),out=new T.Vector3(s*a,b,c).normalize();
 const dir=new T.Vector3(s*(u-d),v-e,w-f);dir.addScaledVector(out,-dir.dot(out)).normalize();
 // Clear of the cloth by half the thickness of the webbing.
 return {p:p.addScaledVector(out,.0095),...loopFrame(dir,out,s)}
}
function chestLoop(t,s){
 loops[s]??=new T.CatmullRomCurve3(loopPoints.map(([x,y,z])=>new T.Vector3(s*x,y,z)),true);
 const p=loops[s].getPointAt(t),dir=loops[s].getTangentAt(t),out=p.clone().sub(new T.Vector3(-.054*s,.14,-.01));
 out.addScaledVector(dir,-out.dot(dir)).normalize();
 return {p,...loopFrame(dir,out,s)}
}
const equipmentCache=new Map();
function equipment(type){
 if(equipmentCache.has(type))return equipmentCache.get(type).clone();
 const pos=[],rgb=[],uv=[];
 const steel=0x3d4141,black=0x1c2021,edge=0x717675,olive=0x6d673d,brass=0xd9a348;
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,12);
 function part(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));
  matrix.scale(new T.Vector3(w,h,d));matrix.setPosition(x,y,z);
  const v=new T.Vector3(),color=new T.Color(c).convertSRGBToLinear();
  for(let j=0;j<g.index.count;j++){
   v.fromBufferAttribute(g.attributes.position,g.index.getX(j)).applyMatrix4(matrix);
   pos.push(v.x,v.y,v.z);rgb.push(color.r,color.g,color.b);
   uv.push(1.73*v.x+1.35*v.z,1.73*v.y+1.35*v.z)
  }
 }
 function block(...args){part(cube,...args)}
 function barrel(c,y,z,diameter,length,x=0){part(tube,c,x,y,z,diameter,length,diameter,Math.PI/2)}
 function soft(c,x,y,z,w,h,d,r,...rot){
  const g=new T.BoxGeometry(1,1,1,4,4,4),a=g.attributes.position;
  const v=new T.Vector3(),q=new T.Vector3();
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i).multiply(new T.Vector3(w,h,d));
   q.set(clamp(v.x,r-w/2,w/2-r),clamp(v.y,r-h/2,h/2-r),clamp(v.z,r-d/2,d/2-r));
   v.sub(q).setLength(r).add(q);a.setXYZ(i,v.x,v.y,v.z)
  }
  part(g,c,x,y,z,1,1,1,...rot);g.dispose()
 }
  // Each row runs across the strap. The upper rows wrap over the shoulder.
  function panel(rows,c){
   const g=new T.BufferGeometry(),ix=[];
   for(let i=2;i<rows.length*2;i+=2)ix.push(i-2,i-1,i,i,i-1,i+1);
   g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(),3));g.setIndex(ix);
   part(g,c,0,0,0,1,1,1);g.dispose()
  }
 const gunner=type==='Gunner harness',rifle=gunner||type==='Rifle harness';
 if(type==='Field harness'||rifle){
  for(const side of [-1,1]){
   const path=[[.145,.125,.154],[.149,.206,.139],[.143,.247,.112],[.132,.267,.062],[.132,.272,-.026],[.131,.245,-.121],[.12,.18,-.148]];
   if(rifle)path.splice(2,4,[.148,.244,.109],[.143,.268,.063],[.142,.27,-.026],[.137,.231,-.121]);
   if(rifle)path.unshift([.146,-.035,.158],[.146,.03,.151],[.146,.085,.152]);
   for(const [offset,w,color] of rifle?[[0,.06,0x3a2a16],[0,.052,0xa87a34],[0,.040,0xcf9d49],[-.0215,.004,0xf0cc7c],[.0215,.004,0xf0cc7c]]:[[0,.056,0x49361f],[0,.047,0xc6934c],[-.018,.003,0xf2ce83],[.018,.003,0xf2ce83]]){
    const rise=rifle?{.06:0,.052:.003,.04:.0045,.004:.005}[w]:w===.056?0:w===.047?.003:.005;
    panel(path.map(([x,y,z],i)=>[(x+offset)*side-w/2,y+rise,z+(i<(rifle?7:4)?rise:-rise),(x+offset)*side+w/2,y+rise,z+(i<(rifle?7:4)?rise:-rise)]),color)
   }
   const x=side*.147;
   if(rifle){
    // Square steel buckle: open frame, worn top edge, web passing behind a prong.
    for(const dx of [-.030,.030])block(0xa39b82,x+dx,.158,.163,.006,.058,.012,-.18);
    for(const dy of [-.028,.028])block(dy>0?0xe6dcbc:0x8a8268,x,.158+dy,.163-dy*.18,.066,.006,.012,-.18);
    block(0x35260f,x,.158,.1545,.054,.051,.005,-.18);
    block(0xdba94f,x,.156,.159,.045,.040,.008,-.18);
    block(0xf3cf80,x,.1745,.1605,.045,.0035,.006,-.18);
    // Leather keeper above the buckle, stitched web below it.
    block(0x6b4a20,x*.985,.212,.1445,.058,.016,.012,-.55);block(0xb98838,x*.985,.213,.148,.056,.009,.009,-.55)
   }else{
   for(const dx of [-.028,.028])block(steel,x+dx,.158,.155,.007,.044,.011,-.18);
   for(const dy of [-.018,0,.018])block(dy?0x977349:0xe9c071,x,.158+dy,.157-dy*.18,.06,.007,.012);
   }
   if(rifle){
    // An open shirt collar: a stand around the neck, folded over into a leaf
    // that comes to a point beside the open throat.
    const fold=[[.030,.196,.180],[.058,.246,.158],[.083,.294,.106],[.092,.316,.030],[.083,.318,-.045],[.046,.316,-.088],[0,.315,-.099]];
    const edge=[[.066,.176,.187],[.098,.218,.162],[.112,.262,.112],[.121,.281,.028],[.113,.280,-.058],[.064,.275,-.112],[0,.273,-.128]];
    const flip=v=>[v[0]*side,v[1],v[2]],lift=(v,d)=>[v[0]*side*(1+d*2),v[1]+d,v[2]+Math.sign(v[2]+.02)*d];
    const rows=(a,b)=>a.map((v,i)=>[...v,...b[i]]);
    const inner=fold.map(([x,y,z])=>[x*.9*side,y-.045,z*.94]);
    panel(rows(fold.map(flip),inner),0x4d4322);
    panel(rows(fold.map(v=>lift(v,.002)),edge.map(v=>lift(v,.002))),0x7d6a33);
    // Bright fold, a stitched line inside the edge, and its dark thickness.
    panel(rows(fold.map(v=>lift(v,.0045)),fold.map((v,i)=>lift(v.map((c,k)=>c+(edge[i][k]-c)*.13),.003))),0xa08c4a);
    const at=t=>edge.map((v,i)=>lift(v.map((c,k)=>fold[i][k]+(c-fold[i][k])*t),.003));
    panel(rows(at(.80),at(.86)),0x54471f);
    panel(rows(edge.map(v=>lift(v,.002)),edge.map(v=>lift(v,-.007))),0x3b3119);
    panel([[...lift(fold[0],.002),...lift(edge[0],.002)],[...lift(fold[0],-.008),...lift(edge[0],-.007)]],0x3b3119);
    continue
   }
   const lapel=[[.025,.177,.175,.11,.203,.168],[.052,.235,.162,.122,.221,.158],[.079,.29,.093,.114,.259,.108],[.085,.303,.01,.12,.27,.018],[.072,.293,-.072,.119,.259,-.058],[0,.293,-.098,0,.263,-.125]];
   if(rifle)lapel.splice(0,2,[.03,.171,.181,.119,.203,.169],[.058,.234,.164,.124,.221,.156]);
   if(rifle)lapel[4].splice(3,3,.119,.262,-.085);
   const rows=lapel.map(r=>r.map((v,i)=>i%3?v:v*side));
   panel(rows,rifle?0x77632e:0x94834a);
   if(rifle)panel([rows[0],[.035*side,.175,.184,.114*side,.204,.172]],0xc3a256);
   if(rifle)panel(rows.slice(0,3).map(([x,y,z])=>[x,y,z+.001,x+side*.004,y+.001,z+.002]),0xd8b764);
   panel(rows.slice(0,3).map(([x,y,z])=>[x,y,z,x-side*.006,y-.004,z-.003]),0x514426);
   panel(rows.map(([x,y,z,a,b,d])=>[a,b,d,a,b-.013,d-.009]),0x463a22);
   panel([rows[0],[.024*side,.169,.169,.109*side,.196,.16]],0x443824)
  }
 }else if(type==='Water blaster'||type==='Blue pump'){
  // Molded shells and rounded end caps, in the same grip space as the carbine.
  const aqua=0x04b5dc,deep=0x1263bb,orange=0xff7026,lime=0xa7e536,cream=0xfff9df;
  function mold(c,y,rows){
   const g=new T.LatheGeometry(rows.map(([z,r])=>new T.Vector2(r,z)),16);
   part(g,c,0,y,0,1,1,1,Math.PI/2);g.dispose()
  }
  if(type==='Blue pump'){
   barrel(cream,0,-.147,.029,.166);
   mold(deep,0,[[-.085,0],[-.085,.038],[-.078,.046],[-.064,.047],[-.05,.04],[.05,.04],[.065,.047],[.078,.047],[.086,.038],[.086,0]]);
   for(let i=-2;i<=2;i++)barrel(0x208be7,0,i*.021,.086,.01);
   barrel(aqua,0,.066,.096,.009)
  }else{
   // Step down from the bulbous pressure housing to the white tube.
   mold(aqua,.058,[[-.103,0],[-.097,.035],[-.078,.056],[-.045,.066],[.036,.071],[.119,.062],[.146,.046],[.15,0]]);
   soft(orange,0,-.049,-.013,.06,.148,.068,.026,.28);
   soft(deep,0,-.111,-.031,.067,.032,.076,.015,.28);
   barrel(orange,0,.11,.071,.114);

   barrel(orange,.081,.145,.105,.033);
   barrel(cream,.081,.381,.061,.45);
   barrel(0xffa52b,.081,.57,.084,.022);
   mold(orange,.081,[[.58,0],[.58,.041],[.636,.041],[.652,.032],[.652,0]]);
   for(let i=0;i<3;i++)barrel(0xff892d,.081,.595+i*.014,.086,.006);
   barrel(0x145597,.081,.653,.035,.004);
   // A lime bottle, bright retaining cuff and oversized fill cap.
   mold(lime,.156,[[-.174,0],[-.166,.031],[-.148,.052],[-.114,.062],[.065,.062],[.096,.054],[.119,.034],[.127,0]]);
   barrel(0x75bc37,.156,-.094,.128,.009);
   barrel(0xffc631,.156,-.054,.134,.033);
   part(tube,orange,0,.217,-.113,.068,.029,.068);
   for(const sign of [-1,1]){
    part(tube,deep,sign*.066,.057,.018,.073,.015,.073,0,0,Math.PI/2);
    part(tube,0xffdb42,sign*.075,.057,.018,.045,.009,.045,0,0,Math.PI/2)
   }
  }
 }else if(type==='M249'){
  // Tapered stock, butt pad, receiver, pistol grip and folding carry handle.
  soft(black,0,.017,-.177,.059,.091,.236,.019,-.11);
  block(0x343635,0,.002,-.296,.065,.133,.024,-.13);
  block(steel,0,.049,-.061,.055,.052,.1);
  block(black,0,-.036,-.009,.039,.137,.057,.21);
  // A roomy trigger bow for a gloved finger.
  block(black,0,-.032,.066,.014,.007,.082);block(black,0,-.006,.107,.014,.055,.007);
  block(edge,0,.004,.057,.009,.034,.008,.25);
  block(steel,0,.064,.085,.083,.089,.251);
  block(black,0,.114,.092,.092,.018,.253);
  block(edge,0,.128,.097,.062,.012,.18);
  for(let i=0;i<7;i++)block(black,0,.139,.05+i*.016,.072,.011,.009);
  block(black,0,.146,-.016,.044,.052,.042);
  block(steel,0,.158,.201,.021,.089,.018,-.36);
  barrel(black,.198,.166,.029,.111);
  // The fore-end sits in the left palm. Feed box hangs behind it.
  soft(olive,0,.037,.296,.061,.065,.199,.014);
  barrel(steel,.081,.477,.046,.572);
  barrel(black,.039,.486,.027,.205);
  for(let i=0;i<8;i++){
   block(black,0,.087,.226+i*.023,.068,.049,.014);
   block(0x484a38,0,.026,.226+i*.023,.065,.027,.012)
  }
  barrel(black,.081,.408,.064,.058);
  barrel(black,.081,.601,.058,.039);
  block(black,0,.116,.602,.018,.079,.029);
  block(edge,0,.159,.602,.009,.027,.012);
  barrel(black,.081,.759,.057,.087);
  for(let i=0;i<3;i++)barrel(steel,.081,.733+i*.022,.06,.009);
  barrel(edge,.081,.803,.052,.005);barrel(0x080908,.081,.806,.034,.004);
  // Folded legs share a clamp and a transverse pin on the gas block.
  barrel(steel,.081,.588,.069,.026);
  block(steel,0,.051,.588,.072,.063,.032);
  part(tube,black,0,.033,.588,.03,.098,.03,0,0,Math.PI/2);
  for(const side of [-1,1]){
   const x=side*.04;
   part(tube,edge,side*.05,.033,.588,.016,.007,.016,0,0,Math.PI/2);
   block(steel,x,.016,.5,.015,.019,.183,-.19);
   block(black,x,.006,.448,.019,.021,.079,-.19);
   block(black,x,-.006,.41,.03,.025,.037,-.19);
   for(let j=0;j<4;j++)block(edge,x,.022+j*.002,.528+j*.011,.019,.022,.004,-.19);
   block(black,.044*side,.055,.101,.009,.027,.105);
   for(const z of [.012,.068,.184])part(tube,edge,.043*side,.085,z,.01,.007,.01,0,0,Math.PI/2)
  }
 }else if(type==='SSF rifle'){
  // Long stamped receiver, blond wood and a gas tube over the barrel.
  const wood=0x9c4f1f,pale=0xc4702f,dark=0x6b3213;
  soft(wood,0,.012,-.165,.044,.088,.222,.017,-.17);soft(pale,0,.042,-.16,.036,.026,.2,.01,-.17);
  block(black,0,-.01,-.281,.05,.118,.018,-.17);
  soft(wood,0,-.047,-.021,.038,.108,.05,.014,.3);block(dark,0,-.094,-.036,.041,.014,.053,.3);
  block(steel,0,.043,.066,.05,.066,.236);block(edge,0,.018,.066,.053,.008,.236);
  part(tube,black,0,.076,.05,.05,.204,.046,Math.PI/2);
  for(let i=0;i<5;i++)block(edge,0,.094,-.024+i*.034,.04,.007,.008);
  block(black,0,.1,.176,.03,.024,.05);block(edge,0,.114,.196,.016,.012,.008);
  block(black,0,-.022,.05,.012,.006,.078);block(black,0,-.001,.09,.012,.048,.006);block(edge,0,.002,.045,.008,.03,.007,.25);
  block(edge,-.028,.046,.055,.006,.014,.108,.06);
  soft(wood,0,.03,.266,.056,.05,.17,.015);soft(pale,0,.077,.262,.044,.034,.16,.012);
  for(const s of [-1,1])for(const y of [.026,.04])block(dark,s*.028,y,.266,.004,.005,.13);
  for(const z of [.184,.348])block(steel,0,.048,z,.056,.066,.014);
  barrel(steel,.049,.46,.024,.25);barrel(black,.083,.4,.024,.1);barrel(edge,.027,.45,.01,.2);
  block(black,0,.066,.447,.034,.058,.034);
  block(black,0,.085,.55,.02,.066,.022);block(edge,0,.122,.55,.03,.016,.018);
  barrel(black,.049,.603,.034,.052);block(edge,0,.05,.632,.026,.026,.008,.5)
 }else if(type==='SSF machine gun'){
  // A slotted jacket over the barrel, a stamped receiver and a wooden stock.
  const wood=0x8a4620,dark=0x5d2c12;
  soft(wood,0,.006,-.19,.056,.1,.24,.02,-.12);block(dark,0,.046,-.15,.04,.014,.13,-.12);block(black,0,-.012,-.313,.062,.136,.02,-.12);
  soft(wood,0,-.047,-.021,.042,.112,.052,.014,.3);
  block(black,0,-.03,.06,.014,.007,.084);block(black,0,-.005,.1,.014,.05,.007);block(edge,0,.003,.05,.009,.032,.008,.25);
  block(steel,0,.058,.07,.072,.084,.29);block(black,0,.106,.08,.06,.02,.27);block(edge,0,.02,.07,.076,.01,.29);
  for(const s of [-1,1]){block(edge,.038*s,.066,.07,.004,.02,.22);for(const z of [-.04,.06,.18])part(tube,edge,.038*s,.036,z,.012,.007,.012,0,0,Math.PI/2)}
  block(black,0,.13,-.02,.03,.034,.03);block(steel,0,.126,.17,.05,.014,.05);
  soft(wood,0,.032,.29,.062,.06,.19,.016);block(dark,0,.03,.29,.066,.008,.15);
  barrel(steel,.081,.43,.07,.44);barrel(edge,.081,.215,.078,.02);barrel(edge,.081,.645,.078,.02);
  for(let i=0;i<7;i++)for(let j=0;j<6;j++){const a=j*Math.PI/3+(i%2?.52:0);if(Math.sin(a)>-.9)part(cube,black,.034*Math.cos(a),.081+.034*Math.sin(a),.25+i*.055,.016,.016,.026,0,0,a)}
  barrel(black,.081,.7,.034,.1);barrel(steel,.081,.765,.056,.06);barrel(black,.081,.796,.04,.008);
  block(black,0,.13,.66,.014,.05,.024);block(edge,0,.156,.66,.034,.01,.014);
  for(const s of [-1,1]){part(tube,edge,.046*s,.05,.6,.018,.014,.018,0,0,Math.PI/2);block(steel,.046*s,.036,.5,.014,.018,.2,-.14);block(black,.046*s,.018,.39,.022,.024,.04,-.14)}
 }else if(type==='SSF drum'){
  // A flat drum on its side, ribs pressed into both faces.
  part(tube,0x3b3d3d,0,0,0,.19,.07,.19,0,0,Math.PI/2);part(tube,black,0,0,0,.2,.018,.2,0,0,Math.PI/2);
  for(const s of [-1,1]){
   part(tube,0x55595a,.036*s,0,0,.16,.006,.16,0,0,Math.PI/2);part(tube,0x2c2e2e,.039*s,0,0,.12,.005,.12,0,0,Math.PI/2);part(tube,brass,.043*s,0,0,.034,.008,.034,0,0,Math.PI/2);
   for(let i=0;i<8;i++){const a=i*Math.PI/4;block(0x6b7071,.04*s,.066*Math.sin(a),.066*Math.cos(a),.006,.01,.03,Math.PI/2-a)}
  }
  block(black,0,.088,0,.05,.05,.07)
 }else if(type==='SSF sniper rifle'){
  // Long and thin: a cut-out stock, a slim fore-end and a long scope.
  const wood=0x9c4f1f,pale=0xc4702f,dark=0x6b3213;
  block(wood,0,.046,-.17,.036,.034,.24,-.05);block(wood,0,-.05,-.19,.036,.03,.2,-.34);block(wood,0,-.012,-.285,.04,.15,.036,-.08);block(black,0,-.012,-.309,.044,.16,.014,-.08);block(pale,0,.066,-.17,.03,.012,.17,-.05);
  soft(wood,0,-.045,-.03,.038,.12,.052,.014,.3);block(dark,0,-.1,-.048,.041,.014,.05,.3);
  block(steel,0,.05,.08,.048,.06,.25);block(black,0,.084,.08,.036,.014,.25);
  block(black,0,-.022,.05,.012,.006,.078);block(black,0,-.001,.09,.012,.048,.006);block(edge,0,.002,.045,.008,.03,.007,.25);
  soft(wood,0,.036,.3,.05,.052,.25,.015);soft(pale,0,.072,.3,.04,.026,.24,.01);for(let i=0;i<3;i++)for(const s of [-1,1])block(black,.0225*s,.07,.24+i*.06,.006,.014,.036);
  for(const z of [.178,.428])block(steel,0,.05,z,.05,.064,.014);
  barrel(steel,.056,.66,.024,.48);barrel(black,.056,.915,.036,.08);barrel(edge,.056,.957,.022,.006);
  block(black,0,.088,.83,.016,.05,.022);block(edge,0,.113,.83,.026,.01,.014);
  for(const z of [.03,.15])block(black,0,.112,z,.026,.05,.022);
  barrel(black,.15,.09,.04,.28);barrel(black,.15,.25,.062,.07);barrel(edge,.15,.287,.056,.006);barrel(0x1f4f66,.15,.291,.048,.004);barrel(black,.15,-.065,.054,.05);barrel(0x1f4f66,.15,-.091,.038,.004);
  part(tube,black,0,.182,.1,.032,.03,.032);part(tube,edge,0,.198,.1,.034,.006,.034);part(tube,black,.032,.15,.1,.03,.024,.03,0,0,Math.PI/2);
  block(steel,0,.006,.175,.034,.05,.07)
 }else if(type==='SSF shotgun'||type==='SSF fore-end'){
  const wood=0x8a4620,dark=0x5d2c12;
  if(type==='SSF fore-end'){soft(wood,0,.042,0,.064,.066,.19,.02);for(let i=-4;i<=4;i++)block(dark,0,.03,i*.019,.068,.03,.005)}
  else{
   soft(wood,0,.0,-.17,.05,.1,.22,.018,-.16);block(black,0,-.02,-.286,.056,.12,.02,-.16);soft(wood,0,-.045,-.018,.042,.11,.05,.014,.3);
   block(steel,0,.064,.11,.06,.084,.26);block(black,0,.112,.11,.046,.016,.26);block(edge,0,.024,.11,.064,.008,.25);
   block(black,0,-.03,.06,.014,.007,.082);block(black,0,-.006,.1,.014,.05,.007);block(edge,0,.002,.055,.009,.032,.008,.25);
   part(tube,0x3b3d3d,0,-.05,.17,.15,.07,.15,0,0,Math.PI/2);part(tube,black,0,-.05,.17,.158,.016,.158,0,0,Math.PI/2);for(const s of [-1,1]){part(tube,0x55595a,.037*s,-.05,.17,.12,.006,.12,0,0,Math.PI/2);part(tube,brass,.041*s,-.05,.17,.03,.008,.03,0,0,Math.PI/2)}
   barrel(steel,.091,.45,.042,.48);barrel(black,.044,.42,.032,.4);barrel(black,.091,.676,.056,.05);block(steel,0,.07,.62,.05,.07,.03);block(edge,0,.125,.66,.01,.022,.014)
  }
 }else if(type==='SSF launcher'){
  // The firing tube, a wooden heat guard, two grips, a flared tail and an optic on the left.
  const wood=0x8a4620,green=0x5c6138,pale=0x737848;
  barrel(green,0,.1,.088,1.1);barrel(wood,0,-.05,.106,.28);for(let i=0;i<5;i++)barrel(0x5d2c12,0,-.15+i*.05,.109,.007);
  for(const z of [.24,.64])barrel(pale,0,z,.1,.03);
  {const g=new T.CylinderGeometry(.074,.046,.17,12);part(g,green,0,0,-.52,1,1,1,-Math.PI/2);g.dispose();barrel(0x191a16,0,-.606,.13,.006)}
  soft(wood,0,-.1,-.01+.28,.04,.12,.05,.014,.2);block(steel,0,-.05,.27,.05,.03,.12);soft(wood,0,-.1,.47,.042,.12,.05,.014,0);block(steel,0,-.05,.47,.05,.03,.07);
  block(black,.07,.03,.2,.05,.04,.06);barrel(black,.07,.22,.05,.2,.085);barrel(0x1f4f66,.07,.322,.04,.004,.085);block(black,0,.07,.56,.014,.05,.014)
 }else if(type==='SSF rocket'){
  // Nose toward +Z: a pointed warhead, its collar and the motor.
  const cone=new T.CylinderGeometry(.006,.085,.25,12),tail=new T.CylinderGeometry(.085,.036,.1,12),green=0x6a6f3c;
  part(cone,green,0,0,.19,1,1,1,Math.PI/2);part(tail,0x565b30,0,0,.015,1,1,1,Math.PI/2);barrel(brass,0,.066,.174,.014);barrel(0x8b8f58,0,-.1,.066,.15);barrel(steel,0,-.18,.05,.03);barrel(edge,0,.316,.016,.02);
  cone.dispose();tail.dispose()
 }else if(type==='SSF magazine'){
  // Short steps of one curve, with pressed ribs.
  for(const [y,z,a] of [[-.008,.003,.06],[-.037,.008,-.1],[-.066,.016,-.24],[-.094,.027,-.38],[-.12,.041,-.5]]){
   block(0x53443a,0,y,z,.032,.04,.07,a);for(const s of [-1,1])for(const d of [-.016,.014])block(0x85705c,s*.0165,y,z+d,.003,.036,.01,a)
  }
  block(black,0,-.14,.054,.038,.014,.078,-.5)
 }else if(type==='Feed box'){
  soft(0x575732,0,0,0,.132,.168,.116,.024);
  for(const s of [-1,1]){
   for(const z of [-.037,.037])block(olive,s*.066,0,z,.008,.132,.009);
   block(black,s*.071,.055,0,.009,.034,.026);
   block(edge,s*.076,.061,0,.004,.006,.023)
  }
  block(olive,0,-.06,0,.14,.028,.12);
  block(0x383b25,0,.075,0,.141,.027,.12);
  for(let i=0;i<8;i++){
   const a=i*.245;
   const x=.002+.082*Math.sin(a),y=.078+.089*Math.cos(a);
   barrel(brass,y,-.028,.021,.077,x);
   barrel(0x936031,y,.019,.014,.022,x);
   barrel(black,y,-.033,.022,.015,x)
  }
 }else if(type==='Bandolier'||type==='Shell carrier'){
  const shells=type==='Shell carrier',tip=new T.CylinderGeometry(.5,0,1,7);
  const slim=new T.CylinderGeometry(.5,.5,1,7);
  for(const s of shells?[1]:[-1,1]){
   const count=shells?34:56;
   for(let i=0;i<count;i++){
    const {p,out,across,tilt}=shells?chestLoop(i/count,s):beltLink(i,s);
    // The two belts cross at the breastbone, one over the other.
    if(!shells&&s<0)p.addScaledVector(out,.013*Math.exp(-p.x*p.x/.0028));
    // A pack covers this stretch.
    const covered=p.z<-.1&&Math.abs(p.x)<.16&&p.y<.225;
    if(covered&&i%2)continue;
    const scale=shells?1:.69,diam=shells?.032:.019;
    const at=(offset,up=0)=>[p.x+across.x*offset*scale+out.x*up,p.y+across.y*offset*scale+out.y*up,p.z+across.z*offset*scale+out.z*up];
    const round=(g,c,h,d,offset)=>part(g,c,...at(offset),d*scale,h*scale,d*scale,tilt.x,tilt.y,tilt.z);
    const web=(c,w,h,d,up)=>block(c,...at(0,up),w,h,d,tilt.x,tilt.y,tilt.z);
    web(black,shells?.033:.024,.031,.009,-.009);
    // Shotgun shells ride on the front only. The rest is plain webbing.
    if(covered||shells&&(i<2||i>12))continue;
    if(shells&&i===9){
     web(steel,.046,.054,.023,0);web(black,.023,.035,.007,.013);continue
    }
    if(shells&&(i===8||i===10))continue;
    const shape=shells?tube:slim;
    round(shape,shells?0xc03926:0xe0ad58,.074,diam,0);
    round(shape,shells?brass:0xffda84,.012,diam+.003,.036);
    if(shells){round(tube,0xffda84,.004,diam+.004,.042);round(tube,0x836239,.002,.012,.045)}
    else round(tip,0xac5e32,.029,.015,-.051);
    round(shape,black,shells?.048:.016,diam+.003,-.002)
   }
  }
 }else if(type==='Knee guard'){
  soft(0x433923,0,.01,-.087,.164,.194,.068,.029);
  soft(0x272b25,0,.01,-.114,.141,.156,.055,.026);
  soft(0x6b684a,0,.009,-.132,.124,.121,.044,.021);
  for(const s of [-1,1]){
   part(tube,0x51462c,0,.016+s*.062,0,.202,.032,.2);
   for(const t of [-1,1])part(tube,0xb99555,s*.053,.01+t*.059,-.141,.012,.006,.012,Math.PI/2);
   block(0x434330,0,.01+s*.021,-.155,.078,.007,.005)
  }
 }else if(type==='Carbine catch'){
  // The rig faces +Z, so the shooter's right is negative X.
  soft(steel,-.021,0,.062,.011,.016,.145,.003);
  for(const s of [-1,1])for(const z of [.02,.107])part(tube,edge,s*.025,0,z,.009,.005,.009,0,0,Math.PI/2);
  const hook=new T.CatmullRomCurve3([[-.017,0],[-.035,-.004],[-.053,-.004],[-.061,.002]].map(([x,z])=>V(x,z,0)));
  const lip=new T.TubeGeometry(hook,9,.006,8,false);
  part(lip,edge,0,0,0,1,1.4,1);lip.dispose();
  part(tube,edge,-.060,0,.002,.012,.016,.012);
 }else if(type==='M1911'||type==='M1911 slide'){
  // Side profiles in grip space. Keep the slide separate for recoil and reloads.
  const blue=0x516073,frame=0x394452,highlight=0x91a1af;
  function profile(c,width,path,x=0){
   const shape=new T.Shape(path.map(([z,y])=>new T.Vector2(-z,y)));
   const g=new T.ExtrudeGeometry(shape,{depth:width,bevelThickness:.0013,bevelSize:.0013,bevelSegments:1});
   g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
   part(g,c,x-width/2,0,0,1,1,1,0,Math.PI/2);g.dispose()
  }
  if(type==='M1911 slide'){
   soft(blue,0,.066,.057,.043,.043,.275,.005);
   barrel(blue,.076,.057,.041,.274);
   block(highlight,0,.088,.056,.037,.002,.268);
  block(frame,0,.09,.036,.031,.004,.057);
   block(black,0,.097,-.063,.041,.012,.016);
   block(black,0,.099,.177,.006,.01,.012);
   block(steel,.021,.079,.017,.004,.022,.056);
   for(const sign of [-1,1]){
    for(let i=0;i<11;i++)block(0x222935,sign*.0218,.066,-.069+i*.0046,.002,.035,.002,.14);
    block(highlight,sign*.022,.049,.083,.001,.0016,.216)
   }
   barrel(frame,.043,.157,.035,.074);
   barrel(steel,.043,.195,.027,.003)
  }else{
   profile(frame,.038,[[.124,.046],[-.079,.046],[-.097,.056],[-.111,.054],[-.105,.043],[-.072,.027],[-.056,.005],[-.062,-.031],[-.091,-.116],[-.008,-.136],[.018,-.043],[.026,-.025],[.028,.009],[.069,.019],[.124,.019]]);
   barrel(frame,.035,.096,.037,.066);
   barrel(highlight,.071,.14,.032,.121);
   barrel(0x0b1015,.071,.201,.021,.002);
   // Rounded trigger bow and curved trigger.
   profile(steel,.018,[[.092,.026],[.088,.014],[.085,-.015],[.076,-.026],[.06,-.03],[.022,-.029],[.016,-.041],[.011,-.022],[.061,-.024],[.075,-.02],[.08,-.012],[.08,.012],[.068,.02]]);
   profile(black,.011,[[.041,.021],[.035,.007],[.036,-.004],[.044,-.014],[.037,-.013],[.026,-.003],[.027,.019]]);
   profile(steel,.016,[[-.066,.04],[-.089,.084],[-.101,.087],[-.097,.075],[-.082,.042]]);
   for(const sign of [-1,1]){
    const x=sign*.022;
    soft(0x231f1f,x,-.055,-.034,.009,.133,.058,.004,.29);
    for(let j=-8;j<=8;j++){
     const y=-.055+j*.007;
     block(0x403a36,sign*.0266,y,-.034+j*.0021,.0015,.0016,.052,.29)
    }
    for(const y of [-.099,-.012]){
     const z=-.034+(y+.055)*.295;
     part(tube,highlight,sign*.028,y,z,.012,.003,.012,0,0,Math.PI/2);
     block(black,sign*.03,y,z,.001,.0018,.009,-.57)
    }
    part(tube,black,x,.009,.015,.013,.006,.013,0,0,Math.PI/2);
    soft(steel,x,.036,-.004,.008,.011,.06,.002);
    soft(steel,x,.037,-.067,.009,.012,.033,.002,-.14)
   }
  }
 }else if(type==='Tool pack'){
  for(const side of [-1,1]){
   block(0xca6229,.195+side*.02,.139,-.211,.018,.114,.021,0,0,-side*.21);
   block(steel,.195+side*.009,.075,-.211,.013,.058,.018,0,0,side*.27)
  }
  block(edge,.195,.091,-.211,.033,.024,.026);
  const canvas=0x41463f,seam=0x252a29,web=0x716452,zip=0x909186;
  soft(canvas,0,.067,-.193,.351,.43,.176,.049);
  soft(seam,0,.067,-.249,.362,.421,.055,.024);
  soft(canvas,0,.071,-.26,.343,.404,.069,.032);
  // Two gusseted compartments with piping and separate zipper pulls.
  for(const y of [-.022,.162]){
   soft(seam,0,y,-.306,.322,.171,.092,.038);
   soft(0x53554a,0,y,-.321,.305,.154,.086,.035);
   block(zip,.112,y+.066,-.35,.016,.017,.019);
   block(black,.117,y+.045,-.36,.012,.042,.009,0,0,.23)
  }
  soft(0x947653,0,.18,-.365,.111,.041,.008,.004);
  for(const x of [-.033,0,.033])block(seam,x,.18,-.37,.021,.012,.004);
  for(const s of [-1,1]){
   soft(seam,s*.181,-.021,-.189,.071,.209,.138,.029);
   for(const y of [-.063,.047]){
    block(web,s*.188,y,-.196,.058,.029,.177);
    block(black,s*.219,y,-.186,.012,.044,.062);
    block(zip,s*.226,y,-.186,.004,.018,.024)
   }
   block(web,s*.064,.295,-.182,.025,.068,.031,0,0,s*.22);
   part(tube,black,s*.184,.12,-.193,.025,.172,.025);
   part(tube,0xe48327,s*.184,.177,-.193,.036,.083,.036)
  }
  soft(seam,0,.322,-.182,.133,.03,.037,.014);
  for(const x of [-.093,-.031,.031,.093]){
   part(tube,black,x,-.006,-.368,.022,.158,.022);
   part(tube,0xe68a31,x,.043,-.368,.026,.04,.026)
  }
  for(const y of [-.058,.009])block(web,0,y,-.38,.273,.026,.013);
  for(const x of [-.125,-.062,0,.062,.125])block(seam,x,-.024,-.386,.009,.096,.008)
 }else if(type==='Trail pack'||type==='Dispatch case'){
  const scout=type==='Trail pack',bag=scout?0x55552f:0x6b3920,flap=scout?0x79774a:0xa35d2e;
  soft(bag,0,.061,-.177,.344,.253,.14,.043);
  soft(flap,0,.146,-.199,.355,.124,.123,.035);
  for(const side of [-1,1]){
   const x=side*.105;
   block(0x49351e,x,.072,-.258,.029,.21,.012);
   block(brass,x,.076,-.268,.039,.038,.01);
   block(bag,x,.076,-.275,.025,.022,.005);
   // Continue the shoulder webbing to the flap and fasten it under the buckle.
   block(0x49351e,x,.218,-.164,.042,.023,.105,.47,0,side*.12);
   block(0xc6934c,x,.228,-.164,.034,.009,.104,.47,0,side*.12);
   block(0x49351e,x,.184,-.223,.03,.024,.083,.55);
   block(0x49351e,x,.15,-.255,.03,.055,.014)
  }
  if(scout){
   soft(0x837943,0,-.04,-.241,.169,.095,.073,.023);
   for(let i=-1;i<=1;i++)block(olive,0,-.042+i*.024,-.279,.152,.014,.008);
   part(tube,olive,.184,.011,-.17,.079,.159,.079);
   part(tube,black,.184,.103,-.17,.047,.033,.047)
  }else{
   const strap=[[.144,.237,.133],[.145,.19,.172],[.106,.144,.19],[.018,.072,.198],[-.083,-.004,.184],[-.16,-.069,.158],[-.201,-.105,.096],[-.212,-.108,0],[-.174,-.062,-.139]];
   for(const [w,d,c] of [[.022,0,0x3c2014],[.018,.002,bag]]){
    panel(strap.map(([x,y,z],i)=>{
     const dx=i<2?w:i<5?w*.65:0,dy=i<2?0:i<5?w*.76:w;
     return [x-dx,y+dy,z+d,x+dx,y-dy,z+d]
    }),c)
   }
   block(brass,.105,.144,.194,.048,.034,.01,0,0,-.82);
   block(bag,.105,.144,.2,.031,.018,.005,0,0,-.82);
   block(brass,0,.106,-.268,.043,.038,.009);
   block(steel,0,.105,-.274,.011,.017,.006)
  }
 }else if(type==='Ammunition frame'){
  block(0x413e27,0,.047,-.157,.345,.39,.098);
  for(const y of [-.044,.149]){
   block(olive,0,y,-.231,.374,.164,.16);
   block(0x999056,0,y+.076,-.231,.389,.031,.176);
   for(const x of [-.119,.119]){
    block(0x433427,x,y,-.321,.034,.192,.015);
    block(edge,x,y+.036,-.332,.046,.045,.008);
    block(steel,x,y+.036,-.338,.029,.024,.006)
   }
   for(let j=0;j<3;j++)block(0xd4bb69,0,y+.018-.019*j,-.313,.103-.022*j,.009,.006)
  }
  for(const s of [-1,1])for(const y of [-.044,.149]){
   const x=s*.19;
   block(steel,x,y+.024,-.231,.012,.08,.059);
   block(edge,x+s*.006,y+.053,-.231,.009,.018,.071);
   block(black,x+s*.006,y+.013,-.231,.009,.028,.039);
   for(const z of [-.286,-.176])block(0x90864e,x,y-.008,z,.009,.113,.012);
   block(0x504a2c,s*.069,y,-.313,.009,.119,.007)
  }
 }else if(type==='Field radio'){
  // A manpack set: the steel case on a frame, its dials on top, a whip aerial and the coiled cord over the shoulder.
  const green=0x56603a,dark=0x3d4529;
  block(green,0,.05,-.235,.31,.4,.15);block(dark,0,-.085,-.24,.325,.13,.165);block(0x69744a,0,.262,-.235,.325,.03,.165);
  for(const y of [.03,.1,.17])block(dark,0,y,-.313,.25,.016,.01);for(const s of [-1,1]){block(edge,s*.12,-.015,-.325,.04,.06,.012);block(0x7c6f43,s*.11,.05,-.15,.045,.42,.03);block(steel,s*.168,.12,-.235,.014,.24,.03)}
  for(const [x,c] of [[-.1,black],[-.04,0xf09141],[.02,black]])part(tube,c,x,.29,-.25,.04,.035,.04);block(0xffd98a,-.04,.281,-.2,.09,.008,.03);
  part(tube,black,.115,.31,-.27,.035,.08,.035);part(tube,black,.115,.7,-.27,.011,.78,.011);part(tube,0xff8b34,.115,1.08,-.27,.022,.07,.022);
  for(let i=0;i<9;i++)part(tube,black,.15-.004*i,.25-.012*Math.abs(i-4),-.17+.022*i,.026,.012,.026,1.2)
 }else if(type==='Rocket carrier'){
  soft(olive,.019,.04,-.199,.274,.416,.122,.038);
  for(const x of [-.044,.083]){
   part(tube,0x524d30,x,.042,-.27,.124,.514,.124);
   part(tube,0x978550,x,.303,-.27,.132,.046,.132);
   part(tube,steel,x,-.206,-.27,.13,.044,.13);
   part(tube,0xd3a244,x,.24,-.27,.126,.024,.126)
  }
  for(const y of [-.085,.151]){
   block(0x43392c,.018,y,-.262,.278,.045,.155);
   block(edge,.018,y,-.346,.061,.046,.013);
   block(steel,.018,y,-.355,.04,.028,.007)
  }
 }else if(type==='Aid satchel'){
  // The sling runs from the right shoulder down to a bag behind the left hip, clear
  // of the belt pouches, the radio and the arms, and up behind the pack.
  for(let i=0;i<30;i++){
   const {p,tilt}=chestLoop(i/30,-1);
   
   block(0x6d4d2a,p.x,p.y,p.z,.038,.034,.006,tilt.x,tilt.y,tilt.z);
   block(0x94703f,p.x,p.y,p.z,.039,.024,.0085,tilt.x,tilt.y,tilt.z)
  }
  // Two drops with brass rings carry the bag on the back of his hip, behind the radio.
  const turn=2.42,sx=Math.sin(turn),cx=Math.cos(turn),at=(u,y,o)=>[.126+u*cx+o*sx,y,-.136-u*sx+o*cx];
  for(const s of [-1,1]){
   const [x,y,z]=s>0?[.182,.028,-.079]:[.190,.022,-.066],a=at(s*-.050,-.152,0),d=[a[0]-x,a[1]-y,a[2]-z],l=Math.hypot(...d);
   const lean=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(Y,new T.Vector3(...d).divideScalar(l)).multiply(new T.Quaternion().setFromAxisAngle(Y,turn))),mid=[0,1,2].map(i=>[x,y,z][i]+d[i]/2);
   block(0x6d4d2a,...mid,.034,l+.02,.008,lean.x,lean.y,lean.z);block(0x94703f,...mid,.022,l+.02,.011,lean.x,lean.y,lean.z);
   block(0xd9a348,a[0],a[1]+.012,a[2],.040,.018,.016,0,turn)
  }
  soft(0xb09663,...at(0,-.228,0),.150,.140,.080,.024,0,turn);
  soft(0xc2a873,...at(0,-.192,.007),.158,.076,.082,.022,0,turn);
  block(0xffe8bb,...at(0,-.220,.045),.088,.088,.010,0,turn);
  block(0xb02219,...at(0,-.220,.052),.023,.069,.005,0,turn);
  block(0xb02219,...at(0,-.220,.052),.069,.023,.005,0,turn)
 }else if(type==='Canvas roll'){
  const roll=(x,d,len,c)=>part(tube,c,x,.251,-.178,d,len,d,0,0,Math.PI/2);
  roll(0,.142,.355,0xaf9157);
  soft(0x937139,0,.268,-.245,.349,.032,.014,.007);
  for(const s of [-1,1]){
   roll(.109*s,.15,.032,0x534429);
   roll(.176*s,.139,.014,0x947541);
   for(let i=0;i<5;i++)roll(s*(.184+i*.0015),.121-.022*i,.003,i%2?0x796038:0xbc9958);
   block(0xbda272,.109*s,.268,-.256,.046,.049,.009);
   block(0x423625,.109*s,.268,-.262,.029,.031,.006);
   block(0xbda272,.109*s,.267,-.266,.034,.007,.003);
   block(0x534429,.109*s,.224,-.251,.027,.05,.008,.28)
  }
 }else{
  const tan=0xba8d54,light=0xd1ab71,leather=0x724628;
  soft(tan,0,.024,-.216,.411,.398,.203,.058);
  soft(0x9e7446,0,.012,-.309,.371,.319,.068,.031);
  soft(light,0,.169,-.258,.415,.139,.183,.051);
  soft(0xc59860,0,.123,-.338,.38,.067,.043,.019);
  for(const s of [-1,1]){
   const x=s*.146;
   soft(tan,s*.205,-.01,-.216,.089,.228,.146,.033);
   soft(light,s*.206,.077,-.218,.092,.064,.154,.024);
   block(leather,x,.027,-.356,.032,.329,.016);
   block(leather,x,.227,-.24,.032,.018,.15);
   block(brass,x,.06,-.368,.05,.054,.011);
   block(leather,x,.06,-.375,.032,.034,.006);
   block(brass,x,.059,-.38,.035,.007,.004);
   for(let j=0;j<8;j++)block(0xecd1a0,x,.207-j*.017,-.366,.005,.008,.004)
  }
  soft(0xf5e7c9,0,-.015,-.354,.236,.23,.025,.011);
  block(0xc8231a,0,-.015,-.369,.194,.066,.008);
  block(0xc8231a,0,-.015,-.37,.066,.194,.008)
 }
 const geom=new T.BufferGeometry();
 for(const [name,data,size] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])geom.setAttribute(name,new T.Float32BufferAttribute(data,size));
 geom.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.69});
 if(rifle||type==='Field harness'||type==='Dispatch case')mat.side=T.DoubleSide;
 if(rifle||['Trail pack','Dispatch case','Ammunition frame','Aid satchel','Rocket carrier','Field radio','Field pack','Tool pack','Canvas roll','Field harness'].includes(type)){
  const n=128,bytes=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
   const grain=Math.sin(i*375.3)*4191.47;
   const tone=180+((i%2)^((i>>7)%2))*31+Math.floor(44*(grain-Math.floor(grain)));
   bytes.set([tone,tone,tone,255],4*i)
  }
  const weave=mat.map=new T.DataTexture(bytes,n,n,T.RGBAFormat);
  weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.generateMipmaps=true;
  weave.minFilter=T.LinearMipMapLinearFilter;weave.magFilter=T.LinearFilter;weave.needsUpdate=true
 }
 const mesh=new T.Mesh(geom,mat);mesh.name=type;mesh.receiveShadow=true;
 // Straps and catches lie against the body or gun, whose shadow already covers theirs.
 mesh.castShadow=!['Rifle harness','Gunner harness','Carbine catch','M1911 slide','Spectacles'].includes(type);
 equipmentCache.set(type,mesh);return mesh.clone()
}
function fieldHelmetCloth(ground='#858256',blots=['#585736','#a59869','#454832','#73764c']){
 const c=document.createElement('canvas');c.width=256;c.height=128;
 const ctx=c.getContext('2d');ctx.fillStyle=ground;ctx.fillRect(0,0,256,128);
 // Keep cosmetic variation independent of the combat random stream.
 for(let i=0;i<950;i++){
  const patch=i<70;
  ctx.fillStyle=patch?blots[i%4]:i%2?'#fff6cc25':'#191e1326';
  ctx.beginPath();ctx.arc(i*113%256,i*i*17%127,patch?5+i%13:1,0,Math.PI*2);ctx.fill()
 }
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;
 return new T.MeshStandardMaterial({map,roughness:1})
}
// Headgear for the Engineer: 'helmet', 'cap' or 'band'.
const engineerLook='cap';
function softHat(u,hat,look){
 const hair=crewCut(false,true);hair.scale.set(1.02,1,1.05);u.bones.head.add(hair);if(look==='cap')hat.rotation.x=-.085;
 const cap=look==='cap',steel=0x2b2d2a,canvas=0x77765b,taper=new T.CylinderGeometry(.47,.5,1,20);
 const goggles=(y,z,tilt)=>{
  for(const s of [-1,1]){
   const eye=new T.Group();eye.position.set(s*.036,y,z);eye.rotation.set(tilt,s*.3,0);hat.add(eye);
   const ring=(d,r,h,c)=>{prop(0,d,0,r,r,h,c,pole,eye).rotation.x=Math.PI/2};
   ring(-.004,.064,.022,0x5a4024);ring(.009,.058,.010,0x9a8a62);ring(.0125,.046,.006,0x1f3b3a);
   prop(-.009*s,.0165,.009,.012,.002,.012,0x9cc7b8,box,eye).rotation.z=.6
  }
  prop(0,z+.008,y,.022,.012,.012,0x9a8a62,box,hat)
 };
 if(cap){
  const cloth=engineerKit.cloth??=fieldHelmetCloth();
  for(const [y,w,d,h] of [[.158,.208,.224,.046],[.194,.212,.228,.036]])prop(0,.004,y,w,d,h,canvas,taper,hat).material=cloth;
  prop(0,.004,.216,.203,.218,.010,canvas,new T.CylinderGeometry(.44,.5,1,20),hat).material=cloth;
  prop(0,.004,.139,.214,.231,.009,0x47472b,taper,hat);
  const peak=sculpt(38);
  for(let i=-8;i<8;i++){
   const at=(j,t,h)=>{const a=j/8;return new T.Vector3(j*(.0106+.001*t),.143-.012*t-.017*a*a*(.35+t)+h,.112*Math.sqrt(1-.62*a*a)+t*(.066-.030*a*a))};
   for(const [a,b,c] of [[0,.86,0x7d7a4e],[.86,1,0x5b5a36]])peak.quad(at(i,a,0),at(i,b,0),at(i+1,b,0),at(i+1,a,0),c);
   peak.quad(at(i,1,0),at(i,1,-.008),at(i+1,1,-.008),at(i+1,1,0),0x393825);
   peak.quad(at(i,0,-.008),at(i+1,0,-.008),at(i+1,1,-.008),at(i,1,-.008),0x3b3a24)
  }
  peak.mesh(hat);
  prop(0,.004,.181,.223,.240,.017,0x3a2d1c,taper,hat);goggles(.183,.121,-.12)
 }else{
  // A faded band knotted behind, over cropped hair.
  prop(0,.004,.137,.209,.232,.026,0x5d6233,pole,hat).rotation.x=-.07;
  prop(0,.004,.137,.2105,.2335,.004,0x3b3f20,pole,hat).rotation.x=-.07;
  prop(0,-.121,.115,.030,.020,.028,0x4c5129,ball,hat);
  for(const s of [-1,1])prop(s*.017,-.134,.072,.019,.006,.082,0x5d6233,box,hat).rotation.set(.16,0,s*.22);
  goggles(.153,.112,-.42)
 }
 // Hearing protectors on a wire band, worn with either.
 for(const s of cap?[-1,1]:[]){
  prop(.108*s,-.010,.098,.030,.074,.084,steel,ball,hat);prop(.119*s,-.010,.098,.024,.060,.068,0x686848,ball,hat);
  prop(.119*s,-.010,.150,.007,.012,.070,steel,box,hat)
 }
}
function engineerKit(u){
 removeHelmet(u);
 const helmet=new T.Group(),steel=0x272a28,canvas=0x77765b;
 u.bones.head.add(helmet);
 if(u.body&&engineerLook!=='helmet')softHat(u,helmet,engineerLook);
 else{
 const dome=new T.SphereGeometry(.13,14,6,0,2*Math.PI,0,1.69);
 const shell=prop(0,-.012,.148,1,1.16,.88,canvas,dome,helmet);
 shell.material=engineerKit.cloth??=fieldHelmetCloth();
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7;
  prop(.131*Math.sin(a),.155*Math.cos(a)-.009,.157,.026,.013,.035,i%2?0x88734c:0x605b3f,box,helmet).rotation.y=a
 }
 prop(0,-.009,.154,.269,.318,.023,0x444934,pole,helmet);
 const peak=sculpt(38);
 for(let i=-8;i<8;i++){
  const at=(j,t,h)=>new T.Vector3(j*.0125,.143-.019*t-.01*(j/8)**2+h,.079+t*(.089-.053*(j/8)**2));
  peak.quad(at(i,0,0),at(i,1,0),at(i+1,1,0),at(i+1,0,0),canvas);
  peak.quad(at(i,1,0),at(i,1,-.009),at(i+1,1,-.009),at(i+1,1,0),0x393825);
  peak.quad(at(i,0,-.009),at(i+1,0,-.009),at(i+1,1,-.009),at(i,1,-.009),0x535335)
 }
 peak.mesh(helmet);
 for(const s of [-1,1]){
  // The fabric skirt tapers above padded hearing protectors.
  prop(.103*s,-.036,.127,.06,.169,.117,canvas,ball,helmet).material=shell.material;
  prop(.119*s,-.016,.096,.048,.116,.106,steel,ball,helmet);
  prop(.135*s,-.016,.096,.037,.095,.085,0x686848,ball,helmet);
  prop(.151*s,-.016,.096,.012,.055,.051,0x454733,ball,helmet);
  prop(.139*s,-.028,.135,.009,.014,.082,steel,box,helmet).rotation.x=-.27;
  prop(.086*s,.108,.174,.032,.024,.038,0x534f3a,box,helmet);
  prop(.09*s,.121,.176,.012,.013,.012,0xb6a17a,ball,helmet);
  prop((u.slim?.093:.099)*s,u.slim?.027:.049,.073,u.slim?.007:.014,u.slim?.022:.026,.139,0x534a33,box,helmet).rotation.x=u.slim?-.4:-.48;
  }
 }
 for(const side of ['shin.L','shin.R'])u.bones[side].add(equipment('Knee guard'));
 if(!kids)u.bones.chest.add(equipment('Shell carrier'));
 batchParts(helmet);
 if(kids)return;
 const old=u.carbine,g=new T.Group();g.name='Pump shotgun';
 g.position.copy(old.position);g.quaternion.copy(old.quaternion);
 old.parent.add(g);old.parent.remove(old);u.carbine=g;
 const tube=(z,y,r,d,c,parent=g)=>prop(0,z,y,r,r,d,c,pole,parent).rotation.x=Math.PI/2;
 prop(0,-.17,-.008,.062,.236,.098,0x33302b,box,g).rotation.x=-.16;
 prop(0,-.286,-.027,.068,.024,.124,steel,box,g).rotation.x=-.16;
 prop(0,-.016,.03,.054,.168,.059,steel,box,g).rotation.x=-.32;
 prop(0,.066,-.032,.014,.082,.007,steel,box,g);prop(0,.107,-.006,.014,.007,.055,steel,box,g);
 prop(0,.057,.004,.009,.008,.034,0x686864,box,g).rotation.x=.25;
 prop(0,.125,.064,.062,.239,.091,steel,box,g);
 prop(-.032,.146,.079,.006,.092,.033,0x686864,box,g);
 prop(.032,.148,.077,.004,.098,.034,0x101113,box,g);
 prop(.035,.15,.077,.004,.077,.025,0x898780,box,g);
 for(const s of [-1,1]){
  for(const z of [.048,.205])prop(.032*s,z,.051,.005,.011,.011,0x101114,pole,g).rotation.z=Math.PI/2;
  prop(s*.031,-.18,.003,.004,.125,.05,0x242423,box,g).rotation.x=-.16
 }
 for(let i=0;i<7;i++)prop(0,-.295,-.069+i*.014,.069,.017,.007,0x191b1b,box,g);
 prop(0,.425,.113,.012,.433,.009,0x323333,box,g);
 tube(.443,.091,.041,.486,steel);
 tube(.426,.044,.036,.45,0x444442);
 tube(.687,.091,.032,.004,0x080806);
 prop(0,.647,.069,.054,.031,.093,steel,box,g);
 prop(0,.666,.117,.008,.013,.013,0xffad66,box,g);
 const slide=u.foreEnd=new T.Group();g.add(slide);slide.position.z=.365;
 tube(0,.042,.073,.202,0x27231f,slide);
 for(let i=-5;i<=5;i++)tube(.016*i,.042,.079,.008,0x48433a,slide);
 batchParts(slide);batchParts(g);
 u.mag=new T.Object3D();u.mag.position.set(0,.136,-.02);g.add(u.mag);
 u.muzzle=new T.Object3D();u.muzzle.position.set(0,.091,.69);g.add(u.muzzle)
}
function bazookaKit(u){
 const g=new T.Group(),olive=0x85804a,edge=0x575735,steel=0x35362c;
 u.carbine.parent.remove(u.carbine);
 u.bones.chest.add(g);u.carbine=g;g.name='Bazooka';
 const part=(x,z,y,w,d,h,c=olive)=>prop(x,z,y,w,d,h,c,box,g);
 const tube=(z,r,len,c,geo=pole)=>prop(0,z,0,r,r,len,c,geo,g).rotation.x=Math.PI/2;
 const pipe=new T.CylinderGeometry(.5,.5,1,20,1,true);
 tube(.38,.111,1.42,olive,pipe);
 tube(.38,.095,1.41,0x171810,new T.CylinderGeometry(.5,.5,1,20));
 for(const z of [-.316,-.15,.13,.52,.64,1.075])tube(z,.121,.026,edge,pipe);
 for(const z of [-.155,.135,.645]){
  part(0,z,.061,.041,.025,.012,steel);
  for(const x of [-.012,.012])prop(x,z,.069,.009,.009,.005,0xb6a77b,pole,g)
 }
 for(const z of [.932,.958])tube(z,.113,.008,0xbca56b,pipe);
 part(0,0,-.059,.081,.17,.023,steel);
 for(const z of [.29,.48]){
  part(0,z,-.078,.052,.076,.065,edge);
  part(0,z,-.146,.047,.057,.127,steel).rotation.x=-.15;
  part(0,z+.009,-.207,.055,.064,.014,edge)
 }
 part(0,.358,-.121,.018,.093,.014,steel);
 part(0,.398,-.092,.018,.015,.07,steel);
 // Pressed shield, with a real opening on the sight line.
 const plate=new T.Shape();
 plate.moveTo(-.109,-.065);plate.lineTo(-.109,.18);plate.quadraticCurveTo(-.109,.218,-.068,.218);
 plate.lineTo(.21,.218);plate.quadraticCurveTo(.26,.218,.26,.16);
 plate.lineTo(.26,-.111);plate.lineTo(.208,-.157);plate.lineTo(.076,-.157);plate.lineTo(.063,-.065);plate.closePath();
 const port=new T.Path();port.moveTo(.062,.068);port.lineTo(.136,.068);port.lineTo(.136,.16);port.lineTo(.062,.16);port.closePath();
 plate.holes.push(port);
 prop(0,.58,0,1,1,1,olive,new T.ExtrudeGeometry(plate,{depth:.012,bevelThickness:.004,bevelSize:.005,bevelSegments:1}),g);
 for(const z of [.573,.6]){
  for(const x of [.054,.144])part(x,z,.114,.012,.01,.115,edge);
  for(const y of [.06,.168])part(.099,z,y,.103,.01,.012,edge);
  for(const s of [-1,1]){
   part(.075+s*.144,z,.031,.012,.012,.21).rotation.z=-s*.28;
   for(const h of [-.03,.177])prop(.075+s*.151,z,h,.015,.014,.015,steel,ball,g)
  }
 }
 part(.057,1.01,.044,.124,.031,.022,edge);
 for(const x of [.063,.135])part(x,1.01,.1,.009,.014,.115,steel);
 part(.099,1.01,.158,.081,.014,.008,steel);
 part(.099,1.01,.08,.009,.012,.069,steel);
 part(.099,1.01,.116,.011,.014,.012,ivory);
 prop(0,-.339,0,1,1,1,edge,new T.TorusGeometry(.092,.006,5,20),g);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  part(.074*Math.cos(a),-.335,.074*Math.sin(a),.039,.016,.008,edge).rotation.z=a
 }
 batchParts(g);
 u.muzzle=new T.Object3D();u.muzzle.position.z=1.09;g.add(u.muzzle);
 const round=u.mag=new T.Group();round.name='AT round';round.visible=false;g.add(round);
 for(const [z,r,len,c,geo] of [[0,.071,.21,edge],[-.125,.044,.089,steel],[-.16,.069,.021,olive],[.072,.073,.024,0xe1ac42],[.144,.071,.08,olive,leaf]]){
  prop(0,z,0,r,r,len,c,geo||pole,round).rotation.x=Math.PI/2
 }
 batchParts(round);
 g.position.set(-.266,.367,0);g.rotation.set(.24,.59,0,'YXZ')
}
function bazookaPose(u,remember){
 const gun=u.carbine,r=u.reload,round=u.mag;
 const t=r?(clock-r.start)/r.duration:0;
 const ease=(a,b)=>smooth((t-a)/(b-a));
 const lower=ease(.025,.33)*(1-ease(.76,1));
 const ready=smooth(u.raise/.133),low=smooth(u.kneel||0);
 // Keep the muzzle above ground when reloading on one knee.
 gun.rotation.set(.24*(1-ready)*(1-lower)+(1.19-.54*low)*lower,.59-(.47-.19*low)*lower,0,'YXZ');
 gun.position.set(-.286+.036*lower,.384-(.284-.045*low)*lower,.411*lower);
 gun.position.y+=.056*Math.sin(lower*Math.PI);
 const hand=localPoint(gun,V(-.052,.24,-.16));
 // The left fist closes round the upright front grip, thumb on top.
 const up=new T.Vector3(0,.989,-.149),reach=new T.Vector3(-.55,0,.835);
 reach.addScaledVector(up,-reach.dot(up)).normalize();
 const fist=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(up,reach,up.clone().cross(reach)));
 const support=new T.Vector3(0,-.150,.481).sub(new T.Vector3(0,.085,-.03).applyQuaternion(fist)).lerp(V(.151,.174,-.03),lower);
 reachLeft(u,remember,localPoint(gun,support),1,V(.73,.52*lower,-1));
 const fore=u.bones['hand.L'];
 fore.quaternion.slerp(fore.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(gun.getWorldQuaternion(new T.Quaternion())).multiply(fist),1-lower);
 const outside=localPoint(u.bones.chest,V(-.54,.32,-.13));
 const align=ease(.26,.48),seat=ease(.51,.72);
 const lift=.052*Math.sin(align*Math.PI);
 round.visible=t>=.235&&t<.725;
 if(u.loaded)u.loaded.visible=u.ammo>0||t>=.725;
 if(round.visible){
  const center=outside.clone().lerp(localPoint(gun,V(0,-.54+.379*seat)),align);
  center.y+=lift;
  round.position.copy(gun.worldToLocal(center));
  round.rotation.x=-.34*(1-align)
 }
 const palm=hand.clone().lerp(localPoint(u.bones.chest,V(-.5,.21,.08)),ease(.06,.19));
 palm.lerp(outside,ease(.19,.25));
 palm.lerp(localPoint(gun,V(-.064,-.604+.266*seat,-.016)),align);
 palm.y+=lift;
 palm.lerp(localPoint(u.bones.chest,V(-.51,.38,.13)),ease(.72,.82));
 palm.lerp(hand,ease(.82,.98));
 reachLeft(u,remember,palm,1,V(-1,0,-.65),'R');
 if(r&&t>=.7&&!r.seat){r.seat=true;report('seat',u.p,'gunner')}
 if(r&&t>=1-1e-7){u.reload=null;u.ammo=1}
}
// The Medic's hands. The Rifleman's are molded round a rifle, so a pistol gets its
// own pair: the right hand grips, then the left cups over it. All four shapes ride
// on the wrists, and `medicHands` shows the two that match what he is doing.
// Shapes are lofted in the pistol's grip space, in thousandths, +X to his left.
// They are cut in flat planes with straight, tapering fingers, like the hands of the people he meets.
const palmCut=[25,60,120,155,205,240,300,335],fingerCut=[0,62,118,180,238,302];
function handLoft(out,rows,palm){
 // Each row is a center, half the thickness, half the width and the way the back of it faces.
 const cut=palm?palmCut:fingerCut,n=cut.length,p=rows.map(r=>handPoint(r)),lengths=[0],rings=[];
 for(let i=1;i<p.length;i++)lengths.push(lengths[i-1]+p[i].distanceTo(p[i-1]));
 const total=lengths[p.length-1],dir=new T.Vector3(),back=new T.Vector3(),side=new T.Vector3();
 rows.forEach((r,i)=>{
  dir.copy(p[Math.min(i+1,p.length-1)]).sub(p[Math.max(i-1,0)]).normalize();
  back.set(r[5],r[6],r[7]);back.addScaledVector(dir,-back.dot(dir)).normalize();side.crossVectors(dir,back);
  rings.push(cut.map(d=>{const a=d*Math.PI/180,k=palm?1/(Math.abs(Math.cos(a))**2.6+Math.abs(Math.sin(a))**2.6)**(1/2.6):1.06;return p[i].clone().addScaledVector(back,r[3]*Math.sin(a)*k).addScaledVector(side,-r[4]*Math.cos(a)*k).multiplyScalar(.001)}))
 });
 facetRings(out,rings,cut,lengths.map(l=>l/total),palm)
}
// Rings of points into flat faces. No two faces share a point, so each keeps its own plane.
const handCell=(palm,d,v)=>{const [x,w,y,h]=palm?[880,126,686,72]:[447,126,956,62];return [(x+w*d/360)/1024,(y+h*v)/1024]};
function facetRings(out,rings,cut,along,palm){
 const n=cut.length,put=(p,d,v)=>{out.pos.push(p.x,p.y,p.z);out.uv.push(...handCell(palm,d,v));out.ids.push(out.pos.length/3-1)};
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
  const k=(j+1)%n,d=j===n-1?(cut[j]+cut[0]+360)/2%360:(cut[j]+cut[k])/2,a=rings[i],b=rings[i+1],v=along[i],w=along[i+1];
  put(a[j],d,v);put(a[k],d,v);put(b[k],d,w);put(a[j],d,v);put(b[k],d,w);put(b[j],d,w)
 }
 for(const [r,turn,v] of [[rings[0],0,0],[rings[rings.length-1],1,1]])for(let j=1;j<n-1;j++)for(const k of turn?[0,j,j+1]:[0,j+1,j])put(r[k],90,v)
}
// Half the width and half the thickness of a finger or thumb, in real millimeters, from root to tip.
const digitSize=(k,thumb)=>{const row=thumb?[[17.5,15.5],[16.5,14.5],[15,13],[13.5,11.8],[10.5,9]]:[[13.6,13],[13.3,12.4],[12.4,11.5],[11.4,10.6],[9.2,8.8]],i=Math.min(3,Math.floor(k*4)),f=k*4-i;return row[i].map((a,j)=>a+(row[i+1][j]-a)*f)};
// Recut the hands molded into a body: each finger keeps the line it follows round the weapon.
const recutHands=new WeakSet();
function recutHand(g){
 if(recutHands.has(g))return;recutHands.add(g);
 const at=g.attributes,{position:p,uv}=at,swap=[],drop=new Set();
 for(const q of garments(g).parts){
  const first=[...q.verts];
  if(first.length<20||!first.every(i=>handPatch(uv.getX(i)*1024,uv.getY(i)*1024)))continue;
  const palm=uv.getX(first[0])*1024>700,rows=new Map();
  for(const i of first){const k=Math.round(uv.getY(i)*4096);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(i)}
  const lines=[...rows].sort((a,b)=>a[0]-b[0]).map(r=>r[1]),mid=[],back=[],spread=[],v=i=>new T.Vector3().fromBufferAttribute(p,i);
  for(const row of lines){
   const own=new Map();for(const i of row)own.set([p.getX(i),p.getY(i),p.getZ(i)].map(a=>Math.round(a*2e4)).join(),i);
   const c=new T.Vector3();for(const i of own.values())c.add(v(i));c.divideScalar(own.size);mid.push(c);
   // The painted light runs down the back of the hand.
   const u=palm?(872.5+143*2.5/11)/1024:(446.5+127*1.5/7)/1024;let best=row[0];for(const i of row)if(Math.abs(uv.getX(i)-u)<Math.abs(uv.getX(best)-u))best=i;
   back.push(v(best).sub(c))
  }
  const bone=at.skinIndex.getX(first[0]),out={pos:[],uv:[],ids:[]};
  const lengths=[0];for(let i=1;i<mid.length;i++)lengths.push(lengths[i-1]+mid[i].distanceTo(mid[i-1]));
  const total=lengths[lengths.length-1],thumb=!palm&&total>.09&&mid[0].z>.02&&!(mid[0].x<0&&mid[0].z<.0375);
  const stops=palm?lines.map((_,i)=>i).filter(i=>i%2===0).map(i=>lengths[i]/total):[0,.25,.5,.75,1],rings=[];
  const dir=new T.Vector3(),side=new T.Vector3(),pick=(list,k)=>{const l=k*total;let i=1;while(i<lengths.length-1&&lengths[i]<l)i++;return list[i-1].clone().lerp(list[i],clamp((l-lengths[i-1])/(lengths[i]-lengths[i-1]||1),0,1))};
  let turn=0;
  for(const k of stops){
   const c=pick(mid,k),b=pick(back,k);dir.copy(pick(mid,Math.min(1,k+.12))).sub(pick(mid,Math.max(0,k-.12))).normalize();
   b.addScaledVector(dir,-b.dot(dir)).normalize();side.crossVectors(dir,b);
   let wide,thick;
   if(palm){wide=thick=0;const row=lines[stops.indexOf(k)*2]||lines[lines.length-1];for(const i of row){const q=v(i).sub(c);wide=Math.max(wide,Math.abs(q.dot(side)));thick=Math.max(thick,Math.abs(q.dot(b)))}}
   else [wide,thick]=digitSize(k,thumb).map(a=>a/1000*(k?1:.8)); // The root is tucked into the palm.
   if(!palm)c.addScaledVector(b,.0028*k); // Clear of the gun as it thins.
   rings.push((palm?palmCut:fingerCut).map(d=>{const a=d*Math.PI/180;return c.clone().addScaledVector(b,thick*Math.sin(a)*1.06).addScaledVector(side,-wide*Math.cos(a)*1.06)}))
  }
  facetRings(out,rings,palm?palmCut:fingerCut,stops,palm);
  swap.push({out,bone});for(const i of first)drop.add(i)
 }
 if(!swap.length)return;
 const ids=[],old=g.index.array;for(let i=0;i<old.length;i+=3)if(!drop.has(old[i]))ids.push(old[i],old[i+1],old[i+2]);
 let n=p.count;const more=swap.reduce((s,q)=>s+q.out.pos.length/3,0),grown={};
 for(const name in at){const a=at[name],array=new a.array.constructor((n+more)*a.itemSize);array.set(a.array.subarray(0,n*a.itemSize));grown[name]=new T.BufferAttribute(array,a.itemSize,a.normalized)}
 for(const {out,bone} of swap)for(let i=0;i<out.pos.length;i+=9){
  const [a,b,c]=[0,3,6].map(k=>new T.Vector3().fromArray(out.pos,i+k)),flat=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  [a,b,c].forEach((q,k)=>{
   grown.position.setXYZ(n,q.x,q.y,q.z);grown.normal.setXYZ(n,flat.x,flat.y,flat.z);grown.uv.setXY(n,out.uv[(i/3+k)*2],out.uv[(i/3+k)*2+1]);
   grown.skinIndex.setXYZW(n,bone,0,0,0);grown.skinWeight.setXYZW(n,1,0,0,0);ids.push(n++)
  })
 }
 for(const name in grown)g.setAttribute(name,grown[name]);g.setIndex(ids)
}
// Plain skin for them, lighter on the back than in the palm: no rings painted round the fingers and no nails.
function handPaint(g){
 for(const [x,y,w,h] of [[446,953,128,71],[872,683,144,79]]){
  const wash=g.createLinearGradient(x,0,x+w,0);
  for(const [k,c] of [[0,'#dd7d45'],[.12,'#f08c50'],[.25,'#f4914f'],[.38,'#f08c50'],[.5,'#dd7d45'],[.62,'#c66c3a'],[.75,'#bd6536'],[.88,'#c66c3a'],[1,'#dd7d45']])wash.addColorStop(k,c);
  g.fillStyle=wash;g.fillRect(x,y,w,h)
 }
}
const handPoint=a=>new T.Vector3(a[0],a[1],a[2]);
const pistolWrists={R:[-24,-52,-128],L:[96,-92,-86]};
// The left wrist's turn against the pistol, from the rifle clip.
const cupTurn=()=>new T.Quaternion(.5170,-.4227,.2090,.7144).normalize();
function handShape(out){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(out.pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(out.uv,2));
 g.setIndex(out.ids);g.computeVertexNormals();return g
}
function flipHand(g){
 const ids=g.index.array;g.scale(-1,1,1);
 for(let i=0;i<ids.length;i+=3)[ids[i],ids[i+1]]=[ids[i+1],ids[i]];
 g.computeVertexNormals();return g
}
// A path runs [x,y,z, the way the back of the finger faces]. Only the path is the pistol's.
function handBone(out,kind,length,path){
 const p=path.map(handPoint),curve=new T.CatmullRomCurve3(p,false,'centripetal');
 curve.arcLengthDivisions=200;
 const total=curve.getLength(),a=new T.Vector3(),b=new T.Vector3();
 handLoft(out,(kind==='thumb'?[0,.12,.25,.38,.52,.66,.82,1]:[0,.2,.4,.6,.8,1]).map(k=>{
  const at=Math.min(1,k*length/.89/total),t=curve.getUtoTmapping(at)*(path.length-1),i=Math.min(path.length-2,Math.floor(t)),c=curve.getPointAt(at),[wide,thick]=digitSize(k,kind==='thumb');
  a.fromArray(path[i],3).lerp(b.fromArray(path[i+1],3),t-i);
  // The thumb is thick at its root, where the web of the hand joins it.
  const root=kind==='thumb'?1+.32*(1-smooth(k/.4)):1;
  return [c.x,c.y,c.z,thick*root/.89,wide*root/.89,a.x,a.y,a.z]
 }))
}
function gripShape(){
 const out={pos:[],uv:[],ids:[]},palm=rows=>handLoft(out,rows,true);
 const [x,y,z]=pistolWrists.R;
 // Back of the hand: from the wrist, behind the backstrap, to the knuckles on the right.
 palm([[x,y,z-14,33,35,-.6,.2,-.6],[x,y,z+6,34,38,-.7,.2,-.6],[-26,-52,-98,36,45,-.8,.15,-.5],[-33,-52,-72,31,50,-1,.12,-.35],[-42,-55,-40,21,54,-1,.1,-.1],[-44,-59,-16,17,54,-1,.1,0],[-41,-61,-3,11,49,-1,.1,.1]]);
 // Heel and thumb mound close the left side, behind the grip panel.
 palm([[-8,-66,-112,24,30,.3,-.1,-1],[6,-62,-98,24,34,.6,0,-.8],[22,-52,-74,19,34,.9,0,-.4],[32,-46,-50,12,28,1,.05,-.1],[33,-42,-34,6,20,1,.1,0]]);
 // The web sits high under the tang. The thumb runs forward just below the slide.
 handBone(out,'thumb',125,[[-12,-34,-110,-.2,.8,-.6],[2,-12,-98,.2,.8,-.5],[24,1,-72,.7,.7,-.2],[35,6,-42,1,.4,0],[37,15,-10,1,.3,0],[36,19,20,1,.3,0],[34,21,60,1,.3,.2]]);
 // Three fingers wrap the front strap and press their tips on the left panel.
 for(const [h,f,l] of [[-57,15,102],[-83,7,100],[-108,-1,94]])
  handBone(out,'finger',l,[[-40,h+3,f-38,-1,.1,-.1],[-41,h+2,f-12,-1,.1,.2],[-31,h+1,f+11,-.7,0,.8],[-6,h,f+17,-.1,0,1],[20,h,f+15,.3,0,1],[34,h+1,f-2,1,0,.4],[35,h+2,f-60,1,0,0]]);
 // The first finger lies along the frame, then hooks in through the guard.
 handBone(out,'finger',105,[[-41,-20,-24,-1,.2,0],[-43,-13,2,-1,.2,.1],[-41,-8,26,-1,.15,.15],[-36,-6,46,-1,.1,.4],[-22,-6,59,-.5,0,.9],[-4,-6,61,0,0,1],[14,-6,57,.3,0,1],[40,-6,45,.4,0,1]]);
 return handShape(out)
}
function cupShape(){
 const out={pos:[],uv:[],ids:[]};
 const [x,y,z]=pistolWrists.L;
 // The palm covers the gap on the left of the grip and the right hand's fingertips.
 handLoft(out,[[x+10,y-5,z-10,34,34,.9,-.2,-.5],[x-3,y+3,z+10,32,38,1,-.2,-.5],[79,-82,-56,25,46,1,-.1,-.4],[70,-80,-28,20,51,1,-.05,-.15],[67,-85,2,18,53,1,0,0],[64,-88,22,15,52,1,0,.25],[58,-89,32,10,47,1,0,.5]],true);
 // Four fingers go round the front of the right hand, under the trigger guard.
 for(const [h,f,l] of [[-56,15,105],[-81,8,102],[-105,0,100],[-126,-7,94]])
  handBone(out,'finger',l,[[64,h,f-4,1,0,.1],[60,h,f+22,1,0,.5],[44,h,f+41,.6,0,.9],[18,h,f+46,.1,0,1],[-10,h,f+46,-.1,0,1],[-34,h+1,f+38,-.6,0,.9],[-52,h+2,f+14,-1,0,.4],[-60,h+2,f-20,-1,0,0]]);
 // The left thumb points down the frame ahead of the right one.
 handBone(out,'thumb',125,[[82,-70,-72,1,.4,-.2],[76,-44,-44,1,.4,-.1],[69,-22,-20,1,.4,0],[61,-5,2,1,.35,.1],[52,8,28,1,.3,.2],[43,14,52,1,.3,.25],[36,17,72,1,.3,.2],[30,18,100,1,.3,.2]]);
 return handShape(out)
}
// The left hand on his radio, in the radio's own space: the palm behind the case, the
// thumb up one edge and four fingertips round the other.
const radioWrist=[-66,-104,-64];
function radioShape(){
 const out={pos:[],uv:[],ids:[]},real=rows=>rows.map(r=>r.map((v,i)=>i<3||r.length>6&&i<5?v/.89:v));
 handLoft(out,real([[-82,-118,-64,28,30,0,0,-1],[-66,-104,-64,29,33,0,0,-1],[-46,-87,-66,27,40,0,0,-1],[-26,-70,-67,23,46,0,0,-1],[-8,-55,-66,18,49,0,0,-1],[4,-45,-64,14,47,0,0,-1],[13,-37,-62,9,42,0,0,-1]]),true);
 handLoft(out,real([[-74,-108,-58,16,22,-.8,.2,-.6],[-70,-92,-52,18,24,-.9,.2,-.4],[-66,-72,-46,16,21,-1,.2,-.3],[-64,-54,-42,9,13,-1,.2,-.2]]),true);
 const finger=(l,x,y,rise,z)=>handBone(out,'finger',l,real([[x-14,y-8,-64,0,0,-1],[x+12,y+rise*.3,-64,0,0,-1],[44,y+rise*.8,-61,.2,0,-1],[62,y+rise,-51,.7,0,-.7],[70,y+rise+1,-32,1,0,-.1],[69,y+rise+2,z,1,0,.1],[67,y+rise+2,z+45,1,0,.2]]));
 finger(100,-12,-19,18,-8);finger(106,1,-37,15,-6);finger(100,14,-55,12,-4);finger(86,25,-72,9,-4);
 handBone(out,'thumb',118,real([[-66,-88,-52,-1,.1,-.4],[-71,-62,-40,-1,.1,-.3],[-72,-34,-28,-1,0,-.1],[-71,-6,-18,-1,0,0],[-69,22,-10,-1,0,0],[-67,60,-4,-1,0,0]]));
 return handShape(out)
}
// How the left hand's bone sits when it holds the case.
const radioTurn=(fingers=new T.Vector3(.76,.65,-.02),back=new T.Vector3(0,0,-1))=>{
 const y=fingers.normalize(),x=back.clone();x.addScaledVector(y,-x.dot(y)).normalize();
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)))
};
// Cut the molded left hand out of the body. Mirrored, it is also an empty right hand.
const cutHands=new WeakMap();
const handPatch=(a,b)=>a>=455&&a<=565&&b>=953&&b<=1022||a>=878&&a<=1010&&b>=683&&b<=761;
function looseHand(u,mesh,side){
 const src=mesh.geometry;
 if(!cutHands.has(src))cutHands.set(src,{});
 const cache=cutHands.get(src);
 if(cache[side])return cache[side];
 const {position,uv}=src.attributes,ids=src.index.array,hand=u.bones['hand.'+side];
 const local=mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(hand)].clone().multiply(mesh.bindMatrix);
 const out={pos:[],uv:[],ids:[]},seen=new Map(),p=new T.Vector3();
 for(let i=0;i<ids.length;i+=3){
  const tri=[ids[i],ids[i+1],ids[i+2]];
  if(!tri.every(k=>position.getX(k)>.4&&handPatch(uv.getX(k)*1024,uv.getY(k)*1024)))continue;
  if(side==='R')tri.reverse();
  for(const k of tri){
   if(!seen.has(k)){
    seen.set(k,out.pos.length/3);p.fromBufferAttribute(position,k);if(side==='R')p.x*=-1;
    out.pos.push(...p.applyMatrix4(local).toArray());out.uv.push(uv.getX(k),uv.getY(k))
   }
   out.ids.push(seen.get(k))
  }
 }
 return cache[side]=handShape(out)
}
const handSkins=new WeakMap();let pistolHands;
function medicHands(u){
 let mesh;u.model.traverse(m=>{if(m.isSkinnedMesh&&m.name==='Infantry_1')mesh=m});
 const atlas=mesh.material.map,gun=u.carbine;
 if(!handSkins.has(mesh.material))handSkins.set(mesh.material,new T.MeshStandardMaterial({map:atlas,roughness:mesh.material.roughness,metalness:mesh.material.metalness}));
 const skin=handSkins.get(mesh.material);
 pistolHands??={R:gripShape(),L:cupShape(),left:flipHand(gripShape())};
 const add=(name,g,parent)=>{const m=new T.Mesh(g,skin);m.name=name;m.castShadow=m.receiveShadow=true;parent.add(m);return m};
 const open={R:add('Open right hand',looseHand(u,mesh,'R'),u.bones['hand.R']),L:add('Open left hand',looseHand(u,mesh,'L'),u.bones['hand.L'])};
 const grip=add('Pistol grip',pistolHands.R,gun.parent),cup=add('Support hand',pistolHands.L,u.bones['hand.L']);
 grip.position.copy(gun.position);grip.quaternion.copy(gun.quaternion);grip.scale.copy(gun.scale);
 cup.quaternion.copy(cupTurn()).invert();cup.scale.copy(gun.scale);
 cup.position.set(...pistolWrists.L).multiplyScalar(-.001*gun.scale.x).applyQuaternion(cup.quaternion);
 // His rifle hands come off the body.
 const src=mesh.geometry,{uv}=src.attributes,bare=src.clone(),ids=src.index.array,keep=[];
 const at=src.attributes.position,pouch=k=>uv.getX(k)>.7&&uv.getY(k)>.74&&uv.getY(k)<.88&&at.getX(k)>.13&&at.getY(k)>.9&&at.getY(k)<1.09;
 // So does the pouch on his left hip, where his radio rides.
 for(let i=0;i<ids.length;i+=3)if(![0,1,2].every(j=>handPatch(uv.getX(ids[i+j])*1024,uv.getY(ids[i+j])*1024))&&![0,1,2].every(j=>pouch(ids[i+j])))keep.push(ids[i],ids[i+1],ids[i+2]);
 bare.setIndex(keep);mesh.geometry=bareHands.get(src)||bareHands.set(src,bare).get(src);
 u.skin=skin;
 // A throw hands the pistol to his left.
 const left=add('Left pistol grip',pistolHands.left,u.bones['hand.L']),home=gun.parent,wrist=u.bones['hand.L'],a=new T.Vector3(),b=new T.Vector3();
 u.hands=()=>{
  const held=gun.visible&&gun.parent===home,swapped=gun.visible&&gun.parent===wrist;
  grip.visible=held;open.R.visible=!held;left.visible=swapped;
  if(swapped){left.position.copy(gun.position);left.quaternion.copy(gun.quaternion);left.scale.copy(gun.scale);left.updateWorldMatrix(true,false)}
  // The left hand is on the pistol whenever its wrist is where the grip puts it.
  if(held){wrist.updateWorldMatrix(true,false);gun.updateWorldMatrix(true,false);wrist.getWorldPosition(a);gun.localToWorld(b.set(...pistolWrists.L).multiplyScalar(.001))}
  cup.visible=held&&a.distanceToSquared(b)<4e-4;open.L.visible=!cup.visible&&!swapped&&!u.radioHand?.visible
 };
 u.hands()
}
function pistolToLeft(gun){
 const [x,y,z]=pistolWrists.R;
 gun.position.set(-x,y,z).multiplyScalar(-.001*gun.scale.x).applyQuaternion(gun.quaternion)
}
const bareHands=new WeakMap();
const armoryTips={'SSF rifle':[.049,.638],'SSF machine gun':[.081,.81],'SSF sniper rifle':[.056,.965]};
function equipWeapon(u,type){
 const old=u.carbine,gun=equipment(type);
 gun.position.copy(old.position);gun.quaternion.copy(old.quaternion);
 old.parent.add(gun);old.parent.remove(old);
 const tip=new T.Object3D();tip.name='Muzzle';
 if(type==='M249')tip.position.set(0,.081,.808);
 else if(armoryTips[type])tip.position.set(0,...armoryTips[type]);
 else {tip.position.set(0,.071,.202);gun.scale.setScalar(.89)}
 // Bring the pistol forward and across, so the forearm runs straight in behind the grip.
 if(type==='M1911')gun.position.add(new T.Vector3(-.063,-.056,-.054).sub(new T.Vector3(...pistolWrists.R).multiplyScalar(.001)).multiplyScalar(.89).applyQuaternion(gun.quaternion));
 gun.add(tip);u.muzzle=tip;u.carbine=gun;fitMagazine(u);
 if(type==='M1911')medicHands(u)
}

// Keep each wrist's baked orientation as the elbows move. Solve in world
// space so chest aim, stride and crouch all carry the same two-hand grip.
// Both hands bring the pistol out in front of the chest, high enough for the left arm to pass
// over the pouches on his belt, with both elbows out to the side.
function pistolGrip(u,remember){
 const gun=u.carbine;
 const point=o=>o.getWorldPosition(new T.Vector3());
 const forward=gun.getWorldDirection(new T.Vector3());
 for(const side of ['R','L']){
  const arm=remember(u.bones['upper_arm.'+side]),fore=remember(u.bones['forearm.'+side]),hand=remember(u.bones['hand.'+side]);
  const orientation=hand.getWorldQuaternion(new T.Quaternion());
  const start=point(arm),joint=point(fore),wrist=point(hand);
  gun.updateWorldMatrix(true,false);
  const target=side==='R'?wrist.clone().addScaledVector(forward,.179).add(V(.04,0,.09).applyQuaternion(u.root.quaternion)):gun.localToWorld(new T.Vector3(...pistolWrists.L).multiplyScalar(.001));
  const dir=target.sub(start),a=joint.distanceTo(start),b=joint.distanceTo(wrist);
  const d=clamp(dir.length(),Math.abs(a-b)+.001,a+b-.001);dir.normalize();
  const along=(a*a+d*d-b*b)/(2*d);
  const pole=V(side==='R'?-1.05:1.9,0,-1).applyQuaternion(u.root.quaternion);
  pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  const elbow=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
  swivel(arm,new T.Quaternion().setFromUnitVectors(joint.sub(start).normalize(),elbow.normalize()));
  const pivot=point(fore);
  swivel(fore,new T.Quaternion().setFromUnitVectors(point(hand).sub(pivot).normalize(),start.addScaledVector(dir,d).sub(pivot).normalize()));
  if(side==='L')orientation.copy(gun.getWorldQuaternion(new T.Quaternion())).multiply(cupTurn());
  hand.quaternion.copy(fore.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation))
 }
}

// The helmet is a separate island split across two materials. Follow welded
// triangle edges from the crown in bind space, keeping the face and ears.
const bareHead=new WeakMap(),helmetVertices=new WeakMap();
function indexHelmet(u){
 const meshes=[];
 u.model.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)});
 if(!bareHead.has(meshes[0].geometry)){
  const links=new Map(),hidden=new Set(),parts=[];
  for(const m of meshes){
   const g=m.geometry,{position,skinIndex}=g.attributes,keys=[];
   for(let i=0;i<position.count;i++){
    const k=[position.getX(i),position.getY(i),position.getZ(i)].map(v=>Math.round(v*100000)).join(',');
    keys.push(k);
    const bone=m.skeleton.bones[skinIndex.getX(i)];
    if(bone===u.bones.head&&position.getY(i)>1.78||bone.name.startsWith('strap'))hidden.add(k)
   }
   const ids=g.index.array;
   for(let i=0;i<ids.length;i+=3){
    const tri=[keys[ids[i]],keys[ids[i+1]],keys[ids[i+2]]];
    for(const key of tri){
     if(!links.has(key))links.set(key,[]);
     links.get(key).push(...tri)
    }
   }
   parts.push({g,keys,ids})
  }
  for(const key of hidden)for(const other of links.get(key)||[])hidden.add(other);
  for(const {g,keys,ids} of parts){
   const geometry=g.clone();
   geometry.setIndex(Array.from(ids).filter(i=>!hidden.has(keys[i])));
   helmetVertices.set(g,keys.map(k=>hidden.has(k)));
   bareHead.set(g,geometry)
  }
 }
 return meshes
}
function removeHelmet(u){
 for(const mesh of indexHelmet(u))mesh.geometry=bareHead.get(mesh.geometry)
}
function commanderKit(u){
 removeHelmet(u);
 u.model.scale.set(1.21,1.155,1.16);
 const head=u.bones.head;
 if(equipmentCache.has('Stetson')){head.add(equipmentCache.get('Stetson').clone());u.bones.neck.add(equipmentCache.get('Kerchief').clone());return}
 let points=[],colors=[];
 function tri(a,b,c,paint){
  const col=new T.Color(paint).convertSRGBToLinear();
  for(const p of [a,b,c]){points.push(p.x,p.y,p.z);colors.push(col.r,col.g,col.b)}
 }
 function stitch(rows,c){
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i];
   for(let j=0;j<a.length;j++){
    const k=(j+1)%a.length;
    tri(a[j],b[j],a[k],c);tri(a[k],b[j],b[k],c)
   }
  }
 }
 function finish(name,parent){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91}));
  m.name=name;m.castShadow=m.receiveShadow=true;
  parent.add(m);equipmentCache.set(name,m);points=[];colors=[]
 }
 // Crown with a center crease and upturned brim.
 function oval(w,d,y,curl=0,crease=0){
  return Array.from({length:36},(_,i)=>{
   const x=Math.cos(i*Math.PI/18),z=Math.sin(i*Math.PI/18);
   return new T.Vector3(x*w,y+curl*x**4-crease*z*z-.009*z,z*d-.008)
  })
 }
 const brim=[oval(.091,.11,.145),oval(.134,.148,.139,.012),oval(.178,.182,.137,.049),oval(.182,.185,.146,.05)];
 stitch(brim,0x744324);
 stitch([brim[3],oval(.171,.177,.148,.046)],0xc28e4b);
 stitch([oval(.171,.177,.148,.046),oval(.131,.15,.15,.013),oval(.093,.108,.162)],0x98582c);
 stitch([oval(.108,.127,.149),oval(.105,.12,.197),oval(.088,.094,.243,0,.011),oval(.068,.081,.248,0,.015),oval(.012,.071,.226),oval(0,0,.221)],0xa86331);
 stitch([oval(.111,.129,.154),oval(.109,.125,.183)],0x492a1b);
 stitch([oval(.093,.113,.119),oval(.104,.122,.151)],0x62462c);
 const badge=Array.from({length:10},(_,i)=>{
  const a=i*Math.PI/5,r=i%2?.015:.032;
  return new T.Vector3(r*Math.sin(a),.179+r*Math.cos(a),.124-.006*Math.cos(a))
 });
 badge.forEach((p,i)=>tri(p,badge[(i+1)%10],new T.Vector3(0,.179,.14),i%2?0xffd464:0xe39b29));
 // Curved, tapered locks follow the temples around the ears and down the nape.
 function lock(path,c){
  const rows=path.map(([x,y,z,r],i)=>{
   const at=k=>new T.Vector3(...path[clamp(k,0,path.length-1)]);
   const axis=at(i+1).sub(at(i-1)).normalize();
   const a=axis.clone().cross(new T.Vector3(0,1,0)).normalize();
   const b=axis.clone().cross(a);
   return Array.from({length:7},(_,j)=>at(i).addScaledVector(a,r*Math.cos(j*2*Math.PI/7)).addScaledVector(b,r*Math.sin(j*2*Math.PI/7)))
  });stitch(rows,c)
 }
 for(const s of [-1,1]){
  for(let i=0;i<5;i++){
   const y=.144-i*.012;
   lock([[s*.066,y+.018,.065,.014],[s*.087,y,.041,.021],[s*.098,y+.001,-.009,.018],[s*.089,y-.012,-.077,.019],[s*.058,y+.008-i*.004,-.118-.006*i,.001]],i%2?0xddd9ce:0xeee9d9)
  }
  for(let i=0;i<4;i++){
   const x=s*(.012+i*.02);
   lock([[x,.147,-.066,.031],[x*1.08,.092,-.093,.032],[x*.89,.042,-.104,.025],[x*.64,.033,-.115,.002]],i%2?0xbdb9af:0xe3decd)
  }
  lock([[0,.062,.119,.012],[s*.02,.059,.122,.015],[s*.041,.05,.11,.014],[s*.059,.049,.092,.009],[s*.068,.063,.082,.001]],0xf4eddd);
  lock([[s*.008,.107,.113,.006],[s*.033,.112,.105,.009],[s*.061,.11,.084,.001]],0xc4bdaf)
 }
 finish('Stetson',head);
 // His bandana is one folded band all the way round the neck, lower in front where it lies on the chest.
 // Each row is half the width, how far it reaches front and back, its height, and its height in front.
 const band=[[.069,.064,.071,.088,.07],[.084,.09,.084,.086,.066],[.088,.106,.09,.074,.052],[.087,.11,.09,.065,.042],[.091,.122,.095,.055,.029],[.09,.127,.096,.044,.014],[.082,.108,.084,.038,.008]].map(([w,front,behind,y,low],row)=>
  Array.from({length:28},(_,k)=>{
   const a=k*Math.PI/14,c=Math.cos(a),f=Math.max(0,c)**1.6,crease=row&&row<6?.0022*Math.sin(5*a+row*1.9):0;
   return new T.Vector3(Math.sin(a)*(w+crease),y+(low-y)*f+crease,c*((c>0?front:behind)+crease)-.006)
  }));
 [0x7d1a12,0xb32719,0xc03724,0x8e2016,0xbb301f,0x96261a].forEach((c,k)=>stitch(band.slice(k,k+2),c));
 // The knot, and its two short ends.
 for(const s of [-1,1])lock([[s*.003,.024,.128,.006],[s*.014,.008,.134,.0115],[s*.026,-.011,.146,.012],[s*.033,-.029,.157,.002]],s===1?0xbe3522:0xa32b1c);
 lock([[-.018,.032,.12,.004],[-.011,.029,.129,.0125],[.011,.027,.13,.0125],[.018,.03,.12,.004]],0xc83d29);
 finish('Kerchief',u.bones.neck)
}

// The carbine's original short magazine is a disconnected island of the GLB.
const stripped=new WeakMap();
const pumpRest=.26;
function fitMagazine(u){
 const g=u.carbine,drum=g.name==='SSF machine gun',mg=drum||g.name==='M249',pistol=g.name==='M1911';
 if(g.name==='Water blaster'){
  u.pump=equipment('Blue pump');u.pump.position.z=pumpRest;g.add(u.pump);
  return
 }
 if(g.name==='Carbine'){
  const geo=g.geometry;
  if(!stripped.has(geo)){
   const copy=geo.clone(),p=geo.attributes.position,ids=[],index=geo.index;
   const mag=i=>p.getZ(i)>.149&&p.getZ(i)<.212&&p.getY(i)<.011&&Math.abs(p.getX(i))<.017;
   for(let i=0;i<(index?index.count:p.count);i+=3){
    const tri=index?Array.from(index.array.slice(i,i+3)):[i,i+1,i+2];
    if(!tri.every(mag))ids.push(...tri)
   }
   copy.setIndex(ids);stripped.set(geo,copy)
  }
  g.geometry=stripped.get(geo)
 }
 const ak=g.name==='SSF rifle',m=u.mag=drum?equipment('SSF drum'):mg?equipment('Feed box'):ak?equipment('SSF magazine'):new T.Group();
 if(!mg&&!ak){
  prop(0,0,0,.039,.062,.147,0x343836,box,m);
  prop(0,0,-.071,.053,.074,.019,0x1a1c1d,box,m);
  if(!pistol)for(const x of [-.02,.02])for(const z of [-.014,.014])prop(x,z,0,.004,.007,.115,0x67675c,box,m);
  m.rotation.x=pistol?.29:0;
  if(pistol)m.scale.set(.84,1,.91);
  if(!pistol)m.scale.set(.79,.51,.73);
  weld(m)
 }
 u.socketPos=drum?V(0,.15,-.085):mg?V(.045,.141,-.066):pistol?V(0,-.034,-.055):ak?V(0,.146,.008):V(0,.178,-.018);
 g.add(m);m.position.copy(u.socketPos);
 if(pistol){u.bolt=equipment("M1911 slide");g.add(u.bolt)}
 else if(!mg){
  u.bolt=equipment('Carbine catch');u.bolt.position.set(0,.057,.095);g.add(u.bolt)
 }
 else u.bolt=prop(.038,.064,.044,.044,.046,.024,0x686b62,box,g)
}
function fallMagazine(e,dt){
 if(e.rest){

  return
 }
 const m=e.m;
 m.position.addScaledVector(e.v,dt);e.v.y-=10*dt;m.rotateX(dt*7);
 const floor=heightAt(m.position.x,m.position.z)+e.h;
 if(m.position.y<=floor){
  m.position.y=floor;m.rotation.set(0,e.yaw,Math.PI/2,'YXZ');
  e.v.multiplyScalar(.29);e.v.y*=-1;e.rest=e.v.y<.5
 }
}
// Use the soldier's stable animation seed to stagger reloads without
// changing the stream of random numbers used for combat and missions.
function markCombat(u){
 u.lastCombat=clock;
 if(u.reload?.automatic&&!u.reload.out){
  if(u.pump)u.pump.position.z=pumpRest;
  u.reload=null;u.cd=0
 }
}
function checkReload(u,target){
 if(u.tank)return;
 if(target){markCombat(u);return}
 if(!u.ammo||u.ammo>=capacity(u)||u.lastCombat===undefined)return;
 const delay=7+3*(u.seed%1);
 if(clock-u.lastCombat<delay||u.reload&&!u.reload.automatic)return;
 // Passive range targets don't threaten a soldier after cease fire.
 if((!practice||u.station)&&units.some(v=>alive(v)&&u.station===v.station&&v.enemy!==u.enemy&&canSee(u,sight(v),v))){
  if(u.reload?.automatic&&!u.reload.out)markCombat(u);
  return
 }
 if(u.reload||u.focus||u.aid||u.recovery||u.investigate||u.fleeing||u.yielding)return;
 startReload(u,true)
}
function startReload(u,automatic=false){
 if(u.tank||u.toss||u.reload||u.ammo>=capacity(u))return;
 if(u.recovery)interruptCigar(u);
 const partial=!u.pump&&u.ammo>0;
 const wait=u.cycle?Math.max(0,u.cycle.start+1.12-clock):0;
 u.reload={start:clock,initial:u.ammo,wait,duration:wait+reloadTime(u)*(partial&&u.role!=='engineer' ? .75:1),automatic,partial};
 u.cd=u.reload.duration
}
function reloadSelected(){
 if(!paused&&!ended&&planAbility('Reload',chosen().filter(u=>!u.tank),reloadSelected,.1,u=>u.reload))return;
 if(!paused&&!ended&&!grenading)for(const u of chosen())startReload(u)
}
const worldPos=b=>b.getWorldPosition(new T.Vector3());
function localPoint(b,p){b.updateWorldMatrix(true,false);return b.localToWorld(p)}
// Two-link arm with the elbow kept down and outside the ribs.
function reachLeft(u,remember,target,weight,bend,side='L'){
 const a=remember(u.bones['upper_arm.'+side]),b=remember(u.bones['forearm.'+side]),hand=remember(u.bones['hand.'+side]);
 const orientation=hand.getWorldQuaternion(new T.Quaternion());
 const s=worldPos(a),j=worldPos(b),w=worldPos(hand);
 const dir=w.clone().lerp(target,weight).sub(s),l=s.distanceTo(j),r=j.distanceTo(w);
 const d=clamp(dir.length(),Math.abs(l-r)+.001,l+r-.001);dir.normalize();
 const along=(l*l+d*d-r*r)/(2*d);
 const pole=(bend||V(.74,0,-1)).applyQuaternion(u.root.quaternion);
 pole.addScaledVector(dir,-dir.dot(pole)).normalize();
 const elbow=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)));
 const turn=(bone,x,y)=>swivel(bone,new T.Quaternion().setFromUnitVectors(x.normalize(),y.normalize()));
 turn(a,j.sub(s),elbow);
 const pivot=worldPos(b);
 turn(b,worldPos(hand).sub(pivot),s.addScaledVector(dir,d).sub(pivot));
 hand.quaternion.copy(b.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation))
}
// Pose one arm for the radio. The elbow swings over from where it was, and the wrist
// only bends as far as a wrist can: about 45 degrees to the palm or back, 20 to the
// thumb and 30 to the little finger.
function poseArm(u,remember,side,target,weight,pole,turn){
 const upper=u.bones['upper_arm.'+side],fore=u.bones['forearm.'+side],hand=u.bones['hand.'+side],world=o=>o.getWorldQuaternion(new T.Quaternion());
 remember(upper);remember(fore);remember(hand);
 const was=worldPos(fore).sub(worldPos(upper)).normalize().applyQuaternion(u.root.quaternion.clone().invert());
 const start=world(hand);
 reachLeft(u,remember,target,weight,was.lerp(pole.normalize(),weight),side);
 fore.updateWorldMatrix(true,true);
 const along=worldPos(hand).sub(worldPos(fore)).normalize(),want=start.slerp(turn,weight),out=side==='L'?1:-1;
 const h=along.clone().applyQuaternion(want.clone().invert());
 const bend=Math.atan2(h.x*out,h.y),lean=Math.atan2(h.z,h.y),b=clamp(bend,-.8,.8),l=clamp(lean,-.52,.35);
 if(b!==bend||l!==lean){
  const fit=new T.Vector3(Math.tan(b)*out,1,Math.tan(l)).normalize().applyQuaternion(want);
  want.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(fit,along),weight))
 }
 // The forearm turns with the hand, as it does in life.
 const d=world(fore).invert().multiply(want),roll=2*Math.atan2(d.y,d.w);
 fore.quaternion.multiply(new T.Quaternion().setFromAxisAngle(Y,Math.atan2(Math.sin(roll),Math.cos(roll))*.5*weight));
 hand.quaternion.copy(world(fore).invert().multiply(want));
 hand.updateWorldMatrix(true,false);return want
}
// Extend the piston from the resting support grip, then compress it.
function pumpPose(u,remember,t,weight){
 const r=u.reload,pump=u.pump;
 const cycles=Math.round(r.duration*1.5);
 const phase=clamp((t-.08)/.84,0,1)*cycles;
 const stroke=.5-.5*Math.cos(phase*Math.PI*2);
 pump.position.z=pumpRest+.102*stroke;
 const grip=localPoint(pump,new T.Vector3(.064,-.032,-.074));
 reachLeft(u,remember,grip,weight);
 const beat=Math.floor(phase*2);
 if(beat!==(r.beat||0)){
  r.beat=beat;report(beat%2?'draw':'pump',u.p)
 }
 if(t>=1-1e-7){pump.position.z=pumpRest;u.reload=null;u.ammo=capacity(u)}
}
function cycleShotgun(u){
 const c=u.cycle,t=clock-c.start;
 const pull=smooth((t-.27)/.31)-smooth((t-.68)/.33);
 u.foreEnd.position.z=.365-.109*pull;
 if(t>=.42&&!c.back){
  c.back=true;report('rack',u.p,'shell');ejectCase(u,u.muzzle.getWorldDirection(new T.Vector3()))
 }
 if(t>=.84&&!c.forward){c.forward=true;report('lock',u.p,'shell')}
 if(t>=1.08){u.cycle=null;return}

}
function loadTube(u,remember){
 const r=u.reload,elapsed=clock-r.start-r.wait;
 if(elapsed<0)return;
 const phase=clamp((elapsed-.16)/.76,0,capacity(u)-r.initial),step=phase%1;
 const k=smooth(step/.18)*(1-smooth((step-.36)/.48));
 const belt=localPoint(u.bones.pelvis,V(.175,.16,.08)),port=localPoint(u.carbine,V(.025,.15,-.02));
 reachLeft(u,remember,port.lerp(belt,k),smooth(elapsed/.22)*smooth((r.duration-r.wait-elapsed)/.32));
 if(u.ammo<r.initial+Math.floor(phase+.14)){
  u.ammo++;report('seat',u.p,'shell')
 }
 if(clock-r.start>=r.duration){u.ammo=capacity(u);u.reload=null}
}
function reloadPose(u,remember){
 const r=u.reload,t=(clock-r.start)/r.duration,gun=u.carbine;
 const ease=(a,b)=>smooth((t-a)/(b-a)),weight=ease(0,.17)*(1-ease(.88,1));
 swivel(remember(u.bones['hand.R']),new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(u.root.quaternion),-.32*weight));
 if(u.foreEnd)return loadTube(u,remember);
 if(u.pump)return pumpPose(u,remember,t,weight);
 const mag=u.mag,slot=u.socketPos;
 if(t>=.18&&!r.out){
  const m=mag.clone();scene.add(m);m.position.copy(worldPos(mag));mag.getWorldQuaternion(m.quaternion);mag.getWorldScale(m.scale);
  effects.push({m,mag:true,station:u.station,ttl:12,yaw:u.root.rotation.y+.57,h:machineGun(u)?.069:sidearm(u)?.027:.021,v:V(.37,.14,-.52).applyQuaternion(u.root.quaternion)});
  if(!r.partial&&!machineGun(u)&&!sidearm(u))report('release',u.p,'rifle');
  r.out=true
 }
 const belt=localPoint(u.bones.pelvis,V(.19,.17,.045));
 const lower=localPoint(gun,slot.clone().add(V(0,-.025,-.195)));
 const center=localPoint(gun,slot.clone());
 const grip=center.clone().lerp(belt,ease(.18,.4)).lerp(lower,ease(.43,.6)).lerp(center,ease(.6,.71));
 mag.visible=t<.18||t>=.4;
 mag.position.copy(gun.worldToLocal(grip.clone()));
 const charge=!r.partial&&['Carbine','Scout DMR','SSF rifle','SSF sniper rifle'].includes(gun.name);
 if(!r.partial&&!charge){
  const pull=ease(.78,.85)-ease(.85,.91);
  u.bolt.position.z=sidearm(u)?-.052*pull:.064-.082*pull;
  grip.lerp(sidearm(u)?localPoint(u.bolt,V(0,-.052,.074)):worldPos(u.bolt),ease(.71,.79))
 }
 grip.add(V(.064,-.041,-.042).applyQuaternion(gun.getWorldQuaternion(new T.Quaternion())));
 if(charge)grip.lerp(localPoint(gun,V(.064,.218,-.032)),ease(.71,.785));
 reachLeft(u,remember,grip,weight);
 if(charge){
  const reach=ease(.715,.79)-ease(.90,.985);
  u.bolt.position.z=.095-.079*(ease(.79,.862)-ease(.865,.914));
  if(reach){
   // The gun is parented to the firing hand. Keep it seated in the support hand.
   const origin=worldPos(gun),wrist=localPoint(u.bolt,V(-.089,-.082,-.054));
   u.gripRest=gun.position.clone();
   reachLeft(u,remember,wrist,reach,V(-.7,0,-1),'R');
   gun.position.copy(gun.parent.worldToLocal(origin))
  }
 }
 for(const [time,key] of [[.71,'seat'],[.81,'rack'],[.9,'lock']]){
  if(r.partial&&key!=='seat')break;
  if(t>=time&&!r[key]){r[key]=true;report(key,u.p,machineGun(u)?'gunner':sidearm(u)?'pistol':'rifle')}
 }
 if(t>=1-1e-7){u.reload=null;u.ammo=capacity(u);mag.position.copy(slot)}
}

// A painted character (models/npcs.js) on the soldiers' bones. The bones move to his own
// joints, so every soldier pose, reach and fall still works. `armed` leaves his hands to the weapon's.
function castBody(u,model,name,armed){
 const own=castModel({model}),J=own.joints,b=u.bones,V3=(x,y,z=0)=>new T.Vector3(x,y,z);
 for(const name of ['Field harness','Rifle harness','Gunner harness','Canvas roll']){const o=b.chest.getObjectByName(name);if(o)b.chest.remove(o)}
 removeHelmet(u);
 const worn=[];u.model.traverse(m=>{if(m.isSkinnedMesh)worn.push(m)});
 // The clip would put the soldier's limb lengths back. Only the hips may slide.
 const clip=u.clip.clone();clip.tracks=clip.tracks.filter(t=>!/\.position$/.test(t.name)||/pelvis/.test(t.name));
 u.mixer.stopAllAction();u.clip=clip;
 const {skeleton,parent}=worn[0];skeleton.pose();u.root.updateMatrixWorld(true);
 const at=(o,v)=>o.position.copy(o.parent.worldToLocal(parent.localToWorld(v))),turned=o=>parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(o.getWorldQuaternion(new T.Quaternion()));
 const move=(o,v)=>{at(o,v);o.updateMatrixWorld(true)},still=new T.Quaternion(),down=V3(0,-1,0);
 const knee=worldPos(b['shin.R']).y;
 const joints=[[b.pelvis,V3(0,0,0),still]];
 move(b.spine,V3(0,J.torso));move(b.chest,V3(0,J.torso+.195));move(b.neck,V3(0,J.head-.08));move(b.head,V3(0,J.head));
 joints.push([b.chest,V3(0,0,0),still],[b.head,V3(0,0,0),still]);
 for(const [k,s] of [['R',-1],['L',1]]){
  const limb=(x,y,parts)=>{
   const [a,c,e]=parts.map(([n])=>b[n+'.'+k]),[,l,r]=parts.map(p=>p[1]);
   move(a,V3(x,y));c.position.setLength(l);e.position.setLength(r);a.updateMatrixWorld(true);
   const [p,q,w]=[a,c,e].map(o=>parent.worldToLocal(worldPos(o)));
   const aim=v=>new T.Quaternion().setFromUnitVectors(down,v.normalize());
   joints.push([a,V3(x,y),aim(q.clone().sub(p))],[c,V3(x,y-l),aim(w.clone().sub(q))]);return [e,V3(x,y-l-r)]
  };
  const [hand,palm]=limb(s*J.shoulder[0],J.shoulder[1],[['upper_arm'],['forearm',J.upper],['hand',J.fore]]);
  joints.push([hand,palm,new T.Quaternion().setFromUnitVectors(down,V3(0,1,0).applyQuaternion(turned(hand)))]);
  const [foot,sole]=limb(s*J.thigh[0]*.93,J.hip,[['thigh'],['shin',J.thigh[1]],['foot',J.shin]]);joints.push([foot,sole,still])
 }
 // Shorter legs kneel less deep. Half the difference keeps the knee out of the ground and the other boot on it.
 u.shortLegs=Math.max(0,knee-worldPos(b['shin.R']).y)*.55;
 // Carry each part of the shape from his own stance to the bone it rides on.
 const one=V3(1,1,1),home=(o,from,q)=>{
  const to=from.lengthSq()?parent.worldToLocal(worldPos(o)):from;
  return new T.Matrix4().copy(o.matrixWorld).invert().multiply(parent.matrixWorld).multiply(new T.Matrix4().compose(to,q,one)).multiply(new T.Matrix4().makeTranslation(-from.x,-from.y,-from.z))
 };
 // His waist bends at the spine as well as the chest.
 joints.push([b.spine,V3(0,0,0),still]);
 const g=castShape(own),spots=g.attributes.position,ids=g.attributes.skinIndex,share=g.attributes.skinWeight;
 if(!own.waist){
  own.waist=true;
  for(let i=0;i<spots.count;i++){
   const k=smooth((spots.getY(i)-J.torso-.06)/.2),on=[0,1,2,3].find(n=>ids.array[4*i+n]===1&&share.array[4*i+n]>0),free=[0,1,2,3].find(n=>!share.array[4*i+n]);
   if(k===1||on===undefined||free===undefined)continue;
   const w=share.array[4*i+on];ids.array[4*i+free]=15;share.array[4*i+free]=w*(1-k);share.array[4*i+on]=w*k
  }
 }
 let skin=g;
 if(armed&&!(skin=own.handless)){
  skin=own.handless=g.clone();const keep=[],hand=i=>[5,11].includes(ids.array[4*i])&&share.array[4*i]>.5;
  for(let i=0;i<spots.count;i+=3)if(!hand(i)||!hand(i+1)||!hand(i+2))keep.push(i,i+1,i+2);
  skin.setIndex(keep)
 }
 const body=new T.SkinnedMesh(skin,new T.MeshStandardMaterial({map:own.map||null,roughness:.84,skinning:true}));
 body.name=name;body.castShadow=body.receiveShadow=true;body.frustumCulled=false;parent.add(body);
 // The points already sit in the model's own space, so the mesh needs no bind offset.
 body.bind(new T.Skeleton(joints.map(j=>j[0]),joints.map(j=>home(...j))),new T.Matrix4());
 for(const m of worn)if(!m.userData.hands)m.parent.remove(m);
 u.mixer.clipAction(clip).play();u.mixer.setTime(255.2/30);
 u.neutral=u.neutral.map(([o])=>[o,o.quaternion.clone()]);u.hipY=b.pelvis.position.y;u.ankleHeight=undefined;u.square=null;
 u.mixer.setTime(.2)
}
// The Federation's soldiers: their own bodies and weapons, with the soldier's hands already curled around them.
const federationModels={rifle:'ssfrifle',gunner:'ssfgunner',bazooka:'ssfrocket',medic:'ssfmedic',scout:'ssfsniper',engineer:'ssfsapper',officer:'ssfofficer'};
const federationGuns={rifle:'SSF rifle',gunner:'SSF machine gun',medic:'M1911',scout:'SSF sniper rifle',officer:'M1911'};
const inFederation=(u,role)=>u.enemy&&!net.duel&&!kids&&!!castModel({model:federationModels[role]});
const heldHands=new WeakMap(),gloved=new Set(['bazooka','scout']);
function federationKit(u){
 const {role}=u,gun=federationGuns[role],pistol=gun==='M1911',mesh=u.model.getObjectByName('Infantry_1'),tint=c=>gloved.has(role)?c.setRGB(.2,.17,.16):c.setRGB(.84,.92,1.12);
 if(role==='bazooka')launcherKit(u);else if(role==='engineer')drumGunKit(u);else equipWeapon(u,gun);
 if(pistol){
  pistolHolster(u);const skin=kit.pilotHands||=u.skin.clone();tint(skin.color);
  u.model.traverse(m=>{if(m.material===u.skin)m.material=skin});u.skin=skin
 }else{
  const src=mesh.geometry;let g=heldHands.get(src);
  if(!g){
   const {uv}=src.attributes,ids=src.index.array,keep=[],bone=k=>mesh.skeleton.bones.indexOf(u.bones['hand.'+k]),[R,L]=['R','L'].map(bone),x=src.attributes.position;
   g=src.clone();
   for(let i=0;i<ids.length;i+=3)if([0,1,2].every(j=>handPatch(uv.getX(ids[i+j])*1024,uv.getY(ids[i+j])*1024)))keep.push(ids[i],ids[i+1],ids[i+2]);
   // Their forearms are another length, so the wrists ride on the hands alone.
   for(const i of new Set(keep)){g.attributes.skinIndex.setXYZW(i,x.getX(i)<0?R:L,0,0,0);g.attributes.skinWeight.setXYZW(i,1,0,0,0)}
   g.setIndex(keep);heldHands.set(src,g)
  }
  mesh.geometry=g;tint(mesh.material.color);mesh.userData.hands=true
 }
 castBody(u,federationModels[role],'SSF '+role,true);u.federation=true;
 if(role==='gunner')u.watch=u.post=true
}
function heldGun(u,type,tip){
 const old=u.carbine,g=equipment(type);g.position.copy(old.position);g.quaternion.copy(old.quaternion);old.parent.add(g);old.parent.remove(old);u.carbine=g;
 u.muzzle=new T.Object3D();u.muzzle.position.set(...tip);g.add(u.muzzle);return g
}
// It fires and loads like the Engineer's shotgun.
function drumGunKit(u){
 const g=heldGun(u,'SSF shotgun',[0,.091,.71]);u.foreEnd=new T.Group();u.foreEnd.position.z=.365;u.foreEnd.add(equipment('SSF fore-end'));g.add(u.foreEnd);
 u.mag=new T.Object3D();u.mag.position.set(0,.136,-.02);g.add(u.mag)
}
// It rides on the shoulder like the bazooka. `loaded` is the warhead showing at the muzzle.
function launcherKit(u){
 const g=heldGun(u,'SSF launcher',[0,0,1]);u.bones.chest.add(g);g.position.set(-.266,.367,0);g.rotation.set(.24,.59,0,'YXZ');
 u.loaded=equipment('SSF rocket');u.loaded.position.z=.72;g.add(u.loaded);
 u.mag=equipment('SSF rocket');u.mag.visible=false;u.mag.scale.setScalar(.8);g.add(u.mag)
}
function butlerKit(u){
 castBody(u,'bell','Mr. Bell');u.carbine.visible=false;
 const face=new T.Group();face.name='Bell portrait';face.scale.setScalar(.001);face.position.set(0,.038,.023);u.bones.head.add(face)
}
function instructorKit(u){
 u.bones.chest.remove(u.bones.chest.getObjectByName('Field harness'));
 const roll=u.bones.chest.getObjectByName('Canvas roll');if(roll)u.bones.chest.remove(roll);
 removeHelmet(u);
 let rig;
 const parts=instructorKit.parts??=new WeakMap();
 u.model.traverse(m=>{
  if(!m.isSkinnedMesh)return;
  rig??=m;
  const src=m.geometry;
  if(!parts.has(src)){
   const g=src.clone(),ids=[],{position,skinIndex}=g.attributes;
   for(let j=0;j<g.index.count;j+=3){
    const tri=[0,1,2].map(k=>g.index.array[j+k]);
    if(tri.every(i=>m.skeleton.bones[skinIndex.getX(i)]===u.bones.head||position.getY(i)<1.087&&!/hand|arm/.test(m.skeleton.bones[skinIndex.getX(i)].name)&&Math.abs(position.getZ(i))<.32))ids.push(...tri)
   }
   g.setIndex(ids);parts.set(src,g)
  }
  m.geometry=parts.get(src)
 });
 function dress(g,mat){
  const m=new T.SkinnedMesh(g,mat);
  m.name='Drill instructor';m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
  rig.parent.add(m);m.bind(rig.skeleton,rig.bindMatrix)
 }
 if(instructorKit.uniform){const {g,mat}=instructorKit.uniform;dress(g,mat);return}
 const pos=[],cols=[],uv=[];
 let sleevePanel=false;
 const shirt=0xc2a27b,edge=0xe3c599,shade=0x907250,olive=0x504b32,band=0x32251c,brass=0xf2ba54;
 function tri(a,b,c,hex){
  const color=new T.Color(hex).convertSRGBToLinear();
  for(const p of [a,b,c]){
   const [x,y,z]=p;
   pos.push(...p);cols.push(color.r,color.g,color.b);
   // UV islands in the 520-unit atlas layout. Sleeves follow the folded
   // forearm, the shirt back uses the broad trouser fabric panel.
   if(y>1.49)uv.push((426+x*268)/520,(263+(1.84-y)*160+z*29)/520);
   else if(sleevePanel)uv.push((82+x*175+z*26)/520,(224+(1.44-y)*70+z*19)/520);
   else uv.push((425+x*295)/520,(249+(1.47-y)*143+z*39)/520)
  }
 }
 function plate(c,...p){for(let i=2;i<p.length;i++)tri(p[0],p[i-1],p[i],c)}
 function loft(rows,color,n=16,across=false){
  let prev;
  for(const [y,w,d,x=0,z=0,c=color,pinch=0] of rows){
   const row=Array.from({length:n},(_,j)=>{
    const a=j*2*Math.PI/n,r=1-pinch*Math.sin(2*a)**4;
    const h=w*Math.sin(a)*r,f=z+d*Math.cos(a)*r;
    return across?[y,x+h,f]:[x+h,y,f]
   });
   if(prev)row.forEach((p,i)=>{const j=(i+1)%n;plate(c,prev[i],prev[j],row[j],p)});
   prev=row
  }
 }
 function patch(x,y,z,w,h,c){
  plate(c,[x-w,y-h,z],[x-w,y+h,z],[x+w,y+h,z],[x+w,y-h,z])
 }
 loft([[.865,.183,.118],[.925,.214,.144],[.988,.2,.141]],olive);
 loft([[1.004,.183,.138],[1.05,.18,.138],[1.068,.19,.143],[1.09,.181,.135],[1.18,.2,.149],[1.325,.232,.168],[1.378,.237,.157],[1.405,.227,.147],[1.445,.154,.105],[1.46,0,0]],shirt);
 loft([[1.398,.09,.086],[1.552,.084,.08]],0xba6e41);
 loft([[.977,.207,.156],[.984,.212,.16,0,0,shade],[1.049,.212,.16],[1.056,.208,.158,0,0,shade]],band);
 patch(0,1.017,.168,.051,.031,brass);patch(0,1.017,.17,.039,.021,0xa17031);
 loft([[1.38,.124,.126],[1.463,.101,.101],[1.48,.093,.092,0,0,edge]],shirt);
 for(const s of [-1,1]){
  const high=s===1;
  sleevePanel=true;
  const sleeve=high?1.19:1.09;
  loft([[sleeve-.059,.03,.041,s*.24,.173],[sleeve-.03,.064,.068,s*.25,.164],
   [sleeve+.012,.075,.084,s*.256,.14],[sleeve+.055,.072,.079,s*.254,.118],
   [sleeve+.066,.076,.083,s*.251,.105,edge],[high?1.27:1.21,.069,.079,s*.248,.082],
   [1.294,.075,.086,s*.243,.048],[1.378,.078,.09,s*.23,.012],
   [1.412,.064,.074,s*.215],[1.428,.041,.058,s*.197],[1.434,0,0,s*.185]],shirt);
  // Wrap the rank patch around the outside of each sleeve.
  const rank=(a,y)=>{
   const t=clamp((1.378-y)/.073,0,1);
   return [s*(.23+.011*t+(.081-.002*t)*Math.cos(a)),y,.012+.031*t+.09*Math.sin(a)]
  };
  for(let i=-3;i<3;i++){
   const a=i*.19,b=a+.19;
   for(let j=0;j<3;j++){
    const h=1.37-j*.018,y=h-Math.abs(a)*.043,z=h-Math.abs(b)*.043;
    plate(olive,rank(a,y),rank(b,z),rank(b,z-.012),rank(a,y-.012))
   }
  }
  sleevePanel=false;
  plate(edge,[s*.011,1.395,.165],[s*.102,1.464,.069],[s*.118,1.341,.16],[s*.049,1.37,.179]);
  plate(shade,[s*.055,1.296,.176],[s*.19,1.296,.125],[s*.19,1.18,.125],[s*.055,1.18,.176]);
  plate(shirt,[s*.056,1.29,.179],[s*.189,1.29,.128],[s*.189,1.18,.128],[s*.056,1.18,.179]);
  plate(edge,[s*.055,1.296,.182],[s*.19,1.296,.131],[s*.19,1.267,.131],[s*.12,1.251,.161],[s*.055,1.267,.182]);
  // One forearm lies over the other, with fingers tucked around the opposite elbow.
  sleevePanel=true;
  const h=high?1.202:1.09;
  loft([[.317*s,0,0,h,.156],[.296*s,.046,.052,h,.17],[.241*s,.065,.072,h,.189],
   [.183*s,.067,.07,h+.006,.209],[.158*s,.058,.061,h+.007,.216],[.14*s,.064,.067,h+.009,.222],
   [.092*s,.059,.061,h+.008,.232],[.073*s,.062,.064,h+.009,.235],[.053*s,.056,.059,h+.01,.238],
   [-.091*s,.045,.05,h+.022,.24],[-.099*s,.052,.055,h+.022,.24,shade],
   [-.153*s,.051,.054,h+.031,.229],[-.154*s,0,0,h+.031,.229,shade]],shirt,14,true);
  loft([[-.15*s,.039,.038,h+.029,.229],[-.195*s,.042,.046,h+.035,.218],[-.25*s,.041,.043,h+.039,.203],[-.272*s,.022,.023,h+.029,.18],[-.275*s,0,0,h+.029,.174]],0xcc804e,12,true);
 }
 sleevePanel=false;
 plate(0x756045,[0,1.4,.182],[-.024,1.35,.194],[-.041,1.11,.184],[0,1.06,.18],[.041,1.11,.184],[.024,1.35,.194]);
 plate(0xa88a61,[-.038,1.403,.175],[.038,1.403,.175],[.021,1.35,.193],[-.021,1.35,.193]);
 patch(0,1.245,.191,.042,.005,brass);
 const ribbon=[0x87321d,0xeaba40,0x266f63,0x942923,0xf8d787,0x2a5687,0xe9d7b7,0xd84023];
 for(let row=0;row<3;row++)for(let i=0;i<12;i++){
  const x=.068+i*.0106;
  patch(x,1.311+.017*row,.212-.35*x,.0054,.007,ribbon[(i+row*3)%8])
 }
 const hatStart=pos.length;
 // Flat bound brim, four dents, leather band, buckle and brass insignia.
 loft([[1.545,.049,.056,0,-.039],[1.585,.086,.073,0,-.047],[1.655,.097,.086,0,-.041]],0x482c1b);
 loft([[1.653,.091,.105],[1.65,.217,.232],[1.661,.219,.234,0,0,band],[1.665,.211,.227],[1.667,.108,.128],[1.719,.106,.124],[1.755,.102,.118,0,0,olive,.09],[1.795,.088,.098,0,0,olive,.23],[1.827,.043,.047,0,0,olive,.32],[1.834,0,0]],olive,40);
 loft([[1.667,.113,.132],[1.676,.114,.133],[1.698,.112,.131,0,0,0x604831],[1.702,.108,.127]],band,40);
 patch(0,1.682,.135,.018,.011,brass);patch(0,1.682,.136,.014,.007,band);
 plate(brass,[0,1.771,.117],[-.022,1.746,.124],[0,1.719,.13],[.022,1.746,.124]);
 for(let j=hatStart;j<pos.length;j+=3)pos[j+1]+=.013+.062*pos[j+2];
 const g=new T.BufferGeometry();
 // Bind the shirt to the rifleman's torso. Keep both folded sleeves on
 // the chest so the underlying carbine grip cannot pull them apart.
 const ids=[],weights=[];
 const bone=name=>rig.skeleton.bones.indexOf(u.bones[name]);
 const hip=bone('pelvis'),spine=bone('spine'),chest=bone('chest'),head=bone('head');
 for(let j=0;j<pos.length;j+=3){
  const y=pos[j+1];
  const h=j>=hatStart?1:0;
  const lower=(1-h)*(1-smooth((y-.94)/.13));
  const upper=(1-h)*smooth((y-1.025)/.19);
  ids.push(hip,spine,chest,head);
  weights.push(lower,1-h-lower-upper,upper,h);
  pos[j+1]+=.04
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({skinning:true,map:rig.material.map,vertexColors:true,roughness:.89,side:T.DoubleSide});
 // Reuse the light and dark folds from the field uniform without dyeing
 // the khaki shirt olive. The atlas is sampled in its original sRGB space.
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec3 fabricSample=texture2D(map,vUv).rgb;
    float fabricLight=dot(fabricSample,vec3(.36,.55,.09));
    diffuseColor.rgb*=clamp(.99+2.35*(fabricLight-.365),.48,1.51);
   #endif
  `)
 };
 instructorKit.uniform={g,mat};dress(g,mat)
}
function instructorIdle(u,dt){
 const remember=b=>{if(!u.rest.has(b))u.rest.set(b,b.quaternion.clone());return b};
 sample(u,false,remember);
 idleMotion(u,true,dt,remember);
 if(u.line?.until>clock){
  const nod=smooth((u.line.until-clock)*3)*smooth((clock-u.briefAt)*3);
  remember(u.bones.head).rotateX(nod*(.08+.061*Math.sin(clock*6)))
 }
}

// Local +Y runs up the belt, -X is the outside of the right hip.
function pistolHolster(doc){
 const belt=new T.Group();belt.name='M1911 belt holster';
 doc.bones.pelvis.add(belt);doc.holster=belt;
 belt.position.set(-.201,.177,.008);belt.rotation.set(-.17,.04,-.105);
 if(equipmentCache.has('Holster leather')){
  belt.add(equipmentCache.get('Holster leather').clone());return
 }
 const shell=new T.Group(),leather=0x884026,edge=0xb56a40;
 function contour(y,w,back,front){
  return Array.from({length:24},(_,i)=>{
   const a=i*Math.PI/12,round=x=>Math.sign(x)*Math.abs(x)**.64;
   return V(w*round(Math.cos(a)),(front+back)/2+(front-back)/2*round(Math.sin(a)),y)
  })
 }
 const rows=[[-.202,.021,.001,.057],[-.194,.033,-.025,.075],[-.118,.037,-.035,.077],
  [-.074,.04,-.041,.073],[-.051,.042,-.086,.076],[-.011,.044,-.092,.077],
  [.015,.046,-.084,.075],[.019,.041,-.081,.071],[.016,.035,-.075,.066],
  [-.041,.033,-.071,.063],[-.097,.028,-.019,.062],[-.186,.023,-.009,.059]];
 const positions=[],colors=[],faces=[];
 rows.forEach(([y,w,lo,hi],j)=>{
  contour(y,w,lo,hi).forEach((p,i)=>{
   positions.push(...p.toArray());
   const tone=new T.Color(j>7?0x422419:j>=6?edge:leather).convertSRGBToLinear();
   colors.push(...tone.multiplyScalar(.94+.08*Math.sin(i*4+j)).toArray());
   if(j){const k=j*24+i,n=j*24+(i+1)%24;faces.push(k-24,k,n,k-24,n,n-24)}
  })
 });
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(faces);geo.computeVertexNormals();
 const pouch=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.63}));
 pouch.castShadow=true;shell.add(pouch);
 // Wrap the straps behind the belt before returning over the pouch.
 for(const z of [-.043,.042]){
  const loop=new T.CatmullRomCurve3([V(.069,z,-.068),V(.069,z,.043),V(.042,z,.055),V(-.04,z,.04),V(-.046,z,-.019),V(-.043,z,-.056)]);
  const band=new T.TubeGeometry(loop,12,.006,8,false);
  band.translate(0,0,-z);band.scale(1,1,2.8);band.translate(0,0,z);
  prop(0,0,0,1,1,1,0x9b4a2e,band,shell);
  prop(-.053,z,.007,.013,.024,.024,0x38291e,ball,shell);
  prop(-.058,z,.008,.006,.014,.014,0x84715a,ball,shell)
 }
 const seam=new T.CatmullRomCurve3([V(-.031,-.081,.011),V(-.033,-.083,-.04),V(-.032,-.023,-.088),V(-.026,-.004,-.182),V(-.022,.034,-.196),V(-.027,.062,-.178),V(-.034,.061,.007)]);
 const stitch=new T.InstancedMesh(new T.CylinderGeometry(.0017,.0017,.008,5),new T.MeshStandardMaterial({color:0xe0b67b}),32);
 const o=new T.Object3D();
 for(let j=0;j<32;j++){
  o.position.copy(seam.getPointAt(j/31));o.quaternion.setFromUnitVectors(Y,seam.getTangentAt(j/31));o.updateMatrix();stitch.setMatrixAt(j,o.matrix)
 }
 shell.scale.set(.81,1,.91);
 shell.add(stitch);equipmentCache.set('Holster leather',shell);belt.add(shell)
}
function fieldHandset(doc){
 // A medic holsters the pistol and uses both hands. An engineer lowers the
 // shotgun in the right hand and works the radio with the left alone. So does a radio operator with a rifle.
 const oneHand=doc.role==='engineer'||doc.role==='radio';
 const radio=new T.Group(),caseColor=0x424632,black=0x242523;
 scene.add(radio);
 const detail=(x,y,z,w,h,d,c,shape)=>prop(x,z,y,w,d,h,c,shape,radio);
 detail(0,0,0,.109,.225,.07,caseColor);
 detail(0,-.107,0,.116,.034,.075,black);
 detail(0,.104,0,.115,.029,.076,black);
 for(let i=0;i<6;i++)detail(0,.03+i*.01,.036,.08,.005,.006,black);
 // Battery cover and belt clip on the outward face.
 detail(0,-.024,-.037,.091,.137,.01,0x343929);
 detail(0,.014,-.047,.032,.128,.013,black);
 detail(0,.067,-.05,.044,.016,.018,iron);
 const light=detail(.026,.092,.039,.012,.011,.009,0xa2ec42);
 const keys=[-.03,0,.03].map(x=>detail(x,-.012,.04,.021,.018,.012,x?black:0xf09141));
 const dial=detail(-.03,.133,0,.031,.034,.031,black,pole);
 prop(0,.21,.51,.15,.52,.045,0xffb845,box,dial);
 detail(.035,.143,0,.022,.067,.022,black,pole);
 const aerial=detail(.035,.17,0,.008,.01,.008,0xd1c8b6,pole);
 const cap=detail(.035,.17,0,.014,.024,.014,black,pole);
 // The handset sits in a canvas belt sleeve between calls.
 const sleeve=new T.Group();doc.bones.pelvis.add(sleeve);

 sleeve.name='Radio belt sleeve';
 // The back of the case is outward, so it comes up facing him.
 const facing=new T.Quaternion().setFromAxisAngle(Y,Math.PI);
 sleeve.position.set(.218,.112,.008);sleeve.rotation.set(.06,1.48,0);
 // Two webbing tabs bridge the back of the sleeve to the waist.
 for(const x of [-.034,.034]){
  prop(x,-.05,.035,.027,.065,.09,0x584025,box,sleeve);
  prop(Math.sign(x)*.052,0,-.006,.012,.084,.143,0x75532e,box,sleeve)
 }
 prop(0,0,-.078,.111,.084,.012,0x674727,box,sleeve);
 prop(0,.037,-.008,.111,.014,.14,0x976f38,box,sleeve);
 prop(0,.043,.05,.113,.012,.018,0xc19a58,box,sleeve);
 prop(0,.047,.006,.026,.008,.095,0x76532d,box,sleeve);
 prop(0,.052,-.028,.016,.01,.016,0xc89942,ball,sleeve);
 // The case and sleeve never come apart, so each draws as one piece. The dial, light and aerial move.
 weld(radio,radio.children.filter(m=>![light,dial,aerial,cap].includes(m)));weld(sleeve);
 let hold;
 if(!oneHand&&doc.skin){
  hold=doc.radioHand=new T.Mesh(radioShape(),doc.skin);hold.name='Radio hand';hold.visible=false;
  hold.castShadow=hold.receiveShadow=true;radio.add(hold)
 }
 const turnL=radioTurn(),dipL=radioTurn(new T.Vector3(0,-.72,.7),X);
 const belt=doc.holster;
 const gun=doc.carbine,home=gun.position.clone(),rest=gun.quaternion.clone();
 const parked=gun.clone();if(belt)belt.add(parked);parked.position.set(0,.03,-.04);parked.rotation.set(Math.PI/2,0,0);parked.visible=false;
 const pulse=(x,start,end,fade)=>smooth((x-start)/fade)*smooth((end-x)/fade);
 // How the right hand hangs from its forearm when it holds nothing.
 const slack=new T.Quaternion();
 doc.model.traverse(m=>{
  if(!m.isSkinnedMesh||m.name!=='Infantry_1')return;
  const {bones,boneInverses}=m.skeleton,at=n=>boneInverses[bones.indexOf(doc.bones[n])];
  slack.setFromRotationMatrix(at('forearm.R').clone().multiply(at('hand.R').clone().invert()))
 });
 // Where the hands go. The case is held up in front of the collarbone with the aerial
 // leaning to his right, so both forearms stay clear of his chest and both wrists stay straight.
 const Q=(...a)=>new T.Quaternion(...a).normalize(),P=(x,y,z)=>new T.Vector3(x,y,z);
 const workAt=P(.057,.194,.295),workTurn=Q(-.2332,.965,.1202,-.0016),earTurn=Q(.267,.6488,-.5188,-.4885);
 const wrist=new T.Vector3(...radioWrist).multiplyScalar(.001),dip=P(.07,.124,-.063);
 const pinch=(fingers,palm)=>{const x=palm.addScaledVector(fingers.normalize(),-palm.dot(fingers)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,fingers,x.clone().cross(fingers)))};
 const tipIn=pinch(P(.83,.35,.43),P(.3,-.6,-.6)),tipOut=pinch(P(.62,.64,.45),P(.3,-.6,-.6));
 const mix=(a,b,k)=>a.clone().lerp(b,k),arc=k=>Math.sin(clamp(k,0,1)*Math.PI);
 function call(t,remember){
  const step=(a,b)=>smooth((t-a)/(b-a));
  const reach=step(.5,1.5)-step(11.45,12.4);
  const rise=clamp((t-1.55)/1.4,0,1)-clamp((t-10.1)/1.3,0,1),lift=smooth(rise);
  const listen=step(4.35,5.6)-step(8.25,9.35);
  // The pistol leaves the hand only once it is seated in the holster.
  const draw=oneHand?0:step(.03,1.3)-step(11.15,12.42),free=step(1.3,1.6)-step(10.85,11.15);
  const two=oneHand?0:step(1.65,2.85)-step(3.75,4.8)+step(8.45,9.5)-step(10.05,11.05);
  const aside=step(3,3.7)-step(9.55,10),out=step(2.95,3.7)-step(9.55,10.05);
  const nod=pulse(t,6.72,7.55,.39);
  const world=o=>o.getWorldQuaternion(new T.Quaternion()),facingRoot=doc.root.quaternion,around=v=>v.applyQuaternion(facingRoot);
  gun.position.copy(home);gun.quaternion.copy(rest);
  gun.visible=draw<.999;parked.visible=!gun.visible;
  if(!t){
   if(radio.parent!==sleeve)sleeve.add(radio);
   radio.position.set(0,.001,0);radio.quaternion.copy(facing);radio.scale.setScalar(.79);radio.visible=true;if(hold)hold.visible=false;
   aerial.scale.y=.01;aerial.position.y=.175;cap.position.y=.18;light.visible=false;
   return
  }
  if(radio.parent!==scene)scene.add(radio);
  radio.visible=doc.root.visible;
  // He starts from both hands on the shotgun.
  if(oneHand&&doc.foreEnd)reachLeft(doc,remember,localPoint(doc.foreEnd,V(.051,-.052,-.012)),1);
  const check=reach-listen;
  remember(doc.spine).rotateY(-.13*lift+.1*check);
  doc.spine.rotateX(.12*lift+.07*check);
  remember(doc.bones.chest).rotateY(-.1*listen);
  remember(doc.bones.neck).rotateY(.18*check-.17*listen);
  remember(doc.bones.head).rotateX(.39*check+.15*listen+.13*nod);
  doc.bones.head.rotateZ(-.2*listen);
  const hand=doc.bones['hand.L'],head=doc.bones.head,chest=doc.bones.chest;
  const holster=localPoint(sleeve,V(0,0,.001)),stowed=world(sleeve).multiply(facing);
  const work=world(chest).multiply(workTurn),atEar=world(head).multiply(earTurn);
  // The grille sits against the ear and the mouthpiece by the mouth.
  const ear=localPoint(head,V(.116,.009,.079)).sub(P(0,.059,.039).applyQuaternion(atEar));
  // The case comes straight up out of the holder before it swings to the front.
  const across=smooth((rise-.2)/.8),turned=stowed.clone().slerp(work,across).slerp(atEar,listen);
  const own=smooth((rise-.2)/.45);
  const held=mix(mix(localPoint(chest,workAt.clone()),ear,listen).add(wrist.clone().applyQuaternion(turned)),holster.clone().add(around(dip.clone())),1-across);
  held.y+=.1*smooth(rise/.4)*(1-across);
  held.add(around(P(.13,0,.1)).multiplyScalar(arc(across))).add(around(P(.05,0,.05)).multiplyScalar(arc(listen)));
  // Reach round the outside of the pouches to the belt.
  held.add(around(P(.13,.02,.09)).multiplyScalar(arc(reach)*(1-lift)));
  const elbowL=mix(mix(P(.3,-.05,-1),P(.8,.08,-.62),across),P(.63,-.62,1.16),listen).add(P(.8*arc(across)+1.3*arc(reach),0,0));
  const gripL=facingRoot.clone().multiply(dipL).slerp(turned.clone().multiply(turnL),own);
  const turn=poseArm(doc,remember,'L',held,reach,elbowL,gripL);
  const taken=step(1.5,1.55)-step(11.4,11.45);
  // Once he has shifted his grip the case is fixed in his hand.
  radio.scale.setScalar(.79+.21*lift);
  const inHand=turn.clone().multiply(turnL.clone().invert()),palm=worldPos(hand);
  radio.quaternion.copy(stowed).slerp(turned.slerp(inHand,own),taken);
  radio.position.copy(holster).lerp(mix(palm.clone().sub(around(dip.clone())),palm.sub(wrist.clone().applyQuaternion(radio.quaternion)),own),taken);
  if(hold){hold.visible=own>.97;hold.scale.setScalar(.89/radio.scale.x)}
  aerial.scale.y=.01+(oneHand?.245:.18)*out;
  aerial.position.y=.17+aerial.scale.y/2;cap.position.y=.17+aerial.scale.y;
  light.visible=listen>.2;
  radio.updateWorldMatrix(true,true);
  if(oneHand){
   // Muzzle low and outside the boot, stock tucked against the forearm.
   const low=step(.2,1.15)-step(11.2,12.3),arm=remember(doc.bones['hand.R']);
   const aim=doc.muzzle.getWorldDirection(new T.Vector3()),down=V(.06,.66,-.75).normalize().applyQuaternion(facingRoot);
   const carry=new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(aim,down),low).multiply(world(arm));
   reachLeft(doc,remember,localPoint(doc.root,V(-.33,.17,1.02)),low,V(-.86,-.5,-1.1),'R');
   arm.updateWorldMatrix(true,false);arm.quaternion.copy(world(arm.parent).invert().multiply(carry));
   return
  }
  const right=remember(doc.bones['hand.R']);
  // The pistol comes down beside the hip with the muzzle low, then slides in from above.
  const seated=world(parked),seat=worldPos(parked),level=world(gun),from=worldPos(gun);
  const low=facingRoot.clone().multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(...(()=>{const z=P(-.25,-.75,.6).normalize(),x=P(1,0,0).addScaledVector(z,-z.x).normalize();return [x,z.clone().cross(x),z]})())));
  const over=seat.clone().add(around(P(-.17,.09,.2))),a=1-draw;
  const heading=level.clone().slerp(low,smooth(draw/.6)).slerp(seated,smooth((draw-.5)/.5));
  const place=from.multiplyScalar(a*a).addScaledVector(over,2*a*draw).addScaledVector(seat,draw*draw);
  const grip=heading.clone().multiply(rest.clone().invert()),carry=place.clone().sub(home.clone().applyQuaternion(grip)).add(around(P(-.05,.03,0)).multiplyScalar(free));
  // Then the hand goes up to the aerial, round the outside of his chest. While he listens it hangs at his side.
  const tipTurn=chest.getWorldQuaternion(new T.Quaternion()).multiply(tipIn.clone().slerp(tipOut,out));
  const tip=worldPos(cap).sub(P(-.012,.14,.016).applyQuaternion(tipTurn));
  const hang=localPoint(doc.root,V(-.38,.05,.975));
  const clear=localPoint(doc.root,V(-.42,.3,1.15)),off=1-two;
  const target=mix(carry,hang,aside).multiplyScalar(off*off).addScaledVector(clear,2*off*two).addScaledVector(tip,two*two);
  const elbow=mix(mix(P(-.5,-.75,-1),P(-.4,-1,-.1),aside),mix(P(-.77,-.28,.2),P(-.64,-.61,-.13),out),two).add(P(-.9*arc(two)-1.1*arc(draw),0,0));
  const busy=Math.min(1,draw*6);
  // An empty hand follows its forearm.
  const loose=()=>world(right.parent).multiply(slack);
  if(free>0){reachLeft(doc,remember,target,1,elbow.clone(),'R');right.updateWorldMatrix(true,false)}
  const pose=free>0?grip.clone().slerp(loose(),Math.max(aside,smooth(two*3))).slerp(tipTurn,two):grip;
  poseArm(doc,remember,'R',target,busy,elbow,pose);
  if(gun.visible&&draw>0){
   right.updateWorldMatrix(true,false);
   gun.position.copy(home);gun.quaternion.copy(rest)
  }
 }
 // Both hands start from the ready grip, not from last frame's holstered pistol.
 const ready=()=>{gun.position.copy(home);gun.quaternion.copy(rest)};
 return {call,ready,radio,belt,sleeve,parked}
}
// Drop the call at once and put the radio back in its sleeve.
function clearHandset(u){
 if(!u.handset||!u.callTime)return;
 u.handset.call(0,b=>b);u.callTime=0;u.returnCall=false
}
function radioIdle(u,remember,dt,idle){
 if(kids||u.federation||u.lost||u.actor||u.hp<=0)return false;
 u.nextCall??=clock+30+u.seed*7%45;
 if(!u.handset){u.handset=fieldHandset(u);u.handset.call(0,b=>b)}
 if(!u.callTime){
  if(!idle||u.quiet<4||clock<u.nextCall||u.smoke)return false;
  // One radio call at a time in a squad.
  if(units.some(v=>v!==u&&v.callTime&&D(v.p,u.p)<20)){u.nextCall=clock+20;return false}
  u.callTime=.001
 }
 if(!idle)u.returnCall=true;
 if(u.returnCall){
  if(u.callTime<6)u.callTime=Math.max(0,u.callTime-dt*5.8);
  else u.callTime+=dt*5.8
 }else u.callTime+=dt;
 if(!u.callTime||u.callTime>=12.45){
  u.handset.call(0,remember);u.callTime=0;u.returnCall=false;u.nextCall=clock+80+u.seed*7%50;return false
 }
 // Let the idle sway die away instead of dropping it.
 idleMotion(u,false,dt,remember);
 u.handset.call(u.callTime,remember);return true
}
