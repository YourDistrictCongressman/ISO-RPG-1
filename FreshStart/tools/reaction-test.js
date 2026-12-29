// Put a Scout out of reach and shoot at every kind of enemy. Nobody may stand there and take it.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)};
 const kinds={},scout=team().find(u=>u.role==='scout')||kit(team()[0],'scout'),foes=units.filter(u=>u.enemy&&!u.tank&&!u.actor);
 phase=1;clearFog=true;
 for(const u of units){u.patrol=null;if(u.enemy)u.home=u.p.clone();else if(u!==scout)u.lost=true}
 scout.hp=scout.max=1e6;scout.watch=scout.holdFire=true;let shot=0;
 for(const [i,e] of foes.entries())for(let n=0;n<2;n++){
  if(e.absorbed||e.hp<=0)continue;
  for(const v of units)if(v.enemy){v.lost=v!==e&&D(v.home,e.home)>12;v.p.copy(v.home);v.hp=v.max=1000;Object.assign(v,{react:null,investigate:null,path:[],slot:null,aware:null,fleeing:false,holdBack:false,hunker:0,prone:false,reactAt:0,rattled:0,warned:null,alertUntil:0,flat:0,kneel:0,threat:null})}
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
