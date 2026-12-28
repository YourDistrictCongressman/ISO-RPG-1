'use strict';
// Dry Creekbed. The wash is cut into the ground on the west side of the map and
// runs on at the same detail well past the edge of play.
const creekArea=[-36,27,-70,22];
// The painted ground reaches far enough that its end is never on screen.
const creekLand={wide:80,deep:210,x:-4.5,z:-24};
function creekCenter(z){
 return -26.6-3.4*Math.exp(-((z+26)**2)/90)+2*Math.sin((-10-z)*.155)+1.1*Math.sin(z*.066+.8)+.32*Math.sin(z*1.13)
}
const creekBed=z=>1.75+.42*Math.sin(z*.47)+.2*Math.sin(z*1.31+2);
// How far the ground drops below the desert floor. The outside of each bend is
// cut steeper than the inside, and a thin low channel winds along the bed.
function creekDip(x,z){
 const k=x-creekCenter(z),d=Math.abs(k);
 if(d>7)return 0;
 const bend=creekCenter(z+3)+creekCenter(z-3)-2*creekCenter(z),steep=clamp(k*bend*.9,-.55,.55),run=2.35+steep;
 const deep=(.96+.14*Math.sin(z*.23))*smooth((z+126)/8)*smooth((78-z)/8);
 const lip=.05*Math.sin(z*2.3+x)*Math.exp(-((d-creekBed(z)-run)**2)/.3);
 return deep*(1-smooth((d-creekBed(z))/run))+.07*Math.exp(-((k-.8*Math.sin(z*.61))**2)/.16)*smooth(1.6-d)+lip
}
function creekHeight(x,z){
 if(layout?.map==='blank')return 0;
 const out=Math.max(creekArea[0]-x,x-creekArea[1],creekArea[2]-z,z-creekArea[3]);
 // Beyond the edge of play the desert rolls a little, except along the road and wash.
 let dune=0;
 if(out>2){const road=smooth((Math.abs(x)-5)/9),bank=smooth((Math.abs(x-creekCenter(z))-5)/7);dune=(1.9*terrainNoise(x,z,15,8)+.5*terrainNoise(x,z,6,3)-.3)*smooth((out-2)/12)*road*bank*smooth((creekLand.deep/2-Math.abs(z-creekLand.z))/12)*smooth((38-Math.abs(x-creekLand.x))/4)}
 return Math.max(0,dune)-creekDip(x,z)
}
function creekGround(){
 const {wide,deep,x,z}=creekLand,g=new T.PlaneGeometry(wide,deep,208,280),p=g.attributes.position,uv=g.attributes.uv;
 // Columns crowd in around the wash so its banks stay smooth.
 for(let i=0;i<p.count;i++){
  const u=(p.getX(i)/wide+.5),c=(-26.6-x)/wide+.5,k=u-c,s=k<0?c:1-c,t=Math.abs(k)/s,q=c+Math.sign(k)*s*(.42*t+.58*t*t*t);
  const px=(q-.5)*wide+x,pz=z-p.getY(i);
  p.setX(i,px-x);p.setZ(i,creekHeight(px,pz));uv.setX(i,q)
 }
 g.computeVertexNormals();return g
}
// Draw in world coordinates on the ground canvas.
function onCreekLand(draw){
 dc.save();dc.scale(2048/creekLand.wide,2048/creekLand.deep);dc.translate(creekLand.wide/2-creekLand.x,creekLand.deep/2-creekLand.z);draw();dc.restore()
}
function paintCreek(){
 let grain=37;
 const roll=()=>((grain=grain*16807%2147483647)/2147483647),top=creekLand.z-creekLand.deep/2,end=top+creekLand.deep;
 onCreekLand(()=>{
  // The county road.
  dc.fillStyle='#926a49';dc.fillRect(-3.12,top,6.24,creekLand.deep);
  for(let i=0;i<12;i++){dc.fillStyle=i%3?'#65472e29':'#e3ae7533';dc.fillRect((i%6-2.5)*.95,top,.18+roll()*.2,creekLand.deep)}
  for(let z=top;z<end;z+=.075)for(const side of [-1,1]){dc.fillStyle='#d49a64';dc.fillRect(side*3.12-roll()*.18,z,.2,.1)}
  // Banks: crumbled soil at the lip, a darker cut face and pale sand below.
  const step=.09;
  for(let z=top;z<end;z+=step){
   const c=creekCenter(z),b=creekBed(z);
   for(const s of [-1,1]){
    const strip=(from,to,color)=>{dc.fillStyle=color;dc.fillRect(Math.min(c+s*from,c+s*to),z,Math.abs(to-from),step+.03)};
    strip(b-.1,b+2.5+.35*roll(),'#a4683f40');strip(b+.05,b+1.95+.28*roll(),'#8f563455');strip(b+.35+.2*roll(),b+1.5+.2*roll(),'#7a452a4a');
    strip(b+1.75+.3*roll(),b+1.95+.4*roll(),'#6b3c2538')
   }
   dc.fillStyle='#ddab76';dc.fillRect(c-b-.12*roll(),z,2*b+.24*roll(),step+.03)
  }
  // Layers in the cut face, broken by gullies.
  for(let i=0;i<2600;i++){
   const z=top+roll()*creekLand.deep,s=roll()<.5?-1:1,x=creekCenter(z)+s*(creekBed(z)+.25+1.6*roll());
   dc.fillStyle=['#5f35213d','#c98d5b52','#87502f4d'][i%3];dc.fillRect(x,z,.05+.09*roll(),.25+.9*roll())
  }
  for(let i=0;i<520;i++){
   const z=top+roll()*creekLand.deep,s=roll()<.5?-1:1,a=creekCenter(z)+s*creekBed(z),l=1.2+1.3*roll();
   dc.strokeStyle='#5c332044';dc.lineWidth=.05+.08*roll();dc.beginPath();dc.moveTo(a,z);dc.quadraticCurveTo(a+s*l*.5,z+.3*(roll()-.5),a+s*l,z+.7*(roll()-.5));dc.stroke()
  }
  // Flow lines and gravel bars left by the last flood.
  for(let i=0;i<26;i++){
   const o=(roll()*2-1)*.82,from=top+roll()*creekLand.deep,length=6+18*roll();
   dc.strokeStyle=i%3?'#b9824f55':'#f1cb9a66';dc.lineWidth=.05+.12*roll();dc.beginPath();
   for(let z=from;z<Math.min(end,from+length);z+=.4){const x=creekCenter(z)+o*creekBed(z)+.12*Math.sin(z*1.7+i);z===from?dc.moveTo(x,z):dc.lineTo(x,z)}dc.stroke()
  }
  for(let i=0;i<70;i++){
   const z=top+roll()*creekLand.deep,x=creekCenter(z)+(roll()*2-1)*creekBed(z)*.75,l=.7+1.9*roll(),w=.25+.4*roll();
   for(let j=0;j<95;j++){const a=roll()*6.3,r=Math.sqrt(roll());dc.fillStyle=['#8d6a4d99','#b5906d99','#6f523d88','#e4c49d99'][j%4];dc.beginPath();dc.ellipse(x+w*r*Math.cos(a),z+l*r*Math.sin(a),.03+.05*roll(),.03+.045*roll(),0,0,7);dc.fill()}
  }
  // Mud curls where the last pools dried.
  for(let i=0;i<30;i++){
   const z=top+roll()*creekLand.deep,x=creekCenter(z)+.8*Math.sin(z*.61)*.6,r=.7+.8*roll();
   dc.fillStyle='#b98b6038';dc.beginPath();dc.ellipse(x,z,r*.8,r*1.5,0,0,7);dc.fill();
   dc.strokeStyle='#6d472e6e';dc.lineWidth=.028;
   for(let u=-r;u<r;u+=.24)for(let v=-r*1.5;v<r*1.5;v+=.24){
    if((u/r/.8)**2+(v/r/1.5)**2>1)continue;
    const j=(a,b)=>.09*Math.sin(a*37.1+b*17.7+i);dc.beginPath();dc.moveTo(x+u+j(u,v),z+v+j(v,u));dc.lineTo(x+u+.24+j(u+.24,v),z+v+j(v,u+.24));dc.moveTo(x+u+j(u,v),z+v+j(v,u));dc.lineTo(x+u+j(u,v+.24),z+v+.24+j(v+.24,u));dc.stroke()
   }
  }
  // Grit over the road and bed.
  for(let i=0;i<52000;i++){
   const z=top+roll()*creekLand.deep,x=i%2?roll()*7-3.5:creekCenter(z)+(roll()*2-1)*(creekBed(z)+2.2);
   dc.fillStyle=roll()<.5?'#ffdcad30':'#522d2129';dc.fillRect(x,z,.13*roll(),.18*roll())
  }
 })
}
// A station cars can use: pull in, stop on either side of the pumps, pull out.
const forecourt={x0:-22.4,x1:-3.1,z0:-7.4,z1:1.15,pumps:-3.15,island:[-16.2,-9.4]};
function paintForecourt(){
 const {x0,z0,z1,pumps,island}=forecourt;
 let grain=911;const roll=()=>((grain=grain*16807%2147483647)/2147483647);
 onCreekLand(()=>{
  dc.save();dc.beginPath();
  // Two mouths onto the road with flared kerbs and a planted verge between.
  dc.moveTo(-3.05,z0-.9);dc.quadraticCurveTo(-4.1,z0,-5.6,z0);dc.lineTo(x0+1.6,z0);dc.quadraticCurveTo(x0,z0,x0,z0+1.8);dc.lineTo(x0,z1-1.8);dc.quadraticCurveTo(x0,z1,x0+1.6,z1);
  dc.lineTo(-5.6,z1);dc.quadraticCurveTo(-4.1,z1,-3.05,z1+.9);dc.lineTo(-3.05,z1-3.7);
  dc.quadraticCurveTo(-3.7,z1-3,-5.4,z1-3);dc.quadraticCurveTo(-6.3,z1-3,-6.3,pumps);dc.quadraticCurveTo(-6.3,z0+3,-5.4,z0+3);dc.quadraticCurveTo(-3.7,z0+3,-3.05,z0+3.7);dc.closePath();
  dc.strokeStyle='#5e412c66';dc.lineWidth=.5;dc.stroke();dc.fillStyle='#96795f';dc.fill();dc.clip();
  for(let i=0;i<7000;i++){dc.fillStyle=['#ffe3bd2c','#4a322428','#c39a6f33'][i%3];dc.fillRect(x0+roll()*20,z0-1+roll()*11,.2*roll(),.14*roll())}
  // Poured slab under the canopy.
  dc.fillStyle='#a39480';dc.fillRect(island[0]-1.2,z0+.2,island[1]-island[0]+2.4,z1-z0-.4);
  dc.strokeStyle='#6a5a4a77';dc.lineWidth=.05;for(let x=island[0]-1.2;x<=island[1]+1.3;x+=1.84){dc.beginPath();dc.moveTo(x,z0+.2);dc.lineTo(x,z1-.2);dc.stroke()}
  for(const z of [z0+2,pumps,z1-2.2]){dc.beginPath();dc.moveTo(island[0]-1.2,z);dc.lineTo(island[1]+1.2,z);dc.stroke()}
  // Worn wheel tracks loop from one mouth to the other.
  for(const o of [-.68,.68]){
   dc.strokeStyle='#4030242e';dc.lineWidth=.3;const n=z0+1.95,s=z1-1.95;
   dc.beginPath();dc.moveTo(-2.6,n+o*.9);dc.lineTo(-17,n+o);dc.bezierCurveTo(-19.8-o,n+o,-19.8-o,s-o,-17,s-o);dc.lineTo(-2.6,s-o*.9);dc.stroke()
  }
  for(let i=0;i<16;i++){const x=island[0]+roll()*(island[1]-island[0]),z=pumps+(i%2?1:-1)*(1.2+1.5*roll()),r=.15+.4*roll();dc.fillStyle='#2c231c33';dc.beginPath();dc.ellipse(x,z,r,r*.7,roll()*3,0,7);dc.fill()}
  // Painted arrows: in by the first mouth, out by the second.
  dc.fillStyle='#efe2c5b0';
  for(const [x,z,d] of [[-7.6,z0+1.95,-1],[-7.6,z1-1.95,1],[-18.2,z0+1.95,-1]]){dc.beginPath();dc.moveTo(x+d*.95,z);dc.lineTo(x+d*.25,z-.42);dc.lineTo(x+d*.25,z-.13);dc.lineTo(x-d*.8,z-.13);dc.lineTo(x-d*.8,z+.13);dc.lineTo(x+d*.25,z+.13);dc.lineTo(x+d*.25,z+.42);dc.closePath();dc.fill()}
  dc.restore()
 })
}
// The pump island, canopy and price sign. Returns the canopy so it can fade.
function gasForecourt(pumpModel){
 const {pumps,island,z0}=forecourt,mid=(island[0]+island[1])/2,s=sculpt(63),g=site(0,0),roof=[];
 s.box(mid,.07,pumps,island[1]-island[0],.14,1.15,0xb9ae9c);for(const q of [-1,1]){s.box(mid,.075,pumps+q*.59,island[1]-island[0]+.04,.13,.05,0xe0a436);s.geo(sceneryRod,mid+q*(island[1]-island[0])/2,.07,pumps,1.16,.14,1.16,0xb9ae9c);
  // Steel posts guard both ends.
  s.rod(mid+q*3.72,.42,pumps,.17,.84,0xe0a436);s.rod(mid+q*3.72,.62,pumps,.18,.12,0x3a3532)}
 // Windscreen bucket, squeegee and an oil rack between the pumps.
 s.rod(mid,.36,pumps-.12,.32,.44,0x3b5f73);s.bar([mid,.5,pumps-.12],[mid+.22,1.12,pumps-.05],.03,0x7b5a37);s.box(mid+.23,1.13,pumps-.05,.26,.06,.05,0x2c2c2a);
 s.box(mid,.34,pumps+.28,.7,.4,.26,0x8d4a34);for(let i=0;i<5;i++)s.rod(mid-.27+i*.135,.62,pumps+.28,.1,.2,[0xd9b23c,0x456d74,0xc84a32][i%3]);
 // The price sign stands on the verge between the two mouths.
 const px=-4.7;for(const q of [-.55,.55])s.box(px,1.6,pumps+q,.13,3.2,.13,0xe8dfca);s.box(px,2.62,pumps,.18,1.25,1.7,0xf0e7d3);s.box(px,3.42,pumps,.22,.42,1.86,0x2f7f83);
 for(const f of [-1,1]){s.box(px+f*.1,2.95,pumps,.03,.22,1.4,0xb23a2a);for(const [i,w] of [.5,.5,.5].entries()){s.box(px+f*.1,2.62-i*.26,pumps-.42,.03,.13,w,0x2b2a28);s.box(px+f*.1,2.62-i*.26,pumps+.4,.03,.15,.52,0x2b2a28)}}
 s.mesh(g);blocks.push({x:px,z:pumps,w:.3,d:1.4,h:3.4});
 for(const x of [island[0]+1.6,island[1]-1.6]){const pump=site(x,pumps);pump.position.y=.13;pumpModel(pump);blocks.push(destructible({x,z:pumps,w:.8,d:.67,h:1.7,fuel:true},'fixture',[pump]))}
 for(const q of [-1,1]){prop(mid+q*2.95,pumps,1.9,.17,.17,3.8,0x2f7f83);prop(mid+q*2.95,pumps,.32,.3,.3,.36,0xd8cfbb)}
 const w=island[1]-island[0]+1.9,d=5.3;
 roof.push(prop(mid,pumps,3.92,w,d,.26,ivory),prop(mid,pumps,3.8,w+.06,d+.06,.09,0xb23a2a),prop(mid,pumps,4.09,w-.4,d-.4,.05,0xb9afa0));
 for(let i=0;i<7;i++)roof.push(prop(mid+(i-3)*w/7.4,pumps,4.13,.06,d-.5,.05,0x9d9486));
 for(const q of [-1,1])roof.push(prop(mid+q*2.1,pumps+q*1.4,3.74,1.5,.5,.05,0xfff3cf));
 // The name board stands on the front edge of the canopy.
 const board=shopSign(scene,'LONE STAR GAS','',mid,4.62,pumps+d/2-.1,4.6,'#1f5f63');
 roof.push(board,prop(mid,pumps+d/2-.17,4.62,4.75,.09,1,ivory));for(const q of [-1,1])roof.push(prop(mid+q*1.7,pumps+d/2-.62,4.5,.07,.07,.9,0x7c776c));
 return roof
}
// Close the wash with a flood jam at each end of the map. The rest of the edge is
// open desert. Roads are barricaded, and the edge line shows near the cursor.
function creekEdges(){
 const s=sculpt(407);
 for(const [z,out] of [[creekArea[3]+1.6,1],[creekArea[2]-1.6,-1]]){
  const c=creekCenter(z),b=creekBed(z)+1.9;
  for(let i=0;i<15;i++){
   const u=(i/14*2-1)*b+.3*(s.roll()-.5),v=(s.roll()-.35)*1.5*out,x=c+u,q=z+v,r=.62+.72*s.roll()*(1-.35*Math.abs(u)/b);
   stone(s,x,creekHeight(x,q)+r*.26,q,r*1.35,r*.98,r*1.2,[0xa9693f,0x98603c,0xb87b4d][i%3])
  }
  // Drift timber wedged across the rocks.
  for(const [a,y,q,e,h,f] of [[-2.7,.35,.5,2.4,.62,-.35],[-1.7,.1,-.6,2.9,.5,.35],[-2.2,.75,-.1,.9,.42,.8]])s.bar([c+a,creekHeight(c,z)+y+.35,z+q*out],[c+e,creekHeight(c,z)+h+.35,z+f*out],.2,0x8a6f54);
  for(let i=0;i<16;i++){const a=c-2+4*s.roll(),h=creekHeight(a,z)+.55+.5*s.roll(),q=z+(s.roll()-.5);s.bar([a,h,q],[a+(s.roll()-.5)*1.6,h+.35*s.roll()+.1,q+.8*(s.roll()-.5)],.045,i%2?0x9a7d5e:0x75593f)}
 }
 const m=s.mesh();m.name='Flood jam'
}
// Growth and stone over the painted ground outside the edge of play and on the banks.
function creekWild(){
 const s=sculpt(911),{wide,deep,x:mx,z:mz}=creekLand;
 for(let i=0,n=0;n<330&&i<3000;i++){
  const x=mx+(s.roll()-.5)*(wide-3),z=mz+(s.roll()-.5)*(deep-6),out=Math.max(creekArea[0]-x,x-creekArea[1],creekArea[2]-z,z-creekArea[3]);
  if(out<.8||Math.abs(x)<5.4||Math.abs(x-creekCenter(z))<4.6)continue;
  n++;const y=creekHeight(x,z),k=s.roll(),far=Math.min(1,.45+out/18);
  if(k<.2){const r=(.5+1.5*s.roll()**2)*far;stone(s,x,y+r*.2,z,r*1.5,r,r*1.25,[0xa9693f,0x9a5f3a,0xb67a4c][n%3])}
  else if(k<.4)plant('mesquite',x,z,(1.6+1.7*s.roll())*far,1,y);else plant('scrub',x,z,(.4+.7*s.roll())*far,1,y)
 }
 // Willow scrub follows the top of the bank. Pebbles collect in the bed.
 for(let z=-118;z<74;z+=1.15){
  const q=s.roll()<.5?-1:1,x=creekCenter(z)+q*(creekBed(z)+2.7+1.1*s.roll());
  if(s.roll()<.34&&!blocks.some(b=>Math.abs(b.x-x)<b.w/2+.7&&Math.abs(b.z-z)<b.d/2+.7))plant('scrub',x,z,.35+.45*s.roll(),1,creekHeight(x,z));
  for(let i=0;i<5;i++){const u=creekCenter(z)+(s.roll()*2-1)*(creekBed(z)+.5),w=z+s.roll(),r=.08+.17*s.roll()**2;stone(s,u,creekHeight(u,w)+r*.22,w,r*1.4,r*.8,r*1.2,[0xb98a60,0x9d7350,0xcaa278,0x8d6547][i%4])}
 }
 s.mesh().name='Creek stone';flushPlants()
}
