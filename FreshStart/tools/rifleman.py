import bpy,math,os,pathlib,numpy as np
from mathutils import Vector,Quaternion,Matrix
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
soleRing={}
FACE=1.05 # Head width against the original art.
root=pathlib.Path.cwd()
scene=bpy.context.scene
scene.render.fps=30
S=1.8/977
def v(x,h,d=0):return Vector(((x-383)*S,-d*S,(990-h)*S))
def read(path):
 im=bpy.data.images.load(str(root/path))
 w,h=im.size[:]; assert (w,h)==(1536,1024)
 return np.array(im.pixels[:],dtype='f').reshape(h,w,4)[::-1].copy()
# Atlas UV islands come from front/back concept views, carbine in the empty lower margin
atlas=read('art/turnaround.png')
side=read('art/profile.png')
mask=(atlas[:,:,2]>atlas[:,:,0]*.73)&(atlas[:,:,1]>atlas[:,:,0]*.90)
for _ in range(18):
 for axis in [0,1]:
  for d in [-1,1]:
   fill=mask & ~np.roll(mask,d,axis)
   atlas[fill]=np.roll(atlas,d,axis)[fill]
   mask[fill]=False
atlas[mask]=[.31,.28,.16,1]
atlas[546:986,14:211]=side[345:660,330:1510][np.ix_(np.linspace(0,314,197).astype(int),np.linspace(0,1179,440).astype(int))].transpose(1,0,2)
img=bpy.data.images.new('Uniform atlas',width=1536,height=1024)
img.pixels.foreach_set(atlas[::-1].copy().ravel())
img.update();img.scale(1024,1024)
img.filepath_raw=str(root/'models/field.png');img.file_format='PNG'
def mat(name):
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=img
 shader=m.node_tree.nodes.get('Principled BSDF')
 m.node_tree.links.new(n.outputs[0],shader.inputs['Base Color'])
 shader.inputs['Roughness'].default_value=.81
 return m
fabric=mat('Field kit');team=mat('Team')
arm=bpy.data.armatures.new('Rifleman');rig=bpy.data.objects.new('Rifleman',arm)
scene.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
def bone(name,a,b,p=None):
 t=arm.edit_bones.new(name);t.head=v(*a);t.tail=v(*b)
 if p:t.parent=arm.edit_bones[p]
bone('pelvis',(383,512),(383,416))
bone('spine',(383,416),(383,310),'pelvis')
bone('chest',(383,310),(383,181),'spine')
bone('neck',(383,181),(383,138),'chest')
bone('head',(383,138),(383,14),'neck')
for sign,L in [(-1,'.R'),(1,'.L')]:
 def a(x,y,z=0):return (383+sign*x,y,z)
 bone('strap'+L,a(46,79,10),a(46,161,10),'head')
 bone('upper_arm'+L,a(149,220),a(209,343),'chest')
 bone('forearm'+L,a(209,343),a(267,450,5),'upper_arm'+L)
 bone('hand'+L,a(267,450,5),a(277,519,8),'forearm'+L)
 bone('thigh'+L,a(60,473),a(93,655,9),'pelvis')
 bone('shin'+L,a(93,655,9),a(99,886),'thigh'+L)
 bone('foot'+L,a(99,886),a(105,955,92),'shin'+L)
bpy.ops.object.mode_set(mode='OBJECT')
points=[];faces=[];maps=[];weights=[];slots=[]
def face(ids,uv,slot=0):
 faces.append(ids);maps.append([(x/1536,1-y/1024) for x,y in uv]);slots.append(slot)
def skin(h,chain):
 if type(chain)==str:return {chain:1}
 current=chain[0]
 for pivot,span,nxt in chain[1:]:
  if h<pivot-span:break
  if h<pivot+span:
   k=(h-pivot+span)/(span*2)
   return {current:1-k,nxt:k}
  current=nxt
 return {current:1}
# Pixel landmarks top to bottom. Horizontal boundaries taken from turnaround,
# depth measured relative to profile x=186. Winding follows the visible surface.
# Continuous circumferential UV islands. Duplicate the texture border, not
# the geometry, at each wrap. Crossfade projections in surface space.
sheet=atlas.copy()
canvas=np.empty((1024,1024,4),dtype='f');canvas[:]=[.31,.26,.15,1]
parts=[(563,4,390,115),(563,128,452,102),(563,240,255,80),(4,4,550,318),
       (370,685,345,167),(370,862,345,85),(726,685,139,73),(726,685,139,73),(875,685,140,73)]
for x in (4,333):
 parts.extend([(x,333,318,340),(662,333,353,340),(4,685,356,204),(726,770,140,120),(875,770,140,120)])
# Preserve unique belt detail.
parts[6]=(728,904,132,89)
parts[7]=(875,904,134,89)
parts[8]=(726,685,139,73)
def smooth(x):
 t=np.clip(x,0,1);return t*t*(3-2*t)
def bake(rows,flip,back):
 global section
 section+=1
 X,Y,W,H=parts[section]
 if section==14:return lambda j,h:((4.5+317*j)*1.5,333.5+339*(h-178)/279)
 kind=(section-9)%5 if section>=9 else -1
 top,end=rows[0][0],rows[-1][0]
 angle=np.linspace(0,np.pi*2,W)[None,:]
 w=np.sin(angle);u=np.cos(angle)
 hh=np.linspace(top,end,H)[:,None]
 l,r,b,f=[np.interp(hh,[a[0] for a in rows],[a[i] for a in rows]) for i in range(1,5)]
 # Stay a few texels inside the painted silhouette.
 x=(l+r)*.5+(r-l)*.46*u
 if flip:x=766-x
 def sample(source,x,y):
  return source[np.clip(np.rint(y),0,1023).astype(int),np.clip(np.rint(x),0,1535).astype(int)]
 front=sample(sheet,x,hh);rear=sample(sheet,1534-x,hh)
 if kind==4:
  front=sample(sheet,281+u*15 if not flip else 485-u*15,hh)
 if back:front=rear
 if kind in (3,4) or 6<=section<=8:rear=front
 weight=smooth(.5+w*1.23)[:,:,None]
 data=front*weight+rear*(1-weight)
 # Map true profile art across the lateral arcs of the figure.
 profile=None
 if section==0:
  profile=(187+w*49,hh+7)
 elif section==1:
  profile=(191+w*(f-b)*.46,hh+8+smooth((hh-52)/26)*16)
 elif section==2:
  profile=(185+w*26,hh+4)
 elif kind==0:
  profile=(169+w*38,hh+3)
 elif kind==1:
  profile=(166+w*41,np.maximum(hh-6,550))
 elif kind==2:
  profile=(np.interp(hh,[793,877,908,924,944,989],[169,165,174,199,205,205])+w*np.interp(hh,[793,877,908,924,944,989],[29,24,32,58,75,80]),hh-6)
 if profile is not None:
  profileRGB=sample(side,*profile)
  valid=1-smooth((np.min(profileRGB[:,:,:3],axis=2)-.79)/.17)
  blend=1-smooth((np.abs(w)-.04)/(.72 if kind==2 else .63))
  if kind==0:blend=blend*(1-smooth((hh-292)/42))
  if section==0:blend=blend*(1-smooth((hh-110)/28))
  blend=(blend*valid)[:,:,None]
  data=data*(1-blend)+profileRGB*blend
 if section==2:
  # Stop the side-view shirt collar painting a stripe across the nape.
  tone=(.84+.12*np.cos(angle*3)+.17*smooth((hh-125)/26))
  k=smooth((.53-w)/.5)[:,:,None]
  data[:,:,:3]=data[:,:,:3]*(1-k)+np.array([.71,.35,.17])*tone[:,:,None]*k
 if section==9:
  # Continue folded olive cloth underneath the separate plates.
  fabric=sample(sheet,309+u*23,704+25*np.sin(.135*hh+2*u))
  fabric[:,:,:3]*=(.93+.17*np.cos(.135*hh+u*4))[:,:,None]
  data=np.where((hh<298)[:,:,None],fabric,data)
  cuff=sample(sheet,275+u*27,775+(hh-314)*.48)
  cuff[:,:,:3]*=(.94+.2*(hh<304)-.28*(hh>325))[:,:,None]
  data=np.where(((hh>=298)&(hh<334))[:,:,None],cuff,data)
  data=np.where(((hh>=331)&(hh<356))[:,:,None],sample(sheet,177+u*21,363+(hh-345)*.6),data)
 canvas[Y-3:Y+H+3,X-3:X+W+3]=np.pad(data,((3,3),(3,3),(0,0)),mode='edge')
 return lambda j,h:((X+.5+(W-1)*j)*1.5,Y+.5+(H-1)*(h-top)/(end-top))
section=-1
def trace(rows,chain,n=16,flip=False,red=False,backOnly=False,custom=None):
 project=bake(rows,flip,backOnly)
 offset=len(points);coords=[]
 for i,(h,l,r,b,f) in enumerate(rows):
  ring=[]
  for j in range(n):
   angle=2*pi*j/n;u=cos(angle);w=sin(angle)
   x=(l+r+(r-l)*u)*.5
   d=(b+f+(f-b)*w)*.5
   if section in (11,16):
    # Narrow shaft, squared-off welt, flat instep and projecting toe box.
    xc=np.interp(h,[793,877,910,955,989],[286,284,283,280,280])
    radius=np.interp(h,[793,841,877,895,913,925,934,948,961,969,989],[37,28,26,30,27,31,35,38,38,42,42])
    # Flared cuff, pinched ankle, round bulging toe over a proud welt.
    radius=np.interp(h,[793,818,824,861,883,893,903,917,930,938,950,961,965,989],[38,37,31,30,26,31,27,31,34,37,39,38.5,45,45])
    toe=.62 if h>=965 else .86 if h>=925 else .9
    x=xc+radius*np.sign(u)*abs(u)**toe
    if h>=925:d=(b+f)*.5+(f-b)*.5*np.sign(w)*abs(w)**(.68 if h>=965 else .9)
    if 924<=h<=950 and w>.2:d+=np.interp(h,[924,930,938,950],[3,-9,2,5])*w
    # Raised leather counter and toe cap, tapering into the welt.
    if 917<=h<=961 and w<-.4:d-=3*(-w)
    if 938<=h<=961 and w>.4:
     d+=2*w
     x+=2*u
   if custom:d=custom(x,h,d,w)
   if section==1:
    x=383+(x-383)*1.19
    d*=1.08
   if section==0:
    x=383+(x-383)*np.interp(h,[45,78,102,126,138,144],[1.12,1.17,1.17,1.31,1.51,1.35])
    d=d*1.07+max(0,w)*np.interp(h,[70,80,86,112,134,144],[0,4,-1,2,8,7])
   if section==2:
    x=383+(x-383)*1.14
   if section==3:
    x=383+(x-383)*np.interp(h,[155,186,239,305,409],[1,1.19,1.18,1.12,.95])
    d*=1+.16*float(smooth((390-h)/146))
   texX=766-x if flip else x
   if section in (9,14):
    x+=np.interp(h,[178,208,240,281,322,365,445],[-6,-4,1,-11,-13,-10,0])
    bulk=np.interp(h,[178,208,240,263,281,305,322,344,379,427,448],[.86,.81,.86,.97,1.04,1.03,1.04,1.13,1.19,1.08,1])
    x+=u*(r-l)*.5*(bulk-1)
    d*=bulk
    if 240<h<305:d+=4*cos(3*angle+i)
   lift=-float(np.interp(h,[178,208,240,268],[11,12,5,0])) if section in (9,14) else 0
   if section in (9,14) and 288<=h<=344:
    # Cuff cuts across the hanging arm at an angle.
    lift=-u*14-(3 if h==322 else 0)
   if section in (9,14) and w>0:
    # The hem rises over the inside of the elbow, clear of the bent forearm.
    lift+=w*float(np.interp(h,[281,295,299,305,330,333,344],[2,15,18,20,25,25,10]))
    d+=w*float(np.interp(h,[295,299,330,333],[0,3,3,0]))
   if section in (11,16) and h==938 and w>.4:lift=2*w
   if flip:x=766-x
   if section in (11,16) and i==len(rows)-1:soleRing.setdefault(bool(flip),[]).append((x,d))
   points.append(v(x,h-lift+((7-13*w-10*w*w)*float(smooth((h-27)/48)) if section==1 else 0),d));weights.append(skin(h,chain))
   if section in (9,14) and h<276:
    k=float(smooth((h-176)/102))
    weights[-1]={'chest':1-k,chain[0]:k}
   ring.append((x,h+(-w*24*(h-50)/28 if red and 50<h<=79 and w<0 else 0)))
  coords.append(ring)
 def emit(items,front):
  ids=[offset+(i%len(rows))*n+j%n for i,j in items]
  uv=[]
  for i,j in items:
   x,h=coords[i][j%n]
   if backOnly or not front:x=1151-(x-383)
   uv.append((x,h))
  x,y=np.mean(uv,axis=0)
  R,G,B,_=atlas[int(y),int(x)]
  uv=[project(j/n,rows[i][0]) for i,j in items]
  if section==1:
   uv=[((675+4*float(smooth((149-y)/21))+860*(x-383)*S)*1.5,141+(y-128)*.69)
       if y<225 else (595*1.5,178) for (x,h),(_,y) in zip([coords[i][j%n] for i,j in items],uv)]
  if not flip:ids.reverse();uv.reverse()
  if section in (11,16) and min(i for i,j in items)==len(rows)-2:uv=[(1.5*994,270)]*len(ids)
  face(ids,uv,int(red and R>G*1.6 and R>.46))
 for i in range(1,len(rows)):
  for j in range(n):
   emit([(i-1,j),(i,j),(i,j+1),(i-1,j+1)],j<n//2)
 for j in range(1,n-1):
  emit([(0,0),(0,j),(0,j+1)],True)
  if section in (11,16):
   ids=[offset+(len(rows)-1)*n+q for q in (0,j+1,j)]
   if not flip:ids.reverse()
   face(ids,[(1.5*994,270)]*3)
  elif section!=1:emit([(-1,0),(-1,j+1),(-1,j)],False)
# Facial planes around brows, recessed eyes, cheeks, nasal bridge and chin
def sculpt(x,h,d,w):
 if w<0:return d
 t=abs(x-383)
 return d+max(0,1-t/14)*{80:3,90:8,97:13,102:6}.get(h,0)-max(0,1-abs(t-19)/12)*{80:4,85:5}.get(h,0)
smoothFaces=set()
# Rows of the head in art units: height, half width, back depth, then the
# depth of six points from the centre line out to the cheekbone corner.
headRows=[
(38,29,-30,(38,38,37,35,31,22)),(61,39.2,-44,(58,58,57.5,55,49,36)),
(76,40.3,-46,(62,62,62,60,54,40)),(80.5,40,-46,(61,58,54,53,49,40)),
(86,40,-46,(64,57.5,52,51.5,48,41)),(92,40.8,-45,(67.5,60,52.5,52.5,50.2,42.5)),(99,40.4,-43,(72,64.5,55,52.5,49,41)),
(104,39.8,-41,(66,61,55,51,46.5,38.5)),(109,39.2,-38,(62.5,61,57,51,44.5,36)),(115,38.8,-34,(62,61,58,52,44.5,35)),
(121,38.2,-30,(60.5,60.5,57.5,52.5,44.5,35)),(128,37,-13,(66,66,63.5,56,45.5,34)),(137,34,4,(68,68,66,57.5,44,31)),
(145,28.5,15,(63.5,63.5,62,54,40,26)),(148,22,20,(43,42,41,37,31,22))]
# Lift the head out of the collar and lengthen it below the brow, like the art.
HY=lambda h:h-5 if h<=76 else 71+(h-76)*1.13
noseWidth={80.5:4.5,86:4.6,92:5.4,99:8.2,104:8}
start=len(points);halves=[]
for h,W,B,Z in headRows:
 nw=noseWidth.get(h,6);k=W/40.
 half_=[(0,Z[0]),(nw,Z[1]),(nw+4.2,Z[2]),(17.5*max(k,.8),Z[3]),(26.5*k,Z[4]),(34.5*k,Z[5]),(W,Z[5]-17),(W,(Z[5]-17+B)*.5+4),(W*.93,B+16),(W*.62,B+3),(0,B)]
 if h>=128:half_[7]=(W,max(B+7,1));half_[8]=(W*.93,B+4)
 halves.append(half_)
 ring=[(x,d) for x,d in half_]+[(-x,d) for x,d in half_[-2:0:-1]]
 for x,d in ring:
  points.append(v(383-x*FACE,HY(h),d));weights.append({'head':1})
# Front paint is a flat view of the face; the sides share a profile view.
def frontUV(x,h):return ((334.5+173*(x+40)/80)*1.5,453+222*(h-38)/110)
def sideUV(d,h):return ((512.5+136*(d+54)/104)*1.5,453+222*(h-38)/110)
for r in range(len(headRows)-1):
 for q in range(20):
  ids=[start+r*20+q,start+r*20+(q+1)%20,start+(r+1)*20+(q+1)%20,start+(r+1)*20+q]
  uv=[]
  front=q<5 or q>=15
  for rr,qq in ((r,q),(r,q+1),(r+1,q+1),(r+1,q)):
   qq%=20;mirror=qq>10;x,d=halves[rr][20-qq if mirror else qq]
   h=headRows[rr][0]
   uv.append(frontUV((x if mirror else -x),h) if front else sideUV(d,h))
  smoothFaces.add(len(faces));face(ids[::-1],uv[::-1])
face([start+q for q in range(20)],[sideUV(-40,40)]*20)
face([start+(len(headRows)-1)*20+q for q in range(20)][::-1],[frontUV(0,146)]*20)
section=0
# Steel helmet: rounded dome, low flared brim that drops toward the neck.
# Half width, front, back, then height at the front, side and back.
dome=[(20,24,-17,14.5,14.5,15),(35.5,43,-34,22.5,22.5,23.5),(47.5,57,-48,38,38.5,40),(56,66,-55,57,62,68),
(59.5,68.5,-57,63,75,89),(66,76.5,-61,67.3,84,102),(72,84.5,-65.5,71.5,91.5,110),(72.3,84.8,-65.8,74,94,112.3),(66,77,-59,71.5,90,107),(50,58,-49,60,70,78)]
N=16;hs=len(points)
X0,Y0,W0,H0=563,128,452,102
lon=np.linspace(0,1,len(dome))
outer=7
def helm(t,a):
 w,f,b,hf,hm,hb=[np.interp(t,np.arange(len(dome)),[r[i] for r in dome]) for i in range(6)]
 c=np.cos(a);z=np.sin(a)
 # Squared a little toward the front so the brow reads as a plane.
 d=np.where(z>0,f*z,-b*z)
 h=np.where(z>0,hm+(hf-hm)*np.abs(z)**1.6,hm+(hb-hm)*np.abs(z)**1.25)
 return w*c,d,h
for r in range(len(dome)):
 for q in range(N):
  x,d,h=helm(float(r),2*pi*q/N)
  points.append(v(383+float(x),float(h)-5,float(d)));weights.append({'head':1})
# Rebake the helmet island on the new surface from the front, side and rear art.
T,A=np.meshgrid(np.linspace(0,outer,H0),np.linspace(0,2*np.pi,W0),indexing='ij')
hx,hd,hh=helm(T,A)
def pick(src,x,y):
 x=np.clip(x,0,1534.);y=np.clip(y,0,1022.);xi=x.astype(int);yi=y.astype(int);fx=(x-xi)[...,None];fy=(y-yi)[...,None]
 return (src[yi,xi]*(1-fx)+src[yi,xi+1]*fx)*(1-fy)+(src[yi+1,xi]*(1-fx)+src[yi+1,xi+1]*fx)*fy
# The front view looks slightly up under the brim: compress onto its painted dome.
lx,ld,lh=helm(np.full_like(T,float(outer)),A)
frac=np.clip((hh-13)/(lh-13),0,1)
fy=15+frac*(np.interp(np.abs(hx),[0,20,40,55,62],[66.5,67,70,79,86])-15)
fa=pick(atlas,383+hx*.955,fy)
by=np.interp(hh,[13,40,68,89,101,112],[15,38,66,86,97,104])
ba=pick(atlas,1151-hx*.955,by)
px=186+np.where(hd>0,hd*.955,hd*.93);sf=np.clip(np.sin(A),-1,1)
py=22+frac*(np.interp(px,[124,140,160,186,207,230,250,268],[115,108.5,100,90,84.5,79.5,76.5,76])-22)
sa=pick(side,px,py)
white=np.min(sa[...,:3],axis=2)>.72
olive=np.array([.33,.31,.17,1.])
sa=np.where(white[...,None],olive,sa)
k=smooth((np.abs(np.sin(A))-.62)/.22)[...,None]
data=np.where((np.sin(A)>0)[...,None],fa,ba)*k+sa*(1-k)
# One clean faction band over the crown, straight like the art.
band=np.abs(hx)
red=smooth((18.2-band)/1.2)[...,None]
isred=(data[...,0]>data[...,1]*1.9)[...,None]
lum=np.clip(data[...,:3].max(axis=2),.25,1)[...,None]
tone=.80+.13*np.cos((hh-34)/24)+.05*np.sin(hx*.45+hh*.3)
paint=np.concatenate([np.stack([.86*tone,.105*tone,.10*tone],2),np.ones((H0,W0,1))],2)
green=np.concatenate([np.stack([.36*tone,.35*tone,.20*tone],2),np.ones((H0,W0,1))],2)
data=np.where(isred&(red>.5)&((hd>6)&(hh>26))[...,None]&(data[...,:1]>.5),data,np.where(red>.5,paint,np.where(isred,green,data)))
edge=(np.exp(-((band-18.4)/.8)**2))[...,None]
data[...,:3]*=1-.55*edge
# Rolled lip, worn to bare metal along the edge, shadow just above it.
lip=np.interp(T,[0,3,5,6,7],[0,5,7.05,8.05,9])
data[...,:3]*=(1-.22*np.exp(-((lip-7.05)/.35)**2))[...,None]
w=np.exp(-((lip-8.2)/.33)**2)[...,None]*.6
data[...,:3]=data[...,:3]*(1-w)+np.array([.60,.55,.36])*w*(np.where(red>.5,1,1))+0
canvas[Y0-3:Y0+H0+3,X0-3:X0+W0+3]=np.pad(data,((3,3),(3,3),(0,0)),mode='edge')
# The dark lining uses its own swatch, so the brim never repeats the paint.
for r in range(len(dome)-1):
 for q in range(N):
  ids=[hs+r*N+q,hs+(r+1)*N+q,hs+(r+1)*N+(q+1)%N,hs+r*N+(q+1)%N]
  if r<outer:
   uv=[((X0+.5+(W0-1)*(q+b)/N)*1.5,Y0+.5+(H0-1)*(r+a)/outer) for a,b in ((0,0),(1,0),(1,1),(0,1))]
  else:uv=[(1017*1.5,270)]*4
  mid=abs(((q+.5)/N*2*pi)%pi-pi/2)<.45
  face(ids[::-1],uv[::-1],int(r<outer and mid))
face([hs+q for q in range(N)],[((X0+.5+(W0-1)*q/N)*1.5,Y0+.5) for q in range(N)],1)
section=1
trace([(111,351,415,-36,30),(151,346,420,-38,32),(187,338,428,-43,41)],['head',(139,12,'neck'),(169,14,'chest')])
body=['chest',(302,49,'spine'),(419,38,'pelvis')]
trace([(155,341,425,-50,36),(174,298,468,-59,54),(196,266,500,-64,71),(234,261,505,-62,79),(273,267,499,-61,78),(310,282,484,-59,74),(332,279,487,-60,80),(387,281,485,-59,82),(408,290,476,-58,70),(451,276,490,-62,75),(480,271,495,-64,75),(509,327,439,-43,39)],body,16,red=True)
trace([(173,301,465,-121,-57),(221,286,480,-133,-47),(332,290,476,-130,-53),(361,311,455,-109,-59)],'chest',12,backOnly=True)
# Canvas roll is a separate chest attachment.
section+=1
for l,r in [(284,323),(328,373),(426,481)]:
 trace([(322,l+6,r-6,43,83),(333,l,r,48,102),(385,l,r,49,99),(396,l+5,r-5,57,89)],'spine',8)
for flip,L in [(False,'.R'),(True,'.L')]:
 armchain=['upper_arm'+L,(341,29,'forearm'+L),(449,17,'hand'+L)]
 trace([(178,274,298,-21,20),(188,244,298,-41,45),(208,227,295,-55,58),(240,207,284,-62,60),(263,208,278,-53,53),(281,192,272,-50,46),(295,189,258,-44,44),(299,175,269,-54,55),(305,172,267,-57,55),(322,162,252,-55,52),(330,163,241,-51,48),(333,171,229,-39,39),(344,166,225,-40,43),(361,144,213,-41,46),(391,131,203,-36,45),(423,114,163,-22,33),(448,100,138,-17,27),(457,98,132,-12,21)],armchain,10,flip,True)
 leg=['thigh'+L,(651,36,'shin'+L),(888,27,'foot'+L)]
 trace([(450,288,381,-50,51),(485,269,384,-61,63),(514,271,381,-57,62),(551,261,373,-54,57),(604,249,365,-48,59),(634,257,359,-41,59),(658,259,354,-37,56),(683,255,345,-42,48),(717,233,348,-58,50),(740,236,350,-55,49),(766,243,337,-42,46),(790,231,341,-51,49),(806,244,328,-39,37)],leg,12,flip)
 trace([(793,252,322,-37,32),(818,252,320,-43,39),(824,252,320,-38,32),(861,253,314,-39,35),(883,248,316,-33,30),(893,248,316,-41,41),(903,250,316,-33,32),(915,245,317,-38,45),(917,245,317,-40,47),(924,243,317,-41,58),(930,240,317,-42,89),(935,238,317,-43,98),(938,236,317,-43,102),(950,234,318,-44,106),(961,233,319,-45,107),(965,228,323,-48,110),(972,228,323,-48,110),(980,228,323,-48,110)],leg,12,flip)
 trace([(402,265,305,-38,32),(419,256,306,-42,55),(486,243,293,-39,52),(498,256,287,-30,39)],'pelvis',8,flip)
 trace([(519,269,310,-15,28),(554,252,306,-27,45),(609,242,295,-31,43),(631,251,294,-21,35)],'thigh'+L,8,flip)
# Paint compact islands in the free strip next to the neck.
# Concha, cartilage edge, leather and brass keeper use different swatches.
for col,rgb in enumerate([(.52,.245,.12),(.97,.60,.33),(.75,.365,.19),(.235,.143,.075),(.47,.303,.16),(.77,.55,.265),(.145,.11,.065)]):
 canvas[248:292,828+col*26:851+col*26]=[*rgb,1]
canvas[248:292,1012:1022]=[.20,.185,.11,1]
def detail(ids,c):
 face(ids,[(1.5*(838+26*c),270)]*len(ids))
for sign,L in [(-1,'.R'),(1,'.L')]:
 # A flat ear that leans back from the cheek and lifts only at its rear rim.
 first=len(points)
 rim=[(-9,90),(-14,86.5),(-20.5,87.5),(-23.5,93),(-22,101),(-17,109),(-12,114),(-8.5,109),(-8,99)]
 c=(-14.5,99)
 for k,out in [(1.0,-2.5),(1.0,1),(.80,1.2),(.42,.5)]:
  for d,h in rim:
   back=float(np.clip((-7-d)/16,0,1))
   lift=out+(4.4*back if out>=1 else 1.2*back+1.0 if k<.5 else 0)
   points.append(v(383+sign*(40.3*FACE+lift),HY(c[1]+(h-c[1])*k),c[0]+(d-c[0])*k));weights.append({'head':1})
 n_=len(rim)
 for row in range(3):
  for j in range(n_):
   a=first+row*n_+j;b=first+row*n_+(j+1)%n_
   ids=[a,b,b+n_,a+n_];pts=[(row,j),(row,(j+1)%n_),(row+1,(j+1)%n_),(row+1,j)]
   face(ids,[sideUV(c[0]+(rim[q][0]-c[0])*[1,1,.8,.42][m],c[1]+(rim[q][1]-c[1])*[1,1,.8,.42][m]) for m,q in pts])
 face(list(range(first+3*n_,first+4*n_)),[sideUV(c[0]+(d-c[0])*.42,c[1]+(h-c[1])*.42) for d,h in rim])
 # Flat leather strap that hangs close to the cheek, with a stitched loop and tab.
 first=len(points)
 prof=[(80,5,1.6),(101,5,1.6),(101.5,6.4,2.6),(106,6.4,2.6),(106.5,5,1.6),(128,5,1.6),(128.5,6,2.4),(132,6,2.4),(132.5,4.8,1.6),(158,4.8,1.6),(164,3,1.4)]
 for h,w,t in prof:
  for dx,d in [(-t,-w),(t,-w),(t,w),(-t,w)]:
   points.append(v(383+sign*(46+dx+np.interp(h,[80,101,128,164],[1.5,0,-.4,1.2])),h-5,10+d+.05*(h-85)))
   weights.append({'strap'+L:1})
 for row in range(len(prof)-1):
  for j in range(4):
   a=first+row*4+j;b=first+row*4+(j+1)%4
   metal=row in (1,2,3,5,6,7)
   detail([a,b,b+4,a+4],5 if metal else 4 if j in (1,3) else 3)
 detail(list(range(first,first+4)),3)
 detail(list(range(len(points)-4,len(points))),3)
# The outer cloth panel starts under the shoulder flap. Keep the same
# bend and arm weight on both edges so the overlap holds during recoil.
def plate(sign,L):
 for leaf,rows in enumerate([[(83,165,60),(114,168,66),(143,178,67)],[(132,183,64),(161,205,65),(173,238,54)]]):
  start=len(points)
  for under in [0,1]:
   for j,(x,h,depth) in enumerate(rows):
    for k in range(7):
     q=(k-3)/3
     drop=q*q*([38,35,32] if not leaf else [32,29,26])[j]
     a=x-([2,4,8] if not leaf else [8,14,19])[j]*q*q
     points.append(v(383+sign*(a-under*4),h+drop+under*5,depth*q*(1-under*.055)))
     bend=178 if leaf and j==0 else h
     f=float(smooth((bend+drop*.39-175)/99))
     weights.append({'chest':1-f,'upper_arm'+L:f})
  for layer in [0,1]:
   for j in range(2):
    for k in range(6):
     i=start+21*layer+7*j+k
     ids=[i,i+1,i+8,i+7]
     if layer:detail(ids,6)
     else:
      face(ids,[((339+dk*49)*1.5,337+dj*52) for dj,dk in [(j,k),(j,k+1),(j+1,k+1),(j+1,k)]],1)
  rim=[0,1,2,3,4,5,6,13,20,19,18,17,16,15,14,7]
  for a,b in zip(rim,rim[1:]+rim[:1]):
   detail([start+a,start+b,start+b+21,start+a+21],6)

def tread(flip,L):
 # Each lug is a slice of the boot's own bottom outline, so the edges line up.
 def cut(ring,z,keep):
  out=[]
  for p,q in zip(ring,ring[1:]+ring[:1]):
   a,b=(p[1]-z)*keep,(q[1]-z)*keep
   if a>=0:out.append(p)
   if a*b<0:t=a/(a-b);out.append((p[0]+(q[0]-p[0])*t,z))
  return out
 for lo,hi in [(-60,-34),(-28.5,-18.4),(-13,0),(14,26),(31.1,44),(49.5,62),(67.5,80.2),(86,120)]:
  ring=[]
  for p in cut(cut(soleRing[flip],lo,1),hi,-1):
   if not ring or abs(p[0]-ring[-1][0])+abs(p[1]-ring[-1][1])>.05:ring.append(p)
  if abs(ring[0][0]-ring[-1][0])+abs(ring[0][1]-ring[-1][1])<.05:ring.pop()
  if sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(ring,ring[1:]+ring[:1]))<0:ring.reverse()
  start=len(points);k=len(ring)
  for h in (980,989):
   for x,z in ring:points.append(v(x,h,z));weights.append({'foot'+L:1})
  for j in range(k):detail([start+j,start+(j+1)%k,start+(j+1)%k+k,start+j+k],6)
  detail(list(range(start+k,start+2*k)),6)

for sign,L in [(-1,'.R'),(1,'.L')]:
 plate(sign,L)
 tread(sign>0,L)
# Wrapped plate paint, highlights, chipped lips, fastener heads.
y,x=np.mgrid[0:116,0:390]
q=(x-187)/180
shade=.97-.27*q*q-.14*y/116+.035*np.sin(.08*x+.12*y)
shade-=.18*(y>102)+.17*(abs(q)>.966)
shade+=.21*(abs(y-11)<2)+.14*(abs(abs(q)-.93)<.009)
shade-=.16*(abs(abs(q)-.33)<.008)
shade+=.12*(abs(abs(q)-.35)<.006)
shade+=.025*np.cos(x*.057-y*.094)+.012*np.sin(x*.31+y*.19)
for i in (-1,1):
 r=np.hypot(x-187-i*150,y-96)
 shade-=.35*(r<6)
 shade+=.49*(np.hypot(x-186-i*150,y-93)<3)
canvas[333:449,333:651,:3]=shade[:,np.linspace(0,389,318).astype(int),None]*[.935,.22,.16]
# Roll around a horizontal axis with compressed straps and spiral ends.
start=len(points)
roll=[(-100,30),(-96,35),(-68,36),(-61,33),(-46,33),(-42,36),(42,36),(46,33),(61,33),(68,36),(96,35),(100,30)]
for i,(x,r) in enumerate(roll):
 for j in range(12):
  a=j*pi/6
  points.append(v(383+x,174-r*cos(a),-101-r*sin(a)))
  weights.append({'chest':1})
  if i:
   p=start+12*i+j;q=start+12*i+(j+1)%12
   face([p-12,p,q,q-12],[((542+1.69*dx)*1.5,904-41*cos(k*pi/6)) for dx,k in [(roll[i-1][0],j),(x,j),(x,j+1),(roll[i-1][0],j+1)]])
for i in [0,len(roll)-1]:
 face([start+i*12+j for j in range(12)],[((405+29*sin(j*pi/6))*1.5,987-29*cos(j*pi/6)) for j in range(12)])
# Carbine island below the boots.
canvas[901:1017,4:360]=side[np.ix_(np.linspace(345,659,116).astype(int),np.linspace(330,1509,356).astype(int))]
for i,rgb in enumerate([(.843,.468,.253),(.782,.39,.20)]):
 canvas[300:321,829+37*i:855+37*i]=[*rgb,1]
# Spiral and canvas swatches for the roll.
canvas[862:947,370:715]=sheet[np.ix_(np.linspace(143,201,85).astype(int),np.linspace(1055,1247,345).astype(int))]
canvas[951:1023,370:442]=side[143:215,69:141]
# Palm and finger planes drawn from the turnaround knuckles.
for x in [829,866]:
 canvas[298:325,x:x+28]=sheet[461:488,92:120]
canvas[298:325,866:894,:3]*=.87
exec(open(root/'tools/face_paint.py').read())
exec(open(root/'tools/arm_paint.py').read())
# Preserve value separation under the game's warm lighting.
canvas[:,:,:3]=np.clip((canvas[:,:,:3]-.38)*1.09+.38,0,1)
img.pixels.foreach_set(canvas[::-1].copy().ravel())
img.update();img.save();img.pack()
def make(name,skinned):
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(points,[],faces);mesh.update()
 ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob)
 mesh.materials.append(fabric)
 if skinned:mesh.materials.append(team)
 uv=mesh.uv_layers.new()
 for p,tex,slot in zip(mesh.polygons,maps,slots):
  p.material_index=slot
  if skinned and p.index in smoothFaces:p.use_smooth=True
  for j,xy in zip(p.loop_indices,tex):uv.data[j].uv=xy
 if skinned:
  for b in arm.bones:ob.vertex_groups.new(name=b.name)
  for i,ws in enumerate(weights):
   for b,val in ws.items():ob.vertex_groups[b].add([i],val,'REPLACE')
  mod=ob.modifiers.new('Skin','ARMATURE');mod.object=rig;ob.parent=rig
 print(name,len(mesh.vertices),sum(len(p.vertices)-2 for p in mesh.polygons))
 return ob
bodyData=points,faces,maps,weights,slots
points=[];faces=[];maps=[];slots=[]
def gunshape(rows,thick):
 start=len(points)
 for x,y1,y2 in rows:
  for j in range(8):
   a=pi/4*j
   h=(y1+y2+(y2-y1)*cos(a))/2
   points.append((thick*sin(a),-(x-633)*.00076,(506-h)*.00076))
 def patch(ids):
  coords=[]
  for j in ids:
   _,y,z=points[j]
   coords.append(((4.5+(633-y/.00076-330)*355/1179)*1.5,901.5+(506-z/.00076-345)*115/314))
  face(ids,coords)
 for i in range(len(rows)-1):
  for j in range(8):
   a=start+i*8
   patch([a+j,a+(j+1)%8,a+8+(j+1)%8,a+8+j])
 patch(list(range(start,start+8))[::-1]);patch(list(range(len(points)-8,len(points))))
gunshape([(342,462,617),(363,455,625),(567,446,548),(627,455,554),(692,421,501),(738,405,489),(975,423,489),(1238,423,468),(1252,427,460)],.024)
gunshape([(709,402,422),(925,397,421),(960,389,415),(1240,389,414)],.019)
gunshape([(831,493,575),(911,493,566)],.016)
gunshape([(1249,407,451),(1290,408,451),(1298,414,437),(1498,414,437)],.014)
gunshape([(1452,396,423),(1472,389,425)],.006)
gun=make('Carbine',False)
bpy.context.view_layer.objects.active=gun;gun.select_set(True)
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
gun.select_set(False)
# Aim the two arm chains at the grips in rig space
def aim(name,target):
 p=rig.pose.bones[name]
 m=p.matrix.copy()
 p.matrix=Matrix.Translation(p.head) @ (p.tail-p.head).rotation_difference(target-p.head).to_matrix().to_4x4() @ m.to_quaternion().to_matrix().to_4x4()
 bpy.context.view_layer.update()
def hold():
 base=Matrix.Translation((-.114,-.212,1.297)) @ Matrix.Rotation(.59,4,'Z') @ Matrix.Rotation(.238,4,'X')
 for L,wrist,fingers in [('.R',(-.056,.048,-.05),(-.04,-.026,-.005)),('.L',(.064,-.218,-.032),(-.008,-.273,.005))]:
  palm=base @ Vector(fingers)
  upper=rig.pose.bones['upper_arm'+L];lower=rig.pose.bones['forearm'+L]
  start=upper.head.copy();target=base @ Vector(wrist)
  line=target-start;dist=min(line.length,upper.length+lower.length-.001);unit=line.normalized()
  bend=Vector((-.53 if L=='.R' else -.1,0,-1));bend=(bend-bend.dot(unit)*unit).normalized()
  along=(upper.length**2-lower.length**2+dist**2)/(2*dist)
  aim(upper.name,start+unit*along+bend*math.sqrt(max(0,upper.length**2-along**2)))
  aim(lower.name,target)
  aim('hand'+L,palm)
hold()
ready={b.name:b.rotation_quaternion.copy() for b in rig.pose.bones}
gun.parent=rig;gun.parent_type='BONE';gun.parent_bone='hand.R'
gun.matrix_world=Matrix.Translation((-.114,-.212,1.297)) @ Matrix.Rotation(.59,4,'Z') @ Matrix.Rotation(.238,4,'X')
bpy.context.view_layer.update()
# Retain each palm's orientation relative to the stock as the sights come up.
low=gun.matrix_world.copy()
# Shape the palms in carbine space, then bind back into each hand's rest space.
points,faces,maps,weights,slots=bodyData
exec(open(root/'tools/hand_shape.py').read())
# Right hand wraps the narrow wooden wrist of the stock.
handMesh('.R',[(-56,55,-57,33,33),(-51,32,-34,40,34),(-43,6,-12,44,29),(-37,-28,-2,37,23)],8,(0,0,1))
for i in range(3):
 y=-31+23*i
 handMesh('.R',[(-44,y,-17-i*6,14,17),(-29,y-2,-36-i*5,14,15),(1,y-3,-36-i*6,14,14),(20,y,-14-i*4,11,12)],5)
handMesh('.R',[(-44,-20,9,14,15),(-35,-49,9,13,14),(-32,-77,15,12,12),(-26,-103,20,9,10)],5,(0,0,1))
handMesh('.R',[(-43,28,6,20,17),(-29,24,39,17,18),(0,13,49,15,15),(23,-6,31,12,13)],5)
# Support palm beneath the fore-end, fingers curled up the opposite cheek.
handMesh('.L',[(75,-209,-39,33,35),(53,-231,-21,43,32),(24,-257,-9,53,29),(-6,-271,-4,48,23)],8)
for i in range(4):
 y=-309+23*i
 handMesh('.L',[(12,y,-4,14,15),(-17,y,-1,14,15),(-30,y+1,16,13,14),(-32,y+2,34-i,12,13),(-26,y+5,51-i*3,10,11)],5)
handMesh('.L',[(47,-234,1,18,19),(37,-252,29,17,16),(31,-283,45,15,14),(26,-318,50,10,12)],5,(0,0,1))
assert len(weights)==len(points) and all(abs(sum(w.values())-1)<1e-5 for w in weights)
soldier=make('Infantry',True)
bpy.context.view_layer.objects.active=soldier;soldier.select_set(True)
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
soldier.select_set(False)
raised=Matrix.Translation((-.113,-.247,1.483)) @ Matrix.Rotation(.59,4,'Z')
change=raised @ low.inverted()
wrists={s:change @ rig.pose.bones['hand'+s].matrix for s in ['.L','.R']}
for L,m in wrists.items():
 upper=rig.pose.bones['upper_arm'+L];lower=rig.pose.bones['forearm'+L]
 start=upper.head.copy();target=m.translation
 line=target-start;dist=min(line.length,upper.length+lower.length-.001);unit=line.normalized()
 bend=Vector((-.52 if L=='.R' else .26,0,-1));bend=(bend-bend.dot(unit)*unit).normalized()
 along=(upper.length**2-lower.length**2+dist**2)/(2*dist)
 aim(upper.name,start+unit*along+bend*math.sqrt(max(0,upper.length**2-along**2)))
 aim(lower.name,target)
 hand=rig.pose.bones['hand'+L]
 m.translation=hand.head;hand.matrix=m
 bpy.context.view_layer.update()
head=rig.pose.bones['head']
head.matrix=Matrix.Translation(head.head) @ Matrix.Rotation(.43,4,'Z') @ Matrix.Rotation(.23,4,'X') @ head.matrix.to_quaternion().to_matrix().to_4x4()
bpy.context.view_layer.update()
sights={b.name:b.rotation_quaternion.copy() for b in rig.pose.bones}

# Pose in model space. Blender faces -Y. During ground contact the foot
# travels toward +Y at the same speed as the character advances.
def rotate_joint(name,axis,angle):
 p=rig.pose.bones[name]
 local=p.bone.matrix_local.to_quaternion().inverted() @ Vector(axis)
 p.rotation_quaternion=Quaternion(local,angle)

# A distance-driven running cycle. Poses give thigh, lower leg and boot
# pitch in model space. The knee folds after push-off, then the shin
# swings forward after the thigh has reached its highest point.
run_keys=[
 (-.66,-.22,-.09),(-.66,.09,0),(-.55,.305,0),
 (-.36,.477,.025),(-.12,.634,.18),(.098,.789,.41),
 (.16,1.04,.67),(.01,1.19,.84),(-.31,1.15,.89),
 (-.67,.954,.76),(-.929,.68,.51),(-1.036,.346,.24),
 (-.988,-.034,.01),(-.846,-.301,-.14),(-.713,-.35,-.17)]
def stride(frame):
 t=(frame-32)/30
 pelvis=rig.pose.bones['pelvis']
 phase=2*pi*t
 pelvis.location=pelvis.bone.matrix_local.to_quaternion().inverted() @ Vector(
  (-.021*sin(phase+.69),0,-.052-.011*math.cos(2*phase-1.34)))
 rotate_joint('pelvis',(0,0,1),-.051*math.cos(phase))
 rotate_joint('spine',(0,0,1),.092*math.cos(phase-.28))
 rotate_joint('head',(0,0,1),-.038*math.cos(phase-.5))
 for suffix,offset in [('.R',0),('.L',.5)]:
  k=((t+offset)%1)*len(run_keys)
  i=int(k);u=k-i
  a,b,c,d=[run_keys[(i+j)%len(run_keys)] for j in [-1,0,1,2]]
  hip,calf,boot=[B+.5*u*((C-A)+u*((2*A-5*B+4*C-D)+u*(3*(B-C)+D-A))) for A,B,C,D in zip(a,b,c,d)]
  leg_pose(suffix,hip+.049,calf-hip-.088,-.085,boot-calf+.039,.034)
# Impact, stagger, buckle, back impact, settle. Hip and knee rotations
# are relative to the pelvis. The backpack supports the upper back.
fall=[
 (77,0,0,0,0,0,0,0),
 (80,.035,-.03,-.13,-.16,.17,-.11,.28),
 (85,.16,-.19,-.28,.08,.34,-.66,1.43),
 (91,.32,-.49,-.53,.18,.28,-1.07,1.94),
 (96,.46,-.65,-.99,.1,.15,-.82,1.45),
 (101,.55,-.695,-1.54,.03,.12,-.14,.45),
 (105,.58,-.68,-1.43,.05,.22,-.12,.32),
 (111,.61,-.704,-1.53,.02,.09,.025,.18),
 (119,.61,-.704,-1.53,.02,.09,.025,.18)]

# Two side impacts. Frame, lateral travel, roll, spine curl, upper leg
# flexion, knee flexion and shoulder release. The far leg trails the hip.
side_keys={
 120:[(0,0,0,0,0,0,0),(4,.04,.22,-.18,.18,.4,.12),
      (10,.21,.44,.41,.82,1.46,.44),(16,.41,1.03,.55,1.04,1.78,.8),
      (21,.54,1.59,.38,.78,1.33,1),(24,.58,1.45,.32,.73,1.23,1),
      (30,.61,1.54,.37,.72,1.29,1),(34,.61,1.54,.37,.72,1.29,1)],
 155:[(0,0,0,0,0,0,0),(3,.03,.13,.36,.24,.33,.2),
      (8,.14,.57,.13,.42,.68,.43),(14,.38,.97,-.14,.26,.49,.78),
      (18,.57,1.56,.14,.19,.33,1),(21,.62,1.46,.19,.14,.21,1),
      (28,.68,1.55,.08,.07,.18,1),(34,.68,1.55,.08,.07,.18,1)]}
side_frames={base+row[0]:(1 if base==120 else -1,*row[1:]) for base,keys in side_keys.items() for row in keys}
# Independent off-leg keys (hip pitch, knee flexion, lateral opening,
# ankle pitch). The load-bearing leg follows the pelvis keys above.
# Extra keys after contact let the free foot swing through and settle.
free_leg={
 77:[(0,0,0,0),( .26,.15,.04,-.22),(-.27,1.06,.18,-.38),
     (-1.34,1.72,.36,.12),(-1.28,1.94,.49,.14),(-.83,1.58,.46,-.16),
     (-.56,1.34,.52,-.28),(-.59,1.19,.57,-.19),(-.59,1.19,.57,-.19)],
 120:[(0,0,0,0),(.19,.12,.06,-.1),(.29,.42,.15,-.19),
      (-.16,.84,.21,.13),(-.68,1.05,.07,.24),(-.41,.49,-.14,.38),
      (.13,.32,-.28,.31),(.13,.32,-.28,.31)],
 155:[(0,0,0,0),(-.42,.49,.06,-.18),(-.99,1.24,.16,-.24),
      (-1.31,1.85,.19,.04),(-1.47,1.59,.04,.12),(-1.18,1.27,-.2,.06),
      (-1.29,1.13,-.32,.16),(-1.29,1.13,-.32,.16)]}
free_keys={row[0]:key for row,key in zip(fall,free_leg[77])}
for start,rows in side_keys.items():
 for row,key in zip(rows,free_leg[start]):free_keys[start+row[0]]=key

def leg_pose(suffix,pitch,knee,spread,ankle,toe):
 # Rotate in rest space so changing the rig's bone roll keeps the same pose.
 sign=1 if suffix=='.L' else -1
 def orient(name,q):
  joint=rig.pose.bones[name+suffix]
  basis=joint.bone.matrix_local.to_quaternion()
  joint.rotation_quaternion=basis.inverted() @ q @ basis
 orient('thigh',Quaternion((0,1,0),-sign*spread) @ Quaternion((1,0,0),pitch))
 rotate_joint('shin'+suffix,(1,0,0),knee)
 orient('foot',Quaternion((0,0,1),sign*toe) @ Quaternion((1,0,0),ankle))

scene.frame_start=1;scene.frame_end=317
# Reach belt, raise to ready (279), wind up, release (294), follow through,
# recover the carbine. Elbow and wrist directions are independent.
throw={
255:(0,0,0,0),
261:(.42,-.09,.04,.04),
267:(1,-.22,.12,.14),
273:(1,-.31,.05,.02),
279:(1,-.37,-.04,-.06),
285:(1,-.64,-.13,-.11),
290:(1,-.38,-.18,-.09),
294:(1,.17,.11,.02),
298:(1,.46,.29,.08),
305:(.85,.23,.16,.07),
312:(.33,.05,.03,0),
317:(0,0,0,0)}
# Pitch and lateral swing of upper arm, then elbow bend.
arm_arc={261:(-.66,.22,-.69),267:(-.12,.04,-.48),273:(-.88,.35,-1.24),
 279:(-1.28,.38,-1.54),285:(-.68,1.02,-1.94),290:(-1.42,.83,-1.7),
 294:(-1.96,.36,-.36),298:(-1.26,-.32,-.21),305:(-.67,-.07,-.42),312:(-.8,.13,-1.04)}
def arm_pose(frame):
 f,turn,bow,nod=throw[frame]
 if not f:return
 rotate_joint('spine',(0,0,1),turn)
 rotate_joint('chest',(1,0,0),bow)
 rotate_joint('head',(0,0,1),-turn*.85)
 rotate_joint('neck',(1,0,0),nod)
 def rotate(name,q,weight,relative=False):
  joint=rig.pose.bones[name];basis=joint.bone.matrix_local.to_quaternion()
  goal=basis.inverted() @ q @ basis
  if relative:goal=goal @ ready[name]
  joint.rotation_quaternion=ready[name].slerp(goal,weight)
 pitch,side,elbow=arm_arc[frame]
 rotate('upper_arm.R',Quaternion((1,0,0),pitch) @ Quaternion((0,1,0),side-.45),min(1,1.25*f))
 rotate('forearm.R',Quaternion((1,0,0),elbow),min(1,1.25*f))
 rotate('hand.R',Quaternion((1,0,0),-.16 if frame<=294 else .25),f)
 rotate('upper_arm.L',Quaternion((1,0,0),.55) @ Quaternion((0,1,0),-.29),f,True)
 rotate('hand.L',Quaternion((1,0,0),.44),f,True)
 rotate_joint('thigh.R',(1,0,0),-.22*f)
 rotate_joint('shin.R',(1,0,0),.31*f)
 rotate_joint('foot.R',(1,0,0),-.09*f)
 rotate_joint('thigh.L',(1,0,0),-.06*f)
 rotate_joint('shin.L',(1,0,0),.24*f)
 rotate_joint('foot.L',(1,0,0),-.18*f)

# Sit, fold the knees, then gently nod off.
nap={190:(0,0,0,0),201:(.44,.79,.04,.04),215:(1.04,1.74,.16,.14),
     227:(1.58,1.64,.03,.16),238:(1.83,1.18,.08,.24),249:(1.83,1.18,.21,.48),254:(1.83,1.18,.21,.48)}
for frame in [1,8,16,23,31,*range(32,63),63,67,69,71,74,76]+[row[0] for row in fall]+list(side_frames)+list(nap)+list(throw):
 run=32<=frame<=62
 phase=2*pi*(frame-(32 if run else 1))/30
 recoil={69:1,71:.35}.get(frame,0)
 k={67:1,69:1,71:1,74:.6}.get(frame,0)
 for b in rig.pose.bones:b.rotation_quaternion=ready[b.name].slerp(sights[b.name],k)
 for L,sign in [('.R',1),('.L',-1)]:
  # The local axis corresponds to a single front-to-back hinge in rest space.
  strap=rig.pose.bones['strap'+L]
  axis=strap.bone.matrix_local.to_quaternion().inverted() @ Vector((0,1,0))
  swing=math.radians(7)*sin(phase-.34+sign*.14) if run else 0
  strap.rotation_quaternion=Quaternion(axis,swing)
 p=rig.pose.bones['chest'];p.rotation_quaternion=Quaternion((1,0,0),(.085 if run else .018*sin(phase))-.052*recoil)
 p=rig.pose.bones['pelvis'];p.location=Vector((0,0,0))
 if run:stride(frame)
 elif frame in throw:arm_pose(frame)
 elif frame in nap:
  hip,knee,bow,nod=nap[frame]
  p.location=p.bone.matrix_local.to_quaternion().inverted() @ Vector((0,.2*hip,0))
  for suffix,d in [('.R',-1),('.L',1)]:
   leg_pose(suffix,-hip+d*.065*hip,knee-d*.13*hip,.17*hip,-.12*hip,.23*hip)
  rotate_joint('spine',(1,0,0),bow)
  rotate_joint('head',(1,0,0),nod)
  rotate_joint('neck',(0,1,0),nod*.39)
 elif frame in side_frames:
  sign,travel,roll,curl,bend,knee,f=side_frames[frame]
  p.location=p.bone.matrix_local.to_quaternion().inverted() @ Vector((sign*travel,-curl*.27,-.65*f))
  rotate_joint('pelvis',(0,1,0),sign*roll)
  rotate_joint('spine',(1,0,0),curl*.6)
  rotate_joint('chest',(1,0,0),curl*.4)
  rotate_joint('neck',(0,1,0),sign*.21*f)
  rotate_joint('head',(0,0,1),-sign*.48*f)
  for suffix,d in [('.R',-1),('.L',1)]:
   top=d!=sign
   if top:leg_pose(suffix,*free_keys[frame],.39*f)
   else:leg_pose(suffix,-bend,knee,-.11*f,.29*f,.14*f)
   # Reach the lower arm ahead of the body, let the upper arm go slack.
   for part,angle in [('upper_arm',-.45 if top else -1.43),('forearm',-.78 if top else -.19)]:
    name=part+suffix
    rotate_joint(name,(1,0,0),angle)
    joint=rig.pose.bones[name]
    if part=='upper_arm':
     local=joint.bone.matrix_local.to_quaternion().inverted() @ Vector((0,1,0))
     joint.rotation_quaternion=joint.rotation_quaternion @ Quaternion(local,d*(.81 if top else .67))
    joint.rotation_quaternion=ready[name].slerp(joint.rotation_quaternion,f)
 elif frame>=77:
  _,back,dz,lean,curl,nod,hip,knee=next(row for row in fall if row[0]==frame)
  p.location=p.bone.matrix_local.to_quaternion().inverted() @ Vector((0,back,dz))
  rotate_joint('pelvis',(1,0,0),lean)
  rotate_joint('chest',(1,0,0),curl)
  rotate_joint('head',(1,0,0),nod)
  f=min(1,(frame-77)/22)
  for side,sgn in [('.R',1),('.L',-1)]:
   if side=='.L':leg_pose(side,*free_keys[frame],.63*f)
   else:leg_pose(side,hip,knee,.26*f,.14*f,.34*f)
   hand=rig.pose.bones['upper_arm'+side]
   hand.rotation_quaternion=ready[hand.name].slerp(Quaternion(),.76*f)
   fore=rig.pose.bones['forearm'+side]
   fore.rotation_quaternion=ready[fore.name].slerp(Quaternion(),.62*f)
 else:
  # Relax the knees while keeping boot soles level and feet staggered.
  p.location.y=-.042+.003*sin(phase)
  a=182*S;b=231*S;drop=a+b+p.location.y
  for suffix,stagger in [('.L',-.118),('.R',.093)]:
   knee=math.acos((stagger*stagger+drop*drop-a*a-b*b)/(2*a*b))
   hip=math.atan2(stagger,drop)-math.atan2(b*sin(knee),a+b*cos(knee))
   leg_pose(suffix,hip+.049,knee-.088,.025,-hip-knee+.039,.09)
 p.keyframe_insert('location',frame=frame)
 for p in rig.pose.bones:p.keyframe_insert('rotation_quaternion',frame=frame)
rig.animation_data.action.name='Field'
# Bake floor contact from the posed mesh, including boot soles and backpack.
grounded={}
for frame in range(77,318):
 scene.frame_set(frame)
 p=rig.pose.bones['pelvis']
 evaluated=soldier.evaluated_get(bpy.context.evaluated_depsgraph_get())
 floor=min(v.co.z for v in evaluated.data.vertices)
 grounded[frame]=p.location.copy()+p.bone.matrix_local.to_quaternion().inverted() @ Vector((0,0,-floor))
for frame,loc in grounded.items():
 p.location=loc
 p.keyframe_insert('location',frame=frame)
scene.frame_set(1)
rig.rotation_euler.z=0
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=str(root/'models/rifleman.glb'),export_format='GLB',export_yup=True,export_animation_mode='ACTIVE_ACTIONS',export_force_sampling=True)
rig.rotation_euler.z=pi
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
scene.render.engine='BLENDER_EEVEE'
scene.render.resolution_x=540;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='Standard'
world=bpy.data.worlds.new('Canvas');scene.world=world;world.use_nodes=True
bg=world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.24,.22,.19,1);bg.inputs[1].default_value=.85
def point(obj):obj.rotation_euler=(Vector((0,0,.9))-obj.location).to_track_quat('-Z','Y').to_euler()
for loc,power in [((3,4,5),410),((-3,1,2),165),((-1,-3,4),370)]:
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.data.energy=power;l.data.shape='DISK';l.data.size=4;point(l)
bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=2.16
for name,angle in [('front',0),('side',90),('three-quarter',42),('firing',61),('rear',143),('stride',0),('return',0)]:
 scene.frame_set(67 if name=='firing' else 39 if name=='stride' else 54 if name=='return' else 1)
 a=math.radians(angle);cam.location=(5*sin(a),5*cos(a),1.43);point(cam)
 if angle:cam.location.y+=.196
 scene.render.filepath=str(root/'review'/(name+'.png'))
 if '--skip-renders' not in __import__('sys').argv:bpy.ops.render.render(write_still=True)
cam.data.ortho_scale=3.3
for f in [32,37,42,47,52,57,85,91,101,118]:
 scene.frame_set(f)
 cam.location=(5,0,1.6);point(cam)
 if f>=85:cam.location.y-=.42
 scene.render.filepath=str(root/'review'/('motion%d.png'%f))
 if '--skip-renders' not in __import__('sys').argv:bpy.ops.render.render(write_still=True)
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'models/Rifleman.blend'))

