// Put a Scout out of reach and shoot at every kind of enemy. Nobody may stand there and take it.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)};
 // Nobody on the Test Range answers fire. That is what makes it a range.
 if(practice){console.log('Nothing to check: enemies on the Test Range do not react');return}
 if(process.argv.includes('--cover'))return coverRules(assert);
 const kinds={},scout=team().find(u=>u.role==='scout')||kit(team()[0],'scout'),foes=units.filter(u=>u.enemy&&!u.tank&&!u.actor);
 phase=1;clearFog=true;
 for(const u of units){u.patrol=null;if(u.enemy)u.home=u.p.clone();else if(u!==scout)u.lost=true}
 scout.hp=scout.max=1e6;scout.watch=scout.holdFire=true;let shot=0;
 // With --blast, a grenade lands beside every post. Everybody close has to get down or get moving.
 if(process.argv.includes('--blast')){
  const lines={};let near=0;
  for(const e of foes){
   if(!alive(e)||e.tower)continue;
   for(const v of foes){v.p.copy(v.home);v.hp=v.max=1000;Object.assign(v,{react:null,investigate:null,path:[],slot:null,aware:null,fleeing:false,holdBack:false,hunker:0,prone:false,reactAt:0,rattled:0,warned:null,contact:null,flat:0,kneel:0,threat:null})}
   const p=groundV(e.home.x+1.7,e.home.z);scout.p.copy(groundV(e.home.x,Math.min(fieldLimit-2,e.home.z+30)));
   update(1/30);const group=foes.filter(v=>alive(v)&&!v.absorbed&&!v.tower&&D(v.p,p)<2.6).map(v=>[v,v.p.clone(),0]);
   detonate(p);
   for(let i=0;i<75;i++){update(1/30);for(const g of group){g[2]=Math.max(g[2],D(g[0].p,g[1]),g[0].kneel>.8||g[0].flat>.5||g[0].sheltered?9:0);const l=g[0].line;if(l?.until>clock)lines[l.text]=(lines[l.text]||0)+1/75}}
   for(const [v,at,moved] of group){near++;assert(moved>1.5,'stood in the open after a grenade '+[v.role,at.x|0,at.z|0,moved])}
  }
  console.log(near,'near a blast',Object.keys(lines).join(' '));return
 }
 for(const [i,e] of foes.entries())for(let n=0;n<2;n++){
  if(e.absorbed||e.hp<=0)continue;
  for(const v of units)if(v.enemy)v.home??=v.p.clone(); // Some only turn up along the way.
  for(const v of units)if(v.enemy){v.lost=v!==e&&D(v.home,e.home)>12;v.p.copy(v.home);v.hp=v.max=1000;Object.assign(v,{react:null,investigate:null,path:[],slot:null,aware:null,fleeing:false,holdBack:false,hunker:0,prone:false,reactAt:0,rattled:0,warned:null,contact:null,shotsNear:0,alertUntil:0,flat:0,kneel:0,threat:null})}
  let from;
  for(let k=0;k<48&&!from;k++){const a=k*.79+n,r=17+k%3,p=groundV(e.p.x+r*Math.cos(a),e.p.z+r*Math.sin(a));if(!hit(p.x,p.z,.3)&&clear(p,e.p,0,true)&&(ambush?insideMap(p.x,p.z,1):Math.abs(p.x)<fieldLimit&&Math.abs(p.z)<fieldLimit))from=p}
  if(!from)continue;
  scout.p.copy(from);scout.path=[];shot++;
  const start=e.p.clone();let moved=0,down=0,line='';
  update(1/30);
  for(let t=0;t<150;t++){
   if(t%45===0){const at=e.p.clone();at.y+=1.2+e.model.position.y;damage(e,20,scout.p,false,false,at)}
   update(1/30);moved=Math.max(moved,D(e.p,start));down=Math.max(down,e.kneel,e.flat);if(e.line&&e.line.until>clock)line=e.line.text
   if(e.tower)down=1
  }
  const kind=e.fleeing||e.holdBack?'back':line;kinds[kind]=(kinds[kind]||0)+1;
  assert(moved>1||down>.8,'stood still '+[e.role,e.p.x|0,e.p.z|0,moved,down,line])
 }
 console.log(shot,JSON.stringify(kinds));
 assert(shot<10||Object.keys(kinds).length>3,'one kind of answer')
}
// Rockets at full range, splash, sandbags under rifle fire, what a blast is called, and how long a search lasts.
function coverRules(assert){
 phase=1;clearFog=true;
 const foe=units.find(u=>u.enemy&&!u.tank&&!u.actor&&alive(u)),other=units.find(u=>u.enemy&&!u.tank&&!u.actor&&alive(u)&&u!==foe),mate=team().find(u=>!u.tank);
 for(const u of units)if(u!==foe&&u!==other&&u!==mate)u.lost=true;
 let spot;for(let x=-30;x<=30&&!spot;x+=2)for(let z=-30;z<=30&&!spot;z+=2)if([0,5,10,15,20,23].every(d=>!hit(x,z+d,1.8)&&outOfPlay(V(x,z+d))<=0)&&Math.abs(heightAt(x,z)-heightAt(x,z+20))<.1&&clear(V(x,z),V(x,z+22),1))spot=V(x,z);
 assert(spot,'no open lane');
 const row=roadside(spot.x,spot.z+1,4.5,.58,.94).row,mid=row[1];
 // Blocks added after loading are not on the collision grid yet.
 for(const b of row)for(let x=-1;x<2;x++)for(let z=-1;z<2;z++){const k=(Math.floor(b.x/5)+x)*100+Math.floor(b.z/5)+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b)}
 const still=u=>Object.assign(u,{path:[],react:null,investigate:null,slot:null,aware:null,fleeing:false,holdBack:false,contact:null,warned:null,reactAt:0,holdFire:true,patrol:null,absorbed:null});
 const reset=()=>{for(const b of row)setBroken(b,false);for(const [u,x] of [[foe,0],[other,1.9]]){still(u);u.hp=u.max=100;u.p.copy(groundV(spot.x+x,spot.z))}still(mate)};
 const at={enemy:false,role:'bazooka',station:mate.station,p:groundV(spot.x,spot.z+20.5)};
 const shoot=(u,d)=>{const m=prop(spot.x,spot.z+d,heightAt(spot.x,spot.z+d)+1.3,.05,.05,.05,iron),aim=V(mid.x,mid.z,heightAt(mid.x,mid.z)+.5).sub(m.position).normalize();
  shots.push({u,m,rocket:u.role==='bazooka',v:aim.multiplyScalar(u.role==='bazooka'?32:weapons.bullet),ttl:u.role==='bazooka'?Math.max(18,unitRange(u)+1)/32:.2});for(let i=0;i<40&&shots.length;i++)stepShots(1/30)};
 assert(unitRange(at)>20&&unitRange(at)<=21.1,'AT range '+unitRange(at));
 reset();shoot(at,20);assert(mid.destroyed,'a rocket from full range breaks the bags');
 assert(foe.hp<100&&other.hp<100&&foe.hp<other.hp,'splash behind the bags '+[foe.hp,other.hp]);const hurt=[foe.hp,other.hp];
 // Rifle fire: a while, a torn look at three quarters, still cover until it goes.
 reset();mate.p.copy(groundV(spot.x,spot.z+9));let n=0,torn=0;while(!mid.destroyed&&n<400){shoot(mate,8);n++;if(mid.worn&&!torn){torn=n;assert(!mid.destroyed&&mid.integrity<=mid.durability*.25&&!mid.meshes[0].visible&&bagsLeft(),'torn bay still stands')}}
 function bagsLeft(){return hit(mid.x,mid.z,0)===mid&&mid.h>.9}
 assert(n>25&&n<120&&torn>n*.7&&!mid.worn,'rifle rounds '+[torn,n]);setBroken(mid,false);assert(mid.meshes[0].visible&&!mid.worn,'clean again');
 // A rifle gets through a drum or a crate in time but never a wall. A gun on a vehicle gets through all of them, and fast.
 const wear=(kind,round)=>{const b={kind,x:400,z:400,w:.7,d:.7,h:1,integrity:105,durability:105,meshes:[],instances:[],rubble:{visible:false,userData:{}}};let n=0;while(!b.destroyed&&n<400){wearCover(b,{u:mate,m:{position:b},...round});n++}return n};
 const small=['fixture','crate','wall'].map(k=>wear(k)),big=['fixture','crate','wall','stone'].map(k=>wear(k,{power:[10,.5]}));
 assert(small[0]>20&&small[0]<80&&small[1]===small[0]&&small[2]===400&&big[0]<15&&big[2]<50&&big[3]<400,'cover wear '+[small,big]);
 const says=f=>{reset();nearbyCalls.clear();foe.line=other.line=null;f(groundV(spot.x+.4,spot.z-1.6));return [foe,other].map(u=>u.line?.text||'').join(' ')};
 let tank='',frag='';for(let i=0;i<14;i++){tank+=says(p=>detonate(p,{tank:true,enemy:true},false,undefined,mate.p,{hits:new Map()}));frag+=says(p=>detonate(p,null,false,undefined,mate.p))}
 assert(/Tank/.test(tank)&&!/Grenade/.test(tank)&&/Grenade/.test(frag),'calls '+tank+' / '+frag);
 // He loses sight of everybody and looks for half a minute before walking back.
 reset();for(const b of row)setBroken(b,true,true);other.lost=true;clearFog=false;for(const u of units)if(!u.enemy){u.lost=false;u.p.set(400+u.seed%7,0,400);u.path=[]}
 foe.holdFire=false;
 engage(foe,groundV(spot.x,spot.z+9),true);const from=clock;let gone=0,moved=0;for(let i=0;i<60*30&&!gone;i++){update(1/30);moved=Math.max(moved,D(foe.p,spot));if(!foe.contact||foe.contact.returning)gone=clock-from}
 assert(gone>=30&&gone<45,'search '+[gone,moved]);
 // Ordered fire: a rifleman shoots up the bay he was told to, on a roadside row and at a gunner's post.
 reset();mate.holdFire=false;for(const u of [foe,other])u.lost=true;const post={p:groundV(spot.x,spot.z+1),root:{rotation:{y:0}}};
 for(const pick of [()=>mid,()=>{for(const b of row)setBroken(b,true,true);emplace(post,0,true);return ridge.works.at(-1)}]){
  const b=pick();mate.p.copy(groundV(b.x,b.z+8));mate.root.rotation.y=Math.PI;
  forceOrder([mate],{ground:true,b,hp:1,p:groundV(b.x,b.z),aimHeight:Math.min(.8,b.h*.65)});assert(mate.forced?.b===b,'rifle takes the order');
  const from=clock;for(let i=0;i<90*30&&!b.destroyed;i++){ended=false;mate.hp=mate.max||100;update(1/30)}
  console.log('ordered fire',b.destroyed,(clock-from).toFixed(1)+'s',b.integrity);assert(b.destroyed&&clock-from>5,'ordered fire breaks the bags')
 }
 console.log('Cover rules passed. Splash',100-hurt[0],100-hurt[1],'rifle rounds',torn,n,'search',gone.toFixed(1),'moved',moved.toFixed(1),foe.role)
}
