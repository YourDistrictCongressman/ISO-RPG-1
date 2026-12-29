from PIL import Image as _I
# Muscle planes and shading for the forearms, hands and fingers. Run by rifleman.py.
_r=np.random.RandomState(7)
def facets(w,h,n,wrap=True):
 # Broad flat planes with a lit edge, like the painted trouser folds.
 px=_r.rand(n)*w;py=_r.rand(n)*h
 yy,xx=np.mgrid[0:h,0:w].astype('f')
 best=np.full((h,w),1e9);second=best.copy();idx=np.zeros((h,w),int)
 for i in range(n):
  dx=np.abs(xx-px[i]);dx=np.minimum(dx,w-dx) if wrap else dx
  d=np.hypot(dx,(yy-py[i])*1.25)
  m=d<best
  second=np.where(m,best,np.minimum(second,d));idx=np.where(m,i,idx);best=np.where(m,d,best)
 return idx,second-best,(xx-px[idx])/w*6+(yy-py[idx])/h*4
t1=333+int((331.5-178)/279*340);n=676-t1
yy,xx=np.mgrid[0:n,0:318].astype('f');v_=yy/n;a=xx/317*2*np.pi
id_,gap,sl=facets(318,n,34)
skin_=np.array([.92,.545,.31])
rnd=.5+(_r.rand(34)[id_]-.5)*.6
tone=.86+.15*(rnd-.5)+.05*sl+.12*np.cos(a-.6)+.10*np.sin(v_*3.4+.3)
tone-=.20*np.exp(-((np.cos(a-2.3)-.55)/.12)**2)*(1-v_)            # flexor groove
tone=tone+.02*np.exp(-((gap-1.2)/1.6)**2)*(rnd>.5)
tone-=.40*np.exp(-(v_/.055)**2)                                  # shadow under the cuff
for ph,amp in ((1.1,.16),(4.2,.13)):                             # veins
 path=ph+amp*np.sin(v_*9)+v_*.35
 dv=(a-path)*318/6.28
 tone+=(.09*np.exp(-((dv+1.2)/1.1)**2)-.09*np.exp(-((dv-1.2)/1.1)**2))*smooth((v_-.2)/.15)
wr=smooth((v_-.80)/.18);tone=tone*(1-wr)+(.88+.10*np.cos(a-.6))*wr
col=skin_*tone[...,None]
cool=np.clip(.86-tone,0,.4)[...,None]
col=col*(1-cool*np.array([0,.25,.35]))
canvas[t1:676,4:322,:3]=col
# Fingers: dark between neighbours, lit along the back, creased joints, a nail.
yy,xx=np.mgrid[0:68*4,0:128*4].astype('f');v_=yy/272;a=(xx/512*7/6)*2*np.pi
out=np.sin(a)
tone=.80+.20*smooth((out+.35)/1.1)-.34*np.abs(np.cos(a))**5-.16*smooth((-out-.1)/.8)
for c in (.36,.66):
 tone+=.085*np.exp(-((v_-c)/.055)**2)*(out>.1)*out-.17*np.exp(-((v_-c-.055)/.010)**2)*smooth((out-.2)/.3)-.10*np.exp(-((v_-c+.045)/.009)**2)*smooth((out-.3)/.3)
 tone-=.20*np.exp(-((v_-c)/.018)**2)*smooth((-out-.2)/.3)
tone-=.22*np.exp(-(v_/.10)**2)
col=skin_*tone[...,None];cool=np.clip(.84-tone,0,.4)[...,None];col=col*(1-cool*np.array([0,.3,.42]))
da=(a-np.pi/2)/.60;dv=(v_-.905)/.062
nail=smooth((1-(np.abs(da)**2.6+np.abs(dv)**2.6))/.35)[...,None]
rim_=np.exp(-((np.abs(da)**2.6+np.abs(dv)**2.6-1)/.28)**2)[...,None]
col=col*(1-.30*rim_);col=col*(1-nail*.85)+np.array([.99,.69,.50])*(1.02-.10*dv[...,None])*nail*.85
def shrink(c,w,h):return np.asarray(_I.fromarray((np.clip(c,0,1)*255).astype('uint8')).resize((w,h),_I.LANCZOS)).astype('f')/255
canvas[951:1022,444:576,:3]=np.pad(shrink(col,128,68),((2,1),(2,2),(0,0)),mode='edge')
# Back of the hand: planes between tendons, wrist crease, lit knuckle row.
yy,xx=np.mgrid[0:76*4,0:144*4].astype('f');v_=yy/304;a=(xx/576*11/10)*2*np.pi;out=np.sin(a)
tone=.82+.17*smooth((out+.3)/1.1)-.18*smooth((-out-.1)/.8)
for k in range(4):
 c=np.pi/2+(k-1.5)*.52*(.55+.45*v_)
 dd=(a-c)/.13
 tone+=smooth((out-.05)/.3)*smooth((v_-.18)/.25)*(.085*np.exp(-(dd+.6)**2)-.11*np.exp(-(dd-.9)**2))
 tone+=smooth((out-.05)/.3)*.13*np.exp(-((v_-.86)/.09)**2-(dd/1.6)**2)
wr=1-smooth((v_-.04)/.24);tone=tone*(1-wr)+(.90+.08*out)*wr
tone-=.05*np.exp(-((v_-.24)/.025)**2)*smooth((out-.1)/.4)
col=skin_*tone[...,None];cool=np.clip(.84-tone,0,.4)[...,None];col=col*(1-cool*np.array([0,.3,.42]))
canvas[682:762,870:1018,:3]=np.pad(shrink(col,144,76),((2,2),(2,2),(0,0)),mode='edge')
