// Deterministic walkthrough using the actual mission simulation in Node.
const fs=require("fs"), THREE=require("../vendor/three.min.js");
const field=["ranch","rail","base","locks","porch","airfield","radar","harbor","bigfoot","bigbattle","mech"].includes(process.argv[2]);
// The game rolls its dice with rand() and Math.random. Tie both to the seed, so a run repeats exactly
// and another seed is another battle. 43 keeps the game's own rand(). Ambush always picks its own,
// because its opening is staged.
const number=parseInt(process.argv[3])||43;let dice=number*7919%2147483647;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
global.THREE=THREE;global.location={search:'?kids='+process.argv.includes('--kids')+'&mission='+(field?process.argv[2]:['range','tanks','ssf'].includes(process.argv[2])?process.argv[2]:['ambush','probe'].includes(process.argv[2])?'ambush':'dry')+'&seed='+(process.argv[3]||43)+(process.argv.includes('--easy')?'&difficulty=0':process.argv.includes('--hard')?'&difficulty=2':process.argv.includes('--veryhard')?'&difficulty=3':'')+(process.argv.includes('--mcv')?'&base=mcv':'')+(process.argv.includes('--debug')?'&autoContact=true&clearFog=true':'')};
// The scripted battles start from the plain mission. --scenes plays the unit scenes.
if(!process.argv.includes('--scenes'))location.search+='&scenes=0';
if(process.argv.includes('--old'))location.search+='&oldReach=true';
if(process.argv.includes('--tutorial'))location.search+='&tutorial=1';
const inert=new Proxy(()=>{}, {get:(_,k)=>k==='getBoundingClientRect'?()=>({left:0,top:660,right:0,bottom:0,width:0,height:0}):inert,apply:()=>inert});
const world={style:{}},hint={};global.document={body:inert,getElementById:id=>id==='world'?world:id==='hint'?hint:inert,createElement:()=>inert};
global.onkeydown=global.onkeyup=global.onblur=null;global.window=global;global.innerWidth=1366;global.innerHeight=768;
const game=fs.readFileSync("game.js","utf8").split('function loadGLB(')[0]
 .replace('new T.WebGLRenderer({canvas,antialias:!!graphics.smoothing})','{shadowMap:{},capabilities:{maxTextureSize:4096},setSize(){},getPixelRatio(){return 1},setPixelRatio(){}}')
 .replace('function finish(win){',`function finish(win){
 if(!practice&&!battle){
  const {main,optional}=missionObjectives();
  if(!main.some(Boolean)||win&&main.some(row=>row&&!row[1]))throw Error('Mission log mismatch '+JSON.stringify(main.map(row=>row&&[row[0],!!row[1]])));
 }`)
 .replace('onresize=','global.onresize=')
 .replace(/window.onpointermove[\s\S]*?function nextMission/,'let creekScore;function rangeView(){} function nextMission');
global.inert=inert;
global.window=global;global.self=global;
require('../vendor/GLTFLoader.js');require('../vendor/SkeletonUtils.js');
// Parse the shipped skeleton, gun and animation clips without a WebGL context.
function bodyData(file){
const blob=fs.readFileSync(file), end=20+blob.readUInt32LE(12);
const data=JSON.parse(blob.toString('utf8',20,end));
delete data.images;delete data.textures;delete data.materials;
for(const mesh of data.meshes)for(const p of mesh.primitives)delete p.material;
data.buffers[0].uri='data:application/octet-stream;base64,'+blob.subarray(end+8).toString('base64');
return JSON.stringify(data)
}
const logic=fs.readFileSync(process.argv.includes('--opening')?'tools/opening.js':process.argv.includes('--stash')?'tools/stash-test.js':process.argv.includes('--paths')?'tools/paths.js':process.argv.includes('--roads')?'tools/road-scan.js':process.argv.includes('--reactions')?'tools/reaction-test.js':process.argv.includes('--scenes')?'tools/scenes-test.js':process.argv.includes('--cues')?'tools/cues-test.js':process.argv.includes('--queue')?'tools/queue-test.js':process.argv.includes('--lessons')?'tools/pens-test.js':process.argv.includes('--vehicles')?'tools/vehicle-test.js':process.argv.includes('--squad')?'tools/squad-test.js':process.argv.includes('--houses')?'tools/houses-test.js':process.argv.includes('--traps')?'tools/traps.js':field?'tools/'+process.argv[2]+'-test.js':process.argv.includes('--vision')?'tools/vision-check.js':process.argv[2]==='range'&&process.argv.includes('--audit')?'tools/drill-audit.js':['ambush','probe','range','motion','combat','tanks','ssf'].includes(process.argv[2])?'tools/'+process.argv[2]+'.js':process.argv[2]==='corners'?'tools/corners.js':process.argv[2]==='field'?'tools/field.js':process.argv[2]==='tactics'?'tools/tactics.js':'tools/check.js','utf8').replace("document.body.innerHTML='<pre>'+JSON.stringify(result)+'</pre>'","console.log(JSON.stringify(result));if(hold<6)process.exitCode=1");
const bytes=fs.readFileSync('models/frag.glb');
new THREE.GLTFLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'',frag=>{
new THREE.GLTFLoader().parse(bodyData('models/rifleman.glb'),'',rifle=>{
 new THREE.GLTFLoader().parse(bodyData('models/infantry.glb'),'',g=>{
 new Function('g','frag','rifle','dice',['gun.js','scenery.js','suit.js','sounds.js','vision.js','motion.js','interaction.js','reactions.js','queue.js','debris.js','bounds.js','effects.js','models/behemoth-kit.js','behemoth.js','ssf-armor.js','ambush.js','training.js','quality.js','settings.js','squads.js','cues.js','scenes.js','pens.js','zoo.js','vehicles.js','mechs.js','tanktest.js','ssfrange.js','editor.js','campaign.js','missions.js','falls.js','locks.js','port.js','harbor.js','models/npcs.js','people.js','animals.js','bigfoot.js','shore.js','ranch.js','rail.js','base.js','airfield.js','radar.js','hunt.js','battle-kit.js','bigbattle.js','mechbattle.js','net.js','creek.js','houses.js','huey.js','towers.js','toytrain.js','soundrange.js','arcade.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')+'\n'+game+'\nrifleModel=rifle.scene;fragModel=frag.scene;soldierAsset=g;deploy(g.scene,g.animations);if(dice&&!ambush)seed=dice;\n'+logic+'\ncheck()')(g,frag,rifle,number===43?0:dice);
 },err=>{console.error(err);process.exitCode=1});
},err=>{console.error(err);process.exitCode=1});
});
