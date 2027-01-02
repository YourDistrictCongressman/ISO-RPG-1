// Generate the offline mission page. It needs the models folder beside it. Replace only after assembly.
const fs=require('node:fs');
const vm=require('node:vm');
// Keep known placements on the shared models, including editor and menu variants.
const sharedModels={
 'game.js':['millWheel','gasPump','radioMast','windPump','sandSack','civilianVehicle'],
 'ranch.js':['millWheel'],
 'editor.js':['millWheel','gasPump','radioMast','plantShape','hollowSaguaro','cargoTruck'],
 'tools/convoy.js':['windPump'],
 'ambush.js':['pineTree','sandSack','cargoTruck']
};
// The menu uses the same scripts without inlining campaign audio and textures.
const shell=fs.readFileSync('tools/mission-shell.html','utf8');
fs.writeFileSync('splash.html',shell);
const routes=require('node:crypto').createHash('sha256');
for(const file of ['tools/path-scan.cjs','tools/paths.js','tools/sim.cjs'])routes.update(fs.readFileSync(file));
const html=shell.replace('art/loading-snake.webp','data:image/webp;base64,'+fs.readFileSync('art/loading-snake.webp').toString('base64')).replace(/<script src="([^"]+)"><\/script>/g,(tag,path)=>{
 let src=fs.readFileSync(path,'utf8');
 if(!path.startsWith('vendor/'))routes.update(src);
 for(const name of sharedModels[path]||[]){
  if(!src.replaceAll('function '+name+'(','').includes(name+'('))throw Error(path+' lost shared model '+name);
 }
 if(path==='ambush.js'||path==='ranch.js')src=src.replace(/'(Tangerine\.wav|audio\/Arrival\.wav|audio\/MasterWayne\.wav|audio\/Awebo [^']+\.wav)'/g,(_,file)=>"'data:audio/wav;base64,"+fs.readFileSync(file).toString('base64')+"'");
 if(path==='game.js')src=src.replace('audio/Hold-the-Frequency.mp3','data:audio/mpeg;base64,'+fs.readFileSync('audio/Hold-the-Frequency.mp3').toString('base64'));
 if(path==='people.js')src=src.replace('art/civilian-faces.jpg','data:image/jpeg;base64,'+fs.readFileSync('art/civilian-faces.jpg').toString('base64'));
 if(path==='campaign.js')src=src.replace('models/field-atlas.png','data:image/png;base64,'+fs.readFileSync('models/field-atlas.png').toString('base64'));
 new vm.Script(src,{filename:path});
 // The packed models stay in their own files. Web hosts limit the size of one file, and Cloudflare's is 25 MiB.
 if(path.startsWith('models/'))return tag;
 return '<script>\n'+src.replace(/<\/script/gi,'<\\/script')+'\n//# sourceURL='+path+'\n</script>'
});
const cache=require('node:path').join(require('node:os').tmpdir(),'oa-paths-'+routes.digest('hex'));
// Pass --draft to preview unfinished layouts without the route scan.
if(!process.argv.includes('--draft')&&!fs.existsSync(cache)){
 require('node:child_process').execFileSync(process.execPath,['tools/path-scan.cjs'],{stdio:'inherit'});
 fs.writeFileSync(cache,'ok')
}
fs.writeFileSync('mission.next.html',html);fs.renameSync('mission.next.html','mission.html');
