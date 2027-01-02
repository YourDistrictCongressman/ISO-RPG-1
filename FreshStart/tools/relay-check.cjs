// The two-player relay on this PC: both seats hear each other, big messages arrive whole, and a third player is refused.
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),path=require('node:path');
const port=8790,server=spawn(process.execPath,[path.join(__dirname,'../server/local.cjs')],{env:{...process.env,PORT:port},stdio:['ignore','pipe','inherit']});
const join=(seat,key)=>{const w=new WebSocket(`ws://localhost:${port}/room/check-room?seat=${seat}&key=${key}`),got=[],wait=[];w.onmessage=e=>wait.length?wait.shift()(e.data):got.push(e.data);w.next=()=>got.length?got.shift():new Promise(r=>wait.push(r));w.closed=new Promise(r=>w.onclose=e=>r(e.code));return w};
(async()=>{
 await new Promise(r=>server.stdout.once('data',r));
 const a=join(1,'aaa');assert.equal(await a.next(),'{"sys":"alone"}');
 const b=join(2,'bbb');assert.equal(await b.next(),'{"sys":"here"}');assert.equal(await a.next(),'{"sys":"here","fresh":true}');
 for(const text of ['{"a":1}','é'.repeat(300),'x'.repeat(200000)]){a.send(text);assert.equal(await b.next(),text);b.send(text);assert.equal(await a.next(),text)}
 assert.equal(await join(2,'ccc').closed,4001);
 const again=join(2,'bbb');assert.equal(await again.next(),'{"sys":"here"}');assert.equal(await b.closed,4000);assert.equal(await a.next(),'{"sys":"here","fresh":true}');
 again.close();assert.equal(await a.next(),'{"sys":"gone"}');
 const get=p=>fetch(`http://localhost:${port}${p}`).then(r=>r.status);
 assert.equal(await get('/'),200);assert.equal(await get('/server/local.cjs'),404);assert.equal(await get('/%2e%2e/README.md'),404);
 console.log('Relay check passed.');server.kill();process.exit(0)
})().catch(e=>{console.error(e);server.kill();process.exit(1)});
setTimeout(()=>{console.error('Relay check timed out.');server.kill();process.exit(1)},15000);
