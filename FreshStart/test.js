'use strict';
const T=THREE,$=id=>document.getElementById(id),canvas=$('world'),ctx=$('overlay').getContext('2d'),mini=$('map').getContext('2d');
const scene=new T.Scene(),cam=new T.OrthographicCamera(-10,10,10,-10,.1,180),renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.outputEncoding=T.sRGBEncoding;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
scene.background=new T.Color(0xf8ca8d);
const V=(x,z,h=0)=>new T.Vector3(x,h,z),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let seed=81;function rand(){seed=16807*seed%2147483647;return seed/2147483647}
let width,height,zoom=17,focus=V(-8,6.9),angle=.62;
function camera(){
 let a=zoom*width/height/2;Object.assign(cam,{left:-a,right:a,top:zoom/2,bottom:-zoom/2});
 cam.position.copy(focus).add(V(55*Math.sin(angle),55*Math.cos(angle),46));cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
onresize=()=>{width=innerWidth;height=innerHeight;renderer.setSize(width,height);ctx.canvas.width=width;ctx.canvas.height=height;camera()};onresize();
const sun=new T.DirectionalLight(0xffdfad,.94);sun.position.set(-23,32,16);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-33,right:33,top:33,bottom:-33,near:.2,far:100});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.026;sun.shadow.bias=-.00025;
scene.add(sun,new T.HemisphereLight(0xfff1de,0xb49bb1,.51));
const box=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(.5),pole=new T.CylinderGeometry(.5,.5,1,10),leaf=new T.ConeGeometry(.5,1,4),colors={};
function prop(x,z,y,w,d,h,c,g=box,parent=scene){
 const m=new T.Mesh(g,colors[c]??=new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:.87}));
 m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;parent.add(m);return m
}
const dirt=document.createElement('canvas');dirt.width=dirt.height=2048;
const dc=dirt.getContext('2d');dc.fillStyle='#cf955c';dc.fillRect(0,0,2048,2048);
for(let i=0;i<44000;i++){dc.fillStyle=i%2?'#f9ce8718':'#8a4b3015';dc.beginPath();dc.arc(rand()*2048,rand()*2048,rand()**5*17+1,0,7);dc.fill()}
for(let i=0;i<400;i++){dc.fillStyle='#fcd29209';dc.fillRect(924+rand()*195,0,rand()*28,2048)}
for(let i=0;i<140000;i++){dc.fillStyle=i%2?'#ffd99338':'#8b4c313d';dc.fillRect(rand()*2048,rand()*2048,rand()*4,rand()*2)}
const tex=new T.CanvasTexture(dirt);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;
let ground=new T.Mesh(new T.PlaneGeometry(76,76),new T.MeshStandardMaterial({map:tex}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
let blocks=[];
function wall(x,z,w,d,h=.94){
 blocks.push({x,z,w,d,h});
 let n=Math.ceil(Math.max(w,d)/.8);
 for(let k=0;k<3;k++)for(let i=0;i<n;i++){
 let f=(i+.5)/n-.5;prop(x+(w>d?w*f:0),z+(w>d?0:d*f),h*(k+.5)/3,w>d?w/n-.015:w,d>w?d/n-.015:d,h/3-.012,[0xd6bc94,0xc6a27b,0xdbb58a][Math.floor(rand()*3)]).rotation.y=rand()*.045
 }}
for(let a of [[-10,7,5,.47],[-6,8,.5,3],[-13,1,4,.6],[-4,1,5,.48],[4,3,.52,4],[8,-3,5,.5],[-8,-9,4,.5],[3,-10,4,.6],[12,-8,.5,4],[14,-15,5,.5]])wall(...a);
const teal=0x3a8881,ivory=0xffe4ac,red=0xc44929,iron=0x523c32;
function house(x,z,w,d){
 blocks.push({x,z,w,d,h:3});
 prop(x,z,1.45,w,d,2.9,ivory);prop(x,z,2.5,w+.1,d+.1,.45,teal);
 prop(x,z,3,w+.43,d+.43,.22,ivory);prop(x,z,2.91,w+.46,d+.46,.1,red);
 for(let i=-1;i<=1;i++){prop(x+i*w*.29,z+d/2,1.29,1.32,.1,i?1.18:2.35,teal);prop(x+i*w*.29,z+d/2+.062,1.47,1.16,.04,1,0x264548)}
 prop(x+w/2,z,1.5,.07,d*.69,1.3,0x305054)
}
house(-10,-4,6,4);house(16,-18,6,4);house(18,6,6,5);
for(let x of [-11.5,-8.5]){prop(x,-.5,1.5,.14,.14,3,teal);prop(x,.45,.6,.63,.54,1.2,red);prop(x,.45,1.2,.66,.6,.55,ivory);prop(x,.76,1.19,.5,.04,.34,iron)}
prop(-10,-.5,3,6.8,3,.2,ivory);prop(-10,-.5,2.94,6.85,3.05,.08,red);
function tower(x,z){
 for(let i of [-1,1])for(let j of [-1,1]){let p=prop(x+i*.48,z+j*.48,2.49,.095,.095,5.11,iron);p.rotation.z=i*.126;p.rotation.x=-j*.126}
 for(let k=1;k<5;k++)prop(x,z,k,1.8-k*.28,1.8-k*.28,.09,iron)
}
tower(-15,6);let rotor=new T.Group();scene.add(rotor);rotor.position.set(-15,5.2,6.47);
for(let i=0;i<12;i++){let a=i*Math.PI/6;let p=prop(Math.sin(a)*.99,0,Math.cos(a)*.99,.35,.08,1.15,i%3?0xadb2a7:red,box,rotor);p.rotation.z=-a;p.rotateY(.4)}
prop(-15,6.45,5.2,.47,.45,.48,iron,rock);
tower(9,-14);prop(9,-14,5,.085,.085,4,iron);prop(9,-14,6.9,.28,.28,.28,red,rock)
for(let i=0;i<4;i++)prop(9,-14,5+i*.43,2.8-.5*i,.09,.075,iron);
for(let i=0;i<46;i++){
 let x=rand()*47-24,z=rand()*47-24;if(Math.abs(x)<5||blocks.some(b=>D({x,z},b)<4)||D({x,z},focus)<4)continue
 let s=.5+rand()*.72;prop(x,z,.33*s,1.4*s,s,.89*s,0xb17a54,rock).rotation.y=rand()*5;
 blocks.push({x,z,w:1.1*s,d:.89*s,h:.83*s})
}
for(let i=0;i<86;i++){
 let x=rand()*64-32,z=rand()*64-32;if(Math.abs(x)<24&&Math.abs(z)<24)continue;
 prop(x,z,.2,3+rand()*5,3+rand()*5,rand()*5+1,0xac6945,rock).rotation.y=rand()*6
}
// Batch desert grasses and scattered debris.
let dummy=new T.Object3D();
for(let k=0;k<3;k++){
 let batch=new T.InstancedMesh(k==2?rock:leaf,new T.MeshStandardMaterial({color:new T.Color([0xb67d29,0xedbc56,0x966340][k]).convertSRGBToLinear()}),2400);
 for(let i=0;i<2400;i++){let x=rand()*51-25,z=rand()*51-25;if(Math.abs(x)<4)x+=x<0?-5:5;
 let s=rand()*.3+.07;dummy.position.set(x,0,z);dummy.scale.set(.11,k==2?.15:s*1.55,.13);dummy.rotation.set(rand()-.5,rand()*6,rand()-.5);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix)}
 scene.add(batch)
}
const units=[],shots=[],effects=[],keys={},ray=new T.Raycaster(),plane=new T.Plane(V(0,0,1),0);
let paused=false,ended=false,ready=false,drag=null,rate=1,phase=0,hold=0,clock=0,notice=0,grenades=3,grenading=false,ac;
const rally=V(-7,3.5),radio=V(9,-12),checkpoints=[rally,radio];
function ring(radius,c){
 let obj=new T.Mesh(new T.RingGeometry(radius-(radius>1?.14:.067),radius,48),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));
 obj.rotation.x=-Math.PI/2;scene.add(obj);return obj
}
const flag=ring(2.6,0xff9900);
function at(p,dy=0){let v=p.clone();v.y+=dy;v.project(cam);return [(v.x+1)*width/2,(1-v.y)*height/2]}
function hit(x,z,r=.28){return blocks.find(b=>Math.abs(b.x-x)<b.w/2+r&&Math.abs(b.z-z)<b.d/2+r)}
function clear(a,b,r=.28,tall=false){
 let n=Math.ceil(D(a,b)*6)
 for(let i=1;i<=n;i++){let k=i/n,o=hit(a.x+(b.x-a.x)*k,a.z+(b.z-a.z)*k,r);if(o&&(!tall||o.h>1.25))return false}return true
}
// Half-meter grid, octile neighborhood, line-of-sight shortcut after search.
function route(a,b){
 b.x=clamp(b.x,-22,22);b.z=clamp(b.z,-22,22);
 if(clear(a,b))return [b]
 let open=[{p:a,c:0,f:0}],seen=new Map(),best=open[0];
 for(let n=0;n<2600&&open.length;n++){
  open.sort((a,b)=>b.f-a.f);let cur=open.pop(),p=cur.p;
  if(D(p,b)<D(best.p,b))best=cur;
  if(D(p,b)<.44)break;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   if(!i&&!j)continue;
   let x=Math.round(2*p.x)+i,z=Math.round(2*p.z)+j,key=x*200+z,q=V(x/2,z/2),c=cur.c+D(p,q);
   if(Math.abs(x)>44||Math.abs(z)>44||(seen.get(key)??Infinity)<=c||!clear(p,q))continue;
   seen.set(key,c);open.push({p:q,c,f:c+1.14*D(q,b),prev:cur})
  }
 }
 let list=[];while(best.prev){list.unshift(best.p);best=best.prev}
 while(list.length>1&&clear(a,list[1]))list.shift();return list
}
function say(t){$('hint').textContent=t;notice=clock+4}
function sound(freq,vol,duration){
 if(!ac)return;let s=ac.createOscillator(),g=ac.createGain();s.type='sawtooth';s.frequency.value=freq;s.frequency.exponentialRampToValueAtTime(36,ac.currentTime+duration);
 s.connect(g);g.connect(ac.destination);g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+duration);s.start();s.stop(ac.currentTime+duration)
}
function sparks(p,n,c){
 for(let i=0;i<n;i++){
  let m=prop(p.x,p.z,p.y,.085,.085,.085,c,rock);effects.push({m,v:V(rand()*4-2,rand()*4-2,rand()*4),ttl:.18+rand()*.3})
 }
}
function spawn(template,clips,x,z,enemy=false,lost=false){
 const model=T.SkeletonUtils.clone(template),root=new T.Group();root.add(model);scene.add(root);root.position.set(x,0,z);
 if(hit(x,z)){for(let i=1;i<20;i++){let nx=x+i*.25;if(!hit(nx,z)){root.position.x=nx;break}}}
 const mixer=new T.AnimationMixer(model);
 let carbine;
 model.traverse(o=>{
 if(o.name==='Carbine')carbine=o;
 if(!o.isMesh)return;
 o.castShadow=true;o.frustumCulled=false;
 if(enemy){
 o.material=o.material.clone();
 if(o.material.name==='Team'){o.material.map=null;o.material.color.setHex(0x146aff)}
 else o.material.color.setHex(0x93baff)
 }});
 const clip=clips[0];if(clip)mixer.clipAction(clip).play();
 const circle=ring(.61,0xffd754),u={root,model,mixer,clip,carbine,circle,p:root.position,enemy,lost,hp:100,cd:rand()*.45,path:[],selected:!enemy&&!lost,ammo:15,focus:null,auto:false,scan:0,step:0};
 root.rotation.y=enemy?0:Math.PI-.4;units.push(u);
}
const alive=u=>u.hp>0&&!u.lost,team=()=>units.filter(u=>alive(u)&&!u.enemy),chosen=()=>team().filter(u=>u.selected);
function damage(u,power){
 if(u.hp<=0)return;
 u.hp-=power;if(!u.enemy)refresh();sparks(u.p.clone().add(V(0,0,1.2)),4,0x812b17);
 if(u.hp<=0){u.selected=false;u.circle.visible=false;u.path=[];u.root.rotateX(-Math.PI/2);u.p.y=.24;refresh()}
}
function fire(u,t){
 let a=V(u.p.x,u.p.z,1.26),b=V(t.p.x,t.p.z,1.12);
 let dir=b.sub(a).normalize();
 let spread=(u.path.length?.14:.039)*(u.enemy?1.44:1);dir.x+=(rand()-.5)*spread;dir.z+=(rand()-.5)*spread;
 let m=prop(a.x,a.z,a.y,.037,.63,.037,0xffdd66);m.material=glow;m.lookAt(a.clone().add(dir));m.position.addScaledVector(dir,.57);
 shots.push({m,u,v:dir.multiplyScalar(34),ttl:.46});sound(220+rand()*90,.042,.145);
 let flash=new T.PointLight(0xff9d35,4,3);flash.position.copy(m.position);scene.add(flash);effects.push({m:flash,ttl:.07});
 if(--u.ammo===0){u.cd=2;u.ammo=15}else u.cd=(u.enemy?.8:.59)+rand()*.17;
}
let glow=new T.MeshBasicMaterial({color:0xffe8a4});
function covered(u,from){
 let v=from.clone().sub(u.p).setY(0).normalize();
 for(let d=.3;d<1.57;d+=.18){let b=hit(u.p.x+v.x*d,u.p.z+v.z*d,.04);if(b&&b.h>.54)return true}return false
}
function seek(u,t){
 let best,score=4.7;
 for(let b of blocks){
  if(b.h>1.2||D(b,u.p)>5)continue;
  for(let s of [-1,1]){
   let p=V(b.x+(b.w<b.d?s*(.53+b.w/2):clamp(u.p.x-b.x,-b.w*.4,b.w*.4)),b.z+(b.w<b.d?clamp(u.p.z-b.z,-b.d*.4,b.d*.4):s*(.53+b.d/2)));
   if(D(p,u.p)<score&&D(p,t.p)<10&&covered({p},t.p)&&clear(u.p,p)&&!units.some(o=>o!==u&&alive(o)&&D(o.p,p)<.84)){score=D(p,u.p);best=p}
  }
 }
 if(best)u.path=[best]
}
function update(dt){
 clock+=dt;rotor.rotation.z+=dt*.46;
 let friends=team();
 if(!friends.length)return finish(false);
 if(!phase&&friends.some(u=>D(u.p,rally)<2.65)){
  phase=1;for(let u of units)if(u.lost){u.lost=false;u.selected=true}
  say('Scout team recovered. Move northeast to the radio mast.');sound(680,.04,.4);refresh()
 }
 if(phase){
 let secured=friends.some(u=>D(u.p,radio)<2.6)&&!units.some(u=>u.enemy&&alive(u)&&D(u.p,radio)<4);
 hold=secured?hold+dt:0;if(hold>=6)return finish(true)
 }
 flag.position.copy(checkpoints[phase]);flag.position.y=.04;
 for(let u of units){
  if(!alive(u))continue;
  u.root.visible=!u.enemy||friends.some(f=>D(f.p,u.p)<14&&clear(f.p,u.p,.01,true));
  u.cd-=dt;u.scan-=dt;
  let t=u.focus;if(t&&(!alive(t)||!t.root.visible))t=u.focus=null;
  let targets=units.filter(o=>alive(o)&&o.enemy!==u.enemy&&D(u.p,o.p)<10.7&&clear(u.p,o.p,0,true)).sort((a,b)=>D(a.p,u.p)-D(b.p,u.p));
  if(!t||!targets.includes(t))t=targets[0];
  if(t&&u.scan<=0&&!u.path.length){u.scan=3.4;if(!covered(u,t.p)&&!u.ordered)seek(u,t)}
  if(!u.path.length&&u.enemy&&!t&&u.scan<=0){
   u.scan=1.5;let q=friends.find(f=>D(f.p,u.p)<13);
   if(q&&D(q.p,u.p)>9)u.path=route(u.p,q.p.clone()).slice(0,4)
  }
  let dest=u.path[0],moving=!!dest;
  if(dest){
   let delta=dest.clone().sub(u.p);let dist=delta.length();u.p.addScaledVector(delta.normalize(),Math.min(dt*3.55,dist));
   if(dist<.12)u.path.shift()
  }
  for(let a of units)if(a!==u&&alive(a)&&D(u.p,a.p)<.78){
   let p=u.p.clone().addScaledVector(u.p.clone().sub(a.p).normalize(),dt*1.5);if(!hit(p.x,p.z,.23))u.p.copy(p)
  }
  let look=t?.p||dest;
  if(look)u.root.rotation.y=Math.atan2(look.x-u.p.x,look.z-u.p.z)+.525;
  if(t&&u.cd<=0)fire(u,t);
  u.step+=dt*(moving?1.55:1);
  if(u.clip)u.mixer.setTime(moving?1.04+u.step%.97:t&&u.cd>.44?2.07+Math.min(.38,Math.max(0,.83-u.cd)):u.step%.97);
  u.circle.position.copy(u.p);u.circle.position.y=.048;u.circle.visible=u.selected
 }
 for(let i=shots.length-1;i>=0;i--){
  let s=shots[i],p=s.m.position;
  if(s.bomb){
    s.ttl-=dt;p.addScaledVector(s.v,dt);p.y=.1+6*s.ttl*(1-s.ttl);
    if(s.ttl<=0){for(let u of units)if(alive(u)&&D(p,u.p)<3.3)damage(u,130-23*D(p,u.p));sparks(p,28,0xff8621);sound(125,.22,.65)}
  }else{
   s.ttl-=dt;
   for(let j=0;j<5&&s.ttl>0;j++){
    p.addScaledVector(s.v,dt/5);let b=hit(p.x,p.z,0);
    if(b&&b.h>p.y){sparks(p,3,0xffc76b);s.ttl=0;break}
    let victim=units.find(o=>alive(o)&&o.enemy!==s.u.enemy&&D(o.p,p)<.34);
    if(victim){
      if(covered(victim,s.u.p)&&rand()<.66)sparks(p,4,0xdcb683);else damage(victim,s.u.enemy?12:26);
      s.ttl=0
    }
   }
  }
  if(s.ttl<=0){scene.remove(s.m);shots.splice(i,1)}
 }
 for(let i=effects.length-1;i>=0;i--){let e=effects[i];if(e.v){e.m.position.addScaledVector(e.v,dt);e.v.y-=10*dt}if((e.ttl-=dt)<=0){scene.remove(e.m);effects.splice(i,1)}}
}
function refresh(){
 let el=$('roster');el.replaceChildren();
 function button(name,fn,on){let b=document.createElement('button');b.innerHTML=name;b.onclick=fn;if(on)b.className='active';el.append(b)}
 button('All · F',()=>select(team()),false);
 units.filter(u=>!u.enemy&&!u.lost).forEach((u,i)=>{if(alive(u))button('R0'+(i+1)+'<i style="width:'+u.hp+'%"></i>',()=>{select([u]);focus.copy(u.p)},u.selected)});
 button('G · Frag  '+grenades,()=>{grenading=!!grenades&&!grenading;refresh()},grenading)
}
function select(list){for(let u of team())u.selected=list.includes(u);refresh()}
function point(x,y){ray.setFromCamera({x:x/width*2-1,y:1-y/height*2},cam);return ray.ray.intersectPlane(plane,new T.Vector3())}
function order(p,target,queue){
 const list=chosen();if(!list.length)return say('Select a rifleman first. A selects the section.');
 if(grenading){
  let u=list.sort((a,b)=>D(a.p,p)-D(b.p,p))[0];if(D(u.p,p)>11)return say('Out of throwing range. Move within 11 m.');
  let m=prop(u.p.x,u.p.z,.1,.26,.26,.26,iron,rock);
  shots.push({m,u,v:p.clone().sub(u.p),ttl:1,bomb:true});grenades--;grenading=false;refresh();return
 }
 list.forEach((u,i)=>{
  u.focus=target;u.ordered=false;if(!queue)u.path=[];
  let q=p.clone().add(V(((i%2)-.5)*1.25,Math.floor(i/2)*1.24-.4));if(list.length===1)q=p.clone();
  if(target){let delta=u.p.clone().sub(target.p);if(delta.length()<10&&clear(u.p,target.p,0,true))return;q=target.p.clone().addScaledVector(delta.normalize(),8)}
  u.path.push(...route(u.path.at(-1)||u.p,q))
 });
 sound(550,.015,.065)
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 if(paused||!ready)return;
 if(!ac&&window.AudioContext)ac=new AudioContext();
 let x=e.clientX,y=e.clientY;
 if(e.button===2||grenading){
  let t=units.find(u=>alive(u)&&u.enemy&&u.root.visible&&near(u,x,y));order(t?t.p:point(x,y),t,e.shiftKey)
 }else drag={x,y,a:x,b:y}
}
function near(u,x,y){let [i,j]=at(u.p,1);return Math.hypot(x-i,(y-j)*.65)<Math.max(17,10*height/zoom/18)}
window.onpointermove=e=>{if(drag){drag.a=e.clientX;drag.b=e.clientY}};
window.onpointerup=e=>{if(!drag)return;let {x,y,a,b}=drag;drag=null;
 let arr=team().filter(u=>{let [i,j]=at(u.p,.94);return Math.hypot(x-a,y-b)<6?near(u,x,y):(i-a)*(i-x)<=0&&(j-b)*(j-y)<=0});
 select(e.shiftKey?[...chosen(),...arr]:arr)
}
canvas.onwheel=e=>{zoom=clamp(zoom*Math.exp(e.deltaY*.001),6,41);camera()};
$('map').onclick=e=>{let r=e.target.getBoundingClientRect();focus=V(((e.clientX-r.left)/r.width-.5)*48,((e.clientY-r.top)/r.height-.5)*48)};
function switchSpeed(){rate=rate===1?2:rate===2?.5:1;$('speed').textContent=rate+'×'}
$('speed').onclick=switchSpeed;
function pause(show){
 if(ended)return;
 paused=show;$('dialog').hidden=!show;$('pause').textContent=show?'▶':'Ⅱ';
 if(show){
 $('dialog').innerHTML='<small>FIELD MANUAL &nbsp; / &nbsp; PAUSED</small><h2>Dry Creek</h2>Reach the gold ring by the service station to recover two scouts. Take the radio mast to the northeast and keep enemies out for six seconds.<p><b>Left click / drag</b> select · <b>F</b> select all<br><b>Right click</b> move or target · <b>Shift</b> queue<br><b>G</b> then click to throw a grenade<br><b>WASD</b> pan · <b>Q / E</b> rotate · <b>Wheel</b> zoom<br><b>Space</b> center on selection · <b>Esc</b> pause</p>Riflemen fire automatically. Stop beside a low wall to take cover. Flank enemies to bypass their protection.<p><button id="resume" class="active">Resume</button><button onclick="location.reload()">Restart</button></p>';
 $('resume').onclick=()=>pause(false)
 }}
$('help').onclick=$('pause').onclick=()=>pause(!paused);
function finish(win){
 ended=paused=true;$('dialog').hidden=false;
 $('dialog').innerHTML='<small>AFTER ACTION &nbsp; / &nbsp; DRY CREEK</small><h2>'+(win?'Signal restored':'Section lost')+'</h2>'+team().length+' standing &nbsp; · &nbsp; '+units.filter(u=>u.enemy&&!alive(u)).length+' enemies defeated &nbsp; · &nbsp; '+Math.floor(clock)+' seconds<p><button class="active" onclick="location.reload()">Play again</button></p>'
}
onkeydown=e=>{
 let k=e.key.toLowerCase();keys[k]=true;
 if(e.repeat)return;
 if(k==='escape'){if(grenading){grenading=false;refresh()}else pause(!paused)}
 if(paused)return;
 if(k==='f'&&!e.shiftKey)select(team());
 if(k==='g')grenading=!!grenades&&!grenading;
 if(k==='q'||k==='e')angle+=k==='q'?-Math.PI/2:Math.PI/2;
 if(k===' '&&chosen().length)focus.copy(chosen()[0].p);
 refresh()
}
onkeyup=e=>keys[e.key.toLowerCase()]=false;onblur=()=>{for(let k in keys)keys[k]=false;drag=null};
function pin(p,label){
 const [x,y]=at(p,2.74);let i=clamp(x,100,width-100),j=clamp(y,121,height-134);
 ctx.font='bold 12px Segoe UI';ctx.textAlign='center';
 ctx.fillStyle='#231d16';ctx.fillRect(i-68,j-13,136,26);ctx.fillStyle='#ffbf4b';ctx.fillText(label,i,j+4);
 ctx.beginPath();ctx.moveTo(i-6,j+13);ctx.lineTo(i+6,j+13);ctx.lineTo(i,j+20);ctx.fill()
}
function hud(){
 ctx.clearRect(0,0,width,height);
 mini.fillStyle='#342e23';mini.fillRect(0,0,300,300);
 let mx=x=>150+x*6.25;
 for(let b of blocks){mini.fillStyle='#997f57';mini.fillRect(mx(b.x-b.w/2),mx(b.z-b.d/2),b.w*6.25,b.d*6.25)}
 mini.strokeStyle='#ffce45';mini.lineWidth=3;mini.beginPath();mini.arc(mx(flag.position.x),mx(flag.position.z),16,0,7);mini.stroke();
 mini.strokeStyle='#fff5';mini.lineWidth=1.6;mini.beginPath();for(let [x,y] of [[0,0],[width,0],[width,height],[0,height]]){let p=point(x,y);mini.lineTo(mx(p.x),mx(p.z))}mini.closePath();mini.stroke();
 for(let u of units){
 if(u.hp<=0||!u.root.visible)continue;
 let [x,y]=at(u.p,2.02);
 let col=u.enemy?'#52b6ff':u.lost?'#ffdd65':'#ff7546';
 mini.fillStyle=col;mini.fillRect(mx(u.p.x)-4,mx(u.p.z)-4,8,8);
 ctx.fillStyle='#241e18';ctx.fillRect(x-17,y-2,34,6);ctx.fillStyle=col;ctx.fillRect(x-16,y-1,32*u.hp/100,4);
 if(u.selected&&u.path.length){ctx.strokeStyle='#ffdf82';ctx.setLineDash([4,6]);ctx.beginPath();ctx.moveTo(...at(u.p));for(let p of u.path)ctx.lineTo(...at(p));ctx.stroke();ctx.setLineDash([]);ctx.fillRect(...at(u.path.at(-1)),5,5)}
 }
 pin(flag.position,phase?"02   RADIO MAST":"01   SCOUT TEAM");
 if(drag){ctx.strokeStyle='#fff1b3';ctx.strokeRect(drag.x,drag.y,drag.a-drag.x,drag.b-drag.y)}
 $('goal').innerText=phase?'Hold the radio mast   •   '+hold.toFixed(1)+' / 6 s':'Reach the scouts at the gold ring.';
 if(clock>notice)$('hint').innerText=grenading?'Click to throw • Esc cancels':'Right-click to order   ·   WASD pan   ·   Q / E rotate   ·   Esc pause';
}
function frame(dt){
 if(!paused){
 let x=+!!(keys.d||keys.arrowright)-+!!(keys.a||keys.arrowleft),z=+!!(keys.s||keys.arrowdown)-+!!(keys.w||keys.arrowup);
 focus.addScaledVector(V(x*Math.cos(angle)+z*Math.sin(angle),-x*Math.sin(angle)+z*Math.cos(angle)),dt*zoom*.83);
 focus.x=clamp(focus.x,-24,24);focus.z=clamp(focus.z,-24,24);camera();
 update(dt*rate)
 }
 renderer.render(scene,cam);hud()
}
new T.GLTFLoader().parse(Uint8Array.from(atob(window.RIFLE),c=>c.charCodeAt(0)).buffer,'',g=>{
 for(let [x,z,e,l] of [[-10,10],[-8.6,10.6],[-8,3,0,1],[-6.6,3,0,1],[-2,-1,1],[1,-3,1],[6,-6,1],[9,-10,1],[10,-14,1],[6,-13,1]])spawn(g.scene,g.animations,x,z,!!e,!!l);
 ready=true;refresh();let last=performance.now();
 function loop(now){frame(clamp((now-last)/1000,0,.05));last=now;requestAnimationFrame(loop)}
 check()
},err=>$('goal').textContent=String(err));

function check(){
 let result={duration:units[0].clip?.duration};
 const go=(x,z)=>{select(team());order(V(x,z),null,false)};
 const tick=n=>{for(let i=0;i<n*30&&!ended;i++)update(1/30);return [phase,team().map(u=>[u.p.x.toFixed(1),u.p.z.toFixed(1),u.hp]),units.filter(u=>u.enemy&&alive(u)).length,hold]};
 go(-7,3.5);result.scouts=tick(8);go(0,-1.5);result.road=tick(7);go(6,-7);result.attack=tick(7);go(9,-12);result.mast=tick(12);
 document.body.innerHTML='<pre>'+JSON.stringify(result)+'</pre>'
}

