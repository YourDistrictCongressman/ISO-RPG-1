const fs=require('fs');fs.writeFileSync('models/embedded.js',"window.RIFLE='"+fs.readFileSync('models/rifleman.glb').toString('base64')+"';\n")
fs.appendFileSync('models/embedded.js',"window.INFANTRY='"+fs.readFileSync('models/infantry.glb').toString('base64')+"';\n");
fs.appendFileSync('models/embedded.js',"window.FRAG='"+fs.readFileSync('models/frag.glb').toString('base64')+"';\n");
