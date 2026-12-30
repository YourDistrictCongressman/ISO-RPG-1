// Nothing solid stands on a road, a track or in a stream bed. Run with --roads.
function check(){
 // Meant to be there: the bus, the pilot's plane, the Hobo's boxcar on its siding, the barracks drive,
 // the pump house at the end of its own track
 const meant={ranch:[[0,6]],rail:[[-34,23.5]],base:[[0,15]],locks:[[-19,3.2]],airfield:[[0,8]]}[operation?.id||location.search.match(/mission=(\w+)/)?.[1]]||[];
 const found=[],on=(b,x,z)=>Math.abs(b.x-x)<b.w/2&&Math.abs(b.z-z)<b.d/2;
 const lines=operation?.routes||operation?.lines||[];
 for(const b of blocks){
  if(b.destroyed||b.rails||b.wire||b.vehicle||meant.some(([x,z])=>Math.hypot(b.x-x,b.z-z)<.6))continue;
  const big=b.h>1.9&&b.w*b.d>5&&!b.tree;
  let worst=9;
  for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
   const x=b.x+(i/8-.5)*b.w,z=b.z+(j/8-.5)*b.d;
   if(creek)worst=Math.min(worst,Math.abs(x-creekCenter(z))-1.9);
   else if(lines.length)worst=Math.min(worst,nearRoute(lines,x,z))
  }
  if(worst<(big?0:-.6))found.push([big?'BUILDING':b.kind||'solid',+b.x.toFixed(1),+b.z.toFixed(1),'size',+b.w.toFixed(1),+b.d.toFixed(1),+b.h.toFixed(1),'over by',+(-worst).toFixed(2)].join(' '))
 }
 console.log(found.length?found.join('\n'):'clear');
 if(found.some(f=>f.startsWith('BUILDING')))throw Error('building on a road')
}
