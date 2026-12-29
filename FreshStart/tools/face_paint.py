# Paint the Rifleman's face at higher density than the uniform around it. Run by rifleman.py.
from PIL import Image as _I,ImageDraw as _D,ImageFilter as _F
def _px(a):return _I.fromarray((np.clip(a[...,:3],0,1)*255).astype('uint8'))
K=16
_x0,_x1,_y0,_y1=-40,40,38,148
_W,_H=(_x1-_x0)*K,(_y1-_y0)*K
_src=_px(atlas[_y0:_y1,383+_x0:383+_x1]).resize((_W,_H),_I.LANCZOS)
_src=_src.filter(_F.MedianFilter(9)).filter(_F.UnsharpMask(radius=K*.9,percent=95,threshold=2))
_a=np.asarray(_src).astype('f')/255
yy,xx=np.mgrid[0:_H,0:_W];xx=xx/K+_x0;yy=yy/K+_y0
_skin=np.array([.80,.445,.235]);_dark=np.array([.47,.225,.115]);_hair=np.array([.135,.085,.058])
def _mix(a,b,k):return a*(1-k[...,None])+b*k[...,None]
# Forehead: clear planes, darker toward the temples, shaded by the brim.
fore=_mix(np.ones_like(_a)*_skin*.86,_dark,smooth((np.abs(xx)-19)/19)*.75)
fore*= (1-.30*smooth((74-yy)/9)*smooth((yy-56)/8))[...,None]
fore=_mix(fore,fore*1.13,smooth((9-np.abs(xx+3))/5)*smooth((yy-55)/4)*.8)
fk=smooth((79.5-yy+np.abs(xx)*.03)/3)
_a=_mix(_a,fore,fk)
# Cheek and jaw run into the side paint without the strap or ear from the art.
edge=smooth((np.abs(xx)-33.2)/4.6)
sideTone=0*_a+_mix(np.ones_like(_a)*_skin*.90,_dark*1.35,smooth((yy-126)/14)*.7)

im=_I.fromarray((np.clip(_a,0,1)*255).astype('uint8'));dr=_D.Draw(im,'RGBA')
def P(pts):return [((x-_x0)*K,(y-_y0)*K) for x,y in pts]
def poly(pts,c):dr.polygon(P(pts),fill=c)
def line(pts,c,w):
 dr.line(P(pts),fill=c,width=int(w*K),joint='curve')
for s in (-1,1):
 m=lambda pts:[(s*x,y) for x,y in pts]
 # Heavy brow, angled to the bridge.
 poly(m([(4.6,80.6),(6.5,78.2),(14,76.8),(24,74.0),(30,75.2),(32,78.6),(27,77.9),(17,80.4),(8,82.2)]),(36,20,13,255))
 poly(m([(8,79.3),(15,77.7),(23,75.4),(27,75.9),(18,78.4),(9,80.6)]),(66,38,24,150))
 # Socket shadow, eye white, iris and lids.
 poly(m([(7,82.3),(17,80.4),(27,78.8),(29,82),(27,87.4),(18,88.8),(9.5,87)]),(110,48,24,120))
 poly(m([(9.8,84.6),(13,82.3),(19,81.5),(24.6,83),(22.6,85.9),(17.5,87),(12.5,86.4)]),(226,205,182,255))
 poly(m([(9.8,84.6),(13,82.3),(19,81.5),(24.6,83),(24.2,84),(19,82.9),(13,83.7)]),(120,86,68,170))
 cx,cy=s*16.2,84.2
 for r,c in [(2.75,(40,22,14,255)),(2.1,(92,52,28,255)),(1.15,(14,8,6,255))]:
  dr.ellipse([*P([(cx-r,cy-r)])[0],*P([(cx+r,cy+r)])[0]],fill=c)
 dr.ellipse([*P([(cx-1.5,cy-1.7)])[0],*P([(cx-.4,cy-.6)])[0]],fill=(255,246,230,255))
 line(m([(9.2,84.8),(12.8,82.1),(19,81.2),(25.4,82.8)]),(28,14,9,255),.95)
 line(m([(12.3,86.6),(17.5,87.3),(22.9,86.1)]),(120,56,30,220),.5)
 # Lower lid pouch and cheekbone plane.
 line(m([(11,89),(17,90.6),(24,89.2)]),(150,76,40,110),.6)
 poly(m([(14,93.4),(24,91.2),(33,90),(34,94),(26,97.2),(17,98)]),(250,168,104,46))
 poly(m([(22,101),(33.5,95.5),(36,108),(32,124),(27,115)]),(122,56,28,58))
# Nose planes and nostril shadow.
poly([(-3,82),(2.6,82),(3.8,99),(-4.4,99)],(255,184,124,58))
for s in (-1,1):
 m=lambda pts:[(s*x,y) for x,y in pts]
 poly(m([(3.4,84),(5,84),(9.6,99),(8.6,103),(4.6,100)]),(140,66,34,70))
 poly(m([(2,102.7),(7.6,101.4),(8.8,103.6),(3,104.9)]),(66,27,16,190))
line([(-9.4,102.4),(-5,104.9),(0,105.4),(5,104.9),(9.4,102.4)],(96,42,22,190),.7)
# Stern mouth with a fuller lower lip.
line([(-18,118.6),(-13,116),(-6,114.9),(0,115.3),(6,114.9),(13,116),(18,118.6)],(62,24,16,255),1.15)
poly([(-12,117),(-5,116.1),(0,116.5),(5,116.1),(12,117),(7,120),(-7,120)],(196,100,66,110))
line([(-9,121.6),(0,122.6),(9,121.6)],(120,54,30,120),.8)
line([(0,131.5),(.3,138.5)],(134,64,34,80),1.0)
ov=_I.new('RGBA',im.size,(0,0,0,0));_keep=dr;dr=_D.Draw(ov)
# Heavy square chin: lit front plane, turned sides, shadow under the lip and jaw.
poly([(-13,127),(13,127),(16.5,133),(14.5,142),(-14.5,142),(-16.5,133)],(255,186,126,62))
poly([(-11,128),(11,128),(13,132.5),(-13,132.5)],(255,205,150,46))
line([(-11,125.6),(-4,124.2),(4,124.2),(11,125.6)],(112,50,26,120),1.3)
for s in (-1,1):
 m=lambda pts:[(s*x,y) for x,y in pts]
 poly(m([(16.5,131),(20,127),(27,130),(25,143),(15,143)]),(116,52,26,58))
 line(m([(12,143.5),(24,142.6),(33,139)]),(88,38,20,130),1.6)
ov=ov.filter(_F.GaussianBlur(K*1.1));im=_I.alpha_composite(im.convert('RGBA'),ov).convert('RGB')
im=im.filter(_F.GaussianBlur(K*.10))
_f=np.asarray(im.resize((174,223),_I.LANCZOS)).astype('f')/255
# Side of the head from the profile art. The strap and ear are taken out,
# because both are real shapes here.
KS=4;hs_=223*KS;ws_=138*KS
yy,xx=np.mgrid[0:hs_,0:ws_].astype('f');yy=38+110*yy/(hs_-1);dd=-54+104*(xx/KS-.5)/136
_p=side[60:165,120:280,:3].copy()
_P=np.asarray(_I.fromarray((np.clip(_p,0,1)*255).astype('uint8')).resize((160*KS,105*KS),_I.LANCZOS).filter(_F.UnsharpMask(radius=4,percent=70,threshold=2))).astype('f')/255
sx=np.clip((186+dd-120)*KS,0,160*KS-1).astype(int);sy=np.clip((yy+7-60)*KS,0,105*KS-1).astype(int)
b=_P[sy,sx]
base_=np.ones_like(b)*_skin
# Skin only where the art shows helmet, collar or hair.
bad=1-smooth((yy-84)/7)
bad=np.maximum(bad,smooth((dd-46)/3));bad=np.maximum(bad,1-smooth((dd+34)/6))
bad=np.maximum(bad,smooth((yy-137)/4))
# Behind the strap the paint carries on from the cheek beside it.
row=b[:,(dd[0]>21)&(dd[0]<31)].mean(1)
row[yy[:,0]<92]=row[(yy[:,0]>92)&(yy[:,0]<96)].mean(0);row[yy[:,0]>132]=row[(yy[:,0]>126)&(yy[:,0]<132)].mean(0)
ker=np.exp(-(np.arange(-40,41)/16.)**2);ker/=ker.sum()
row=np.stack([np.convolve(np.pad(row[:,c],40,mode='edge'),ker,'valid') for c in range(3)],1)
base_=np.broadcast_to(row[:,None],b.shape)*(1-.16*smooth((16-dd)/40))[...,None]
bad=np.maximum(bad,1-smooth((dd-16)/8))
b=_mix(b,base_*np.array([1.0,.86,.74]),bad)
_q=np.random.RandomState(3);n_=26;px_=_q.rand(n_)*104-54;py_=_q.rand(n_)*62+84
dist=np.stack([np.hypot(dd-px_[i],(yy-py_[i])*1.2) for i in range(n_)]);own=dist.argmin(0)
b=b*(1+(.10*(_q.rand(n_)[own]-.5)+.010*np.cos(own*2.1)*(dd-px_[own])/6)*(1-smooth((dd-18)/10)))[...,None]
# Planes: cheekbone shelf, hollow, masseter and a firm jaw line toward the ear.
def band(d0,h0,d1,h1,w):
 L2=(d1-d0)**2+(h1-h0)**2;t=np.clip(((dd-d0)*(d1-d0)+(yy-h0)*(h1-h0))/L2,0,1)
 return np.exp(-(np.hypot(dd-d0-t*(d1-d0),yy-h0-t*(h1-h0))/w)**2)
b=b*(1+.15*band(40,94,8,93,4.5)-.17*band(33,106,10,101,5.5)+.10*band(24,122,4,116,8)-.12*band(6,104,-2,112,4))[...,None]
jl=np.interp(dd,[-54,-12,-4,6,20,36,50],[118,118,124,132,138,142,145])
b=_mix(b,b*np.array([.60,.52,.48]),smooth((yy-jl)/2.2))
b=b*(1+.13*np.exp(-((yy-jl+2.6)/1.9)**2)*(dd>-12))[...,None]
b=_mix(b,b*.86,smooth((-8-dd)/10))
# Ear paint: rim light, inner shadow, lobe.
er=np.hypot((dd+15+(yy-99)*.12)/8.6,(yy-99.5)/14.5)
b=_mix(b,_skin*np.array([1.0,.96,.94])*np.ones_like(b),smooth((1.06-er)/.08))
b=_mix(b,_dark*.95*np.ones_like(b),smooth((.66-er)/.14)*smooth((108-yy)/4)*.85)
b=_mix(b,_skin*.86*np.ones_like(b),np.exp(-((er-.42)/.10)**2)*(dd<-14)*.7)
b=b*(1-.34*np.exp(-((er-1.12)/.07)**2)*smooth((dd+26)/3+1))[...,None]
# Hairline: sideburn before the ear, clipped neck behind it.
wob=.9*np.sin(dd*1.7)+.5*np.sin(dd*3.1+1)
hl=np.interp(dd,[-54,-36,-27,-24,-9,-7,1,3,12,24,30,40,50],[119,118,113,88,86,101,102,93,87,83,74,60,52])+wob*(dd>-7)+wob*1.4*(dd<-24)
k=smooth((hl-yy)/2.2)
strand=.84+.22*np.sin(dd*2.3+yy*.22)+.10*np.sin(dd*5.1-yy*.1)
fade=smooth((hl-yy)/15)[...,None]
hairc=(_hair+(1-fade)*np.array([.15,.075,.04]))*strand[...,None]
b=_mix(b,hairc,k*.95)
# Both views share one colour where they meet at the cheekbone.
_fh=np.asarray(im).astype('f')/255
hr=np.array([r[0] for r in headRows],'f');Z5=np.interp(yy,hr,[r[3][5] for r in headRows]);Z4=np.interp(yy,hr,[r[3][4] for r in headRows])
X5=np.interp(yy,hr,[34.5*r[1]/40. for r in headRows])
def frontAt(x,h):return _fh[np.clip((h-_y0)*K,0,_H-1).astype(int),np.clip((x-_x0)*K,0,_W-1).astype(int)]
_side=b.copy()
b=_mix(b,frontAt(np.minimum(X5,33.2),yy),.5*(1-smooth((Z5-dd)/17)))
_s=np.asarray(_I.fromarray((np.clip(b,0,1)*255).astype('uint8')).resize((138,223),_I.LANCZOS)).astype('f')/255
canvas[453:676,512:650,:3]=_s
canvas[450:453,512:650]=canvas[453:454,512:650];canvas[676:679,512:650]=canvas[675:676,512:650]
yy2,xx2=np.mgrid[0:223*2,0:174*2].astype('f');hh2=38+110*yy2/445;x2=-40+80*xx2/347
x5=np.interp(hh2,hr,[34.5*r[1]/40. for r in headRows]);x4=np.interp(hh2,hr,[26.5*r[1]/40. for r in headRows])
z5=np.interp(hh2,hr,[r[3][5] for r in headRows])
def sideAt(d,h):return _side[np.clip((h-38)/110*(hs_-1),0,hs_-1).astype(int),np.clip(((d+54)*136/104+.5)*KS,0,ws_-1).astype(int)]
f2=frontAt(np.sign(x2)*np.minimum(np.abs(x2),np.minimum(x5,33.2)),hh2)
f2=_mix(f2,sideAt(z5-1,hh2),.5*smooth((np.abs(x2)-x5+11)/11))
canvas[453:676,334:508,:3]=np.asarray(_I.fromarray((np.clip(f2,0,1)*255).astype('uint8')).resize((174,223),_I.LANCZOS)).astype('f')/255
canvas[450:453,334:508]=canvas[453:454,334:508];canvas[676:679,334:508]=canvas[675:676,334:508]
# Crown hair on the front view, meeting the sides at the temples.
yy,xx=np.mgrid[0:223,0:174];h=38+110*yy/222;x=np.abs(-40+80*xx/173)
hl=np.interp(x,[0,20,28,32,35,40],[52,53,54.5,56.5,58.5,61])+.8*np.sin(x*1.9)
k=smooth((hl-h)/2.6)[...,None]
st=(.86+.22*np.sin(xx*.9)+.1*np.sin(xx*2.3+yy*.2))[...,None]
canvas[453:676,334:508,:3]=canvas[453:676,334:508,:3]*(1-k)+_hair*st*k
# Neck: remove the helmet and collar paint that used to print on the nape.
yy,xx=np.mgrid[240:320,563:818];a=(xx-563)/254*2*np.pi;w_=np.sin(a)
nk=smooth((.45-w_)/.4)[...,None]
sh=(.80+.06*np.cos(a*3)-.16*smooth((262-yy)/22))[...,None]
canvas[240:320,563:818,:3]=canvas[240:320,563:818,:3]*(1-nk)+_skin*np.array([1.30,1.27,1.25])*sh*nk
