'use strict';
// Dry Creekbed. The wash is cut into the ground on the west side of the map and
// runs on at the same detail well past the edge of play.
const creekArea=[-36,27,-70,46],creekMid=(creekArea[2]+creekArea[3])/2;
// The painted ground reaches far enough that its end is never on screen.
const creekLand={wide:80,deep:224,x:-4.5,z:-17};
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
 const deep=(.96+.14*Math.sin(z*.23))*smooth((z+126)/8)*smooth((92-z)/8);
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
// The county road as one straight tile, for the stretch past the edge.
function countyRoad(g,length,roll,grit){
 g.fillStyle='#926a49';g.fillRect(-3.12,0,6.24,length);
 for(let i=0;i<12;i++){g.fillStyle=i%3?'#65472e29':'#e3ae7533';g.fillRect((i%6-2.5)*.95,0,.18+roll()*.2,length)}
 for(let z=0;z<length;z+=.075)for(const side of [-1,1]){g.fillStyle='#d49a64';g.fillRect(side*3.12-roll()*.18,z,.2,.1)}
 grit(Math.round(length*165),7,()=>{g.fillStyle=roll()<.5?'#ffdcad30':'#522d2129';return [.13*roll(),.18*roll()]})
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
 priceSign(px,pumps);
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
// Average pump prices for 1985, federal figures: leaded 1.12, unleaded 1.20 and
// premium 1.34 a gallon. Stations priced to nine tenths of a cent, as they do now.
function priceSign(x,z){
 const face=(w,h,y,pixels,draw)=>{
  const c=document.createElement('canvas'),tall=Math.round(pixels*h/w);c.width=pixels;c.height=tall;
  const g=c.getContext('2d');draw(g,pixels,tall);
  for(let i=0;i<120;i++){g.fillStyle=i%3?'#fff2d412':'#1d120c1c';g.fillRect(Math.random()*pixels,Math.random()*tall,2+Math.random()*18,1+Math.random()*2)}
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=8;
  const paint=new T.MeshStandardMaterial({map,roughness:.85});
  for(const q of [-1,1]){const m=new T.Mesh(new T.PlaneGeometry(w,h),paint);m.position.set(x+q*(y>3.2?.115:.095),y,z);m.rotation.y=q*Math.PI/2;m.receiveShadow=true;scene.add(m)}
 };
 face(1.84,.4,3.42,512,(g,w,h)=>{g.fillStyle='#1f6a6e';g.fillRect(0,0,w,h);g.fillStyle='#ffeec6';g.textAlign='center';g.font='bold 74px Georgia, serif';g.fillText('LONE STAR',w/2,h*.72,w-40)});
 face(1.66,1.2,2.62,640,(g,w,h)=>{
  g.fillStyle='#f6efdc';g.fillRect(0,0,w,h);
  for(const [i,[name,price,color]] of [['REGULAR','1.11','#1d1c1a'],['UNLEADED','1.19','#1c5a34'],['SUPER','1.33','#a62a1c']].entries()){
   const y=i*h/3,mid=y+h/6;
   if(i){g.fillStyle='#8d846f';g.fillRect(14,y-2,w-28,4)}
   g.fillStyle=color;g.textAlign='left';g.textBaseline='middle';g.font='bold 62px Arial, sans-serif';g.fillText(name,20,mid+4,262);
   g.font='bold 146px Arial Narrow, Arial, sans-serif';g.fillText(price,298,mid+9,258);
   g.textAlign='center';g.font='bold 52px Arial, sans-serif';g.fillText('9',596,mid-30);g.fillRect(568,mid-3,56,5);g.font='bold 44px Arial, sans-serif';g.fillText('10',596,mid+28)
  }
 })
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
 const s=sculpt(911),beds=new Map(),{wide,deep,x:mx,z:mz}=creekLand;
 // Stone is gathered in short lengths of map, so only the lengths in view are drawn.
 const plot=(x,z)=>{const k=Math.floor(x/42)+','+Math.floor(z/24);if(!beds.has(k))beds.set(k,sculpt(k.length+beds.size));return beds.get(k)};
 for(let i=0,n=0;n<330&&i<3000;i++){
  const x=mx+(s.roll()-.5)*(wide-3),z=mz+(s.roll()-.5)*(deep-6),out=Math.max(creekArea[0]-x,x-creekArea[1],creekArea[2]-z,z-creekArea[3]);
  if(out<.8||Math.abs(x)<7.4||Math.abs(x-creekCenter(z))<4.6)continue;
  n++;const y=creekHeight(x,z),k=s.roll(),far=Math.min(1,.45+out/18);
  if(k<.2){const r=(.5+1.5*s.roll()**2)*far;stone(plot(x,z),x,y+r*.2,z,r*1.5,r,r*1.25,[0xa9693f,0x9a5f3a,0xb67a4c][n%3])}
  else if(k<.4)plant('mesquite',x,z,(1.6+1.7*s.roll())*far,1,y);else plant('scrub',x,z,(.4+.7*s.roll())*far,1,y)
 }
 // Willow scrub follows the top of the bank. Pebbles collect in the bed.
 for(let z=-118;z<88;z+=1.15){
  const q=s.roll()<.5?-1:1,x=creekCenter(z)+q*(creekBed(z)+2.7+1.1*s.roll());
  if(s.roll()<.34&&!blocks.some(b=>Math.abs(b.x-x)<b.w/2+.7&&Math.abs(b.z-z)<b.d/2+.7))plant('scrub',x,z,.35+.45*s.roll(),1,creekHeight(x,z));
  for(let i=0;i<5;i++){const u=creekCenter(z)+(s.roll()*2-1)*(creekBed(z)+.5),w=z+s.roll(),r=.08+.17*s.roll()**2;stone(plot(u,w),u,creekHeight(u,w)+r*.22,w,r*1.4,r*.8,r*1.2,[0xb98a60,0x9d7350,0xcaa278,0x8d6547][i%4],undefined,sceneryBall)}
 }
 for(const bed of beds.values())bed.mesh().name='Creek stone';
 flushPlants()
}
// ---------------------------------------------------------------- Relay fuse
// One soldier carries the fuse from the truck and only they can fit it. If they
// go down it lies where they fell until someone picks it up.
const relay={carrier:null,dropped:null,model:null,job:null,time:0};
const repairSeconds=6;
function fuseModel(){
 const g=new T.Group(),s=sculpt(404);
 s.bar([0,-.15,0],[0,.15,0],.115,0xefe3c8);s.bar([0,-.055,0],[0,.055,0],.122,0xf0761f);
 for(const q of [-1,1]){s.bar([0,q*.13,0],[0,q*.2,0],.135,0xc9963c);s.bar([0,q*.2,0],[0,q*.27,0],.06,0xe2b85a)}
 s.mesh(g);
 // The leather loop that hangs it from a belt.
 const loop=sculpt(405);loop.box(0,.12,0,.16,.07,.16,0x4a3222);loop.box(-.09,.2,0,.035,.26,.12,0x4a3222);loop.box(-.09,.05,0,.05,.05,.05,0xb99a4e);
 g.userData.loop=loop.mesh(g);
 scene.add(g);return g
}
// A cartridge fuse about as long as a hand.
const fuseSize=.4;
function takeFuse(u,recovered){
 relay.carrier=u;relay.model??=fuseModel();
 if(relay.dropped){scene.remove(relay.dropped.ring,relay.dropped.glint);relay.dropped=null}
 relay.model.scale.setScalar(fuseSize);relay.model.userData.loop.visible=true;
 speak(u,recovered?'I have the fuse. Heading for the relay!':'Got the fuse! Watch for a machine gun at the relay.');
 if(recovered)sound(860,.06,.28);refresh()
}
function dropFuse(){
 const u=relay.carrier;relay.carrier=null;freeRepair();
 // Keep it out of walls and inside the edge of play, where someone can reach it.
 let p=u.climb?.start?.clone()||u.p.clone();
 for(let i=1;i<=60&&(hit(p.x,p.z,.3)||outOfPlay(p)>0);i++)p=u.p.clone().add(V(Math.sin(i*2.4),Math.cos(i*2.4)).multiplyScalar(.35*Math.sqrt(i)));
 p=groundV(p.x,p.z);
 const mark=ring(.62,0xffc34d);mark.position.copy(p);mark.position.y+=.05;
 relay.dropped={p,ready:clock+1.2,ring:mark,glint:glint(p.x,p.y+.5,p.z,1)};
 relay.model.position.copy(p);relay.model.position.y+=.05;relay.model.rotation.set(0,.7,Math.PI/2);relay.model.scale.setScalar(fuseSize*1.7);relay.model.userData.loop.visible=false;relay.model.visible=true;
 say('Fuse carrier down. Send someone to pick up the fuse.',5);sound(170,.05,.2);refresh()
}
function freeRepair(){
 const j=relay.job;if(!j?.worker)return;
 const u=j.worker;u.carbine.visible=true;u.stationJob=j.worker=null;j.time=0
}
const canCarry=u=>alive(u)&&!u.tank&&!u.toss&&!u.climb&&!u.fleeing;
function relayTick(friends,dt){
 if(relay.carrier&&!alive(relay.carrier))dropFuse();
 const d=relay.dropped;
 if(d){
  d.ring.scale.setScalar(1+.07*Math.sin(clock*5));
  const near=friends.filter(canCarry).sort((a,b)=>D(a.p,d.p)-D(b.p,d.p))[0];
  if(clock<d.ready);
  else if(near&&D(near.p,d.p)<.95)takeFuse(near,true);
  // Anyone standing about nearby steps over to it.
  else if(near&&D(near.p,d.p)<4&&!near.path.length&&!near.aware&&!near.focus&&!near.watch&&!near.aid&&!near.reload&&!(clock<d.next)){d.next=clock+1.5;near.slot=null;near.path=route(near.p,d.p.clone())}
 }
 repair(friends,dt)
}
function repair(friends,dt){
 const c=relay.carrier;
 relay.job??={x:radio.x,z:radio.z,r:3.3,dock:V(9,-60.5),yaw:Math.PI,own:true,time:0,only:u=>u===relay.carrier,
  update(dt){this.time+=dt;hold=Math.min(repairSeconds,hold+dt);return hold>=repairSeconds}};
 contested=units.some(u=>u.enemy&&alive(u)&&D(u.p,radio)<4);
 if(hold<repairSeconds)operatePanel(relay.job,dt);
 workers=c&&relay.job.worker===c?1:0;
 if(!relay.job.worker)relay.job.time=0;
 // An enemy tucked in behind the mast stops the repair without ever being seen.
 relay.stuck=hold<repairSeconds&&contested&&c&&D(c.p,radio)<4&&!units.some(u=>u.enemy&&alive(u)&&u.root.visible&&D(u.p,radio)<4)?(relay.stuck||0)+dt:0;
 if(relay.stuck>1.5&&!(clock<relay.told)){relay.told=clock+14;speak(c,'I can’t fix this with one of them so close. Check behind the mast!',6)}
}
// An order into the ring sends whoever has the fuse to the panel itself.
const relayOrder=(p,list)=>creek&&phase===2&&hold<repairSeconds&&!contested&&relay.carrier&&list.includes(relay.carrier)&&D(p,radio)<3.3?{work:V(9,-60.5),fuse:true}:null;
// Open the panel, pull the burnt fuse, fit the new one, then bring the set up.
const repairSpan=(a,b)=>smooth((hold-a)/(b-a));
function relayPose(u,remember){
 const j=u.stationJob,k=smooth(j.time/.35),axis=X.clone().applyQuaternion(u.root.quaternion);
 const bend=(b,a)=>swivel(remember(b),new T.Quaternion().setFromAxisAngle(axis,a));
 u.model.position.y=0;u.carbine.visible=k<.12;
 const wiggle=Math.sin(hold*9)*repairSpan(3.1,3.4)*(1-repairSpan(5,5.3)),reach=repairSpan(.5,.9)*(1-repairSpan(5.2,5.6));
 bend(u.spine,(.2+.2*reach)*k);bend(u.bones.neck,(.1+.1*reach)*k);
 for(const [side,a] of [['L',.34],['R',.12]]){bend(u.bones['thigh.'+side],-a*k);bend(u.bones['shin.'+side],a*1.7*k);bend(u.bones['foot.'+side],-a*.7*k)}
 // The right hand works in the box. The left holds the door, then steadies.
 const socket=V(9.02,-60.86,.84),pocket=u.p.clone().add(V(.24,.1,.86).applyAxisAngle(Y,u.root.rotation.y+Math.PI));
 const inside=repairSpan(.9,1.3)*(1-repairSpan(1.6,2))+repairSpan(2.5,3)*(1-repairSpan(5,5.4));
 const right=pocket.lerp(socket.add(V(.05*wiggle,0,.03*Math.cos(hold*9)*Math.abs(wiggle))),clamp(inside,0,1));
 reachLeft(u,remember,right,k,V(-.8,-.2,-.5),'R');
 reachLeft(u,remember,relayDoor.localToWorld(new T.Vector3(.5,0,.06)),k,V(.8,-.2,-.5))
}
let relayDoor;
function relayBox(){
 const s=sculpt(77);s.box(0,0,0,.02,.02,.02,0x222222);
 relayDoor=new T.Group();relayDoor.position.set(8.72,.84,-60.9);
 const d=sculpt(78);d.box(.29,0,0,.58,.46,.035,0x3f7f7b);d.box(.29,0,.02,.5,.38,.012,0x4e938e);d.box(.52,0,.035,.04,.12,.03,0xd8c9a0);d.box(.29,.1,.03,.2,.07,.01,0xf0a030);d.mesh(relayDoor);scene.add(relayDoor);
 // The bay behind the door, with the fuse clips and wiring.
 const b=sculpt(79);b.box(9.01,.84,-60.93,.56,.44,.03,0x1c2224);for(const q of [-1,1])b.box(9.02,.84+q*.105,-60.9,.08,.05,.05,0xc9963c);for(let i=0;i<4;i++)b.bar([8.8+.03*i,.66,-60.91],[8.83+.04*i,1.02,-60.91],.016,[0xc2372b,0xe0b23c,0x3c74b0,0x4f8f4a][i]);b.mesh()
}
// Runs after everyone has been posed, so the fuse follows the body.
function relayShow(){
 if(!relayDoor)return;
 const open=repairSpan(.15,.7)*(1-repairSpan(5.2,5.8));relayDoor.rotation.y=-1.9*open;
 const m=relay.model,u=relay.carrier;if(!m||!u)return;
 const working=relay.job?.worker===u;
 m.userData.loop.visible=!(working&&hold>2);m.scale.setScalar(fuseSize);
 if(hold>2.95){m.visible=hold<5.8;m.userData.loop.visible=false;m.position.set(9.02,.84,-60.88);m.rotation.set(0,0,0)}
 else if(working&&hold>2){m.visible=true;m.position.copy(worldPos(u.bones['hand.R']));m.rotation.set(0,0,.2)}
 else{
  // Hung upright from the belt, outside the hip pouch. The rest pose fixes the spot
  // once, and from then on it swings with the hips.
  const hips=u.bones.pelvis;
  if(!u.belt){
   let body;u.model.traverse(o=>{if(o.isSkinnedMesh)body??=o});
   const into=body.skeleton.boneInverses[body.skeleton.bones.indexOf(hips)].clone().multiply(body.bindMatrix),at=new T.Vector3().setFromMatrixPosition(into.clone().invert());
   u.belt={at:at.add(V(.285,.02,.06)).applyMatrix4(into),turn:new T.Quaternion().setFromRotationMatrix(into)}
  }
  m.visible=u.root.visible;m.position.copy(hips.localToWorld(u.belt.at.clone()));
  hips.getWorldQuaternion(m.quaternion).multiply(u.belt.turn)
 }
 if(working&&!kids&&hold>1.05&&clock>(relay.spark||0)&&(hold<1.5||hold>3&&hold<4.6)){relay.spark=clock+.35+.3*Math.random();sparks(V(9.02,-60.84,.88),4,0x9fe3ff);report('impact',radio,'',.35)}
 const stage=[.15,1,2.95,5.2].filter(t=>hold>t).length;
 if(working&&stage>(relay.stage||0))report(['valve','click','lock','gate'][stage-1],radio,'',.8);
 relay.stage=stage
}
// A small fuse on the tag of whoever has it.
function fuseBadge(x,y,s=1){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 chip(-13,-9,26,18,'#231d16f0',4);ctx.strokeStyle='#ffbf4b';ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle='#e2b85a';ctx.fillRect(-9,-2,18,4);ctx.fillStyle='#d49a36';ctx.fillRect(-7,-4.5,14,9);ctx.fillStyle='#fff3da';ctx.fillRect(-4.5,-4.5,9,9);ctx.fillStyle='#ff7a1f';ctx.fillRect(-1.8,-4.5,3.6,9);ctx.restore()
}

// Guards with something better to do. They miss anyone outside a cone ahead of
// them until someone gets close, shoots, or drops a grenade nearby.
function distract(kind,...guards){
 for(const u of guards){
  u.absorbed={kind,guards,lead:u===guards[0],notice:0};
  if(kind==='smoke')u.nextSmoke=0
 }
}
function facing(u,p){return Math.abs(wrap(Math.atan2(p.x-u.p.x,p.z-u.p.z)-u.root.rotation.y-.59))}
function absorbedTick(u,friends,dt){
 const a=u.absorbed;
 let gain=0,seen=null;
 for(const v of friends){
  const d=D(u.p,v.p),front=facing(u,v.p)<.85;
  if(d>(front?11:2.6)||!canSee(u,sight(v),v))continue;
  const rate=(!front?1.4:d<5.5?3:1.1)*(a.kind==='map'?[.4,.5,.75,1][difficulty]:1);
  if(rate>gain){gain=rate;seen=v}
 }
 a.notice=gain?a.notice+dt*gain:Math.max(0,a.notice-dt*.5);
 if(a.notice>=1){startle(u,seen.p);return}
 u.quiet=Math.max(u.quiet,7);
 if(a.kind==='smoke'){if(!u.smoke)u.nextSmoke=Math.min(u.nextSmoke,a.rest??=clock+2.4);else a.rest=null}
 else if(a.lead&&u.root.visible&&clock>=(a.talk||0)){
  const line=absorbedTalk[a.kind],i=a.line=((a.line??-1)+1)%line.length;
  a.talk=clock+4.2;callOut(a.guards[i%2]||u,'chat',line[i],0)
 }
}
// The huddle takes turns: whoever has the word waves a hand, the rest turn to him.
function huddleTalk(u){
 const a=u.absorbed;
 if(!a.lead||clock<(a.talk||0))return;
 const i=a.line=(a.line??-1)+1;a.talk=clock+4.2;
 const v=a.guards[Math.floor(clock/4.2)%a.guards.length];
 if(i<absorbedTalk.huddle.length)callOut(v,'chat',absorbedTalk.huddle[i],0)
}
const absorbedTalk={
 plans:['Two pumps, four pits. Run both and the bridge comes down.','Then nobody touches the pumps.','Somebody has to. I left my wrench in there.','Command is going to love that.'],
 huddle:['The wire is down all the way to town.','Then somebody cut it.','So we go in on foot.','Not until everybody is here.'],
 map:['The relay is north of here.','Then why is the sun over there?','You are holding it upside down.','It is a bad map.'],
 radio:['Turn it up, this is the good part.','It is all static.','That is the good part.','Shh. Somebody scored.']
};
function startle(u,from){
 const a=u.absorbed;
 if(!a)return;
 for(const v of a.guards)if(v.absorbed){
  v.absorbed=null;
  if(!alive(v))continue;
  // A moment to drop everything and turn round before the first shot.
  // The map readers have a sheet to fold first, and take longer over it on the easier levels.
  v.startled=clock+(v===u?.75:1.05)+(a.kind==='map'?[1.5,1,.4,0][difficulty]:0);v.nextSmoke=clock+60;
  if(from&&!v.investigate)v.investigate={p:from.clone(),at:Infinity,until:clock+2.8}
 }
 callOut(u,'startled',a.kind==='map'?'Drop the map!':'They are right there!',4)
}
function startleNear(p,radius){for(const t of awebos)t.awebo.scare?.(p,radius);for(const u of units)if(u.absorbed&&u.enemy&&alive(u)&&D(u.p,p)<radius)startle(u,p)}
// Two guards lean over the crate and argue with their free hands.
function absorbedPose(u,remember){
 const a=u.absorbed;
 if(a.kind==='smoke'||!a.desk)return;
 const t=clock+u.seed,turn=(b,x,y,z)=>remember(u.bones[b]).quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)));
 if(a.kind==='huddle'){
  const n=a.guards.length,who=a.guards[Math.floor(clock/4.2)%n],k=smooth(clock/4.2%1/.14)*(1-smooth((clock/4.2%1-.8)/.2));
  turn('head',.05+(who===u?.05*Math.sin(t*3)*k:.07*Math.max(0,Math.sin(t*2.6))*k),who===u?.22*Math.sin(t*.9):clamp(wrap(Math.atan2(who.p.x-u.p.x,who.p.z-u.p.z)-u.root.rotation.y-.59),-.6,.6)*k,.04*Math.sin(t*.8));
  if(who===u){const p=u.p.clone().lerp(a.desk,.42);p.y+=1.02+.1*Math.sin(clock*3.7);p.x+=.09*Math.sin(clock*2.3);reachLeft(u,remember,p,k*.85)}
  return
 }
 const beat=Math.floor(clock/4.2)%2===(a.lead?0:1),k=smooth(clock/4.2%1/.14)*(1-smooth((clock/4.2%1-.8)/.2));
 swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(u.root.quaternion).applyAxisAngle(Y,.59),.2+.12*(beat?k:0)));
 turn('head',.22+.05*Math.sin(t*2.2),beat?0:.1*Math.sin(t*5)*k,.05*Math.sin(t*.9));
 if(beat){
  const p=a.desk.clone();p.y+=.05+.05*Math.abs(Math.sin(clock*4.5));p.x+=.1*Math.sin(clock*2.1);
  reachLeft(u,remember,p,k*.9)
 }
}
// A coarse survey of this very map: road, wash, buildings and the relay. North runs
// along the long side of the sheet.
let sheetPaint;
function levelSheet(){
 const w=72,h=48,c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d'),at=(x,z)=>[(z-creekArea[2])/(creekArea[3]-creekArea[2])*w,(x-creekArea[0])/(creekArea[1]-creekArea[0])*h],dot=(x,z,a,b,color)=>{const [u,v]=at(x,z);g.fillStyle=color;g.fillRect(Math.round(u-a/2),Math.round(v-b/2),a,b)};
 g.fillStyle='#e6d6a8';g.fillRect(0,0,w,h);
 g.fillStyle='#d6c28d';for(let i=1;i<6;i++)g.fillRect(i*12,0,1,h);for(let i=1;i<4;i++)g.fillRect(0,i*12,w,1);
 for(let z=creekArea[2];z<=creekArea[3];z+=1.2)dot(creekCenter(z),z,2,3,'#6d95a3');
 for(let z=creekArea[2];z<=creekArea[3];z+=1.2)dot(0,z,2,3,'#8a5a3a');
 for(const b of blocks.concat(houses))if(b.w>4.5&&b.d>3.5&&b.h>2.4)dot(b.x,b.z,Math.max(4,Math.round(b.d*.62)),Math.max(4,Math.round(b.w*.72)),'#4b4238');
 const mark=(x,z)=>{const [u,v]=at(x,z).map(Math.round);g.fillStyle='#c22f1c';for(let i=-3;i<=3;i++){g.fillRect(u+i,v+i,1,1);g.fillRect(u+i,v-i,1,1);g.fillRect(u+i+1,v+i,1,1);g.fillRect(u+i+1,v-i,1,1)}};
 mark(radio.x,radio.z);
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.magFilter=T.NearestFilter;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 return new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.95})
}
// The squad's Humvee south of town and what lies beside the road on the way in.
const humveeAt=[-7.6,14.7];
function southRoad(){
 const [x,z]=humveeAt,g=new T.Group();g.position.copy(groundV(x,z));g.rotation.y=.12;scene.add(g);humvee(g,'cargo',0x566443);
 blocks.push({x,z,w:6.9,d:3.2,h:3.2});
 const clearOf=(x,z,r)=>Math.abs(x)>4.6&&Math.hypot(x+7.6,z-17)>5.5&&Math.abs(x-creekCenter(z))>5.6&&!blocks.some(b=>Math.abs(b.x-x)<b.w/2+r&&Math.abs(b.z-z)<b.d/2+r);
 const s=sculpt(1187);
 for(let i=0,n=0;n<34&&i<400;i++){
  const x=creekArea[0]+2+s.roll()*59,z=21.5+s.roll()*23,k=.5+s.roll()*.8;
  if(!clearOf(x,z,1.5))continue;n++;
  if(n%4===0){hollowSaguaro(x,z,s.roll()*6,n%3);continue}
  if(n%4===1){const b=plantAt('pear',x,z,.98,s.roll()*3);Object.assign(b,{w:1.24,d:.6,h:.9});continue}
  const m=prop(x,z,.33*k+heightAt(x,z),1.4*k,k,.89*k,[0xb17a54,0xa36a45][n%2],rock);m.rotation.y=s.roll()*5;
  blocks.push(destructible({x,z,w:1.1*k,d:.89*k,h:.83*k},'stone',[m]))
 }
 // The cut line: poles on the east verge, the wire down between them.
 const p=sculpt(1203),pole=(z,lean)=>{const y=groundV(5.4,z).y;p.bar([5.4,y,z],[5.4+lean,y+6.2,z],.2,0x6b4a33);p.bar([5.4+lean-.9,y+5.7,z],[5.4+lean+.9,y+5.7,z],.12,0x5d402c);for(const q of [-.75,.75])p.box(5.4+lean+q,y+5.84,z,.09,.16,.09,0x7fa39b)};
 for(const [z,lean] of [[44,.1],[33.5,-.1],[23,.35]]){pole(z,lean);blocks.push({x:5.4,z,w:.3,d:.3,h:6})}
 for(const q of [-.75,.75]){let last;for(let i=0;i<=9;i++){const k=i/9,a=[5.5-.2*k+q,groundV(5.4,44).y+5.92-1.1*Math.sin(Math.PI*k),44-10.5*k];if(last)p.bar(last,a,.03,0x2a2622);last=a}
  last=null;for(let i=0;i<=8;i++){const k=i/8,a=[5.3+q-.9*k*Math.sin(i),Math.max(.04,5.92*(1-k)**3+.03),33.5-7*k];if(last)p.bar(last,a,.03,0x2a2622);last=a}}
 const m=p.mesh();m.name='Relay line'
}
// Four of them stand in a huddle behind the Humvee and talk until the player walks up.
function briefingHuddle(){
 const squad=units.filter(u=>u.lost),desk=groundV(-7.5,18.35);
 for(const [i,u] of squad.entries()){u.absorbed={kind:'huddle',guards:squad,turn:i,lead:!i,desk,notice:0};u.root.rotation.y=Math.atan2(desk.x-u.p.x,desk.z-u.p.z)-.59}
}
// Two of the four open buildings hold supplies, different ones each time: one case heals, the other
// heals and refills grenades. AUTO PARTS always has its stock room locker.
const stashSpots={'LONE STAR GAS':[-1.05,-1.5],DINER:[-.75,-1.6],'FEED & SEED':[-.95,1.75],'RADIO KCTX':[-.77,.15]};
function stashSupplies(){
 const list=houses.filter(H=>stashSpots[H.name]),pick=()=>list.splice(Math.floor(Math.random()*list.length),1)[0];
 for(const general of [false,true]){
  const H=pick(),[a,b]=stashSpots[H.name],x=H.x+a,z=H.z+b;
  H.stash=general?'general':'medical';H.tick=general?fieldCache(x,z,'Town supplies'):medicalSupplies(x,z)
 }
}
// A supply crate with a road map or a field radio on it.
function idleCrate(x,z,kind){
 const g=new T.Group(),s=sculpt(41+Math.round(x)),pine=0xa87a45,dark=0x7c5530;g.position.copy(groundV(x,z));g.rotation.y=.2;
 for(let i=0;i<3;i++){for(const f of [-1,1])s.box(0,.12+i*.19,f*.24,.78,.17,.03,i%2?pine:0xb4854e);for(const f of [-1,1])s.box(f*.385,.12+i*.19,0,.03,.17,.46,i%2?0xb4854e:pine)}
 for(const q of [-1,1])for(const f of [-1,1])s.box(q*.35,.31,f*.262,.07,.6,.02,dark);
 for(let i=0;i<4;i++)s.box(0,.61,-.19+i*.127,.82,.03,.12,i%2?pine:0xb4854e);
 if(kind==='map'){
  if(!sheetPaint)sheetPaint=levelSheet();
  // The sheet lies open with its folds still standing a little.
  const y=[.632,.648,.632,.648,.632];
  const v=(i,j)=>new T.Vector3(-.3+i*.15,y[i],j*.2);
  const pos=[],uv=[];
  for(let i=0;i<4;i++)for(const [a,b] of [[i,-1],[i,1],[i+1,1],[i,-1],[i+1,1],[i+1,-1]]){pos.push(...v(a,b).toArray());uv.push(1-a/4,(1-b)/2)}
  const paper=new T.BufferGeometry();paper.setAttribute('position',new T.Float32BufferAttribute(pos,3));paper.setAttribute('uv',new T.Float32BufferAttribute(uv,2));paper.computeVertexNormals();
  const m=new T.Mesh(paper,sheetPaint);m.receiveShadow=true;g.add(m)
 }else{
  s.box(0,.75,0,.34,.24,.15,0x59653f);s.box(-.07,.75,.078,.15,.16,.012,0x2f3327);s.box(.09,.79,.078,.09,.05,.012,0xe9ddb8);
  s.box(.07,.7,.082,.035,.035,.02,0xc9a24a);s.box(.12,.7,.082,.035,.035,.02,0xc9a24a);
  s.bar([.14,.86,-.05],[.3,1.3,-.08],.014,0xbfc2bd);s.box(0,.885,0,.24,.022,.03,0x2f3327)
 }
 s.mesh(g);scene.add(g);
 const b=destructible({x,z,w:.82,d:.56,h:.63},'crate',[g]);blocks.push(b);
 return groundV(x,z).add(new T.Vector3(0,.66,0))
}
