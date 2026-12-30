'use strict';
// What an order will do. Every place where standing somebody finishes an objective or
// works an object is a task: a spot, a radius, what happens there and who can do it.
// Pointing at one marks where he will stand and says what the order does. The order then
// sends the nearest man who can do it to that very spot, instead of into cover beside it.
//
// {x,z,r} the spot · act 'turn the valve' · dock where he stands · who(u) · need 'an engineer'
// open() while it can be done · hold: only somebody in the ring matters · wide: no exact spot
// guarded: an SSF soldier close by stops it (every holdSite is, unless calm)
const workSites=[],taskGreen='#8dff9e';
const footman=u=>!u.tank&&!u.lost;
function taskSite(t){workSites.push(t);return t}
function dryTasks(){
 if(!phase)return [{x:rally.x,z:rally.z,r:5.75,act:'reach the scouts',who:()=>true,wide:true}];
 if(phase===1)return cargo.zone?[{x:cargo.zone.x,z:cargo.zone.z,r:2.6,act:'recover the fuse',dock:cargo.dock,who:footman,wide:true}]:[];
 const d=relay.dropped;
 if(d)return [{x:d.p.x,z:d.p.z,r:1.5,act:'pick up the fuse',dock:d.p,who:canCarry}];
 return hold<repairSeconds?[{x:radio.x,z:radio.z,r:3.3,act:'repair the relay',dock:V(9,-60.5),who:u=>u===relay.carrier,need:'the fuse carrier',own:true,guarded:true}]:[]
}
function ridgeTasks(){
 if(!phase)return [];
 const list=ridge.groups.filter(g=>!g.found).map(g=>({x:g.p.x,z:g.p.z,r:6,act:'link up with the squad',who:()=>true,wide:true}));
 if(!ridge.radio&&ridge.sentry.lost&&ridge.sentry.root.visible)list.push({x:ridge.sentry.p.x,z:ridge.sentry.p.z,r:4,act:'reach the gunner',who:()=>true,wide:true});
 list.push({x:ridge.pad.x,z:ridge.pad.z,r:landingRadius,act:'call in the helicopter',who:u=>u===ridge.hero,need:'the Commander',hold:true});
 return list
}
function openTasks(){
 if(practice||tutorial||layout?.editing||ended||operation?.cinematic)return [];
 const own=operation?operation.tasks?.()||[]:ambush?ridgeTasks():creek?dryTasks():[];
 return workSites.filter(t=>t.open()).concat(own).filter(t=>t&&!(t.hold&&team().some(u=>(!t.who||t.who(u))&&D(u.p,t)<t.r)))
}
const canDo=(t,u)=>alive(u)&&!u.lost&&!u.fleeing&&(t.who||footman)(u);
function taskAt(p){
 if(!p||p.coverTank||p.tower)return null;
 return openTasks().filter(t=>D(p,t)<t.r).sort((a,b)=>D(p,a)-D(p,b))[0]||null
}
// Some spots only work while the SSF keeps its distance. Never let on about anyone unseen.
const taskBlocked=t=>!t.hold&&(t.circle&&!t.calm||t.guarded)&&units.some(u=>u.enemy&&alive(u)&&u.root.visible&&D(u.p,t)<t.r+.7);
function taskWorker(t,list){
 const c=t.dock||t;
 // Losing the Commander loses the mission, so in a group he is the last to be sent.
 const last=u=>u===ridge.hero?1:0;
 return list.filter(u=>canDo(t,u)).sort((a,b)=>last(a)-last(b)||D(a.p,c)-D(b.p,c))[0]
}
// Where he will stand. A spot inside a wall or a machine falls back to the ring around it.
function taskSpot(t,p,u){
 const free=q=>!hit(q.x,q.z,girth(u));
 if(t.dock)return free(t.dock)?t.dock.clone():null;
 if(free(p))return p.clone();
 const c=groundV(t.x,t.z);return free(c)?c:null
}
// The part of order() that makes the promise true.
function taskOrder(p,list){
 const t=taskAt(p);
 if(!t||t.wide||t.own||taskBlocked(t))return null;
 const by=taskWorker(t,list),work=by&&taskSpot(t,p,by);
 return work?{work,by,fuse:true}:null
}
// Double ring and a small arrow on the ground: somebody standing here does something.
function taskMark(p,tank,color=taskGreen){
 const [x,y]=at(p,.05),flat=cameraRise/Math.hypot(55,cameraRise),r=Math.max(8,(tank?tk(1.2):.5)*height/zoom),k=1+.09*Math.sin(clock*5);
 ctx.save();ctx.setLineDash([]);ctx.lineJoin='round';
 const oval=(s,w,c)=>{ctx.beginPath();ctx.ellipse(x,y,s,s*flat,0,0,7);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()};
 ctx.beginPath();ctx.ellipse(x,y,r,r*flat,0,0,7);ctx.fillStyle=color+'44';ctx.fill();
 oval(r,5,'#321e10ce');oval(r,2.5,color);oval(r*1.45*k,4,'#321e1099');oval(r*1.45*k,2,color);
 ctx.restore()
}
function taskChip(p,text,color=taskGreen,tank){
 // Below the ring, clear of the objective's own label. On a phone the finger is there.
 const [x,g]=at(p,.05),below=!onPhone,y=below?g+Math.max(8,(tank?tk(1.2):.5)*height/zoom)*.95+30:at(p,tank?3.4:2.45)[1];
 ctx.save();ctx.font='bold 13px Segoe UI';ctx.textAlign='center';
 const w=(ctx.measureText(text).width||120)+22,cx=clamp(x,w/2+8,width-w/2-8),cy=clamp(y,84,height-96);
 chip(cx-w/2,cy-12,w,24,'#231d16ee',4);ctx.fillStyle=color;ctx.fillRect(cx-w/2,cy-12,4,24);
 const e=below?-1:1;ctx.beginPath();ctx.moveTo(cx-6,cy+12*e);ctx.lineTo(cx+6,cy+12*e);ctx.lineTo(cx,cy+19*e);ctx.fill();
 ctx.fillStyle='#fff6df';ctx.fillText(text,cx+2,cy+5);ctx.restore()
}
// Under the pointer. Returns whoever takes the job, so his cover shield is left out.
function taskHint(p,list){
 const t=taskAt(p);if(!t)return null;
 const by=taskWorker(t,list),spot=by&&!t.wide?taskSpot(t,p,by):null,c=groundV(t.x,t.z);
 if(!by){taskChip(c,'Needs '+(t.need||'a soldier on foot'),'#ff9970');return null}
 if(taskBlocked(t)){taskChip(c,'Clear the enemies first','#ff9970');return null}
 const mark=spot||(t.dock||groundV(p.x,p.z));
 taskMark(mark,by.tank);
 taskChip(mark,(keys.shift||planning()?'Right-click to queue: ':'Right-click to ')+t.act,undefined,by.tank);
 return t.wide?null:by
}
// Once ordered, the same mark waits at the end of the path until he gets there.
function taskPromises(skip){
 const shown=new Set();
 for(const u of chosen()){
  const end=u.path.at(-1);if(!end)continue;
  const t=openTasks().find(t=>D(end,t)<t.r&&canDo(t,u));
  if(!t||shown.has(t.act+t.x)||skip&&D(skip,t)<t.r||taskBlocked(t))continue;
  shown.add(t.act+t.x);taskMark(end,u.tank);taskChip(end,t.act[0].toUpperCase()+t.act.slice(1),undefined,u.tank)
 }
}
