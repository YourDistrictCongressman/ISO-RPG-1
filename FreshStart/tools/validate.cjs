const fs=require('fs'),assert=require('assert');
const b=fs.readFileSync('models/rifleman.glb'),end=20+b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,end));
const tris=g.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+g.accessors[p.indices].count/3,0);
console.log(tris,g.skins[0].joints.length);
const body=g.meshes.find(m=>m.name==='Infantry');
assert(body.primitives.reduce((n,p)=>n+g.accessors[p.indices].count/3,0)<6000);
assert(tris<=(4794+1008)*1.15); // The roll moved from equipment into the body.
for(const name of ['strap.L','strap.R']){
 const i=g.nodes.findIndex(n=>n.name===name),a=g.animations[0];
 assert(g.skins[0].joints.includes(i));
 const ch=a.channels.find(c=>c.target.node===i&&c.target.path==='rotation');
 const ac=g.accessors[a.samplers[ch.sampler].output],view=g.bufferViews[ac.bufferView];
 const values=new Float32Array(b.buffer,b.byteOffset+end+8+(view.byteOffset||0)+(ac.byteOffset||0),ac.count*4);
 const swing=Array.from({length:ac.count},(_,j)=>2*Math.acos(Math.min(1,Math.abs([0,1,2,3].reduce((dot,k)=>dot+values[k]*values[4*j+k],0))))*180/Math.PI);
 console.log(name,ac.count,Math.max(...swing));assert(Math.max(...swing)>5&&Math.max(...swing)<8)
}

