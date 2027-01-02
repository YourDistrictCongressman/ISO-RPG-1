// Leg and prone poses shared by every soldier. The run places each boot on
// the ground and solves the knee, so a planted foot keeps pace with the map.
// Time through one stride of a leg, starting when its heel lands:
// phase, ankle ahead of the hip, ankle lift, boot pitch (heel up is positive).
// Distances suit a 2.5 metre stride. The heel lands just ahead of the hips,
// the boot travels back exactly as fast as the ground, rolls off the toe, and
// the heel folds up behind before the knee drives through. The curve follows
// joint angles measured from people running at about 3.5 metres a second.
const strideKeys=[
 [0,.28,.012,-.16],[.05,.155,0,-.03],[.12,-.02,0,0],[.19,-.195,.008,.14],[.25,-.325,.05,.48],[.31,-.43,.125,.92],
 [.40,-.47,.265,1.25],[.50,-.36,.355,1.28],[.60,-.14,.315,.98],[.70,.11,.225,.52],[.80,.305,.145,.13],[.89,.38,.08,-.1],[.96,.33,.03,-.18]
];
// The same for a walk. One boot is always down, the knee stays low and the heel
// peels off late.
const walkKeys=[
 [0,.72,.03,-.3],[.08,.52,0,-.04],[.2,.22,0,0],[.35,-.155,0,0],[.47,-.455,.025,.16],[.56,-.68,.08,.46],
 [.63,-.82,.15,.78],[.71,-.68,.2,.84],[.79,-.28,.17,.5],[.87,.28,.1,.08],[.94,.66,.075,-.24]
];
// A guard on his beat with nothing on his mind.
const strollSpeed=1.25;
const strolling=u=>!!u.patrol&&!u.patrol.run&&!(u.aware||u.contact||u.react||u.investigate||u.fleeing||u.slot);
// A pose that is not made of real numbers hides the whole soldier. Start it afresh
// from the clip instead of carrying the fault into every later frame.
const wholePose=u=>Number.isFinite(u.step+(u.push||0)+(u.bank||0)+(u.gait||0)+(u.twist||0)+u.trim.x+u.trim.w+u.bones.chest.quaternion.w+u.bones.pelvis.quaternion.w+u.bones.pelvis.position.y);
function mendPose(u){
 u.step=u.push=u.bank=u.gait=u.twist=u.gaze=0;u.stride=1.88;u.lastPace=u.pace=Number.isFinite(u.pace)?u.pace:0;
 u.trim.identity();u.source=u.recoil=null;u.mode=null;
 for(const [b,q] of u.neutral)b.quaternion.copy(q);
 u.rest.clear?.();u.bones.pelvis.position.set(u.bones.pelvis.position.x||0,u.hipY,u.bones.pelvis.position.z||0)
}
// Faster troops reach farther instead of only stepping quicker.
function strideLength(u,speed){if(u.flat>.5)return u.stride=1.1;if(u.ease>.5)return u.stride=1.42;return u.stride=!Number.isFinite(speed)?u.stride||1.88:Math.max(.85,(1.1+.4*speed)*(.97+.06*Math.abs(Math.sin((u.seed||0)*7.3))))}
function strideAt(p,keys=strideKeys){
 p=(p%1+1)%1;
 const n=keys.length;let i=n-1;
 while(keys[i][0]>p)i--;
 const key=j=>{const a=keys[(j+n)%n],turn=Math.floor(j/n);return [a[0]+turn,...a.slice(1)]};
 const a=key(i-1),b=key(i),c=key(i+1),d=key(i+2),k=(p-b[0])/(c[0]-b[0]);
 // A Hermite curve passes through the keys without a visible corner.
 return [1,2,3].map(j=>{
  const m=(c[j]-a[j])/(c[0]-a[0])*(c[0]-b[0]),e=(d[j]-b[j])/(d[0]-b[0])*(c[0]-b[0]);
  const kk=k*k,kkk=kk*k;
  return (2*kkk-3*kk+1)*b[j]+(kkk-2*kk+k)*m+(3*kk-2*kkk)*c[j]+(kkk-kk)*e
 })
}
// World orientation of a joint when the soldier stands square to the root.
function standing(u,side,part){
 u.square??={};
 const name=part+'.'+side;
 if(!u.square[name]){
  const rest=new Map(u.neutral),q=new T.Quaternion();
  for(let b=u.bones[name];b!==u.root;b=b.parent)q.premultiply(rest.get(b)||(b===u.bones.pelvis?new T.Quaternion():b.quaternion));
  u.square[name]=q
 }
 return u.square[name].clone().premultiply(u.root.quaternion)
}
function setWorld(b,q){b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q))}
// Bend one leg toward an ankle position with the knee facing `pole`.
function placeLeg(u,remember,side,ankle,pitch,weight,pole,turn=0,travel=false){
 const parts=['thigh','shin','foot'].map(p=>remember(u.bones[p+'.'+side])),[a,b,foot]=parts;
 const from=parts.map(v=>v.quaternion.clone());
 const s=worldPos(a),l=s.distanceTo(worldPos(b)),r=worldPos(b).distanceTo(worldPos(foot));
 const dir=ankle.clone().sub(s),d=clamp(dir.length(),.2,l+r-.004);dir.normalize();
 const along=(l*l+d*d-r*r)/(2*d);
 const bend=pole.clone().addScaledVector(dir,-dir.dot(pole)).normalize();
 const knee=dir.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,l*l-along*along)));
 // Build both bones from the standing pose, which keeps the knee cap forward.
 const aim=(bone,part,line)=>{
  line=line.clone().normalize();
  const forward=bend.clone().addScaledVector(line,-line.dot(bend));
  if(forward.lengthSq()<1e-6)forward.copy(dir);
  forward.normalize();
  const x=new T.Vector3().crossVectors(line,forward).negate();
  const basis=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,line.clone().negate(),forward));
  const rest=u.root.quaternion.clone().invert().multiply(standing(u,side,part));
  if(travel){
   // Remove the wide stance baked into the rest clip before aiming each segment.
   const axis=(bone===a?b:foot).position.clone().normalize().applyQuaternion(rest);
   rest.premultiply(new T.Quaternion().setFromUnitVectors(axis,new T.Vector3(0,-1,0)))
  }
  setWorld(bone,basis.multiply(rest));
  bone.updateMatrixWorld(true)
 };
 aim(a,'thigh',knee);
 aim(b,'shin',dir.clone().multiplyScalar(d).sub(knee));
 const across=X.clone().applyQuaternion(u.root.quaternion);
 setWorld(foot,new T.Quaternion().setFromAxisAngle(across,pitch).multiply(new T.Quaternion().setFromAxisAngle(Y,turn)).multiply(standing(u,side,'foot')));
 parts.forEach((v,i)=>{const to=v.quaternion.clone();v.quaternion.copy(from[i]).slerp(to,weight)})
}

// The clip stands with the boots almost half a metre apart. Bring them under the
// hips: left foot slightly forward, right foot back and turned out.
function standPose(u,remember,weight){
 const ahead=V(0,1).applyQuaternion(u.root.quaternion),side=X.clone().applyQuaternion(u.root.quaternion),base=u.p.clone().addScaledVector(Y,u.model.position.y+ankleHeight(u)),hips=remember(u.bones.pelvis);
 hips.position.y+=(u.hipY+.013-hips.position.y)*weight;hips.updateMatrixWorld(true);
 for(const [name,sign,z,turn] of [['L',1,.115,.06],['R',-1,-.1,-.36]]){
  const ankle=base.clone().addScaledVector(side,(u.federation?.14:.112)*sign).addScaledVector(ahead,z);
  placeLeg(u,remember,name,ankle,0,weight,ahead.clone().addScaledVector(side,(sign>0?.12:-.4)),turn,u.federation)
 }
}

// The clip supplies the arms and rifle. Hips, legs and torso come from here.
function runPose(u,remember,weight,aim=0){
 const hips=remember(u.bones.pelvis),ahead=V(0,1).applyQuaternion(u.root.quaternion),side=X.clone().applyQuaternion(u.root.quaternion);
 const p=u.step+.04,w=p*Math.PI*2,heavy=u.role==='gunner'?.86:1,reach=(u.stride||1.88)/2.5,lift=clamp(.4+.6*reach,.5,1.1)*heavy;
 // Lowest as the knee takes the weight, highest as both boots leave the ground.
 // Moving fire was balanced around a tighter hip swing. Return to it as the rifle comes up.
 const mix=(run,fire)=>run+(fire-run)*aim;
 // A walk is highest over the planted leg, and the hips slide across to it.
 const ease=smooth(u.ease||0),bounce=-Math.cos(2*w-1.9*(1-ease)),sway=Math.cos(w-mix(.95,1.1)-ease);
 const from=hips.quaternion.clone(),level=new T.Quaternion().setFromEuler(new T.Euler(mix(.09+.03*Math.sin(2*w),.1)*(1-.75*ease),-mix(.205*reach,.15)*Math.cos(w+.16),-mix(.034,.029)*sway));
 setWorld(hips,u.root.quaternion.clone().multiply(level));
 hips.quaternion.copy(from.slerp(hips.quaternion.clone(),weight));
 hips.position.y+=(u.hipY-mix(.002,.052)+mix(.027*lift,.034)*(1-.35*ease)*bounce-.012*ease-hips.position.y)*weight;
 hips.position.x+=(mix(.013,.015)*(1+.8*ease)*sway-hips.position.x)*weight;
 if(u.limp){hips.position.y-=(.03-.03*Math.cos(w-.9))*weight;swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(ahead,-.13*weight*Math.cos(w-.9)))}
 hips.updateMatrixWorld(true);
 const base=u.p.clone().addScaledVector(Y,u.model.position.y);
 for(const [name,sign,phase] of [['L',1,p],['R',-1,p+.5]]){
  const [z,h,pitch]=ease?strideAt(phase).map((v,i)=>v+(strideAt(phase,walkKeys)[i]-v)*ease):strideAt(phase);
  // A bad left leg takes a short, low step, and he leans over the good one.
  const lame=u.limp?sign>0?.5:1.1:1;
  // Boots land close to one line and swing past each other just clear of the calf.
  const ankle=base.clone().addScaledVector(side,(.077+.077*Math.min(.3,h))*sign).addScaledVector(ahead,z*reach*lame).addScaledVector(Y,ankleHeight(u)+h*lift*lame);
  placeLeg(u,remember,name,ankle,pitch*clamp(.35+.65*reach,.4,1.1),weight,ahead.clone().addScaledVector(side,.058*sign),.035*sign,true)
 }
}
// The upper body answers the legs: shoulders turn against the hips, the chest
// settles a beat after each landing, and the whole trunk leans into a start, a
// stop or a turn. The head stays level.
function carryPose(u,remember,k,dt,loose=1){
 const pace=u.pace||0,push=clamp((pace-(u.lastPace??pace))/Math.max(dt,.001),-14,14);
 u.lastPace=pace;u.push=(u.push||0)+(push-(u.push||0))*Math.min(1,dt*9);
 u.bank=(u.bank||0)+(clamp(u.turnSpeed||0,-5,5)-(u.bank||0))*Math.min(1,dt*7);
 const w=u.step*Math.PI*2+.25,reach=clamp((u.stride||1.88)/2.5,.4,1.15),lag=loose*Math.sin(2*w-2.5),twist=loose*Math.cos(w-.18),roll=loose*Math.cos(w-1.1);
 const ease=smooth(u.ease||0),lean=(.13+.013*pace)*(1-.8*ease)+.016*u.push*loose*(1-.6*ease),bank=-.032*u.bank*loose;
 const bend=(b,x,y,z)=>swivel(remember(b),new T.Quaternion().setFromEuler(new T.Euler(x*k,y*k,z*k)).premultiply(u.root.quaternion).multiply(u.root.quaternion.clone().invert()));
 bend(u.spine,lean*.62+.03*lag,.15*reach*twist,.027*roll+bank*.6);
 bend(u.bones.chest,lean*.38+.028*lag,.141*reach*twist,-.018*roll+bank*.4);
 bend(u.bones.neck,-lean*.72-.05*lag,-.17*reach*twist,-.02*roll-bank*.7);
 // The rifle swings with the shoulders and dips as each boot lands.
 // On a stroll it hangs lower, pointed at the ground ahead.
 bend(u.bones['upper_arm.R'],.24*ease+.05*lag-.05*twist,.05*twist,.03*roll);
 bend(u.bones['upper_arm.L'],.24*ease+.05*lag+.05*twist,.05*twist,.03*roll)
}
function ankleHeight(u){
 if(u.ankleHeight===undefined){
  let y=u.hipY+u.bones['thigh.L'].position.y;
  const q=new T.Quaternion(),rest=new Map(u.neutral);
  for(const part of ['thigh.L','shin.L']){
   q.multiply(rest.get(u.bones[part]));
   y+=u.bones[part==='thigh.L'?'shin.L':'foot.L'].position.clone().applyQuaternion(q).y
  }
  u.ankleHeight=y
 }
 return u.ankleHeight
}
// Belly on the ground, chest propped on both elbows, right knee drawn up.
function pronePose(u,remember,flat){
 const b=u.bones,root=u.root.quaternion,axis=X.clone().applyQuaternion(root);
 u.root.updateMatrixWorld(true);
 const head=worldPos(b.head),look=b.head.getWorldQuaternion(new T.Quaternion());
 const hands=['L','R'].map(s=>({s,p:worldPos(b['hand.'+s]).sub(head),q:b['hand.'+s].getWorldQuaternion(new T.Quaternion())}));
 const turn=(bone,r,round=axis)=>{swivel(remember(bone),new T.Quaternion().setFromAxisAngle(round,r*flat));bone.updateMatrixWorld(true)};
 u.crawl=clamp((u.crawl||0)+(u.moving?.08:-.08),0,1);
 // One full cycle of the crawl. The shoulders roll toward the arm that is pulling.
 const crawl=smooth(u.crawl)*flat,phase=u.step*Math.PI*2,swing=Math.sin(phase);
 turn(b.pelvis,1.5);turn(u.spine,-.17);turn(b.chest,-.3);turn(b.neck,-.42);
 if(crawl){turn(b.pelvis,.11*crawl*swing,Y);turn(b.chest,-.2*crawl*swing,Y);turn(b.neck,.12*crawl*swing,Y)}
 const settle=(bone,q)=>{const from=bone.quaternion.clone();setWorld(bone,q);bone.quaternion.copy(from.slerp(bone.quaternion.clone(),flat));bone.updateMatrixWorld(true)};
 settle(remember(b.head),look);
 // Pull the stock in so both elbows can fold and rest under the shoulders.
 const now=worldPos(b.head),back=V(-.1,-.18,-.05).applyQuaternion(root);
 for(const {s,p,q} of hands){
  // The free hand reaches ahead and drags back while the rifle rides on the other.
  const pull=V(s==='L'?-.05*crawl:0,s==='L'?-.05*crawl:0,crawl*(s==='L'?.17:-.1)*Math.cos(phase)+.05*crawl).applyQuaternion(root);
  reachLeft(u,remember,now.clone().add(p).add(back).add(pull),flat,V(s==='L'?.35:-.75,.1,-1),s);
  b['hand.'+s].updateMatrixWorld(true);settle(b['hand.'+s],q)
 }
 // The left leg trails straight. The right thigh opens and its shin folds back.
 // On the move the legs trade places, each drawing up as the other pushes straight.
 const r=1-.5*crawl*(1-swing),l=.5*crawl*(1-swing);
 turn(b['thigh.L'],-.16*(1-l)-.95*l,Y);turn(b['shin.L'],1.25*l,Y);turn(b['foot.L'],.75);
 turn(b['thigh.R'],.95*r-.1*(1-r),Y);turn(b['shin.R'],-1.25*r,Y);turn(b['foot.R'],.6)
}
