// Run from FreshStart: node tools/quality-test.cjs
const assert=require('node:assert/strict'),fs=require('node:fs');
const {names,controls,preset,read,level}=new Function(fs.readFileSync('quality.js','utf8')+';return {names:qualityNames,controls:qualityControls,preset:qualityPreset,read:readQuality,level:qualityLevel}')();
const from=o=>read(k=>o[k]);
assert.equal(level(from({})),3);
for(let i=0;i<names.length;i++){
 const v=from({quality:String(i)});assert.equal(level(v),i);
 for(const k in v)assert(Object.hasOwn(controls[k][1],v[k]),k);
 // Saved controls come back as the same level.
 assert.deepEqual(from(Object.fromEntries(Object.entries(v).map(([k,x])=>[k,String(x)]))),v)
}
assert.equal(from({shadows:'false'}).shadowDetail,0);
assert.equal(from({shadows:false,shadowDetail:2}).shadowDetail,2);
assert.equal(from({resolution:'9999'}).resolution,100);
assert.equal(level(from({resolution:'50'})),-1);
assert.equal(level({...preset(1),frameCap:30}),1);
// Breakable glass is for High and Ultra, also for choices saved before it existed.
for(let i=0;i<names.length;i++){const {breaking,...old}=preset(i);assert.equal(breaking,+(i>2));assert.equal(level(from(old)),i)}
assert.equal(from({quality:'junk'}).resolution,100);
console.log('Quality checks passed')
