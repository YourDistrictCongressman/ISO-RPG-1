// Pack audio/fx/*.mp3 into one script, so the game also has its sounds when
// it is opened straight from disk. --unpack writes the clips back out.
const fs=require('node:fs');
if(process.argv.includes('--unpack')){
 global.window={};require('../audio/soundbank.js');fs.mkdirSync('audio/fx',{recursive:true});
 for(const [name,data] of Object.entries(window.soundBank))fs.writeFileSync('audio/fx/'+name+'.mp3',Buffer.from(data,'base64'));
}else{
 const names=fs.readdirSync('audio/fx').filter(f=>f.endsWith('.mp3')).sort();
 fs.writeFileSync('audio/soundbank.js','window.soundBank={\n'+names.map(f=>f.slice(0,-4)+":'"+fs.readFileSync('audio/fx/'+f).toString('base64')+"'").join(',\n')+'\n};\n')
}
