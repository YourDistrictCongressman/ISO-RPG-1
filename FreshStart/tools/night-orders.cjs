// Night Training in every order: node tools/night-orders.cjs [at once]. The first and third markers, the
// camp, the cabin and the pyre in all 120 orders, the second marker and the sergeant put in at a different point of each, and every place on its own. Each order is
// walked twice: once until every place has done its part, and once at a run, leaving in the middle of things.
const {execFile}=require('child_process'),path=require('path');
const places=['one','three','camp','cabin','hill'],all=l=>l.length<2?[l]:l.flatMap((p,i)=>all(l.filter((_,j)=>j!==i)).map(r=>[p,...r]));
const tours=[[],...[...places,'two','lost'].map(p=>[p]),...all(places).map((o,i)=>o.toSpliced(i%6,0,'lost').toSpliced(i%7,0,'two'))],jobs=tours.flatMap(o=>[[o],[o,'--rush']]),total=jobs.length;let bad=0,done=0;
const next=()=>{
 const job=jobs.shift();if(!job)return;const [o,rush]=job;
 execFile(process.execPath,[path.join(__dirname,'sim.cjs'),'bigfoot',String(40+done%7),'--order='+o.join(','),...(rush?[rush]:[])],{cwd:path.join(__dirname,'..'),maxBuffer:1e8},(e,out,err)=>{
  const line=out.split('\n').find(l=>/home at/.test(l));done++;
  if(e||!line){bad++;console.log('FAILED',rush||'',o.join(' '),line||(err.match(/Error: .*/)||[''])[0])}
  else if(process.argv.includes('--all'))console.log(line);
  if(done===total){console.log(total-bad+' of '+total+' orders reach the end');process.exitCode=bad?1:0}
  next()
 })
};
for(let i=0;i<(+process.argv[2]||4);i++)next();
