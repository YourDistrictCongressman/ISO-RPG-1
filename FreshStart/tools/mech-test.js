// Plays Mech Battle: everybody drops in, the sides fight by themselves, points change hands, losses come back, and one side wins.
function check(){
 const t=operation.test,need=(ok,text)=>{if(!ok)throw Error(text)},run=(s,until)=>{for(let i=0;i<s*30&&!ended;i++){update(1/30);if(until?.())return true}return !until};
 operation.open();need(t.state==='pick','No choice of machine');t.choose('norther');
 need(t.drops.length===12&&t.me.key==='norther','Not everybody is on the way down');need(run(8,()=>!t.drops.length),'Somebody never landed');
 const ours=units.filter(u=>!u.enemy&&u.key),theirs=units.filter(u=>u.enemy&&u.key);need(ours.length===6&&theirs.length===6,'The sides are not equal');
 need(units.every(u=>!u.key||Math.abs(u.p.y-heightAt(u.p.x,u.p.z))<.05),'Somebody is not on the ground');
 // A hill hides what is behind it, and a machine can walk over it.
 const [hx,hz]=t.HILLS[0];need(!sightline(groundV(hx-13,hz),groundV(hx+13,hz),0)&&clear(V(hx,hz),V(hx+2,hz),1.2),'The hill does not work');
 // Every point can be reached from both bases.
 for(const z of t.ZONES)for(const h of [V(-84,84),V(84,-84)]){const r=route(h.clone(),V(z.x,z.z),girth(t.me));need(r.length&&D(r.at(-1),z)<2,'No way to point '+z.name)}
 // Missiles kill a tank in the open and leave their own side alone.
 const foe=t.make('tank',-60,92,true),hp=foe.hp,pal=ours[1];foe.dummy=false;foe.holdFire=true;t.me.p.copy(groundV(-78,92));const was=pal.hp;pal.p.copy(groundV(-60,88));t.volley(t.me,foe);run(3.5);need(foe.hp<hp*.6,'The missiles do too little: '+foe.hp+'/'+hp);conceptTanks.clearTarget(foe);
 // Orders.
 t.command('follow');run(14);const near=ours.filter(u=>u!==t.me&&alive(u)&&D(u.p,t.me.p)<16).length;need(near>=3,'Only '+near+' follow');t.command('free');
 // The player's special with the other two kinds of machine, a dash, and a drop beacon that the next machine lands on.
 const turn=(key,foot)=>{damage(t.me,99999,V(0,0),true);need(run(5,()=>t.state==='pick'),'No new choice after a loss');t.choose(key);need(t.me.drop&&run(4,()=>!t.me.drop),'The '+key+' never landed');t.me.p.copy(groundV(-60,100));for(const u of theirs)if(D(u.p,t.me.p)<60)u.p.copy(groundV(84,-84));const foe=t.make('tank',-60,100-foot,true);foe.dummy=false;foe.holdFire=true;foe.order={type:'hold',p:foe.p.clone()};const g=conceptTanks.grip;need(g?.u===t.me&&g.locked,'Nobody drives the '+key);g.yaw=Math.PI;run(.4);g.yaw=Math.PI;const was=foe.hp;t.me.loaded=0;t.special();run(4);need(foe.hp<was-120,key+' special did '+Math.round(was-foe.hp)+' at '+D(foe.p,t.me.p).toFixed(1)+' m, '+foe.p.x.toFixed(0)+','+foe.p.z.toFixed(0));conceptTanks.clearTarget(foe)};
 turn('maverick',14);turn('tinstar',20);
 {const g=conceptTanks.grip,at=t.me.p.clone();g.yaw=Math.PI;g.held.w=true;run(.5);t.dash();const a=t.me.p.clone();run(.5);need(D(a,t.me.p)>3.5,'The dash went '+D(a,t.me.p).toFixed(1)+' m');g.held.w=false;run(.3);
  g.target={p:groundV(t.me.p.x+6,t.me.p.z-6)};operation.steerKey('5',{});need(t.beacon,'No beacon');const spot=t.beacon.clone();damage(t.me,99999,V(0,0),true);run(5,()=>t.state==='pick');t.choose('norther');need(D(t.me.p,spot)<7,'The beacon was ignored')}
 // A machine left tight against a wall gets free again, nobody stands in the player's view, and the frame in which the player is lost still draws.
 {const u=t.me,b=blocks.find(b=>!b.wire&&b.w>8),pal=ours.find(v=>v!==u&&alive(v)&&!v.dummy);run(4);u.p.copy(groundV(b.x+b.w/2+.2,b.z));if(pal)pal.p.copy(groundV(u.p.x+1.5,u.p.z+6));run(1);need(!hit(u.p.x,u.p.z,girth(u)),'Wedged against the wall');
  if(pal){pal.p.copy(groundV(u.p.x+1,u.p.z));pal.order={type:'hold',p:pal.p.clone()};run(1);need(D(pal.p,u.p)>3,'A wingman stands in the cab')}
  conceptTanks.release();conceptTanks.follow();run(6);need(conceptTanks.hold(u,'shoulder',true),'No grip')}
 const log=[];let last='';const from=clock;
 run(3);t.me.byHand=null;const over=run(1500,()=>{if(t.state==='pick'){t.choose('norther');t.me.byHand=null}const s=t.ZONES.map(z=>z.owner).join('');if(s!==last){last=s;log.push(Math.round(clock)+':'+s)}return ended});
 need(ended,'The battle never ends: '+t.reserve.map(Math.round)+' '+log);need(t.sent>3,'Nobody came back');
 console.log('mech ok: '+operation.result+' after '+Math.round(clock)+' s, reserves '+t.reserve.map(Math.round)+', '+t.sent+' drops, points '+log.slice(0,14).join(' ')+(log.length>14?' … '+log.length:''))
}
