function check(){
 const output={};
 const sample=fpsMeter(output,true,0);
 for(let i=1;i<=30;i++)sample(i*1000/60);
 if(output.hidden||output.textContent!=='60 FPS')throw Error('fps calculation');
 fpsMeter(output,false,0);
 if(!output.hidden)throw Error('hide fps');
 if(team().length!==12||units.length!==24||new Set(team().map(u=>u.step)).size!==12)throw Error('roster');
 let retreat=false,cover=false;
 for(let i=0;i<360&&!ended;i++){
  update(1/30);
  retreat||=units.some(u=>u.fleeing);
  cover||=units.some(u=>u.sheltered)
 }
 console.log({retreat,cover,red:team().length,blue:units.filter(u=>u.enemy&&alive(u)).length});
 if(!retreat||!cover)throw Error('battle behavior')
}