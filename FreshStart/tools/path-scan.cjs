const {spawnSync}=require('node:child_process');
for(const id of 'dry ambush ranch rail base locks porch airfield radar harbor bigfoot bigbattle'.split(' ')){
 const result=spawnSync(process.execPath,['tools/sim.cjs',id,process.argv[2]||'43','--paths'],{stdio:'inherit'});
 if(result.status!==0)process.exitCode=1
}
