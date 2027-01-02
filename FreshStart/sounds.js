// Recorded public domain sounds, plus the original synthesized tank gun. Clips live in audio/fx and are packed
// into audio/soundbank.js by tools/soundbank.cjs. Sources are in the README.
// Each entry: loudness, then the clips it picks from.
const recordings={
 rifle:[.48,'rifle1','rifle2','rifle3'],dmr:[.66,'dmr1','dmr2'],shotgun:[.76,'shotgun1','shotgun2'],medic:[.4,'pistol1','pistol2','pistol3'],gunner:[.42,'gunner1','gunner2','gunner3'],
 tank:[.95,'tank1','tank2'],blast:[1.1,'blast1','blast2','blast3'],grenade:[.8,'rocket'],
 riflerelease:[.3,'riflerelease'],rifleseat:[.34,'rifleseat'],riflerack:[.34,'riflerack'],riflelock:[.34,'riflelock'],
 pistolseat:[.3,'pistolseat'],pistolrack:[.3,'pistolrack'],pistollock:[.3,'pistollock'],
 gunnerseat:[.36,'gunnerseat'],gunnerrack:[.36,'gunnerrack'],gunnerlock:[.36,'gunnerlock'],
 shellseat:[.34,'shellseat1','shellseat2'],shellrack:[.4,'shellrack'],shelllock:[.4,'shelllock'],
 impact:[.17,'impact1','impact2','impact3'],metal:[.16,'metal1','metal2'],splat:[.34,'splat1','splat2'],splash:[.4,'splash1','splash2'],reel:[.34,'reel'],
 rattle:[.33,'rattle1','rattle2','rattle3'],inferno:[1.9,'blast1','blast3'],punch:[.5,'punch'],click:[.2,'click'],flick:[.3,'flick'],gate:[.42,'gate'],span:[.6,'span'],valve:[.38,'valve'],surge:[.75,'surge'],signal:[.3,'signal'],notice:[.34,'notice'],knock:[1.1,'knock1','knock2','knock3'],whoop:[.8,'whoop1','whoop2'],howl:[.9,'howl'],beastroar:[1.25,'beastroar1','beastroar2'],beastgrowl:[.9,'beastgrowl1','beastgrowl2'],beastgrunt:[.8,'beastgrunt'],
 smash:[1.1,'smash1','smash2'],rend:[1,'rend'],limb:[.8,'limb1','limb2'],tread:[.5,'tread2'],bus:[.95,'busleave'],bushorn:[.5,'bushorn'],train:[.85,'trainhorn'],boat:[.42,'boathorn']
};
// Kid's Mode swaps only gunfire, explosions, blaster pumps and hits for soft water sounds. The rest is real.
const waterKinds=new Set(['rifle','dmr','shotgun','gunner','medic','tank','grenade','blast','inferno','draw','pump','splat','punch','rend']);
const clips=new Map(),reportBuffers=new Map(),lastTake={},lastPlayed={};
let limiter;
// How loud each looping sound is at its source.
const bedLevels={fire:.112,river:.15,falls:.45,sea:.7,night:.3};
// A mission navigation can lose the menu click's audio permission.
function unlockSound(){
 if(!window.AudioContext)return;
 if(!ac){
  ac=new AudioContext();limiter=ac.createDynamicsCompressor();
  limiter.threshold.value=-9;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.18;
  limiter.connect(ac.destination);
  if(window.soundBank)for(const [name,data] of Object.entries(soundBank)){
   const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
   ac.decodeAudioData(bytes.buffer).then(b=>clips.set(name,b)).catch(()=>{})
  }
 }
 if(ac.state==='suspended')ac.resume()
}
// Distance thins out the high end as well as the level.
function emit(buffer,level,p,rate=1){
 const src=ac.createBufferSource(),gain=ac.createGain();
 src.buffer=buffer;src.playbackRate.value=rate;
 let out=src;
 if(p){
  const d=D(focus,p);
  level/=1+d/22;
  if(d>16){const far=ac.createBiquadFilter();far.type='lowpass';far.frequency.value=Math.max(900,15000*(16/d)**1.6);out.connect(far);out=far}
  if(ac.createStereoPanner){const pan=ac.createStereoPanner();pan.pan.value=clamp(new T.Vector3(p.x,0,p.z).project(cam).x*.5,-.6,.6);out.connect(pan);out=pan}
 }
 gain.gain.value=volume*level;out.connect(gain);gain.connect(limiter);src.start()
}
// action names the weapon family for the steps of a reload.
function report(kind,p,action='',gain=1){
 if(!ac||!volume||p&&ac.state!=='running')return;
 // Shots land at the plain level. Scenery that falls or slams sets its own.
 if(kids&&(waterKinds.has(kind)||gain===1&&(kind==='impact'||kind==='metal')))return waterReport(kind,p);
 const key=recordings[action+kind]?action+kind:kind,[level,...takes]=recordings[key]||recordings.impact;
 // Two of the same sound in one frame only add up to a louder click.
 if(ac.currentTime-(lastPlayed[key]??-1)<.022)return;
 let i=Math.floor(Math.random()*takes.length);
 if(i===lastTake[key])i=(i+1)%takes.length;
 const buffer=clips.get(takes[i]);if(!buffer)return;
 lastTake[key]=i;lastPlayed[key]=ac.currentTime;
 emit(buffer,level*gain,p,(key==='inferno'?.6:.96)+.08*Math.random())
}
// Kids mode keeps its synthesized squirts and splashes.
function waterReport(kind,p){
 const [length,base,level]={
  shotgun:[.78,62,.4],dmr:[.82,88,.34],draw:[.14,140,.23],pump:[.155,280,.3],tank:[.88,53,.95],blast:[1.05,43,.72],rifle:[.27,134,.41],
  gunner:[.18,107,.31],medic:[.19,173,.32],impact:[.11,245,.14],splat:[.21,95,.28]
 }[kind]||[.27,134,.41];
 if(!reportBuffers.has(kind)){
  const rate=ac.sampleRate,buffer=ac.createBuffer(1,Math.ceil(rate*length),rate),samples=buffer.getChannelData(0);
  let low=0,body=0,phase=0;
  for(let i=0;i<samples.length;i++){
   const t=i/rate,k=t/length,n=Math.random()*2-1;
   low+=.042*(n-low);body+=.32*(n-body);
   phase+=2*Math.PI/rate*(320+base+430*Math.sin(k*6));
   const thump=Math.sin(phase)*Math.exp(-k*9),tail=(low*3+body*.51)*Math.exp(-k*5);
   const wave=kind==='splat'?.75*thump+body*(.52+.36*Math.sin(155*t))*Math.exp(-k*4):kind==='draw'||kind==='pump'?(body+.24*n)*Math.sin(k*Math.PI)+.47*thump:.41*thump+.35*tail;
   samples[i]=Math.tanh(wave)*Math.min(1,t*2500,(length-t)*120)
  }
  reportBuffers.set(kind,buffer)
 }
 emit(reportBuffers.get(kind),level,p,.95+.1*Math.random())
}
// A pane going: a crack, then the pieces ringing as they land.
function glassSound(p){
 if(!ac||!volume||ac.state!=='running'||ac.currentTime-(lastPlayed.glass??-1)<.05)return;
 lastPlayed.glass=ac.currentTime;
 if(!reportBuffers.has('glass')){
  const rate=ac.sampleRate,buffer=ac.createBuffer(1,Math.ceil(rate*.7),rate),samples=buffer.getChannelData(0),rings=Array.from({length:16},(_,i)=>[i<4?0:.03+.4*Math.random(),2300+5200*Math.random(),.05+.1*Math.random()]);
  for(let i=0;i<samples.length;i++){
   const t=i/rate;let v=(Math.random()*2-1)*Math.exp(-t*46)*.8;
   for(const [from,pitch,part] of rings)if(t>from)v+=part*Math.sin(6.283*pitch*(t-from))*Math.exp(-(t-from)*24);
   samples[i]=Math.tanh(v)
  }
  reportBuffers.set('glass',buffer)
 }
 emit(reportBuffers.get('glass'),.3,p,.9+.25*Math.random())
}
// Notices. High pitches ring like a small bell, low ones land as a soft thud.
function sound(freq,vol,duration){
 if(!ac||!volume)return;
 // Good news lands on two warm mallet notes. Short clicks and refusals stay small.
 if(freq>=600&&duration>=.18&&clips.has('notice'))return emit(clips.get('notice'),recordings.notice[0]*Math.min(1.2,vol/.06),null,(freq/760)**.4);
 const t=ac.currentTime,bell=freq>=300,length=bell?Math.max(.22,duration*1.6):Math.max(.12,duration);
 for(const [ratio,part] of bell?[[1,1],[2.01,.28],[3.98,.07]]:[[1,1],[1.5,.22]]){
  const s=ac.createOscillator(),g=ac.createGain(),end=t+length/Math.sqrt(ratio);
  s.type='sine';s.frequency.setValueAtTime(freq*ratio,t);
  if(!bell)s.frequency.exponentialRampToValueAtTime(freq*ratio*.62,end);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.min(.5,vol*part*volume*(bell?.75:1.4)),t+.007);g.gain.exponentialRampToValueAtTime(.0001,end);
  s.connect(g);g.connect(limiter);s.start(t);s.stop(end)
 }
}
// Trucks, trains, ships and warning sirens hold a steady chord.
function horn(tones,vol,duration,bend=1){
 if(!ac||!volume)return;
 const t=ac.currentTime,end=t+duration,soft=ac.createBiquadFilter(),g=ac.createGain();
 soft.type='lowpass';soft.frequency.value=Math.max(700,tones[0]*5);soft.connect(g);g.connect(limiter);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*volume/Math.sqrt(tones.length),t+.05);g.gain.setValueAtTime(vol*volume/Math.sqrt(tones.length),Math.max(t+.05,end-.16));g.gain.linearRampToValueAtTime(0,end);
 for(const f of tones)for(const off of [.997,1.004]){
  const s=ac.createOscillator();s.type='sawtooth';s.frequency.setValueAtTime(f*off*(bend===1?.96:1),t);s.frequency.linearRampToValueAtTime(f*off*bend,t+(bend===1?.09:duration));
  s.connect(soft);s.start(t);s.stop(end)
 }
}
// How strongly the squad hears the closest fire, from 0 to 1. A fire is silent
// until one of the player's units is within ten metres, and dies down as it burns out.
function nearestFire(){
 let best=0;
 const squad=team(),hear=(p,left)=>{for(const u of squad)best=Math.max(best,smooth((10-D(u.p,p))/7)*Math.min(1,left/8))};
 for(const car of burningCars){const left=60-clock+(car.lit||0);if(!car.destroyed&&left>0)hear(car,left)}
 for(const f of smallFires)if(f.until>clock&&f.owner.parent?.visible)hear(f.p,f.until-clock);
 return best
}
// Blend the end of a recording into its start, so the loop has no seam.
function seamless(buffer){
 const rate=buffer.sampleRate,skip=Math.round(.1*rate),fade=Math.round(.9*rate),n=buffer.length-2*skip-fade,out=ac.createBuffer(buffer.numberOfChannels,n,rate);
 for(let c=0;c<buffer.numberOfChannels;c++){
  const a=buffer.getChannelData(c),b=out.getChannelData(c);
  for(let i=0;i<n;i++){const k=i/fade;b[i]=k<1?a[skip+i]*Math.sin(k*Math.PI/2)+a[skip+n+i]*Math.cos(k*Math.PI/2):a[skip+i]}
 }
 return out
}
// Looping beds: water and fires near the middle of the view. The playing
// mission lists its water in operation.ambience as {clip,level,near:p=>metres}.
const beds={};
function ambienceTick(){
 if(!ac||ac.state!=='running')return;
 const want={},quiet=paused?.3:1;
 for(const a of operation?.ambience||soundRange?.beds||[])want[a.clip]=Math.max(want[a.clip]||0,a.level/(1+(a.near(focus)/(a.reach||9))**2));
 const fire=nearestFire();if(fire)want.fire=Math.max(want.fire||0,bedLevels.fire*fire);
 for(const clip of new Set([...Object.keys(want),...Object.keys(beds)])){
  const level=(want[clip]||0)*volume*quiet*Math.min(1,26/zoom);
  let bed=beds[clip];
  if(!bed){
   const buffer=clips.get(clip);
   if(level<.004||!buffer)continue;
   const src=ac.createBufferSource(),gain=ac.createGain();
   src.buffer=seamless(buffer);src.loop=true;gain.gain.value=0;
   src.connect(gain);gain.connect(limiter);src.start();bed=beds[clip]={src,gain}
  }
  bed.gain.gain.setTargetAtTime(level,ac.currentTime,clip==='fire'?1.1:.6);
  if(level<.002){bed.idle=(bed.idle||0)+1;if(bed.idle>240){bed.src.stop();delete beds[clip]}}else bed.idle=0
 }
}
