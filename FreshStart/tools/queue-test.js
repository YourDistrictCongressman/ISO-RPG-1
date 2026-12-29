// Queued orders: written down, held, run together, and dropped when a unit has gone too far.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)};
 const tick=n=>{while(n--)update(1/30)};
 phase=1;for(const u of units)if(u.enemy||u.lost&&!u.role)u.lost=true;
 const [a,b]=units.filter(u=>!u.enemy&&!u.dummy);a.lost=b.lost=false;
 for(const u of units)if(u!==a&&u!==b)u.lost=true;
 battle||(phase=1);rally.set(500,0,500);
 const home=a.p.clone(),open=(x,z,r=.4)=>!hit(x,z,r);
 const spot=(from,d)=>{for(let i=0;i<48;i++){const p=groundV(from.x+d*Math.cos(i*.7),from.z+d*Math.sin(i*.7));if(open(p.x,p.z,.9)&&outOfPlay(p)<-2&&route(from,p).length)return p}throw Error('no spot')};
 const put=(u,p)=>{takeControl(u);u.path=[];u.slot=u.focus=null;u.watch=u.prone=false;u.p.copy(p);u.hp=u.max||100};
 const reset=()=>{clearPlan();running=[];planMode=false;for(const [i,u] of [a,b].entries())put(u,spot(home,1+i))};
 // Nothing changes while queueing is off.
 reset();select([a]);const near6=spot(home,6);order(near6,null,false);
 assert(a.path.length&&!planned.length,'immediate by default');
 // Written down, not carried out.
 reset();select([a]);togglePlan();const p1=spot(home,5),p2=spot(p1,6);
 order(p1,null,false);order(p2,null,false);tick(30);
 assert(planned.length===2&&!a.path.length,'held');
 assert(D(planSpot(a),p2)<.01,'ghost position');
 runPlan();assert(!planned.length&&!planMode&&running.length===2,'starts and goes back to immediate');
 let first=Infinity;for(let i=0;i<600&&running.length;i++){tick(1);first=Math.min(first,D(a.p,p1))}
 assert(first<.6&&D(a.p,p2)<1,'both legs '+first+' '+D(a.p,p2));
 // A group waits for its last member before the next step.
 reset();put(b,spot(home,9));select([a,b]);togglePlan();order(p1,null,false);order(p2,null,false);runPlan();
 const second=running[1];for(let i=0;i<900&&!second.state;i++)tick(1);
 assert(second.state&&D(b.p,p1)<2.6,'waited '+D(b.p,p1));
 // A small move, ordered or not, keeps the queue. A long one blocks it, and coming back restores it.
 reset();const start=a.p.clone();select([a]);togglePlan();order(p1,null,false);togglePlan();
 order(spot(start,6),null,false);tick(150);assert(planned.length===1&&planReady(a),'small move');
 a.path=[];a.p.copy(start).x+=planRadius+3;tick(1);assert(planned.length===1&&!planReady(a),'blocked');
 runPlan();assert(planned.length===1&&!running.length,'refused');
 a.p.copy(start);runPlan();assert(running.length===1,'restored');
 // Far beyond the limit it is thrown away.
 reset();select([a]);togglePlan();order(p1,null,false);a.p.x+=planLimit+4;tick(1);assert(!planned.length,'dropped');
 // Queued while still walking: counts from where the walk ends.
 reset();select([a]);const walk=spot(home,12);order(walk,null,false);togglePlan();order(spot(walk,4),null,false);
 assert(D(a.planStart.p,walk)<.8&&planReady(a),'starts from the end of the walk');tick(400);assert(planReady(a)&&!a.planStart.from,'arrived');
 // One of two too far: the other still goes, and the far one keeps its orders.
 reset();select([a,b]);togglePlan();order(p1,null,false);b.p.x+=planRadius+4;runPlan();
 assert(running[0].units.length===1&&planned[0].units[0]===b,'split');
 // A direct order takes over from a running queue.
 reset();select([a]);togglePlan();order(p1,null,false);order(p2,null,false);runPlan();tick(5);order(home,null,false);assert(!running.some(s=>s.units.length),'override');
 // So does an automatic retreat.
 reset();select([a]);togglePlan();order(p1,null,false);order(p2,null,false);runPlan();tick(5);retreat(a,p1);tick(2);assert(!running.length,'retreat');
 // Death.
 reset();select([a,b]);togglePlan();order(p1,null,false);const hp=b.hp;b.hp=0;queueTick();assert(planned[0].units.length===1,'casualty');b.hp=hp;
 // Move, throw, overwatch.
 reset();a.frags=2;select([a]);togglePlan();order(p1,null,false);toggleThrow();assert(plotting&&!thrower,'marker only');
 let mark;for(let i=0;i<40&&!mark;i++){const p=groundV(p1.x+5*Math.cos(i*.4),p1.z+5*Math.sin(i*.4));if(open(p.x,p.z,.6)&&clear(p1,p,.1,true)&&D(p,b.p)>4)mark=p}
 const old=throwPoint;throwPoint=()=>mark;plotThrow(0,0);throwPoint=old;overwatch();
 assert(planned.length===3&&!a.watch&&!thrower&&planned[1].kind==='throw','three steps');
 runPlan();for(let i=0;i<900&&running.length;i++)tick(1);
 assert(a.frags===1&&a.watch&&!a.toss,'throw then overwatch '+[a.frags,a.watch]);
 // Toggles alternate against the planned state.
 a.watch=false;reset();select([a]);togglePlan();overwatch();overwatch();assert(planned[0].sets.watch&&!planned[1].sets.watch,'toggle state');
 undoPlan();assert(planned.length===1,'undo');clearPlan();assert(!planned.length&&!a.planStart,'clear');
 // Attack, then move on once the target is down.
 reset();const foe=units.find(u=>u.enemy&&!u.tank);foe.lost=false;foe.actor=null;foe.absorbed=null;foe.post=foe.holdFire=foe.watch=true;foe.max=100;foe.hp=25;clearFog=true;
 let q;for(let i=0;i<60&&!q;i++){const p=groundV(a.p.x+7*Math.cos(i*.3),a.p.z+7*Math.sin(i*.3));if(open(p.x,p.z,.6)&&clear(a.p,p,.1,true))q=p}
 foe.p.copy(q);foe.path=[];tick(1);foe.root.visible=true;for(const u of team())u.holdFire=true;select([a]);togglePlan();order(foe.p,foe,false);order(p1,null,false);tick(20);
 assert(foe.hp===25,'held fire');runPlan();let fired=0;
 for(let i=0;i<1500&&running.length;i++){tick(1);a.hp=100;if(running[1]?.state===undefined&&foe.hp>0)fired=1}
 assert(foe.hp<=0&&D(a.p,p1)<1.2,'attack then move '+[foe.hp,D(a.p,p1)]);
 console.log('Queue, hold, group timing, distance limits, override, retreat, throw, toggles and attack passed')
}
