function check(){
 
 const east=process.argv.includes('--east');
 let doorOpened=false,turning=false,blocked=false,obstacle;
 const lane=process.argv.includes('--lane');
 const plane=scene.getObjectByName('Courier');
 function march(x,z,t){
  if(!operation.cinematic){select(team().filter(u=>!east||u!==ridge.hero||z===12));order(V(x,z),null,false)}
  for(let i=0;i<t*30&&!ended;i++){
   if(lane&&!obstacle&&operation.markers().some(m=>m[2].startsWith('Launch 99'))){
    obstacle=fieldUnit('tank',0,-5,true);
    obstacle.cd=15
   }
   update(1/30);
   if(plane.getObjectByName('Forward door').rotation.y< -1.5)doorOpened=true;
   if(!turning)turning=team().some(u=>u.stationJob?.elapsed>.15&&!u.carbine.visible);
   if(operation.cinematic){
    const occupied=units.some(u=>alive(u)&&Math.abs(u.p.x)<(u.tank?9:7.8));
    if(occupied&&plane.position.z<8)throw Error('Takeoff before runway clear');
    if(occupied)blocked=true
   }
  }
  if(process.argv.includes('--verbose'))console.log(Math.round(clock),operation.goal(),team().map(u=>u.role+u.hp))
 }
 // The squad comes in from the east road, so walk to the middle first.
 if(!east){march(0,27,9);march(-14,11,11);march(-31,11.4,9);march(-31.6,5.2,9);march(-20,4,10);march(-18,-16,12);march(-26,-29.65,16)}
 else{
  select(team());toggleSpread();
  march(8,9,9);
 }
 for(const s of east?[1,-1]:[-1,1]){
  if(east&&s<0){march(33,-13,30);march(22,-6,14);march(8,7,12);march(-14,14,12)}
  march(s<0?-14:22,s<0?14:-6,16);
  for(let i=0;i<3&&operation.markers().some(m=>m[1]===(s<0?5.2:-17.4));i++)march(s<0?-31.6:33,s<0?5.2:-17.4,14)
 }
 for(let i=0;i<8&&!ended;i++)march(-3.7,12,10);
 if(units.filter(u=>!u.enemy&&u.role==='bazooka').length!==(east?1:2))throw Error('Relay reinforcement missing');
 if(!units.some(u=>u!==obstacle&&u.enemy&&u.tank))throw Error('Fuel alarm sent no armor');
 if(units.some(u=>!u.enemy&&u.tank))throw Error('Unearned armor');
 console.log(operation.result,Math.round(clock),team().length,'survivors',east?'armor alerted':'relay seized');
 if(lane&&(!obstacle||!alive(obstacle)||Math.abs(obstacle.p.x)<9))throw Error('Tank still blocking runway');
 if(!turning||lane&&!blocked)throw Error('Missing valve work or runway hold');
 if(!doorOpened||!plane.getObjectByName('Courier pilot')||plane.getObjectByName('Forward door').rotation.y!==0)throw Error('Boarding incomplete');
 if(operation.result!=='Courier airborne')throw Error(operation.result||'Grounded')
}
