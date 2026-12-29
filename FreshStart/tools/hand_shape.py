# Run by rifleman.py.
# Hands with rounded, tapered fingers: knuckle swells, soft tips and one
# continuous painted skin. The grip positions come from the original loops.
def handMesh(L,loops,sides=5,preferred=(0,1,0)):
 name='hand'+L;finger=sides==5
 B=arm.bones[name].matrix_local @ rig.pose.bones[name].matrix.inverted() @ low
 C=[Vector(l[:3]) for l in loops];R=[(l[3],l[4]) for l in loops]
 if finger:C[0]=C[0]+(C[0]-C[1])*.32
 def spline(k,t):
  p0=C[max(k-1,0)];p1=C[k];p2=C[k+1];p3=C[min(k+2,len(C)-1)]
  return .5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t)
 rings=[]
 for k in range(len(C)-1):
  # The seated end and the last joint need no ring between them.
  for t in ((0,) if finger and k in (0,len(C)-2) else (0,.5)):
   a=R[k][0]*(1-t)+R[k+1][0]*t;b=R[k][1]*(1-t)+R[k+1][1]*t
   # Fuller at each joint, slimmer along each bone.
   m=(1.05 if t==0 and k else 1.0 if t==0 else .93) if finger else (1 if t==0 else 1.01)
   rings.append((spline(k,t),a*m,b*m))
 if not finger:rings[0]=(rings[0][0]+(C[0]-C[1])*.35,rings[0][1]*.84,rings[0][2]*.84)
 end=C[-1];way=(C[-1]-C[-2]).normalized();r_,t_=R[-1]
 if finger:
  rings.append((end+way*r_*.25,r_*.95,t_*.92));rings.append((end+way*r_*.82,r_*.56,t_*.53))
 else:rings.append((end,r_,t_))
 S_=6 if finger else 10
 # The outside of the curl carries the knuckles and nail.
 mid=sum(C,Vector())/len(C);chord=(C[0]+C[-1])/2
 start=len(points);n=len(rings);flip_=None
 lengths=[0]
 for k in range(1,n):lengths.append(lengths[-1]+(rings[k][0]-rings[k-1][0]).length)
 for k,(c,r,t) in enumerate(rings):
  tan=(rings[min(k+1,n-1)][0]-rings[max(k-1,0)][0]).normalized()
  a=Vector(preferred);a=(a-tan*tan.dot(a)).normalized();b=tan.cross(a)
  if flip_ is None:
   bow=mid-chord
   if not finger or bow.length<3:bow=Vector((-1,0,0)) if L=='.R' else Vector((0,0,-1))
   # The trigger finger lies straight, so its lit back faces outward.
   if finger and L=='.R' and tuple(preferred)==(0,0,1):bow=Vector((-1,0,0))
   flip_=1 if b.dot(bow)>=0 else -1
  for i in range(S_):
   th=2*pi*(i+.5)/S_;co=cos(th);si=sin(th)
   if finger:co=np.sign(co)*abs(co)**.86;si=np.sign(si)*abs(si)**.86
   points.append(B @ ((c+a*r*float(co)+b*flip_*t*float(si))*.001));weights.append({name:1})
 if finger and L=='.R' and loops[0][2]<0:
  high=max(p.z for p in points[start:])
  for p in points[start:]:
   f=float(smooth((p.z-high+.048)/.036))
   p.x+=(-.494-p.x)*f*.23;p.z+=f*.012;p.y+=(-.012-p.y)*f*.27
 X_,Y_,W_,H_=(446,953,128,68) if finger else (872,684,144,76)
 def uv(i,k):return ((X_+.5+(W_-1)*(i+.5)/(S_+1))*1.5,Y_+.5+(H_-1)*lengths[k]/lengths[-1])
 for k in range(n-1):
  for i in range(S_):
   a=start+k*S_+i;b=start+k*S_+(i+1)%S_
   smoothFaces.add(len(faces));face([a,b,b+S_,a+S_],[uv(i,k),uv(i+1,k),uv(i+1,k+1),uv(i,k+1)])
 if not finger:face(list(range(start,start+S_)),[uv(S_//4,0)]*S_)
 smoothFaces.add(len(faces));face(list(range(len(points)-S_,len(points))),[uv(S_//4,n-1)]*S_)
