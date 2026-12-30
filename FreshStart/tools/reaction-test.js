// Put a Scout out of reach and shoot at every kind of enemy. Nobody may stand there and take it.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)};
 // Nobody on the Test Range answers fire. That is what makes it a range.
 if(practice){console.log('Nothing to check: enemies on the Test Range do not react');return}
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
