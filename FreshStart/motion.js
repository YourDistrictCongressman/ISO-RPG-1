// Leg and prone poses shared by every soldier. The run places each boot on
// the ground and solves the knee, so a planted foot keeps pace with the map.
// Time through one stride of a leg, starting when its heel lands:
// phase, ankle ahead of the hip, ankle lift, boot pitch (heel up is positive).
const strideKeys=[
 [0,.33,.015,-.24],[.09,.165,0,0],[.27,-.165,.005,.05],[.37,-.35,.105,.62],
 [.48,-.47,.30,1.18],[.60,-.27,.385,1.06],[.73,.10,.30,.56],[.85,.37,.17,.04],[.94,.40,.065,-.24]
];
function strideAt(p){
 p=(p%1+1)%1;
 const n=strideKeys.length;let i=n-1;
 while(strideKeys[i][0]>p)i--;
 const key=j=>{const a=strideKeys[(j+n)%n],turn=Math.floor(j/n);return [a[0]+turn,...a.slice(1)]};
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
function placeLeg(u,remember,side,ankle,pitch,weight,pole,turn=0){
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
  setWorld(bone,basis.multiply(u.root.quaternion.clone().invert()).multiply(standing(u,side,part)));
  bone.updateMatrixWorld(true)
 };
 aim(a,'thigh',knee);
 aim(b,'shin',dir.clone().multiplyScalar(d).sub(knee));
 const across=X.clone().applyQuaternion(u.root.quaternion);
 setWorld(foot,new T.Quaternion().setFromAxisAngle(across,pitch).multiply(new T.Quaternion().setFromAxisAngle(Y,turn)).multiply(standing(u,side,'foot')));
 parts.forEach((v,i)=>{const to=v.quaternion.clone();v.quaternion.copy(from[i]).slerp(to,weight)})
}

// The clip supplies the arms and rifle. Hips, legs and torso come from here.
function runPose(u,remember,weight){
 const hips=remember(u.bones.pelvis),ahead=V(0,1).applyQuaternion(u.root.quaternion),side=X.clone().applyQuaternion(u.root.quaternion);
 const p=u.step+.04,w=p*Math.PI*2,heavy=u.role==='gunner'?.82:1;
 // Lowest as the knee takes the weight, highest as both boots leave the ground.
 const bounce=-Math.cos(2*w-1.9),sway=Math.cos(w-1.1);
 const from=hips.quaternion.clone(),level=new T.Quaternion().setFromEuler(new T.Euler(.1,-.15*Math.cos(w),-.055*sway));
 setWorld(hips,u.root.quaternion.clone().multiply(level));
 hips.quaternion.copy(from.slerp(hips.quaternion.clone(),weight));
 hips.position.y+=(u.hipY-.052+.034*bounce-hips.position.y)*weight;
 hips.position.x+=(.024*sway-hips.position.x)*weight;
 hips.updateMatrixWorld(true);
 const base=u.p.clone().addScaledVector(Y,u.model.position.y);
 for(const [name,sign,phase] of [['L',1,p],['R',-1,p+.5]]){
  const [z,h,pitch]=strideAt(phase);
  const ankle=base.clone().addScaledVector(side,.085*sign).addScaledVector(ahead,z*(.93+.07*heavy)).addScaledVector(Y,ankleHeight(u)+h*heavy);
  placeLeg(u,remember,name,ankle,pitch,weight,ahead.clone().addScaledVector(side,.13*sign),.07*sign)
 }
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
 turn(b.pelvis,1.5);turn(u.spine,-.17);turn(b.chest,-.3);turn(b.neck,-.42);
 const settle=(bone,q)=>{const from=bone.quaternion.clone();setWorld(bone,q);bone.quaternion.copy(from.slerp(bone.quaternion.clone(),flat));bone.updateMatrixWorld(true)};
 settle(remember(b.head),look);
 // Pull the stock in so both elbows can fold and rest under the shoulders.
 const now=worldPos(b.head),back=V(-.1,-.18,-.05).applyQuaternion(root);
 for(const {s,p,q} of hands){
  reachLeft(u,remember,now.clone().add(p).add(back),flat,V(s==='L'?.35:-.75,.1,-1),s);
  b['hand.'+s].updateMatrixWorld(true);settle(b['hand.'+s],q)
 }
 // The left leg trails straight. The right thigh opens and its shin folds back.
 turn(b['thigh.L'],-.16,Y);turn(b['foot.L'],.75);
 turn(b['thigh.R'],.95,Y);turn(b['shin.R'],-1.25,Y);turn(b['foot.R'],.6)
}
