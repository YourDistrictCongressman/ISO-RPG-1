// Kid's Mode must play the real recording for everything except gunfire, explosions and hits.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert');
const node=()=>new Proxy({},{get:(o,k)=>k==='connect'||k==='start'||k==='stop'||String(k).endsWith('Time')?()=>{}:o[k]??=node()});
const heard=[],box={kids:true,volume:1,ac:null,window:{},Math:Object.assign(Object.create(Math),{random:()=>0}),clamp:(x,a,b)=>Math.min(b,Math.max(a,x))};
box.ac={currentTime:0,state:'running',sampleRate:100,destination:{},createGain:node,createOscillator:()=>(heard.push('beep'),node()),
 createBufferSource:()=>({playbackRate:{},connect(){},start(){heard.push(this.buffer.clip||'water')}}),createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)})};
vm.createContext(box);
vm.runInContext(fs.readFileSync('sounds.js','utf8')+";limiter={};for(const [,...takes] of Object.values(recordings))for(const t of takes)clips.set(t,{clip:t});Object.assign(globalThis,{recordings,report,sound})",box);
const play=run=>{heard.length=0;box.ac.currentTime++;run();return heard[0]};
const soft=['rifle','dmr','shotgun','medic','gunner','tank','blast','grenade','inferno','splat','punch','rend','impact','metal'];
for(const kind in box.recordings)assert.equal(play(()=>box.report(kind,null))==='water',soft.includes(kind),kind);
for(const kind of ['impact','metal'])assert.notEqual(play(()=>box.report(kind,null,'',2)),'water',kind+' from falling scenery');
assert.equal(play(()=>box.sound(760,.06,.3)),'notice');
console.log("Kid's Mode sound checks passed");
